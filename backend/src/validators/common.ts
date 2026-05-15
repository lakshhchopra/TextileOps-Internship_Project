import { z } from 'zod';

// Shared query-string schema for analytics endpoints: date range, plant/line
// filters, and pagination. All analytics routes accept a subset of this.
export const dateRangeQuerySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  preset: z.enum(['7d', '30d', '90d', '6m', '1y', '3y', '5y', 'all']).optional(),
  plantId: z.string().optional(),
  departmentId: z.string().optional(),
  productionLineId: z.string().optional(),
  machineId: z.string().optional(),
  productId: z.string().optional(),
});
export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(25),
  sortBy: z.string().optional(),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function resolveDateRange(q: DateRangeQuery, referenceDate?: Date): { startDate: Date; endDate: Date } {
  const endDate = q.endDate ?? referenceDate ?? new Date();
  if (q.startDate) return { startDate: q.startDate, endDate };

  const days: Record<NonNullable<DateRangeQuery['preset']>, number | null> = {
    '7d': 7, '30d': 30, '90d': 90, '6m': 183, '1y': 365, '3y': 365 * 3, '5y': 365 * 5, all: null,
  };
  const preset = q.preset ?? '90d';
  const n = days[preset];
  if (n === null) return { startDate: new Date('2000-01-01'), endDate };
  const startDate = new Date(endDate.getTime() - n * 86400000);
  return { startDate, endDate };
}
