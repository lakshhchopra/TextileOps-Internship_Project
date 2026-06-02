import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getQualityOverview(f: ResolvedFilters) {
  const where = {
    date: { gte: f.startDate, lte: f.endDate },
    ...(f.productId && { productId: f.productId }),
    ...(f.machineId && { machineId: f.machineId }),
  };
  const inspections = await prisma.qualityInspection.findMany({
    where,
    select: { date: true, inspectedQty: true, defectQty: true, defectCategory: true, severity: true, firstPassYieldPct: true, product: { select: { subCategory: true } } },
  });
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const inspected = inspections.reduce((s, r) => s + r.inspectedQty, 0);
  const defects = inspections.reduce((s, r) => s + r.defectQty, 0);
  const avgFpy = inspections.length ? inspections.reduce((s, r) => s + r.firstPassYieldPct, 0) / inspections.length : 0;

  const byCategory = new Map<string, number>();
  for (const r of inspections) {
    if (!r.defectCategory) continue;
    byCategory.set(r.defectCategory, (byCategory.get(r.defectCategory) ?? 0) + r.defectQty);
  }
  const byProduct = new Map<string, { inspected: number; defects: number }>();
  for (const r of inspections) {
    const key = r.product.subCategory;
    const e = byProduct.get(key) ?? { inspected: 0, defects: 0 };
    e.inspected += r.inspectedQty; e.defects += r.defectQty;
    byProduct.set(key, e);
  }

  return {
    kpis: {
      rejectionRatePct: kpi.rejectionRatePct(defects, inspected),
      firstPassYieldPct: kpi.round(avgFpy, 1),
      totalInspected: Math.round(inspected),
      totalDefects: Math.round(defects),
    },
    trend: aggregateTrend(inspections, (r) => r.date, { inspected: (r) => r.inspectedQty, defects: (r) => r.defectQty }, bucketSize)
      .map((pt) => ({ ...pt, rejectionRatePct: kpi.rejectionRatePct(Number(pt.defects), Number(pt.inspected)) })),
    defectDistribution: Array.from(byCategory.entries()).map(([category, qty]) => ({ category, qty: Math.round(qty) })).sort((a, b) => b.qty - a.qty),
    byProduct: Array.from(byProduct.entries()).map(([subCategory, v]) => ({ subCategory, rejectionRatePct: kpi.rejectionRatePct(v.defects, v.inspected) })),
  };
}

export async function listQualityInspections(f: ResolvedFilters, p: PaginationQuery) {
  const where = { date: { gte: f.startDate, lte: f.endDate }, ...(f.productId && { productId: f.productId }) };
  const [data, total] = await Promise.all([
    prisma.qualityInspection.findMany({ where, ...paginationArgs(p), orderBy: { date: p.sortDir }, include: { product: { select: { name: true, sku: true } }, machine: { select: { machineCode: true } } } }),
    prisma.qualityInspection.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}
