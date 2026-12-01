import type { FastifyInstance, FastifyReply } from 'fastify';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db/client';
import { authMiddleware, requireRole } from '../middleware/auth';
import { auditService } from '../services/auditService';
import { reportService } from '../services/reportService';
import { buildReportCsv, exportTypes, getReportData, reportFilters, scheduledReportCutoff } from '../services/reportExport';
import { HttpError } from '../utils/httpError';

const exportRequest = z.object({ format: z.enum(['xls', 'pdf']), filters: reportFilters });
const parseFilters = (input: unknown) => {
  const parsed = reportFilters.safeParse(input);
  if (!parsed.success) throw new HttpError(400, 'Invalid report filters');
  return parsed.data;
};

function sendCsv(reply: FastifyReply, filename: string, contents: string) {
  return reply.type('text/csv; charset=utf-8')
    .header('Content-Disposition', 'attachment; filename="' + filename + '"')
    .send('\ufeff' + contents);
}

export default async function reportRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authMiddleware);
  app.addHook('preHandler', requireRole(['ADMIN']));
  app.addHook('onRequest', async (_request, reply) => { reply.header('Cache-Control', 'no-store'); });

  app.get('/stats', async () => ({ success: true, data: await reportService.getDashboardStats() }));
  app.get('/alignment', async () => ({ success: true, data: await reportService.getAlignmentByThrustArea() }));
  app.get('/compliance', async () => ({ success: true, data: await reportService.getCheckInCompliance() }));
  app.get('/managers', async () => ({ success: true, data: await reportService.getManagerSummaries() }));
  app.get('/departments', async () => ({ success: true, data: await reportService.getDepartmentSummaries() }));
  app.get('/returned-analysis', async () => ({ success: true, data: await reportService.getReturnedGoalAnalysis() }));

  app.get('/data', async request => ({
    success: true,
    data: await prisma.$transaction(tx => getReportData(parseFilters(request.query), tx),
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }),
  }));

  app.get('/export/:type', async (request, reply) => {
    const { userId } = (request as any).user;
    const type = exportTypes.safeParse((request.params as { type: string }).type);
    if (!type.success) throw new HttpError(400, 'Invalid CSV report type');
    const filters = parseFilters(request.query);
    const csv = await prisma.$transaction(async tx => {
      const contents = await buildReportCsv(type.data, filters, tx);
      await auditService.logEvent('EXPORT', userId, 'REPORT', { exportType: type.data, format: 'csv', filters }, tx);
      return contents;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    return sendCsv(reply, type.data + '-export-' + new Date().toISOString().slice(0, 10) + '.csv', csv);
  });

  app.post('/export/record', async request => {
    const { userId } = (request as any).user;
    const parsed = exportRequest.safeParse(request.body);
    if (!parsed.success) throw new HttpError(400, 'Invalid export request');
    await auditService.logEvent('EXPORT', userId, 'REPORT', { exportType: 'goals', ...parsed.data });
    return { success: true };
  });

  app.get('/scheduled', async () => ({
    success: true,
    data: await prisma.scheduledReport.findMany({
      where: { period: { gte: scheduledReportCutoff() } },
      select: { period: true, filename: true }, orderBy: { period: 'desc' }, take: 100,
    }),
  }));

  app.get('/scheduled/:period', async (request, reply) => {
    const { userId } = (request as any).user;
    const period = z.string().datetime().safeParse((request.params as { period: string }).period);
    if (!period.success) throw new HttpError(400, 'Invalid report period');
    const reportPeriod = new Date(period.data);
    if (reportPeriod < scheduledReportCutoff()) throw new HttpError(404, 'Scheduled report not found');
    const report = await prisma.$transaction(async tx => {
      const result = await tx.scheduledReport.findUnique({ where: { period: reportPeriod } });
      if (!result) throw new HttpError(404, 'Scheduled report not found');
      await auditService.logEvent('EXPORT', userId, 'REPORT', { exportType: 'scheduled', period: period.data }, tx);
      return result;
    });
    return sendCsv(reply, report.filename, report.content);
  });
}
