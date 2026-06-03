import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters } from './filters';

export async function getCostOverview(f: ResolvedFilters) {
  const where = { date: { gte: f.startDate, lte: f.endDate }, ...(f.plantId && { plantId: f.plantId }) };
  const records = await prisma.costRecord.findMany({ where, select: { date: true, category: true, amount: true } });
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const prodAgg = await prisma.productionRecord.aggregate({ where: { date: { gte: f.startDate, lte: f.endDate }, ...(f.plantId && { plantId: f.plantId }) }, _sum: { acceptedQuantity: true } });
  const totalCost = records.reduce((s, r) => s + r.amount, 0);

  const byCategory = new Map<string, number>();
  for (const r of records) byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount);

  return {
    kpis: {
      totalCost: kpi.round(totalCost, 0),
      costPerUnit: kpi.costPerUnit(totalCost, prodAgg._sum.acceptedQuantity ?? 0),
    },
    trend: aggregateTrend(records, (r) => r.date, { cost: (r) => r.amount }, bucketSize),
    byCategory: Array.from(byCategory.entries()).map(([category, amount]) => ({ category, amount: kpi.round(amount, 0) })).sort((a, b) => b.amount - a.amount),
  };
}
