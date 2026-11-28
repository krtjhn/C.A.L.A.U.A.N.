export function validateFullName(name) {
  const clean = (name || '').trim();
  if (!clean) {
    throw new Error('Full name is required.');
  }
  return clean;
}

export function validateUsername(username) {
  const clean = (username || '').trim();
  if (!clean) {
    throw new Error('Username is required.');
  }
  if (/\s/.test(clean)) {
    throw new Error('Username cannot contain spaces.');
  }
  return clean;
}

export function validatePassword(password, label = 'Password') {
  if (!password || password.trim().length < 4) {
    throw new Error(`${label} must be at least 4 characters (not just spaces).`);
  }
  return password;
}

export function normalizeContact(rawContact) {
  const clean = (rawContact || '').trim();
  if (!clean) return '';
  if (clean.includes('@')) {
    return clean.toLowerCase();
  }
  return clean.replace(/[\s()-]/g, '');
}

export function validateContact(contact, required = true) {
  const clean = (contact || '').trim();
  if (!clean) {
    if (required) {
      throw new Error('Email or PH mobile number is required.');
    }
    return '';
  }
  const normalized = normalizeContact(clean);
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
  const isPhMobile = /^(\+?63|0)9\d{9}$/.test(normalized);
  if (!isEmail && !isPhMobile) {
    throw new Error('Enter a valid email address or PH mobile number (e.g. 09171234567).');
  }
  return normalized;
}
