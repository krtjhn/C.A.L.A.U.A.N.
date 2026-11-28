import { findBarangayName, fmtDate } from '../utils/format';

export function AnnouncementCard({ announcement, schedules, actions = null }) {
  const targetLabel = findBarangayName(schedules, announcement.targetBrgy);
  const isTargeted = Boolean(announcement.targetBrgy);
  const isCollectorUpdate = announcement.authorRole === 'collector';

  return (
    <div className="card tint ann">
      <div className="row">
        <div className="grow">
          <div className="title">{announcement.title}</div>
          <div className="ann-badges">
            <span className="chip">{fmtDate(announcement.at)}</span>
            <span className={`chip${isTargeted ? ' warn' : ' gray'}`}>
              {isTargeted ? `Brgy. ${targetLabel}` : targetLabel}
            </span>
            {isCollectorUpdate ? (
              <span className="chip ok">Collector update</span>
            ) : null}
          </div>
        </div>
        {actions}
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>
        {announcement.message}
      </p>
    </div>
  );
}
