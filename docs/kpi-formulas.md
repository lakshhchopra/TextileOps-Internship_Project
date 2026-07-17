# KPI Formulas

Every KPI in TextileOps Intelligence is computed from the `ProductionRecord`,
`DowntimeEvent`, `QualityInspection`, `MaintenanceRecord`, `SalesOrder`,
`CostRecord`, and `InventoryItem` tables at query time — nothing is
hardcoded. This document is the single source of truth; the implementation
lives in [`backend/src/analytics/kpi.ts`](../backend/src/analytics/kpi.ts)
and should never diverge from it.

## Production

**Production Achievement %**
```
Achievement % = (Actual Produced Quantity / Planned Quantity) × 100
```

**Production Growth %** (period over period)
```
Growth % = ((Current Period Production − Prior Period Production) / Prior Period Production) × 100
```

**Production per Hour**
```
Production per Hour = Produced Quantity / Production Hours
```

## OEE (Overall Equipment Effectiveness)

**Availability %**
```
Availability % = (Planned Production Time − Downtime) / Planned Production Time × 100
```
Planned production time is 8 hours per shift record; downtime is read from `ProductionRecord.downtimeHours`.

**Performance %**
```
Performance % = Actual Output / (Available Time × Ideal Run Rate)
```
Approximated here as `Produced Quantity / Planned Quantity`, capped at 130%.

**Quality %**
```
Quality % = Accepted Quantity / Produced Quantity × 100
```

**Overall Efficiency (OEE)**
```
Efficiency % = Availability % × Performance % × Quality %   (each as a decimal, result as %)
```

## Quality

**Defect Rate %**
```
Defect Rate % = Rejected Quantity / Produced Quantity × 100
```

**Rejection Rate %** (quality inspections)
```
Rejection Rate % = Defect Quantity / Inspected Quantity × 100
```

**First Pass Yield %**
```
FPY % = Accepted Quantity (no rework) / Total Produced × 100
```

## Downtime & Maintenance

**MTBF (Mean Time Between Failures), hours**
```
MTBF = Total Uptime Hours / Number of Failure Events
```

**MTTR (Mean Time To Repair), hours**
```
MTTR = Total Downtime Hours (failures only) / Number of Failure Events
```

**Machine Availability %**
```
Availability % = (Total Time − Downtime) / Total Time × 100
```

**Preventive Maintenance %**
```
PM % = Preventive Maintenance Events / Total Maintenance Events × 100
```

## Cost

**Cost per Unit**
```
Cost per Unit = Total Production Cost / Total Accepted Quantity
```

**Cost Savings** (vs. a trailing baseline period of equal length)
```
Savings = Baseline Period Cost per Unit − Current Period Cost per Unit, × Current Period Volume
```

**Gross Margin %**
```
Gross Margin % = (Revenue − COGS) / Revenue × 100
```

## Sales

**Average Order Value**
```
AOV = Total Revenue / Number of Orders
```

**Revenue Growth %**
```
Growth % = ((Current Period Revenue − Prior Period Revenue) / Prior Period Revenue) × 100
```

## Inventory

**Inventory Turnover** (annualized)
```
Turnover = COGS (period, annualized) / Average Inventory Value
```

**Days of Inventory**
```
Days = 365 / Inventory Turnover
```

## Workforce

**Labor Utilization %**
```
Utilization % = Hours Worked / (Hours Worked + Idle/Absence Hours) × 100
```

**Productivity per Labor Hour**
```
Productivity = Accepted Quantity / Total Labor Hours
```

## Notes on normalization

All percentage KPIs are computed on raw ratios internally (0–1) and only
multiplied by 100 at the formatting boundary, to avoid compounding rounding
errors when KPIs like OEE multiply several percentages together.
