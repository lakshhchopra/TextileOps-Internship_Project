import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters, productionWhere } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getProductionOverview(f: ResolvedFilters) {
  const where = productionWhere(f, f);
  const records = await prisma.productionRecord.findMany({
    where,
    select: {
      date: true, plannedQuantity: true, producedQuantity: true, acceptedQuantity: true,
      rejectedQuantity: true, productionHours: true, downtimeHours: true, efficiencyPct: true,
      productionLine: { select: { name: true } }, department: { select: { name: true } },
    },
  });
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const planned = records.reduce((s, r) => s + r.plannedQuantity, 0);
  const produced = records.reduce((s, r) => s + r.producedQuantity, 0);
  const accepted = records.reduce((s, r) => s + r.acceptedQuantity, 0);
  const hours = records.reduce((s, r) => s + r.productionHours, 0);

  const byLine = new Map<string, { produced: number; planned: number; accepted: number }>();
  for (const r of records) {
    const key = r.productionLine.name;
    const e = byLine.get(key) ?? { produced: 0, planned: 0, accepted: 0 };
    e.produced += r.producedQuantity; e.planned += r.plannedQuantity; e.accepted += r.acceptedQuantity;
    byLine.set(key, e);
  }

  return {
    kpis: {
      totalProduction: Math.round(produced),
      plannedProduction: Math.round(planned),
      achievementPct: kpi.productionAchievementPct(produced, planned),
      productionPerHour: kpi.productionPerHour(produced, hours),
      qualityPct: kpi.qualityPct(accepted, produced),
    },
    trend: aggregateTrend(records, (r) => r.date, {
      planned: (r) => r.plannedQuantity, produced: (r) => r.producedQuantity, accepted: (r) => r.acceptedQuantity,
    }, bucketSize),
    byLine: Array.from(byLine.entries()).map(([name, v]) => ({
      productionLine: name, produced: Math.round(v.produced), achievementPct: kpi.productionAchievementPct(v.produced, v.planned),
    })),
  };
}

export async function listProductionRecords(f: ResolvedFilters, p: PaginationQuery) {
  const where = productionWhere(f, f);
  const [data, total] = await Promise.all([
    prisma.productionRecord.findMany({
      where, ...paginationArgs(p), orderBy: { date: p.sortDir },
      include: { plant: { select: { name: true } }, productionLine: { select: { name: true } }, product: { select: { name: true, sku: true } }, machine: { select: { machineCode: true } } },
    }),
    prisma.productionRecord.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}
