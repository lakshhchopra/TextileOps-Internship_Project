import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { ResolvedFilters } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getMachineOverview(f: ResolvedFilters) {
  const machines = await prisma.machine.findMany({
    where: { ...(f.plantId && { plantId: f.plantId }), ...(f.productionLineId && { productionLineId: f.productionLineId }) },
    select: { id: true, machineCode: true, machineType: true, healthScore: true, status: true, productionLine: { select: { name: true } } },
  });
  const machineIds = machines.map((m) => m.id);

  const [downtime, telemetry, maintenance] = await Promise.all([
    prisma.downtimeEvent.groupBy({ by: ['machineId'], where: { machineId: { in: machineIds }, startTime: { gte: f.startDate, lte: f.endDate } }, _sum: { durationMinutes: true }, _count: true }),
    prisma.machineTelemetry.findMany({ where: { machineId: { in: machineIds }, timestamp: { gte: f.startDate, lte: f.endDate } }, select: { machineId: true, operatingStatus: true, timestamp: true, temperatureC: true, vibrationMm: true } }),
    prisma.maintenanceRecord.groupBy({ by: ['machineId', 'maintenanceType'], where: { machineId: { in: machineIds }, maintenanceDate: { gte: f.startDate, lte: f.endDate } }, _sum: { totalCost: true }, _count: true }),
  ]);

  const downtimeByMachine = new Map(downtime.map((d) => [d.machineId, { minutes: d._sum.durationMinutes ?? 0, count: d._count }]));
  const periodHours = (f.endDate.getTime() - f.startDate.getTime()) / 3600000;

  const rows = machines.map((m) => {
    const dt = downtimeByMachine.get(m.id) ?? { minutes: 0, count: 0 };
    return {
      id: m.id, machineCode: m.machineCode, machineType: m.machineType, productionLine: m.productionLine.name,
      status: m.status, healthScore: m.healthScore,
      availabilityPct: kpi.machineAvailabilityPct(periodHours, dt.minutes / 60),
      downtimeEvents: dt.count,
    };
  });

  const anomalyCount = telemetry.filter((t) => t.operatingStatus !== 'NORMAL').length;
  const preventiveCount = maintenance.filter((m) => m.maintenanceType === 'PREVENTIVE').reduce((s, m) => s + m._count, 0);
  const totalMaintenanceCount = maintenance.reduce((s, m) => s + m._count, 0);
  const maintenanceCost = maintenance.reduce((s, m) => s + (m._sum.totalCost ?? 0), 0);

  return {
    kpis: {
      machineCount: machines.length,
      avgHealthScore: kpi.round(machines.reduce((s, m) => s + m.healthScore, 0) / (machines.length || 1), 1),
      avgAvailabilityPct: kpi.round(rows.reduce((s, r) => s + r.availabilityPct, 0) / (rows.length || 1), 1),
      anomalyEvents: anomalyCount,
      preventiveMaintenancePct: kpi.preventiveMaintenancePct(preventiveCount, totalMaintenanceCount),
      maintenanceCost: kpi.round(maintenanceCost, 0),
    },
    machines: rows.sort((a, b) => a.healthScore - b.healthScore),
  };
}

export async function listMachines(f: ResolvedFilters, p: PaginationQuery) {
  const where = { ...(f.plantId && { plantId: f.plantId }) };
  const [data, total] = await Promise.all([
    prisma.machine.findMany({ where, ...paginationArgs(p), orderBy: { healthScore: p.sortDir }, include: { plant: { select: { name: true } }, productionLine: { select: { name: true } } } }),
    prisma.machine.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}

export async function getMachineTelemetry(machineId: string, f: ResolvedFilters) {
  return prisma.machineTelemetry.findMany({
    where: { machineId, timestamp: { gte: f.startDate, lte: f.endDate } },
    orderBy: { timestamp: 'asc' },
  });
}
