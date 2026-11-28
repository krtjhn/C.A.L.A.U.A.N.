import {
  validateContact,
  validateFullName,
  validatePassword,
  validateUsername,
} from '../utils/validation';
import { mockStore, sanitizeUser } from './mockStore';

function hasAnotherActiveAdmin(excludeUserId) {
  return mockStore.users.some(
    (u) => u.id !== Number(excludeUserId) && u.role === 'admin' && u.active !== false
  );
}

export async function getUsers() {
  return mockStore.users.map(sanitizeUser);
}

export async function updateProfile(
  userId,
  { name, brgy, contact, currentPassword, newPassword }
) {
  const target = mockStore.users.find((u) => u.id === userId);
  if (!target) {
    throw new Error('User not found.');
  }
  if (newPassword !== undefined && newPassword !== '') {
    if (currentPassword !== target.password) {
      throw new Error('Current password is incorrect.');
    }
    validatePassword(newPassword, 'New password');
    target.password = newPassword;
  }
  if (name !== undefined) {
    target.name = validateFullName(name);
  }
  if (contact !== undefined) {
    target.contact = validateContact(contact, false);
  }
  if (brgy !== undefined && target.role === 'resident') {
    if (!mockStore.schedules.some((s) => s.id === brgy)) {
      throw new Error('Please select a valid barangay.');
    }
    target.brgy = brgy;
  }
  return {
    user: sanitizeUser(target),
    users: mockStore.users.map(sanitizeUser),
  };
}

export async function addUser(
  {
    name,
    username,
    password,
    contact = '',
    role = 'collector',
    brgy = null,
    assignedBrgys = [],
  },
  actorUser = null
) {
  if (actorUser && actorUser.role !== 'admin') {
    throw new Error('Only admins can create accounts.');
  }
  const cleanName = validateFullName(name);
  const cleanUsername = validateUsername(username);
  validatePassword(password);
  const cleanContact = validateContact(contact, false);

  const exists = mockStore.users.some(
    (u) => u.username.toLowerCase() === cleanUsername.toLowerCase()
  );
  if (exists) {
    throw new Error('That username is already taken.');
  }

  mockStore.users.push({
    id: mockStore.nextId.user++,
    username: cleanUsername,
    password,
    name: cleanName,
    contact: cleanContact,
    contactVerified: Boolean(cleanContact),
    role,
    brgy: role === 'resident' ? brgy : null,
    assignedBrgys: role === 'collector' ? [...assignedBrgys] : [],
    active: true,
  });
  return mockStore.users.map(sanitizeUser);
}

export async function updateUser(
  userId,
  { name, role, brgy, contact, assignedBrgys, active, newPassword },
  actorUser = null
) {
  if (actorUser && actorUser.role !== 'admin') {
    throw new Error('Only admins can update accounts.');
  }
  const target = mockStore.users.find((u) => u.id === Number(userId));
  if (!target) {
    throw new Error('User not found.');
  }

  const nextRole = role !== undefined ? role : target.role;
  const nextActive = active !== undefined ? Boolean(active) : target.active !== false;
  if (
    target.role === 'admin' &&
    (nextRole !== 'admin' || !nextActive) &&
    !hasAnotherActiveAdmin(target.id)
  ) {
    throw new Error('At least one active Admin account must remain.');
  }

  if (newPassword !== undefined && newPassword !== '') {
    validatePassword(newPassword);
    target.password = newPassword;
  }
  if (name !== undefined) {
    target.name = validateFullName(name);
  }
  if (contact !== undefined) {
    target.contact = validateContact(contact, false);
  }
  if (role !== undefined) {
    target.role = role;
    if (role !== 'resident') target.brgy = null;
    if (role !== 'collector') target.assignedBrgys = [];
  }
  if (brgy !== undefined && target.role === 'resident') {
    target.brgy = brgy;
  }
  if (assignedBrgys !== undefined && target.role === 'collector') {
    target.assignedBrgys = [...assignedBrgys];
  }
  if (active !== undefined) {
    target.active = Boolean(active);
  }
  return {
    user: sanitizeUser(target),
    users: mockStore.users.map(sanitizeUser),
  };
}

export async function deleteUser(userId, actorUser = null) {
  if (actorUser && actorUser.role !== 'admin') {
    throw new Error('Only admins can delete accounts.');
  }
  const target = mockStore.users.find((u) => u.id === Number(userId));
  if (!target) {
    throw new Error('User not found.');
  }
  if (target.role === 'admin' && !hasAnotherActiveAdmin(target.id)) {
    throw new Error('At least one active Admin account must remain.');
  }
  mockStore.users = mockStore.users.filter((u) => u.id !== Number(userId));
  return mockStore.users.map(sanitizeUser);
}
