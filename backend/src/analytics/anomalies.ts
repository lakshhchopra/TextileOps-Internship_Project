// Statistical anomaly detection used by the AI insights engine. Pure
// functions over numeric series — no I/O — so they're unit-testable and
// reusable between the API and the asset-generation script.

export interface Anomaly {
  index: number;
  value: number;
  zScore: number;
  direction: 'spike' | 'drop';
}

function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
}

function stdDev(xs: number[], m: number): number {
  if (xs.length < 2) return 0;
  const variance = xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1);
  return Math.sqrt(variance);
}

/**
 * Flags points more than `threshold` standard deviations from the series
 * mean. Simple, explainable, and works well for daily/weekly operational
 * series without requiring a trained model.
 */
export function detectZScoreAnomalies(series: number[], threshold = 2.5): Anomaly[] {
  if (series.length < 5) return [];
  const m = mean(series);
  const sd = stdDev(series, m);
  if (sd === 0) return [];
  const anomalies: Anomaly[] = [];
  series.forEach((value, index) => {
    const z = (value - m) / sd;
    if (Math.abs(z) >= threshold) {
      anomalies.push({ index, value, zScore: Math.round(z * 100) / 100, direction: z > 0 ? 'spike' : 'drop' });
    }
  });
  return anomalies;
}

export type TrendDirection = 'improving' | 'declining' | 'stable' | 'volatile';

/**
 * Classifies a series' trend using simple linear regression slope
 * (normalized by series mean) plus coefficient of variation for volatility.
 * `higherIsBetter` controls whether a positive slope is "improving" (e.g.
 * efficiency) or "declining" (e.g. downtime, defect rate).
 */
export function classifyTrend(series: number[], higherIsBetter = true): { direction: TrendDirection; slopePct: number } {
  if (series.length < 3) return { direction: 'stable', slopePct: 0 };
  const n = series.length;
  const xs = series.map((_, i) => i);
  const xMean = mean(xs);
  const yMean = mean(series);
  const num = xs.reduce((s, x, i) => s + (x - xMean) * (series[i] - yMean), 0);
  const den = xs.reduce((s, x) => s + (x - xMean) ** 2, 0) || 1;
  const slope = num / den;
  const slopePct = yMean !== 0 ? Math.round(((slope * n) / yMean) * 10000) / 100 : 0;

  const sd = stdDev(series, yMean);
  const cv = yMean !== 0 ? sd / Math.abs(yMean) : 0;
  if (cv > 0.35) return { direction: 'volatile', slopePct };

  if (Math.abs(slopePct) < 3) return { direction: 'stable', slopePct };
  const improving = higherIsBetter ? slopePct > 0 : slopePct < 0;
  return { direction: improving ? 'improving' : 'declining', slopePct };
}

/**
 * Naive seasonal-adjusted linear forecast: fits a linear trend to the
 * trailing window and projects it forward `periods` steps. Intentionally
 * simple and clearly labeled as an estimate everywhere it's surfaced — see
 * ai/insights.ts — rather than presented as a high-confidence prediction.
 */
export function linearForecast(series: number[], periods: number): number[] {
  if (series.length < 2) return Array(periods).fill(series[0] ?? 0);
  const n = series.length;
  const xs = series.map((_, i) => i);
  const xMean = mean(xs);
  const yMean = mean(series);
  const num = xs.reduce((s, x, i) => s + (x - xMean) * (series[i] - yMean), 0);
  const den = xs.reduce((s, x) => s + (x - xMean) ** 2, 0) || 1;
  const slope = num / den;
  const intercept = yMean - slope * xMean;
  return Array.from({ length: periods }, (_, i) => Math.max(0, Math.round((intercept + slope * (n + i)) * 100) / 100));
}
