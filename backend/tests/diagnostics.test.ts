import { describe, it, expect, vi } from 'vitest';

// Mock DB, Mongoose, and Redis before imports
vi.mock('../src/db/prisma', () => ({
  default: {
    interview: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'int-1',
          title: 'System Design Interview',
          status: 'created',
          userId: 'usr-1',
          user: { id: 'usr-1', email: 'test@example.com', name: 'Test User' }
        }
      ]),
      groupBy: vi.fn().mockResolvedValue([{ type: 'Backend', status: 'created', _count: { id: 1 } }])
    },
    $queryRaw: vi.fn().mockResolvedValue([
      { interview_id: 'int-1', title: 'System Design Interview', user_id: 'usr-1', user_email: 'test@example.com' }
    ])
  },
  checkPostgresConnection: vi.fn().mockResolvedValue('connected')
}));

vi.mock('../src/db/mongoose', () => ({
  getMongoStatus: vi.fn().mockReturnValue('connected')
}));

vi.mock('../src/services/redis', () => ({
  getRedisStatus: vi.fn().mockReturnValue('connected')
}));

import request from 'supertest';
import express from 'express';
import { 
  getEventLoopDiagnostic, 
  getHoistingDiagnostic, 
  getSystemDesignDiagnostic, 
  getSqlJoinsDiagnostic 
} from '../src/controllers/diagnostics';

const app = express();
app.use(express.json());

// JavaScript — Event loop
app.get('/api/diagnostics/event-loop', getEventLoopDiagnostic);
// JavaScript — Hoisting
app.get('/api/diagnostics/hoisting', getHoistingDiagnostic);
// System design basics: Frontend, backend, DB and other systems integration
app.get('/api/diagnostics/system-design', getSystemDesignDiagnostic);
// SQL JOINs
app.get('/api/diagnostics/sql-joins', getSqlJoinsDiagnostic);

describe('Diagnostics & System Verification API', () => {
  // JavaScript — Event loop
  it('should execute Event Loop diagnostic and return execution priority order', async () => {
    const res = await request(app).get('/api/diagnostics/event-loop');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.executionOrder).toBeDefined();
    expect(res.body.data.executionOrder.length).toBeGreaterThan(0);
  });

  // JavaScript — Hoisting
  it('should execute Hoisting diagnostic and return hoisting behavior breakdown', async () => {
    const res = await request(app).get('/api/diagnostics/hoisting');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.some((item: any) => item.type === 'function')).toBe(true);
    expect(res.body.data.some((item: any) => item.type === 'let')).toBe(true);
  });

  // System design basics: Frontend, backend, DB and other systems integration
  it('should return system design integration telemetry across all system layers', async () => {
    const res = await request(app).get('/api/diagnostics/system-design');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.frontend).toBeDefined();
    expect(res.body.data.backend).toBeDefined();
    expect(res.body.data.databases.relationalPostgres.status).toBeDefined();
    expect(res.body.data.databases.documentMongo.status).toBeDefined();
    expect(res.body.data.cachingAndSockets.cache.status).toBeDefined();
  });

  // SQL JOINs
  it('should execute SQL JOINs diagnostic with Prisma relational include & raw SQL inner join', async () => {
    const res = await request(app).get('/api/diagnostics/sql-joins');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.prismaRelationJoin).toBeDefined();
    expect(res.body.data.rawSqlInnerJoin).toBeDefined();
    expect(res.body.data.explanation).toContain('SQL INNER JOIN');
  });
});
