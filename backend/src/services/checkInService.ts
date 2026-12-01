import { GoalSheetStatus } from '@prisma/client';
import { prisma } from '../db/client';
import { CheckInDto, CheckInReviewDto, UserContext } from '../types';
import { calculateScore } from '../utils/scoreCalculator';
import { HttpError } from '../utils/httpError';
import { auditService } from './auditService';
import { lockGoalSheet } from './goalSheetService';

export const checkInService = {
  async submitCheckIn(sheetId: string, employeeId: string, data: CheckInDto) {
    return prisma.$transaction(async tx => {
      await lockGoalSheet(tx, sheetId);
      const sheet = await tx.goalSheet.findUnique({
        where: { id: sheetId },
        include: { goals: { select: { id: true } } },
      });
      if (!sheet) throw new HttpError(404, 'Goal sheet not found');
      if (sheet.employeeId !== employeeId) throw new HttpError(403, 'You do not own this sheet');
      if (sheet.status !== GoalSheetStatus.APPROVED) throw new HttpError(409, 'Check-ins require an approved sheet');

      const goalIds = new Set(data.achievements.map(item => item.goalId));
      if (goalIds.size !== data.achievements.length || goalIds.size !== sheet.goals.length ||
          sheet.goals.some(goal => !goalIds.has(goal.id))) {
        throw new HttpError(400, 'Include one achievement for every goal on this sheet');
      }

      const window = await tx.checkInWindow.findUnique({
        where: { cycle_quarter: { cycle: sheet.cycle, quarter: data.quarter } },
      });
      const now = new Date();
      if (window && now < window.opensAt) throw new HttpError(409, 'This check-in window has not opened yet');

      const key = { sheetId_quarter: { sheetId, quarter: data.quarter } };
      const previous = await tx.checkIn.findUnique({ where: key });
      if (previous?.reviewedAt) throw new HttpError(409, 'This check-in has already been reviewed');
      const submittedAt = previous?.submittedAt ?? now;
      const isLate = previous?.submittedAt ? previous.isLate : !!window && submittedAt > window.closesAt;
      const checkIn = await tx.checkIn.upsert({
        where: key,
        create: { sheetId, quarter: data.quarter, isSubmitted: true, submittedAt, isLate },
        update: { isSubmitted: true, submittedAt, isLate },
      });
      for (const { goalId, status, actual } of data.achievements) {
        await tx.achievement.upsert({
          where: { checkInId_goalId: { checkInId: checkIn.id, goalId } },
          update: { actual: actual ?? null, status },
          create: { checkInId: checkIn.id, goalId, actual, status },
        });
      }
      await auditService.logEvent('CHECK_IN', employeeId, sheetId, { quarter: data.quarter, isLate }, tx);
      return tx.checkIn.findUniqueOrThrow({
        where: { id: checkIn.id },
        include: { achievements: { where: { goal: { sheetId } } } },
      });
    });
  },

  async managerReview(checkInId: string, managerId: string, data: CheckInReviewDto) {
    return prisma.$transaction(async tx => {
      const found = await tx.checkIn.findUnique({ where: { id: checkInId }, select: { sheetId: true } });
      if (!found) throw new HttpError(404, 'Check-in not found');
      await lockGoalSheet(tx, found.sheetId);
      const checkIn = await tx.checkIn.findUnique({
        where: { id: checkInId },
        include: {
          sheet: { include: { employee: { select: { managerId: true } } } },
          achievements: { where: { goal: { sheetId: found.sheetId } } },
        },
      });
      if (!checkIn) throw new HttpError(404, 'Check-in not found');
      if (checkIn.sheet.employee.managerId !== managerId) throw new HttpError(403, 'You are not this employee’s manager');
      if (!checkIn.isSubmitted || checkIn.sheet.status !== GoalSheetStatus.APPROVED) {
        throw new HttpError(409, 'Only submitted check-ins on approved sheets can be reviewed');
      }

      const overrides = data.overrides ?? [];
      const allowed = new Set(checkIn.achievements.map(item => item.goalId));
      if (new Set(overrides.map(item => item.goalId)).size !== overrides.length ||
          overrides.some(item => !allowed.has(item.goalId))) {
        throw new HttpError(400, 'Overrides must refer to unique goals in this check-in');
      }
      for (const override of overrides) {
        await tx.achievement.update({
          where: { checkInId_goalId: { checkInId, goalId: override.goalId } },
          data: {
            overrideScore: override.overrideScore,
            overrideJustification: override.overrideScore === null ? null : override.overrideJustification,
          },
        });
      }
      await auditService.logEvent('CHECK_IN_REVIEW', managerId, checkIn.sheetId, {
        quarter: checkIn.quarter,
        overrides: overrides.map(item => ({
          goalId: item.goalId, score: item.overrideScore, justification: item.overrideJustification ?? null,
        })),
      }, tx);
      return tx.checkIn.update({
        where: { id: checkInId },
        data: { managerComment: data.managerComment, reviewedAt: new Date() },
        include: { achievements: { where: { goal: { sheetId: checkIn.sheetId } } } },
      });
    });
  },

  async getCalculatedScores(checkInId: string, user: UserContext) {
    const checkIn = await prisma.checkIn.findUnique({
      where: { id: checkInId },
      include: {
        achievements: { include: { goal: true } },
        sheet: { include: { employee: { select: { managerId: true } } } },
      },
    });
    if (!checkIn) throw new HttpError(404, 'Check-in not found');
    if (user.role !== 'ADMIN' && checkIn.sheet.employeeId !== user.userId &&
        (user.role !== 'MANAGER' || checkIn.sheet.employee.managerId !== user.userId)) {
      throw new HttpError(404, 'Check-in not found');
    }
    const scores = checkIn.achievements.filter(achievement => achievement.goal.sheetId === checkIn.sheetId).map(achievement => {
      const calculatedScore = calculateScore(achievement.goal, { ...achievement, overrideScore: null });
      return {
        goalId: achievement.goalId,
        calculatedScore,
        finalScore: achievement.overrideScore ?? calculatedScore,
        weightage: achievement.goal.weightage,
      };
    });
    const weightedTotal = scores.reduce((sum, score) => sum + (score.finalScore ?? 0) * score.weightage / 100, 0);
    return { scores, weightedTotal };
  },
};
