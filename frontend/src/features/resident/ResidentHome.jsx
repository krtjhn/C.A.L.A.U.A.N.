import { useState } from 'react';
import { AnnouncementCard } from '../../components/AnnouncementCard';
import { Icon } from '../../components/Icon';
import { ReportCard } from '../../components/ReportCard';
import { DAYS, WEEK_LETTER, WEEK_ORDER } from '../../constants';
import { useApp } from '../../context/AppContext';
import {
  findSchedule,
  fmtDateKey,
  fmtTime,
  getEffectiveScheduleOnDate,
  getOverrideForDate,
  isCollectedToday,
  nextCollection,
  todayDow,
  todayKey,
} from '../../utils/format';

export function ResidentHome() {
  const {
    user,
    schedules,
    collected,
    scheduleOverrides,
    announcements,
    reports,
    users,
    setTab,
    openNewReport,
  } = useApp();
  const [showAllAnns, setShowAllAnns] = useState(false);

  const mySchedule = findSchedule(schedules, user.brgy);
  const dow = todayDow();
  const todayStr = todayKey();
  const effToday = getEffectiveScheduleOnDate(mySchedule, new Date(), scheduleOverrides);
  const todayOverride = getOverrideForDate(scheduleOverrides, user.brgy, todayStr);
  const hasPickupToday = effToday.scheduled;
  const collectedToday = mySchedule ? isCollectedToday(collected, mySchedule.id) : false;

  const nc = nextCollection(mySchedule, collectedToday, scheduleOverrides);
  const head = nc ? `${DAYS[nc.date.getDay()]}, ${fmtTime(nc.time)}` : 'No schedule yet';
  const chip = nc
    ? nc.offset === 0
      ? 'Today'
      : nc.offset === 1
        ? 'Tomorrow'
        : `In ${nc.offset} days`
    : '-';

  const upcomingOverride = scheduleOverrides
    .filter((o) => o.brgy === user.brgy && o.date >= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const matchingAnnouncements = announcements
    .filter((a) => !a.targetBrgy || a.targetBrgy === user.brgy)
    .sort((a, b) => b.at - a.at);

  const displayedAnnouncements = showAllAnns
    ? matchingAnnouncements
    : matchingAnnouncements.slice(0, 3);

  const areaAlerts = reports
    .filter((r) => r.brgy === user.brgy || r.userId === user.id)
    .sort((a, b) => b.at - a.at)
    .slice(0, 2);

  return (
    <div className="web-grid2">
      <div className="web-col">
        <div className="card next">
          <div>
            <div className="lbl">NEXT COLLECTION</div>
            <div className="big">{head}</div>
            <div className="next-chips">
              <span className="chip">{chip}</span>
              {hasPickupToday ? (
                <span className={`chip${collectedToday ? ' ok' : ''}`}>
                  {collectedToday ? 'Collected today' : 'Pending today'}
                </span>
              ) : null}
              {nc?.rescheduled ? (
                <span className="chip">
                  Special schedule ({nc.override?.reason})
                </span>
              ) : null}
              {todayOverride?.type === 'skip' ? (
                <span className="chip">
                  Skipped today: {todayOverride.reason}
                </span>
              ) : null}
            </div>
          </div>
          <div className="truck" aria-hidden="true">
            <Icon name="truck" />
          </div>
        </div>

        <div className="panel">
          <div className="ph">
            <h2>Weekly schedule</h2>
          </div>
          <div className="week">
            {WEEK_ORDER.map((d) => {
              const isOn = mySchedule ? mySchedule.days.includes(d) : false;
              const isToday = d === dow;
              return (
                <div
                  key={d}
                  className={`day${isOn ? ' on' : ''}${isToday ? ' today' : ''}`}
                  title={DAYS[d]}
                >
                  {WEEK_LETTER[d]}
                </div>
              );
            })}
          </div>
          <div className="legend">
            <span className="dot" />
            Collection day · {mySchedule?.name || '-'}
          </div>
          {upcomingOverride ? (
            <div className="admin-note" style={{ marginTop: 12 }}>
              <b>Schedule notice ({fmtDateKey(upcomingOverride.date)}):</b>{' '}
              {upcomingOverride.type === 'skip'
                ? `Pickup skipped (${upcomingOverride.reason})`
                : `Special pickup at ${fmtTime(upcomingOverride.time)} (${upcomingOverride.reason})`}
            </div>
          ) : null}
        </div>
      </div>

      <div className="web-col">
        <div className="panel">
          <div className="ph">
            <h2>Announcements</h2>
            {matchingAnnouncements.length > 3 ? (
              <button
                type="button"
                className="btn link small"
                onClick={() => setShowAllAnns((prev) => !prev)}
              >
                {showAllAnns ? 'Show less' : `Show all (${matchingAnnouncements.length})`}
              </button>
            ) : null}
          </div>
          {displayedAnnouncements.length > 0 ? (
            displayedAnnouncements.map((a) => (
              <AnnouncementCard key={a.id} announcement={a} schedules={schedules} />
            ))
          ) : (
            <div className="empty">No announcements for your barangay.</div>
          )}
        </div>

        <div className="panel">
          <div className="ph">
            <h2>Barangay alerts &amp; reports</h2>
            <button type="button" className="btn link small" onClick={() => setTab('reports')}>
              See all
            </button>
          </div>
          {areaAlerts.length > 0 ? (
            areaAlerts.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                schedules={schedules}
                users={users}
                showAuthor
                isMine={r.userId === user.id}
              />
            ))
          ) : (
            <div className="empty">No reports in your barangay yet.</div>
          )}
          <button
            type="button"
            className="btn block"
            style={{ marginTop: 14 }}
            onClick={openNewReport}
          >
            + Report a problem
          </button>
        </div>
      </div>
    </div>
  );
}
