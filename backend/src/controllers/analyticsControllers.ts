import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { dateRangeQuerySchema, paginationQuerySchema } from '../validators/common';
import { resolveFilters } from '../services/filters';

import * as dashboardService from '../services/dashboardService';
import * as productionService from '../services/productionService';
import * as qualityService from '../services/qualityService';
import * as downtimeService from '../services/downtimeService';
import * as machineService from '../services/machineService';
import * as maintenanceService from '../services/maintenanceService';
import * as salesService from '../services/salesService';
import * as inventoryService from '../services/inventoryService';
import * as costService from '../services/costService';
import * as energyService from '../services/energyService';
import * as supplyChainService from '../services/supplyChainService';
import * as alertService from '../services/alertService';
import { generateAiInsights } from '../ai/insights';
import { ApiError } from '../utils/ApiError';
import { z } from 'zod';

async function filtersFrom(req: Request) {
  return resolveFilters(dateRangeQuerySchema.parse(req.query));
}
function paginationFrom(req: Request) {
  return paginationQuerySchema.parse(req.query);
}

export const dashboard = asyncHandler(async (req: Request, res: Response) => {
  res.json(await dashboardService.getExecutiveDashboard(await filtersFrom(req)));
});

export const productionOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await productionService.getProductionOverview(await filtersFrom(req)));
});
export const productionList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await productionService.listProductionRecords(await filtersFrom(req), paginationFrom(req)));
});

export const qualityOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await qualityService.getQualityOverview(await filtersFrom(req)));
});
export const qualityList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await qualityService.listQualityInspections(await filtersFrom(req), paginationFrom(req)));
});

export const downtimeOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await downtimeService.getDowntimeOverview(await filtersFrom(req)));
});
export const downtimeList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await downtimeService.listDowntimeEvents(await filtersFrom(req), paginationFrom(req)));
});

export const machineOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await machineService.getMachineOverview(await filtersFrom(req)));
});
export const machineList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await machineService.listMachines(await filtersFrom(req), paginationFrom(req)));
});
export const machineTelemetry = asyncHandler(async (req: Request, res: Response) => {
  const id = z.string().parse(req.params.id);
  res.json(await machineService.getMachineTelemetry(id, await filtersFrom(req)));
});

export const maintenanceOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await maintenanceService.getMaintenanceOverview(await filtersFrom(req)));
});
export const maintenanceList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await maintenanceService.listMaintenanceRecords(await filtersFrom(req), paginationFrom(req)));
});

export const salesOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await salesService.getSalesOverview(await filtersFrom(req)));
});
export const salesList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await salesService.listSalesOrders(await filtersFrom(req), paginationFrom(req)));
});

export const inventoryOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await inventoryService.getInventoryOverview(await filtersFrom(req)));
});
export const inventoryList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await inventoryService.listInventoryItems(await filtersFrom(req), paginationFrom(req)));
});

export const costOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await costService.getCostOverview(await filtersFrom(req)));
});

export const energyOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await energyService.getEnergyOverview(await filtersFrom(req)));
});

export const supplyChainOverview = asyncHandler(async (req: Request, res: Response) => {
  res.json(await supplyChainService.getSupplyChainOverview(await filtersFrom(req)));
});
export const purchaseOrderList = asyncHandler(async (req: Request, res: Response) => {
  res.json(await supplyChainService.listPurchaseOrders(await filtersFrom(req), paginationFrom(req)));
});

export const alertList = asyncHandler(async (req: Request, res: Response) => {
  const q = z.object({ status: z.string().optional(), severity: z.string().optional(), type: z.string().optional() }).parse(req.query);
  res.json(await alertService.listAlerts(paginationFrom(req), q));
});
export const alertSummaryHandler = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await alertService.alertSummary());
});
export const alertResolve = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const id = z.string().parse(req.params.id);
  const status = z.enum(['ACKNOWLEDGED', 'RESOLVED']).parse(req.body.status);
  res.json(await alertService.resolveAlert(id, req.user.id, status));
});

export const aiInsights = asyncHandler(async (req: Request, res: Response) => {
  res.json(await generateAiInsights(await filtersFrom(req)));
});
