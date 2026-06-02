import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters } from './filters';

export async function getEnergyOverview(f: ResolvedFilters) {
  const where = { date: { gte: f.startDate, lte: f.endDate }, ...(f.plantId && { plantId: f.plantId }) };
  const records = await prisma.energyRecord.findMany({ where, select: { date: true, utilityType: true, consumption: true, cost: true, productionUnitsOutput: true } });
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const totalConsumption = records.reduce((s, r) => s + r.consumption, 0);
  const totalCost = records.reduce((s, r) => s + r.cost, 0);
  const totalOutput = records.reduce((s, r) => s + r.productionUnitsOutput, 0);

  const byUtility = new Map<string, { consumption: number; cost: number }>();
  for (const r of records) {
    const e = byUtility.get(r.utilityType) ?? { consumption: 0, cost: 0 };
    e.consumption += r.consumption; e.cost += r.cost;
    byUtility.set(r.utilityType, e);
  }

  return {
    kpis: {
      totalConsumption: kpi.round(totalConsumption, 0),
      totalCost: kpi.round(totalCost, 0),
      energyPerUnit: kpi.round(kpi.safeDiv(totalConsumption, totalOutput), 3),
    },
    trend: aggregateTrend(records, (r) => r.date, { consumption: (r) => r.consumption, cost: (r) => r.cost }, bucketSize),
    byUtility: Array.from(byUtility.entries()).map(([utilityType, v]) => ({ utilityType, consumption: kpi.round(v.consumption, 0), cost: kpi.round(v.cost, 0) })),
  };
}
