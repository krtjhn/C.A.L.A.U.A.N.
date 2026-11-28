import { useState } from 'react';
import { ReportCard } from '../../components/ReportCard';
import { DAYS } from '../../constants';
import { useApp } from '../../context/AppContext';
import {
  fmtTime,
  getOverrideForDate,
  getScheduledToday,
  isCollectedToday,
  todayDow,
  todayKey,
} from '../../utils/format';
import { CollectorActions } from './CollectorActions';

export function CollectorHome() {
  const {
    user,
    schedules,
    collected,
    scheduleOverrides,
    reports,
    users,
    toggleCollected,
  } = useApp();
  const [busyBrgy, setBusyBrgy] = useState(null);

  const assignedSet = new Set(user.assignedBrgys || []);
  const myAssignedSchedules = schedules.filter((s) => assignedSet.has(s.id));

  const today = getScheduledToday(myAssignedSchedules, scheduleOverrides).sort((a, b) =>
    a.time < b.time ? -1 : 1
  );
  const todayStr = todayKey();
  const skippedToday = myAssignedSchedules
    .map((s) => ({
      name: s.name,
      override: getOverrideForDate(scheduleOverrides, s.id, todayStr),
    }))
    .filter((item) => item.override?.type === 'skip');

  const done = today.filter((b) => isCollectedToday(collected, b.id)).length;
  const pct = today.length ? Math.round((done / today.length) * 100) : 0;

  const openReports = reports
    .filter((r) => r.status !== 'Fixed' && assignedSet.has(r.brgy))
    .sort((a, b) => a.at - b.at);

  const handleToggle = async (brgyId) => {
    setBusyBrgy(brgyId);
    try {
      await toggleCollected(brgyId);
    } finally {
      setBusyBrgy(null);
    }
  };

  return (
    <div className="web-grid2">
      <div className="web-col">
        <div className="panel">
          <div className="muted small bold">Today&apos;s assigned route</div>
          <div className="row" style={{ marginTop: 6 }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>
              {done} of {today.length} barangays collected
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--v700)' }}>
              {pct}%
            </div>
          </div>
          <div className="progress">
            <i style={{ width: `${pct}%` }} />
          </div>
          {skippedToday.length > 0 ? (
            <div className="admin-note" style={{ marginTop: 12 }}>
              <b>Holiday / Skip today:</b>{' '}
              {skippedToday.map((s) => `${s.name} (${s.override.reason})`).join(', ')}
            </div>
          ) : null}
        </div>

        <div className="panel">
          <div className="ph">
            <h2>Barangays today</h2>
            <span className="chip">{assignedSet.size} assigned</span>
          </div>
          {assignedSet.size === 0 ? (
            <div className="empty">No barangays assigned to your route yet.</div>
          ) : today.length > 0 ? (
            today.map((b) => {
              const isDone = isCollectedToday(collected, b.id);
              const isBusy = busyBrgy === b.id;
              return (
                <div key={b.id} className="card">
                  <div className="row">
                    <div className="grow">
                      <div className="title">
                        {b.name}{' '}
                        {b.todayOverride?.type === 'reschedule' ? (
                          <span className="chip warn">Special</span>
                        ) : null}
                      </div>
                      <div className="muted small" style={{ marginTop: 3 }}>
                        {fmtTime(b.time)}
                        {b.todayOverride?.reason ? ` · ${b.todayOverride.reason}` : ''}
                      </div>
                    </div>
                    {isDone ? (
                      <>
                        <span className="chip ok">Collected</span>{' '}
                        <button
                          type="button"
                          className="btn link small"
                          disabled={isBusy}
                          onClick={() => handleToggle(b.id)}
                        >
                          {isBusy ? '...' : 'Undo'}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn sm"
                        disabled={isBusy}
                        onClick={() => handleToggle(b.id)}
                      >
                        {isBusy ? 'Saving...' : 'Mark collected'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty">
              No assigned pickups scheduled today ({DAYS[todayDow()]}).
            </div>
          )}
        </div>
      </div>

      <div className="web-col">
        <div className="panel">
          <div className="ph">
            <h2>Open reports on your route</h2>
          </div>
          {openReports.length > 0 ? (
            openReports.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                schedules={schedules}
                users={users}
                showAuthor
                actions={<CollectorActions report={r} />}
              />
            ))
          ) : (
            <div className="empty">No open reports on your route.</div>
          )}
        </div>
      </div>
    </div>
  );
}
