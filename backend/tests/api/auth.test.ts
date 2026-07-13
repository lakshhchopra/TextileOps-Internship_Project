import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('POST /api/auth/login', () => {
  it('rejects missing credentials with a validation error', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });

  it('rejects an unknown email', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@textileops.demo', password: 'whatever123' });
    expect(res.status).toBe(401);
  });

  it('logs in a seeded demo account and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'superadmin@textileops.demo', password: 'Demo@12345' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.role).toBe('SUPER_ADMIN');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects the wrong password for a real account', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'superadmin@textileops.demo', password: 'wrong-password' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns the current user for a valid token', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'viewer@textileops.demo', password: 'Demo@12345' });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('viewer@textileops.demo');
  });
});

describe('RBAC on admin routes', () => {
  it('forbids a VIEWER from listing users', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'viewer@textileops.demo', password: 'Demo@12345' });
    const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(403);
  });

  it('allows an ADMIN to list users', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'admin@textileops.demo', password: 'Demo@12345' });
    const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${login.body.token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
