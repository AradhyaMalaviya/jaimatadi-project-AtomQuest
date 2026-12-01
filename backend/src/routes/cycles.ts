import { Quarter } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../db/client';
import { authMiddleware, requireRole } from '../middleware/auth';
import { CreateGoalSchema } from '../validators';
import { HttpError } from '../utils/httpError';

const cycleName = z.string().trim().min(1).max(80).regex(/^[\p{L}\p{N} _-]+$/u);
const cycleSchema = z.object({
  name: cycleName,
  windows: z.array(z.object({
    quarter: z.nativeEnum(Quarter),
    opensAt: z.string().datetime({ offset: true }).transform(value => new Date(value)),
    closesAt: z.string().datetime({ offset: true }).transform(value => new Date(value)),
  })).max(4).default([]),
}).superRefine(({ windows }, ctx) => {
  if (new Set(windows.map(window => window.quarter)).size !== windows.length ||
      windows.some(window => window.closesAt <= window.opensAt)) {
    ctx.addIssue({ code: 'custom', path: ['windows'], message: 'Use one window per quarter with a close after the open' });
  }
});

const templateSchema = CreateGoalSchema.extend({ department: z.string().trim().min(1).max(80).nullable().optional() });

export default async function cycleRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authMiddleware);
  const admin = { preHandler: [requireRole(['ADMIN'])] };

  app.get('/', async () => ({
    success: true,
    data: await prisma.performanceCycle.findMany({ include: { windows: true }, orderBy: { name: 'desc' } }),
  }));

  app.put('/', admin, async request => {
    const parsed = cycleSchema.safeParse(request.body);
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
    const { name, windows } = parsed.data;
    const cycle = await prisma.performanceCycle.upsert({
      where: { name },
      create: { name, windows: { create: windows } },
      update: { windows: { deleteMany: {}, create: windows } },
      include: { windows: true },
    });
    return { success: true, data: cycle };
  });

  app.get('/templates', async request => {
    const { role, userId } = (request as any).user;
    const user = role === 'ADMIN' ? null : await prisma.user.findUnique({
      where: { id: userId }, select: { department: true },
    });
    const department = user?.department;
    const where = role === 'ADMIN' ? {} : { OR: [{ department: null }, ...(department ? [{ department }] : [])] };
    return { success: true, data: await prisma.goalTemplate.findMany({ where, orderBy: { title: 'asc' } }) };
  });

  app.post('/templates', admin, async request => {
    const parsed = templateSchema.safeParse(request.body);
    if (!parsed.success) throw new HttpError(400, parsed.error.issues[0].message);
    return { success: true, data: await prisma.goalTemplate.create({ data: parsed.data }) };
  });

  app.delete('/templates/:id', admin, async request => {
    const { id } = request.params as { id: string };
    const result = await prisma.goalTemplate.deleteMany({ where: { id } });
    if (!result.count) throw new HttpError(404, 'Template not found');
    return { success: true };
  });
}
