import {
  findBarangayName,
  fmtDateKey,
  fmtTime,
  isCollectedToday,
  todayKey,
} from '../utils/format';
import { cloneData, mockStore } from './mockStore';
import { pushNotification } from './notificationService';

export async function getSchedules() {
  return {
    schedules: cloneData(mockStore.schedules),
    collected: cloneData(mockStore.collected),
    scheduleOverrides: cloneData(mockStore.scheduleOverrides),
    collectionLogs: cloneData(mockStore.collectionLogs),
  };
}

export async function updateSchedule(id, { days, time }, actorUser = null) {
  if (actorUser && actorUser.role !== 'admin') {
    throw new Error('Only admins can edit barangay schedules.');
  }
  const target = mockStore.schedules.find((s) => s.id === id);
  if (!target) {
    throw new Error('Barangay schedule not found.');
  }
  if (!time || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error('Please choose a valid pickup time.');
  }
  target.days = [...days];
  target.time = time;

  const brgyName = target.name;
  pushNotification({
    recipientRole: 'resident',
    targetBrgy: target.id,
    type: 'schedule',
    title: `${brgyName} schedule updated`,
    message: `Collection time set to ${fmtTime(time)}.`,
    navTab: 'schedule',
  });
  pushNotification({
    recipientRole: 'collector',
    targetBrgy: target.id,
    type: 'schedule',
    title: `Route schedule updated · ${brgyName}`,
    message: `Regular pickup time is now ${fmtTime(time)}.`,
    navTab: 'schedule',
  });

  return cloneData(mockStore.schedules);
}

export async function toggleCollected(barangayId, actorUser = null) {
  if (actorUser && !['collector', 'admin'].includes(actorUser.role)) {
    throw new Error('Only collectors or admins can update collection status.');
  }
  const key = todayKey();
  const currentlyCollected = isCollectedToday(mockStore.collected, barangayId);
  mockStore.collected[barangayId] = currentlyCollected ? null : key;

  if (!mockStore.collectionLogs[key]) {
    mockStore.collectionLogs[key] = {};
  }

  if (currentlyCollected) {
    delete mockStore.collectionLogs[key][barangayId];
  } else {
    mockStore.collectionLogs[key][barangayId] = {
      status: 'collected',
      at: Date.now(),
      byUserId: actorUser?.id || null,
      byName: actorUser?.name || 'Collector',
    };

    const brgyName = findBarangayName(mockStore.schedules, barangayId);
    pushNotification({
      recipientRole: 'resident',
      targetBrgy: barangayId,
      type: 'pickup',
      title: `Collected today · Brgy. ${brgyName}`,
      message: `Garbage pickup in Brgy. ${brgyName} was marked collected.`,
      navTab: 'home',
    });
  }

  return {
    collected: cloneData(mockStore.collected),
    collectionLogs: cloneData(mockStore.collectionLogs),
  };
}

export async function saveScheduleOverride(
  { brgy, date, type, time, reason },
  actorUser = null
) {
  if (actorUser && actorUser.role !== 'admin') {
    throw new Error('Only admins can manage schedule overrides.');
  }
  const targetBrgy = mockStore.schedules.find((s) => s.id === brgy);
  if (!targetBrgy) {
    throw new Error('Please select a valid barangay.');
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Please pick a valid date.');
  }
  if (!['skip', 'reschedule'].includes(type)) {
    throw new Error('Invalid override type.');
  }
  const cleanReason = (reason || '').trim();
  if (!cleanReason) {
    throw new Error('Please enter a brief reason (e.g. Typhoon, Holiday).');
  }
  const effectiveTime = type === 'reschedule' ? time || targetBrgy.time : targetBrgy.time;

  const existingIdx = mockStore.scheduleOverrides.findIndex(
    (o) => o.brgy === brgy && o.date === date
  );
  const record = {
    id: existingIdx >= 0 ? mockStore.scheduleOverrides[existingIdx].id : mockStore.nextId.ovr++,
    brgy,
    date,
    type,
    time: effectiveTime,
    reason: cleanReason,
    createdAt: Date.now(),
  };

  if (existingIdx >= 0) {
    mockStore.scheduleOverrides[existingIdx] = record;
  } else {
    mockStore.scheduleOverrides.push(record);
  }

  const label =
    type === 'skip'
      ? `Pickup skipped on ${fmtDateKey(date)}`
      : `Special pickup on ${fmtDateKey(date)} at ${fmtTime(effectiveTime)}`;

  pushNotification({
    recipientRole: 'resident',
    targetBrgy: brgy,
    type: 'schedule',
    title: `Schedule notice · Brgy. ${targetBrgy.name}`,
    message: `${label} (${cleanReason}).`,
    navTab: 'home',
  });
  pushNotification({
    recipientRole: 'collector',
    targetBrgy: brgy,
    type: 'schedule',
    title: `Override · Brgy. ${targetBrgy.name}`,
    message: `${label} (${cleanReason}).`,
    navTab: 'home',
  });

  return cloneData(mockStore.scheduleOverrides);
}

export async function deleteScheduleOverride(id, actorUser = null) {
  if (actorUser && actorUser.role !== 'admin') {
    throw new Error('Only admins can remove schedule overrides.');
  }
  mockStore.scheduleOverrides = mockStore.scheduleOverrides.filter((o) => o.id !== Number(id));
  return cloneData(mockStore.scheduleOverrides);
}
