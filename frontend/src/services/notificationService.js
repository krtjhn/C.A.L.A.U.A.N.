import { cloneData, mockStore } from './mockStore';

export function isNotificationVisibleToUser(notif, user) {
  if (!user || !notif) return false;
  if (notif.recipientUserId) {
    return notif.recipientUserId === user.id;
  }
  if (user.role === 'admin') {
    return notif.recipientRole === 'admin' || !notif.recipientRole;
  }
  if (user.role === 'collector') {
    if (notif.recipientRole && notif.recipientRole !== 'collector') return false;
    return !notif.targetBrgy || (user.assignedBrgys || []).includes(notif.targetBrgy);
  }
  if (notif.recipientRole && notif.recipientRole !== 'resident') return false;
  return !notif.targetBrgy || notif.targetBrgy === user.brgy;
}

export function pushNotification({
  recipientRole = null,
  recipientUserId = null,
  targetBrgy = null,
  type = 'announcement',
  title,
  message,
  navTab = 'home',
}) {
  mockStore.notifications.unshift({
    id: mockStore.nextId.notif++,
    recipientRole,
    recipientUserId,
    targetBrgy,
    type,
    title,
    message,
    at: Date.now(),
    navTab,
    readBy: [],
  });
}

export async function getNotifications() {
  return cloneData(mockStore.notifications);
}

export async function markNotificationRead(id, userId) {
  const target = mockStore.notifications.find((n) => n.id === Number(id));
  if (target && userId && !target.readBy.includes(userId)) {
    target.readBy.push(userId);
  }
  return cloneData(mockStore.notifications);
}

export async function markAllNotificationsRead(user) {
  if (!user) return cloneData(mockStore.notifications);
  mockStore.notifications.forEach((n) => {
    if (isNotificationVisibleToUser(n, user) && !n.readBy.includes(user.id)) {
      n.readBy.push(user.id);
    }
  });
  return cloneData(mockStore.notifications);
}
