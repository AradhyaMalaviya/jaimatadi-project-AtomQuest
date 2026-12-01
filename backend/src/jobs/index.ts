import { Prisma } from '@prisma/client';
import type { FastifyBaseLogger } from 'fastify';
import cron from 'node-cron';
import { env } from '../config/env';
import { prisma } from '../db/client';
import { buildReportCsv, scheduledReportCutoff } from '../services/reportExport';

export function initJobs(log: FastifyBaseLogger) {
  const schedule = env.REPORT_EXPORT_CRON;
  if (!schedule || env.NODE_ENV === 'test') return;
  if (!cron.validate(schedule) || schedule.split(/\s+/).length !== 5) {
    throw new Error('REPORT_EXPORT_CRON must be a five-field cron schedule');
  }
  const job = cron.schedule(schedule, async () => {
    const period = new Date(Math.floor(Date.now() / 60_000) * 60_000);
    try {
      await prisma.$transaction(async tx => {
        // The transaction lock keeps API replicas from generating the same report concurrently.
        const [lock] = await tx.$queryRaw<{ acquired: boolean }[]>`SELECT pg_try_advisory_xact_lock(3190417) AS acquired`;
        if (!lock.acquired || await tx.scheduledReport.findUnique({ where: { period }, select: { period: true } })) return;
        const filename = 'atomquest-goals-' + period.toISOString().replace(/[:.]/g, '-') + '.csv';
        const content = await buildReportCsv('goals', {}, tx);
        await tx.scheduledReport.create({ data: { period, filename, content } });
        const cutoff = scheduledReportCutoff(period.getTime());
        await tx.scheduledReport.deleteMany({ where: { period: { lt: cutoff } } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead, timeout: 60_000 });
    } catch (error) {
      log.error({ err: error }, 'Scheduled report generation failed');
    }
  }, { timezone: 'UTC' });
  return job;
}
