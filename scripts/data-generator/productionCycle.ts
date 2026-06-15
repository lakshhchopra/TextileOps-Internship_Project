import { SeededRandom, clamp, round } from './rng';
import { genId } from './ids';
import { ScaleConfig, storyProgress, isSetbackYear } from './config';
import * as C from './catalogs';
import { MasterData } from './masterData';

export interface ProductionCycleOutput {
  productionRecords: any[];
  machineTelemetry: any[];
  downtimeEvents: any[];
  maintenanceRecords: any[];
  qualityInspections: any[];
  inventoryItems: any[];
  inventoryMovements: any[];
}

interface MachineState {
  healthScore: number;
  daysSinceMaintenance: number;
  machine: any;
}

const PROCESS_TO_RAW_CATEGORY: Record<string, string[]> = {
  SPINNING: ['FIBER'],
  WEAVING: ['FIBER', 'DYE_CHEMICAL'],
  KNITTING: ['FIBER', 'DYE_CHEMICAL'],
  DYEING: ['DYE_CHEMICAL'],
  PRINTING: ['DYE_CHEMICAL'],
  FINISHING: ['DYE_CHEMICAL'],
  CUTTING: ['TRIM'],
  STITCHING: ['TRIM', 'PACKAGING'],
  ASSEMBLY: ['TRIM', 'PACKAGING'],
  PACKAGING: ['PACKAGING'],
};

const DOWNTIME_DURATION_MIN: Record<string, [number, number]> = {
  MECHANICAL_FAILURE: [60, 480],
  ELECTRICAL_FAILURE: [30, 300],
  PREVENTIVE_MAINTENANCE: [120, 360],
  MATERIAL_SHORTAGE: [30, 240],
  QUALITY_ISSUE: [20, 120],
  OPERATOR_SHORTAGE: [30, 180],
  CHANGEOVER: [15, 90],
  UTILITY_FAILURE: [30, 240],
  UNEXPECTED_BREAKDOWN: [90, 600],
  OTHER: [15, 120],
};

export function generateProductionCycle(
  rng: SeededRandom,
  scale: ScaleConfig,
  days: Date[],
  master: MasterData,
): ProductionCycleOutput {
  const productionRecords: any[] = [];
  const machineTelemetry: any[] = [];
  const downtimeEvents: any[] = [];
  const maintenanceRecords: any[] = [];
  const qualityInspections: any[] = [];
  const inventoryItems: any[] = [];
  const inventoryMovements: any[] = [];

  // --- Inventory items: one per (plant, rawMaterial) and (plant, product) ---
  const rawMatWarehouseByPlant = new Map<string, any>();
  const fgWarehouseByPlant = new Map<string, any>();
  const rawMatWarehouses = master.warehouses.filter((w) => w.warehouseType === 'RAW_MATERIAL');
  const fgWarehouses = master.warehouses.filter((w) => w.warehouseType === 'FINISHED_GOODS');
  for (const plant of master.plants) {
    rawMatWarehouseByPlant.set(plant.id, rawMatWarehouses.find((w) => w.plantId === plant.id) ?? rawMatWarehouses[0] ?? master.warehouses[0]);
    fgWarehouseByPlant.set(plant.id, fgWarehouses.find((w) => w.plantId === plant.id) ?? fgWarehouses[0] ?? master.warehouses[0]);
  }

  const rawMatInventoryByPlantMaterial = new Map<string, any>(); // key plantId|rawMaterialId
  for (const plant of master.plants) {
    for (const rm of master.rawMaterials) {
      const wh = rawMatWarehouseByPlant.get(plant.id);
      const item = {
        id: genId('invitem'),
        warehouseId: wh.id,
        productId: null,
        rawMaterialId: rm.id,
        itemType: 'RAW_MATERIAL',
        openingStock: rng.int(5000, 40000),
        currentStock: 0,
        unitCost: rm.standardCost,
      };
      item.currentStock = item.openingStock;
      inventoryItems.push(item);
      rawMatInventoryByPlantMaterial.set(`${plant.id}|${rm.id}`, item);
    }
  }

  const fgInventoryByPlantProduct = new Map<string, any>();
  for (const plant of master.plants) {
    for (const p of master.products) {
      const wh = fgWarehouseByPlant.get(plant.id);
      const item = {
        id: genId('invitem'),
        warehouseId: wh.id,
        productId: p.id,
        rawMaterialId: null,
        itemType: 'FINISHED_GOODS',
        openingStock: 0,
        currentStock: 0,
        unitCost: p.standardCost,
      };
      inventoryItems.push(item);
      fgInventoryByPlantProduct.set(`${plant.id}|${p.id}`, item);
    }
  }

  // --- Machine runtime state --------------------------------------------
  const machineStates = new Map<string, MachineState>();
  for (const m of master.machines) {
    machineStates.set(m.id, { healthScore: m.healthScore, daysSinceMaintenance: rng.int(0, m.maintenanceIntervalDays), machine: m });
  }

  const productsByCategory: Record<string, any[]> = { YARN: [], FABRIC: [], GARMENT: [] };
  for (const p of master.products) productsByCategory[p.category].push(p);
  const processToProductCategory: Record<string, string> = {
    SPINNING: 'YARN', WEAVING: 'FABRIC', KNITTING: 'FABRIC', DYEING: 'FABRIC',
    PRINTING: 'FABRIC', FINISHING: 'FABRIC', CUTTING: 'GARMENT', STITCHING: 'GARMENT',
    ASSEMBLY: 'GARMENT', PACKAGING: 'GARMENT',
  };

  const machinesByLine = new Map<string, any[]>();
  for (const m of master.machines) {
    const arr = machinesByLine.get(m.productionLineId) ?? [];
    arr.push(m);
    machinesByLine.set(m.productionLineId, arr);
  }

  let telemetryDayCounter = 0;

  for (const date of days) {
    const progress = storyProgress(date);
    const setback = isSetbackYear(date) ? 1 : 0;
    telemetryDayCounter++;
    const dayOfWeek = date.getUTCDay();
    const isWeekend = dayOfWeek === 0; // Sunday off for most lines

    for (const line of master.productionLines) {
      const lineMachines = machinesByLine.get(line.id) ?? [];
      if (lineMachines.length === 0) continue;
      const machine = rng.pick(lineMachines);
      const state = machineStates.get(machine.id)!;
      state.daysSinceMaintenance++;

      // --- Maintenance scheduling -------------------------------------
      const dueForMaintenance = state.daysSinceMaintenance >= machine.maintenanceIntervalDays * rng.float(0.8, 1.3);
      if (dueForMaintenance && rng.bool(0.6)) {
        const laborCost = rng.int(1500, 6000);
        const sparePartsCost = rng.int(0, 8000);
        maintenanceRecords.push({
          id: genId('maint'),
          machineId: machine.id,
          maintenanceDate: date,
          maintenanceType: 'PREVENTIVE',
          technician: `${rng.pick(C.FIRST_NAMES)} ${rng.pick(C.LAST_NAMES)}`,
          sparePartsCost,
          laborCost,
          totalCost: laborCost + sparePartsCost,
          downtimeHours: round(rng.float(1, 6), 1),
          issueDescription: 'Scheduled preventive maintenance per maintenance interval.',
          resolutionNotes: 'Routine service completed; machine returned to normal operation.',
          status: 'COMPLETED',
        });
        state.daysSinceMaintenance = 0;
        state.healthScore = clamp(state.healthScore + rng.float(8, 20), 60, 100);
      }

      // Health naturally degrades with age/usage, improves with story-era better practices
      state.healthScore = clamp(
        state.healthScore - rng.float(0.02, 0.12) + progress * 0.01 - setback * 0.03,
        35,
        100,
      );

      // --- Downtime ------------------------------------------------------
      const healthRisk = (100 - state.healthScore) / 100;
      const downtimeProb = clamp(scale.downtimeRate * (0.5 + healthRisk * 1.3) * (1 - progress * 0.35) * (1 + setback * 0.4), 0.02, 0.6);
      let downtimeHoursToday = 0;
      if (rng.bool(downtimeProb)) {
        const reason = pickDowntimeReason(rng, healthRisk);
        const [minD, maxD] = DOWNTIME_DURATION_MIN[reason];
        const durationMinutes = rng.int(minD, maxD);
        downtimeHoursToday = durationMinutes / 60;
        const severity = durationMinutes > 300 ? 'CRITICAL' : durationMinutes > 120 ? 'HIGH' : durationMinutes > 60 ? 'MEDIUM' : 'LOW';
        const startHour = rng.int(0, 20);
        const startTime = new Date(date);
        startTime.setUTCHours(startHour, rng.int(0, 59));
        const endTime = new Date(startTime.getTime() + durationMinutes * 60000);
        const productionImpactUnits = round(durationMinutes * rng.float(0.5, 2.5), 1);
        downtimeEvents.push({
          id: genId('down'),
          plantId: line.plantId,
          departmentId: line.departmentId,
          productionLineId: line.id,
          machineId: machine.id,
          startTime,
          endTime,
          durationMinutes,
          reasonCategory: reason,
          severity,
          productionImpactUnits,
          estimatedCostImpact: round(productionImpactUnits * rng.float(30, 90), 2),
        });
        if (reason === 'MECHANICAL_FAILURE' || reason === 'UNEXPECTED_BREAKDOWN') {
          state.healthScore = clamp(state.healthScore - rng.float(3, 10), 35, 100);
          if (rng.bool(0.5)) {
            const laborCost = rng.int(2000, 9000);
            const sparePartsCost = rng.int(1000, 15000);
            maintenanceRecords.push({
              id: genId('maint'),
              machineId: machine.id,
              maintenanceDate: date,
              maintenanceType: 'CORRECTIVE',
              technician: `${rng.pick(C.FIRST_NAMES)} ${rng.pick(C.LAST_NAMES)}`,
              sparePartsCost,
              laborCost,
              totalCost: laborCost + sparePartsCost,
              downtimeHours: round(downtimeHoursToday, 1),
              issueDescription: `Corrective repair following ${reason.replace(/_/g, ' ').toLowerCase()}.`,
              resolutionNotes: 'Fault isolated and resolved; machine recommissioned.',
              status: 'COMPLETED',
            });
            state.daysSinceMaintenance = 0;
            state.healthScore = clamp(state.healthScore + rng.float(10, 18), 35, 100);
          }
        }
      }

      if (isWeekend && rng.bool(0.7)) continue; // most lines run reduced/no Sunday shift

      // --- Telemetry (sampled) --------------------------------------------
      if (telemetryDayCounter % scale.telemetryEveryNDays === 0) {
        const opStatus = state.healthScore < 55 ? 'CRITICAL' : state.healthScore < 75 ? 'WARNING' : 'NORMAL';
        machineTelemetry.push({
          id: genId('tel'),
          machineId: machine.id,
          timestamp: date,
          temperatureC: round(rng.normal(opStatus === 'CRITICAL' ? 78 : 60, 8, 30, 110), 1),
          vibrationMm: round(rng.normal(opStatus === 'CRITICAL' ? 6.5 : 2.8, 1.2, 0.2, 12), 2),
          energyKwh: round(rng.normal(machine.capacityUnitsPerHr * 0.08, 3, 1, 500), 1),
          speedRpm: round(rng.normal(1500, 200, 200, 3000), 0),
          pressureBar: round(rng.normal(5.5, 1, 0.5, 12), 2),
          utilizationPct: round(clamp(rng.normal(70 + progress * 15, 12), 10, 100), 1),
          operatingStatus: opStatus,
          errorCode: opStatus === 'CRITICAL' ? rng.pick(['E-101', 'E-204', 'E-317', 'E-450']) : null,
          productionRate: round(rng.normal(machine.capacityUnitsPerHr * 0.75, 10, 0), 1),
        });
      }

      // --- Production ------------------------------------------------------
      const shift = C.SHIFTS[(line.productionLines ?? 0 + date.getUTCDate()) % 3] ?? rng.pick(C.SHIFTS);
      const availableHours = clamp(8 - downtimeHoursToday, 0, 8);
      const performanceFactor = clamp(0.55 + progress * 0.25 - healthRisk * 0.3 - setback * 0.08 + rng.normal(0, 0.05), 0.3, 1.05);
      const plannedQuantity = round(line.capacityPerShift / 3, 0);
      const producedQuantity = round(plannedQuantity * performanceFactor * (availableHours / 8), 0);
      const qualityFactor = clamp(0.88 + progress * 0.09 - healthRisk * 0.25 - setback * 0.04 + rng.normal(0, 0.02), 0.55, 0.995);
      const acceptedQuantity = round(producedQuantity * qualityFactor, 0);
      const rejectedQuantity = Math.max(0, producedQuantity - acceptedQuantity);

      const productCategory = processToProductCategory[line.processType] ?? 'GARMENT';
      const productPool = productsByCategory[productCategory];
      const product = productPool.length ? rng.pick(productPool) : rng.pick(master.products);

      const laborHours = round(availableHours * rng.float(1.8, 3.2), 1);
      const energyConsumption = round(producedQuantity * rng.float(0.15, 0.6), 1);

      // Raw material consumption -> inventory reduction
      const rawCategories = PROCESS_TO_RAW_CATEGORY[line.processType] ?? ['PACKAGING'];
      const eligibleRaw = master.rawMaterials.filter((r) => rawCategories.includes(r.category));
      const rawMaterial = eligibleRaw.length ? rng.pick(eligibleRaw) : rng.pick(master.rawMaterials);
      const rawMaterialQty = round(producedQuantity * rng.float(0.3, 1.1), 1);

      const invKey = `${line.plantId}|${rawMaterial.id}`;
      const rawInvItem = rawMatInventoryByPlantMaterial.get(invKey);
      if (rawInvItem) {
        rawInvItem.currentStock = round(Math.max(0, rawInvItem.currentStock - rawMaterialQty), 1);
        if (rng.bool(0.5)) {
          inventoryMovements.push({
            id: genId('mov'),
            inventoryItemId: rawInvItem.id,
            warehouseId: rawInvItem.warehouseId,
            movementType: 'PRODUCTION_CONSUMPTION',
            quantity: -rawMaterialQty,
            unitCost: rawMaterial.standardCost,
            totalValue: round(-rawMaterialQty * rawMaterial.standardCost, 2),
            referenceType: 'PRODUCTION_RECORD',
            referenceId: null,
            movementDate: date,
          });
        }
      }

      const fgInvItem = fgInventoryByPlantProduct.get(`${line.plantId}|${product.id}`);
      if (fgInvItem && rng.bool(0.5)) {
        fgInvItem.currentStock = round(fgInvItem.currentStock + acceptedQuantity, 1);
        inventoryMovements.push({
          id: genId('mov'),
          inventoryItemId: fgInvItem.id,
          warehouseId: fgInvItem.warehouseId,
          movementType: 'ADJUSTMENT',
          quantity: acceptedQuantity,
          unitCost: product.standardCost,
          totalValue: round(acceptedQuantity * product.standardCost, 2),
          referenceType: 'PRODUCTION_RECORD',
          referenceId: null,
          movementDate: date,
        });
      } else if (fgInvItem) {
        fgInvItem.currentStock = round(fgInvItem.currentStock + acceptedQuantity, 1);
      }

      const rawMaterialCost = rawMaterialQty * rawMaterial.standardCost;
      const laborCost = laborHours * rng.float(45, 70);
      const energyCost = energyConsumption * rng.float(7, 11);
      const overhead = (rawMaterialCost + laborCost + energyCost) * 0.12;
      const productionCost = round(rawMaterialCost + laborCost + energyCost + overhead, 2);

      const availability = availableHours / 8;
      const performance = clamp(producedQuantity / Math.max(plannedQuantity, 1), 0, 1.3);
      const qualityRatio = producedQuantity > 0 ? acceptedQuantity / producedQuantity : 1;
      const efficiencyPct = round(clamp(availability * performance * qualityRatio, 0, 1.2) * 100, 1);

      const prodRecord = {
        id: genId('prod_rec'),
        date,
        shift,
        plantId: line.plantId,
        departmentId: line.departmentId,
        productionLineId: line.id,
        machineId: machine.id,
        productId: product.id,
        plannedQuantity,
        producedQuantity,
        acceptedQuantity,
        rejectedQuantity,
        productionHours: round(availableHours, 1),
        downtimeHours: round(downtimeHoursToday, 1),
        laborHours,
        energyConsumptionKwh: energyConsumption,
        rawMaterialQty,
        productionCost,
        qualityScorePct: round(qualityRatio * 100, 1),
        efficiencyPct,
        status: 'COMPLETED',
      };
      productionRecords.push(prodRecord);

      // --- Quality inspection (sampled) ------------------------------------
      if (rng.bool(scale.qualityInspectionRate)) {
        const defectQty = rejectedQuantity;
        const hasDefect = defectQty > 0 && rng.bool(0.85);
        qualityInspections.push({
          id: genId('qi'),
          date,
          productId: product.id,
          machineId: machine.id,
          inspectedQty: producedQuantity,
          defectQty,
          defectCategory: hasDefect ? rng.pick(C.DEFECT_CATEGORIES) : null,
          severity: hasDefect ? rng.pick(['MINOR', 'MAJOR', 'CRITICAL']) : null,
          rootCause: hasDefect ? rng.pick(['Machine calibration drift', 'Raw material variability', 'Operator error', 'Process deviation', 'Ambient humidity']) : null,
          correctiveAction: hasDefect ? rng.pick(['Recalibrated machine settings', 'Retrained operator', 'Switched raw material batch', 'Adjusted process parameters']) : null,
          resolutionStatus: hasDefect ? rng.pick(['OPEN', 'IN_PROGRESS', 'RESOLVED']) : 'RESOLVED',
          firstPassYieldPct: round(qualityRatio * 100, 1),
        });
      }
    }
  }

  return { productionRecords, machineTelemetry, downtimeEvents, maintenanceRecords, qualityInspections, inventoryItems, inventoryMovements };
}

function pickDowntimeReason(rng: SeededRandom, healthRisk: number): string {
  const weighted = C.DOWNTIME_REASONS.map((reason) => {
    let weight = 1;
    if ((reason === 'MECHANICAL_FAILURE' || reason === 'UNEXPECTED_BREAKDOWN' || reason === 'ELECTRICAL_FAILURE') ) weight = 1 + healthRisk * 4;
    if (reason === 'PREVENTIVE_MAINTENANCE') weight = 0.6;
    return { value: reason, weight };
  });
  return rng.pickWeighted(weighted);
}
