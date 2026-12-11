'use strict';
/* Login: naka-hash ang password (bcrypt) at ang session ay nasa HttpOnly cookie na may lagda (HMAC). */
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { query } = require('./db');
const { HttpError, parseCookies } = require('./http');

const COOKIE = 'cal_session';
const MAX_AGE = 7 * 24 * 3600; // 7 araw

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new HttpError(500, 'Server is not configured: set SESSION_SECRET (at least 16 characters).');
  }
  return 'dev-only-secret-not-for-production';
}

function hmac(body) {
  return crypto.createHmac('sha256', secret()).update(body).digest('base64url');
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return body + '.' + hmac(body);
}

function verify(token) {
  if (!token || token.indexOf('.') < 0) return null;
  const [body, sig] = token.split('.');
  const a = Buffer.from(sig || '');
  const b = Buffer.from(hmac(body));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!p.exp || p.exp < Date.now() / 1000) return null;
    return p;
  } catch (e) { return null; }
}

function isHttps(req) {
  return !!process.env.VERCEL || (req.headers['x-forwarded-proto'] || '').split(',')[0] === 'https';
}

function cookieHeader(req, token, maxAge) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}` + (isHttps(req) ? '; Secure' : '');
}

function sessionCookie(req, user) {
  const token = sign({ uid: user.id, pv: user.password_hash.slice(-10), exp: Math.floor(Date.now() / 1000) + MAX_AGE });
  return cookieHeader(req, token, MAX_AGE);
}

function clearCookie(req) {
  return cookieHeader(req, '', 0);
}

const USER_COLS = `id, username, name, surname, role, admin_type AS "adminType", brgy, address, email, phone, (google_sub IS NOT NULL) AS "hasGoogle", avatar_id AS "avatarId",
  (extract(epoch from created_at)*1000)::float8 AS "joinedAt"`;

async function currentUser(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  const p = verify(token);
  if (!p) return null;
  const rows = await query(`SELECT ${USER_COLS}, password_hash FROM users WHERE id = $1`, [p.uid]);
  const u = rows[0];
  if (!u || u.password_hash.slice(-10) !== p.pv) return null; // nagbago na ang password -> luma na ang session
  delete u.password_hash;
  return u;
}

const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);
const hashPassword = (pw) => bcrypt.hash(pw, 10);
const checkPassword = (pw, hash) => bcrypt.compare(pw, hash);

module.exports = { DUMMY_HASH, USER_COLS, sessionCookie, clearCookie, currentUser, hashPassword, checkPassword };
