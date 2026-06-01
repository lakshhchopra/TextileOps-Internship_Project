import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getMaintenanceOverview(f: ResolvedFilters) {
  const where = { maintenanceDate: { gte: f.startDate, lte: f.endDate }, ...(f.machineId && { machineId: f.machineId }) };
  const records = await prisma.maintenanceRecord.findMany({ where, select: { maintenanceDate: true, maintenanceType: true, totalCost: true, downtimeHours: true } });
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const preventive = records.filter((r) => r.maintenanceType === 'PREVENTIVE').length;
  const totalCost = records.reduce((s, r) => s + r.totalCost, 0);

  return {
    kpis: {
      totalEvents: records.length,
      preventiveMaintenancePct: kpi.preventiveMaintenancePct(preventive, records.length),
      totalCost: kpi.round(totalCost, 0),
      avgDowntimeHours: kpi.round(records.reduce((s, r) => s + r.downtimeHours, 0) / (records.length || 1), 1),
    },
    trend: aggregateTrend(records, (r) => r.maintenanceDate, { cost: (r) => r.totalCost, events: () => 1 }, bucketSize),
  };
}

export async function listMaintenanceRecords(f: ResolvedFilters, p: PaginationQuery) {
  const where = { maintenanceDate: { gte: f.startDate, lte: f.endDate } };
  const [data, total] = await Promise.all([
    prisma.maintenanceRecord.findMany({ where, ...paginationArgs(p), orderBy: { maintenanceDate: p.sortDir }, include: { machine: { select: { machineCode: true, machineType: true } } } }),
    prisma.maintenanceRecord.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}
