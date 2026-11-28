import { useState } from 'react';
import { CollectionHistory } from '../../components/CollectionHistory';
import { ScheduleDirectory } from '../../components/ScheduleDirectory';
import { useApp } from '../../context/AppContext';

export function ResidentSchedule() {
  const { user, schedules, scheduleOverrides, collectionLogs } = useApp();
  const [view, setView] = useState('directory');

  return (
    <>
      <div className="web-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Schedule views">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'directory'}
            className={view === 'directory' ? 'on' : ''}
            onClick={() => setView('directory')}
          >
            All Barangay Schedules
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'history'}
            className={view === 'history' ? 'on' : ''}
            onClick={() => setView('history')}
          >
            Pickup History (14 days)
          </button>
        </div>
      </div>

      {view === 'directory' ? (
        <ScheduleDirectory
          schedules={schedules}
          scheduleOverrides={scheduleOverrides}
          highlightIds={[user.brgy]}
          highlightLabel="Your barangay"
        />
      ) : (
        <CollectionHistory
          schedules={schedules}
          scheduleOverrides={scheduleOverrides}
          collectionLogs={collectionLogs}
          defaultBrgyFilter={user.brgy}
        />
      )}
    </>
  );
}
