import { SeededRandom, round, clamp } from './rng';
import { genId } from './ids';
import { ScaleConfig, storyProgress, isSetbackYear, monthsBetween, dateRange } from './config';
import { MasterData } from './masterData';
import { ProductionCycleOutput } from './productionCycle';

export interface CommerceOutput {
  purchaseOrders: any[];
  purchaseOrderLines: any[];
  salesOrders: any[];
  salesOrderLines: any[];
  shipments: any[];
  costRecords: any[];
  energyRecords: any[];
  attendanceRecords: any[];
  alerts: any[];
}

export function generateCommerce(
  rng: SeededRandom,
  scale: ScaleConfig,
  master: MasterData,
  cycle: ProductionCycleOutput,
): CommerceOutput {
  const purchaseOrders: any[] = [];
  const purchaseOrderLines: any[] = [];
  const salesOrders: any[] = [];
  const salesOrderLines: any[] = [];
  const shipments: any[] = [];
  const costRecords: any[] = [];
  const energyRecords: any[] = [];
  const attendanceRecords: any[] = [];
  const alerts: any[] = [];

  const months = monthsBetween();
  const allDays = dateRange();

  // -------------------------------------------------------------------
  // Purchase orders
  // -------------------------------------------------------------------
  for (const supplier of master.suppliers) {
    const ordersTotal = Math.round(scale.purchaseOrdersPerSupplierPerYear * (months.length / 12));
    const orderMonths = rng.sample(months, Math.min(ordersTotal, months.length));
    const eligibleMaterials = master.rawMaterials.filter((r) => r.category === supplier.category);
    const materialPool = eligibleMaterials.length ? eligibleMaterials : master.rawMaterials;

    for (const month of orderMonths) {
      const progress = storyProgress(month);
      const orderDate = new Date(month.getFullYear(), month.getMonth(), rng.int(1, 25));
      const leadTimeDays = rng.int(7, 45);
      const expectedDate = new Date(orderDate.getTime() + leadTimeDays * 86400000);
      const onTimeChance = clamp(supplier.onTimeDeliveryPct / 100 + progress * 0.05, 0.3, 0.99);
      const delayed = !rng.bool(onTimeChance);
      const receivedDate = delayed
        ? new Date(expectedDate.getTime() + rng.int(2, 20) * 86400000)
        : new Date(expectedDate.getTime() - rng.int(0, 2) * 86400000);

      const lineCount = rng.int(1, 4);
      const lines = rng.sample(materialPool, Math.min(lineCount, materialPool.length));
      let totalValue = 0;
      const poId = genId('po');
      const poLinesForOrder: any[] = [];
      for (const material of lines) {
        const orderedQty = rng.int(500, 8000);
        const receivedQty = delayed && rng.bool(0.3) ? round(orderedQty * rng.float(0.6, 0.95), 0) : orderedQty;
        const unitPrice = round(material.standardCost * rng.float(0.95, 1.15), 2);
        const lineValue = round(orderedQty * unitPrice, 2);
        totalValue += lineValue;
        poLinesForOrder.push({
          id: genId('pol'),
          purchaseOrderId: poId,
          rawMaterialId: material.id,
          orderedQty,
          receivedQty,
          unitPrice,
          totalValue: lineValue,
          qualityScorePct: round(rng.float(80, 99.5), 1),
        });
      }
      purchaseOrderLines.push(...poLinesForOrder);
      purchaseOrders.push({
        id: poId,
        poNumber: `PO-${orderDate.getFullYear()}-${poId.slice(-6).toUpperCase()}`,
        supplierId: supplier.id,
        orderDate,
        expectedDate,
        receivedDate: receivedDate <= new Date() ? receivedDate : null,
        totalValue: round(totalValue, 2),
        status: delayed ? 'DELAYED' : receivedDate <= new Date() ? 'RECEIVED' : 'PENDING',
      });
    }
  }

  // -------------------------------------------------------------------
  // Sales orders (volume tracks the production/efficiency growth story)
  // -------------------------------------------------------------------
  const sellableProducts = master.products.filter((p) => p.category === 'GARMENT' || p.category === 'FABRIC');
  for (const customer of master.customers) {
    const ordersTotal = Math.round(scale.salesOrdersPerCustomerPerYear * (months.length / 12));
    const orderMonths = rng.sample(months, Math.min(ordersTotal, months.length));
    for (const month of orderMonths) {
      const progress = storyProgress(month);
      const setback = isSetbackYear(month) ? 1 : 0;
      const orderDate = new Date(month.getFullYear(), month.getMonth(), rng.int(1, 28));
      const soId = genId('so');
      const lineCount = rng.int(1, 5);
      const products = rng.sample(sellableProducts, Math.min(lineCount, sellableProducts.length));
      let totalRevenue = 0;
      let totalCost = 0;
      const linesForOrder: any[] = [];
      for (const product of products) {
        const demandFactor = clamp(0.7 + progress * 0.6 - setback * 0.12 + rng.normal(0, 0.08), 0.3, 1.8);
        const quantity = Math.max(1, Math.round(rng.int(20, 400) * demandFactor));
        const discountPct = round(rng.float(0, 12), 1);
        const taxPct = customer.segment === 'EXPORT' ? 0 : 18;
        const grossUnitPrice = product.sellingPrice * (1 - discountPct / 100);
        const revenue = round(quantity * grossUnitPrice, 2);
        const cost = round(quantity * product.standardCost, 2);
        totalRevenue += revenue;
        totalCost += cost;
        linesForOrder.push({
          id: genId('sol'),
          salesOrderId: soId,
          productId: product.id,
          quantity,
          unitPrice: product.sellingPrice,
          discountPct,
          taxPct,
          revenue,
          cost,
          grossMargin: round(revenue - cost, 2),
        });
      }
      salesOrderLines.push(...linesForOrder);
      const status = rng.pickWeighted([
        { value: 'DELIVERED', weight: 70 },
        { value: 'SHIPPED', weight: 15 },
        { value: 'CONFIRMED', weight: 10 },
        { value: 'RETURNED', weight: 3 },
        { value: 'CANCELLED', weight: 2 },
      ]);
      salesOrders.push({
        id: soId,
        orderNumber: `SO-${orderDate.getFullYear()}-${soId.slice(-6).toUpperCase()}`,
        customerId: customer.id,
        orderDate,
        region: customer.region,
        status,
        totalRevenue: round(totalRevenue, 2),
        totalCost: round(totalCost, 2),
        grossMargin: round(totalRevenue - totalCost, 2),
      });

      if (status === 'SHIPPED' || status === 'DELIVERED' || status === 'RETURNED') {
        const shipDate = new Date(orderDate.getTime() + rng.int(2, 10) * 86400000);
        shipments.push({
          id: genId('ship'),
          salesOrderId: soId,
          shipmentDate: shipDate,
          carrier: rng.pick(['BlueDart', 'Delhivery', 'DHL Express', 'FedEx', 'Gati', 'Maersk Line']),
          destination: customer.region,
          status: status === 'RETURNED' ? 'RETURNED' : rng.bool(0.9) ? 'DELIVERED' : 'DELAYED',
          freightCost: round(totalRevenue * rng.float(0.01, 0.05), 2),
        });
      }
    }
  }

  // -------------------------------------------------------------------
  // Cost records — monthly, per plant per category
  // -------------------------------------------------------------------
  const costCategories = ['RAW_MATERIAL', 'LABOR', 'ELECTRICITY', 'GAS', 'WATER', 'MAINTENANCE', 'LOGISTICS', 'PACKAGING', 'OVERHEAD', 'QUALITY', 'WASTE'];
  for (const plant of master.plants) {
    for (const month of months) {
      const progress = storyProgress(month);
      const setback = isSetbackYear(month) ? 1 : 0;
      const baseScale = rng.float(0.9, 1.1);
      for (const category of costCategories) {
        let base = 0;
        switch (category) {
          case 'RAW_MATERIAL': base = 3_500_000; break;
          case 'LABOR': base = 1_800_000; break;
          case 'ELECTRICITY': base = 900_000; break;
          case 'GAS': base = 400_000; break;
          case 'WATER': base = 120_000; break;
          case 'MAINTENANCE': base = 350_000; break;
          case 'LOGISTICS': base = 500_000; break;
          case 'PACKAGING': base = 250_000; break;
          case 'OVERHEAD': base = 700_000; break;
          case 'QUALITY': base = 150_000; break;
          case 'WASTE': base = 180_000; break;
        }
        // waste/maintenance/quality costs trend down with improving efficiency; others grow modestly with scale/inflation
        const efficiencyDriven = category === 'WASTE' || category === 'MAINTENANCE' || category === 'QUALITY';
        const trend = efficiencyDriven ? 1 - progress * 0.3 + setback * 0.15 : 1 + progress * 0.25 + setback * 0.08;
        const amount = round(base * baseScale * trend * rng.float(0.9, 1.1), 2);
        costRecords.push({
          id: genId('cost'),
          date: month,
          plantId: plant.id,
          departmentId: null,
          productId: null,
          category,
          amount,
        });
      }
    }
  }

  // -------------------------------------------------------------------
  // Energy records — weekly per plant, sampled utility types
  // -------------------------------------------------------------------
  const utilityTypes = [
    { type: 'ELECTRICITY', unit: 'kWh', base: 85000, costPerUnit: 8 },
    { type: 'GAS', unit: 'SCM', base: 22000, costPerUnit: 45 },
    { type: 'WATER', unit: 'KL', base: 4000, costPerUnit: 60 },
    { type: 'STEAM', unit: 'Ton', base: 1200, costPerUnit: 1800 },
    { type: 'COMPRESSED_AIR', unit: 'Nm3', base: 15000, costPerUnit: 3 },
  ];
  for (let i = 0; i < allDays.length; i += 7) {
    const weekDate = allDays[i];
    const progress = storyProgress(weekDate);
    const setback = isSetbackYear(weekDate) ? 1 : 0;
    for (const plant of master.plants) {
      const sampledUtilities = rng.sample(utilityTypes, 3);
      for (const u of sampledUtilities) {
        const efficiencyGain = 1 - progress * 0.18 + setback * 0.1; // energy per unit output improves over time
        const consumption = round(u.base * efficiencyGain * rng.float(0.85, 1.15), 1);
        const outputUnits = round(consumption / rng.float(3, 6), 1);
        energyRecords.push({
          id: genId('energy'),
          date: weekDate,
          plantId: plant.id,
          utilityType: u.type,
          consumption,
          unit: u.unit,
          cost: round(consumption * u.costPerUnit * rng.float(0.95, 1.1), 2),
          productionUnitsOutput: outputUnits,
        });
      }
    }
  }

  // -------------------------------------------------------------------
  // Attendance — weekly aggregate per employee, trailing N weeks
  // -------------------------------------------------------------------
  const activeEmployees = master.employees.filter((e) => e.status === 'ACTIVE');
  const weekStarts: Date[] = [];
  for (let i = allDays.length - 1; i >= 0 && weekStarts.length < scale.attendanceWeeksBack; i -= 7) {
    weekStarts.push(allDays[i]);
  }
  for (const emp of activeEmployees) {
    for (const weekDate of weekStarts) {
      const present = rng.bool(0.94);
      const hoursWorked = present ? round(rng.normal(48, 4, 30, 60), 1) : round(rng.float(0, 10), 1);
      attendanceRecords.push({
        id: genId('att'),
        employeeId: emp.id,
        date: weekDate,
        shift: emp.shiftPattern === 'ROTATING' ? rng.pick(['MORNING', 'EVENING', 'NIGHT']) : emp.shiftPattern,
        hoursWorked,
        overtimeHours: present ? round(Math.max(0, rng.normal(3, 2, 0, 16)), 1) : 0,
        status: present ? (hoursWorked < 40 ? 'HALF_DAY' : 'PRESENT') : rng.pick(['ABSENT', 'LEAVE']),
      });
    }
  }

  // -------------------------------------------------------------------
  // Alerts — derived from already-generated operational events
  // -------------------------------------------------------------------
  const criticalTelemetry = cycle.machineTelemetry.filter((t) => t.operatingStatus === 'CRITICAL');
  for (const t of rng.sample(criticalTelemetry, Math.min(criticalTelemetry.length, 400))) {
    const machine = master.machines.find((m) => m.id === t.machineId);
    alerts.push(buildAlert(rng, {
      plantId: machine?.plantId ?? null,
      type: t.vibrationMm > 5 ? 'HIGH_VIBRATION' : 'MACHINE_OVERHEATING',
      severity: 'CRITICAL',
      title: t.vibrationMm > 5 ? `High vibration detected on ${machine?.machineCode}` : `Overheating detected on ${machine?.machineCode}`,
      message: `Telemetry reading on ${new Date(t.timestamp).toDateString()} recorded ${t.vibrationMm > 5 ? `vibration of ${t.vibrationMm}mm/s` : `temperature of ${t.temperatureC}°C`}, exceeding safe operating thresholds.`,
      entityType: 'MACHINE', entityId: t.machineId, createdAt: t.timestamp,
    }));
  }

  const severeDowntime = cycle.downtimeEvents.filter((d) => d.severity === 'CRITICAL');
  for (const d of rng.sample(severeDowntime, Math.min(severeDowntime.length, 350))) {
    alerts.push(buildAlert(rng, {
      plantId: d.plantId,
      type: 'HIGH_DOWNTIME',
      severity: 'CRITICAL',
      title: `Critical downtime on production line`,
      message: `A ${d.reasonCategory.replace(/_/g, ' ').toLowerCase()} event caused ${round(d.durationMinutes / 60, 1)} hours of downtime, with an estimated cost impact of ₹${d.estimatedCostImpact.toLocaleString('en-IN')}.`,
      entityType: 'DOWNTIME_EVENT', entityId: d.id, createdAt: d.startTime,
    }));
  }

  const majorDefects = cycle.qualityInspections.filter((q) => q.severity === 'CRITICAL');
  for (const q of rng.sample(majorDefects, Math.min(majorDefects.length, 300))) {
    alerts.push(buildAlert(rng, {
      plantId: null,
      type: 'HIGH_DEFECT_RATE',
      severity: 'CRITICAL',
      title: `Critical quality defect detected`,
      message: `Inspection on ${new Date(q.date).toDateString()} found a ${q.defectCategory?.replace(/_/g, ' ').toLowerCase()} defect rated critical severity. Root cause: ${q.rootCause ?? 'under investigation'}.`,
      entityType: 'QUALITY_INSPECTION', entityId: q.id, createdAt: q.date,
    }));
  }

  const lowStockItems = cycle.inventoryItems.filter((i) => i.itemType === 'RAW_MATERIAL' && i.currentStock < 2000);
  for (const item of rng.sample(lowStockItems, Math.min(lowStockItems.length, 250))) {
    alerts.push(buildAlert(rng, {
      plantId: null,
      type: 'INVENTORY_SHORTAGE',
      severity: item.currentStock < 500 ? 'CRITICAL' : 'WARNING',
      title: `Low raw material stock`,
      message: `Current stock has fallen to ${item.currentStock.toLocaleString('en-IN')} units, below the configured reorder point.`,
      entityType: 'INVENTORY_ITEM', entityId: item.id, createdAt: allDays[allDays.length - 1],
    }));
  }

  const overdueMaintenanceCandidates = master.machines.filter(() => rng.bool(0.08));
  for (const m of overdueMaintenanceCandidates) {
    alerts.push(buildAlert(rng, {
      plantId: m.plantId,
      type: 'MAINTENANCE_OVERDUE',
      severity: 'WARNING',
      title: `Preventive maintenance overdue for ${m.machineCode}`,
      message: `${m.machineCode} has exceeded its ${m.maintenanceIntervalDays}-day maintenance interval without a logged service visit.`,
      entityType: 'MACHINE', entityId: m.id, createdAt: allDays[allDays.length - rng.int(1, 60)],
    }));
  }

  return { purchaseOrders, purchaseOrderLines, salesOrders, salesOrderLines, shipments, costRecords, energyRecords, attendanceRecords, alerts };
}

function buildAlert(rng: SeededRandom, a: { plantId: string | null; type: string; severity: string; title: string; message: string; entityType: string; entityId: string; createdAt: Date }) {
  const resolved = rng.bool(0.6);
  return {
    id: genId('alert'),
    plantId: a.plantId,
    type: a.type,
    severity: a.severity,
    title: a.title,
    message: a.message,
    entityType: a.entityType,
    entityId: a.entityId,
    status: resolved ? 'RESOLVED' : rng.bool(0.5) ? 'ACKNOWLEDGED' : 'OPEN',
    resolvedById: null,
    resolvedAt: resolved ? new Date(new Date(a.createdAt).getTime() + rng.int(1, 72) * 3600000) : null,
    createdAt: a.createdAt,
  };
}
