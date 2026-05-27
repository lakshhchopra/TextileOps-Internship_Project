import { prisma } from '../config/prisma';
import { DateRangeQuery, resolveDateRange } from '../validators/common';

export interface ResolvedFilters {
  startDate: Date;
  endDate: Date;
  priorStartDate: Date;
  priorEndDate: Date;
  plantId?: string;
  departmentId?: string;
  productionLineId?: string;
  machineId?: string;
  productId?: string;
}

// The synthetic dataset's calendar ends in the past relative to the real
// system clock. Date-range presets ("last 90 days" etc.) should anchor on
// "now" as the dataset understands it — the most recent production record —
// not on wall-clock time, or every default-range query would silently
// return nothing. Cached for the process lifetime: the generated dataset is
// static once seeded.
let cachedReferenceDate: Date | null = null;

export async function getDatasetReferenceDate(): Promise<Date> {
  if (cachedReferenceDate) return cachedReferenceDate;
  const latest = await prisma.productionRecord.aggregate({ _max: { date: true } });
  cachedReferenceDate = latest._max.date ?? new Date();
  return cachedReferenceDate;
}

/** Resolves the query's date range and computes the immediately preceding
 * period of equal length, used throughout for period-over-period growth. */
export async function resolveFilters(q: DateRangeQuery): Promise<ResolvedFilters> {
  const referenceDate = q.endDate ? undefined : await getDatasetReferenceDate();
  const { startDate, endDate } = resolveDateRange(q, referenceDate);
  const spanMs = endDate.getTime() - startDate.getTime();
  const priorEndDate = new Date(startDate.getTime() - 1);
  const priorStartDate = new Date(priorEndDate.getTime() - spanMs);
  return {
    startDate,
    endDate,
    priorStartDate,
    priorEndDate,
    plantId: q.plantId,
    departmentId: q.departmentId,
    productionLineId: q.productionLineId,
    machineId: q.machineId,
    productId: q.productId,
  };
}

export function productionWhere(f: ResolvedFilters, range: { startDate: Date; endDate: Date }) {
  return {
    date: { gte: range.startDate, lte: range.endDate },
    ...(f.plantId && { plantId: f.plantId }),
    ...(f.departmentId && { departmentId: f.departmentId }),
    ...(f.productionLineId && { productionLineId: f.productionLineId }),
    ...(f.machineId && { machineId: f.machineId }),
    ...(f.productId && { productId: f.productId }),
  };
}
