'use strict';
/* Pagsubok ng API laban sa local Postgres (PGlite, nasa memory). Patakbuhin: npm test */
process.env.DEV_DB = 'memory';
process.env.SEED_DEMO = '1';
process.env.SESSION_SECRET = 'test-secret-test-secret-123';
const assert = require('assert');
const { createServer } = require('../dev-server');

let passed = 0;
function ok(name) { passed++; console.log('  ok  ' + name); }

const server = createServer();
let base;

function client() {
  let cookie = '';
  return async function call(method, path, body, opts = {}) {
    const headers = {};
    if (body !== undefined || method !== 'GET') headers['Content-Type'] = opts.contentType || 'application/json';
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + '/api' + path, { method, headers, body: body !== undefined ? (opts.raw ? body : JSON.stringify(body)) : (method !== 'GET' ? '{}' : undefined) });
    const sc = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (sc.length) { const c = sc[0].split(';')[0]; cookie = c.endsWith('=') ? '' : c; }
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers, setCookie: sc[0] || '' };
  };
}

// 1x1 na JPEG at PNG para sa pagsubok ng upload
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const FAKE = 'data:image/png;base64,' + Buffer.from('this is not an image').toString('base64');

(async () => {
  await new Promise((r) => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  const anon = client();

  // ---- Public ----
  let r = await anon('GET', '/health'); assert.equal(r.status, 200); assert.equal(r.data.ok, true); ok('health endpoint reports ok');
  r = await anon('GET', '/config'); assert.equal(r.data.demo, true); ok('config reports demo mode');
  r = await anon('GET', '/me'); assert.equal(r.data.user, null); ok('/me is null when logged out');
  r = await anon('GET', '/bootstrap'); assert.equal(r.status, 401); ok('bootstrap needs login');
  r = await anon('GET', '/nope'); assert.equal(r.status, 404); ok('unknown route is 404');
  r = await anon('POST', '/auth/login', 'username=a', { contentType: 'text/plain', raw: true }); assert.equal(r.status, 415); ok('non-JSON POST rejected (CSRF guard)');

  // ---- Login ----
  r = await anon('POST', '/auth/login', { username: 'maria', password: 'wrong' }); assert.equal(r.status, 401); ok('wrong password rejected');
  const maria = client();
  r = await maria('POST', '/auth/login', { username: 'MARIA', password: 'maria123' });
  assert.equal(r.status, 200); assert.equal(r.data.user.role, 'resident'); assert.ok(!('password_hash' in r.data.user));
  assert.ok(/HttpOnly/.test(r.setCookie) && /SameSite=Lax/.test(r.setCookie)); ok('login works (case-insensitive) with HttpOnly cookie');
  r = await maria('GET', '/bootstrap');
  assert.equal(r.data.schedules.length, 17); assert.ok(r.data.reports.every((x) => x.userId === r.data.user.id));
  assert.ok(Array.isArray(r.data.schedules[0].days)); ok('resident bootstrap: 17 barangays, only own reports');
  const mariaId = r.data.user.id;

  // ---- Register ----
  const ana = client();
  r = await ana('POST', '/auth/register', { name: 'Ana Bautista', username: 'ana_b', password: 'ana12345', brgy: 'limao', phone: '0917 123 4567', email: 'Ana@Example.com' });
  assert.equal(r.status, 201); assert.equal(r.data.ok, true); assert.ok(!r.data.user); r = await ana('GET', '/me'); assert.equal(r.data.user, null); ok('register creates the account but does NOT log in');
  r = await ana('POST', '/auth/login', { username: 'ana_b', password: 'ana12345', role: 'resident' }); assert.equal(r.status, 200); assert.equal(r.data.user.brgy, 'limao'); assert.equal(r.data.user.phone, '09171234567'); assert.equal(r.data.user.email, 'ana@example.com'); ok('then logging in works (phone + email normalized)');
  r = await client()('POST', '/auth/register', { name: 'X Y', username: 'ANA_B', password: 'abcdef', brgy: 'limao', phone: '09171234568' }); assert.equal(r.status, 409); ok('duplicate username rejected');
  r = await client()('POST', '/auth/register', { name: 'X Y', username: 'newuser', password: '123', brgy: 'limao', phone: '09171234568' }); assert.equal(r.status, 400); ok('short password rejected');
  r = await client()('POST', '/auth/register', { name: 'X Y', username: 'newuser', password: '123456', brgy: 'nowhere', phone: '09171234568' }); assert.equal(r.status, 400); ok('invalid barangay rejected');

  // ---- Reports + photo ----
  r = await maria('POST', '/reports', { type: 'Garbage pile-up', brgy: 'dayap', location: 'Near the plaza', details: 'Big pile', photo: PNG });
  assert.equal(r.status, 201); assert.ok(r.data.report.photoId); const rep = r.data.report; ok('resident can send a report with a photo');
  r = await maria('GET', '/images/' + rep.photoId); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/png'); assert.ok(r.data.length > 20); ok('photo is served back as an image');
  r = await ana('GET', '/images/' + rep.photoId); assert.equal(r.status, 403); ok('other resident cannot view private report photo');
  r = await anon('GET', '/images/' + rep.photoId); assert.equal(r.status, 401); ok('photos need login');
  r = await maria('POST', '/reports', { type: 'Other', brgy: 'dayap', photo: FAKE }); assert.equal(r.status, 400); ok('fake image rejected');
  r = await maria('POST', '/reports', { type: 'Hack', brgy: 'dayap' }); assert.equal(r.status, 400); ok('invalid problem type rejected');
  r = await maria('PATCH', '/reports/' + rep.id, { status: 'Fixed' }); assert.equal(r.status, 403); ok('resident cannot change report status');

  // ---- Profile ----
  r = await maria('PUT', '/profile', { name: 'Maria S. Santos', address: 'Purok 2, Dayap', brgy: 'limao', avatar: PNG });
  assert.equal(r.status, 200); assert.equal(r.data.user.brgy, 'limao'); assert.ok(r.data.user.avatarId); assert.equal(r.data.user.address, 'Purok 2, Dayap');
  const av1 = r.data.user.avatarId; ok('profile: name, location and picture update');
  r = await maria('PUT', '/profile', { name: 'Maria S. Santos', address: '', avatar: PNG }); const av2 = r.data.user.avatarId;
  assert.notEqual(av1, av2); r = await maria('GET', '/images/' + av1); assert.equal(r.status, 404); ok('old avatar is deleted when replaced');
  r = await maria('PUT', '/profile', { name: 'Maria S. Santos', removeAvatar: true }); assert.equal(r.data.user.avatarId, null); ok('avatar can be removed');
  r = await maria('PUT', '/profile', { name: 'Maria S. Santos', newPassword: 'newpass123', currentPassword: 'bad' }); assert.equal(r.status, 400); ok('password change needs correct current password');
  r = await maria('PUT', '/profile', { name: 'Maria S. Santos', newPassword: 'newpass123', currentPassword: 'maria123' }); assert.equal(r.status, 200);
  r = await maria('GET', '/me'); assert.equal(r.data.user.id, mariaId); ok('stays logged in after changing own password');
  const old = client(); r = await old('POST', '/auth/login', { username: 'maria', password: 'maria123' }); assert.equal(r.status, 401);
  r = await old('POST', '/auth/login', { username: 'maria', password: 'newpass123' }); assert.equal(r.status, 200); ok('new password works, old one does not');

  // ---- Collector ----
  const jun = client(); await jun('POST', '/auth/login', { username: 'jun', password: 'jun123' });
  r = await jun('GET', '/bootstrap'); assert.equal(r.data.reports.length, 0); ok('collector sees nothing until a report is forwarded');
  r = await jun('PATCH', '/reports/' + rep.id, { status: 'Being checked' }); assert.equal(r.status, 403);
  r = await jun('PUT', '/schedules/dayap', { days: [1], time: '08:00' }); assert.equal(r.status, 403);
  r = await jun('GET', '/users'); assert.equal(r.status, 403); ok('collector cannot edit schedules or list users');
  r = await jun('PUT', '/profile', { name: 'Jun D. Cruz', avatar: PNG }); assert.equal(r.status, 200); assert.ok(r.data.user.avatarId); ok('collector can edit profile and picture');

  // ---- Admin ----
  const admin = client(); await admin('POST', '/auth/login', { username: 'municipal', password: 'admin123' });
  r = await admin('PUT', '/schedules/dayap', { days: [5, 1, 3], time: '05:30' }); assert.equal(r.status, 200);
  r = await maria('GET', '/bootstrap'); const d = r.data.schedules.find((s) => s.id === 'dayap'); assert.deepEqual(d.days, [1, 3, 5]); assert.equal(d.time, '05:30'); ok('admin edits a schedule (days sorted Mon-first)');
  r = await admin('PUT', '/schedules/dayap', { days: [9], time: '05:30' }); assert.equal(r.status, 400);
  r = await admin('PUT', '/schedules/dayap', { days: [1], time: '25:00' }); assert.equal(r.status, 400); ok('invalid schedule rejected');
  r = await admin('POST', '/announcements', { title: 'No collection', message: 'Typhoon' }); assert.equal(r.status, 201);
  r = await maria('GET', '/bootstrap'); const ann = r.data.announcements[0]; assert.equal(ann.title, 'No collection');
  r = await admin('DELETE', '/announcements/' + ann.id); assert.equal(r.status, 200); ok('admin posts and deletes announcements');

  // ---- Live user search ----
  r = await admin('GET', '/users?q=ma&limit=6'); const names = r.data.users.map((u) => u.name);
  assert.ok(names.includes('Maria S. Santos')); assert.ok(r.data.total >= 1); ok('user search by typing "ma" finds Maria');
  r = await admin('GET', '/users?q=JUN'); assert.equal(r.data.users[0].username, 'jun'); ok('search is case-insensitive and matches username');
  r = await admin('GET', '/users?role=collector'); assert.ok(r.data.users.every((u) => u.role === 'collector')); ok('role filter works');
  r = await admin('GET', '/users?q=' + encodeURIComponent('%')); assert.equal(r.data.users.length, 0); ok('"%" is treated as plain text, not a wildcard');
  r = await admin('GET', '/users?q=zzzzzz'); assert.equal(r.data.users.length, 0); assert.equal(r.data.total, 0); ok('no results for unknown name');
  r = await admin('POST', '/users', { name: 'Tonyo Garcia', username: 'tonyo', password: 'tonyo123', role: 'collector' }); assert.equal(r.status, 201);
  r = await admin('GET', '/users?q=tony'); const tonyo = r.data.users[0]; assert.equal(tonyo.role, 'collector'); ok('admin adds a collector');
  const t = client(); r = await t('POST', '/auth/login', { username: 'tonyo', password: 'tonyo123' }); assert.equal(r.status, 200);
  r = await admin('DELETE', '/users/' + tonyo.id); assert.equal(r.status, 200);
  r = await t('GET', '/bootstrap'); assert.equal(r.status, 401); ok('admin removes a user (their session stops working)');
  r = await admin('GET', '/me'); r = await admin('DELETE', '/users/' + r.data.user.id); assert.equal(r.status, 400); ok('admin cannot remove self');
  const aid = (await admin('GET', '/users?q=ana_b')).data.users[0].id;
  const photoOfAna = (await ana('POST', '/reports', { type: 'Other', brgy: 'limao', location: 'Purok 5', photo: PNG })).data.report.photoId;
  await admin('DELETE', '/users/' + aid); r = await admin('GET', '/images/' + photoOfAna); assert.equal(r.status, 404); ok('removing a user also deletes their photos');


  // ---- Separate login per role ----
  r = await client()('POST', '/auth/login', { username: 'jun', password: 'jun123', role: 'resident' }); assert.equal(r.status, 403); assert.match(r.data.error, /not a Resident/);
  r = await client()('POST', '/auth/login', { username: 'jun', password: 'jun123', role: 'collector' }); assert.equal(r.status, 200); ok('login is separate per role (wrong role is refused)');
  r = await client()('POST', '/auth/login', { username: 'municipal', password: 'admin123', role: 'collector' }); assert.equal(r.status, 403);
  r = await client()('POST', '/auth/login', { username: 'municipal', password: 'admin123', role: 'admin' }); assert.equal(r.status, 200); ok('admin must use the Admin login');
  r = await maria('POST', '/reports', { type: 'Other', brgy: 'dayap', location: '' }); assert.equal(r.status, 400); ok('report: exact location is required');

  // ---- Mobile / email on register ----
  const ana2c = client(); r = await ana2c('POST', '/auth/register', { name: 'Ana Bautista', username: 'ana_b', password: 'ana12345', brgy: 'limao', phone: '0917 123 4567', email: 'Ana@Example.com' }); assert.equal(r.status, 201); await ana2c('POST', '/auth/login', { username: 'ana_b', password: 'ana12345' });
  r = await client()('POST', '/auth/register', { name: 'No Phone', username: 'nophone', password: 'abcdef', brgy: 'limao' }); assert.equal(r.status, 400); ok('register needs a mobile number');
  r = await client()('POST', '/auth/register', { name: 'Bad Phone', username: 'badphone', password: 'abcdef', brgy: 'limao', phone: '12345' }); assert.equal(r.status, 400); ok('invalid mobile number rejected');
  r = await client()('POST', '/auth/register', { name: 'Dup Mail', username: 'dupmail', password: 'abcdef', brgy: 'limao', phone: '+639171234569', email: 'ana@example.com' }); assert.equal(r.status, 409); ok('duplicate email rejected');
  r = await client()('POST', '/auth/register', { name: 'Plus Six', username: 'plus63', password: 'abcdef', brgy: 'limao', phone: '+639171234569' }); assert.equal(r.status, 201); r = await client()('POST', '/auth/login', { username: 'plus63', password: 'abcdef' }); assert.equal(r.data.user.phone, '09171234569'); ok('+63 mobile format is accepted');

  // ---- Feedback for collectors ----
  const mar = client(); await mar('POST', '/auth/login', { username: 'maria', password: 'newpass123' });
  r = await mar('GET', '/feedback'); assert.equal(r.data.collectors.length, 1); assert.equal(r.data.collectors[0].name, 'Collector Management'); const junId = r.data.collectors[0].id; ok('resident rates only the whole Collector Management (no individual collectors)');
  r = await mar('POST', '/feedback', { collectorId: (await admin('GET', '/users?q=jun')).data.users.find((u) => u.username === 'jun').id, rating: 5 }); assert.equal(r.status, 400); ok('individual collector cannot be rated');
  r = await mar('POST', '/feedback', { collectorId: junId, rating: 6 }); assert.equal(r.status, 400);
  r = await mar('POST', '/feedback', { collectorId: 99999, rating: 5 }); assert.equal(r.status, 400); ok('feedback: invalid rating / collector rejected');
  r = await mar('POST', '/feedback', { collectorId: junId, rating: 3, comment: 'Late po kanina', anonymous: false }); assert.equal(r.status, 201);
  r = await mar('POST', '/feedback', { collectorId: junId, rating: 5 }); assert.equal(r.status, 429); ok('feedback: one per collector per day');
  r = await mar('GET', '/feedback'); assert.equal(r.data.mine.length >= 2, true); ok('resident sees own feedback history');
  r = await jun('GET', '/feedback'); assert.ok(r.data.summary.count >= 3); assert.ok(r.data.summary.avg > 0 && r.data.summary.avg <= 5);
  const anonItem = r.data.items.find((x) => x.anonymous); assert.equal(anonItem.residentName, null); assert.ok(r.data.items.some((x) => x.residentName === 'Maria S. Santos')); ok('collector sees average + comments (anonymous stays hidden)');
  r = await client()('POST', '/feedback', { collectorId: junId, rating: 5 }); assert.equal(r.status, 401);
  r = await jun('POST', '/feedback', { collectorId: junId, rating: 5 }); assert.equal(r.status, 403); ok('only residents can send feedback');
  r = await admin('GET', '/feedback'); assert.ok(r.data.items.length >= 3); assert.ok(r.data.items.every((x) => x.residentName)); assert.equal(r.data.collectors.length, 1); assert.ok(r.data.collectors[0].count >= 3); ok('admin sees all feedback with real names');
  const fid = r.data.items[0].id; r = await admin('DELETE', '/feedback/' + fid); assert.equal(r.status, 200); ok('admin can delete a feedback');

  // ---- Admin: reset password / phone / email ----
  const pid = (await admin('GET', '/users?q=pedro')).data.users[0].id;
  r = await admin('PUT', '/users/' + pid + '/password', { password: 'abc' }); assert.equal(r.status, 400);
  r = await admin('PUT', '/users/' + pid + '/password', { password: 'reset1234' }); assert.equal(r.status, 200);
  r = await client()('POST', '/auth/login', { username: 'pedro', password: 'reset1234' }); assert.equal(r.status, 200); ok('admin can set a new password for a user');
  r = await jun('PUT', '/users/' + pid + '/password', { password: 'reset1234' }); assert.equal(r.status, 403); ok('only admin can reset passwords');
  r = await admin('GET', '/users?q=09171234569'); assert.ok(r.data.users.some((u) => u.username === 'plus63')); ok('admin search also finds by mobile number');
  r = await admin('POST', '/users', { name: 'Col Phone', username: 'colp', password: 'colp1234', role: 'collector', phone: '09181234567', email: 'colp@example.com' }); assert.equal(r.status, 201);
  const cp = (await admin('GET', '/users?q=colp')).data.users[0]; assert.equal(cp.phone, '09181234567'); ok('admin can add collector with mobile + email');
  r = await mar('PUT', '/profile', { name: 'Maria S. Santos', phone: '09999999999', email: 'ana@example.com' }); assert.equal(r.status, 409); ok('profile: email already used is rejected');
  r = await mar('PUT', '/profile', { name: 'Maria S. Santos', phone: '09999999999', email: 'maria@example.com' }); assert.equal(r.data.user.phone, '09999999999'); assert.equal(r.data.user.email, 'maria@example.com'); ok('profile: mobile + email can be edited');

  // ---- Logout + lockout ----
  r = await maria('POST', '/auth/logout', {}); r = await maria('GET', '/me'); assert.equal(r.data.user, null); ok('logout clears the session');
  const forged = client();
  r = await fetch(base + '/api/me', { headers: { Cookie: 'cal_session=' + Buffer.from('{"uid":1,"exp":9999999999}').toString('base64url') + '.AAAA' } }); assert.equal((await r.json()).user, null); ok('forged cookie is rejected');
  const brute = client(); let last;
  for (let i = 0; i < 9; i++) last = await brute('POST', '/auth/login', { username: 'liza', password: 'bad' + i });
  assert.equal(last.status, 429); r = await brute('POST', '/auth/login', { username: 'liza', password: 'liza123' }); assert.equal(r.status, 429); ok('too many wrong passwords locks login for a while');

  // Hiwalay na First name / Surname + sort by surname
  r = await client()('POST', '/auth/register', { firstName: 'Mia', surname: 'Dela Cruz', username: 'mia_dc', password: 'abcdef', brgy: 'limao', phone: '09171230001' }); assert.equal(r.status, 201); ok('register with firstName + surname');
  r = await client()('POST', '/auth/register', { firstName: 'Zed', surname: '', username: 'zed_x', password: 'abcdef', brgy: 'limao', phone: '09171230002' }); assert.equal(r.status, 400); ok('surname is required when using separate names');
  r = await admin('GET', '/users?sort=surname&q=mia'); assert.equal(r.data.users[0].name, 'Mia Dela Cruz'); assert.equal(r.data.users[0].surname, 'Dela Cruz'); ok('user keeps full surname "Dela Cruz"');
  r = await admin('GET', '/users?sort=surname&limit=100'); const sn = r.data.users.map((u) => (u.surname || u.name.split(' ').pop()).toLowerCase()); assert.deepEqual(sn, [...sn].sort()); ok('admin users sort by surname A-Z');
  r = await admin('GET', '/users?sort=surname_desc&limit=100'); const sd = r.data.users.map((u) => (u.surname || u.name.split(' ').pop()).toLowerCase()); assert.deepEqual(sd, [...sd].sort().reverse()); ok('admin users sort by surname Z-A');

  // ---- Staff accounts / scoping ----
  const STAFF = require('../lib/staff');
  const asStaff = async (u) => { const c = client(); const x = STAFF.find((y) => y.username === u); const rr = await c('POST', '/auth/login', { username: x.username, password: x.password }); assert.equal(rr.status, 200, u); return c; };
  assert.equal(STAFF.length, 18); ok('18 hard-coded staff accounts defined');
  const dyA = await asStaff('dayap_admin'), imA = await asStaff('imok_admin'), muA = admin, mgA = await asStaff('management');
  r = await dyA('GET', '/bootstrap'); assert.ok(r.data.reports.length >= 1 && r.data.reports.every((x) => x.brgy === 'dayap' && x.dest === 'barangay')); ok('barangay admin sees only own-barangay reports');
  r = await dyA('POST', '/announcements', { title: 'Dayap lang', message: 'Hello Dayap', brgy: 'imok' }); assert.equal(r.status, 201);
  r = await dyA('GET', '/bootstrap'); assert.equal(r.data.announcements.find((x) => x.title === 'Dayap lang').brgy, 'dayap'); ok('barangay admin announcements are forced to own area');
  r = await muA('POST', '/announcements', { title: 'Town', message: 'Buong bayan' }); assert.equal(r.status, 201);
  r = await muA('GET', '/bootstrap'); assert.ok(r.data.reports.every((x) => x.dest !== 'barangay')); r = await mgA('GET', '/bootstrap'); assert.equal(r.data.reports.length, 0); ok('barangay-only reports are hidden from Municipal Admin and Management');
  r = await dyA('PUT', '/schedules/1', { time: '6:00 AM', brgys: ['dayap'] }); assert.equal(r.status, 403); ok('barangay admin cannot edit schedules');
  const junId2 = (await mgA('GET', '/users?role=collector')).data.users.find((u) => u.username === 'jun').id;
  r = await mgA('PUT', '/collector-areas/' + junId2, { areas: [{ day: 2, brgy: 'dayap' }, { day: 2, brgy: 'imok' }] }); assert.equal(r.status, 200);
  r = await jun('GET', '/bootstrap'); assert.equal(r.data.collectorAreas.length, 2); ok('management sets collector schedule; collector sees it');
  r = await dyA('PUT', '/collector-areas/' + junId2, { areas: [] }); assert.equal(r.status, 403); ok('barangay admin cannot set collector schedule');
  r = await mgA('GET', '/feedback'); assert.ok(r.data.items.some((x) => x.anonymous)); assert.ok(r.data.items.filter((x) => x.anonymous).every((x) => x.residentName === null && x.residentId === null)); assert.ok(r.data.items.filter((x) => !x.anonymous).every((x) => x.residentName)); ok('anonymous feedback: Collector Management cannot see who');
  r = await muA('GET', '/feedback'); assert.ok(r.data.items.filter((x) => x.anonymous).every((x) => x.residentName)); ok('anonymous feedback: Municipal Admin can see who');
  const mgId = (await admin('GET', '/users?q=management')).data.users.find((u) => u.username === 'management').id;
  r = await admin('DELETE', '/users/' + mgId); assert.ok(r.status >= 400); ok('hard-coded staff cannot be deleted');
  // Report destination
  const mar2 = client(); await mar2('POST', '/auth/login', { username: 'maria', password: 'newpass123' });
  r = await mar2('POST', '/reports', { type: 'Missed pickup', location: 'Purok 2', details: 'Para sa municipal po', brgy: 'dayap', dest: 'municipal' }); assert.equal(r.status, 201);
  r = await dyA('GET', '/bootstrap'); assert.ok(!r.data.reports.some((x) => x.details === 'Para sa municipal po')); r = await muA('GET', '/bootstrap'); assert.ok(r.data.reports.some((x) => x.details === 'Para sa municipal po')); ok('report sent to Municipal Admin is hidden from the barangay admin');
  r = await muA('PATCH', '/reports/' + rep.id, { status: 'Being checked' }); assert.equal(r.status, 403); ok('barangay-only report cannot be changed by Municipal Admin');
  // Barangay Admin reports: Collector Management + Municipal Admin lang ang makakakita
  r = await dyA('POST', '/reports', { type: 'Garbage pile-up', location: 'Dayap market', details: 'Galing sa brgy admin', dest: 'barangay', brgy: 'imok' }); assert.equal(r.status, 201); assert.equal(r.data.report.dest, 'management'); assert.equal(r.data.report.brgy, 'dayap');
  r = await mgA('GET', '/bootstrap'); const mrep = r.data.reports.find((x) => x.details === 'Galing sa brgy admin'); assert.ok(mrep);
  r = await muA('GET', '/bootstrap'); assert.ok(r.data.reports.some((x) => x.details === 'Galing sa brgy admin'));
  r = await imA('GET', '/bootstrap'); assert.ok(!r.data.reports.some((x) => x.details === 'Galing sa brgy admin'));
  r = await mar2('GET', '/bootstrap'); assert.ok(!r.data.reports.some((x) => x.details === 'Galing sa brgy admin')); ok('barangay admin report goes only to Collector Management and Municipal Admin');
  r = await mgA('PATCH', '/reports/' + mrep.id, { status: 'Being checked' }); assert.equal(r.status, 200); r = await imA('PATCH', '/reports/' + mrep.id, { status: 'Fixed' }); assert.equal(r.status, 403); ok('management can update a Barangay Admin report; other barangay admin cannot');
  // Reset password ng admin (para sa residenteng walang email)
  const miaId = (await muA('GET', '/users?q=mia_dc')).data.users[0].id;
  r = await dyA('PUT', '/users/' + miaId + '/password', { password: 'temp1234' }); assert.equal(r.status, 403); ok('barangay admin cannot reset a resident of another barangay');
  const marU = (await admin('GET', '/users?q=maria')).data.users.find((u) => u.username === 'maria'); const marId = marU.id; const marA = await asStaff(marU.brgy + '_admin');
  r = await marA('PUT', '/users/' + marId + '/password', { password: 'temp1234' }); assert.equal(r.status, 200);
  r = await client()('POST', '/auth/login', { username: 'maria', password: 'temp1234' }); assert.equal(r.status, 200); ok('barangay admin resets own-barangay resident password');
  r = await muA('PUT', '/users/' + miaId + '/password', { password: 'temp5678' }); assert.equal(r.status, 200); ok('municipal admin can reset any resident');
  r = await mgA('PUT', '/users/' + miaId + '/password', { password: 'temp5678' }); assert.equal(r.status, 403); ok('management cannot reset residents');
  r = await client()('POST', '/auth/register', { firstName: 'Dup', surname: 'Phone', username: 'dupph', password: 'abcdef', brgy: 'limao', phone: '09171230001' }); assert.equal(r.status, 409); ok('mobile number must be unique');

  // Barangay Admin ang unang nakakakita; siya ang magpapasa sa collectors
  const jun3 = client(); await jun3('POST', '/auth/login', { username: 'jun', password: 'jun123' });
  r = await jun3('GET', '/bootstrap'); assert.ok(!r.data.reports.some((x) => x.details === 'Para sa municipal po'));
  const dRep = (await dyA('GET', '/bootstrap')).data.reports.find((x) => x.dest === 'barangay'); assert.ok(dRep); assert.ok(!r.data.reports.some((x) => x.id === dRep.id)); ok('collectors do not see a report until the Barangay Admin forwards it');
  r = await imA('PUT', '/reports/' + dRep.id + '/forward', { forwarded: true }); assert.equal(r.status, 403); ok('another barangay admin cannot forward it');
  r = await dyA('PUT', '/reports/' + dRep.id + '/forward', { forwarded: true }); assert.equal(r.status, 200);
  r = await jun3('GET', '/bootstrap'); assert.ok(r.data.reports.some((x) => x.id === dRep.id)); ok('after forwarding, collectors see the report');
  r = await jun3('PATCH', '/reports/' + dRep.id, { status: 'Being checked' }); assert.equal(r.status, 200);
  r = await dyA('GET', '/bootstrap'); assert.equal(r.data.reports.find((x) => x.id === dRep.id).status, 'Being checked'); ok('collector can update a forwarded report and the barangay admin sees it');
  r = await dyA('PUT', '/reports/' + dRep.id + '/forward', { forwarded: false }); r = await jun3('PATCH', '/reports/' + dRep.id, { status: 'Fixed' }); assert.equal(r.status, 403); ok('taking it back removes collector access');
  const colU = (await mgA('GET', '/users?role=collector')).data.users.find((u) => u.username === 'jun');
  r = await mgA('PUT', '/users/' + colU.id + '/password', { password: 'jun12345' }); assert.equal(r.status, 200); r = await client()('POST', '/auth/login', { username: 'jun', password: 'jun12345' }); assert.equal(r.status, 200); ok('Collector Management can reset a collector password');

  console.log(`\nALL ${passed} API CHECKS PASSED`);
  server.close();
  process.exit(0);
})().catch((e) => { console.error('\nFAILED:', e); process.exit(1); });
