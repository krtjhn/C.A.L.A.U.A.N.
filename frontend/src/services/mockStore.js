import { dateKeyDaysAgo } from '../utils/format';

function ago(days, hours = 0) {
  return Date.now() - days * 86400000 - hours * 3600000;
}

function futureDateKey(daysAhead) {
  return dateKeyDaysAgo(-daysAhead);
}

function makeSamplePhoto(heading, subheading) {
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#DDD6FE"/>
          <stop offset="100%" stop-color="#F5F3FF"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#sky)"/>
      <rect y="235" width="640" height="125" fill="#CBD5E1"/>
      <rect y="235" width="640" height="8" fill="#94A3B8"/>
      <ellipse cx="220" cy="245" rx="70" ry="38" fill="#334155"/>
      <ellipse cx="295" cy="240" rx="64" ry="44" fill="#1E293B"/>
      <ellipse cx="365" cy="252" rx="58" ry="34" fill="#475569"/>
      <rect x="260" y="192" width="46" height="58" rx="6" fill="#7C3AED"/>
      <rect x="318" y="210" width="54" height="44" rx="8" fill="#F59E0B"/>
      <text x="28" y="92" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#4C1D95">${heading}</text>
      <text x="28" y="118" font-family="Arial, sans-serif" font-size="13" fill="#6B6785">${subheading}</text>
    </svg>`
    )
  );
}

const BARANGAYS = [
  ['balayhangin', 'Balayhangin', [1, 4], '06:30'],
  ['bangyas', 'Bangyas', [1, 4], '07:15'],
  ['dayap', 'Dayap', [1, 5], '07:00'],
  ['hanggan', 'Hanggan', [2, 5], '07:00'],
  ['imok', 'Imok', [2, 6], '08:00'],
  ['lamot1', 'Lamot 1', [3, 6], '07:00'],
  ['lamot2', 'Lamot 2', [3, 6], '08:00'],
  ['limao', 'Limao', [2, 5], '08:30'],
  ['mabacan', 'Mabacan', [2, 5], '07:45'],
  ['masiit', 'Masiit', [1, 4], '08:00'],
  ['paliparan', 'Paliparan', [3, 6], '09:00'],
  ['perez', 'Perez', [1, 4], '09:00'],
  ['prinza', 'Prinza', [2, 5], '09:30'],
  ['pobkanluran', 'Pob. Kanluran', [3, 6], '06:30'],
  ['pobsilangan', 'Pob. Silangan', [1, 4], '06:00'],
  ['sanisidro', 'San Isidro', [3, 6], '08:30'],
  ['santotomas', 'Santo Tomas', [2, 5], '10:00'],
].map(([id, name, days, time]) => ({ id, name, days, time }));

// Seed strictly past dates (days 1..14 ago) so today remains untouched until collector acts.
function buildPastCollectionLogs() {
  const logs = {};
  for (let d = 1; d <= 14; d++) {
    const dt = new Date();
    dt.setDate(dt.getDate() - d);
    const dow = dt.getDay();
    const key = dateKeyDaysAgo(d);
    const dayLogs = {};
    BARANGAYS.forEach((b, idx) => {
      if (!b.days.includes(dow)) return;
      const isMissed = (idx + d) % 9 === 0;
      dayLogs[b.id] = {
        status: isMissed ? 'missed' : 'collected',
        at: dt.getTime(),
        byUserId: 4,
        byName: isMissed ? 'No pickup logged' : 'Jun Dela Cruz',
      };
    });
    if (Object.keys(dayLogs).length > 0) {
      logs[key] = dayLogs;
    }
  }
  return logs;
}

export const mockStore = {
  users: [
    {
      id: 1,
      username: 'maria',
      password: 'maria123',
      name: 'Maria Santos',
      contact: 'maria@calauan.local',
      contactVerified: true,
      role: 'resident',
      brgy: 'dayap',
      assignedBrgys: [],
      active: true,
    },
    {
      id: 2,
      username: 'pedro',
      password: 'pedro123',
      name: 'Pedro Reyes',
      contact: '09171234502',
      contactVerified: true,
      role: 'resident',
      brgy: 'imok',
      assignedBrgys: [],
      active: true,
    },
    {
      id: 3,
      username: 'liza',
      password: 'liza123',
      name: 'Liza Cruz',
      contact: 'liza@calauan.local',
      contactVerified: true,
      role: 'resident',
      brgy: 'dayap',
      assignedBrgys: [],
      active: true,
    },
    {
      id: 4,
      username: 'jun',
      password: 'jun123',
      name: 'Jun Dela Cruz',
      contact: '09171234504',
      contactVerified: true,
      role: 'collector',
      brgy: null,
      assignedBrgys: [
        'balayhangin',
        'bangyas',
        'dayap',
        'hanggan',
        'lamot1',
        'masiit',
        'perez',
        'pobkanluran',
        'pobsilangan',
      ],
      active: true,
    },
    {
      id: 5,
      username: 'admin',
      password: 'admin123',
      name: 'Barangay Admin',
      contact: 'admin@calauan.local',
      contactVerified: true,
      role: 'admin',
      brgy: null,
      assignedBrgys: [],
      active: true,
    },
  ],
  schedules: BARANGAYS,
  scheduleOverrides: [
    {
      id: 1,
      brgy: 'mabacan',
      date: futureDateKey(3),
      type: 'reschedule',
      time: '09:30',
      reason: 'Special morning cleanup drive adjustment',
      createdAt: ago(1),
    },
  ],
  reports: [
    {
      id: 1,
      userId: 1,
      brgy: 'dayap',
      type: 'Truck did not come',
      location: 'Purok 2, near Dayap Elementary School',
      pin: { lat: 14.1724, lng: 121.3182 },
      photo: null,
      details: 'The truck did not pass our street on Monday.',
      status: 'Being checked',
      adminNote: 'Collector team notified to verify street access.',
      history: [
        { status: 'Sent', at: ago(3), byName: 'Maria Santos', note: 'Report submitted' },
        {
          status: 'Being checked',
          at: ago(2, 4),
          byName: 'Jun Dela Cruz',
          note: 'Collector began checking location',
        },
        {
          status: 'Being checked',
          at: ago(2),
          byName: 'Barangay Admin',
          note: 'Admin note: Collector team notified to verify street access.',
        },
      ],
      at: ago(3),
    },
    {
      id: 2,
      userId: 1,
      brgy: 'dayap',
      type: 'Garbage pile-up',
      location: 'Sitio Mabolo corner Plaza',
      pin: { lat: 14.1708, lng: 121.317 },
      photo: makeSamplePhoto('Sample Photo · Sitio Mabolo Corner Plaza', 'Uncollected bags along sidewalk · Brgy. Dayap'),
      details: 'Pile of garbage near the plaza.',
      status: 'Fixed',
      adminNote: 'Cleared by morning crew.',
      history: [
        { status: 'Sent', at: ago(8), byName: 'Maria Santos', note: 'Report submitted' },
        {
          status: 'Being checked',
          at: ago(7, 18),
          byName: 'Jun Dela Cruz',
          note: 'Assigned crew on the way',
        },
        { status: 'Fixed', at: ago(7, 12), byName: 'Jun Dela Cruz', note: 'Marked fixed' },
      ],
      at: ago(8),
    },
    {
      id: 3,
      userId: 3,
      brgy: 'dayap',
      type: 'Missed pickup',
      location: 'Purok 5, Sampaguita St.',
      pin: { lat: 14.1741, lng: 121.3205 },
      photo: null,
      details: 'Bags left outside before 6:30 AM were not picked up.',
      status: 'Sent',
      adminNote: '',
      history: [{ status: 'Sent', at: ago(1), byName: 'Liza Cruz', note: 'Report submitted' }],
      at: ago(1),
    },
    {
      id: 4,
      userId: 2,
      brgy: 'imok',
      type: 'Truck did not come',
      location: 'Main Road near Brgy. Hall',
      pin: { lat: 14.1135, lng: 121.341 },
      photo: null,
      details: 'No pickup since last week.',
      status: 'Fixed',
      adminNote: 'Rescheduled pickup completed.',
      history: [
        { status: 'Sent', at: ago(6), byName: 'Pedro Reyes', note: 'Report submitted' },
        { status: 'Fixed', at: ago(5), byName: 'Barangay Admin', note: 'Rescheduled pickup completed.' },
      ],
      at: ago(6),
    },
    {
      id: 5,
      userId: 1,
      brgy: 'balayhangin',
      type: 'Garbage pile-up',
      location: 'Purok 1 Crossing',
      pin: { lat: 14.1395, lng: 121.298 },
      photo: null,
      details: 'Overflowing sacks beside waiting shed.',
      status: 'Sent',
      adminNote: '',
      history: [{ status: 'Sent', at: ago(2), byName: 'Maria Santos', note: 'Report submitted' }],
      at: ago(2),
    },
    {
      id: 6,
      userId: 2,
      brgy: 'mabacan',
      type: 'Missed pickup',
      location: 'Mabacan Proper Roadside',
      pin: { lat: 14.1408, lng: 121.3168 },
      photo: null,
      details: 'Alleyway truck skipped inner compound.',
      status: 'Being checked',
      adminNote: 'Backup tricycle crew scheduled.',
      history: [
        { status: 'Sent', at: ago(4), byName: 'Pedro Reyes', note: 'Report submitted' },
        { status: 'Being checked', at: ago(3, 12), byName: 'Barangay Admin', note: 'Backup tricycle crew scheduled.' },
      ],
      at: ago(4),
    },
    {
      id: 7,
      userId: 3,
      brgy: 'pobkanluran',
      type: 'Other',
      location: 'Public Market West Gate',
      pin: { lat: 14.1488, lng: 121.3125 },
      photo: makeSamplePhoto('Sample Photo · Public Market West Gate', 'Overflowing market bins · Brgy. Pob. Kanluran'),
      details: 'Extra bins requested after market day.',
      status: 'Fixed',
      adminNote: 'Extra bins delivered.',
      history: [
        { status: 'Sent', at: ago(9), byName: 'Liza Cruz', note: 'Report submitted' },
        { status: 'Fixed', at: ago(8), byName: 'Barangay Admin', note: 'Extra bins delivered.' },
      ],
      at: ago(9),
    },
  ],
  announcements: [
    {
      id: 1,
      title: 'Segregate your waste',
      message: 'Please separate biodegradable and non-biodegradable waste before collection.',
      targetBrgy: null,
      authorId: 5,
      authorRole: 'admin',
      authorName: 'Barangay Admin',
      at: ago(4),
    },
    {
      id: 2,
      title: 'Dayap morning route reminder',
      message: 'Please bring bins out along Purok 1–5 before 7:00 AM.',
      targetBrgy: 'dayap',
      authorId: 5,
      authorRole: 'admin',
      authorName: 'Barangay Admin',
      at: ago(2),
    },
    {
      id: 3,
      title: 'Collection hours',
      message: 'Please put out your garbage before the scheduled time.',
      targetBrgy: null,
      authorId: 5,
      authorRole: 'admin',
      authorName: 'Barangay Admin',
      at: ago(9),
    },
  ],
  collected: {},
  collectionLogs: buildPastCollectionLogs(),
  notifications: [
    {
      id: 1,
      recipientRole: 'resident',
      recipientUserId: 1,
      targetBrgy: 'dayap',
      type: 'status',
      title: 'Report is Being checked',
      message: 'Truck did not come (Purok 2) is being checked by Jun Dela Cruz.',
      at: ago(2, 4),
      navTab: 'reports',
      readBy: [],
    },
    {
      id: 2,
      recipientRole: 'resident',
      recipientUserId: null,
      targetBrgy: 'dayap',
      type: 'announcement',
      title: 'Dayap morning route reminder',
      message: 'Please bring bins out along Purok 1–5 before 7:00 AM.',
      at: ago(2),
      navTab: 'home',
      readBy: [],
    },
    {
      id: 3,
      recipientRole: 'collector',
      recipientUserId: null,
      targetBrgy: 'dayap',
      type: 'status',
      title: 'New report in Dayap',
      message: 'Liza Cruz reported Missed pickup at Purok 5, Sampaguita St.',
      at: ago(1),
      navTab: 'reports',
      readBy: [],
    },
    {
      id: 4,
      recipientRole: 'admin',
      recipientUserId: null,
      targetBrgy: 'dayap',
      type: 'status',
      title: 'Open report awaiting check',
      message: 'Missed pickup in Brgy. Dayap has been Sent and awaits review.',
      at: ago(1),
      navTab: 'reports',
      readBy: [],
    },
  ],
  otpRequests: {},
  nextId: { user: 6, report: 8, ann: 4, ovr: 2, notif: 5 },
};

export function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { password: _password, ...safeUser } = user;
  return cloneData(safeUser);
}
