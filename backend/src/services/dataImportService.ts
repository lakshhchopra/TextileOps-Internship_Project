import Papa from 'papaparse';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/ApiError';

export interface ImportPreview {
  fileName: string;
  entityType: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  columns: string[];
  sampleRows: Record<string, string>[];
  errors: Array<{ row: number; message: string }>;
}

// Minimal required-column contracts per importable entity. A CSV import is
// "valid" per row when all required columns are present and non-empty and
// numeric columns parse as numbers — enough to demonstrate real schema
// detection, duplicate/missing-value checks without a bespoke importer per
// table.
const ENTITY_SCHEMAS: Record<string, { required: string[]; numeric: string[] }> = {
  production: { required: ['date', 'plantCode', 'productSku', 'plannedQuantity', 'producedQuantity'], numeric: ['plannedQuantity', 'producedQuantity'] },
  quality: { required: ['date', 'productSku', 'inspectedQty', 'defectQty'], numeric: ['inspectedQty', 'defectQty'] },
  sales: { required: ['orderDate', 'customerCode', 'productSku', 'quantity', 'unitPrice'], numeric: ['quantity', 'unitPrice'] },
  inventory: { required: ['warehouseCode', 'itemCode', 'quantity'], numeric: ['quantity'] },
};

export function parseAndValidateCsv(entityType: string, csvContent: string, fileName: string): ImportPreview {
  const schema = ENTITY_SCHEMAS[entityType];
  if (!schema) throw ApiError.badRequest(`Unsupported entity type for import: ${entityType}. Supported: ${Object.keys(ENTITY_SCHEMAS).join(', ')}`);

  const parsed = Papa.parse<Record<string, string>>(csvContent, { header: true, skipEmptyLines: true });
  const rows = parsed.data;
  const columns = parsed.meta.fields ?? [];
  const missingColumns = schema.required.filter((c) => !columns.includes(c));
  if (missingColumns.length) {
    throw ApiError.badRequest(`CSV is missing required columns: ${missingColumns.join(', ')}`);
  }

  const errors: Array<{ row: number; message: string }> = [];
  const seen = new Set<string>();
  let validRows = 0;

  rows.forEach((row, i) => {
    const rowErrors: string[] = [];
    for (const col of schema.required) {
      if (!row[col] || row[col].toString().trim() === '') rowErrors.push(`Missing value for "${col}"`);
    }
    for (const col of schema.numeric) {
      if (row[col] && Number.isNaN(Number(row[col]))) rowErrors.push(`"${col}" is not numeric: "${row[col]}"`);
    }
    const dedupeKey = schema.required.map((c) => row[c]).join('|');
    if (seen.has(dedupeKey)) rowErrors.push('Duplicate row (matches an earlier row on key columns)');
    seen.add(dedupeKey);

    if (rowErrors.length) errors.push({ row: i + 2, message: rowErrors.join('; ') }); // +2: 1-indexed + header row
    else validRows++;
  });

  return {
    fileName,
    entityType,
    totalRows: rows.length,
    validRows,
    invalidRows: rows.length - validRows,
    columns,
    sampleRows: rows.slice(0, 10),
    errors: errors.slice(0, 50),
  };
}

export async function recordImport(userId: string, preview: ImportPreview, status: 'VALIDATED' | 'IMPORTED' | 'FAILED') {
  return prisma.dataImport.create({
    data: {
      userId,
      fileName: preview.fileName,
      entityType: preview.entityType,
      totalRows: preview.totalRows,
      validRows: preview.validRows,
      invalidRows: preview.invalidRows,
      status,
      errorSummary: preview.errors.length ? JSON.stringify(preview.errors.slice(0, 20)) : null,
    },
  });
}

export async function listImports(userId?: string) {
  return prisma.dataImport.findMany({ where: userId ? { userId } : undefined, orderBy: { createdAt: 'desc' }, take: 50, include: { user: { select: { fullName: true } } } });
}
