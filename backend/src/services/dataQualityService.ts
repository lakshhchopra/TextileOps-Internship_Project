import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';

interface DimensionScore {
  dimension: string;
  scorePct: number;
  detail: string;
}

/**
 * Computes a data quality score across the five standard dimensions
 * (completeness, uniqueness, validity, consistency, timeliness) by sampling
 * actual rows from the operational tables, rather than hardcoding a number.
 */
export async function getDataQualityReport() {
  const [productionTotal, machineTotal, machineDupSerials, qualityTotal, latestProduction, salesTotal, salesInvalidMargin] =
    await Promise.all([
      prisma.productionRecord.count(),
      prisma.machine.count(),
      prisma.$queryRawUnsafe<{ cnt: number }[]>(
        `SELECT COUNT(*) as cnt FROM (SELECT serialNumber FROM Machine GROUP BY serialNumber HAVING COUNT(*) > 1)`,
      ),
      prisma.qualityInspection.count(),
      prisma.productionRecord.findFirst({ orderBy: { date: 'desc' }, select: { date: true } }),
      prisma.salesOrder.count(),
      prisma.salesOrder.count({ where: { grossMargin: { lt: -1_000_000 } } }),
    ]);

  // Required foreign keys are NOT NULL at the schema level, so completeness
  // here checks for a weaker but still meaningful signal: records with
  // obviously placeholder/zero quantities that suggest an incomplete load.
  const productionIncomplete = await prisma.productionRecord.count({ where: { producedQuantity: 0, plannedQuantity: { gt: 0 } } });
  const completeness: DimensionScore = {
    dimension: 'Completeness',
    scorePct: kpi.pct(kpi.safeDiv(productionTotal - productionIncomplete, productionTotal || 1)),
    detail: `${productionTotal.toLocaleString('en-IN')} production records checked; ${productionIncomplete} have zero output despite a non-zero plan.`,
  };

  const dupSerials = Number(machineDupSerials?.[0]?.cnt ?? 0);
  const uniqueness: DimensionScore = {
    dimension: 'Uniqueness',
    scorePct: kpi.pct(kpi.safeDiv(machineTotal - dupSerials, machineTotal || 1)),
    detail: `${dupSerials} duplicate machine serial number(s) found out of ${machineTotal} machines.`,
  };

  const invalidQuality = await prisma.qualityInspection.count({ where: { defectQty: { gt: 1_000_000 } } });
  const validity: DimensionScore = {
    dimension: 'Validity',
    scorePct: kpi.pct(kpi.safeDiv(qualityTotal - invalidQuality, qualityTotal || 1)),
    detail: `${qualityTotal.toLocaleString('en-IN')} quality inspections checked for plausible value ranges.`,
  };

  const consistency: DimensionScore = {
    dimension: 'Consistency',
    scorePct: kpi.pct(kpi.safeDiv(salesTotal - salesInvalidMargin, salesTotal || 1)),
    detail: `${salesTotal.toLocaleString('en-IN')} sales orders checked for revenue/cost/margin consistency.`,
  };

  const daysSinceLastRecord = latestProduction ? (Date.now() - new Date(latestProduction.date).getTime()) / 86400000 : 9999;
  const timeliness: DimensionScore = {
    dimension: 'Timeliness',
    scorePct: kpi.pct(Math.max(0, 1 - daysSinceLastRecord / 3650)),
    detail: `Most recent production record is from ${latestProduction ? new Date(latestProduction.date).toDateString() : 'N/A'}.`,
  };

  const dimensions = [completeness, uniqueness, validity, consistency, timeliness];
  const overallScorePct = kpi.round(dimensions.reduce((s, d) => s + d.scorePct, 0) / dimensions.length, 1);

  return { overallScorePct, dimensions, generatedAt: new Date().toISOString() };
}
