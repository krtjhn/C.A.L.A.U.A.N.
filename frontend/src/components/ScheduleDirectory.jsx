import { useState } from 'react';
import { daysText, fmtDateKey, fmtTime, todayKey } from '../utils/format';

export function ScheduleDirectory({
  schedules,
  scheduleOverrides = [],
  highlightIds = [],
  highlightLabel = 'Your barangay',
}) {
  const [query, setQuery] = useState('');

  const cleanQuery = query.trim().toLowerCase();
  const today = todayKey();
  const filtered = schedules.filter((b) =>
    b.name.toLowerCase().includes(cleanQuery)
  );

  return (
    <>
      <div className="web-toolbar">
        <div className="toolbar-controls">
          <input
            className="input"
            placeholder="Search barangay..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="muted small">
          Showing {filtered.length} of {schedules.length} barangays
        </span>
      </div>

      {filtered.length > 0 ? (
        <div className="web-cards3">
          {filtered.map((b) => {
            const isHighlighted = highlightIds.includes(b.id);
            const nextOverride = scheduleOverrides
              .filter((o) => o.brgy === b.id && o.date >= today)
              .sort((a, b2) => a.date.localeCompare(b2.date))[0];
            return (
              <div key={b.id} className={`card${isHighlighted ? ' tint' : ''}`}>
                <div className="row">
                  <div className="grow">
                    <div className="title">
                      {b.name}
                      {isHighlighted ? (
                        <>
                          {' '}
                          <span className="chip">{highlightLabel}</span>
                        </>
                      ) : null}
                    </div>
                    <div className="muted small" style={{ marginTop: 4 }}>
                      {daysText(b.days)} · {fmtTime(b.time)}
                    </div>
                    {nextOverride ? (
                      <div style={{ marginTop: 8 }}>
                        <span
                          className={`chip ${nextOverride.type === 'skip' ? 'gray' : 'warn'}`}
                        >
                          {nextOverride.type === 'skip'
                            ? `No pickup ${fmtDateKey(nextOverride.date)}`
                            : `Moved ${fmtDateKey(nextOverride.date)} (${fmtTime(nextOverride.time)})`}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="empty">No barangays match &ldquo;{query.trim()}&rdquo;.</div>
      )}
    </>
  );
}
