import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { authMiddleware, requireRole } from '../middleware/auth';
import { auditService } from '../services/auditService';
import { z } from 'zod';
import { HttpError } from '../utils/httpError';

const auditFilter = z.object({
  action: z.string().max(30).optional(),
  actorId: z.string().max(128).optional(),
  targetId: z.string().max(128).optional(),
}).strict();

export default async function auditEventRoutes(fastify: FastifyInstance, options: FastifyPluginOptions) {
  fastify.addHook('preHandler', authMiddleware);
  fastify.addHook('preHandler', requireRole(['ADMIN']));

  fastify.get('/', async (request) => {
    const filters = auditFilter.safeParse(request.query);
    if (!filters.success) throw new HttpError(400, 'Invalid audit filters');
    const events = await auditService.getEvents(filters.data);
    return { success: true, data: events };
  });
}
