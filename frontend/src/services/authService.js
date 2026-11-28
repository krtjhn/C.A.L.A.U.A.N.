import {
  normalizeContact,
  validateContact,
  validateFullName,
  validatePassword,
  validateUsername,
} from '../utils/validation';
import { mockStore, sanitizeUser } from './mockStore';

function generateDemoOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function storeOtp(key, code, meta = {}) {
  mockStore.otpRequests[key] = {
    code,
    expiresAt: Date.now() + 10 * 60 * 1000,
    ...meta,
  };
}

function verifyOtp(key, codeInput) {
  const cleanCode = (codeInput || '').trim();
  const entry = mockStore.otpRequests[key];
  if (!entry) {
    throw new Error('Please request a verification code first.');
  }
  if (Date.now() > entry.expiresAt) {
    delete mockStore.otpRequests[key];
    throw new Error('Verification code expired. Please request a new one.');
  }
  if (entry.code !== cleanCode) {
    throw new Error('Incorrect verification code.');
  }
  delete mockStore.otpRequests[key];
}

export async function login(username, password) {
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanUsername || !password) {
    throw new Error('Username and password are required.');
  }
  const user = mockStore.users.find(
    (u) => u.username.toLowerCase() === cleanUsername && u.password === password
  );
  if (!user) {
    throw new Error('Wrong username or password.');
  }
  if (user.active === false) {
    throw new Error('Your account has been deactivated. Please contact the Barangay Admin.');
  }
  return sanitizeUser(user);
}

export async function sendRegisterOtp(contact) {
  const normalized = validateContact(contact, true);
  const code = generateDemoOtp();
  storeOtp(`register:${normalized}`, code, { contact: normalized });
  return { demoCode: code, contact: normalized };
}

export async function register({ name, username, password, brgy, contact, otpCode }) {
  const cleanName = validateFullName(name);
  const cleanUsername = validateUsername(username);
  validatePassword(password);
  const cleanContact = validateContact(contact, true);

  const exists = mockStore.users.some(
    (u) => u.username.toLowerCase() === cleanUsername.toLowerCase()
  );
  if (exists) {
    throw new Error('That username is already taken.');
  }
  const validBrgy = mockStore.schedules.some((s) => s.id === brgy);
  if (!validBrgy) {
    throw new Error('Please select a valid barangay.');
  }

  verifyOtp(`register:${cleanContact}`, otpCode);

  const newUser = {
    id: mockStore.nextId.user++,
    username: cleanUsername,
    password,
    name: cleanName,
    contact: cleanContact,
    contactVerified: true,
    role: 'resident',
    brgy,
    assignedBrgys: [],
    active: true,
  };
  mockStore.users.push(newUser);
  return sanitizeUser(newUser);
}

export async function requestPasswordReset({ username, contact }) {
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanUsername) {
    throw new Error('Please enter your username.');
  }
  const cleanContact = validateContact(contact, true);
  const target = mockStore.users.find(
    (u) =>
      u.username.toLowerCase() === cleanUsername &&
      normalizeContact(u.contact || '').toLowerCase() === cleanContact.toLowerCase()
  );
  if (!target) {
    throw new Error('No account matched that username and registered email/mobile.');
  }
  if (target.active === false) {
    throw new Error('This account is deactivated. Contact the Barangay Admin.');
  }
  const code = generateDemoOtp();
  storeOtp(`reset:${cleanUsername}`, code, { userId: target.id });
  return { demoCode: code, contact: cleanContact };
}

export async function resetPassword({ username, otpCode, newPassword }) {
  const cleanUsername = (username || '').trim().toLowerCase();
  validatePassword(newPassword, 'New password');
  verifyOtp(`reset:${cleanUsername}`, otpCode);
  const target = mockStore.users.find((u) => u.username.toLowerCase() === cleanUsername);
  if (!target) {
    throw new Error('Account not found.');
  }
  target.password = newPassword;
  return true;
}

export async function logout() {
  return null;
}
