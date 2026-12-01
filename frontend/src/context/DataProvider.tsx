import React, { useCallback, useEffect, useState } from 'react';
import type { CheckIn, Goal, GoalSheet, GoalTemplate, PerformanceCycle, User } from '../types';
import { DataContext } from './DataContext';
import type { AuditMeta } from './DataContext';
import { api } from '../services/api';
import { useAuth } from '../hooks/useAuth';

const loadPerformanceData = () => Promise.all([api.getGoalSheets(), api.getCycles(), api.getTemplates()]);

const mergeSheet = (sheets: GoalSheet[], updatedSheet: GoalSheet) => {
  return [
    updatedSheet,
    ...sheets.filter((sheet) => {
      const sameId = sheet.id === updatedSheet.id;
      const sameEmployeeCycle = sheet.employeeId === updatedSheet.employeeId && sheet.cycle === updatedSheet.cycle;
      return !sameId && !sameEmployeeCycle;
    }),
  ];
};

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  return <UserDataProvider key={currentUser?.id} currentUser={currentUser}>{children}</UserDataProvider>;
};

const UserDataProvider: React.FC<{ children: React.ReactNode; currentUser: User | null }> = ({ children, currentUser }) => {
  const [goalSheets, setGoalSheets] = useState<GoalSheet[]>([]);
  const [cycles, setCycles] = useState<PerformanceCycle[]>([]);
  const [templates, setTemplates] = useState<GoalTemplate[]>([]);
  const [loadError, setLoadError] = useState('');

  const applyData = useCallback(([sheets, cycleList, templateList]: Awaited<ReturnType<typeof loadPerformanceData>>) => {
    setGoalSheets(sheets);
    setCycles(cycleList);
    setTemplates(templateList);
    setLoadError('');
  }, []);

  const refreshGoalSheets = useCallback(async () => {
    if (currentUser) applyData(await loadPerformanceData());
  }, [currentUser, applyData]);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    void loadPerformanceData().then(data => {
      if (active) applyData(data);
    }).catch(() => {
      if (active) setLoadError('Unable to load performance data. Reload to try again.');
    });
    return () => { active = false; };
  }, [currentUser, applyData]);

  const saveGoalSheet = async (sheet: GoalSheet) => {
    const cycle = sheet.cycle;
    if (!cycle) throw new Error('Select a performance cycle');
    const draft = await api.saveDraft(cycle, sheet.goals);
    setGoalSheets(previous => mergeSheet(previous, draft));

    if (sheet.status === 'SUBMITTED') {
      const submitted = await api.submitGoalSheet(cycle);
      setGoalSheets(previous => mergeSheet(previous, submitted));
    }
  };

  const getGoalSheetByEmployee = (employeeId: string, cycle?: string) => {
    return goalSheets.find((sheet) => sheet.employeeId === employeeId && (!cycle || sheet.cycle === cycle));
  };

  const getGoalSheetsForManager = (managerId: string) => {
    if (!managerId) return [];
    return goalSheets;
  };

  const updateGoalSheetStatus = async (
    sheetId: string,
    status: GoalSheet['status'],
    feedback?: string,
    _audit?: AuditMeta,
    goals?: Goal[]
  ) => {
    if (status !== 'APPROVED' && status !== 'RETURNED') {
      await refreshGoalSheets();
      return;
    }

    const updatedSheet = await api.reviewGoalSheet(sheetId, status === 'APPROVED' ? 'APPROVE' : 'RETURN', feedback, goals);
    setGoalSheets((previous) => mergeSheet(previous, updatedSheet));
  };

  const saveCheckIn = async (sheetId: string, checkIn: CheckIn, audit?: AuditMeta) => {
    if (audit?.action === 'CHECK_IN_REVIEW') {
      const existingCheckInId = checkIn.id || goalSheets
        .find((sheet) => sheet.id === sheetId)
        ?.checkIns?.find((candidate) => candidate.quarter === checkIn.quarter)
        ?.id;

      if (!existingCheckInId) {
        throw new Error('Cannot review a check-in before the employee submits it.');
      }

      await api.reviewCheckIn(existingCheckInId, checkIn);
    } else {
      await api.submitCheckIn(sheetId, checkIn);
    }

    await refreshGoalSheets();
  };

  return (
    <DataContext.Provider value={{
      goalSheets,
      templates,
      cycles,
      refresh: refreshGoalSheets,
      saveGoalSheet,
      getGoalSheetByEmployee,
      getGoalSheetsForManager,
      updateGoalSheetStatus,
      saveCheckIn,
    }}>
      {loadError && <p role="alert">{loadError}</p>}
      {children}
    </DataContext.Provider>
  );
};
