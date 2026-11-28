import { useState } from 'react';
import { REPORT_CLASS, STATUSES } from '../constants';
import { useApp } from '../context/AppContext';
import { findBarangayName, findUserById, fmtDate, fmtDateTime } from '../utils/format';
import { Icon } from './Icon';
import { StatusChip } from './StatusChip';

export function ReportCard({
  report,
  schedules,
  users,
  actions = null,
  showAuthor = false,
  isMine = false,
}) {
  const { openLightbox, openMapPreview } = useApp();
  const [showTimeline, setShowTimeline] = useState(false);

  const author = findUserById(users, report.userId);
  const brgyName = findBarangayName(schedules, report.brgy);
  const history = Array.isArray(report.history) ? report.history : [];
  const stepIndex = Math.max(0, STATUSES.indexOf(report.status));

  return (
    <div className={`card r-${REPORT_CLASS[report.status]}`}>
      <div className="row">
        <div className="grow">
          <div className="title">
            {report.type}{' '}
            {isMine ? <span className="chip">You</span> : null}
          </div>
          <div className="muted small" style={{ marginTop: 3 }}>
            {fmtDate(report.at)} · {brgyName}
            {(showAuthor || actions) && author ? ` · ${author.name}` : ''}
          </div>
        </div>
        <StatusChip status={report.status} />
      </div>

      <div className="timeline-steps" aria-label="Report progress">
        {STATUSES.map((step, idx) => {
          const isDone = idx <= stepIndex;
          return (
            <div
              key={step}
              className={`timeline-step${isDone ? ' done' : ''}${idx === stepIndex ? ' current' : ''}`}
            >
              <span className="step-dot" aria-hidden="true" />
              <span>{step}</span>
            </div>
          );
        })}
      </div>

      {report.location || report.pin ? (
        <div className="report-meta">
          {report.location ? (
            <span>
              <Icon name="pin" /> {report.location}
            </span>
          ) : null}
          {report.pin ? (
            <button
              type="button"
              className="chip gray pin-btn"
              onClick={() =>
                openMapPreview(
                  report.pin,
                  `${report.type} · Brgy. ${brgyName}`,
                  report.location || ''
                )
              }
            >
              <Icon name="map" /> View map ({report.pin.lat.toFixed(4)}, {report.pin.lng.toFixed(4)})
            </button>
          ) : null}
        </div>
      ) : null}

      {report.details ? (
        <p className="muted small" style={{ marginTop: 8 }}>
          {report.details}
        </p>
      ) : null}

      {report.photo ? (
        <button
          type="button"
          className="photo-thumb-btn"
          aria-label={`View full size photo for ${report.type}`}
          onClick={() =>
            openLightbox(
              report.photo,
              `${report.type} · Brgy. ${brgyName}`,
              report.location || report.details || ''
            )
          }
        >
          <img
            className="report-photo"
            src={report.photo}
            alt={`Attachment for ${report.type}`}
          />
          <span className="photo-zoom-tag">Click to enlarge</span>
        </button>
      ) : null}

      {report.adminNote ? (
        <div className="admin-note">
          <b>Admin note:</b> {report.adminNote}
        </div>
      ) : null}

      {history.length > 0 ? (
        <div style={{ marginTop: 10 }}>
          <button
            type="button"
            className="btn link small"
            style={{ padding: 0 }}
            onClick={() => setShowTimeline((prev) => !prev)}
          >
            {showTimeline ? 'Hide activity log' : `Activity log (${history.length})`}
          </button>
          {showTimeline ? (
            <ul className="history-list">
              {history
                .slice()
                .reverse()
                .map((entry, idx) => (
                  <li key={`${entry.at}-${idx}`}>
                    <span className="history-dot" aria-hidden="true" />
                    <div>
                      <div className="small">
                        <b>{entry.status}</b> · {entry.note}
                      </div>
                      <div className="muted small">
                        {entry.byName} · {fmtDateTime(entry.at)}
                      </div>
                    </div>
                  </li>
                ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {actions}
    </div>
  );
}
