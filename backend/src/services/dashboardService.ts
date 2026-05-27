import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters, productionWhere } from './filters';

export async function getExecutiveDashboard(f: ResolvedFilters) {
  const currentWhere = productionWhere(f, f);
  const priorWhere = productionWhere(f, { startDate: f.priorStartDate, endDate: f.priorEndDate });

  const [currentProd, priorProd, currentDowntime, priorDowntime, currentSales, priorSales, currentCost, priorCost, openAlerts, qualityAgg] =
    await Promise.all([
      prisma.productionRecord.findMany({
        where: currentWhere,
        select: { date: true, plannedQuantity: true, producedQuantity: true, acceptedQuantity: true, rejectedQuantity: true, productionHours: true, downtimeHours: true, productionCost: true },
      }),
      prisma.productionRecord.aggregate({
        where: priorWhere,
        _sum: { producedQuantity: true, plannedQuantity: true, acceptedQuantity: true, productionCost: true },
      }),
      prisma.downtimeEvent.findMany({
        where: { startTime: { gte: f.startDate, lte: f.endDate }, ...(f.plantId && { plantId: f.plantId }) },
        select: { startTime: true, durationMinutes: true, estimatedCostImpact: true },
      }),
      prisma.downtimeEvent.aggregate({
        where: { startTime: { gte: f.priorStartDate, lte: f.priorEndDate }, ...(f.plantId && { plantId: f.plantId }) },
        _sum: { durationMinutes: true },
      }),
      prisma.salesOrder.findMany({
        where: { orderDate: { gte: f.startDate, lte: f.endDate } },
        select: { orderDate: true, totalRevenue: true, totalCost: true, grossMargin: true },
      }),
      prisma.salesOrder.aggregate({
        where: { orderDate: { gte: f.priorStartDate, lte: f.priorEndDate } },
        _sum: { totalRevenue: true },
      }),
      prisma.costRecord.aggregate({
        where: { date: { gte: f.startDate, lte: f.endDate }, ...(f.plantId && { plantId: f.plantId }) },
        _sum: { amount: true },
      }),
      prisma.costRecord.aggregate({
        where: { date: { gte: f.priorStartDate, lte: f.priorEndDate }, ...(f.plantId && { plantId: f.plantId }) },
        _sum: { amount: true },
      }),
      prisma.alert.count({ where: { status: 'OPEN' } }),
      prisma.productionRecord.aggregate({ where: currentWhere, _avg: { qualityScorePct: true, efficiencyPct: true } }),
    ]);

  const producedSum = currentProd.reduce((s, r) => s + r.producedQuantity, 0);
  const plannedSum = currentProd.reduce((s, r) => s + r.plannedQuantity, 0);
  const acceptedSum = currentProd.reduce((s, r) => s + r.acceptedQuantity, 0);
  const downtimeHoursSum = currentProd.reduce((s, r) => s + r.downtimeHours, 0);

  const revenueSum = currentSales.reduce((s, r) => s + r.totalRevenue, 0);
  const priorRevenueSum = priorSales._sum.totalRevenue ?? 0;
  const costSum = currentCost._sum.amount ?? 0;
  const priorCostSum = priorCost._sum.amount ?? 0;

  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const kpis = {
    production: {
      value: Math.round(producedSum),
      unit: 'units',
      achievementPct: kpi.productionAchievementPct(producedSum, plannedSum),
      growthPct: kpi.growthPct(producedSum, priorProd._sum.producedQuantity ?? 0),
    },
    operationalEfficiency: {
      value: qualityAgg._avg.efficiencyPct ? kpi.round(qualityAgg._avg.efficiencyPct, 1) : 0,
      unit: '%',
    },
    revenue: {
      value: kpi.round(revenueSum, 0),
      unit: 'INR',
      growthPct: kpi.growthPct(revenueSum, priorRevenueSum),
    },
    cost: {
      value: kpi.round(costSum, 0),
      unit: 'INR',
      growthPct: kpi.growthPct(costSum, priorCostSum),
    },
    costSavings: {
      value: kpi.costSavings(
        kpi.costPerUnit(priorCost._sum.amount ?? 0, priorProd._sum.acceptedQuantity || 1),
        kpi.costPerUnit(costSum, acceptedSum || 1),
        acceptedSum,
      ),
      unit: 'INR',
    },
    downtime: {
      value: kpi.round(currentProd.reduce((s, r) => s + r.downtimeHours, 0), 1),
      unit: 'hours',
      growthPct: kpi.growthPct(downtimeHoursSum, (priorDowntime._sum.durationMinutes ?? 0) / 60),
    },
    quality: {
      value: kpi.qualityPct(acceptedSum, producedSum),
      unit: '%',
    },
    activeAlerts: {
      value: openAlerts,
      unit: 'count',
    },
  };

  const trends = {
    production: aggregateTrend(currentProd, (r) => r.date, {
      planned: (r) => r.plannedQuantity,
      produced: (r) => r.producedQuantity,
      accepted: (r) => r.acceptedQuantity,
    }, bucketSize),
    revenue: aggregateTrend(currentSales, (r) => r.orderDate, {
      revenue: (r) => r.totalRevenue,
      cost: (r) => r.totalCost,
      margin: (r) => r.grossMargin,
    }, bucketSize),
    efficiency: [] as any[], // computed below (needs an average, not a sum)
    downtime: aggregateTrend(currentDowntime, (r) => r.startTime, {
      downtimeHours: (r) => r.durationMinutes / 60,
      costImpact: (r) => r.estimatedCostImpact,
    }, bucketSize),
    quality: aggregateTrend(currentProd, (r) => r.date, {
      produced: (r) => r.producedQuantity,
      accepted: (r) => r.acceptedQuantity,
      rejected: (r) => r.rejectedQuantity,
    }, bucketSize).map((pt) => ({ ...pt, qualityPct: kpi.qualityPct(Number(pt.accepted), Number(pt.produced)) })),
  };

  // Efficiency trend: average efficiencyPct per bucket (not summed)
  const effByBucket = new Map<string, { sum: number; n: number }>();
  for (const r of currentProd) {
    const key = bucketKeyForDate(r.date, bucketSize);
    const existing = effByBucket.get(key) ?? { sum: 0, n: 0 };
    existing.sum += r.acceptedQuantity > 0 ? kpi.qualityPct(r.acceptedQuantity, r.producedQuantity) : 0;
    existing.n += 1;
    effByBucket.set(key, existing);
  }
  trends.efficiency = Array.from(effByBucket.entries())
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([period, { sum, n }]) => ({ period, efficiencyPct: n ? kpi.round(sum / n, 1) : 0 }));

  const costTrend = aggregateTrend(
    await prisma.costRecord.findMany({ where: { date: { gte: f.startDate, lte: f.endDate }, ...(f.plantId && { plantId: f.plantId }) }, select: { date: true, amount: true } }),
    (r) => r.date,
    { cost: (r) => r.amount },
    bucketSize,
  );

  return { kpis, trends: { ...trends, cost: costTrend }, period: { startDate: f.startDate, endDate: f.endDate, bucketSize } };
}

function bucketKeyForDate(date: Date, size: 'day' | 'week' | 'month'): string {
  const d = new Date(date);
  if (size === 'day') return d.toISOString().slice(0, 10);
  if (size === 'month') return d.toISOString().slice(0, 7);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}
