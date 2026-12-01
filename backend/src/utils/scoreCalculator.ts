import { Goal, Achievement } from '@prisma/client';

export const calculateScore = (goal: Partial<Goal>, achievement: Partial<Achievement> | undefined): number | null => {
  if (achievement?.overrideScore != null) {
    return achievement.overrideScore;
  }

  const target = goal.target;
  const actual = achievement?.actual;
  if (actual == null || !String(actual).trim()) return null;

  if (goal.uom === 'ZERO') {
    const number = Number(actual);
    return Number.isFinite(number) ? (number === 0 ? 100 : 0) : null;
  }

  if (goal.uom === 'TIMELINE') {
    const targetDate = new Date(target as string);
    const actualDate = new Date(actual as string);
    if (isNaN(targetDate.getTime()) || isNaN(actualDate.getTime())) return null;
    return actualDate <= targetDate ? 100 : 0;
  }

  // NUMERIC or PERCENTAGE
  const numTarget = Number(target);
  const numActual = Number(actual);

  if (!Number.isFinite(numTarget) || !Number.isFinite(numActual)) return null;

  let score: number;

  if (goal.baseline !== undefined && goal.baseline !== null) {
    const numBaseline = Number(goal.baseline);
    if (isNaN(numBaseline) || numTarget === numBaseline) return null;

    if (goal.isLowerBetter) {
      score = ((numBaseline - numActual) / (numBaseline - numTarget)) * 100;
    } else {
      score = ((numActual - numBaseline) / (numTarget - numBaseline)) * 100;
    }
  } else {
    if (numTarget === 0) return null;
    if (goal.isLowerBetter) {
      score = numActual === 0 ? 200 : (numTarget / numActual) * 100;
    } else {
      score = (numActual / numTarget) * 100;
    }
  }

  return Math.min(Math.max(score, 0), 200); // cap at 200%
};
