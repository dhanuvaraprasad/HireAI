import { describe,expect,it } from 'vitest';
import request from 'supertest';
import { app } from './app.js';

describe('versioned HTTP API',()=>{
 it('reports service readiness without exposing internals',async()=>{
  const response=await request(app).get('/api/v1/health');
  expect([200,503]).toContain(response.status);expect(response.body.service).toBe('hireai-api');expect(response.body.dependencies).toHaveProperty('mongodb');expect(response.body).not.toHaveProperty('stack');
 });
 it('publishes a machine-readable API contract',async()=>{
  const response=await request(app).get('/api/v1/openapi.json').expect(200);expect(response.body.openapi).toBe('3.1.0');expect(response.body.paths).toHaveProperty('/jobs');
 });
 it('rejects invalid registration data before database work',async()=>{
  const response=await request(app).post('/api/v1/auth/register').send({email:'not-an-email',role:'admin'}).expect(400);expect(response.body.error.code).toBe('VALIDATION_ERROR');
 });
});
