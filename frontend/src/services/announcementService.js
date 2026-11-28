import { cloneData, mockStore } from './mockStore';
import { pushNotification } from './notificationService';

function assertAnnouncementFields(title, message) {
  const cleanTitle = (title || '').trim();
  const cleanMessage = (message || '').trim();
  if (!cleanTitle) throw new Error('Announcement title is required.');
  if (!cleanMessage) throw new Error('Announcement message is required.');
  return { cleanTitle, cleanMessage };
}

export async function getAnnouncements() {
  return cloneData(mockStore.announcements);
}

export async function createAnnouncement(
  {
    title,
    message,
    targetBrgy = null,
    authorId = null,
    authorRole = 'admin',
    authorName = 'Barangay Admin',
  },
  actorUser = null
) {
  if (actorUser && !['admin', 'collector'].includes(actorUser.role)) {
    throw new Error('Only admins or collectors can post updates.');
  }
  const { cleanTitle, cleanMessage } = assertAnnouncementFields(title, message);
  const normalizedTarget = targetBrgy && targetBrgy !== 'all' ? targetBrgy : null;

  const announcement = {
    id: mockStore.nextId.ann++,
    title: cleanTitle,
    message: cleanMessage,
    targetBrgy: normalizedTarget,
    authorId,
    authorRole,
    authorName,
    at: Date.now(),
  };
  mockStore.announcements.push(announcement);

  pushNotification({
    recipientRole: 'resident',
    targetBrgy: normalizedTarget,
    type: authorRole === 'collector' ? 'pickup' : 'announcement',
    title: cleanTitle,
    message: cleanMessage,
    navTab: 'home',
  });
  if (authorRole === 'admin') {
    pushNotification({
      recipientRole: 'collector',
      targetBrgy: normalizedTarget,
      type: 'announcement',
      title: cleanTitle,
      message: cleanMessage,
      navTab: 'updates',
    });
  }

  return cloneData(mockStore.announcements);
}

export async function updateAnnouncement(
  id,
  { title, message, targetBrgy = null },
  actorUser = null
) {
  const target = mockStore.announcements.find((a) => a.id === Number(id));
  if (!target) {
    throw new Error('Announcement not found.');
  }
  if (actorUser && actorUser.role === 'resident') {
    throw new Error('Permission denied.');
  }
  if (actorUser && actorUser.role !== 'admin' && target.authorId !== actorUser.id) {
    throw new Error('You can only edit your own updates.');
  }
  const { cleanTitle, cleanMessage } = assertAnnouncementFields(title, message);
  target.title = cleanTitle;
  target.message = cleanMessage;
  target.targetBrgy = targetBrgy && targetBrgy !== 'all' ? targetBrgy : null;
  return cloneData(mockStore.announcements);
}

export async function deleteAnnouncement(id, actorUser = null) {
  const target = mockStore.announcements.find((a) => a.id === Number(id));
  if (!target) {
    throw new Error('Announcement not found.');
  }
  if (actorUser && actorUser.role === 'resident') {
    throw new Error('Permission denied.');
  }
  if (actorUser && actorUser.role !== 'admin' && target.authorId !== actorUser.id) {
    throw new Error('You can only delete your own updates.');
  }
  mockStore.announcements = mockStore.announcements.filter((a) => a.id !== Number(id));
  return cloneData(mockStore.announcements);
}
