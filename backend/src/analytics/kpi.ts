// Pure KPI formula functions — see docs/kpi-formulas.md for the
// specification each of these implements. Kept dependency-free (no Prisma,
// no I/O) so they're trivially unit-testable and reusable by both the API
// layer and the asset-generation script.

export function safeDiv(numerator: number, denominator: number): number {
  if (!denominator) return 0;
  return numerator / denominator;
}

export function pct(ratio: number): number {
  return round(ratio * 100, 2);
}

export function round(value: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * f) / f;
}

// --- Production -----------------------------------------------------------

export function productionAchievementPct(actual: number, planned: number): number {
  return pct(safeDiv(actual, planned));
}

export function growthPct(current: number, prior: number): number {
  if (!prior) return current > 0 ? 100 : 0;
  return pct(safeDiv(current - prior, prior));
}

export function productionPerHour(produced: number, hours: number): number {
  return round(safeDiv(produced, hours), 2);
}

// --- OEE --------------------------------------------------------------------

export function availabilityPct(plannedHours: number, downtimeHours: number): number {
  return pct(safeDiv(plannedHours - downtimeHours, plannedHours));
}

export function performancePct(actualOutput: number, plannedOutput: number): number {
  return pct(Math.min(safeDiv(actualOutput, plannedOutput), 1.3));
}

export function qualityPct(accepted: number, produced: number): number {
  return pct(safeDiv(accepted, produced));
}

/** Overall Equipment Effectiveness: Availability x Performance x Quality */
export function oeePct(availability: number, performance: number, quality: number): number {
  return pct((availability / 100) * (performance / 100) * (quality / 100));
}

// --- Quality ----------------------------------------------------------------

export function defectRatePct(rejected: number, produced: number): number {
  return pct(safeDiv(rejected, produced));
}

export function rejectionRatePct(defectQty: number, inspectedQty: number): number {
  return pct(safeDiv(defectQty, inspectedQty));
}

export function firstPassYieldPct(acceptedNoRework: number, totalProduced: number): number {
  return pct(safeDiv(acceptedNoRework, totalProduced));
}

// --- Downtime & maintenance ---------------------------------------------

export function mtbfHours(totalUptimeHours: number, failureEvents: number): number {
  return round(safeDiv(totalUptimeHours, failureEvents), 1);
}

export function mttrHours(totalDowntimeHours: number, failureEvents: number): number {
  return round(safeDiv(totalDowntimeHours, failureEvents), 1);
}

export function machineAvailabilityPct(totalHours: number, downtimeHours: number): number {
  return pct(safeDiv(totalHours - downtimeHours, totalHours));
}

export function preventiveMaintenancePct(preventiveEvents: number, totalEvents: number): number {
  return pct(safeDiv(preventiveEvents, totalEvents));
}

// --- Cost ---------------------------------------------------------------

export function costPerUnit(totalCost: number, acceptedQty: number): number {
  return round(safeDiv(totalCost, acceptedQty), 2);
}

export function costSavings(baselineCostPerUnit: number, currentCostPerUnit: number, currentVolume: number): number {
  return round((baselineCostPerUnit - currentCostPerUnit) * currentVolume, 2);
}

export function grossMarginPct(revenue: number, cogs: number): number {
  return pct(safeDiv(revenue - cogs, revenue));
}

// --- Sales ----------------------------------------------------------------

export function averageOrderValue(totalRevenue: number, orderCount: number): number {
  return round(safeDiv(totalRevenue, orderCount), 2);
}

// --- Inventory --------------------------------------------------------------

export function inventoryTurnover(annualizedCogs: number, averageInventoryValue: number): number {
  return round(safeDiv(annualizedCogs, averageInventoryValue), 2);
}

export function daysOfInventory(turnover: number): number {
  if (!turnover) return 0;
  return round(365 / turnover, 1);
}

// --- Workforce --------------------------------------------------------------

export function laborUtilizationPct(hoursWorked: number, idleHours: number): number {
  return pct(safeDiv(hoursWorked, hoursWorked + idleHours));
}

export function productivityPerLaborHour(acceptedQty: number, laborHours: number): number {
  return round(safeDiv(acceptedQty, laborHours), 2);
}
