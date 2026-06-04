import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { ResolvedFilters } from './filters';
import { PaginationQuery } from '../validators/common';
import { paginationArgs, paginatedResponse } from '../utils/pagination';

export async function getInventoryOverview(f: ResolvedFilters) {
  const items = await prisma.inventoryItem.findMany({
    where: { ...(f.plantId && { warehouse: { plantId: f.plantId } }) },
    select: { itemType: true, currentStock: true, unitCost: true, rawMaterial: { select: { name: true, reorderPoint: true } }, product: { select: { name: true } } },
  });

  const totalValue = items.reduce((s, i) => s + i.currentStock * i.unitCost, 0);
  const byType = new Map<string, number>();
  for (const i of items) byType.set(i.itemType, (byType.get(i.itemType) ?? 0) + i.currentStock * i.unitCost);

  const cogs = await prisma.salesOrderLine.aggregate({
    where: { salesOrder: { orderDate: { gte: f.startDate, lte: f.endDate } } },
    _sum: { cost: true },
  });
  const periodDays = Math.max(1, (f.endDate.getTime() - f.startDate.getTime()) / 86400000);
  const annualizedCogs = (cogs._sum.cost ?? 0) * (365 / periodDays);
  const turnover = kpi.inventoryTurnover(annualizedCogs, totalValue || 1);

  const lowStock = items
    .filter((i) => i.itemType === 'RAW_MATERIAL' && i.rawMaterial && i.currentStock < i.rawMaterial.reorderPoint)
    .map((i) => ({ material: i.rawMaterial!.name, currentStock: kpi.round(i.currentStock, 0), reorderPoint: i.rawMaterial!.reorderPoint }));

  return {
    kpis: {
      totalStockValue: kpi.round(totalValue, 0),
      inventoryTurnover: turnover,
      daysOfInventory: kpi.daysOfInventory(turnover),
      stockOutRiskItems: lowStock.length,
    },
    byCategory: Array.from(byType.entries()).map(([itemType, value]) => ({ itemType, value: kpi.round(value, 0) })),
    lowStock: lowStock.slice(0, 25),
  };
}

export async function listInventoryItems(f: ResolvedFilters, p: PaginationQuery) {
  const where = { ...(f.plantId && { warehouse: { plantId: f.plantId } }) };
  const [data, total] = await Promise.all([
    prisma.inventoryItem.findMany({ where, ...paginationArgs(p), orderBy: { currentStock: p.sortDir }, include: { warehouse: { select: { name: true } }, product: { select: { name: true } }, rawMaterial: { select: { name: true } } } }),
    prisma.inventoryItem.count({ where }),
  ]);
  return paginatedResponse(data, total, p);
}
