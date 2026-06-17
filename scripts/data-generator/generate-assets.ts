// Generates the static analytical result assets described in the project
// brief: ~30 PNG charts plus JSON/CSV KPI summaries under assets/results/.
// Reads the same SQLite database the API serves from and reuses the
// backend's own KPI formulas (backend/src/analytics/kpi.ts) and anomaly/
// forecast helpers, so these assets are guaranteed to agree with the live
// dashboard — one source of truth, not hand-typed numbers.
import path from 'node:path';
import fs from 'node:fs';
import sharp from 'sharp';

const dbPath = path.resolve(__dirname, '../../backend/prisma/dev.db');
process.env.DATABASE_URL = `file:${dbPath.replace(/\\/g, '/')}`;

 
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

import * as kpi from '../../backend/src/analytics/kpi';
import { linearForecast } from '../../backend/src/analytics/anomalies';
import { lineChartSvg, barChartSvg, donutChartSvg, heatmapSvg, BarDatum } from './chartSvg';

const OUT_DIR = path.resolve(__dirname, '../../assets/results');

function monthKey(d: Date): string {
  return new Date(d).toISOString().slice(0, 7);
}
function compact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1e7) return `${(n / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `${(n / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(0);
}
function pctFmt(n: number): string { return `${n.toFixed(0)}%`; }

async function saveChart(filename: string, svg: string) {
  await sharp(Buffer.from(svg)).png().toFile(path.join(OUT_DIR, filename));
  console.log(`  assets/results/${filename}`);
}

function monthlyBucket<T>(rows: T[], dateOf: (r: T) => Date, value: (r: T) => number): { labels: string[]; values: number[] } {
  const map = new Map<string, number>();
  for (const r of rows) {
    const k = monthKey(dateOf(r));
    map.set(k, (map.get(k) ?? 0) + value(r));
  }
  const labels = Array.from(map.keys()).sort();
  return { labels, values: labels.map((l) => map.get(l)!) };
}

function monthlyAvgBucket<T>(rows: T[], dateOf: (r: T) => Date, value: (r: T) => number): { labels: string[]; values: number[] } {
  const sums = new Map<string, { s: number; n: number }>();
  for (const r of rows) {
    const k = monthKey(dateOf(r));
    const e = sums.get(k) ?? { s: 0, n: 0 };
    e.s += value(r); e.n += 1;
    sums.set(k, e);
  }
  const labels = Array.from(sums.keys()).sort();
  return { labels, values: labels.map((l) => kpi.round(sums.get(l)!.s / sums.get(l)!.n, 2)) };
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log('\nGenerating analytical result assets from the live dataset...\n');

  const [production, downtime, quality, maintenance, telemetry, sales, salesLines, costs, energy, inventoryItems, movements, machines, plants, departments, _suppliers, purchaseOrders] = await Promise.all([
    prisma.productionRecord.findMany({ include: { plant: true, department: true, product: true } }),
    prisma.downtimeEvent.findMany({ include: { plant: true } }),
    prisma.qualityInspection.findMany(),
    prisma.maintenanceRecord.findMany(),
    prisma.machineTelemetry.findMany({ include: { machine: true } }),
    prisma.salesOrder.findMany(),
    prisma.salesOrderLine.findMany({ include: { product: true } }),
    prisma.costRecord.findMany(),
    prisma.energyRecord.findMany(),
    prisma.inventoryItem.findMany(),
    prisma.inventoryMovement.findMany(),
    prisma.machine.findMany({ include: { plant: true } }),
    prisma.plant.findMany(),
    prisma.department.findMany(),
    prisma.supplier.findMany(),
    prisma.purchaseOrder.findMany({ include: { supplier: true } }),
  ]);
  console.log(`Loaded ${production.length.toLocaleString()} production, ${downtime.length.toLocaleString()} downtime, ${sales.length.toLocaleString()} sales rows...\n`);

  // -----------------------------------------------------------------------
  // 1-3: Production
  // -----------------------------------------------------------------------
  const prodMonthly = monthlyBucket(production, (r: any) => r.date, (r: any) => r.producedQuantity);
  await saveChart('production-trend.png', lineChartSvg('Production Trend', prodMonthly.labels, [{ label: 'Produced', values: prodMonthly.values }], compact));

  const plannedMonthly = monthlyBucket(production, (r: any) => r.date, (r: any) => r.plannedQuantity);
  await saveChart('production-vs-target.png', lineChartSvg('Production vs Target', prodMonthly.labels, [
    { label: 'Planned', values: plannedMonthly.values, color: '#2a78d6' },
    { label: 'Produced', values: prodMonthly.values, color: '#1baf7a' },
  ], compact));

  const effMonthly = monthlyAvgBucket(production, (r: any) => r.date, (r: any) => r.efficiencyPct);
  await saveChart('efficiency-trend.png', lineChartSvg('Operational Efficiency Trend', effMonthly.labels, [{ label: 'Efficiency %', values: effMonthly.values }], pctFmt));

  // -----------------------------------------------------------------------
  // 4-7: Revenue / Cost
  // -----------------------------------------------------------------------
  const revMonthly = monthlyBucket(sales, (r: any) => r.orderDate, (r: any) => r.totalRevenue);
  await saveChart('revenue-trend.png', lineChartSvg('Revenue Trend', revMonthly.labels, [{ label: 'Revenue (INR)', values: revMonthly.values }], compact));

  const costMonthly = monthlyBucket(costs, (r: any) => r.date, (r: any) => r.amount);
  await saveChart('cost-trend.png', lineChartSvg('Cost Trend', costMonthly.labels, [{ label: 'Cost (INR)', values: costMonthly.values }], compact));

  const costByCategory = new Map<string, number>();
  for (const c of costs) costByCategory.set(c.category, (costByCategory.get(c.category) ?? 0) + c.amount);
  const costDist: BarDatum[] = Array.from(costByCategory.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  await saveChart('cost-distribution.png', donutChartSvg('Cost Distribution by Category', costDist, compact));

  const prodCostMonthly = monthlyBucket(production, (r: any) => r.date, (r: any) => r.productionCost);
  const acceptedMonthly = monthlyBucket(production, (r: any) => r.date, (r: any) => r.acceptedQuantity);
  const costPerUnitSeries = prodCostMonthly.labels.map((_, i) => kpi.costPerUnit(prodCostMonthly.values[i], acceptedMonthly.values[i] || 1));
  const baseline = costPerUnitSeries[0] || 0;
  const savingsSeries = costPerUnitSeries.map((c) => kpi.round((baseline - c) * 1000, 0)); // indexed to first-month baseline x1000 units, as a savings-trend proxy
  await saveChart('savings-trend.png', lineChartSvg('Cumulative Cost Savings Trend (vs. Month 1 baseline, per 1,000 units)', prodCostMonthly.labels, [{ label: 'Savings (INR)', values: savingsSeries }], compact));

  // -----------------------------------------------------------------------
  // 8-9: Downtime
  // -----------------------------------------------------------------------
  const downtimeMonthly = monthlyBucket(downtime, (r: any) => r.startTime, (r: any) => r.durationMinutes / 60);
  await saveChart('downtime-trend.png', lineChartSvg('Downtime Trend', downtimeMonthly.labels, [{ label: 'Downtime (hrs)', values: downtimeMonthly.values }]));

  const downtimeByReason = new Map<string, number>();
  for (const d of downtime) downtimeByReason.set(d.reasonCategory, (downtimeByReason.get(d.reasonCategory) ?? 0) + d.durationMinutes / 60);
  const reasonData: BarDatum[] = Array.from(downtimeByReason.entries()).map(([label, value]) => ({ label: label.replace(/_/g, ' '), value: kpi.round(value, 0) })).sort((a, b) => b.value - a.value);
  await saveChart('downtime-reasons.png', barChartSvg('Downtime by Reason', reasonData, (n) => `${n}h`, true));

  // -----------------------------------------------------------------------
  // 10-13: Machines
  // -----------------------------------------------------------------------
  const downtimeByPlant = new Map<string, number>();
  for (const d of downtime) downtimeByPlant.set(d.plant.name, (downtimeByPlant.get(d.plant.name) ?? 0) + d.durationMinutes / 60);
  const totalHoursByPlant = new Map<string, number>();
  for (const p of plants) totalHoursByPlant.set(p.name, 8 * 365 * 8); // approx planned hours/machine-slot over the 8yr window
  const availData: BarDatum[] = plants.map((p: any) => ({
    label: p.name,
    value: kpi.machineAvailabilityPct(totalHoursByPlant.get(p.name)!, downtimeByPlant.get(p.name) ?? 0),
  }));
  await saveChart('machine-availability.png', barChartSvg('Machine Availability by Plant', availData, pctFmt, true));

  const utilByType = new Map<string, { s: number; n: number }>();
  for (const t of telemetry) {
    const type = t.machine.machineType;
    const e = utilByType.get(type) ?? { s: 0, n: 0 };
    e.s += t.utilizationPct; e.n += 1;
    utilByType.set(type, e);
  }
  const utilData: BarDatum[] = Array.from(utilByType.entries()).map(([label, v]) => ({ label: label.replace(/_/g, ' '), value: kpi.round(v.s / v.n, 1) }));
  await saveChart('machine-utilization.png', barChartSvg('Avg Machine Utilization by Type', utilData, pctFmt, true));

  const failureEvents = downtime.filter((d: any) => ['MECHANICAL_FAILURE', 'ELECTRICAL_FAILURE', 'UNEXPECTED_BREAKDOWN'].includes(d.reasonCategory));
  const failuresByPlant = new Map<string, number>();
  const failureHoursByPlant = new Map<string, number>();
  for (const f of failureEvents) {
    failuresByPlant.set(f.plant.name, (failuresByPlant.get(f.plant.name) ?? 0) + 1);
    failureHoursByPlant.set(f.plant.name, (failureHoursByPlant.get(f.plant.name) ?? 0) + f.durationMinutes / 60);
  }
  const mtbfData: BarDatum[] = plants.map((p: any) => ({ label: p.name, value: kpi.mtbfHours(totalHoursByPlant.get(p.name)! - (downtimeByPlant.get(p.name) ?? 0), failuresByPlant.get(p.name) ?? 1) }));
  await saveChart('mtbf.png', barChartSvg('MTBF by Plant (hours)', mtbfData, (n) => `${compact(n)}h`, true));

  const mttrData: BarDatum[] = plants.map((p: any) => ({ label: p.name, value: kpi.mttrHours(failureHoursByPlant.get(p.name) ?? 0, failuresByPlant.get(p.name) ?? 1) }));
  await saveChart('mttr.png', barChartSvg('MTTR by Plant (hours)', mttrData, (n) => `${n}h`, true));

  // -----------------------------------------------------------------------
  // 14-15: Quality
  // -----------------------------------------------------------------------
  const qualityMonthly = monthlyBucket(production, (r: any) => r.date, (r: any) => r.acceptedQuantity);
  const qualityPctSeries = qualityMonthly.labels.map((_, i) => kpi.qualityPct(qualityMonthly.values[i], prodMonthly.values[i] || 1));
  await saveChart('quality-trend.png', lineChartSvg('Quality Trend', qualityMonthly.labels, [{ label: 'Quality %', values: qualityPctSeries }], pctFmt));

  const defectByCategory = new Map<string, number>();
  for (const q of quality) if (q.defectCategory) defectByCategory.set(q.defectCategory, (defectByCategory.get(q.defectCategory) ?? 0) + q.defectQty);
  const defectDist: BarDatum[] = Array.from(defectByCategory.entries()).map(([label, value]) => ({ label: label.replace(/_/g, ' '), value: Math.round(value) })).sort((a, b) => b.value - a.value);
  await saveChart('defect-distribution.png', donutChartSvg('Defect Distribution', defectDist, compact));

  // -----------------------------------------------------------------------
  // 16-17: Department / Product performance
  // -----------------------------------------------------------------------
  const deptMap = new Map(departments.map((d: any) => [d.id, d.name]));
  const effByDept = new Map<string, { s: number; n: number }>();
  for (const r of production as any[]) {
    const name = deptMap.get(r.departmentId) as string;
    const e = effByDept.get(name) ?? { s: 0, n: 0 };
    e.s += r.efficiencyPct; e.n += 1;
    effByDept.set(name, e);
  }
  const deptData: BarDatum[] = Array.from(effByDept.entries()).map(([label, v]) => ({ label, value: kpi.round(v.s / v.n, 1) })).sort((a, b) => b.value - a.value);
  await saveChart('department-performance.png', barChartSvg('Department Efficiency', deptData, pctFmt, true));

  const revByProduct = new Map<string, number>();
  for (const l of salesLines as any[]) revByProduct.set(l.product.name, (revByProduct.get(l.product.name) ?? 0) + l.revenue);
  const productData: BarDatum[] = Array.from(revByProduct.entries()).map(([label, value]) => ({ label, value: Math.round(value) })).sort((a, b) => b.value - a.value).slice(0, 10);
  await saveChart('product-performance.png', barChartSvg('Top Products by Revenue', productData, compact, true));

  // -----------------------------------------------------------------------
  // 18-19: Sales
  // -----------------------------------------------------------------------
  const revByRegion = new Map<string, number>();
  for (const s of sales as any[]) revByRegion.set(s.region, (revByRegion.get(s.region) ?? 0) + s.totalRevenue);
  const regionData: BarDatum[] = Array.from(revByRegion.entries()).map(([label, value]) => ({ label, value: Math.round(value) })).sort((a, b) => b.value - a.value).slice(0, 12);
  await saveChart('sales-region.png', barChartSvg('Sales by Region', regionData, compact, true));

  const qtyByProduct = new Map<string, number>();
  for (const l of salesLines as any[]) qtyByProduct.set(l.product.name, (qtyByProduct.get(l.product.name) ?? 0) + l.quantity);
  const qtyData: BarDatum[] = Array.from(qtyByProduct.entries()).map(([label, value]) => ({ label, value: Math.round(value) })).sort((a, b) => b.value - a.value).slice(0, 10);
  await saveChart('sales-products.png', barChartSvg('Top Products by Units Sold', qtyData, compact, true));

  // -----------------------------------------------------------------------
  // 20-21: Inventory
  // -----------------------------------------------------------------------
  const invMonthly = monthlyBucket(movements, (r: any) => r.movementDate, (r: any) => r.totalValue);
  await saveChart('inventory-trend.png', lineChartSvg('Net Inventory Movement Value Trend', invMonthly.labels, [{ label: 'Net Movement Value (INR)', values: invMonthly.values }], compact));

  const stockByType = new Map<string, number>();
  for (const i of inventoryItems as any[]) stockByType.set(i.itemType, (stockByType.get(i.itemType) ?? 0) + i.currentStock * i.unitCost);
  const invCatData: BarDatum[] = Array.from(stockByType.entries()).map(([label, value]) => ({ label: label.replace(/_/g, ' '), value: Math.round(value) }));
  await saveChart('inventory-category.png', donutChartSvg('Stock Value by Category', invCatData, compact));

  // -----------------------------------------------------------------------
  // 22: Supply chain
  // -----------------------------------------------------------------------
  const spendBySupplier = new Map<string, number>();
  for (const po of purchaseOrders as any[]) spendBySupplier.set(po.supplier.name, (spendBySupplier.get(po.supplier.name) ?? 0) + po.totalValue);
  const supplierData: BarDatum[] = Array.from(spendBySupplier.entries()).map(([label, value]) => ({ label, value: Math.round(value) })).sort((a, b) => b.value - a.value).slice(0, 10);
  await saveChart('supplier-performance.png', barChartSvg('Top Suppliers by Spend', supplierData, compact, true));

  // -----------------------------------------------------------------------
  // 23-24: Energy
  // -----------------------------------------------------------------------
  const energyMonthly = monthlyBucket(energy, (r: any) => r.date, (r: any) => r.consumption);
  await saveChart('energy-consumption.png', lineChartSvg('Energy Consumption Trend', energyMonthly.labels, [{ label: 'Consumption', values: energyMonthly.values }], compact));

  const energyByUtility = new Map<string, { consumption: number; output: number }>();
  for (const e of energy as any[]) {
    const entry = energyByUtility.get(e.utilityType) ?? { consumption: 0, output: 0 };
    entry.consumption += e.consumption; entry.output += e.productionUnitsOutput;
    energyByUtility.set(e.utilityType, entry);
  }
  const energyPerUnitData: BarDatum[] = Array.from(energyByUtility.entries()).map(([label, v]) => ({ label: label.replace(/_/g, ' '), value: kpi.round(kpi.safeDiv(v.consumption, v.output), 2) }));
  await saveChart('energy-per-unit.png', barChartSvg('Energy per Unit Output by Utility', energyPerUnitData, (n) => n.toFixed(2), true));

  // -----------------------------------------------------------------------
  // 25-26: Workforce / Maintenance
  // -----------------------------------------------------------------------
  const prodByDept = new Map<string, { accepted: number; laborHours: number }>();
  for (const r of production as any[]) {
    const name = deptMap.get(r.departmentId) as string;
    const e = prodByDept.get(name) ?? { accepted: 0, laborHours: 0 };
    e.accepted += r.acceptedQuantity; e.laborHours += r.laborHours;
    prodByDept.set(name, e);
  }
  const productivityData: BarDatum[] = Array.from(prodByDept.entries()).map(([label, v]) => ({ label, value: kpi.productivityPerLaborHour(v.accepted, v.laborHours) })).sort((a, b) => b.value - a.value);
  await saveChart('workforce-productivity.png', barChartSvg('Workforce Productivity by Department (units/labor-hr)', productivityData, (n) => n.toFixed(1), true));

  const maintCostMonthly = monthlyBucket(maintenance, (r: any) => r.maintenanceDate, (r: any) => r.totalCost);
  await saveChart('maintenance-cost.png', lineChartSvg('Maintenance Cost Trend', maintCostMonthly.labels, [{ label: 'Cost (INR)', values: maintCostMonthly.values }], compact));

  // -----------------------------------------------------------------------
  // 27-28: Heatmaps
  // -----------------------------------------------------------------------
  const years = Array.from(new Set(production.map((r: any) => new Date(r.date).getUTCFullYear()))).sort();
  const plantNames = plants.map((p: any) => p.name);
  const prodHeatmap = plantNames.map((pname: string) =>
    years.map((y) => production.filter((r: any) => r.plant.name === pname && new Date(r.date).getUTCFullYear() === y).reduce((s: number, r: any) => s + r.producedQuantity, 0)),
  );
  await saveChart('production-heatmap.png', heatmapSvg('Production Heatmap (Plant x Year)', plantNames, years.map(String), prodHeatmap));

  const downtimeHeatmap = plantNames.map((pname: string) =>
    years.map((y) => downtime.filter((d: any) => d.plant.name === pname && new Date(d.startTime).getUTCFullYear() === y).reduce((s: number, d: any) => s + d.durationMinutes / 60, 0)),
  );
  await saveChart('downtime-heatmap.png', heatmapSvg('Downtime Heatmap (Plant x Year)', plantNames, years.map(String), downtimeHeatmap));

  // -----------------------------------------------------------------------
  // 29: Forecast
  // -----------------------------------------------------------------------
  const forecastPeriods = 6;
  const forecastValues = linearForecast(prodMonthly.values, forecastPeriods);
  const lastDate = new Date(prodMonthly.labels[prodMonthly.labels.length - 1] + '-01');
  const forecastLabels = Array.from({ length: forecastPeriods }, (_, i) => {
    const d = new Date(lastDate); d.setMonth(d.getMonth() + i + 1); return monthKey(d);
  });
  const allLabels = [...prodMonthly.labels, ...forecastLabels];
  const historicalSeries = [...prodMonthly.values, ...Array(forecastPeriods).fill(NaN)];
  const forecastSeries = [...Array(prodMonthly.values.length - 1).fill(NaN), prodMonthly.values[prodMonthly.values.length - 1], ...forecastValues];
  await saveChart('forecast.png', lineChartSvg('Production Forecast (linear trend estimate)', allLabels, [
    { label: 'Historical', values: historicalSeries, color: '#2a78d6' },
    { label: 'Forecast', values: forecastSeries, color: '#eb6834' },
  ], compact));

  // -----------------------------------------------------------------------
  // 30: KPI comparison (first vs second half of dataset)
  // -----------------------------------------------------------------------
  const mid = Math.floor(production.length / 2);
  const sorted = [...production].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const firstHalf = sorted.slice(0, mid);
  const secondHalf = sorted.slice(mid);
  const halfKpi = (rows: any[]) => ({
    achievement: kpi.productionAchievementPct(rows.reduce((s, r) => s + r.producedQuantity, 0), rows.reduce((s, r) => s + r.plannedQuantity, 0)),
    quality: kpi.qualityPct(rows.reduce((s, r) => s + r.acceptedQuantity, 0), rows.reduce((s, r) => s + r.producedQuantity, 0)),
    efficiency: kpi.round(rows.reduce((s, r) => s + r.efficiencyPct, 0) / rows.length, 1),
  });
  const h1 = halfKpi(firstHalf); const h2 = halfKpi(secondHalf);
  await saveChart('kpi-comparison.png', barChartSvg('KPI Comparison: First Half vs Second Half of History', [
    { label: 'Achievement % (early)', value: h1.achievement }, { label: 'Achievement % (recent)', value: h2.achievement },
    { label: 'Quality % (early)', value: h1.quality }, { label: 'Quality % (recent)', value: h2.quality },
    { label: 'Efficiency % (early)', value: h1.efficiency }, { label: 'Efficiency % (recent)', value: h2.efficiency },
  ], pctFmt));

  // =========================================================================
  // JSON / CSV result summaries
  // =========================================================================
  console.log('\nWriting KPI summary files...');

  const totalProduced = production.reduce((s: number, r: any) => s + r.producedQuantity, 0);
  const totalPlanned = production.reduce((s: number, r: any) => s + r.plannedQuantity, 0);
  const totalAccepted = production.reduce((s: number, r: any) => s + r.acceptedQuantity, 0);
  const totalRevenue = sales.reduce((s: number, r: any) => s + r.totalRevenue, 0);
  const totalCost = costs.reduce((s: number, r: any) => s + r.amount, 0);
  const totalDowntimeHours = downtime.reduce((s: number, d: any) => s + d.durationMinutes / 60, 0);

  const kpiSummary = {
    generatedAt: new Date().toISOString(),
    datasetPeriod: { start: sorted[0]?.date, end: sorted[sorted.length - 1]?.date },
    production: { total: Math.round(totalProduced), achievementPct: kpi.productionAchievementPct(totalProduced, totalPlanned) },
    quality: { overallPct: kpi.qualityPct(totalAccepted, totalProduced) },
    revenue: { total: kpi.round(totalRevenue, 0) },
    cost: { total: kpi.round(totalCost, 0), costPerUnit: kpi.costPerUnit(totalCost, totalAccepted) },
    downtime: { totalHours: kpi.round(totalDowntimeHours, 0) },
    grossMarginPct: kpi.grossMarginPct(totalRevenue, sales.reduce((s: number, r: any) => s + r.totalCost, 0)),
  };
  fs.writeFileSync(path.join(OUT_DIR, 'kpi-summary.json'), JSON.stringify(kpiSummary, null, 2));
  console.log('  assets/results/kpi-summary.json');

  const resultsSummary = {
    generatedAt: new Date().toISOString(),
    chartsGenerated: 30,
    rowCounts: {
      production: production.length, downtime: downtime.length, quality: quality.length, maintenance: maintenance.length,
      telemetry: telemetry.length, sales: sales.length, costs: costs.length, energy: energy.length, movements: movements.length,
    },
  };
  fs.writeFileSync(path.join(OUT_DIR, 'results-summary.json'), JSON.stringify(resultsSummary, null, 2));
  console.log('  assets/results/results-summary.json');

  // Annual KPIs
  const annualRows = years.map((y) => {
    const rows = production.filter((r: any) => new Date(r.date).getUTCFullYear() === y);
    const produced = rows.reduce((s: number, r: any) => s + r.producedQuantity, 0);
    const planned = rows.reduce((s: number, r: any) => s + r.plannedQuantity, 0);
    const accepted = rows.reduce((s: number, r: any) => s + r.acceptedQuantity, 0);
    return { year: y, totalProduction: Math.round(produced), achievementPct: kpi.productionAchievementPct(produced, planned), qualityPct: kpi.qualityPct(accepted, produced) };
  });
  fs.writeFileSync(path.join(OUT_DIR, 'annual-kpis.csv'), toCsv(annualRows));
  console.log('  assets/results/annual-kpis.csv');

  fs.writeFileSync(path.join(OUT_DIR, 'monthly-kpis.csv'), toCsv(prodMonthly.labels.map((m, i) => ({
    month: m, totalProduction: Math.round(prodMonthly.values[i]), plannedProduction: Math.round(plannedMonthly.values[i]), efficiencyPct: effMonthly.values[i] ?? 0,
  }))));
  console.log('  assets/results/monthly-kpis.csv');

  fs.writeFileSync(path.join(OUT_DIR, 'department-kpis.csv'), toCsv(deptData.map((d) => ({ department: d.label, avgEfficiencyPct: d.value }))));
  console.log('  assets/results/department-kpis.csv');

  fs.writeFileSync(path.join(OUT_DIR, 'product-kpis.csv'), toCsv(productData.map((d) => ({ product: d.label, revenue: d.value }))));
  console.log('  assets/results/product-kpis.csv');

  fs.writeFileSync(path.join(OUT_DIR, 'machine-kpis.csv'), toCsv(machines.slice(0, 200).map((m: any) => ({ machineCode: m.machineCode, type: m.machineType, plant: m.plant.name, healthScore: m.healthScore }))));
  console.log('  assets/results/machine-kpis.csv');

  fs.writeFileSync(path.join(OUT_DIR, 'sales-kpis.csv'), toCsv(regionData.map((d) => ({ region: d.label, revenue: d.value }))));
  console.log('  assets/results/sales-kpis.csv');

  fs.writeFileSync(path.join(OUT_DIR, 'inventory-kpis.csv'), toCsv(invCatData.map((d) => ({ itemType: d.label, stockValue: d.value }))));
  console.log('  assets/results/inventory-kpis.csv');

  fs.writeFileSync(path.join(OUT_DIR, 'quality-kpis.csv'), toCsv(defectDist.map((d) => ({ defectCategory: d.label, quantity: d.value }))));
  console.log('  assets/results/quality-kpis.csv');

  console.log('\nDone. 30 charts + 9 summary files written to assets/results/.');
}

main()
  .catch((err) => { console.error(err); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
