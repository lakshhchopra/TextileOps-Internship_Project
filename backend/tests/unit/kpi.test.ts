import { describe, expect, it } from 'vitest';
import * as kpi from '../../src/analytics/kpi';

describe('production KPIs', () => {
  it('computes achievement percentage', () => {
    expect(kpi.productionAchievementPct(900, 1000)).toBe(90);
    expect(kpi.productionAchievementPct(1100, 1000)).toBe(110);
  });

  it('returns 0 achievement when planned is 0 (no divide-by-zero)', () => {
    expect(kpi.productionAchievementPct(500, 0)).toBe(0);
  });

  it('computes growth percentage including negative growth', () => {
    expect(kpi.growthPct(120, 100)).toBe(20);
    expect(kpi.growthPct(80, 100)).toBe(-20);
  });

  it('treats growth from a zero baseline as 100% when current > 0', () => {
    expect(kpi.growthPct(50, 0)).toBe(100);
    expect(kpi.growthPct(0, 0)).toBe(0);
  });
});

describe('OEE components', () => {
  it('computes availability from planned vs downtime hours', () => {
    expect(kpi.availabilityPct(8, 1)).toBe(87.5);
    expect(kpi.availabilityPct(8, 8)).toBe(0);
  });

  it('caps performance at 130%', () => {
    expect(kpi.performancePct(2000, 1000)).toBe(130);
  });

  it('computes quality as accepted/produced', () => {
    expect(kpi.qualityPct(950, 1000)).toBe(95);
  });

  it('multiplies availability x performance x quality for OEE', () => {
    // 90% x 95% x 98% = 83.79%
    expect(kpi.oeePct(90, 95, 98)).toBeCloseTo(83.79, 2);
  });

  it('OEE is 0 when any component is 0', () => {
    expect(kpi.oeePct(0, 95, 98)).toBe(0);
  });
});

describe('quality KPIs', () => {
  it('computes defect rate', () => {
    expect(kpi.defectRatePct(50, 1000)).toBe(5);
  });

  it('computes rejection rate from inspections', () => {
    expect(kpi.rejectionRatePct(20, 200)).toBe(10);
  });

  it('computes first pass yield', () => {
    expect(kpi.firstPassYieldPct(940, 1000)).toBe(94);
  });
});

describe('downtime & maintenance KPIs', () => {
  it('computes MTBF and MTTR', () => {
    expect(kpi.mtbfHours(1000, 10)).toBe(100);
    expect(kpi.mttrHours(40, 10)).toBe(4);
  });

  it('returns 0 MTBF/MTTR when there are no failure events', () => {
    expect(kpi.mtbfHours(1000, 0)).toBe(0);
    expect(kpi.mttrHours(40, 0)).toBe(0);
  });

  it('computes machine availability', () => {
    expect(kpi.machineAvailabilityPct(720, 36)).toBe(95);
  });

  it('computes preventive maintenance share', () => {
    expect(kpi.preventiveMaintenancePct(70, 100)).toBe(70);
  });
});

describe('cost KPIs', () => {
  it('computes cost per unit', () => {
    expect(kpi.costPerUnit(50000, 1000)).toBe(50);
  });

  it('computes cost savings relative to a baseline', () => {
    // baseline 55/unit, current 50/unit, 1000 units -> 5000 savings
    expect(kpi.costSavings(55, 50, 1000)).toBe(5000);
  });

  it('computes negative savings (cost increase) correctly', () => {
    expect(kpi.costSavings(50, 55, 1000)).toBe(-5000);
  });

  it('computes gross margin percentage', () => {
    expect(kpi.grossMarginPct(1000, 700)).toBe(30);
  });
});

describe('sales KPIs', () => {
  it('computes average order value', () => {
    expect(kpi.averageOrderValue(100000, 50)).toBe(2000);
  });
});

describe('inventory KPIs', () => {
  it('computes inventory turnover and days of inventory', () => {
    const turnover = kpi.inventoryTurnover(1_200_000, 100_000);
    expect(turnover).toBe(12);
    expect(kpi.daysOfInventory(turnover)).toBeCloseTo(30.4, 1);
  });

  it('days of inventory is 0 when turnover is 0', () => {
    expect(kpi.daysOfInventory(0)).toBe(0);
  });
});

describe('workforce KPIs', () => {
  it('computes labor utilization', () => {
    expect(kpi.laborUtilizationPct(45, 5)).toBe(90);
  });

  it('computes productivity per labor hour', () => {
    expect(kpi.productivityPerLaborHour(900, 45)).toBe(20);
  });
});
