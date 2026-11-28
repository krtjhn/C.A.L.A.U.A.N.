import { useMemo, useState } from 'react';
import { downloadCsv } from '../utils/exportCsv';
import {
  dateFromKey,
  dateKeyDaysAgo,
  findBarangayName,
  fmtDateKey,
  fmtDateTime,
  fmtTime,
  getEffectiveScheduleOnDate,
} from '../utils/format';
import { Icon } from './Icon';
import { Pagination } from './Pagination';

const PAGE_SIZE = 8;

const STATUS_META = {
  collected: { label: 'Collected', chip: 'ok' },
  missed: { label: 'Missed', chip: 'danger' },
  skipped: { label: 'Holiday / Skip', chip: 'gray' },
  pending: { label: 'Pending', chip: 'warn' },
};

export function CollectionHistory({
  schedules,
  scheduleOverrides = [],
  collectionLogs = {},
  defaultBrgyFilter = 'all',
  routeBrgyIds = null,
  allowExport = false,
}) {
  const [selectedDay, setSelectedDay] = useState('all');
  const [brgyFilter, setBrgyFilter] = useState(defaultBrgyFilter);
  const [statusFilter, setStatusFilter] = useState('all');
  const [pageNum, setPageNum] = useState(1);

  const recentDays = useMemo(() => {
    const days = [];
    for (let d = 0; d < 14; d++) {
      const key = dateKeyDaysAgo(d);
      const dt = dateFromKey(key);
      let scheduledCount = 0;
      let collectedCount = 0;
      schedules.forEach((b) => {
        if (brgyFilter === 'route' && routeBrgyIds && !routeBrgyIds.includes(b.id)) return;
        if (brgyFilter !== 'all' && brgyFilter !== 'route' && b.id !== brgyFilter) return;
        const eff = getEffectiveScheduleOnDate(b, dt, scheduleOverrides);
        if (eff.scheduled) {
          scheduledCount += 1;
          if (collectionLogs?.[key]?.[b.id]?.status === 'collected') {
            collectedCount += 1;
          }
        }
      });
      days.push({
        key,
        label: d === 0 ? 'Today' : fmtDateKey(key),
        scheduledCount,
        collectedCount,
      });
    }
    return days;
  }, [schedules, scheduleOverrides, collectionLogs, brgyFilter, routeBrgyIds]);

  const rows = useMemo(() => {
    const items = [];
    const dayKeys = selectedDay === 'all' ? recentDays.map((d) => d.key) : [selectedDay];

    dayKeys.forEach((key) => {
      const dt = dateFromKey(key);
      const isPast = key < dateKeyDaysAgo(0);
      schedules.forEach((b) => {
        if (brgyFilter === 'route' && routeBrgyIds && !routeBrgyIds.includes(b.id)) return;
        if (brgyFilter !== 'all' && brgyFilter !== 'route' && b.id !== brgyFilter) return;

        const eff = getEffectiveScheduleOnDate(b, dt, scheduleOverrides);
        const log = collectionLogs?.[key]?.[b.id];

        let status = null;
        if (eff.skipped) {
          status = 'skipped';
        } else if (eff.scheduled) {
          if (log?.status === 'collected') status = 'collected';
          else if (log?.status === 'missed' || isPast) status = 'missed';
          else status = 'pending';
        }

        if (!status) return;
        if (statusFilter !== 'all' && status !== statusFilter) return;

        items.push({
          id: `${key}-${b.id}`,
          dateKey: key,
          brgyId: b.id,
          brgyName: b.name,
          time: eff.time,
          rescheduled: eff.rescheduled,
          overrideReason: eff.override?.reason || '',
          status,
          byName: log?.byName || (status === 'skipped' ? 'Admin override' : '-'),
          loggedAt: log?.at || null,
        });
      });
    });

    return items;
  }, [recentDays, selectedDay, schedules, brgyFilter, routeBrgyIds, scheduleOverrides, collectionLogs, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(pageNum, totalPages);
  const pagedRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExport = () => {
    downloadCsv(
      `calauan-collection-history-${dateKeyDaysAgo(0)}.csv`,
      ['Date', 'Barangay', 'Scheduled Time', 'Status', 'Logged By', 'Logged At', 'Notes'],
      rows.map((r) => [
        r.dateKey,
        r.brgyName,
        fmtTime(r.time),
        STATUS_META[r.status]?.label || r.status,
        r.byName,
        r.loggedAt ? fmtDateTime(r.loggedAt) : '-',
        r.overrideReason || (r.rescheduled ? 'Special reschedule' : ''),
      ])
    );
  };

  return (
    <div className="panel">
      <div className="ph">
        <div>
          <h2>Collection history log (past 14 days)</h2>
          <p className="muted small" style={{ marginTop: 2 }}>
            Review completed, missed, and holiday-skipped pickups per barangay
          </p>
        </div>
        {allowExport ? (
          <div className="btn-group">
            <button
              type="button"
              className="btn ghost sm"
              disabled={rows.length === 0}
              onClick={handleExport}
            >
              <Icon name="download" /> Export CSV
            </button>
          </div>
        ) : null}
      </div>

      <div className="history-strip" role="tablist" aria-label="Filter by recent date">
        <button
          type="button"
          className={`day-pill${selectedDay === 'all' ? ' on' : ''}`}
          onClick={() => {
            setSelectedDay('all');
            setPageNum(1);
          }}
        >
          All 14 days
        </button>
        {recentDays.map((d) => (
          <button
            key={d.key}
            type="button"
            className={`day-pill${selectedDay === d.key ? ' on' : ''}`}
            onClick={() => {
              setSelectedDay(d.key);
              setPageNum(1);
            }}
          >
            <span>{d.label}</span>
            <small>
              {d.collectedCount}/{d.scheduledCount}
            </small>
          </button>
        ))}
      </div>

      <div className="web-toolbar" style={{ marginTop: 14 }}>
        <div className="toolbar-controls">
          <select
            className="input"
            aria-label="Filter history by barangay"
            value={brgyFilter}
            onChange={(e) => {
              setBrgyFilter(e.target.value);
              setPageNum(1);
            }}
          >
            <option value="all">All barangays</option>
            {routeBrgyIds && routeBrgyIds.length > 0 ? (
              <option value="route">My assigned route</option>
            ) : null}
            {schedules.map((b) => (
              <option key={b.id} value={b.id}>
                {findBarangayName(schedules, b.id)}
              </option>
            ))}
          </select>

          <select
            className="input"
            aria-label="Filter history by pickup status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPageNum(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="collected">Collected</option>
            <option value="missed">Missed</option>
            <option value="skipped">Holiday / Skip</option>
            <option value="pending">Pending today</option>
          </select>
        </div>
        <span className="muted small">{rows.length} entries</span>
      </div>

      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Barangay</th>
              <th>Time</th>
              <th>Status</th>
              <th>Details / Logged by</th>
            </tr>
          </thead>
          <tbody>
            {pagedRows.length > 0 ? (
              pagedRows.map((r) => {
                const meta = STATUS_META[r.status] || { label: r.status, chip: 'gray' };
                return (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{fmtDateKey(r.dateKey)}</td>
                    <td className="n">{r.brgyName}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {fmtTime(r.time)}
                      {r.rescheduled ? (
                        <span className="chip warn" style={{ marginLeft: 6 }}>
                          Rescheduled
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <span className={`chip ${meta.chip}`}>{meta.label}</span>
                    </td>
                    <td className="muted small">
                      {r.overrideReason ? <div>{r.overrideReason}</div> : null}
                      <div>
                        {r.byName}
                        {r.loggedAt ? ` · ${fmtDateTime(r.loggedAt)}` : ''}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="empty">
                  No collection history entries match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        totalItems={rows.length}
        pageSize={PAGE_SIZE}
        currentPage={safePage}
        onPageChange={setPageNum}
      />
    </div>
  );
}
