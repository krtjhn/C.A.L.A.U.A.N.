import { useState } from 'react';
import { CollectionHistory } from '../../components/CollectionHistory';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Pagination } from '../../components/Pagination';
import { DAYS, WEEK_ORDER } from '../../constants';
import { useApp } from '../../context/AppContext';
import {
  findBarangayName,
  fmtDateKey,
  fmtTime,
  getEffectiveScheduleOnDate,
  isCollectedToday,
  todayKey,
} from '../../utils/format';
import { ScheduleTable } from './ScheduleTable';

const PAGE_SIZE = 9;

export function AdminSchedules() {
  const {
    schedules,
    collected,
    scheduleOverrides,
    collectionLogs,
    saveScheduleOverride,
    deleteScheduleOverride,
  } = useApp();

  const [section, setSection] = useState('weekly');
  const [query, setQuery] = useState('');
  const [dayFilter, setDayFilter] = useState('all');
  const [todayFilter, setTodayFilter] = useState('all');
  const [pageNum, setPageNum] = useState(1);

  // Override form state
  const [ovrBrgy, setOvrBrgy] = useState(schedules[0]?.id || 'balayhangin');
  const [ovrDate, setOvrDate] = useState(todayKey());
  const [ovrType, setOvrType] = useState('skip');
  const [ovrTime, setOvrTime] = useState('08:00');
  const [ovrReason, setOvrReason] = useState('');
  const [ovrError, setOvrError] = useState('');
  const [savingOvr, setSavingOvr] = useState(false);

  const now = new Date();
  const cleanQuery = query.trim().toLowerCase();

  const filtered = schedules.filter((b) => {
    if (cleanQuery && !b.name.toLowerCase().includes(cleanQuery)) return false;
    if (dayFilter !== 'all' && !b.days.includes(Number(dayFilter))) return false;
    if (todayFilter !== 'all') {
      const eff = getEffectiveScheduleOnDate(b, now, scheduleOverrides);
      const done = isCollectedToday(collected, b.id);
      if (todayFilter === 'collected' && (!eff.scheduled || !done)) return false;
      if (todayFilter === 'pending' && (!eff.scheduled || done)) return false;
      if (todayFilter === 'nopickup' && eff.scheduled) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const pagedSchedules = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const sortedOverrides = scheduleOverrides
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    setOvrError('');
    setSavingOvr(true);
    try {
      const res = await saveScheduleOverride({
        brgy: ovrBrgy,
        date: ovrDate,
        type: ovrType,
        time: ovrTime,
        reason: ovrReason,
      });
      if (!res.ok) {
        setOvrError(res.error);
        return;
      }
      setOvrReason('');
    } finally {
      setSavingOvr(false);
    }
  };

  return (
    <>
      <div className="web-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Schedule sections">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'weekly'}
            className={section === 'weekly' ? 'on' : ''}
            onClick={() => setSection('weekly')}
          >
            Weekly Schedules ({schedules.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'overrides'}
            className={section === 'overrides' ? 'on' : ''}
            onClick={() => setSection('overrides')}
          >
            Holiday / Reschedule ({scheduleOverrides.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'history'}
            className={section === 'history' ? 'on' : ''}
            onClick={() => setSection('history')}
          >
            Collection History (14d)
          </button>
        </div>
      </div>

      {section === 'weekly' ? (
        <div className="panel">
          <div className="ph">
            <h2>All {schedules.length} barangays</h2>
            <span className="muted small">
              Showing {filtered.length} of {schedules.length}
            </span>
          </div>

          <div className="web-toolbar">
            <div className="toolbar-controls">
              <input
                className="input"
                placeholder="Search barangay..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPageNum(1);
                }}
              />
              <select
                className="input"
                value={dayFilter}
                onChange={(e) => {
                  setDayFilter(e.target.value);
                  setPageNum(1);
                }}
              >
                <option value="all">All days</option>
                {WEEK_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {DAYS[d]}
                  </option>
                ))}
              </select>
              <select
                className="input"
                value={todayFilter}
                onChange={(e) => {
                  setTodayFilter(e.target.value);
                  setPageNum(1);
                }}
              >
                <option value="all">All today statuses</option>
                <option value="collected">Collected</option>
                <option value="pending">Pending</option>
                <option value="nopickup">No pickup / Holiday</option>
              </select>
            </div>
          </div>

          <ScheduleTable withToday items={pagedSchedules} />
          <Pagination
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            currentPage={safePage}
            onPageChange={setPageNum}
          />
        </div>
      ) : null}

      {section === 'overrides' ? (
        <div className="grid2">
          <div className="panel">
            <div className="ph">
              <h2>Active Holiday Skips &amp; Reschedules</h2>
            </div>
            {sortedOverrides.length > 0 ? (
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Barangay</th>
                      <th>Type</th>
                      <th>Reason</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedOverrides.map((o) => (
                      <tr key={o.id}>
                        <td style={{ whiteSpace: 'nowrap' }}>{fmtDateKey(o.date)}</td>
                        <td className="n">{findBarangayName(schedules, o.brgy)}</td>
                        <td>
                          {o.type === 'skip' ? (
                            <span className="chip gray">Skip pickup</span>
                          ) : (
                            <span className="chip warn">
                              Special ({fmtTime(o.time)})
                            </span>
                          )}
                        </td>
                        <td className="muted small">{o.reason}</td>
                        <td style={{ textAlign: 'right' }}>
                          <ConfirmButton
                            label="Remove"
                            onConfirm={() => deleteScheduleOverride(o.id)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">No one-day holiday skips or reschedules set.</div>
            )}
          </div>

          <div className="panel">
            <div className="ph">
              <h2>Add one-day override</h2>
            </div>
            <p className="muted small" style={{ marginBottom: 12 }}>
              Temporarily skip a holiday/typhoon day or add a special pickup date without changing the weekly schedule.
            </p>
            <form onSubmit={handleOverrideSubmit}>
              <label className="f" style={{ marginTop: 0 }}>
                Barangay
                <select
                  className="input"
                  value={ovrBrgy}
                  onChange={(e) => setOvrBrgy(e.target.value)}
                >
                  {schedules.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="f">
                Date
                <input
                  className="input"
                  type="date"
                  required
                  value={ovrDate}
                  onChange={(e) => setOvrDate(e.target.value)}
                />
              </label>
              <label className="f">
                Override type
                <select
                  className="input"
                  value={ovrType}
                  onChange={(e) => setOvrType(e.target.value)}
                >
                  <option value="skip">Holiday / Typhoon skip (No pickup)</option>
                  <option value="reschedule">Special pickup / Reschedule</option>
                </select>
              </label>
              {ovrType === 'reschedule' ? (
                <label className="f">
                  Special pickup time
                  <input
                    className="input"
                    type="time"
                    required
                    value={ovrTime}
                    onChange={(e) => setOvrTime(e.target.value)}
                  />
                </label>
              ) : null}
              <label className="f">
                Reason
                <input
                  className="input"
                  required
                  maxLength={100}
                  placeholder="e.g. National Holiday, Road Clearing, Typhoon"
                  value={ovrReason}
                  onChange={(e) => {
                    setOvrError('');
                    setOvrReason(e.target.value);
                  }}
                />
              </label>
              {ovrError ? (
                <div className="err" role="alert">
                  {ovrError}
                </div>
              ) : null}
              <div style={{ textAlign: 'right', marginTop: 14 }}>
                <button className="btn sm" disabled={savingOvr}>
                  {savingOvr ? 'Saving...' : 'Save override'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {section === 'history' ? (
        <CollectionHistory
          schedules={schedules}
          scheduleOverrides={scheduleOverrides}
          collectionLogs={collectionLogs}
          allowExport
        />
      ) : null}
    </>
  );
}
