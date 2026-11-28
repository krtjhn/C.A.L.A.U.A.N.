import { useApp } from '../../context/AppContext';
import {
  daysText,
  fmtTime,
  getEffectiveScheduleOnDate,
  isCollectedToday,
} from '../../utils/format';

export function ScheduleTable({ withToday = true, items = null }) {
  const { schedules, collected, scheduleOverrides, openScheduleModal } = useApp();
  const rows = items || schedules;
  const now = new Date();

  return (
    <div className="tw">
      <table>
        <thead>
          <tr>
            <th>Barangay</th>
            <th>Days</th>
            <th>Time</th>
            {withToday ? <th>Today</th> : null}
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((b) => {
              const eff = getEffectiveScheduleOnDate(b, now, scheduleOverrides);
              const done = isCollectedToday(collected, b.id);
              return (
                <tr key={b.id}>
                  <td className="n">{b.name}</td>
                  <td>{daysText(b.days)}</td>
                  <td>
                    {fmtTime(eff.time)}
                    {eff.rescheduled ? (
                      <span className="chip warn" style={{ marginLeft: 6 }}>
                        Override
                      </span>
                    ) : null}
                  </td>
                  {withToday ? (
                    <td>
                      {eff.skipped ? (
                        <span className="chip gray">Holiday skip</span>
                      ) : !eff.scheduled ? (
                        <span className="chip gray">No pickup</span>
                      ) : done ? (
                        <span className="chip ok">Collected</span>
                      ) : (
                        <span className="chip warn">
                          {eff.rescheduled ? 'Pending (Special)' : 'Pending'}
                        </span>
                      )}
                    </td>
                  ) : null}
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="btn link small"
                      onClick={() => openScheduleModal(b.id)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={withToday ? 5 : 4} className="empty">
                No matching barangays.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
