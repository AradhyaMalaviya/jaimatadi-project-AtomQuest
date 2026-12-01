import type {
  AuditEvent,
  CheckIn,
  Goal,
  GoalAchievement,
  GoalSheet,
  GoalSheetStatus,
  ProgressStatus,
  Quarter,
  Role,
  UoM,
  User,
  GoalTemplate,
  PerformanceCycle,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api').replace(/\/$/, '');
let accessToken: string | null = null;
let refreshInProgress: Promise<LoginResponse | null> | null = null;
export const SESSION_EXPIRED_EVENT = 'atomquest-session-expired';

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    message?: string;
  };
}

interface BackendUser {
  id: string;
  name: string;
  email?: string;
  role: Role;
  managerId?: string | null;
  department?: string | null;
}

interface BackendGoal {
  id: string;
  title: string;
  description?: string | null;
  thrustArea: string;
  uom: UoM;
  baseline?: number | null;
  target: string;
  weightage: number;
  isShared?: boolean;
  isLowerBetter?: boolean;
}

interface BackendAchievement {
  goalId: string;
  actual?: string | null;
  status: ProgressStatus;
  overrideScore?: number | null;
  overrideJustification?: string | null;
  score?: number | null;
}

interface BackendCheckIn {
  id: string;
  quarter: Quarter;
  achievements: BackendAchievement[];
  managerComment?: string | null;
  isSubmitted?: boolean;
  submittedAt?: string | null;
  isLate?: boolean;
  reviewedAt?: string | null;
}

interface BackendGoalSheet {
  id: string;
  employeeId: string;
  cycle: string;
  status: GoalSheetStatus;
  goals: BackendGoal[];
  submittedAt?: string | null;
  approvedAt?: string | null;
  managerFeedback?: string | null;
  checkIns?: BackendCheckIn[];
}

interface BackendAuditEvent {
  id: string;
  timestamp: string;
  action: AuditEvent['action'];
  actorId: string;
  targetId?: string | null;
  details?: unknown;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
}

export const clearLegacySession = () => {
  localStorage.removeItem('auth_access_token');
  localStorage.removeItem('auth_current_user');
};

const toFrontendUser = (user: BackendUser): User => ({
  id: user.id,
  name: user.name,
  role: user.role,
  managerId: user.managerId || undefined,
  department: user.department || undefined,
});

const send = async (path: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });
};

const restoreSession = (): Promise<LoginResponse | null> => {
  if (!refreshInProgress) {
    refreshInProgress = send('/auth/refresh', { method: 'POST' }).then(async response => {
      if (response.status === 401) {
        const hadSession = accessToken !== null;
        accessToken = null;
        if (hadSession) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        return null;
      }
      const payload = await response.json() as ApiEnvelope<{ user: BackendUser; accessToken: string }>;
      if (!response.ok || !payload.data) throw new Error(payload.message || 'Unable to restore session');
      accessToken = payload.data.accessToken;
      return { user: toFrontendUser(payload.data.user), accessToken };
    }).finally(() => { refreshInProgress = null; });
  }
  return refreshInProgress;
};

const authenticatedFetch = async (path: string, init: RequestInit = {}) => {
  const originalToken = accessToken;
  const response = await send(path, init);
  if (response.status !== 401 || !originalToken || path.startsWith('/auth/')) return response;
  if (accessToken && accessToken !== originalToken) return send(path, init);
  return await restoreSession() ? send(path, init) : response;
};

const request = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
  const response = await authenticatedFetch(path, init);
  const payload = await response.json().catch(() => ({})) as ApiEnvelope<T>;

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || payload.error?.message || 'API request failed');
  }

  return payload.data as T;
};

const goalBaselineToBackend = (baseline: Goal['baseline']) => {
  if (baseline === undefined || baseline === null || baseline === '') return undefined;
  const parsed = Number(baseline);
  return Number.isNaN(parsed) ? undefined : parsed;
};

export const goalsToBackend = (goals: Goal[]) => goals.map((goal) => ({
  title: goal.title,
  description: goal.description || undefined,
  thrustArea: goal.thrustArea,
  uom: goal.uom,
  baseline: goalBaselineToBackend(goal.baseline),
  target: String(goal.target),
  weightage: goal.weightage,
  isShared: Boolean(goal.isShared),
  isLowerBetter: Boolean(goal.isLowerBetter),
}));

export const toFrontendGoalSheet = (sheet: BackendGoalSheet): GoalSheet => ({
  id: sheet.id,
  employeeId: sheet.employeeId,
  cycle: sheet.cycle,
  status: sheet.status,
  submittedAt: sheet.submittedAt || undefined,
  approvedAt: sheet.approvedAt || undefined,
  managerFeedback: sheet.managerFeedback || undefined,
  goals: sheet.goals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    description: goal.description || '',
    thrustArea: goal.thrustArea,
    uom: goal.uom,
    baseline: goal.baseline ?? undefined,
    target: goal.target,
    weightage: goal.weightage,
    isShared: goal.isShared,
    isLowerBetter: goal.isLowerBetter,
  })),
  checkIns: sheet.checkIns?.map((checkIn) => ({
    id: checkIn.id,
    quarter: checkIn.quarter,
    managerComment: checkIn.managerComment || undefined,
    isSubmitted: checkIn.isSubmitted,
    submittedAt: checkIn.submittedAt || undefined,
    isLate: checkIn.isLate,
    reviewedAt: checkIn.reviewedAt || undefined,
    achievements: checkIn.achievements.reduce<Record<string, GoalAchievement>>((acc, achievement) => {
      acc[achievement.goalId] = {
        actual: achievement.actual || '',
        status: achievement.status,
        overrideScore: achievement.overrideScore ?? undefined,
        overrideJustification: achievement.overrideJustification || undefined,
        archivedScore: achievement.score,
      };
      return acc;
    }, {}),
  })),
});

export const toFrontendAuditEvent = (event: BackendAuditEvent): AuditEvent => ({
  id: event.id,
  timestamp: event.timestamp,
  action: event.action,
  actorId: event.actorId,
  targetId: event.targetId || 'SYSTEM',
  details: typeof event.details === 'string' ? event.details : JSON.stringify(event.details || {}),
});

const checkInToBackend = (checkIn: CheckIn) => ({
  quarter: checkIn.quarter,
  achievements: Object.entries(checkIn.achievements).map(([goalId, achievement]) => ({
    goalId,
    actual: String(achievement.actual ?? ''),
    status: achievement.status,
  })),
});

const checkInReviewToBackend = (checkIn: CheckIn) => ({
  managerComment: checkIn.managerComment,
  overrides: Object.entries(checkIn.achievements)
    .map(([goalId, achievement]) => ({
      goalId,
      overrideScore: achievement.overrideScore ?? null,
      overrideJustification: achievement.overrideJustification || '',
    })),
});

export type ReportFilters = Partial<Record<'employeeId' | 'managerId' | 'department' | 'cycle' | 'status' | 'quarter' | 'thrustArea' | 'auditAction', string>>;

const filterQuery = (filters: ReportFilters) => new URLSearchParams(
  Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1]) && entry[1] !== 'ALL'),
).toString();

const saveDownload = async (response: Response, filename: string) => {
  if (!response.ok) throw new Error('Export failed');
  const url = window.URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const api = {
  restoreSession,
  ssoUrl: API_BASE_URL + '/auth/login/sso',

  async getAuthOptions() {
    const options = await request<{ mockUsers: BackendUser[]; ssoEnabled: boolean }>('/auth/options');
    return { ...options, mockUsers: options.mockUsers.map(toFrontendUser) };
  },

  async getDirectory(user: User) {
    if (user.role === 'EMPLOYEE') return [user];
    const path = user.role === 'ADMIN' ? '/users/hierarchy' : '/users/my-reports';
    const users = await request<BackendUser[]>(path);
    return users.map(toFrontendUser);
  },

  async login(userId: string) {
    const response = await request<{ user: BackendUser; accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });

    accessToken = response.accessToken;
    return {
      user: toFrontendUser(response.user),
      accessToken: response.accessToken,
    };
  },

  async logout() {
    if (refreshInProgress) await refreshInProgress.catch(() => null);
    await request('/auth/logout', { method: 'POST' });
    accessToken = null;
  },

  async getGoalSheets(cycle?: string) {
    const query = cycle ? `?cycle=${encodeURIComponent(cycle)}` : '';
    const sheets = await request<BackendGoalSheet[]>(`/goal-sheets${query}`);
    return sheets.map(toFrontendGoalSheet);
  },

  getCycles: () => request<PerformanceCycle[]>('/cycles'),

  saveCycle: (cycle: PerformanceCycle) => request<PerformanceCycle>('/cycles', {
    method: 'PUT', body: JSON.stringify(cycle),
  }),

  async getTemplates(): Promise<GoalTemplate[]> {
    const templates = await request<(BackendGoal & { department?: string | null })[]>('/cycles/templates');
    return templates.map(template => ({ ...template, description: template.description || '', baseline: template.baseline ?? undefined }));
  },

  saveTemplate: (template: GoalTemplate) => request<GoalTemplate>('/cycles/templates', {
    method: 'POST',
    body: JSON.stringify({ ...goalsToBackend([template])[0], department: template.department || null }),
  }),

  deleteTemplate: (id: string) => request<void>('/cycles/templates/' + encodeURIComponent(id), { method: 'DELETE' }),

  async amendSheet(id: string, reason: string) {
    const sheet = await request<BackendGoalSheet>('/goal-sheets/unlock/' + encodeURIComponent(id), {
      method: 'POST', body: JSON.stringify({ reason }),
    });
    return toFrontendGoalSheet(sheet);
  },

  async getRevisions(id: string) {
    const revisions = await request<{ id: string; archivedAt: string; reason: string; snapshot: BackendGoalSheet }[]>(
      '/goal-sheets/revisions/' + encodeURIComponent(id) + '/history',
    );
    return revisions.map(revision => ({ ...revision, snapshot: toFrontendGoalSheet(revision.snapshot) }));
  },

  async saveDraft(cycle: string, goals: Goal[]) {
    const sheet = await request<BackendGoalSheet>(`/goal-sheets/draft/${encodeURIComponent(cycle)}`, {
      method: 'POST',
      body: JSON.stringify({ goals: goalsToBackend(goals) }),
    });
    return toFrontendGoalSheet(sheet);
  },

  async submitGoalSheet(cycle: string) {
    const sheet = await request<BackendGoalSheet>(`/goal-sheets/submit/${encodeURIComponent(cycle)}`, {
      method: 'POST',
    });
    return toFrontendGoalSheet(sheet);
  },

  async reviewGoalSheet(sheetId: string, action: 'APPROVE' | 'RETURN', managerFeedback?: string, goals?: Goal[]) {
    const sheet = await request<BackendGoalSheet>(`/goal-sheets/review/${sheetId}`, {
      method: 'POST',
      body: JSON.stringify({
        action,
        managerFeedback,
        goals: goals?.map((goal) => ({
          id: goal.id,
          target: String(goal.target),
          weightage: goal.weightage,
        })),
      }),
    });
    return toFrontendGoalSheet(sheet);
  },

  async submitCheckIn(sheetId: string, checkIn: CheckIn) {
    await request<BackendCheckIn>(`/check-ins/${sheetId}/submit`, {
      method: 'POST',
      body: JSON.stringify(checkInToBackend(checkIn)),
    });
  },

  async reviewCheckIn(checkInId: string, checkIn: CheckIn) {
    await request<BackendCheckIn>(`/check-ins/review/${checkInId}`, {
      method: 'POST',
      body: JSON.stringify(checkInReviewToBackend(checkIn)),
    });
  },

  async getReportData(filters: ReportFilters) {
    const report = await request<{ sheets: BackendGoalSheet[]; audit: BackendAuditEvent[] }>(
      '/reports/data?' + filterQuery(filters),
    );
    return { sheets: report.sheets.map(toFrontendGoalSheet), audit: report.audit.map(toFrontendAuditEvent) };
  },

  recordExport: (format: 'xls' | 'pdf', filters: ReportFilters) => request<void>('/reports/export/record', {
    method: 'POST', body: JSON.stringify({ format, filters: Object.fromEntries(new URLSearchParams(filterQuery(filters))) }),
  }),

  listScheduledReports: () => request<{ period: string; filename: string }[]>('/reports/scheduled'),

  async downloadScheduledReport(period: string, filename: string) {
    await saveDownload(await authenticatedFetch('/reports/scheduled/' + encodeURIComponent(period)), filename);
  },

  async downloadExport(type: 'goals' | 'audit' | 'check-ins', filename: string, filters: ReportFilters) {
    await saveDownload(await authenticatedFetch('/reports/export/' + type + '?' + filterQuery(filters)), filename);
  },
};
