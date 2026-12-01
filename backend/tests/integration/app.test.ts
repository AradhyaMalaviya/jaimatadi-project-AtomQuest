import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import supertest from 'supertest';
import { buildApp } from '../../src/app';
import { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { prisma } from '../../src/db/client';
import { hashSessionToken, issueAccessToken } from '../../src/services/authService';

let app: FastifyInstance;

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
  await prisma.$disconnect();
});

describe('Health Routes', () => {
  it('GET /health should return status ok', async () => {
    const response = await supertest(app.server).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});

describe('GoalSheet Validation', () => {
  it('POST /api/goal-sheets/draft/:cycle should validate min weightage', async () => {
    const id = 'validation-' + randomUUID();
    const user = await prisma.user.create({ data: { id, name: 'Validation User', email: id + '@example.test' } });
    const session = await prisma.authSession.create({
      data: { tokenHash: hashSessionToken(randomUUID()), userId: user.id, expiresAt: new Date(Date.now() + 60_000) },
    });
    const accessToken = issueAccessToken(session);
    
    const response = await supertest(app.server)
      .post('/api/goal-sheets/draft/2024')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        goals: [
          {
            title: 'Bad Goal',
            thrustArea: 'Sales',
            uom: 'NUMERIC',
            target: '100',
            weightage: 5 // Too low, should trigger validation error
          }
        ]
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    expect(response.body.errors.goals[0].weightage._errors).toContain('Minimum 10% weightage per goal required');
  });
});
