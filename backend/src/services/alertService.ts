import { prisma } from '../config/prisma';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';
import { ApiError } from '../utils/ApiError';

export async function listAlerts(p: PaginationQuery, filters: { status?: string; severity?: string; type?: string }) {
  const where = {
    ...(filters.status && { status: filters.status }),
    ...(filters.severity && { severity: filters.severity }),
    ...(filters.type && { type: filters.type }),
  };
  const [data, total] = await Promise.all([
    prisma.alert.findMany({ where, ...paginationArgs(p), orderBy: { createdAt: p.sortDir }, include: { plant: { select: { name: true } } } }),
    prisma.alert.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}

export async function alertSummary() {
  const [open, acknowledged, resolved, critical] = await Promise.all([
    prisma.alert.count({ where: { status: 'OPEN' } }),
    prisma.alert.count({ where: { status: 'ACKNOWLEDGED' } }),
    prisma.alert.count({ where: { status: 'RESOLVED' } }),
    prisma.alert.count({ where: { status: { in: ['OPEN', 'ACKNOWLEDGED'] }, severity: 'CRITICAL' } }),
  ]);
  return { open, acknowledged, resolved, critical };
}

export async function resolveAlert(id: string, userId: string, status: 'ACKNOWLEDGED' | 'RESOLVED') {
  const alert = await prisma.alert.findUnique({ where: { id } });
  if (!alert) throw ApiError.notFound('Alert not found');
  return prisma.alert.update({
    where: { id },
    data: { status, resolvedById: status === 'RESOLVED' ? userId : alert.resolvedById, resolvedAt: status === 'RESOLVED' ? new Date() : alert.resolvedAt },
  });
}
