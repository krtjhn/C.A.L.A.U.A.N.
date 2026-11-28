import { useState } from 'react';
import { useApp } from '../../context/AppContext';

export function CollectorActions({ report }) {
  const { updateReportStatus } = useApp();
  const [busyStatus, setBusyStatus] = useState(null);

  const handleStatusChange = async (nextStatus) => {
    setBusyStatus(nextStatus);
    try {
      await updateReportStatus(report.id, nextStatus);
    } finally {
      setBusyStatus(null);
    }
  };

  if (report.status === 'Fixed') {
    return (
      <div className="bar-actions">
        <button
          type="button"
          className="btn ghost sm"
          disabled={Boolean(busyStatus)}
          onClick={() => handleStatusChange('Being checked')}
        >
          {busyStatus === 'Being checked' ? 'Updating...' : 'Undo fixed'}
        </button>
      </div>
    );
  }

  return (
    <div className="bar-actions">
      {report.status === 'Sent' ? (
        <button
          type="button"
          className="btn ghost sm"
          disabled={Boolean(busyStatus)}
          onClick={() => handleStatusChange('Being checked')}
        >
          {busyStatus === 'Being checked' ? 'Updating...' : 'Start checking'}
        </button>
      ) : null}
      <button
        type="button"
        className="btn sm"
        disabled={Boolean(busyStatus)}
        onClick={() => handleStatusChange('Fixed')}
      >
        {busyStatus === 'Fixed' ? 'Saving...' : 'Mark fixed'}
      </button>
    </div>
  );
}
