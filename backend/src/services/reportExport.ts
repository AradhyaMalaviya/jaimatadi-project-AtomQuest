import { GoalSheetStatus, Prisma, Quarter } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db/client';
import { calculateScore } from '../utils/scoreCalculator';
import { env } from '../config/env';

export const scheduledReportCutoff = (now = Date.now()) =>
  new Date(now - env.REPORT_EXPORT_RETENTION_DAYS * 86_400_000);

const textFilter = z.string().trim().min(1).max(128).optional();
export const reportFilters = z.object({
  employeeId: textFilter,
  managerId: textFilter,
  department: textFilter,
  cycle: textFilter,
  status: z.nativeEnum(GoalSheetStatus).optional(),
  quarter: z.nativeEnum(Quarter).optional(),
  thrustArea: textFilter,
  auditAction: textFilter,
}).strict();
export type ReportFilters = z.infer<typeof reportFilters>;

const reportInclude = {
  employee: { select: { name: true, department: true, managerId: true, manager: { select: { name: true } } } },
  goals: true,
  checkIns: { include: { achievements: true } },
} satisfies Prisma.GoalSheetInclude;

const sheetsWhere = (filters: ReportFilters): Prisma.GoalSheetWhereInput => ({
  employeeId: filters.employeeId,
  cycle: filters.cycle,
  status: filters.status,
  employee: { managerId: filters.managerId, department: filters.department },
  goals: filters.thrustArea ? { some: { thrustArea: filters.thrustArea } } : undefined,
  checkIns: filters.quarter ? { some: { quarter: filters.quarter, isSubmitted: true } } : undefined,
});

export const getReportSheets = (filters: ReportFilters, db = prisma as Prisma.TransactionClient) =>
  db.goalSheet.findMany({ where: sheetsWhere(filters), include: reportInclude, orderBy: [{ cycle: 'desc' }, { id: 'asc' }] });

export const getReportAudit = (filters: ReportFilters, sheetIds: string[], db = prisma as Prisma.TransactionClient) =>
  db.auditEvent.findMany({
    where: {
      action: filters.auditAction,
      OR: [{ targetId: { in: sheetIds } }, { targetId: 'REPORT' }, { action: 'EXPORT', targetId: null }],
    },
    include: { actor: { select: { name: true } } },
    orderBy: [{ timestamp: 'desc' }, { id: 'desc' }],
  });

export const getReportData = async (filters: ReportFilters, db = prisma as Prisma.TransactionClient) => {
  const sheets = await getReportSheets(filters, db);
  const audit = await getReportAudit(filters, sheets.map(sheet => sheet.id), db);
  return { sheets, audit };
};

const quoteCsv = (value: unknown) => {
  const text = value === null || value === undefined ? '' : String(value);
  const escaped = (typeof value === 'string' && value !== '-' && /^[\x00-\x20]*[=+@-]|^[\t\r\n]/.test(text) ? "'" : '') + text;
  return '"' + escaped.replace(/"/g, '""') + '"';
};

const toCsv = (headers: string[], rows: unknown[][]) =>
  [headers, ...rows].map(row => row.map(quoteCsv).join(',')).join('\r\n') + '\r\n';

export const exportTypes = z.enum(['goals', 'audit', 'check-ins']);
type ExportType = z.infer<typeof exportTypes>;

const goalHeaders = [
  'Employee', 'Employee ID', 'Department', 'Manager', 'Manager ID', 'Cycle', 'Sheet ID', 'Sheet Status',
  'Submitted At', 'Approved At', 'Manager Feedback', 'Goal ID', 'Goal Title', 'Thrust Area', 'UoM',
  'Baseline', 'Target', 'Lower Is Better', 'Weightage', 'Quarter', 'Check-in Submitted',
  'Check-in Submitted At', 'Check-in Late', 'Actual', 'Progress Status', 'Goal Score',
  'Weighted Contribution', 'Override Score', 'Override Justification', 'Manager Check-in Comment',
];

export async function buildReportCsv(type: ExportType, filters: ReportFilters, db = prisma as Prisma.TransactionClient) {
  const sheets = await getReportSheets(filters, db);
  if (type === 'audit') {
    const events = await getReportAudit(filters, sheets.map(sheet => sheet.id), db);
    return toCsv(['Timestamp', 'Actor', 'Action', 'Target ID', 'Details'], events.map(event => [
      event.timestamp.toISOString(), event.actor.name, event.action, event.targetId, JSON.stringify(event.details),
    ]));
  }

  if (type === 'check-ins') {
    return toCsv(['Employee', 'Cycle', 'Quarter', 'Submitted', 'Submitted At', 'Late', 'Manager Check-in Comment'],
      sheets.flatMap(sheet => sheet.checkIns.filter(checkIn => !filters.quarter || filters.quarter === checkIn.quarter)
        .map(checkIn => [
          sheet.employee.name, sheet.cycle, checkIn.quarter, checkIn.isSubmitted,
          checkIn.submittedAt?.toISOString(), checkIn.isLate, checkIn.managerComment,
        ])));
  }

  const quarters = filters.quarter ? [filters.quarter] : Object.values(Quarter);
  const rows = sheets.flatMap(sheet => sheet.goals.filter(goal => !filters.thrustArea || filters.thrustArea === goal.thrustArea)
    .flatMap(goal => quarters.map(quarter => {
      const checkIn = sheet.checkIns.find(item => item.quarter === quarter);
      const achievement = checkIn?.achievements.find(item => item.goalId === goal.id);
      const score = achievement ? calculateScore(goal, achievement) : null;
      return [
        sheet.employee.name, sheet.employeeId, sheet.employee.department, sheet.employee.manager?.name,
        sheet.employee.managerId, sheet.cycle, sheet.id, sheet.status, sheet.submittedAt?.toISOString(),
        sheet.approvedAt?.toISOString(), sheet.managerFeedback, goal.id, goal.title, goal.thrustArea, goal.uom,
        goal.baseline, goal.target, goal.isLowerBetter ? 'Yes' : 'No', goal.weightage + '%', quarter,
        checkIn?.isSubmitted ? 'Yes' : 'No', checkIn?.submittedAt?.toISOString(), checkIn?.isLate ? 'Yes' : 'No',
        achievement?.actual, achievement?.status, score === null ? '' : score.toFixed(1) + '%',
        score === null ? '' : (score * goal.weightage / 100).toFixed(1) + '%',
        achievement?.overrideScore, achievement?.overrideJustification, checkIn?.managerComment,
      ];
    })));
  return toCsv(goalHeaders, rows);
}
