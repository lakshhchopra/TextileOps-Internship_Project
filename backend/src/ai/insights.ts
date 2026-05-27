// Deterministic AI insights engine. Produces the same structured output
// (anomalies, trends, risks, recommendations, forecasts) regardless of
// whether an external LLM is configured — the app works fully offline.
// When AI_PROVIDER is set to something other than "none", narrateInsights()
// can be used to turn this structured analysis into prose via an LLM; the
// analysis itself (the numbers) is always computed here, never by the LLM,
// so recommendations stay grounded in the actual dataset.

import { prisma } from '../config/prisma';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import * as kpi from '../analytics/kpi';
import { classifyTrend, detectZScoreAnomalies, linearForecast, TrendDirection } from '../analytics/anomalies';
import { ResolvedFilters } from '../services/filters';

export interface Insight {
  id: string;
  category: 'ANOMALY' | 'RISK' | 'TREND' | 'RECOMMENDATION';
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  metric?: string;
  value?: number;
  estimatedCostImpact?: number;
}

export interface AiInsightsReport {
  generatedAt: string;
  executiveSummary: string;
  anomalies: Insight[];
  risks: Insight[];
  trends: Array<{ metric: string; direction: TrendDirection; slopePct: number }>;
  rootCauseAnalysis: Insight[];
  predictions: Array<{ metric: string; unit: string; forecast: number[]; periods: string[]; note: string }>;
  recommendations: Insight[];
  potentialCostImpact: number;
}

export async function generateAiInsights(f: ResolvedFilters): Promise<AiInsightsReport> {
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const [production, downtime, quality, cost, energy] = await Promise.all([
    prisma.productionRecord.findMany({ where: { date: { gte: f.startDate, lte: f.endDate } }, select: { date: true, producedQuantity: true, plannedQuantity: true, efficiencyPct: true, downtimeHours: true, productionLine: { select: { name: true } } } }),
    prisma.downtimeEvent.findMany({ where: { startTime: { gte: f.startDate, lte: f.endDate } }, select: { startTime: true, durationMinutes: true, reasonCategory: true, estimatedCostImpact: true, productionLine: { select: { name: true } } } }),
    prisma.qualityInspection.findMany({ where: { date: { gte: f.startDate, lte: f.endDate } }, select: { date: true, inspectedQty: true, defectQty: true, defectCategory: true } }),
    prisma.costRecord.findMany({ where: { date: { gte: f.startDate, lte: f.endDate } }, select: { date: true, amount: true, category: true } }),
    prisma.energyRecord.findMany({ where: { date: { gte: f.startDate, lte: f.endDate } }, select: { date: true, consumption: true, utilityType: true } }),
  ]);

  const effTrend = aggregateTrend(production, (r) => r.date, { efficiencySum: (r) => r.efficiencyPct, n: () => 1 }, bucketSize)
    .map((p) => Number(p.efficiencySum) / Math.max(1, Number(p.n)));
  const downtimeTrend = aggregateTrend(downtime, (r) => r.startTime, { hours: (r) => r.durationMinutes / 60 }, bucketSize).map((p) => Number(p.hours));
  const defectTrend = aggregateTrend(quality, (r) => r.date, { defects: (r) => r.defectQty, inspected: (r) => r.inspectedQty }, bucketSize)
    .map((p) => kpi.rejectionRatePct(Number(p.defects), Number(p.inspected)));
  const costTrend = aggregateTrend(cost, (r) => r.date, { amount: (r) => r.amount }, bucketSize).map((p) => Number(p.amount));
  const energyTrend = aggregateTrend(energy, (r) => r.date, { consumption: (r) => r.consumption }, bucketSize).map((p) => Number(p.consumption));

  const anomalies: Insight[] = [];
  let idSeq = 0;
  const nextId = () => `insight_${++idSeq}`;

  for (const a of detectZScoreAnomalies(downtimeTrend, 2)) {
    anomalies.push({
      id: nextId(), category: 'ANOMALY', severity: a.zScore > 3 ? 'CRITICAL' : 'WARNING',
      title: `Downtime ${a.direction} detected`,
      message: `Downtime in one period reached ${kpi.round(a.value, 1)} hours, ${Math.abs(a.zScore).toFixed(1)} standard deviations from the period average — a statistical ${a.direction}.`,
      metric: 'downtime_hours', value: a.value,
    });
  }
  for (const a of detectZScoreAnomalies(defectTrend, 2)) {
    anomalies.push({
      id: nextId(), category: 'ANOMALY', severity: a.zScore > 3 ? 'CRITICAL' : 'WARNING',
      title: `Defect rate ${a.direction} detected`,
      message: `Rejection rate hit ${kpi.round(a.value, 1)}% in one period, a statistical ${a.direction} relative to the surrounding trend.`,
      metric: 'defect_rate_pct', value: a.value,
    });
  }
  for (const a of detectZScoreAnomalies(costTrend, 2.5)) {
    anomalies.push({
      id: nextId(), category: 'ANOMALY', severity: 'WARNING',
      title: `Cost ${a.direction} detected`,
      message: `Operating cost in one period reached ₹${Math.round(a.value).toLocaleString('en-IN')}, an unusual ${a.direction} versus the surrounding trend.`,
      metric: 'cost', value: a.value,
    });
  }
  for (const a of detectZScoreAnomalies(energyTrend, 2.5)) {
    anomalies.push({
      id: nextId(), category: 'ANOMALY', severity: 'INFO',
      title: `Energy consumption ${a.direction} detected`,
      message: `Energy consumption deviated sharply (${a.direction}) from the recent baseline, worth checking utility meters and equipment duty cycles.`,
      metric: 'energy', value: a.value,
    });
  }

  const trends = [
    { metric: 'Operational Efficiency', ...classifyTrend(effTrend, true) },
    { metric: 'Downtime', ...classifyTrend(downtimeTrend, false) },
    { metric: 'Defect Rate', ...classifyTrend(defectTrend, false) },
    { metric: 'Operating Cost', ...classifyTrend(costTrend, false) },
    { metric: 'Energy Consumption', ...classifyTrend(energyTrend, false) },
  ];

  // --- Risks: line with highest downtime share, machine health, inventory shortages -----
  const risks: Insight[] = [];
  const downtimeByLine = new Map<string, number>();
  for (const d of downtime) {
    const key = d.productionLine?.name ?? 'Unassigned';
    downtimeByLine.set(key, (downtimeByLine.get(key) ?? 0) + d.durationMinutes / 60);
  }
  const worstLine = Array.from(downtimeByLine.entries()).sort((a, b) => b[1] - a[1])[0];
  if (worstLine && worstLine[1] > 0) {
    risks.push({
      id: nextId(), category: 'RISK', severity: worstLine[1] > 200 ? 'CRITICAL' : 'WARNING',
      title: `${worstLine[0]} carries the highest downtime exposure`,
      message: `${worstLine[0]} accounted for ${kpi.round(worstLine[1], 0)} hours of downtime in the selected period — the largest share of any production line.`,
      metric: 'downtime_hours', value: worstLine[1],
    });
  }

  const lowHealthMachines = await prisma.machine.count({ where: { healthScore: { lt: 55 } } });
  if (lowHealthMachines > 0) {
    risks.push({
      id: nextId(), category: 'RISK', severity: lowHealthMachines > 10 ? 'CRITICAL' : 'WARNING',
      title: `${lowHealthMachines} machine(s) at elevated failure risk`,
      message: `${lowHealthMachines} machine(s) currently have a health score below 55, indicating elevated risk of unplanned breakdown without intervention.`,
      metric: 'machine_health', value: lowHealthMachines,
    });
  }

  // --- Root cause analysis: top downtime reason, top defect category -----------
  const rootCauseAnalysis: Insight[] = [];
  const reasonTotals = new Map<string, number>();
  for (const d of downtime) reasonTotals.set(d.reasonCategory, (reasonTotals.get(d.reasonCategory) ?? 0) + d.durationMinutes);
  const topReason = Array.from(reasonTotals.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topReason) {
    rootCauseAnalysis.push({
      id: nextId(), category: 'RISK', severity: 'INFO',
      title: `Primary downtime driver: ${topReason[0].replace(/_/g, ' ').toLowerCase()}`,
      message: `${topReason[0].replace(/_/g, ' ').toLowerCase()} is the leading downtime cause, responsible for ${kpi.round(topReason[1] / 60, 0)} hours (${kpi.pct(topReason[1] / (Array.from(reasonTotals.values()).reduce((s, v) => s + v, 0) || 1))}% of total) in this period.`,
    });
  }
  const defectTotals = new Map<string, number>();
  for (const q of quality) if (q.defectCategory) defectTotals.set(q.defectCategory, (defectTotals.get(q.defectCategory) ?? 0) + q.defectQty);
  const topDefect = Array.from(defectTotals.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topDefect) {
    rootCauseAnalysis.push({
      id: nextId(), category: 'RISK', severity: 'INFO',
      title: `Primary defect driver: ${topDefect[0].replace(/_/g, ' ').toLowerCase()}`,
      message: `${topDefect[0].replace(/_/g, ' ').toLowerCase()} is the most frequent defect category, accounting for ${Math.round(topDefect[1]).toLocaleString('en-IN')} rejected units in this period.`,
    });
  }

  // --- Predictions: simple linear forecast, clearly labeled as an estimate -----
  const periodsAhead = 4;
  const periodLabels = Array.from({ length: periodsAhead }, (_, i) => `+${i + 1}`);
  const predictions = [
    { metric: 'Production Output', unit: 'units', forecast: linearForecast(aggregateTrend(production, (r) => r.date, { produced: (r) => r.producedQuantity }, bucketSize).map((p) => Number(p.produced)), periodsAhead), periods: periodLabels, note: 'Linear trend estimate, not a validated forecasting model.' },
    { metric: 'Operating Cost', unit: 'INR', forecast: linearForecast(costTrend, periodsAhead), periods: periodLabels, note: 'Linear trend estimate, not a validated forecasting model.' },
  ];

  // --- Recommendations: derived directly from the risks/anomalies above --------
  const recommendations: Insight[] = [];
  if (worstLine && worstLine[1] > 0) {
    recommendations.push({
      id: nextId(), category: 'RECOMMENDATION', severity: 'WARNING',
      title: `Review maintenance schedule for ${worstLine[0]}`,
      message: `Given ${worstLine[0]}'s elevated downtime, prioritize a preventive maintenance review of its highest-usage machines this cycle.`,
      estimatedCostImpact: kpi.round(worstLine[1] * 60, 0),
    });
  }
  if (lowHealthMachines > 0) {
    recommendations.push({
      id: nextId(), category: 'RECOMMENDATION', severity: 'WARNING',
      title: 'Schedule corrective maintenance for low-health machines',
      message: `${lowHealthMachines} machine(s) are below the healthy operating threshold. Scheduling corrective maintenance now is typically cheaper than an unplanned breakdown later.`,
    });
  }
  if (topDefect) {
    recommendations.push({
      id: nextId(), category: 'RECOMMENDATION', severity: 'INFO',
      title: `Investigate ${topDefect[0].replace(/_/g, ' ').toLowerCase()} root cause`,
      message: `Since this is the leading defect category, a focused root-cause review (machine calibration, raw material batch, or operator training) is likely to yield the largest quality improvement.`,
    });
  }
  const costDecline = trends.find((t) => t.metric === 'Operating Cost');
  if (costDecline && costDecline.direction === 'declining') {
    recommendations.push({
      id: nextId(), category: 'RECOMMENDATION', severity: 'INFO',
      title: 'Cost trend is improving — codify recent process changes',
      message: 'Operating cost has trended down over the selected period. Document whatever process or maintenance changes drove this so the gains are sustained.',
    });
  }

  const potentialCostImpact = Math.round(
    anomalies.reduce((s, a) => s + (a.value && a.metric === 'cost' ? a.value * 0.1 : 0), 0) +
    recommendations.reduce((s, r) => s + (r.estimatedCostImpact ?? 0), 0),
  );

  const executiveSummary = buildExecutiveSummary({ trends, anomalies, risks, recommendations });

  return { generatedAt: new Date().toISOString(), executiveSummary, anomalies, risks, trends, rootCauseAnalysis, predictions, recommendations, potentialCostImpact };
}

function buildExecutiveSummary(a: { trends: Array<{ metric: string; direction: TrendDirection }>; anomalies: Insight[]; risks: Insight[]; recommendations: Insight[] }): string {
  const improving = a.trends.filter((t) => t.direction === 'improving').map((t) => t.metric);
  const declining = a.trends.filter((t) => t.direction === 'declining').map((t) => t.metric);
  const parts: string[] = [];
  if (improving.length) parts.push(`${improving.join(', ')} ${improving.length > 1 ? 'are' : 'is'} trending favorably`);
  if (declining.length) parts.push(`${declining.join(', ')} ${declining.length > 1 ? 'need' : 'needs'} attention`);
  const critical = a.anomalies.filter((x) => x.severity === 'CRITICAL').length + a.risks.filter((x) => x.severity === 'CRITICAL').length;
  const summary = [
    parts.length ? `In the selected period, ${parts.join('; ')}.` : 'Operations are broadly stable in the selected period.',
    critical > 0 ? ` ${critical} critical item${critical > 1 ? 's require' : ' requires'} immediate attention.` : ' No critical anomalies were detected.',
    a.recommendations.length ? ` ${a.recommendations.length} data-driven recommendation${a.recommendations.length > 1 ? 's are' : ' is'} provided below.` : '',
  ].join('');
  return summary;
}
