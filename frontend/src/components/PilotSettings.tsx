import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../services/api';
import { useData } from '../hooks/useData';
import type { GoalSheet, PerformanceCycle, Quarter, UoM, User } from '../types';
import { MOCK_THRUST_AREAS } from '../types';
import AmendmentHistory from './AmendmentHistory';

const quarters: Quarter[] = ['Q1', 'Q2', 'Q3', 'Q4'];
const toLocalInput = (iso?: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export default function PilotSettings({ sheets, users }: { sheets: GoalSheet[]; users: User[] }) {
  const { cycles, templates, refresh } = useData();
  const [cycleName, setCycleName] = useState('');
  const [sheetId, setSheetId] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const cycle = cycles.find(item => item.name === cycleName);
  const selectedSheet = sheets.find(sheet => sheet.id === sheetId);
  const canReopen = selectedSheet?.status === 'APPROVED' || (
    (selectedSheet?.status === 'DRAFT' || selectedSheet?.status === 'RETURNED') &&
    !!selectedSheet.approvedAt && !!selectedSheet.checkIns?.length
  );

  const run = async (operation: () => Promise<void>, confirmation: string) => {
    setBusy(true);
    setStatus('');
    setError('');
    try {
      await operation();
      await refresh();
      setStatus(confirmation);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The request could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCycle = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(async () => {
      const windows: PerformanceCycle['windows'] = [];
      for (const quarter of quarters) {
        const opens = String(data.get(quarter + '-opens') || '');
        const closes = String(data.get(quarter + '-closes') || '');
        if (!opens && !closes) continue;
        if (!opens || !closes) throw new Error('Set both dates for ' + quarter + '.');
        windows.push({ quarter, opensAt: new Date(opens).toISOString(), closesAt: new Date(closes).toISOString() });
      }
      const saved = await api.saveCycle({ name: String(data.get('name')), windows });
      setCycleName(saved.name);
    }, 'Performance cycle saved.');
  };

  const handleTemplate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void run(async () => {
      await api.saveTemplate({
        id: '', title: String(data.get('title')), description: String(data.get('description')),
        thrustArea: String(data.get('thrustArea')), department: String(data.get('department')) || null,
        uom: String(data.get('uom')) as UoM, target: String(data.get('target')),
        weightage: Number(data.get('weightage')), baseline: String(data.get('baseline')) || undefined,
        isShared: data.has('shared'), isLowerBetter: data.has('lower'),
      });
      form.reset();
    }, 'Goal template added.');
  };

  return (
    <details style={{ margin: '16px 0' }}>
      <summary>Performance cycles, templates, and amendments</summary>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
      <section>
        <h3>Performance cycles</h3>
        <label>Cycle to edit{' '}
          <select value={cycleName} onChange={event => setCycleName(event.target.value)}>
            <option value="">Create a cycle</option>
            {cycles.map(item => <option key={item.name}>{item.name}</option>)}
          </select>
        </label>
        <form key={cycleName || 'new'} onSubmit={handleCycle}>
          <p><label>Cycle name <input name="name" defaultValue={cycleName} readOnly={!!cycle} required maxLength={80} /></label></p>
          <p>Enter dates in your local time. Leave both dates blank to allow check-ins throughout the quarter.</p>
          {quarters.map(quarter => {
            const window = cycle?.windows.find(item => item.quarter === quarter);
            return (
              <fieldset key={quarter}>
                <legend>{quarter}</legend>
                <label>Opens <input type="datetime-local" name={quarter + '-opens'} defaultValue={toLocalInput(window?.opensAt)} /></label>{' '}
                <label>Due <input type="datetime-local" name={quarter + '-closes'} defaultValue={toLocalInput(window?.closesAt)} /></label>
              </fieldset>
            );
          })}
          <p><button disabled={busy}>Save performance cycle</button></p>
        </form>
      </section>
      <section>
        <h3>Goal templates</h3>
        <form onSubmit={handleTemplate}>
          <p><label>Title <input name="title" required /></label>{' '}
            <label>Department <input name="department" list="template-departments" placeholder="All departments" /></label>
            <datalist id="template-departments">{[...new Set(users.map(user => user.department).filter(Boolean))].map(dept => <option key={dept} value={dept} />)}</datalist>
          </p>
          <p><label>Description <input name="description" /></label></p>
          <p><label>Thrust area <select name="thrustArea">{MOCK_THRUST_AREAS.map(area => <option key={area}>{area}</option>)}</select></label>{' '}
            <label>Unit <select name="uom"><option>NUMERIC</option><option>PERCENTAGE</option><option>TIMELINE</option><option>ZERO</option></select></label>{' '}
            <label>Target <input name="target" required /></label>{' '}
            <label>Baseline <input type="number" step="any" name="baseline" /></label>{' '}
            <label>Weightage <input type="number" min="10" max="100" step="any" name="weightage" defaultValue="10" required /></label>
          </p>
          <p><label><input type="checkbox" name="shared" /> Shared KPI</label>{' '}
            <label><input type="checkbox" name="lower" /> Lower is better</label>
          </p>
          <button disabled={busy}>Add goal template</button>
        </form>
        <ul>
          {templates.map(template => (
            <li key={template.id}>{template.title} · {template.department || 'All departments'}{' '}
              <button disabled={busy} onClick={() => void run(() => api.deleteTemplate(template.id), 'Goal template removed.')}>Remove {template.title}</button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Amend a goal sheet</h3>
        <form onSubmit={event => {
          event.preventDefault();
          const reason = String(new FormData(event.currentTarget).get('reason'));
          void run(async () => { await api.amendSheet(sheetId, reason); }, 'Approved baseline archived. The employee can edit a new draft.');
        }}>
          <label>Goal sheet{' '}
            <select required value={sheetId} onChange={event => setSheetId(event.target.value)}>
              <option value="">Choose a sheet</option>
              {sheets.map(sheet => <option key={sheet.id} value={sheet.id}>{users.find(user => user.id === sheet.employeeId)?.name || sheet.employeeId} · {sheet.cycle} · {sheet.status}</option>)}
            </select>
          </label>{' '}
          <label>Reason for amendment <input name="reason" required maxLength={1000} /></label>{' '}
          <button disabled={busy || !canReopen}>Archive and reopen</button>
        </form>
        {sheetId && <AmendmentHistory key={sheetId} sheetId={sheetId} />}
      </section>
    </details>
  );
}
