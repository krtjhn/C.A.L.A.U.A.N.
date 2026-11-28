import { useState } from 'react';
import { CollectionHistory } from '../../components/CollectionHistory';
import { ScheduleDirectory } from '../../components/ScheduleDirectory';
import { useApp } from '../../context/AppContext';

export function CollectorSchedule() {
  const { user, schedules, scheduleOverrides, collectionLogs } = useApp();
  const [view, setView] = useState('directory');
  const assigned = user.assignedBrgys || [];

  return (
    <>
      <div className="web-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Collector schedule views">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'directory'}
            className={view === 'directory' ? 'on' : ''}
            onClick={() => setView('directory')}
          >
            Weekly Directory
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
          highlightIds={assigned}
          highlightLabel="Your route"
        />
      ) : (
        <CollectionHistory
          schedules={schedules}
          scheduleOverrides={scheduleOverrides}
          collectionLogs={collectionLogs}
          defaultBrgyFilter={assigned.length > 0 ? 'route' : 'all'}
          routeBrgyIds={assigned}
          allowExport
        />
      )}
    </>
  );
}
