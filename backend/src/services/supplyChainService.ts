import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { ResolvedFilters } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getSupplyChainOverview(f: ResolvedFilters) {
  const orders = await prisma.purchaseOrder.findMany({
    where: { orderDate: { gte: f.startDate, lte: f.endDate } },
    select: { orderDate: true, expectedDate: true, receivedDate: true, status: true, totalValue: true, supplier: { select: { id: true, name: true, qualityScorePct: true, onTimeDeliveryPct: true } } },
  });

  const delayed = orders.filter((o) => o.status === 'DELAYED').length;
  const onTime = orders.filter((o) => o.receivedDate && o.receivedDate <= o.expectedDate).length;
  const received = orders.filter((o) => o.receivedDate).length;
  const totalSpend = orders.reduce((s, o) => s + o.totalValue, 0);

  const bySupplier = new Map<string, { name: string; spend: number; orders: number; onTimeDeliveryPct: number; qualityScorePct: number }>();
  for (const o of orders) {
    const e = bySupplier.get(o.supplier.id) ?? { name: o.supplier.name, spend: 0, orders: 0, onTimeDeliveryPct: o.supplier.onTimeDeliveryPct, qualityScorePct: o.supplier.qualityScorePct };
    e.spend += o.totalValue; e.orders += 1;
    bySupplier.set(o.supplier.id, e);
  }

  return {
    kpis: {
      totalPurchaseOrders: orders.length,
      onTimeDeliveryPct: kpi.pct(kpi.safeDiv(onTime, received || 1)),
      delayedOrders: delayed,
      totalProcurementSpend: kpi.round(totalSpend, 0),
    },
    topSuppliers: Array.from(bySupplier.values()).sort((a, b) => b.spend - a.spend).slice(0, 15).map((s) => ({ ...s, spend: kpi.round(s.spend, 0) })),
  };
}

export async function listPurchaseOrders(f: ResolvedFilters, p: PaginationQuery) {
  const where = { orderDate: { gte: f.startDate, lte: f.endDate } };
  const [data, total] = await Promise.all([
    prisma.purchaseOrder.findMany({ where, ...paginationArgs(p), orderBy: { orderDate: p.sortDir }, include: { supplier: { select: { name: true, region: true } } } }),
    prisma.purchaseOrder.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}
