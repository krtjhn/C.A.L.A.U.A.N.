import { Icon } from '../../components/Icon';
import { StatusChip } from '../../components/StatusChip';
import { useApp } from '../../context/AppContext';
import {
  findBarangayName,
  findUserById,
  getScheduledToday,
  isCollectedToday,
} from '../../utils/format';
import { AdminAnalytics } from './AdminAnalytics';
import { AnnouncementForm } from './AnnouncementForm';
import { ScheduleTable } from './ScheduleTable';

function StatCard({ iconName, iconClass, label, value, color }) {
  return (
    <div className="stat">
      <div className={`si ${iconClass}`}>
        <Icon name={iconName} />
      </div>
      <div>
        <span>{label}</span>
        <b style={{ color }}>{value}</b>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const { schedules, collected, scheduleOverrides, reports, users, setPage } = useApp();

  const openCount = reports.filter((r) => r.status !== 'Fixed').length;
  const today = getScheduledToday(schedules, scheduleOverrides);
  const doneCount = today.filter((b) => isCollectedToday(collected, b.id)).length;
  const recentReports = reports.slice().sort((a, b) => b.at - a.at).slice(0, 4);

  return (
    <>
      <div className="stats">
        <StatCard
          iconName="doc"
          iconClass="c-v"
          label="Total reports"
          value={reports.length}
          color="var(--v700)"
        />
        <StatCard
          iconName="clock"
          iconClass="c-w"
          label="Open reports"
          value={openCount}
          color="var(--warn)"
        />
        <StatCard
          iconName="check"
          iconClass="c-g"
          label="Fixed"
          value={reports.length - openCount}
          color="var(--ok)"
        />
        <StatCard
          iconName="cal"
          iconClass="c-v"
          label="Collected today"
          value={`${doneCount} / ${today.length}`}
          color="var(--v700)"
        />
      </div>

      <AdminAnalytics />

      <div className="grid2">
        <div className="panel">
          <div className="ph">
            <h2>Collection schedule</h2>
            <button
              type="button"
              className="btn link small"
              onClick={() => setPage('schedules')}
            >
              Manage &amp; overrides →
            </button>
          </div>
          <ScheduleTable withToday />
        </div>

        <div>
          <div className="panel">
            <div className="ph">
              <h2>Recent reports</h2>
              <button
                type="button"
                className="btn link small"
                onClick={() => setPage('reports')}
              >
                See all →
              </button>
            </div>
            {recentReports.length > 0 ? (
              recentReports.map((r) => {
                const author = findUserById(users, r.userId);
                return (
                  <div key={r.id} className="rep">
                    <div className="row">
                      <div className="grow">
                        <div className="title">{r.type}</div>
                        <div className="muted small">
                          {findBarangayName(schedules, r.brgy)} · {author?.name}
                        </div>
                      </div>
                      <StatusChip status={r.status} />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty">No reports.</div>
            )}
          </div>

          <div className="panel">
            <div className="ph">
              <h2>Post announcement</h2>
            </div>
            <AnnouncementForm />
          </div>
        </div>
      </div>
    </>
  );
}
