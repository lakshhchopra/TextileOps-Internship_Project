import { describe, expect, it } from 'vitest';
import { detectZScoreAnomalies, classifyTrend, linearForecast } from '../../src/analytics/anomalies';

describe('detectZScoreAnomalies', () => {
  it('flags a clear spike', () => {
    const series = [10, 11, 9, 10, 12, 11, 10, 50, 9, 11];
    const anomalies = detectZScoreAnomalies(series, 2);
    expect(anomalies.some((a) => a.index === 7 && a.direction === 'spike')).toBe(true);
  });

  it('returns empty for short series', () => {
    expect(detectZScoreAnomalies([1, 2, 3])).toEqual([]);
  });

  it('returns empty for a flat series (zero std dev)', () => {
    expect(detectZScoreAnomalies([5, 5, 5, 5, 5, 5])).toEqual([]);
  });
});

describe('classifyTrend', () => {
  it('classifies a rising series as improving when higherIsBetter', () => {
    const series = [10, 12, 14, 16, 18, 20];
    expect(classifyTrend(series, true).direction).toBe('improving');
  });

  it('classifies a rising series as declining when higherIsBetter is false (e.g. downtime)', () => {
    const series = [10, 12, 14, 16, 18, 20];
    expect(classifyTrend(series, false).direction).toBe('declining');
  });

  it('classifies a flat series as stable', () => {
    const series = [50, 51, 49, 50, 50, 51];
    expect(classifyTrend(series, true).direction).toBe('stable');
  });

  it('classifies a highly erratic series as volatile', () => {
    const series = [10, 80, 5, 90, 2, 95, 8];
    expect(classifyTrend(series, true).direction).toBe('volatile');
  });
});

describe('linearForecast', () => {
  it('projects a linear trend forward', () => {
    const series = [10, 20, 30, 40, 50];
    const forecast = linearForecast(series, 2);
    expect(forecast[0]).toBeCloseTo(60, 0);
    expect(forecast[1]).toBeCloseTo(70, 0);
  });

  it('never forecasts negative values', () => {
    const series = [10, 5, 0, -5, -10];
    const forecast = linearForecast(series, 3);
    forecast.forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
  });
});
