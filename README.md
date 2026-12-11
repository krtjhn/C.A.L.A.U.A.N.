# C.A.L.A.U.A.N. — Community Alerts for Litter, Area Updates, And Neighborhood
Garbage collection system para sa Calauan, Laguna. May totoong database (Postgres), login, litrato, dark/light mode.

Roles: **Resident** (schedule, report na may litrato, profile) · **Collector** (mark collected, update reports) · **Admin** (dashboard, schedules, announcements, users + live search).

## A. Patakbuhin sa computer mo (para makita muna)
1. I-install ang Node.js 18+ (nodejs.org).
2. Buksan ang folder sa VS Code → Terminal:
   ```
   npm install
   npm start
   ```
3. Buksan ang http://localhost:3000
   Sa login page, piliin muna ang role (Resident, Collector o Admin) bago mag-log in. May sample accounts sa local; nasa ibaba ang listahan.
   (Local lang ito: may built-in na test database sa `.data/`. Hindi ito ang gagamitin online.)

Pagsubok: `npm test` (API tests).

## B. Ilagay online (Vercel + Neon, libre)
**1. GitHub** — gumawa ng bagong repository (hal. `calauan-app`) at i-upload ang **laman ng folder na ito** (huwag isama ang `node_modules` at `.data`; nasa `.gitignore` na). Sa VS Code: Source Control → Publish to GitHub.

**2. Vercel** — vercel.com → Sign up gamit ang GitHub → *Add New… → Project* → piliin ang repo → Framework Preset: **Other** → Deploy. (Mag-eerror o walang data muna ang unang deploy; normal, wala pang database.)

**3. Database (Neon)** — sa Vercel project mo: tab **Storage** → *Create Database* / Marketplace → **Neon** → Create. I-connect sa project (Environments: lahat). Awtomatiko nitong ilalagay ang `DATABASE_URL`.

**4. Environment Variables** — Project → Settings → Environment Variables, idagdag:
| Name | Value |
|---|---|
| `SESSION_SECRET` | kahit anong mahabang random na text (hal. 40 characters) |
| `ADMIN_PASSWORD` | password ng admin (hindi bababa sa 6 characters) |
| `STAFF_DEFAULT_PASSWORD` | OPSYONAL: custom initial password ng 18 staff accounts para hindi magamit ang naka-post na default passwords (min. 6 chars) |
| `SEED_DEMO` | `1` (OPSYONAL: para may sample accounts/data. Tanggalin kapag totoong gamit na) |

**5. Redeploy** — Deployments → ••• → Redeploy. Pagbukas ng link, gagawin ng system ang mga table at ang 17 barangay at admin account **sa unang request**.

**6.** Ibigay ang link sa mga ka-group mo. Ang mga residente ay puwedeng mag-Register; ang collector/admin accounts ay ginagawa sa Admin → Users → Add user.

## C. Forgot password
Walang email/Google/SMS. Kung nakalimutan ang password: Resident → lumapit sa Barangay Admin nila; Collector → Collector Management; Barangay Admin / Collector Management → Municipal Admin. Sila ang mag-re-reset (Users → user → Reset password).

**Vercel:** kung ang GitHub repo mo ay may folder (hal. `CALAUAN/`) sa loob, itakda ang *Root Directory* sa folder na iyon (Settings → Build and Deployment), o ilagay ang laman ng zip sa mismong ugat ng repo.

## D. Mobile number at feedback
- Sa Register, **required** ang mobile number (09XXXXXXXXX o +639XXXXXXXXX). Ang email ay optional pero kailangan para sa Forgot password.
- **Feedback sa collector:** ang resident ay nagre-rate (1–5 stars + comment, puwedeng anonymous) sa Home → *Rate*. Nakikita ng collector ang average at mga comment sa tab na *Feedback*; nakikita ng admin lahat (may delete).

## Kung may problema
- **"/api" 404 o blangko ang data**: tingnan kung nasa root ng repo ang `vercel.json` at folder na `api/`, `backend/` at `frontend/`.
- **Error 500 / "SESSION_SECRET"**: kulang ang environment variable; idagdag at mag-redeploy.
- **Hindi makalog-in bilang admin**: ang admin ay ginagawa lang kapag *walang user pa* sa database. Burahin ang laman ng `users` table sa Neon (SQL Editor: `DELETE FROM users;`) o gamitin ang demo na `municipal` / `admin123` kung naka-`SEED_DEMO=1`.
- Maaaring magbago ang limits ng libreng plan ng Vercel/Neon; tingnan ang kanilang pricing pages.

## Istruktura
```
api/index.js      ← nag-iisang serverless function (lahat ng /api)
frontend/         ← FRONT END (website): index.html, css/, js/, fonts/, logos/, images/
backend/          ← BACK END: lib/ (router, auth, db, schema, images), dev-server.js (local), test/
api/index.js      ← maliit na pasukan ng backend para sa Vercel (huwag galawin)
vercel.json
```
Mga litrato (profile/report) ay naka-save sa database (inaayos ang laki bago i-upload). Para sa maraming litrato sa hinaharap, mas bagay ang hiwalay na storage.

## Sample accounts (local `npm start` at kapag naka-`SEED_DEMO=1`)
| Role | Username | Password |
|---|---|---|
| Resident | `maria` | `maria123` |
| Resident | `pedro` | `pedro123` |
| Resident | `liza` | `liza123` |
| Collector | `jun` | `jun123` |
| Municipal Admin | `municipal` | `admin123` |

**Isang login** para sa lahat (Resident, Collector, Admin). Ang Barangay Admin ang nagpapasa ng report sa Collectors (Report → *Send to collectors*).


## E. Staff accounts (hard-coded, awtomatikong nagagawa)
Palitan ang password sa **Profile** pagkatapos mag-deploy. Hindi puwedeng i-delete ang mga account na ito.

| Pangalan | Username | Password |
|---|---|---|
| Municipal Admin (hard-coded) | `municipal` | `admin123` (o ang ADMIN_PASSWORD mo) |
| Collector Management | `management` | `Collector-YWt8` |
| Balayhangin Admin | `balayhangin_admin` | `Balayhangin-tamC` |
| Bangyas Admin | `bangyas_admin` | `Bangyas-U3cJ` |
| Dayap Admin | `dayap_admin` | `Dayap-G2M8` |
| Hanggan Admin | `hanggan_admin` | `Hanggan-tGv7` |
| Imok Admin | `imok_admin` | `Imok-kyeJ` |
| Lamot 1 Admin | `lamot1_admin` | `Lamot1-MpWz` |
| Lamot 2 Admin | `lamot2_admin` | `Lamot2-E3xZ` |
| Limao Admin | `limao_admin` | `Limao-WdZF` |
| Mabacan Admin | `mabacan_admin` | `Mabacan-PeTA` |
| Masiit Admin | `masiit_admin` | `Masiit-zmDZ` |
| Paliparan Admin | `paliparan_admin` | `Paliparan-QJgw` |
| Perez Admin | `perez_admin` | `Perez-VX5w` |
| Prinza Admin | `prinza_admin` | `Prinza-RBe6` |
| Pob. Kanluran Admin | `pobkanluran_admin` | `PobKanluran-HSFG` |
| Pob. Silangan Admin | `pobsilangan_admin` | `PobSilangan-fYBx` |
| San Isidro Admin | `sanisidro_admin` | `SanIsidro-4Xkj` |
| Santo Tomas Admin | `santotomas_admin` | `SantoTomas-UcXy` |

- **Municipal Admin** (`municipal`) – lahat ng access: reports ng buong bayan, schedules, announcements (buong bayan o piling barangay), users.
- **Collector Management** – nagdadagdag ng collectors at nagse-set ng schedule nila (anong barangay sa anong araw). Ito ang ire-rate ng residents (buong team, hindi per-tao).
- **Barangay Admin** (17) – reports na ipinadala sa barangay nila, announcements para sa area nila lang.
- Pipili ang resident kung ang report ay sa Barangay Admin o Municipal Admin.

## F. Walang email? (forgot password)
Walang SMS (para walang bayad). Kapag walang email ang resident, lalapit siya sa Barangay Admin nila (o Municipal Admin): **Users → piliin ang resident → Reset password**, tapos magse-set ng temporary password. Magpapalit siya sa Profile pagkatapos mag-log in.

## G. Sino ang nakakakita ng report?
- Resident → **Send to Dayap Admin** (barangay niya): ang resident at ang Barangay Admin lang ng barangay na iyon ang makakakita. Hindi ito nakikita ng Municipal Admin.
- Resident → **Send to Municipal Admin**: Municipal Admin (at ang resident) ang makakakita.
- Barangay Admin na magre-report (Reports → Report a problem): Collector Management at Municipal Admin lang ang makakakita.
- Ang mga collector ay hindi nakakakita ng reports ng residents.
