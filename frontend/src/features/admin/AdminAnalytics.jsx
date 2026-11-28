import { useMemo, useState } from 'react';
import { Icon } from '../../components/Icon';
import { useApp } from '../../context/AppContext';
import { downloadCsv } from '../../utils/exportCsv';
import {
  dateFromKey,
  dateKeyDaysAgo,
  findBarangayName,
  getEffectiveScheduleOnDate,
} from '../../utils/format';

export function AdminAnalytics() {
  const { schedules, scheduleOverrides, collectionLogs, reports } = useApp();
  const [daysWindow, setDaysWindow] = useState(14);

  const compliance = useMemo(() => {
    let scheduledTotal = 0;
    let collectedTotal = 0;
    let missedTotal = 0;

    for (let d = 1; d <= daysWindow; d++) {
      const key = dateKeyDaysAgo(d);
      const dt = dateFromKey(key);
      schedules.forEach((b) => {
        const eff = getEffectiveScheduleOnDate(b, dt, scheduleOverrides);
        if (!eff.scheduled) return;
        scheduledTotal += 1;
        if (collectionLogs?.[key]?.[b.id]?.status === 'collected') {
          collectedTotal += 1;
        } else {
          missedTotal += 1;
        }
      });
    }

    const rate = scheduledTotal ? Math.round((collectedTotal / scheduledTotal) * 100) : 0;
    return { scheduledTotal, collectedTotal, missedTotal, rate };
  }, [daysWindow, schedules, scheduleOverrides, collectionLogs]);

  const statusBreakdown = useMemo(() => {
    const counts = { Sent: 0, 'Being checked': 0, Fixed: 0 };
    reports.forEach((r) => {
      if (counts[r.status] !== undefined) counts[r.status] += 1;
    });
    const total = reports.length || 1;
    return [
      { label: 'Sent', count: counts.Sent, pct: Math.round((counts.Sent / total) * 100), color: '#7C3AED' },
      {
        label: 'Being checked',
        count: counts['Being checked'],
        pct: Math.round((counts['Being checked'] / total) * 100),
        color: '#F59E0B',
      },
      { label: 'Fixed', count: counts.Fixed, pct: Math.round((counts.Fixed / total) * 100), color: '#16A34A' },
    ];
  }, [reports]);

  const topBarangays = useMemo(() => {
    const map = {};
    reports.forEach((r) => {
      map[r.brgy] = (map[r.brgy] || 0) + 1;
    });
    const sorted = Object.entries(map)
      .map(([brgyId, count]) => ({
        brgyId,
        name: findBarangayName(schedules, brgyId),
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const max = sorted[0]?.count || 1;
    return sorted.map((item) => ({ ...item, pct: Math.round((item.count / max) * 100) }));
  }, [reports, schedules]);

  const handleExportSummary = () => {
    downloadCsv(
      `calauan-analytics-${dateKeyDaysAgo(0)}.csv`,
      ['Metric', 'Value'],
      [
        ['Window', `Past ${daysWindow} days`],
        ['Scheduled Pickups', compliance.scheduledTotal],
        ['Collected Pickups', compliance.collectedTotal],
        ['Missed Pickups', compliance.missedTotal],
        ['Compliance Rate', `${compliance.rate}%`],
        ...statusBreakdown.map((s) => [`Reports - ${s.label}`, s.count]),
        ...topBarangays.map((b) => [`Reports in ${b.name}`, b.count]),
      ]
    );
  };

  return (
    <div className="panel analytics-panel">
      <div className="ph">
        <div>
          <h2>Analytics &amp; Compliance Overview</h2>
          <p className="muted small" style={{ marginTop: 2 }}>
            Pickup performance and report trends across Calauan
          </p>
        </div>
        <div className="btn-group">
          <div className="filter-tabs" role="tablist" aria-label="Analytics range">
            <button
              type="button"
              className={daysWindow === 7 ? 'on' : ''}
              onClick={() => setDaysWindow(7)}
            >
              7 days
            </button>
            <button
              type="button"
              className={daysWindow === 14 ? 'on' : ''}
              onClick={() => setDaysWindow(14)}
            >
              14 days
            </button>
          </div>
          <button type="button" className="btn ghost sm" onClick={handleExportSummary}>
            <Icon name="download" /> CSV
          </button>
          <button type="button" className="btn ghost sm" onClick={() => window.print()}>
            <Icon name="printer" /> Print
          </button>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="chart-card">
          <div className="muted small bold">Collection Compliance ({daysWindow}d)</div>
          <div className="compliance-row">
            <div
              className="donut-ring"
              style={{
                background: `conic-gradient(#7C3AED ${compliance.rate * 3.6}deg, #EDE9FE 0deg)`,
              }}
              aria-label={`${compliance.rate}% collection compliance`}
            >
              <span>{compliance.rate}%</span>
            </div>
            <div className="grow">
              <div className="small">
                <b>{compliance.collectedTotal}</b> collected
              </div>
              <div className="muted small" style={{ marginTop: 4 }}>
                <b>{compliance.missedTotal}</b> missed of {compliance.scheduledTotal} scheduled
              </div>
            </div>
          </div>
        </div>

        <div className="chart-card">
          <div className="muted small bold">Reports by Status ({reports.length} total)</div>
          <div className="bar-chart" style={{ marginTop: 12 }}>
            {statusBreakdown.map((item) => (
              <div key={item.label} className="bar-item">
                <div className="row small">
                  <span>{item.label}</span>
                  <b>
                    {item.count} ({item.pct}%)
                  </b>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{ width: `${item.pct}%`, background: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-card">
          <div className="muted small bold">Top Barangays with Reports</div>
          {topBarangays.length > 0 ? (
            <div className="bar-chart" style={{ marginTop: 12 }}>
              {topBarangays.map((item) => (
                <div key={item.brgyId} className="bar-item">
                  <div className="row small">
                    <span>{item.name}</span>
                    <b>{item.count}</b>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${item.pct}%`, background: '#6D28D9' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty" style={{ marginTop: 10 }}>
              No reports logged yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
