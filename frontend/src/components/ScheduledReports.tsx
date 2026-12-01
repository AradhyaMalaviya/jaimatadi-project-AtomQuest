import { useState } from 'react';
import { api } from '../services/api';

export default function ScheduledReports() {
  const [reports, setReports] = useState<{ period: string; filename: string }[]>();
  const [error, setError] = useState('');
  return (
    <details onToggle={event => {
      if (!event.currentTarget.open) return;
      setError('');
      void api.listScheduledReports().then(setReports).catch(() => setError('Unable to load scheduled reports.'));
    }}>
      <summary>Scheduled reports</summary>
      {error && <p role="alert">{error}</p>}
      {reports?.length === 0 && <p>No scheduled reports are available.</p>}
      {reports && reports.length > 0 && (
        <ul>
          {reports.map(report => (
            <li key={report.period}>
              <button onClick={() => {
                setError('');
                void api.downloadScheduledReport(report.period, report.filename).catch(() => setError('Unable to download the report.'));
              }}>Download goals CSV from {new Date(report.period).toLocaleString()}</button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
