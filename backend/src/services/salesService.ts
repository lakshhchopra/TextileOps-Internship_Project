import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { aggregateTrend, pickBucketSize } from '../analytics/bucket';
import { ResolvedFilters } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getSalesOverview(f: ResolvedFilters) {
  const where = { orderDate: { gte: f.startDate, lte: f.endDate } };
  const orders = await prisma.salesOrder.findMany({ where, select: { orderDate: true, totalRevenue: true, totalCost: true, grossMargin: true, region: true, status: true, customer: { select: { segment: true } } } });
  const bucketSize = pickBucketSize(f.startDate, f.endDate);

  const revenue = orders.reduce((s, o) => s + o.totalRevenue, 0);
  const cost = orders.reduce((s, o) => s + o.totalCost, 0);

  const byRegion = new Map<string, number>();
  const bySegment = new Map<string, number>();
  for (const o of orders) {
    byRegion.set(o.region, (byRegion.get(o.region) ?? 0) + o.totalRevenue);
    bySegment.set(o.customer.segment, (bySegment.get(o.customer.segment) ?? 0) + o.totalRevenue);
  }

  const topProducts = await prisma.salesOrderLine.groupBy({
    by: ['productId'],
    where: { salesOrder: { orderDate: { gte: f.startDate, lte: f.endDate } } },
    _sum: { revenue: true, quantity: true },
    orderBy: { _sum: { revenue: 'desc' } },
    take: 10,
  });
  const products = await prisma.product.findMany({ where: { id: { in: topProducts.map((p) => p.productId) } }, select: { id: true, name: true, sku: true } });
  const productMap = new Map(products.map((p) => [p.id, p]));

  return {
    kpis: {
      totalRevenue: kpi.round(revenue, 0),
      totalOrders: orders.length,
      averageOrderValue: kpi.averageOrderValue(revenue, orders.length),
      grossMarginPct: kpi.grossMarginPct(revenue, cost),
      returnedOrders: orders.filter((o) => o.status === 'RETURNED').length,
    },
    trend: aggregateTrend(orders, (r) => r.orderDate, { revenue: (r) => r.totalRevenue, cost: (r) => r.totalCost, margin: (r) => r.grossMargin }, bucketSize),
    byRegion: Array.from(byRegion.entries()).map(([region, rev]) => ({ region, revenue: kpi.round(rev, 0) })).sort((a, b) => b.revenue - a.revenue),
    bySegment: Array.from(bySegment.entries()).map(([segment, rev]) => ({ segment, revenue: kpi.round(rev, 0) })),
    topProducts: topProducts.map((p) => ({ product: productMap.get(p.productId)?.name ?? 'Unknown', sku: productMap.get(p.productId)?.sku, revenue: kpi.round(p._sum.revenue ?? 0, 0), quantity: p._sum.quantity ?? 0 })),
  };
}

export async function listSalesOrders(f: ResolvedFilters, p: PaginationQuery) {
  const where = { orderDate: { gte: f.startDate, lte: f.endDate } };
  const [data, total] = await Promise.all([
    prisma.salesOrder.findMany({ where, ...paginationArgs(p), orderBy: { orderDate: p.sortDir }, include: { customer: { select: { name: true, segment: true } } } }),
    prisma.salesOrder.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}
