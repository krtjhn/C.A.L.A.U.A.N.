'use strict';
/* Gumagawa ng mga table (kung wala pa) at naglalagay ng panimulang data. */
const { query } = require('./db');
const { hashPassword } = require('./auth');
const STAFF = require('./staff');

const BARANGAYS = [
  ['balayhangin', 'Balayhangin', '1,4', '06:30'],
  ['bangyas', 'Bangyas', '1,4', '07:15'],
  ['dayap', 'Dayap', '1,5', '07:00'],
  ['hanggan', 'Hanggan', '2,5', '07:00'],
  ['imok', 'Imok', '2,6', '08:00'],
  ['lamot1', 'Lamot 1', '3,6', '07:00'],
  ['lamot2', 'Lamot 2', '3,6', '08:00'],
  ['limao', 'Limao', '2,5', '08:30'],
  ['mabacan', 'Mabacan', '2,5', '07:45'],
  ['masiit', 'Masiit', '1,4', '08:00'],
  ['paliparan', 'Paliparan', '3,6', '09:00'],
  ['perez', 'Perez', '1,4', '09:00'],
  ['prinza', 'Prinza', '2,5', '09:30'],
  ['pobkanluran', 'Pob. Kanluran', '3,6', '06:30'],
  ['pobsilangan', 'Pob. Silangan', '1,4', '06:00'],
  ['sanisidro', 'San Isidro', '3,6', '08:30'],
  ['santotomas', 'Santo Tomas', '2,5', '10:00']
];

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('resident','collector','admin')),
    brgy TEXT,
    address TEXT NOT NULL DEFAULT '',
    avatar_id INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS surname TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS admin_type TEXT`,
  `UPDATE users SET admin_type = 'super' WHERE role = 'admin' AND admin_type IS NULL`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_phone_uniq ON users (phone) WHERE phone IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS collector_areas (
    collector_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day INTEGER NOT NULL CHECK (day BETWEEN 0 AND 6),
    brgy TEXT NOT NULL,
    PRIMARY KEY (collector_id, day, brgy)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (lower(username))`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower ON users (lower(email)) WHERE email IS NOT NULL`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub ON users (google_sub) WHERE google_sub IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS schedules (
    brgy TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    days TEXT NOT NULL DEFAULT '',
    time TEXT NOT NULL DEFAULT '07:00'
  )`,
  `CREATE TABLE IF NOT EXISTS images (
    id SERIAL PRIMARY KEY,
    mime TEXT NOT NULL,
    data TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    brgy TEXT NOT NULL,
    type TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Sent',
    photo_id INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE reports ADD COLUMN IF NOT EXISTS forwarded BOOLEAN NOT NULL DEFAULT false`,
  `CREATE INDEX IF NOT EXISTS reports_user_idx ON reports (user_id)`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    posted_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS collections (
    brgy TEXT NOT NULL,
    day TEXT NOT NULL,
    collected_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    PRIMARY KEY (brgy, day)
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS feedback (
    id SERIAL PRIMARY KEY,
    collector_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resident_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL DEFAULT '',
    anonymous BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS feedback_collector_idx ON feedback (collector_id)`,
  `ALTER TABLE reports ADD COLUMN IF NOT EXISTS dest TEXT NOT NULL DEFAULT 'barangay'`,
  `ALTER TABLE announcements ADD COLUMN IF NOT EXISTS brgy TEXT`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
    username TEXT PRIMARY KEY,
    fails INTEGER NOT NULL DEFAULT 0,
    last_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`
];

/* Petsa ngayon sa Pilipinas (YYYY-MM-DD) */
function todayManila() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

async function addUser(username, password, name, role, brgy) {
  const rows = await query(
    `INSERT INTO users (username, password_hash, name, role, brgy, admin_type) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT DO NOTHING RETURNING id`,
    [username, await hashPassword(password), name, role, brgy || null, role === 'admin' ? 'super' : null]
  );
  return rows[0] ? rows[0].id : null;
}

async function seed() {
  const schedCount = (await query('SELECT count(*)::int AS n FROM schedules'))[0].n;
  if (schedCount < BARANGAYS.length) {
    for (const [id, name, days, time] of BARANGAYS) {
      await query('INSERT INTO schedules (brgy, name, days, time) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [id, name, days, time]);
    }
  }
  // Hard-coded na pamunuan (Municipal Admin, Collector Management, 17 Barangay Admin): nililikha lang kung wala pa
  const staffRows = await query("SELECT username FROM users WHERE admin_type IN ('management','barangay')");
  const existingStaff = new Set(staffRows.map((r) => r.username));
  const customStaffPw = process.env.SEED_DEMO !== '1' && process.env.STAFF_DEFAULT_PASSWORD ? process.env.STAFF_DEFAULT_PASSWORD : null;
  if (customStaffPw && customStaffPw.length < 6) {
    throw new Error('STAFF_DEFAULT_PASSWORD must be at least 6 characters.');
  }
  for (const m of STAFF) {
    if (existingStaff.has(m.username)) continue;
    await query(
      `INSERT INTO users (username, password_hash, name, surname, role, brgy, admin_type) VALUES ($1,$2,$3,$4,'admin',$5,$6)
       ON CONFLICT DO NOTHING`,
      [m.username, await hashPassword(customStaffPw || m.password), m.name, m.type === 'management' ? 'Management' : 'Admin', m.brgy, m.type]);
  }
  const count = (await query("SELECT count(*)::int AS n FROM users WHERE admin_type IS DISTINCT FROM 'municipal' AND admin_type IS DISTINCT FROM 'management' AND admin_type IS DISTINCT FROM 'barangay'"))[0].n;
  if (count > 0) return;

  // Unang admin: galing sa environment variables
  const adminPw = process.env.ADMIN_PASSWORD;
  let adminCreated = false;
  if (adminPw) {
    if (adminPw.length < 6) throw new Error('ADMIN_PASSWORD must be at least 6 characters.');
    const un = (process.env.ADMIN_USERNAME || 'municipal').toLowerCase();
    adminCreated = !!(await addUser(un, adminPw, 'Municipal Admin', 'admin'));
  }

  // Demo accounts (para sa pagsubok lang): i-set ang SEED_DEMO=1
  if (process.env.SEED_DEMO === '1') {
    const maria = await addUser('maria', 'maria123', 'Maria Santos', 'resident', 'dayap');
    const pedro = await addUser('pedro', 'pedro123', 'Pedro Reyes', 'resident', 'imok');
    const liza = await addUser('liza', 'liza123', 'Liza Cruz', 'resident', 'lamot1');
    const jun = await addUser('jun', 'jun123', 'Jun Dela Cruz', 'collector');
    const mgmt = (await query("SELECT id FROM users WHERE role = 'admin' AND admin_type = 'management' LIMIT 1"))[0];
    if (maria && pedro && mgmt) {
      await query(`INSERT INTO feedback (collector_id, resident_id, rating, comment, anonymous, created_at) VALUES
        ($1,$2,5,'Always on time and very polite. Salamat po!',false, now() - interval '2 days'),
        ($1,$3,4,'Okay po ang service, minsan lang medyo late.',true, now() - interval '5 days')`, [mgmt.id, maria, pedro]);
    }
    let adminId = null;
    if (!adminCreated) adminId = await addUser('municipal', 'admin123', 'Municipal Admin', 'admin');
    if (maria && pedro && liza) {
      const day = (n) => `now() - interval '${n} days'`;
      await query(`INSERT INTO reports (user_id, brgy, dest, type, location, details, status, created_at) VALUES
        ($1,'dayap','barangay','Truck did not come','Purok 1, near the plaza','The truck did not pass our street on Monday.','Being checked',${day(3)}),
        ($1,'dayap','barangay','Garbage pile-up','Beside the basketball court','Pile of garbage near the plaza.','Fixed',${day(8)}),
        ($2,'imok','barangay','Missed pickup','Purok 3','Our area was skipped this Tuesday.','Sent',${day(1)}),
        ($3,'lamot1','municipal','Truck did not come','Main road','No pickup since last week.','Fixed',${day(6)})`, [maria, pedro, liza]);
    }
    await query(`INSERT INTO announcements (title, message, posted_by, created_at) VALUES
      ('Segregate your waste','Please separate biodegradable and non-biodegradable waste before collection.',$1, now() - interval '4 days'),
      ('Collection hours','Please put out your garbage before the scheduled time.',$1, now() - interval '9 days')`, [adminId]);
  }
  if (!adminCreated && process.env.SEED_DEMO !== '1') {
    console.warn('[C.A.L.A.U.A.N.] No admin account yet. Set ADMIN_PASSWORD (and optionally ADMIN_USERNAME) and redeploy.');
  }
}

let ready = null;
function ensureReady() {
  if (!ready) {
    ready = (async () => {
      for (const sql of DDL) await query(sql);
      await seed();
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

module.exports = { ensureReady, todayManila, BARANGAYS, STAFF };
