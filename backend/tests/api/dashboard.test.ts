import { describe, expect, it, beforeAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();
let token: string;

beforeAll(async () => {
  const login = await request(app).post('/api/auth/login').send({ email: 'analyst@textileops.demo', password: 'Demo@12345' });
  token = login.body.token;
});

describe('GET /api/dashboard', () => {
  it('requires auth', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(401);
  });

  it('returns real KPIs for the default date range (anchored on dataset, not wall clock)', async () => {
    const res = await request(app).get('/api/dashboard?preset=90d').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.kpis.production.value).toBeGreaterThan(0);
    expect(res.body.kpis.quality.value).toBeGreaterThan(0);
    expect(res.body.kpis.quality.value).toBeLessThanOrEqual(100);
  });

  it('returns an empty-but-valid shape for a date range outside the dataset', async () => {
    const res = await request(app)
      .get('/api/dashboard?startDate=1990-01-01&endDate=1990-02-01')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.kpis.production.value).toBe(0);
  });
});

describe('GET /api/production', () => {
  it('returns production KPIs and a trend series', async () => {
    const res = await request(app).get('/api/production?preset=1y').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.kpis.achievementPct).toBeGreaterThan(0);
    expect(Array.isArray(res.body.trend)).toBe(true);
    expect(res.body.trend.length).toBeGreaterThan(0);
  });
});

describe('GET /api/ai-insights', () => {
  it('returns a structured, grounded insights report', async () => {
    const res = await request(app).get('/api/ai-insights?preset=1y').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(typeof res.body.executiveSummary).toBe('string');
    expect(Array.isArray(res.body.recommendations)).toBe(true);
    expect(Array.isArray(res.body.trends)).toBe(true);
  });
});

describe('pagination', () => {
  it('rejects an out-of-range page size', async () => {
    const res = await request(app).get('/api/production/records?pageSize=9999').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('paginates production records', async () => {
    const res = await request(app).get('/api/production/records?pageSize=10&page=1').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(10);
    expect(res.body.pagination.page).toBe(1);
  });
});
