// Validates the generated dataset: referential integrity (every foreign
// key that Prisma's relations expect actually resolves) and basic
// plausibility (no negative quantities, accepted <= produced, dates within
// the configured range). Run after any change to the generator.
import path from 'node:path';

const dbPath = path.resolve(__dirname, '../../backend/prisma/dev.db');
process.env.DATABASE_URL = `file:${dbPath.replace(/\\/g, '/')}`;

 
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

import { DATA_START_DATE, DATA_END_DATE } from './config';

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

const results: CheckResult[] = [];

function check(name: string, pass: boolean, detail: string) {
  results.push({ name, pass, detail });
}

async function main() {
  console.log('\nValidating generated dataset...\n');

  // --- Row counts sanity ---------------------------------------------------
  const counts = await Promise.all([
    prisma.plant.count(), prisma.machine.count(), prisma.product.count(),
    prisma.productionRecord.count(), prisma.downtimeEvent.count(),
    prisma.qualityInspection.count(), prisma.salesOrder.count(),
    prisma.costRecord.count(), prisma.alert.count(),
  ]);
  const [plants, machines, products, production, downtime, quality, sales, costs, alerts] = counts;
  check('Master data exists', plants > 0 && machines > 0 && products > 0, `plants=${plants} machines=${machines} products=${products}`);
  check('Transactional data exists', production > 0 && downtime > 0 && sales > 0, `production=${production} downtime=${downtime} sales=${sales}`);
  check('Quality, cost and alert data exists', quality > 0 && costs > 0 && alerts > 0, `quality=${quality} costs=${costs} alerts=${alerts}`);

  // --- Referential integrity ------------------------------------------------
  // Required relations are NOT NULL + FK-constrained at the schema level
  // (SQLite enforces this with foreign_keys=ON, which Prisma sets), so a
  // LEFT JOIN with a NULL match is the direct way to confirm zero orphans
  // rather than relying on Prisma's relation filters (which don't support
  // null-checks on required relations).
  const orphanProduction = await prisma.$queryRawUnsafe<{ cnt: number }[]>(
    `SELECT COUNT(*) as cnt FROM ProductionRecord pr
     LEFT JOIN Plant p ON pr.plantId = p.id
     LEFT JOIN Machine m ON pr.machineId = m.id
     LEFT JOIN Product prod ON pr.productId = prod.id
     WHERE p.id IS NULL OR m.id IS NULL OR prod.id IS NULL`,
  );
  check('No orphaned production records', Number(orphanProduction[0]?.cnt ?? 0) === 0, `${orphanProduction[0]?.cnt ?? 0} records with a missing required relation`);

  const orphanSalesLines = await prisma.$queryRawUnsafe<{ cnt: number }[]>(
    `SELECT COUNT(*) as cnt FROM SalesOrderLine sol
     LEFT JOIN SalesOrder so ON sol.salesOrderId = so.id
     LEFT JOIN Product prod ON sol.productId = prod.id
     WHERE so.id IS NULL OR prod.id IS NULL`,
  );
  check('No orphaned sales order lines', Number(orphanSalesLines[0]?.cnt ?? 0) === 0, `${orphanSalesLines[0]?.cnt ?? 0} lines with a missing required relation`);

  const orphanDowntime = await prisma.$queryRawUnsafe<{ cnt: number }[]>(
    `SELECT COUNT(*) as cnt FROM DowntimeEvent de
     LEFT JOIN Machine m ON de.machineId = m.id
     LEFT JOIN ProductionLine pl ON de.productionLineId = pl.id
     WHERE m.id IS NULL OR pl.id IS NULL`,
  );
  check('No orphaned downtime events', Number(orphanDowntime[0]?.cnt ?? 0) === 0, `${orphanDowntime[0]?.cnt ?? 0} events with a missing required relation`);

  // --- Plausibility ----------------------------------------------------------
  const negativeProduction = await prisma.productionRecord.count({ where: { OR: [{ producedQuantity: { lt: 0 } }, { plannedQuantity: { lt: 0 } }] } });
  check('No negative production quantities', negativeProduction === 0, `${negativeProduction} records with negative quantities`);

  const overAccepted = await prisma.$queryRawUnsafe<{ cnt: number }[]>(
    `SELECT COUNT(*) as cnt FROM ProductionRecord WHERE acceptedQuantity > producedQuantity`,
  );
  const overAcceptedCount = Number(overAccepted[0]?.cnt ?? 0);
  check('Accepted quantity never exceeds produced', overAcceptedCount === 0, `${overAcceptedCount} records where accepted > produced`);

  const negativeCost = await prisma.productionRecord.count({ where: { productionCost: { lt: 0 } } });
  check('No negative production costs', negativeCost === 0, `${negativeCost} records with negative cost`);

  const start = new Date(DATA_START_DATE);
  const end = new Date(new Date(DATA_END_DATE).getTime() + 86400000);
  const outOfRange = await prisma.productionRecord.count({ where: { OR: [{ date: { lt: start } }, { date: { gt: end } }] } });
  check('All production dates within configured range', outOfRange === 0, `${outOfRange} records outside [${DATA_START_DATE}, ${DATA_END_DATE}]`);

  const negativeStock = await prisma.inventoryItem.count({ where: { currentStock: { lt: 0 } } });
  check('No negative inventory stock', negativeStock === 0, `${negativeStock} items with negative current stock`);

  const badMargin = await prisma.salesOrderLine.count({ where: { revenue: { lt: 0 } } });
  check('No negative sales revenue lines', badMargin === 0, `${badMargin} lines with negative revenue`);

  // --- Report ------------------------------------------------------------
  let failed = 0;
  for (const r of results) {
    console.log(`  ${r.pass ? 'PASS' : 'FAIL'}  ${r.name} — ${r.detail}`);
    if (!r.pass) failed++;
  }
  console.log(`\n${results.length - failed}/${results.length} checks passed.`);
  if (failed > 0) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log('\nDataset is valid.\n');
}

main()
  .catch((err) => { console.error(err); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
