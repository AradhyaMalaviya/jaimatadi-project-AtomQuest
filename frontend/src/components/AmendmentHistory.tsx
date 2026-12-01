import { useState } from 'react';
import type { GoalSheetRevision } from '../types';
import { api } from '../services/api';

export default function AmendmentHistory({ sheetId }: { sheetId: string }) {
  const [history, setHistory] = useState<GoalSheetRevision[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    try {
      setBusy(true);
      setError('');
      setHistory(await api.getRevisions(sheetId));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to load amendment history.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <details onToggle={event => {
      if (event.target === event.currentTarget && event.currentTarget.open && !busy) void load();
    }}>
      <summary>Amendment history</summary>
      {busy && <p role="status">Loading amendment history…</p>}
      {error && <p role="alert">{error}</p>}
      {history?.length === 0 && <p>This sheet has no archived baselines.</p>}
      {history?.map(({ id, archivedAt, reason, snapshot }) => (
        <details key={id}>
          <summary>{new Date(archivedAt).toLocaleString()} · {reason}</summary>
          <p>Approved {snapshot.approvedAt ? new Date(snapshot.approvedAt).toLocaleString() : 'date unavailable'}</p>
          <ul>
            {snapshot.goals.map(goal => (
              <li key={goal.id}>
                {goal.title} · Target {goal.target} · Weight {goal.weightage}%
                {snapshot.checkIns?.some(checkIn => !!checkIn.achievements[goal.id]) && (
                  <ul>{snapshot.checkIns.map(checkIn => {
                    const achievement = checkIn.achievements[goal.id];
                    if (!achievement) return null;
                    return <li key={checkIn.quarter}>{checkIn.quarter} · Actual {achievement.actual || '—'} · Score {achievement.archivedScore ?? '—'}{achievement.archivedScore != null ? '%' : ''}{achievement.overrideJustification ? ' · ' + achievement.overrideJustification : ''}</li>;
                  })}</ul>
                )}
              </li>
            ))}
          </ul>
          {snapshot.checkIns?.filter(checkIn => checkIn.managerComment).map(checkIn => (
            <p key={checkIn.quarter}>{checkIn.quarter} manager comment · {checkIn.managerComment}</p>
          ))}
        </details>
      ))}
    </details>
  );
}
