import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';
import { sanitizeUser } from './authService';

export async function listUsers(p: PaginationQuery) {
  const [data, total] = await Promise.all([
    prisma.user.findMany({ ...paginationArgs(p), orderBy: { createdAt: p.sortDir }, include: { plant: { select: { name: true } } } }),
    prisma.user.count(),
  ]);
  return paginatedResponse(data.map(sanitizeUser), total, p);
}

export async function createUser(params: { email: string; password: string; fullName: string; role: string; plantId?: string | null }) {
  const existing = await prisma.user.findUnique({ where: { email: params.email.toLowerCase() } });
  if (existing) throw ApiError.conflict('A user with this email already exists');
  const passwordHash = await bcrypt.hash(params.password, 10);
  const user = await prisma.user.create({ data: { email: params.email.toLowerCase(), passwordHash, fullName: params.fullName, role: params.role, plantId: params.plantId ?? null } });
  return sanitizeUser(user);
}

export async function updateUser(id: string, params: { role?: string; isActive?: boolean; plantId?: string | null; fullName?: string }) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('User not found');
  const updated = await prisma.user.update({ where: { id }, data: params });
  return sanitizeUser(updated);
}

export async function listAuditLogs(p: PaginationQuery) {
  const [data, total] = await Promise.all([
    prisma.auditLog.findMany({ ...paginationArgs(p), orderBy: { createdAt: p.sortDir }, include: { user: { select: { fullName: true, email: true } } } }),
    prisma.auditLog.count(),
  ]);
  return paginatedResponse(data, total, p);
}

export async function listPlants() {
  return prisma.plant.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { departments: true, productionLines: true, machines: true, employees: true } } } });
}

export async function listMachinesAdmin(p: PaginationQuery) {
  const [data, total] = await Promise.all([
    prisma.machine.findMany({ ...paginationArgs(p), orderBy: { machineCode: p.sortDir }, include: { plant: { select: { name: true } }, productionLine: { select: { name: true } } } }),
    prisma.machine.count(),
  ]);
  return paginatedResponse(data, total, p);
}

export async function listProductsAdmin(p: PaginationQuery) {
  const [data, total] = await Promise.all([
    prisma.product.findMany({ ...paginationArgs(p), orderBy: { sku: p.sortDir } }),
    prisma.product.count(),
  ]);
  return paginatedResponse(data, total, p);
}

export async function dataSources() {
  const [plants, machines, products, lastImport] = await Promise.all([
    prisma.plant.count(),
    prisma.machine.count(),
    prisma.product.count(),
    prisma.dataImport.findFirst({ orderBy: { createdAt: 'desc' } }),
  ]);
  // Describes the conceptual data-ingestion architecture (ERP/MES/manual/IoT/external)
  // referenced in the project brief; this demo populates all of them from the
  // synthetic generator rather than live connectors.
  return [
    { source: 'Production Systems / MES', status: 'CONNECTED (synthetic)', recordCount: machines, description: 'Machine master data and telemetry' },
    { source: 'ERP', status: 'CONNECTED (synthetic)', recordCount: products, description: 'Product, pricing and procurement master data' },
    { source: 'Manual Inputs', status: 'CONNECTED', recordCount: 0, description: 'CSV uploads via Data Import' },
    { source: 'IoT / Machine Data', status: 'CONNECTED (synthetic)', recordCount: machines, description: 'Machine telemetry stream' },
    { source: 'External Data', status: 'NOT CONFIGURED', recordCount: 0, description: 'Market / weather / logistics feeds (not wired in this demo)' },
    { source: 'Plants', status: 'CONNECTED', recordCount: plants, description: 'Organizational master data' },
    { source: 'Last CSV Import', status: lastImport ? lastImport.status : 'NONE', recordCount: lastImport?.validRows ?? 0, description: lastImport?.fileName ?? 'No imports yet' },
  ];
}
