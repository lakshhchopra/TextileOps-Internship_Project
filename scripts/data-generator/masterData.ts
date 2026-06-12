import { faker } from '@faker-js/faker';
import { SeededRandom, round } from './rng';
import { genId } from './ids';
import { ScaleConfig } from './config';
import * as C from './catalogs';

export interface MasterData {
  plants: any[];
  departments: any[];
  productionLines: any[];
  machines: any[];
  products: any[];
  rawMaterials: any[];
  suppliers: any[];
  customers: any[];
  employees: any[];
  warehouses: any[];
}

export function generateMasterData(rng: SeededRandom, scale: ScaleConfig, startDate: Date): MasterData {
  faker.seed(Math.floor(rng.next() * 1_000_000));

  // --- Plants ---------------------------------------------------------
  const plants = C.PLANT_TEMPLATES.slice(0, scale.plants).map((tpl) => ({
    id: genId('plant'),
    code: tpl.code,
    name: tpl.name,
    location: tpl.location,
    state: tpl.state,
    capacitySqFt: rng.int(80_000, 350_000),
    commissionedDate: faker.date.between({
      from: new Date(startDate.getFullYear() - 25, 0, 1),
      to: new Date(startDate.getFullYear() - 2, 0, 1),
    }),
    status: 'ACTIVE',
  }));

  // --- Departments ------------------------------------------------------
  const departments: any[] = [];
  const productionCapableFns = C.PROCESS_TYPES as readonly string[];
  for (const plant of plants) {
    const fns = rng.sample(C.DEPARTMENT_FUNCTIONS, Math.min(scale.departmentsPerPlant, C.DEPARTMENT_FUNCTIONS.length));
    // guarantee at least one production-capable department per plant
    if (!fns.some((f) => productionCapableFns.includes(f))) fns[0] = 'STITCHING';
    fns.forEach((fn, idx) => {
      departments.push({
        id: genId('dept'),
        plantId: plant.id,
        code: `${plant.code}-DEPT-${idx + 1}`,
        name: `${toTitle(fn)} Department`,
        functionArea: fn,
        headcount: 0,
      });
    });
  }

  // --- Production lines ---------------------------------------------------
  const prodCapableDepts = departments.filter((d) => productionCapableFns.includes(d.functionArea));
  const productionLines: any[] = [];
  for (let i = 0; i < scale.productionLines; i++) {
    const dept = prodCapableDepts[i % prodCapableDepts.length];
    const lineIndexInDept = productionLines.filter((l) => l.departmentId === dept.id).length + 1;
    productionLines.push({
      id: genId('line'),
      plantId: dept.plantId,
      departmentId: dept.id,
      code: `LINE-${dept.code}-${lineIndexInDept}`,
      name: `${toTitle(dept.functionArea)} Line ${lineIndexInDept}`,
      processType: dept.functionArea,
      capacityPerShift: rng.int(800, 6000),
      status: 'ACTIVE',
    });
  }

  // --- Machines -------------------------------------------------------
  const machines: any[] = [];
  let machinesLeft = scale.machines;
  for (const line of productionLines) {
    const types = C.MACHINE_TYPES_BY_PROCESS[line.processType] ?? ['PACKING_MACHINE'];
    const linesLeft = productionLines.length - productionLines.indexOf(line);
    const countForLine = Math.max(1, Math.round(machinesLeft / Math.max(linesLeft, 1)));
    for (let i = 0; i < countForLine && machinesLeft > 0; i++) {
      const machineType = rng.pick(types);
      const installYearsAgo = rng.int(0, 18);
      machines.push({
        id: genId('mach'),
        plantId: line.plantId,
        productionLineId: line.id,
        machineCode: `MC-${line.code}-${i + 1}`,
        machineType,
        manufacturer: rng.pick(C.MACHINE_MANUFACTURERS),
        model: `${rng.pick(['X', 'Pro', 'Elite', 'Classic', 'Advance'])}-${rng.int(100, 999)}`,
        serialNumber: faker.string.alphanumeric({ length: 10, casing: 'upper' }),
        installationDate: new Date(startDate.getFullYear() - installYearsAgo, rng.int(0, 11), rng.int(1, 28)),
        capacityUnitsPerHr: rng.float(20, 400),
        status: 'RUNNING',
        maintenanceIntervalDays: rng.pick([30, 45, 60, 90]),
        healthScore: round(rng.float(70, 100), 1),
      });
      machinesLeft--;
    }
  }
  // distribute any remainder onto random lines
  while (machinesLeft > 0) {
    const line = rng.pick(productionLines);
    const types = C.MACHINE_TYPES_BY_PROCESS[line.processType] ?? ['PACKING_MACHINE'];
    machines.push({
      id: genId('mach'),
      plantId: line.plantId,
      productionLineId: line.id,
      machineCode: `MC-${line.code}-${machines.length + 1}`,
      machineType: rng.pick(types),
      manufacturer: rng.pick(C.MACHINE_MANUFACTURERS),
      model: `${rng.pick(['X', 'Pro', 'Elite'])}-${rng.int(100, 999)}`,
      serialNumber: faker.string.alphanumeric({ length: 10, casing: 'upper' }),
      installationDate: new Date(startDate.getFullYear() - rng.int(0, 18), rng.int(0, 11), rng.int(1, 28)),
      capacityUnitsPerHr: rng.float(20, 400),
      status: 'RUNNING',
      maintenanceIntervalDays: rng.pick([30, 45, 60, 90]),
      healthScore: round(rng.float(70, 100), 1),
    });
    machinesLeft--;
  }

  // --- Products ---------------------------------------------------------
  const products: any[] = [];
  for (let i = 0; i < scale.products; i++) {
    const tpl = C.PRODUCT_CATALOG[i % C.PRODUCT_CATALOG.length];
    const isGarment = tpl.category === 'GARMENT';
    const standardCost = round(rng.float(...tpl.baseCostRange), 2);
    const margin = rng.float(...tpl.marginRange);
    products.push({
      id: genId('prod'),
      sku: `SKU-${tpl.subCategory.slice(0, 3).toUpperCase()}-${(i + 1).toString().padStart(4, '0')}`,
      productCode: `${tpl.category.slice(0, 2)}${(i + 1).toString().padStart(4, '0')}`,
      name: isGarment
        ? `${rng.pick(C.COLORS)} ${tpl.subCategory} (${rng.pick(C.SIZES)})`
        : `${tpl.subCategory} ${rng.pick(['Grade A', 'Grade B', 'Premium', 'Standard'])}`,
      category: tpl.category,
      subCategory: tpl.subCategory,
      fabricComposition: tpl.category === 'YARN' ? null : rng.pick(C.FABRIC_COMPOSITIONS),
      color: tpl.category === 'FABRIC' || tpl.category === 'GARMENT' ? rng.pick(C.COLORS) : null,
      size: isGarment ? rng.pick(C.SIZES) : null,
      gsm: tpl.category !== 'YARN' ? rng.int(120, 320) : null,
      unit: tpl.unit,
      standardCost,
      sellingPrice: round(standardCost * (1 + margin), 2),
      targetMarginPct: round(margin * 100, 1),
    });
  }

  // --- Raw materials ------------------------------------------------------
  const rawMaterials: any[] = [];
  const variantsPerItem = Math.max(1, Math.ceil(scale.rawMaterials / C.RAW_MATERIAL_CATALOG.length));
  outer: for (const tpl of C.RAW_MATERIAL_CATALOG) {
    for (let v = 0; v < variantsPerItem; v++) {
      if (rawMaterials.length >= scale.rawMaterials) break outer;
      const grade = v === 0 ? '' : ` Grade ${String.fromCharCode(65 + v)}`;
      rawMaterials.push({
        id: genId('rm'),
        code: `${tpl.code}${v === 0 ? '' : `-${v}`}`,
        name: `${tpl.name}${grade}`,
        category: tpl.category,
        unit: tpl.unit,
        reorderPoint: rng.int(500, 5000),
        standardCost: round(rng.float(...tpl.costRange) * (1 + v * 0.08), 2),
      });
    }
  }

  // --- Suppliers ----------------------------------------------------------
  const supplierCategories = Array.from(new Set(C.RAW_MATERIAL_CATALOG.map((r) => r.category)));
  const suppliers = Array.from({ length: scale.suppliers }, (_, i) => ({
    id: genId('sup'),
    code: `SUP-${(i + 1).toString().padStart(4, '0')}`,
    name: `${faker.company.name()} ${rng.pick(['Textiles', 'Mills', 'Fibers', 'Industries', 'Exports'])}`,
    region: rng.pick(C.SUPPLIER_REGIONS),
    category: rng.pick(supplierCategories),
    qualityScorePct: round(rng.float(75, 99), 1),
    onTimeDeliveryPct: round(rng.float(70, 98), 1),
  }));

  // --- Customers ------------------------------------------------------
  const customers = Array.from({ length: scale.customers }, (_, i) => {
    const segment = rng.pick(C.CUSTOMER_SEGMENTS);
    const isExport = segment === 'EXPORT';
    return {
      id: genId('cust'),
      code: `CUST-${(i + 1).toString().padStart(4, '0')}`,
      name: `${faker.company.name()} ${rng.pick(['Retail', 'Apparel', 'Garments', 'Trading Co.', 'Stores'])}`,
      segment,
      region: isExport ? rng.pick(C.INTERNATIONAL_REGIONS) : rng.pick(C.DOMESTIC_REGIONS),
    };
  });

  // --- Warehouses -----------------------------------------------------
  const whTypes = ['RAW_MATERIAL', 'WIP', 'FINISHED_GOODS', 'PACKAGING', 'SPARE_PARTS'];
  const warehouses = Array.from({ length: scale.warehouses }, (_, i) => {
    const plant = plants[i % plants.length];
    return {
      id: genId('wh'),
      plantId: plant.id,
      code: `WH-${(i + 1).toString().padStart(3, '0')}`,
      name: `${plant.code} ${toTitle(whTypes[i % whTypes.length])} Warehouse`,
      warehouseType: whTypes[i % whTypes.length],
      capacityUnits: rng.int(10_000, 100_000),
    };
  });

  // --- Employees ------------------------------------------------------
  const employees: any[] = [];
  for (let i = 0; i < scale.employees; i++) {
    const dept = rng.pick(departments);
    const roles = C.EMPLOYEE_ROLES_BY_FUNCTION[dept.functionArea] ?? ['Operator'];
    const hireYearsAgo = rng.int(0, 20);
    employees.push({
      id: genId('emp'),
      plantId: dept.plantId,
      departmentId: dept.id,
      employeeCode: `EMP-${(i + 1).toString().padStart(5, '0')}`,
      fullName: `${rng.pick(C.FIRST_NAMES)} ${rng.pick(C.LAST_NAMES)}`,
      role: rng.pick(roles),
      shiftPattern: rng.pick(['MORNING', 'EVENING', 'NIGHT', 'ROTATING']),
      hireDate: new Date(startDate.getFullYear() - hireYearsAgo, rng.int(0, 11), rng.int(1, 28)),
      status: rng.bool(0.95) ? 'ACTIVE' : 'INACTIVE',
    });
    dept.headcount++;
  }

  return { plants, departments, productionLines, machines, products, rawMaterials, suppliers, customers, employees, warehouses };
}

function toTitle(s: string): string {
  return s
    .toLowerCase()
    .split('_')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}
