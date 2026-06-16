import path from 'node:path';
import fs from 'node:fs';

// Resolve DATABASE_URL to an absolute path pointing at the backend's SQLite
// file regardless of the cwd this script is invoked from, then load the
// generated Prisma client (hoisted to the workspace root by npm workspaces).
const dbPath = path.resolve(__dirname, '../../backend/prisma/dev.db');
process.env.DATABASE_URL = `file:${dbPath.replace(/\\/g, '/')}`;

 
const { PrismaClient } = require('@prisma/client');

import { SeededRandom } from './rng';
import { resetIds } from './ids';
import { DATA_SEED, DATA_SCALE, SCALE, dateRange, DATA_START_DATE } from './config';
import { generateMasterData } from './masterData';
import { generateProductionCycle } from './productionCycle';
import { generateCommerce } from './commerce';

const prisma = new PrismaClient();

async function batchInsert(label: string, model: any, rows: any[], batchSize = 500) {
  if (rows.length === 0) {
    console.log(`  ${label}: 0 rows (skipped)`);
    return;
  }
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    await model.createMany({ data: chunk });
  }
  console.log(`  ${label}: ${rows.length.toLocaleString()} rows`);
}

async function main() {
  const startedAt = Date.now();
  console.log(`\nTextileOps Intelligence — synthetic data generator`);
  console.log(`Scale: ${DATA_SCALE} | Seed: ${DATA_SEED} | Period: ${DATA_START_DATE} -> present\n`);

  resetIds();
  const rng = new SeededRandom(DATA_SEED);
  const days = dateRange();
  const startDate = new Date(DATA_START_DATE);

  console.log('Generating master data in memory...');
  const master = generateMasterData(rng, SCALE, startDate);
  console.log(
    `  plants=${master.plants.length} departments=${master.departments.length} lines=${master.productionLines.length} ` +
    `machines=${master.machines.length} products=${master.products.length} rawMaterials=${master.rawMaterials.length} ` +
    `suppliers=${master.suppliers.length} customers=${master.customers.length} employees=${master.employees.length} warehouses=${master.warehouses.length}`,
  );

  console.log('\nRunning day-by-day production simulation (this is the slow part)...');
  const cycle = generateProductionCycle(rng, SCALE, days, master);
  console.log(
    `  productionRecords=${cycle.productionRecords.length} telemetry=${cycle.machineTelemetry.length} ` +
    `downtime=${cycle.downtimeEvents.length} maintenance=${cycle.maintenanceRecords.length} ` +
    `qualityInspections=${cycle.qualityInspections.length} inventoryMovements=${cycle.inventoryMovements.length}`,
  );

  console.log('\nGenerating commerce data (purchasing, sales, cost, energy, attendance, alerts)...');
  const commerce = generateCommerce(rng, SCALE, master, cycle);
  console.log(
    `  purchaseOrders=${commerce.purchaseOrders.length} salesOrders=${commerce.salesOrders.length} ` +
    `shipments=${commerce.shipments.length} costRecords=${commerce.costRecords.length} ` +
    `energyRecords=${commerce.energyRecords.length} attendanceRecords=${commerce.attendanceRecords.length} ` +
    `alerts=${commerce.alerts.length}`,
  );

  const totalRows =
    master.plants.length + master.departments.length + master.productionLines.length + master.machines.length +
    master.products.length + master.rawMaterials.length + master.suppliers.length + master.customers.length +
    master.employees.length + master.warehouses.length +
    cycle.productionRecords.length + cycle.machineTelemetry.length + cycle.downtimeEvents.length +
    cycle.maintenanceRecords.length + cycle.qualityInspections.length + cycle.inventoryItems.length +
    cycle.inventoryMovements.length +
    commerce.purchaseOrders.length + commerce.purchaseOrderLines.length + commerce.salesOrders.length +
    commerce.salesOrderLines.length + commerce.shipments.length + commerce.costRecords.length +
    commerce.energyRecords.length + commerce.attendanceRecords.length + commerce.alerts.length;
  console.log(`\nTotal rows to persist: ${totalRows.toLocaleString()}`);

  console.log('\nClearing existing operational data...');
  // Delete in reverse FK order. Master data (plants..warehouses) is cheap to
  // regenerate deterministically from the same seed, so we clear everything.
  const deleteOrder = [
    'alert', 'dataImport', 'auditLog', 'attendanceRecord', 'energyRecord', 'costRecord', 'shipment',
    'salesOrderLine', 'salesOrder', 'purchaseOrderLine', 'purchaseOrder', 'inventoryMovement',
    'inventoryItem', 'qualityInspection', 'maintenanceRecord', 'downtimeEvent', 'machineTelemetry',
    'productionRecord', 'employee', 'warehouse', 'customer', 'supplier', 'rawMaterial', 'product',
    'machine', 'productionLine', 'department', 'plant',
  ];
  for (const model of deleteOrder) {
    await (prisma as any)[model].deleteMany({});
  }

  console.log('\nPersisting to SQLite in batches...');
  console.log('Master data:');
  await batchInsert('plants', prisma.plant, master.plants);
  await batchInsert('departments', prisma.department, master.departments);
  await batchInsert('productionLines', prisma.productionLine, master.productionLines);
  await batchInsert('machines', prisma.machine, master.machines);
  await batchInsert('products', prisma.product, master.products);
  await batchInsert('rawMaterials', prisma.rawMaterial, master.rawMaterials);
  await batchInsert('suppliers', prisma.supplier, master.suppliers);
  await batchInsert('customers', prisma.customer, master.customers);
  await batchInsert('warehouses', prisma.warehouse, master.warehouses);
  await batchInsert('employees', prisma.employee, master.employees);

  console.log('Production cycle:');
  await batchInsert('inventoryItems', prisma.inventoryItem, cycle.inventoryItems);
  await batchInsert('productionRecords', prisma.productionRecord, cycle.productionRecords);
  await batchInsert('machineTelemetry', prisma.machineTelemetry, cycle.machineTelemetry);
  await batchInsert('downtimeEvents', prisma.downtimeEvent, cycle.downtimeEvents);
  await batchInsert('maintenanceRecords', prisma.maintenanceRecord, cycle.maintenanceRecords);
  await batchInsert('qualityInspections', prisma.qualityInspection, cycle.qualityInspections);
  await batchInsert('inventoryMovements', prisma.inventoryMovement, cycle.inventoryMovements);

  console.log('Commerce:');
  await batchInsert('purchaseOrders', prisma.purchaseOrder, commerce.purchaseOrders);
  await batchInsert('purchaseOrderLines', prisma.purchaseOrderLine, commerce.purchaseOrderLines);
  await batchInsert('salesOrders', prisma.salesOrder, commerce.salesOrders);
  await batchInsert('salesOrderLines', prisma.salesOrderLine, commerce.salesOrderLines);
  await batchInsert('shipments', prisma.shipment, commerce.shipments);
  await batchInsert('costRecords', prisma.costRecord, commerce.costRecords);
  await batchInsert('energyRecords', prisma.energyRecord, commerce.energyRecords);
  await batchInsert('attendanceRecords', prisma.attendanceRecord, commerce.attendanceRecords);
  await batchInsert('alerts', prisma.alert, commerce.alerts);

  const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(`\nDone in ${elapsedSec}s. Total rows persisted: ${totalRows.toLocaleString()}`);

  const outDir = path.resolve(__dirname, '../../data/generated');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, 'generation-summary.json'),
    JSON.stringify({ scale: DATA_SCALE, seed: DATA_SEED, totalRows, generatedAt: new Date().toISOString(), counts: {
      plants: master.plants.length, departments: master.departments.length, productionLines: master.productionLines.length,
      machines: master.machines.length, products: master.products.length, rawMaterials: master.rawMaterials.length,
      suppliers: master.suppliers.length, customers: master.customers.length, employees: master.employees.length,
      warehouses: master.warehouses.length, productionRecords: cycle.productionRecords.length,
      machineTelemetry: cycle.machineTelemetry.length, downtimeEvents: cycle.downtimeEvents.length,
      maintenanceRecords: cycle.maintenanceRecords.length, qualityInspections: cycle.qualityInspections.length,
      inventoryItems: cycle.inventoryItems.length, inventoryMovements: cycle.inventoryMovements.length,
      purchaseOrders: commerce.purchaseOrders.length, purchaseOrderLines: commerce.purchaseOrderLines.length,
      salesOrders: commerce.salesOrders.length, salesOrderLines: commerce.salesOrderLines.length,
      shipments: commerce.shipments.length, costRecords: commerce.costRecords.length,
      energyRecords: commerce.energyRecords.length, attendanceRecords: commerce.attendanceRecords.length,
      alerts: commerce.alerts.length,
    } }, null, 2),
  );
  console.log(`Summary written to data/generated/generation-summary.json`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
