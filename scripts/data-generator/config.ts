import 'dotenv/config';

export type DataScale = 'demo' | 'medium' | 'full';

export interface ScaleConfig {
  plants: number;
  departmentsPerPlant: number;
  productionLines: number;
  machines: number;
  products: number;
  rawMaterials: number;
  suppliers: number;
  customers: number;
  employees: number;
  warehouses: number;
  // sampling knobs for transactional volume
  telemetryEveryNDays: number; // per machine
  maintenanceAvgIntervalDays: number; // per machine
  qualityInspectionRate: number; // fraction of production records inspected
  downtimeRate: number; // fraction of line-days with a downtime event
  purchaseOrdersPerSupplierPerYear: number;
  salesOrdersPerCustomerPerYear: number;
  attendanceWeeksBack: number; // how many trailing weeks get attendance rows
}

export const SCALES: Record<DataScale, ScaleConfig> = {
  demo: {
    plants: 5,
    departmentsPerPlant: 4,
    productionLines: 14,
    machines: 90,
    products: 100,
    rawMaterials: 35,
    suppliers: 50,
    customers: 70,
    employees: 320,
    warehouses: 12,
    telemetryEveryNDays: 14,
    maintenanceAvgIntervalDays: 75,
    qualityInspectionRate: 0.2,
    downtimeRate: 0.18,
    purchaseOrdersPerSupplierPerYear: 6,
    salesOrdersPerCustomerPerYear: 14,
    attendanceWeeksBack: 104,
  },
  medium: {
    plants: 6,
    departmentsPerPlant: 5,
    productionLines: 24,
    machines: 160,
    products: 160,
    rawMaterials: 50,
    suppliers: 80,
    customers: 120,
    employees: 600,
    warehouses: 18,
    telemetryEveryNDays: 7,
    maintenanceAvgIntervalDays: 60,
    qualityInspectionRate: 0.25,
    downtimeRate: 0.2,
    purchaseOrdersPerSupplierPerYear: 8,
    salesOrdersPerCustomerPerYear: 18,
    attendanceWeeksBack: 156,
  },
  full: {
    plants: 8,
    departmentsPerPlant: 6,
    productionLines: 40,
    machines: 280,
    products: 250,
    rawMaterials: 80,
    suppliers: 120,
    customers: 200,
    employees: 2500,
    warehouses: 30,
    telemetryEveryNDays: 1,
    maintenanceAvgIntervalDays: 45,
    qualityInspectionRate: 0.35,
    downtimeRate: 0.22,
    purchaseOrdersPerSupplierPerYear: 12,
    salesOrdersPerCustomerPerYear: 30,
    attendanceWeeksBack: 417, // ~8 years
  },
};

export const DATA_SEED = Number(process.env.DATA_SEED ?? 20261005);
export const DATA_START_DATE = process.env.DATA_START_DATE ?? '2018-01-01';
export const DATA_END_DATE = process.env.DATA_END_DATE ?? '2025-12-31';
export const DATA_SCALE: DataScale = (process.env.DATA_SCALE as DataScale) ?? 'demo';

export const SCALE = SCALES[DATA_SCALE];

export function dateRange(): Date[] {
  const start = new Date(DATA_START_DATE);
  const end = new Date(DATA_END_DATE);
  const days: Date[] = [];
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    days.push(new Date(d));
  }
  return days;
}

export function monthsBetween(): Date[] {
  const start = new Date(DATA_START_DATE);
  const end = new Date(DATA_END_DATE);
  const months: Date[] = [];
  const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (d <= end) {
    months.push(new Date(d));
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return months;
}

/**
 * Operational "story" multiplier for a given date: lower efficiency / higher
 * downtime in the early years, a steady improvement period, occasional
 * setback years, and improved performance toward the end of the range. This
 * is the single source of realism that production, downtime, quality and
 * cost generators all read from, so trends stay correlated across tables.
 */
export function storyProgress(date: Date): number {
  const start = new Date(DATA_START_DATE).getTime();
  const end = new Date(DATA_END_DATE).getTime();
  return clamp01((date.getTime() - start) / (end - start));
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

// Years (0-indexed from start) that take a deliberate operational setback
// (equipment strain, a bad cotton season, a demand shock) so the 8-year
// trend isn't monotonically improving — this is called out by the spec.
export const SETBACK_YEAR_OFFSETS = [2, 5]; // e.g. 2020, 2023 given a 2018 start

export function yearOffset(date: Date): number {
  return date.getUTCFullYear() - new Date(DATA_START_DATE).getUTCFullYear();
}

export function isSetbackYear(date: Date): boolean {
  return SETBACK_YEAR_OFFSETS.includes(yearOffset(date));
}
