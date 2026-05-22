// Buckets a date range into day/week/month periods for trend charts, and
// aggregates arbitrary rows into those buckets. Pure, DB-agnostic — the
// services fetch raw rows filtered by the caller's date range and hand them
// here rather than relying on SQLite-specific date-truncation SQL.

export type BucketSize = 'day' | 'week' | 'month';

export function pickBucketSize(startDate: Date, endDate: Date): BucketSize {
  const days = (endDate.getTime() - startDate.getTime()) / 86400000;
  if (days <= 62) return 'day';
  if (days <= 548) return 'week';
  return 'month';
}

function bucketKey(date: Date, size: BucketSize): string {
  const d = new Date(date);
  if (size === 'day') return d.toISOString().slice(0, 10);
  if (size === 'month') return d.toISOString().slice(0, 7);
  // ISO week start (Monday)
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

export interface TrendPoint {
  period: string;
  [metric: string]: number | string;
}

/**
 * Groups `rows` by date bucket and sums the given numeric fields.
 * `dateOf` extracts the Date from a row; `fields` maps output metric name
 * to an extractor function over a row.
 */
export function aggregateTrend<T>(
  rows: T[],
  dateOf: (row: T) => Date,
  fields: Record<string, (row: T) => number>,
  size: BucketSize,
): TrendPoint[] {
  const buckets = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const key = bucketKey(dateOf(row), size);
    const bucket = buckets.get(key) ?? Object.fromEntries(Object.keys(fields).map((k) => [k, 0]));
    for (const [name, extract] of Object.entries(fields)) {
      bucket[name] += extract(row);
    }
    buckets.set(key, bucket);
  }
  return Array.from(buckets.entries())
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([period, values]) => ({ period, ...values }));
}
