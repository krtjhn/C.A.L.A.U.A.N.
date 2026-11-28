import { STATUSES } from '../constants';
import { findBarangayName, findUserById } from '../utils/format';
import { cloneData, mockStore } from './mockStore';
import { pushNotification } from './notificationService';

function assertLocation(location) {
  const clean = (location || '').trim();
  if (!clean) {
    throw new Error('Please provide a street, purok, or landmark.');
  }
  return clean;
}

export async function getReports() {
  return cloneData(mockStore.reports);
}

export async function createReport({ userId, brgy, type, location, pin, photo, details }) {
  const validBrgy = mockStore.schedules.some((s) => s.id === brgy);
  if (!validBrgy) {
    throw new Error('Please select a valid barangay.');
  }
  const cleanLocation = assertLocation(location);
  const author = findUserById(mockStore.users, userId);
  const now = Date.now();
  const report = {
    id: mockStore.nextId.report++,
    userId,
    brgy,
    type,
    location: cleanLocation,
    pin: pin || null,
    photo: photo || null,
    details: (details || '').trim(),
    status: 'Sent',
    adminNote: '',
    history: [
      {
        status: 'Sent',
        at: now,
        byName: author?.name || 'Resident',
        note: 'Report submitted',
      },
    ],
    at: now,
  };
  mockStore.reports.push(report);

  const brgyName = findBarangayName(mockStore.schedules, brgy);
  pushNotification({
    recipientRole: 'collector',
    targetBrgy: brgy,
    type: 'status',
    title: `New report · Brgy. ${brgyName}`,
    message: `${author?.name || 'Resident'} reported ${type} at ${cleanLocation}.`,
    navTab: 'reports',
  });
  pushNotification({
    recipientRole: 'admin',
    targetBrgy: brgy,
    type: 'status',
    title: `New report · Brgy. ${brgyName}`,
    message: `${type} at ${cleanLocation} awaiting action.`,
    navTab: 'reports',
  });

  return cloneData(mockStore.reports);
}

export async function updateReport(
  id,
  { brgy, type, location, pin, photo, details },
  actorUser = null
) {
  const target = mockStore.reports.find((r) => r.id === Number(id));
  if (!target) {
    throw new Error('Report not found.');
  }
  if (actorUser && actorUser.role !== 'admin') {
    if (target.userId !== actorUser.id) {
      throw new Error('You can only edit your own reports.');
    }
    if (target.status !== 'Sent') {
      throw new Error('Reports cannot be edited once checking has started.');
    }
  }
  target.brgy = brgy;
  target.type = type;
  target.location = assertLocation(location);
  target.pin = pin || null;
  target.photo = photo !== undefined ? photo : target.photo;
  target.details = (details || '').trim();
  target.history = [
    ...(target.history || []),
    {
      status: target.status,
      at: Date.now(),
      byName: actorUser?.name || 'Resident',
      note: 'Report details edited',
    },
  ];
  return cloneData(mockStore.reports);
}

export async function deleteReport(id, actorUser = null) {
  const target = mockStore.reports.find((r) => r.id === Number(id));
  if (!target) {
    throw new Error('Report not found.');
  }
  if (actorUser && actorUser.role !== 'admin') {
    if (target.userId !== actorUser.id) {
      throw new Error('You can only cancel your own reports.');
    }
    if (target.status !== 'Sent') {
      throw new Error('Reports cannot be cancelled once checking has started.');
    }
  }
  mockStore.reports = mockStore.reports.filter((r) => r.id !== Number(id));
  return cloneData(mockStore.reports);
}

export async function updateReportStatus(id, status, actorUser = null) {
  if (!STATUSES.includes(status)) {
    throw new Error('Invalid report status.');
  }
  if (actorUser && actorUser.role === 'resident') {
    throw new Error('Only collectors or admins can update report status.');
  }
  const target = mockStore.reports.find((r) => r.id === Number(id));
  if (!target) {
    throw new Error('Report not found.');
  }
  const actorName = actorUser?.name || 'Collection team';
  target.status = status;
  target.history = [
    ...(target.history || []),
    {
      status,
      at: Date.now(),
      byName: actorName,
      note: `Status updated to ${status}`,
    },
  ];

  pushNotification({
    recipientRole: 'resident',
    recipientUserId: target.userId,
    targetBrgy: target.brgy,
    type: 'status',
    title: `Report marked ${status}`,
    message: `${target.type} (${target.location}) was updated by ${actorName}.`,
    navTab: 'reports',
  });

  return cloneData(mockStore.reports);
}

export async function updateReportNote(id, adminNote, actorUser = null) {
  if (actorUser && actorUser.role !== 'admin') {
    throw new Error('Only admins can update official notes.');
  }
  const target = mockStore.reports.find((r) => r.id === Number(id));
  if (!target) {
    throw new Error('Report not found.');
  }
  const cleanNote = (adminNote || '').trim();
  const actorName = actorUser?.name || 'Barangay Admin';
  target.adminNote = cleanNote;
  target.history = [
    ...(target.history || []),
    {
      status: target.status,
      at: Date.now(),
      byName: actorName,
      note: cleanNote ? `Admin note: ${cleanNote}` : 'Admin note cleared',
    },
  ];

  if (cleanNote) {
    pushNotification({
      recipientRole: 'resident',
      recipientUserId: target.userId,
      targetBrgy: target.brgy,
      type: 'status',
      title: 'New official Admin note',
      message: `${target.type}: "${cleanNote}"`,
      navTab: 'reports',
    });
  }

  return cloneData(mockStore.reports);
}
