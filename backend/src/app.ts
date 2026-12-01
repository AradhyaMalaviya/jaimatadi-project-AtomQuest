import Fastify, { LogController } from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import pino from 'pino';
import { env } from './config/env';
import { prisma } from './db/client';

// Route imports
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import goalSheetRoutes from './routes/goalSheets';
import checkInRoutes from './routes/checkIns';
import auditEventRoutes from './routes/auditEvents';
import reportRoutes from './routes/reports';
import cycleRoutes from './routes/cycles';
import { initJobs } from './jobs';

export const buildApp = async () => {
  const app = Fastify({
    logController: new LogController({
      disableRequestLogging: request => request.url.split('?')[0] === '/api/auth/callback/sso',
    }),
    loggerInstance: pino({
      level: env.NODE_ENV === 'production' ? 'info' : 'debug',
      transport: env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined,
    }),
  });

  await app.register(cors, {
    origin: env.ALLOWED_ORIGINS,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  });

  await app.register(cookie, {
    secret: env.JWT_REFRESH_SECRET,
  });

  // Basic health check
  app.get('/health', async () => {
    return { status: 'ok' };
  });

  app.get('/health/ready', async (req, reply) => {
    try {
      await prisma.performanceCycle.findFirst({ select: { name: true } });
      return { status: 'ready' };
    } catch {
      return reply.status(503).send({ status: 'not ready' });
    }
  });

  // Register routes
  app.register(authRoutes, { prefix: '/api/auth' });
  app.register(userRoutes, { prefix: '/api/users' });
  app.register(goalSheetRoutes, { prefix: '/api/goal-sheets' });
  app.register(checkInRoutes, { prefix: '/api/check-ins' });
  app.register(auditEventRoutes, { prefix: '/api/audit-events' });
  app.register(reportRoutes, { prefix: '/api/reports' });
  app.register(cycleRoutes, { prefix: '/api/cycles' });

  // Initialize jobs
  const reportJob = initJobs(app.log);
  app.addHook('onClose', async () => { reportJob?.stop(); });

  // Global Error Handler
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number' &&
        error.statusCode >= 400 && error.statusCode < 500) {
      return reply.status(error.statusCode).send({ success: false, error: { code: 'BAD_REQUEST', message: error.message } });
    }
    app.log.error(error);
    if (env.NODE_ENV === 'production') {
      return reply.status(500).send({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
    }
    const cause = error instanceof Error ? error : undefined;
    return reply.status(500).send({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: cause?.message || 'An unexpected error occurred', details: cause?.stack },
    });
  });

  return app;
};

if (require.main === module) {
  buildApp()
    .then((app) => {
      app.listen({ port: env.PORT, host: env.HOST ?? (env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1') }, (err) => {
        if (err) {
          app.log.error(err);
          process.exit(1);
        }
      });
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
