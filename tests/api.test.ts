import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/backend/server';
import { db } from '../src/backend/store/database';

process.env.JWT_SECRET = 'test-secret';

const app = createApp();

const login = async (email: string, password: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  return res.body.data.token as string;
};

describe('Auth and access control', () => {
  beforeEach(() => {
    db.reset();
  });

  it('rejects invalid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'admin@finance.com', password: 'wrong' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('allows admin to create records and fetch summary', async () => {
    const token = await login('admin@finance.com', 'admin123');
    const today = new Date().toISOString();

    const createRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${token}`)
      .send({
        amount: 123.45,
        type: 'income',
        category: 'salary',
        date: today,
        description: 'Test income'
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);

    const summaryRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.success).toBe(true);
    expect(summaryRes.body.data.totalIncome).toBeGreaterThan(0);
  });

  it('prevents viewer from creating records', async () => {
    const token = await login('viewer@finance.com', 'viewer123');
    const today = new Date().toISOString();

    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${token}`)
      .send({
        amount: 50,
        type: 'expense',
        category: 'food',
        date: today,
        description: 'Should fail'
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('allows viewer to read dashboard summary', async () => {
    const token = await login('viewer@finance.com', 'viewer123');

    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
