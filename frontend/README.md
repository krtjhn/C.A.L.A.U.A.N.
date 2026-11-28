# C.A.L.A.U.A.N. Garbage Collection System — React Prototype

React + Vite (`.jsx`) prototype converted 1:1 from [CALAUAN-CARBAGE-COLLECTION-DEMO.html](../CALAUAN-CARBAGE-COLLECTION-DEMO.html).

## Running Locally

```bash
cd frontend
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Demo Accounts

- **Resident:** `maria` / `maria123` (or `pedro` / `pedro123`, `liza` / `liza123`)
- **Collector:** `jun` / `jun123`
- **Admin:** `admin` / `admin123`

## Wiring to a Real Backend Later

All UI screens read and mutate data through async service functions in `src/services/`:

- `src/services/authService.js` — `login`, `register`, `logout`
- `src/services/scheduleService.js` — `getSchedules`, `updateSchedule`, `toggleCollected`
- `src/services/reportService.js` — `getReports`, `createReport`, `updateReportStatus`
- `src/services/announcementService.js` — `getAnnouncements`, `createAnnouncement`, `deleteAnnouncement`
- `src/services/userService.js` — `getUsers`, `updateUserBarangay`, `addCollector`

Currently these read from and write to the in-memory `mockStore.js` (resetting on page reload). Replace the body of each service function with `fetch('/api/...')` calls when your backend is ready—no UI component rewrites are required.
