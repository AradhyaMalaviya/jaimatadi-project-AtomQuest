import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { HTTPMethods } from 'fastify';
import { Role } from '@prisma/client';
import { buildApp } from '../../src/app';
import { prisma } from '../../src/db/client';
import { hashSessionToken, issueAccessToken } from '../../src/services/authService';
import { env } from '../../src/config/env';

const suffix = randomUUID();
const admin = { id: 'admin-' + suffix, role: Role.ADMIN };
const manager = { id: 'manager-' + suffix, role: Role.MANAGER };
const otherManager = { id: 'other-manager-' + suffix, role: Role.MANAGER };
const employee = { id: 'employee-' + suffix, role: Role.EMPLOYEE };
const otherEmployee = { id: 'other-employee-' + suffix, role: Role.EMPLOYEE };
const cycle = 'QA ' + suffix;
const otherCycle = 'Other ' + suffix;

let app: Awaited<ReturnType<typeof buildApp>>;
const accessTokens = new Map<string, string>();

const request = (method: HTTPMethods, url: string, actor?: typeof employee | typeof admin | typeof manager, payload?: object) =>
  app.inject({
    method, url, payload,
    headers: actor ? { authorization: 'Bearer ' + accessTokens.get(actor.id) } : undefined,
  });

const draft = (actor: typeof employee, title: string, name = cycle, weightage = 100) =>
  request('POST', '/api/goal-sheets/draft/' + encodeURIComponent(name), actor, {
    goals: [{ title, thrustArea: 'Revenue Growth', uom: 'NUMERIC', target: '100', weightage }],
  });

beforeAll(async () => {
  app = await buildApp();
  await app.ready();
  for (const actor of [admin, manager, otherManager, employee, otherEmployee]) {
    await prisma.user.create({
      data: {
        ...actor, name: actor.id, email: actor.id + '@example.test', department: 'QA',
        managerId: actor === employee ? manager.id : actor === otherEmployee ? otherManager.id : null,
      },
    });
    const session = await prisma.authSession.create({
      data: { tokenHash: hashSessionToken(randomUUID()), userId: actor.id, expiresAt: new Date(Date.now() + 60_000) },
    });
    accessTokens.set(actor.id, issueAccessToken(session));
  }
  await prisma.performanceCycle.createMany({ data: [{ name: cycle }, { name: otherCycle }] });
});

afterAll(async () => {
  await app?.close();
  await prisma.$disconnect();
});

describe('Pilot API with PostgreSQL', () => {
  it('checks database readiness and isolates reports to admins', async () => {
    expect((await request('GET', '/health/ready')).statusCode).toBe(200);
    expect((await request('GET', '/api/users/me')).statusCode).toBe(401);
    expect((await request('GET', '/api/reports/stats', employee)).statusCode).toBe(403);
    expect((await request('GET', '/api/reports/stats', admin)).statusCode).toBe(200);
    expect((await request('GET', '/api/reports/scheduled', employee)).statusCode).toBe(403);
  });

  it('allows the frontend to preflight cycle updates and template removal', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/api/cycles',
      headers: {
        origin: env.ALLOWED_ORIGINS[0],
        'access-control-request-method': 'PUT',
        'access-control-request-headers': 'authorization,content-type',
      },
    });
    expect(response.statusCode).toBe(204);
    expect(response.headers['access-control-allow-methods']).toContain('PUT');
    expect(response.headers['access-control-allow-methods']).toContain('DELETE');
  });

  it('disables mock login outside development and revokes access and refresh on logout', async () => {
    expect((await request('GET', '/api/auth/options')).json().data.mockUsers).toEqual([]);
    expect((await request('POST', '/api/auth/login', undefined, { userId: employee.id })).statusCode).toBe(404);
    const token = randomUUID();
    await prisma.authSession.create({
      data: { tokenHash: hashSessionToken(token), userId: employee.id, expiresAt: new Date(Date.now() + 60_000) },
    });
    const headers = { cookie: 'atomquest_session=' + token };
    const refreshed = (await app.inject({ method: 'POST', url: '/api/auth/refresh', headers })).json().data;
    expect(refreshed.user.id).toBe(employee.id);
    const identityRequest = { url: '/api/users/me', headers: { authorization: 'Bearer ' + refreshed.accessToken } };
    expect((await app.inject(identityRequest)).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/auth/logout', headers })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/api/auth/refresh', headers })).statusCode).toBe(401);
    expect((await app.inject(identityRequest)).statusCode).toBe(401);
  });

  it('enforces current roles on access tokens that were issued before a role change', async () => {
    const adminToken = accessTokens.get(admin.id);
    const reportRequest = { url: '/api/reports/stats', headers: { authorization: 'Bearer ' + adminToken } };
    expect((await app.inject(reportRequest)).statusCode).toBe(200);
    await prisma.user.update({ where: { id: admin.id }, data: { role: Role.EMPLOYEE } });
    try {
      expect((await app.inject(reportRequest)).statusCode).toBe(403);
    } finally {
      await prisma.user.update({ where: { id: admin.id }, data: { role: Role.ADMIN } });
    }
  });

  it('enforces scheduled report retention even when the scheduler is disabled', async () => {
    const now = Date.now();
    const expired = new Date(now - (env.REPORT_EXPORT_RETENTION_DAYS + 1) * 86_400_000);
    const current = new Date(now);
    await prisma.scheduledReport.createMany({
      data: [expired, current].map(period => ({ period, filename: 'test.csv', content: 'header\r\n' })),
    });
    const listed = (await request('GET', '/api/reports/scheduled', admin)).json().data;
    expect(listed.some((report: { period: string }) => report.period === expired.toISOString())).toBe(false);
    expect(listed.some((report: { period: string }) => report.period === current.toISOString())).toBe(true);
    const url = '/api/reports/scheduled/';
    expect((await request('GET', url + encodeURIComponent(expired.toISOString()), admin)).statusCode).toBe(404);
    expect((await request('GET', url + encodeURIComponent(current.toISOString()), admin)).statusCode).toBe(200);
  });

  it('rejects invalid goal weights on submission and limits draft writes to employees', async () => {
    expect((await draft(employee, 'Underweight draft', otherCycle, 50)).statusCode).toBe(200);
    const bad = await request('POST', '/api/goal-sheets/submit/' + encodeURIComponent(otherCycle), employee);
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error.message).toMatch(/100%/);
    expect((await request('POST', '/api/goal-sheets/draft/' + encodeURIComponent(otherCycle), manager, { goals: [] })).statusCode).toBe(403);
  });

  it('scopes sheets and goals, preserves a reviewed baseline, and applies export filters', async () => {
    const save = await draft(employee, 'Pilot goal ' + suffix);
    const foreignSave = await draft(otherEmployee, 'Other employee goal ' + suffix);
    expect(save.statusCode).toBe(200);
    expect(foreignSave.statusCode).toBe(200);
    const sheet = save.json().data;
    const foreignSheet = foreignSave.json().data;
    expect((await request('POST', '/api/goal-sheets/submit/' + encodeURIComponent(cycle), employee)).statusCode).toBe(200);
    const reviewUrl = '/api/goal-sheets/review/' + sheet.id;
    expect((await request('POST', reviewUrl, otherManager, { action: 'APPROVE' })).statusCode).toBe(403);
    expect((await request('POST', reviewUrl, manager, {
      action: 'APPROVE', goals: [{ id: foreignSheet.goals[0].id, target: '101', weightage: 100 }],
    })).statusCode).toBe(400);
    expect((await request('POST', reviewUrl, manager, { action: 'APPROVE' })).statusCode).toBe(200);

    const now = Date.now();
    const windowFor = (quarter: string, offset: number) => ({
      quarter, opensAt: new Date(now + offset).toISOString(), closesAt: new Date(now + offset + 60_000).toISOString(),
    });
    const windows = [windowFor('Q1', -120_000), windowFor('Q2', 60_000)];
    expect((await request('PUT', '/api/cycles', admin, { name: cycle, windows })).statusCode).toBe(200);
    expect((await request('PUT', '/api/cycles', admin, { name: cycle, windows })).statusCode).toBe(200);

    const checkInUrl = '/api/check-ins/' + sheet.id + '/submit';
    const achievement = { goalId: sheet.goals[0].id, actual: '88', status: 'ON_TRACK' };
    expect((await request('POST', checkInUrl, employee, {
      quarter: 'Q1', achievements: [{ ...achievement, goalId: foreignSheet.goals[0].id }],
    })).statusCode).toBe(400);
    expect((await request('POST', checkInUrl, employee, { quarter: 'Q2', achievements: [achievement] })).statusCode).toBe(409);
    const checkIn = await request('POST', checkInUrl, employee, { quarter: 'Q1', achievements: [achievement] });
    expect(checkIn.statusCode).toBe(200);
    expect(checkIn.json().data.isLate).toBe(true);
    const checkInId = checkIn.json().data.id;
    const foreignGoalId = foreignSheet.goals[0].id;
    await prisma.achievement.create({
      data: { checkInId, goalId: foreignGoalId, actual: '99', status: 'COMPLETED' },
    });
    const storedSheet = (await request('GET', '/api/goal-sheets/' + employee.id + '/' + encodeURIComponent(cycle), employee)).json().data;
    expect(storedSheet.checkIns[0].achievements.map((item: { goalId: string }) => item.goalId)).toEqual([achievement.goalId]);
    const scoreUrl = '/api/check-ins/' + checkInId + '/scores';
    expect((await request('GET', scoreUrl, otherEmployee)).statusCode).toBe(404);
    expect((await request('GET', scoreUrl, otherManager)).statusCode).toBe(404);
    expect((await request('GET', scoreUrl, manager)).json().data.weightedTotal).toBe(88);

    const reviewCheckIn = '/api/check-ins/review/' + checkInId;
    expect((await request('POST', reviewCheckIn, manager, {
      overrides: [{ goalId: foreignGoalId, overrideScore: 90, overrideJustification: 'Invalid historical goal' }],
    })).statusCode).toBe(400);
    expect((await request('POST', reviewCheckIn, manager, {
      overrides: [{ goalId: achievement.goalId, overrideScore: 90, overrideJustification: ' ' }],
    })).statusCode).toBe(400);
    for (const overrideScore of [90, null, 92]) {
      expect((await request('POST', reviewCheckIn, manager, {
        managerComment: 'Reviewed pilot achievement',
        overrides: [{ goalId: achievement.goalId, overrideScore, overrideJustification: 'Manager confirmed the result' }],
      })).statusCode).toBe(200);
      const scores = (await request('GET', scoreUrl, employee)).json().data;
      expect(scores.scores[0].calculatedScore).toBe(88);
      expect(scores.weightedTotal).toBe(overrideScore ?? 88);
    }
    expect((await request('POST', checkInUrl, employee, { quarter: 'Q1', achievements: [achievement] })).statusCode).toBe(409);

    const query = new URLSearchParams({ cycle, employeeId: employee.id, quarter: 'Q1' });
    const csv = await request('GET', '/api/reports/export/goals?' + query, admin);
    expect(csv.statusCode).toBe(200);
    expect(csv.body).toContain('Pilot goal ' + suffix);
    expect(csv.body).toContain('92.0%');
    expect(csv.body).not.toContain('Other employee goal');
    expect(csv.body).not.toContain('"Q2"');
    expect((await request('POST', '/api/reports/export/record', admin, {
      format: 'pdf', filters: { cycle, employeeId: employee.id, quarter: 'Q1' },
    })).statusCode).toBe(200);
    const audit = await prisma.auditEvent.findFirstOrThrow({ where: { action: 'EXPORT', actorId: admin.id } });
    await expect(prisma.auditEvent.update({ where: { id: audit.id }, data: { action: 'CHANGED' } })).rejects.toThrow(/append-only/);

    const amend = '/api/goal-sheets/unlock/' + sheet.id;
    expect((await request('POST', amend, manager, { reason: 'Scope changed' })).statusCode).toBe(403);
    expect((await request('POST', amend, admin, { reason: 'Scope changed' })).json().data.status).toBe('DRAFT');
    expect((await draft(employee, 'Revised goal')).statusCode).toBe(200);
    const historyUrl = '/api/goal-sheets/revisions/' + sheet.id + '/history';
    expect((await request('GET', historyUrl, otherEmployee)).statusCode).toBe(404);
    const history = (await request('GET', historyUrl, employee)).json().data;
    expect(history[0].snapshot.checkIns[0].achievements).toHaveLength(1);
    expect(history[0].snapshot.checkIns[0].achievements[0].score).toBe(92);
    expect(history[0].snapshot.goals[0].title).toBe('Pilot goal ' + suffix);
  });
});
