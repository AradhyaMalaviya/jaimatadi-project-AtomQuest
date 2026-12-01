import { GoalSheetStatus, Prisma } from '@prisma/client';
import { prisma } from '../db/client';
import { ManagerReviewDto, UpdateGoalSheetDto, UserContext } from '../types';
import { auditService } from './auditService';
import { calculateScore } from '../utils/scoreCalculator';
import { HttpError } from '../utils/httpError';

const goalSheetInclude = {
  goals: true,
  checkIns: { include: { achievements: true } },
} satisfies Prisma.GoalSheetInclude;

type SheetWithCheckIns = Prisma.GoalSheetGetPayload<{ include: typeof goalSheetInclude }>;

// Older versions could persist an achievement against a goal on another sheet.
export const scopeSheetAchievements = ({ goals, checkIns, ...sheet }: SheetWithCheckIns): SheetWithCheckIns => {
  const goalIds = new Set(goals.map(goal => goal.id));
  return {
    ...sheet,
    goals,
    checkIns: checkIns.map(checkIn => ({
      ...checkIn, achievements: checkIn.achievements.filter(achievement => goalIds.has(achievement.goalId)),
    })),
  };
};

const sheetScope = (userId: string, role: string): Prisma.GoalSheetWhereInput => {
  if (role === 'ADMIN') return {};
  if (role === 'MANAGER') return { employee: { managerId: userId } };
  return { employeeId: userId };
};

const editable = (status: GoalSheetStatus) =>
  status === GoalSheetStatus.DRAFT || status === GoalSheetStatus.RETURNED;

export const lockGoalSheet = (tx: Prisma.TransactionClient, sheetId: string) =>
  tx.$queryRaw`SELECT id FROM "GoalSheet" WHERE id = ${sheetId} FOR UPDATE`;

const validateTotal = (goals: { weightage: number }[]) => {
  const total = goals.reduce((sum, goal) => sum + goal.weightage, 0);
  if (Math.abs(total - 100) > 1e-8) throw new HttpError(400, 'Total weightage must equal exactly 100%');
};

export const goalSheetService = {
  getVisibleSheets(userId: string, role: string, cycle?: string) {
    return prisma.goalSheet.findMany({
      where: { ...sheetScope(userId, role), cycle },
      include: goalSheetInclude,
      orderBy: { updatedAt: 'desc' },
    });
  },

  getByEmployeeId(employeeId: string, cycle: string) {
    return prisma.goalSheet.findUnique({
      where: { employeeId_cycle: { employeeId, cycle } },
      include: goalSheetInclude,
    });
  },

  async getRevisions(sheetId: string, user: UserContext) {
    const sheet = await prisma.goalSheet.findFirst({
      where: { id: sheetId, ...sheetScope(user.userId, user.role) },
      select: { revisions: { orderBy: { archivedAt: 'desc' } } },
    });
    if (!sheet) throw new HttpError(404, 'Goal sheet not found');
    return sheet.revisions;
  },

  async createOrUpdateDraft(employeeId: string, cycle: string, data: UpdateGoalSheetDto) {
    return prisma.$transaction(async tx => {
      // Serialize first writes before the employee has a sheet row to lock.
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${employeeId}), hashtext(${cycle}))`;
      if (!await tx.performanceCycle.findUnique({ where: { name: cycle } })) {
        throw new HttpError(400, 'Select a configured performance cycle');
      }
      const sheet = await tx.goalSheet.upsert({
        where: { employeeId_cycle: { employeeId, cycle } },
        create: { employeeId, cycle },
        update: { updatedAt: new Date() },
      });
      if (!editable(sheet.status)) throw new HttpError(409, 'Cannot edit a locked goal sheet');
      if (await tx.checkIn.count({ where: { sheetId: sheet.id } })) {
        throw new HttpError(409, 'This sheet has check-ins. Archive the approved baseline before editing');
      }
      await tx.goal.deleteMany({ where: { sheetId: sheet.id } });
      await tx.goal.createMany({ data: data.goals.map(goal => ({ ...goal, sheetId: sheet.id })) });
      await auditService.logEvent('EDIT', employeeId, sheet.id, { goalCount: data.goals.length }, tx);
      return tx.goalSheet.findUniqueOrThrow({ where: { id: sheet.id }, include: goalSheetInclude });
    });
  },

  async unlockSheet(sheetId: string, adminId: string, reason: string) {
    return prisma.$transaction(async tx => {
      await lockGoalSheet(tx, sheetId);
      const sheet = await tx.goalSheet.findUnique({ where: { id: sheetId }, include: goalSheetInclude });
      if (!sheet) throw new HttpError(404, 'Goal sheet not found');
      const legacyReopen = editable(sheet.status) && !!sheet.approvedAt && sheet.checkIns.length > 0;
      if (sheet.status !== GoalSheetStatus.APPROVED && !legacyReopen) {
        throw new HttpError(409, 'Only approved sheets or previously reopened sheets with check-ins can be archived');
      }
      const goals = new Map(sheet.goals.map(goal => [goal.id, goal]));
      const checkIns = scopeSheetAchievements(sheet).checkIns.map(checkIn => ({
        ...checkIn,
        achievements: checkIn.achievements.map(achievement => {
          const goal = goals.get(achievement.goalId);
          return { ...achievement, score: goal ? calculateScore(goal, achievement) : null };
        }),
      }));
      const snapshot = JSON.parse(JSON.stringify({ ...sheet, checkIns })) as Prisma.InputJsonValue;
      const revision = await tx.goalSheetRevision.create({ data: { sheetId, reason, snapshot } });
      await tx.checkIn.deleteMany({ where: { sheetId } });
      const result = await tx.goalSheet.update({
        where: { id: sheetId },
        data: { status: GoalSheetStatus.DRAFT, approvedAt: null, submittedAt: null, managerFeedback: null },
        include: goalSheetInclude,
      });
      await auditService.logEvent('UNLOCK', adminId, sheetId, { reason, revisionId: revision.id }, tx);
      return result;
    });
  },

  async submitForApproval(employeeId: string, cycle: string) {
    return prisma.$transaction(async tx => {
      const found = await tx.goalSheet.findUnique({ where: { employeeId_cycle: { employeeId, cycle } } });
      if (!found) throw new HttpError(404, 'Goal sheet not found');
      await lockGoalSheet(tx, found.id);
      const sheet = await tx.goalSheet.findUniqueOrThrow({ where: { id: found.id }, include: { goals: true } });
      if (!editable(sheet.status)) throw new HttpError(409, 'Goal sheet is already submitted or approved');
      validateTotal(sheet.goals);
      for (const goal of sheet.goals) {
        if (!goal.title.trim() || !goal.target.trim()) throw new HttpError(400, 'Every goal requires a title and target');
      }
      const result = await tx.goalSheet.update({
        where: { id: sheet.id },
        data: { status: GoalSheetStatus.SUBMITTED, submittedAt: new Date() },
        include: goalSheetInclude,
      });
      await auditService.logEvent('SUBMIT', employeeId, sheet.id, undefined, tx);
      return result;
    });
  },

  async managerReview(sheetId: string, managerId: string, data: ManagerReviewDto, action: 'APPROVE' | 'RETURN') {
    return prisma.$transaction(async tx => {
      await lockGoalSheet(tx, sheetId);
      const sheet = await tx.goalSheet.findUnique({
        where: { id: sheetId },
        include: { employee: { select: { managerId: true } }, goals: true },
      });
      if (!sheet) throw new HttpError(404, 'Goal sheet not found');
      if (sheet.employee.managerId !== managerId) throw new HttpError(403, 'You are not this employee’s manager');
      if (sheet.status !== GoalSheetStatus.SUBMITTED) throw new HttpError(409, 'Goal sheet is not pending approval');

      const edits = data.goals ?? [];
      const byId = new Map(edits.map(goal => [goal.id, goal]));
      if (byId.size !== edits.length || edits.some(edit => !sheet.goals.some(goal => goal.id === edit.id))) {
        throw new HttpError(400, 'Edited goals must belong to the reviewed sheet');
      }
      if (action === 'APPROVE') {
        validateTotal(sheet.goals.map(goal => byId.get(goal.id) ?? goal));
        for (const { id, target, weightage } of edits) {
          await tx.goal.update({ where: { id, sheetId }, data: { target, weightage } });
        }
      }

      const result = await tx.goalSheet.update({
        where: { id: sheetId },
        data: {
          status: action === 'APPROVE' ? GoalSheetStatus.APPROVED : GoalSheetStatus.RETURNED,
          approvedAt: action === 'APPROVE' ? new Date() : null,
          managerFeedback: data.managerFeedback || null,
        },
        include: goalSheetInclude,
      });
      await auditService.logEvent(action, managerId, sheetId, {
        feedback: data.managerFeedback || null,
        edits: action === 'APPROVE' ? edits : [],
      }, tx);
      return result;
    });
  },

  getPendingApprovals(managerId: string) {
    return prisma.goalSheet.findMany({
      where: { employee: { managerId }, status: GoalSheetStatus.SUBMITTED },
      include: goalSheetInclude,
    });
  },
};
