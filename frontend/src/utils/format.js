import { DAYS_SHORT, WEEK_ORDER } from '../constants';

export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayKey() {
  return dateKey(new Date());
}

export function dateKeyDaysAgo(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return dateKey(d);
}

export function dateFromKey(key) {
  const [y, m, d] = (key || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function todayDow() {
  return new Date().getDay();
}

export function findBarangayName(schedules, id) {
  if (!id || id === 'all') return 'All Barangays';
  const b = schedules.find((x) => x.id === id);
  return b ? b.name : '-';
}

export function findSchedule(schedules, id) {
  return schedules.find((x) => x.id === id) || null;
}

export function findUserById(users, id) {
  return users.find((u) => u.id === id) || null;
}

export function fmtTime(t) {
  if (!t || !t.includes(':')) return '-';
  const [rawHour, minutes] = t.split(':');
  const h = Number(rawHour);
  return `${((h + 11) % 12) + 1}:${minutes} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function fmtDate(ts) {
  return new Date(ts).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  });
}

export function fmtDateTime(ts) {
  return new Date(ts).toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function fmtDateKey(key) {
  const d = dateFromKey(key);
  return d.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
}

export function fmtFullDate(date = new Date()) {
  return date.toLocaleDateString('en-PH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function daysText(days) {
  return (
    days
      .slice()
      .sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b))
      .map((d) => DAYS_SHORT[d])
      .join(', ') || 'No schedule'
  );
}

export function getOverrideForDate(overrides, barangayId, key) {
  if (!Array.isArray(overrides)) return null;
  return overrides.find((o) => o.brgy === barangayId && o.date === key) || null;
}

export function getEffectiveScheduleOnDate(schedule, dateObj, overrides = []) {
  if (!schedule) {
    return { scheduled: false, skipped: false, rescheduled: false, override: null, time: '06:00' };
  }
  const key = dateKey(dateObj);
  const override = getOverrideForDate(overrides, schedule.id, key);
  if (override?.type === 'skip') {
    return {
      scheduled: false,
      skipped: true,
      rescheduled: false,
      override,
      time: schedule.time,
    };
  }
  if (override?.type === 'reschedule') {
    return {
      scheduled: true,
      skipped: false,
      rescheduled: true,
      override,
      time: override.time || schedule.time,
    };
  }
  const scheduled = schedule.days.includes(dateObj.getDay());
  return {
    scheduled,
    skipped: false,
    rescheduled: false,
    override: null,
    time: schedule.time,
  };
}

export function getScheduledToday(schedules, overrides = [], dow = todayDow()) {
  const today = new Date();
  if (!Array.isArray(overrides) || overrides.length === 0) {
    return schedules.filter((s) => s.days.includes(dow));
  }
  return schedules
    .map((s) => {
      const eff = getEffectiveScheduleOnDate(s, today, overrides);
      return eff.scheduled ? { ...s, time: eff.time, todayOverride: eff.override } : null;
    })
    .filter(Boolean);
}

export function isCollectedToday(collected, id) {
  return collected[id] === todayKey();
}

export function isCollectedOnDate(collectionLogs, barangayId, key) {
  return collectionLogs?.[key]?.[barangayId]?.status === 'collected';
}

export function nextCollection(schedule, skipToday = false, overrides = []) {
  if (!schedule) return null;
  const now = new Date();
  const startOffset = skipToday ? 1 : 0;
  for (let i = startOffset; i < 15; i++) {
    const baseDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const eff = getEffectiveScheduleOnDate(schedule, baseDate, overrides);
    if (!eff.scheduled) continue;
    const [hour, minute] = eff.time.split(':').map(Number);
    const candidate = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      hour,
      minute
    );
    if (candidate > now) {
      return {
        date: candidate,
        offset: i,
        time: eff.time,
        rescheduled: eff.rescheduled,
        override: eff.override,
      };
    }
  }
  return null;
}

export function sanitizeCsvCell(value) {
  const str = String(value ?? '');
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}
