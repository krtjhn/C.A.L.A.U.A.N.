'use strict';
/* Lahat ng API route ng C.A.L.A.U.A.N. ay nandito.
   Ang isang function lang (api/[...path].js) ang tumatanggap ng lahat ng /api/... na request. */
const { query } = require('./db');
const { ensureReady, todayManila } = require('./schema');
const auth = require('./auth');
const { HttpError, send, sendBuffer, readBody } = require('./http');
const { saveImage, deleteImages, getImage } = require('./images');

const PROBLEMS = ['Truck did not come', 'Garbage pile-up', 'Missed pickup', 'Other'];
const STATUSES = ['Sent', 'Being checked', 'Fixed'];
const ROLES = ['resident', 'collector', 'admin'];

/* ---------- Validation ---------- */
function text(v, label, { min = 0, max = 200 } = {}) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < min) throw new HttpError(400, min <= 1 ? `${label} is required.` : `${label} must be at least ${min} characters.`);
  if (s.length > max) throw new HttpError(400, `${label} must be at most ${max} characters.`);
  return s;
}
function username(v) {
  const s = text(v, 'Username', { min: 3, max: 30 });
  if (!/^[A-Za-z0-9_.-]+$/.test(s)) throw new HttpError(400, 'Username can only use letters, numbers, dot, dash and underscore.');
  return s.toLowerCase();
}
function password(v, label = 'Password') {
  if (typeof v !== 'string' || v.length < 6) throw new HttpError(400, `${label} must be at least 6 characters.`);
  if (v.length > 100) throw new HttpError(400, `${label} is too long.`);
  return v;
}
function phone(v, { required = false } = {}) {
  const raw = typeof v === 'string' ? v.replace(/[\s-]/g, '') : '';
  if (!raw) { if (required) throw new HttpError(400, 'Mobile number is required.'); return null; }
  const m = /^(?:0|\+?63)(9\d{9})$/.exec(raw);
  if (!m) throw new HttpError(400, 'Enter a valid mobile number, like 09123456789.');
  return '0' + m[1];
}
function email(v, { required = false } = {}) {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (!s) { if (required) throw new HttpError(400, 'Email is required.'); return null; }
  if (s.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new HttpError(400, 'Enter a valid email address.');
  return s;
}
async function checkBarangay(id) {
  const rows = await query('SELECT brgy FROM schedules WHERE brgy = $1', [id]);
  if (!rows[0]) throw new HttpError(400, 'Please choose a valid barangay.');
  return id;
}
const parseDays = (s) => (s ? s.split(',').map(Number) : []);
const toInt = (v) => { const n = Number(v); if (!Number.isInteger(n)) throw new HttpError(404, 'Not found'); return n; };
const likeEscape = (s) => s.replace(/[\\%_]/g, '\\$&');

const REPORT_SELECT = `SELECT r.id, r.user_id AS "userId", u.name AS "userName", u.avatar_id AS "userAvatar", u.phone AS "userPhone",
  r.brgy, r.dest, r.forwarded, r.type, r.location, r.details, r.status, r.photo_id AS "photoId",
  (extract(epoch from r.created_at)*1000)::float8 AS at
  FROM reports r JOIN users u ON u.id = r.user_id`;

/* ---------- Route table ---------- */
const routes = [];
function add(method, pattern, opts, fn) {
  routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '/?$'), opts, fn });
}
const PUBLIC = { auth: false };
const ANY = { auth: true };
const only = (...roles) => ({ auth: true, roles });
/* Mga uri ng admin: super (hard-coded `admin`), municipal, management (Collector Management), barangay */
const staff = (...types) => ({ auth: true, roles: ['admin'], types });
const AREA_RE = /^[a-z0-9]+$/;

/* ----- Public ----- */
add('GET', '/health', PUBLIC, async ({ res }) => {
  await query('SELECT 1');
  send(res, 200, { ok: true });
});
add('GET', '/config', PUBLIC, async ({ res }) => send(res, 200, { demo: process.env.SEED_DEMO === '1', barangays: (await query('SELECT brgy AS id, name FROM schedules ORDER BY name')) }));


// Pangalan: puwedeng firstName + surname (bago) o iisang "name" (luma/Google). Laging may "name" at "surname" ang lalabas.
function nameParts(body) {
  const clean = (v) => String(v == null ? '' : v).trim().replace(/\s+/g, ' ');
  let first = clean(body.firstName), sur = clean(body.surname);
  if (first || sur) {
    first = text(first, 'First name', { min: 1, max: 30 });
    sur = text(sur, 'Surname', { min: 1, max: 30 });
  } else {
    const full = text(body.name, 'Name', { min: 2, max: 50 });
    const i = full.lastIndexOf(' ');
    first = i > 0 ? full.slice(0, i) : full; sur = i > 0 ? full.slice(i + 1) : '';
  }
  return { name: `${first} ${sur}`.trim().slice(0, 60), surname: sur };
}

add('GET', '/me', PUBLIC, async ({ res, user }) => send(res, 200, { user: user || null }));

add('POST', '/auth/register', PUBLIC, async ({ req, res, body }) => {
  const { name, surname } = nameParts(body);
  const un = username(body.username);
  const pw = password(body.password);
  const brgy = await checkBarangay(body.brgy);
  const mobile = phone(body.phone, { required: true });
  const mail = email(body.email);
  if ((await query('SELECT 1 FROM users WHERE lower(username) = $1', [un]))[0]) throw new HttpError(409, 'That username is already taken.');
  if (mail && (await query('SELECT 1 FROM users WHERE lower(email) = $1', [mail]))[0]) throw new HttpError(409, 'That email is already used by another account.');
  if ((await query('SELECT 1 FROM users WHERE phone = $1', [mobile]))[0]) throw new HttpError(409, 'That mobile number is already used by another account.');
  let row;
  try {
    row = (await query(
      `INSERT INTO users (username, password_hash, name, surname, role, brgy, phone, email) VALUES ($1,$2,$3,$4,'resident',$5,$6,$7)
       RETURNING id, password_hash`, [un, await auth.hashPassword(pw), name, surname, brgy, mobile, mail]))[0];
  } catch (e) {
    if (e.code === '23505') throw new HttpError(409, 'That username or email is already taken.');
    throw e;
  }
  send(res, 201, { ok: true, username: un }); // hindi muna naka-login: kailangang mag-log in pagkatapos mag-register
});

add('POST', '/auth/login', PUBLIC, async ({ req, res, body }) => {
  const un = text(body.username, 'Username', { min: 1, max: 60 }).toLowerCase();
  const pw = typeof body.password === 'string' ? body.password : '';
  const att = (await query(
    'SELECT fails, extract(epoch from now() - last_at)::float8 AS age FROM login_attempts WHERE username = $1', [un]))[0];
  if (att && att.fails >= 8 && att.age < 900) {
    throw new HttpError(429, 'Too many failed attempts. Please try again in a few minutes.');
  }
  const row = (await query('SELECT id, password_hash FROM users WHERE lower(username) = $1', [un]))[0];
  let ok = false;
  if (row) ok = await auth.checkPassword(pw, row.password_hash);
  else await auth.checkPassword(pw, auth.DUMMY_HASH); // pantay na oras kahit walang ganoong user
  if (!ok) {
    await query(
      `INSERT INTO login_attempts (username, fails, last_at) VALUES ($1, 1, now())
       ON CONFLICT (username) DO UPDATE SET
         fails = CASE WHEN extract(epoch from now() - login_attempts.last_at) > 900 THEN 1 ELSE login_attempts.fails + 1 END,
         last_at = now()`, [un]);
    throw new HttpError(401, 'Wrong username or password.');
  }
  await query('DELETE FROM login_attempts WHERE username = $1', [un]);
  const user = (await query(`SELECT ${auth.USER_COLS} FROM users WHERE id = $1`, [row.id]))[0];
  // Hiwalay ang login ng Resident / Collector / Admin: dapat tugma ang pinili sa role ng account
  if (body.role && ['resident', 'collector', 'admin'].includes(body.role) && user.role !== body.role) {
    const label = { resident: 'a Resident', collector: 'a Collector', admin: 'an Admin' }[body.role];
    throw new HttpError(403, `This account is not ${label}. Please choose the correct role above.`);
  }
  send(res, 200, { user }, { 'Set-Cookie': auth.sessionCookie(req, row) });
});

add('POST', '/auth/logout', PUBLIC, async ({ req, res }) => send(res, 200, { ok: true }, { 'Set-Cookie': auth.clearCookie(req) }));

/* ----- Para sa lahat ng naka-login ----- */
add('GET', '/bootstrap', ANY, async ({ res, user }) => {
  const schedules = (await query('SELECT brgy AS id, name, days, time FROM schedules ORDER BY name'))
    .map((s) => ({ id: s.id, name: s.name, days: parseDays(s.days), time: s.time }));
  const at = user.role === 'admin' ? user.adminType : null;
  // Anunsyo: lahat ng "buong bayan" + sa area ng user (admin ng bayan/management: lahat)
  let annWhere = 'brgy IS NULL', annArgs = [];
  if (user.role === 'resident' && user.brgy) { annWhere = 'brgy IS NULL OR brgy = $1'; annArgs = [user.brgy]; }
  else if (at === 'barangay') { annWhere = 'brgy IS NULL OR brgy = $1'; annArgs = [user.brgy]; }
  else if (at === 'super' || at === 'municipal' || at === 'management') annWhere = 'true';
  else if (user.role === 'collector') annWhere = "brgy IS NULL OR brgy IN (SELECT brgy FROM collector_areas WHERE collector_id = $1)", annArgs = [user.id];
  const announcements = await query(
    `SELECT id, title, message, brgy, (extract(epoch from created_at)*1000)::float8 AS at FROM announcements WHERE ${annWhere} ORDER BY created_at DESC LIMIT 30`, annArgs);
  const today = todayManila();
  let reports;
  if (user.role === 'resident') reports = await query(`${REPORT_SELECT} WHERE r.user_id = $1 ORDER BY r.created_at DESC LIMIT 200`, [user.id]);
  /* Privacy: ang report na pinadala sa Barangay Admin ay si Barangay Admin lang (at ang resident) ang makakakita.
     Municipal Admin = reports na ipinadala sa kanya + galing sa Barangay Admins. Collector Management = galing sa Barangay Admins. Collectors = ang mga ipinasa (forward) ng Barangay Admin. */
  else if (user.role === 'collector') reports = await query(`${REPORT_SELECT} WHERE r.forwarded = true ORDER BY r.created_at DESC LIMIT 200`); // ipinasa lang ni Barangay Admin
  else if (at === 'barangay') reports = await query(`${REPORT_SELECT} WHERE (r.dest = 'barangay' AND r.brgy = $1) OR r.user_id = $2 ORDER BY r.created_at DESC LIMIT 300`, [user.brgy, user.id]);
  else if (at === 'management') reports = await query(`${REPORT_SELECT} WHERE r.dest = 'management' ORDER BY r.created_at DESC LIMIT 300`);
  else reports = await query(`${REPORT_SELECT} WHERE r.dest IN ('municipal','management') ORDER BY r.created_at DESC LIMIT 300`);
  // Schedule ng mga collector (anong barangay sila sa anong araw)
  let collectorAreas = [];
  if (user.role === 'collector') collectorAreas = await query('SELECT collector_id AS "collectorId", day, brgy FROM collector_areas WHERE collector_id = $1 ORDER BY day', [user.id]);
  else if (at === 'super' || at === 'management') collectorAreas = await query('SELECT collector_id AS "collectorId", day, brgy FROM collector_areas ORDER BY collector_id, day');
  send(res, 200, { user, today, schedules, announcements, reports, collectorAreas });
});

add('GET', '/images/:id', ANY, async ({ res, params, user }) => {
  const imageId = toInt(params.id);
  const rep = (await query('SELECT user_id, brgy, dest, forwarded FROM reports WHERE photo_id = $1 LIMIT 1', [imageId]))[0];
  if (rep) {
    const at = user.role === 'admin' ? user.adminType : null;
    const allowed = rep.user_id === user.id ||
      (user.role === 'collector' ? rep.forwarded
        : at === 'barangay' ? rep.dest === 'barangay' && rep.brgy === user.brgy
        : at === 'management' ? rep.dest === 'management'
        : user.role === 'admin' && (rep.dest === 'municipal' || rep.dest === 'management'));
    if (!allowed) throw new HttpError(403, 'You do not have access to view this photo.');
  }
  const img = await getImage(imageId);
  if (!img) throw new HttpError(404, 'Not found');
  sendBuffer(res, 200, img.buf, { 'Content-Type': img.mime, 'Cache-Control': 'private, max-age=31536000, immutable' });
});

add('PUT', '/profile', ANY, async ({ req, res, body, user }) => {
  const { name, surname } = nameParts(body);
  const address = text(body.address || '', 'Address', { max: 80 });
  const mobile = body.phone !== undefined ? phone(body.phone) : user.phone;
  const mail = body.email !== undefined ? email(body.email) : user.email;
  if (mail && mail !== user.email && (await query('SELECT 1 FROM users WHERE lower(email) = $1 AND id <> $2', [mail, user.id]))[0]) throw new HttpError(409, 'That email is already used by another account.');
  if (mobile && mobile !== user.phone && (await query('SELECT 1 FROM users WHERE phone = $1 AND id <> $2', [mobile, user.id]))[0]) throw new HttpError(409, 'That mobile number is already used by another account.');
  let brgy = user.brgy;
  if (user.role === 'resident' && body.brgy !== undefined) brgy = await checkBarangay(body.brgy);

  const old = (await query('SELECT password_hash, avatar_id FROM users WHERE id = $1', [user.id]))[0];
  let hash = old.password_hash;
  if (body.newPassword) {
    if (!(await auth.checkPassword(String(body.currentPassword || ''), old.password_hash))) {
      throw new HttpError(400, 'Your current password is not correct.');
    }
    hash = await auth.hashPassword(password(body.newPassword, 'New password'));
  }
  let avatarId = old.avatar_id;
  const dropIds = [];
  if (body.avatar) { avatarId = await saveImage(body.avatar, 'avatar'); if (old.avatar_id) dropIds.push(old.avatar_id); }
  else if (body.removeAvatar) { avatarId = null; if (old.avatar_id) dropIds.push(old.avatar_id); }

  await query('UPDATE users SET name=$1, address=$2, brgy=$3, avatar_id=$4, password_hash=$5, phone=$6, email=$7, surname=$9 WHERE id=$8',
    [name, address, brgy, avatarId, hash, mobile, mail, user.id, surname]);
  await deleteImages(dropIds);
  const row = (await query(`SELECT ${auth.USER_COLS}, password_hash FROM users WHERE id = $1`, [user.id]))[0];
  const headers = hash !== old.password_hash ? { 'Set-Cookie': auth.sessionCookie(req, row) } : undefined;
  delete row.password_hash;
  send(res, 200, { user: row }, headers);
});

/* ----- Resident ----- */
add('POST', '/reports', { auth: true, roles: ['resident', 'admin'], types: ['barangay'] }, async ({ res, body, user }) => {
  const type = body.type;
  if (!PROBLEMS.includes(type)) throw new HttpError(400, 'Please choose what happened.');
  // Resident: pipili kung sa Barangay Admin niya o sa Municipal Admin. Barangay Admin: sa Collector Management at Municipal Admin lang.
  const isAdmin = user.role === 'admin';
  const brgy = isAdmin || user.brgy ? user.brgy : await checkBarangay(body.brgy); // laging barangay ng nag-report
  const dest = isAdmin ? 'management' : body.dest === 'municipal' ? 'municipal' : 'barangay';
  const location = text(body.location || '', 'Exact location', { min: 3, max: 80 });
  const details = text(body.details || '', 'Details', { max: 300 });
  const photoId = body.photo ? await saveImage(body.photo, 'photo') : null;
  const id = (await query(
    `INSERT INTO reports (user_id, brgy, dest, type, location, details, photo_id) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [user.id, brgy, dest, type, location, details, photoId]))[0].id;
  const report = (await query(`${REPORT_SELECT} WHERE r.id = $1`, [id]))[0];
  send(res, 201, { report });
});

/* ----- Collector at Admin ----- */
/* Ipasa ni Barangay Admin ang report ng barangay niya sa mga collector (o bawiin) */
add('PUT', '/reports/:id/forward', staff('barangay'), async ({ res, params, body, user }) => {
  const r = (await query('SELECT id, brgy, dest FROM reports WHERE id = $1', [toInt(params.id)]))[0];
  if (!r || r.dest !== 'barangay' || r.brgy !== user.brgy) throw new HttpError(403, 'You can only forward reports sent to your barangay.');
  await query('UPDATE reports SET forwarded = $1 WHERE id = $2', [body.forwarded !== false, r.id]);
  send(res, 200, { ok: true });
});
add('PATCH', '/reports/:id', { auth: true, roles: ['admin', 'collector'], types: ['super', 'municipal', 'barangay', 'management'] }, async ({ res, params, body, user }) => {
  if (!STATUSES.includes(body.status)) throw new HttpError(400, 'Invalid status.');
  const r = (await query('SELECT id, brgy, dest, forwarded FROM reports WHERE id = $1', [toInt(params.id)]))[0];
  if (!r) throw new HttpError(404, 'Report not found.');
  const at = user.role === 'admin' ? user.adminType : null;
  const okAccess = user.role === 'collector' ? r.forwarded
    : at === 'barangay' ? r.dest === 'barangay' && r.brgy === user.brgy
    : at === 'management' ? r.dest === 'management'
    : r.dest === 'municipal' || r.dest === 'management';
  if (!okAccess) {
    throw new HttpError(403, 'You do not have access to do that.');
  }
  await query('UPDATE reports SET status = $1 WHERE id = $2', [body.status, r.id]);
  send(res, 200, { ok: true });
});

/* ----- Admin ----- */
add('PUT', '/schedules/:id', staff('super', 'municipal'), async ({ res, params, body }) => {
  const brgy = await checkBarangay(params.id);
  const days = Array.isArray(body.days) ? [...new Set(body.days.map(Number))] : null;
  if (!days || days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) throw new HttpError(400, 'Invalid days.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.time || '')) throw new HttpError(400, 'Invalid time.');
  const order = [1, 2, 3, 4, 5, 6, 0];
  days.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  await query('UPDATE schedules SET days = $1, time = $2 WHERE brgy = $3', [days.join(','), body.time, brgy]);
  send(res, 200, { ok: true });
});

add('POST', '/announcements', staff('super', 'municipal', 'barangay'), async ({ res, body, user }) => {
  const title = text(body.title, 'Title', { min: 1, max: 60 });
  const message = text(body.message, 'Message', { min: 1, max: 300 });
  // Barangay Admin: sa sarili niyang area lang. Municipal/Admin: buong bayan o piling barangay.
  const brgy = user.adminType === 'barangay' ? user.brgy : (body.brgy ? await checkBarangay(body.brgy) : null);
  await query('INSERT INTO announcements (title, message, brgy, posted_by) VALUES ($1,$2,$3,$4)', [title, message, brgy, user.id]);
  send(res, 201, { ok: true });
});

add('DELETE', '/announcements/:id', staff('super', 'municipal', 'barangay'), async ({ res, params, user }) => {
  const id = toInt(params.id);
  if (user.adminType === 'barangay') {
    const a = (await query('SELECT brgy FROM announcements WHERE id = $1', [id]))[0];
    if (!a || a.brgy !== user.brgy) throw new HttpError(403, 'You can only remove announcements for your own barangay.');
  }
  await query('DELETE FROM announcements WHERE id = $1', [id]);
  send(res, 200, { ok: true });
});

add('GET', '/users', staff('super', 'municipal', 'management', 'barangay'), async ({ res, query: q, user }) => {
  const term = (q.q || '').trim().slice(0, 50);
  const role = ROLES.includes(q.role) ? q.role : 'all';
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 50, 1), 100);
  const contains = `%${likeEscape(term.toLowerCase())}%`;
  const prefix = `${likeEscape(term.toLowerCase())}%`;
  // Ano ang puwedeng makita: Collector Management = collectors; Barangay Admin = residents ng barangay niya; iba = lahat
  const scope = user.adminType === 'management' ? "AND role = 'collector'"
    : user.adminType === 'barangay' && AREA_RE.test(user.brgy || '') ? `AND role = 'resident' AND brgy = '${user.brgy}'` : '';
  const where = `($1 = '' OR lower(name) LIKE $2 OR lower(username) LIKE $2 OR lower(coalesce(email,'')) LIKE $2 OR coalesce(phone,'') LIKE $2) AND ($3 = 'all' OR role = $3) ${scope}`;
  const SURNAME = "lower(coalesce(nullif(surname, ''), regexp_replace(trim(name), '^.*\\s', '')))";
  const orderBy = ({
    surname: `${SURNAME} ASC, lower(name) ASC`,
    surname_desc: `${SURNAME} DESC, lower(name) DESC`,
    name: 'lower(name) ASC',
    newest: 'id DESC',
  })[q.sort] || "(lower(name) LIKE $4 OR lower(username) LIKE $4) DESC, lower(name) ASC";
  const users = await query(
    `SELECT ${auth.USER_COLS} FROM users WHERE ${where}
     ORDER BY ${orderBy}, (lower(username) LIKE $4) DESC LIMIT $5`,
    [term, contains, role, prefix, limit]);
  const total = (await query(`SELECT count(*)::int AS n FROM users WHERE ${where}`, [term, contains, role]))[0].n;
  send(res, 200, { users, total });
});

add('POST', '/users', staff('super', 'management'), async ({ res, body, user }) => {
  const { name, surname } = nameParts(body);
  const un = username(body.username);
  const pw = password(body.password);
  let role = ROLES.includes(body.role) ? body.role : 'collector';
  if (user.adminType === 'management') role = 'collector'; // Collector Management: collectors lang
  const brgy = role === 'resident' ? await checkBarangay(body.brgy) : null;
  if ((await query('SELECT 1 FROM users WHERE lower(username) = $1', [un]))[0]) throw new HttpError(409, 'That username is already taken.');
  const mobile = phone(body.phone), mail = email(body.email);
  if (mail && (await query('SELECT 1 FROM users WHERE lower(email) = $1', [mail]))[0]) throw new HttpError(409, 'That email is already used by another account.');
  if (mobile && (await query('SELECT 1 FROM users WHERE phone = $1', [mobile]))[0]) throw new HttpError(409, 'That mobile number is already used by another account.');
  await query('INSERT INTO users (username, password_hash, name, surname, role, brgy, phone, email, admin_type) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [un, await auth.hashPassword(pw), name, surname, role, brgy, mobile, mail, role === 'admin' ? 'super' : null]);
  send(res, 201, { ok: true });
});

/* Reset ng password ng admin para sa residenteng walang email: Admin = kahit sino, Municipal = residents, Barangay Admin = residents ng barangay niya */
add('PUT', '/users/:id/password', staff('super', 'barangay', 'management'), async ({ res, params, body, user }) => {
  const id = toInt(params.id);
  const pw = password(body.password, 'New password');
  const t = (await query('SELECT id, role, brgy FROM users WHERE id = $1', [id]))[0];
  if (!t) throw new HttpError(404, 'User not found.');
  if (user.adminType !== 'super') {
    if (user.adminType === 'management' ? t.role !== 'collector' : t.role !== 'resident') throw new HttpError(403, user.adminType === 'management' ? 'You can only reset the password of a collector.' : 'You can only reset the password of a resident.');
    if (user.adminType === 'barangay' && t.brgy !== user.brgy) throw new HttpError(403, 'This resident is not in your barangay.');
  }
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [await auth.hashPassword(pw), id]);
  send(res, 200, { ok: true });
});

/* ----- Feedback para sa collector ----- */
const FB_SELECT = `SELECT f.id, f.collector_id AS "collectorId", c.name AS "collectorName", f.rating, f.comment, f.anonymous,
  f.resident_id AS "residentId", r.name AS "residentName", r.avatar_id AS "residentAvatar",
  (extract(epoch from f.created_at)*1000)::float8 AS at
  FROM feedback f JOIN users c ON c.id = f.collector_id JOIN users r ON r.id = f.resident_id`;
const summarize = (rows) => { const n = rows.length; return { count: n, avg: n ? Math.round(rows.reduce((a, x) => a + x.rating, 0) / n * 10) / 10 : 0 }; };

/* Isa lang ang puwedeng i-rate ng residente: ang buong Collector Management (hindi per-tao) */
const RATEABLE = "(u.role = 'admin' AND u.admin_type = 'management')";
const FB_TEAM = "c.role = 'admin' AND c.admin_type = 'management'";
/* ----- Schedule ng mga collector: anong barangay sila sa anong araw ----- */
add('PUT', '/collector-areas/:id', staff('super', 'management'), async ({ res, params, body }) => {
  const id = toInt(params.id);
  const c = (await query("SELECT id FROM users WHERE id = $1 AND role = 'collector'", [id]))[0];
  if (!c) throw new HttpError(404, 'Collector not found.');
  const areas = Array.isArray(body.areas) ? body.areas : null;
  if (!areas || areas.length > 200) throw new HttpError(400, 'Invalid schedule.');
  const clean = [];
  for (const a of areas) {
    const day = Number(a && a.day);
    if (!Number.isInteger(day) || day < 0 || day > 6) throw new HttpError(400, 'Invalid day.');
    const brgy = await checkBarangay(a.brgy);
    if (!clean.some((x) => x.day === day && x.brgy === brgy)) clean.push({ day, brgy });
  }
  await query('DELETE FROM collector_areas WHERE collector_id = $1', [id]);
  for (const a of clean) await query('INSERT INTO collector_areas (collector_id, day, brgy) VALUES ($1,$2,$3)', [id, a.day, a.brgy]);
  send(res, 200, { ok: true });
});

add('GET', '/feedback', ANY, async ({ res, user }) => {
  if (user.role === 'resident') {
    const collectors = await query(`SELECT u.id, u.name, u.role, u.avatar_id AS "avatarId", coalesce(round(avg(f.rating)::numeric,1),0)::float8 AS avg, count(f.id)::int AS count
      FROM users u LEFT JOIN feedback f ON f.collector_id = u.id WHERE ${RATEABLE} GROUP BY u.id ORDER BY u.name`);
    const mine = (await query(`${FB_SELECT} WHERE f.resident_id = $1 ORDER BY f.created_at DESC LIMIT 50`, [user.id]))
      .map(({ residentId, residentName, residentAvatar, ...x }) => x);
    return send(res, 200, { collectors, mine });
  }
  const at = user.role === 'admin' ? user.adminType : null;
  if (user.role === 'collector') {
    const rows = await query(`${FB_SELECT} WHERE ${FB_TEAM} ORDER BY f.created_at DESC LIMIT 100`);
    const dist = [0, 0, 0, 0, 0]; rows.forEach((x) => { dist[x.rating - 1]++; });
    return send(res, 200, { summary: { ...summarize(rows), dist },
      items: rows.map((x) => ({ id: x.id, rating: x.rating, comment: x.comment, at: x.at, anonymous: x.anonymous,
        residentName: x.anonymous ? null : x.residentName, residentAvatar: x.anonymous ? null : x.residentAvatar })) });
  }
  if (at === 'barangay') return send(res, 200, { collectors: [], items: [] }); // walang rating ang Barangay Admin
  const rows = await query(`${FB_SELECT} WHERE ${FB_TEAM} ORDER BY f.created_at DESC LIMIT 200`);
  const collectors = (await query(`SELECT u.id, u.name, u.role, u.avatar_id AS "avatarId" FROM users u WHERE ${RATEABLE} ORDER BY u.name`))
    .map((c) => ({ ...c, ...summarize(rows.filter((x) => x.collectorId === c.id)) }));
  /* Anonymous ang anonymous: ang Municipal Admin lang ang nakakakita kung sino ito */
  const items = at === 'super' ? rows : rows.map((x) => x.anonymous ? { ...x, residentId: null, residentName: null, residentAvatar: null } : x);
  send(res, 200, { collectors, items });
});

add('POST', '/feedback', only('resident'), async ({ res, body, user }) => {
  const collectorId = toInt(body.collectorId);
  const c = (await query(`SELECT u.id FROM users u WHERE u.id = $1 AND ${RATEABLE}`, [collectorId]))[0];
  if (!c) throw new HttpError(400, 'Please choose the Collector Management.');
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, 'Please choose 1 to 5 stars.');
  const comment = text(body.comment || '', 'Comment', { max: 300 });
  const dup = (await query("SELECT 1 FROM feedback WHERE resident_id = $1 AND collector_id = $2 AND created_at > now() - interval '1 day'", [user.id, collectorId]))[0];
  if (dup) throw new HttpError(429, 'You already sent feedback to the Collector Management today. Please try again tomorrow.');
  await query('INSERT INTO feedback (collector_id, resident_id, rating, comment, anonymous) VALUES ($1,$2,$3,$4,$5)', [collectorId, user.id, rating, comment, !!body.anonymous]);
  send(res, 201, { ok: true });
});

add('DELETE', '/feedback/:id', staff('super'), async ({ res, params }) => {
  await query('DELETE FROM feedback WHERE id = $1', [toInt(params.id)]);
  send(res, 200, { ok: true });
});

add('DELETE', '/users/:id', staff('super', 'management'), async ({ res, params, user }) => {
  const id = toInt(params.id);
  if (id === user.id) throw new HttpError(400, 'You cannot remove your own account.');
  const row = (await query('SELECT avatar_id, role, admin_type FROM users WHERE id = $1', [id]))[0];
  if (!row) throw new HttpError(404, 'User not found.');
  if (row.role === 'admin' && row.admin_type !== 'super') throw new HttpError(403, 'Hard-coded admin accounts cannot be removed.');
  if (user.adminType === 'management' && row.role !== 'collector') throw new HttpError(403, 'You can only remove collectors.');
  const photos = (await query('SELECT photo_id FROM reports WHERE user_id = $1 AND photo_id IS NOT NULL', [id])).map((r) => r.photo_id);
  await query('DELETE FROM users WHERE id = $1', [id]);
  await deleteImages([row.avatar_id, ...photos]);
  send(res, 200, { ok: true });
});

/* ---------- Main entry ---------- */
async function route(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let path = url.pathname.startsWith('/api') ? url.pathname.slice(4) : url.pathname;
  // Kung ni-rewrite ng Vercel ang URL, nasa ?__p= ang tunay na path
  let rewritten = url.searchParams.get('__p') || (req.query && req.query.__p);
  if (Array.isArray(rewritten)) rewritten = rewritten.join('/');
  if ((path === '' || path === '/') && rewritten) path = '/' + rewritten;
  url.searchParams.delete('__p');
  const method = req.method.toUpperCase();

  if (method === 'OPTIONS') { res.statusCode = 204; return res.end(); }

  let found = null;
  let params = {};
  for (const r of routes) {
    if (r.method !== method) continue;
    const m = r.re.exec(path);
    if (m) { found = r; params = m.groups || {}; break; }
  }
  if (!found) throw new HttpError(404, 'Not found');

  if (method !== 'GET' && !/application\/json/i.test(req.headers['content-type'] || '')) {
    throw new HttpError(415, 'Content-Type must be application/json');
  }
  await ensureReady();
  const user = await auth.currentUser(req);
  if (found.opts.auth) {
    if (!user) throw new HttpError(401, 'Please log in.');
    if (found.opts.roles && !found.opts.roles.includes(user.role)) throw new HttpError(403, 'You do not have access to do that.');
    if (user.role === 'admin' && found.opts.types && !found.opts.types.includes(user.adminType)) throw new HttpError(403, 'You do not have access to do that.');
  }
  const body = method === 'GET' ? {} : await readBody(req);
  await found.fn({ req, res, params, query: Object.fromEntries(url.searchParams), body, user });
}

async function handler(req, res) {
  try {
    await route(req, res);
  } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(e);
    if (!res.headersSent) {
      send(res, status, { error: status >= 500 && !(e instanceof HttpError) ? 'Server error. Please try again.' : e.message });
    }
  }
}

module.exports = { handler };
