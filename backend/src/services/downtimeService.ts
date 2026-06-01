import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getDowntimeOverview(f: ResolvedFilters) {
  const where = {
    startTime: { gte: f.startDate, lte: f.endDate },
    ...(f.plantId && { plantId: f.plantId }),
    ...(f.machineId && { machineId: f.machineId }),
    ...(f.productionLineId && { productionLineId: f.productionLineId }),
  };
  const events = await prisma.downtimeEvent.findMany({
    where, select: { startTime: true, durationMinutes: true, reasonCategory: true, severity: true, estimatedCostImpact: true, machineId: true },
  });
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const totalMinutes = events.reduce((s, e) => s + e.durationMinutes, 0);
  const periodHours = ((f.endDate.getTime() - f.startDate.getTime()) / 3600000);
  const machineCount = new Set(events.map((e) => e.machineId)).size || 1;

  const failureEvents = events.filter((e) => ['MECHANICAL_FAILURE', 'ELECTRICAL_FAILURE', 'UNEXPECTED_BREAKDOWN'].includes(e.reasonCategory));
  const totalPlannedHours = periodHours * machineCount;
  const mtbf = kpi.mtbfHours(totalPlannedHours - totalMinutes / 60, failureEvents.length);
  const mttr = kpi.mttrHours(failureEvents.reduce((s, e) => s + e.durationMinutes, 0) / 60, failureEvents.length);

  const byReason = new Map<string, number>();
  for (const e of events) byReason.set(e.reasonCategory, (byReason.get(e.reasonCategory) ?? 0) + e.durationMinutes);

  return {
    kpis: {
      totalDowntimeHours: kpi.round(totalMinutes / 60, 1),
      availabilityPct: kpi.machineAvailabilityPct(totalPlannedHours, totalMinutes / 60),
      mtbfHours: mtbf,
      mttrHours: mttr,
      eventCount: events.length,
    },
    trend: aggregateTrend(events, (r) => r.startTime, { downtimeHours: (r) => r.durationMinutes / 60, costImpact: (r) => r.estimatedCostImpact }, bucketSize),
    byReason: Array.from(byReason.entries()).map(([reason, minutes]) => ({ reason, hours: kpi.round(minutes / 60, 1) })).sort((a, b) => b.hours - a.hours),
  };
}

export async function listDowntimeEvents(f: ResolvedFilters, p: PaginationQuery) {
  const where = { startTime: { gte: f.startDate, lte: f.endDate }, ...(f.plantId && { plantId: f.plantId }) };
  const [data, total] = await Promise.all([
    prisma.downtimeEvent.findMany({ where, ...paginationArgs(p), orderBy: { startTime: p.sortDir }, include: { machine: { select: { machineCode: true } }, productionLine: { select: { name: true } } } }),
    prisma.downtimeEvent.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}
