import { prisma } from '../config/prisma';
import * as kpi from '../analytics/kpi';
import { ResolvedFilters } from './filters';
import { getExecutiveDashboard } from './dashboardService';
import { generateAiInsights } from '../ai/insights';
import { getQualityOverview } from './qualityService';
import { getDowntimeOverview } from './downtimeService';
import { getMaintenanceOverview } from './maintenanceService';
import { getInventoryOverview } from './inventoryService';

export async function buildExecutiveReport(f: ResolvedFilters) {
  const [dashboard, quality, downtime, maintenance, inventory, ai] = await Promise.all([
    getExecutiveDashboard(f),
    getQualityOverview(f),
    getDowntimeOverview(f),
    getMaintenanceOverview(f),
    getInventoryOverview(f),
    generateAiInsights(f),
  ]);
  return {
    generatedAt: new Date().toISOString(),
    period: { startDate: f.startDate, endDate: f.endDate },
    executiveSummary: ai.executiveSummary,
    kpis: dashboard.kpis,
    production: dashboard.trends.production,
    quality: quality.kpis,
    downtime: downtime.kpis,
    maintenance: maintenance.kpis,
    inventory: inventory.kpis,
    aiInsights: { risks: ai.risks, recommendations: ai.recommendations, trends: ai.trends },
  };
}

export async function buildOperationalReport(f: ResolvedFilters) {
  const [production, downtimeEvents, qualityIssues, maintenanceRecords] = await Promise.all([
    prisma.productionRecord.findMany({ where: { date: { gte: f.startDate, lte: f.endDate } }, include: { plant: { select: { name: true } }, productionLine: { select: { name: true } }, product: { select: { name: true, sku: true } } }, take: 5000 }),
    prisma.downtimeEvent.findMany({ where: { startTime: { gte: f.startDate, lte: f.endDate } }, include: { machine: { select: { machineCode: true } } }, take: 5000 }),
    prisma.qualityInspection.findMany({ where: { date: { gte: f.startDate, lte: f.endDate }, defectCategory: { not: null } }, include: { product: { select: { name: true } } }, take: 5000 }),
    prisma.maintenanceRecord.findMany({ where: { maintenanceDate: { gte: f.startDate, lte: f.endDate } }, include: { machine: { select: { machineCode: true } } }, take: 5000 }),
  ]);
  return { generatedAt: new Date().toISOString(), period: { startDate: f.startDate, endDate: f.endDate }, production, downtimeEvents, qualityIssues, maintenanceRecords };
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))];
  return lines.join('\n');
}

export { kpi };
