/* ===== Admin: hamburger menu, dashboard, reports, schedules, announcements, users (live search) ===== */
(function (C) {
  const { ic, esc } = C;
  const NAV = [['dash', 'Dashboard', 'grid'], ['reports', 'Reports', 'flag'], ['schedules', 'Schedules', 'calendar'], ['collectors', 'Collectors', 'truck'], ['ann', 'Announcements', 'megaphone'], ['users', 'Users', 'users'], ['feedback', 'Feedback', 'star']];
  const TITLES = { dash: 'Dashboard', reports: 'Reports', schedules: 'Schedules', collectors: 'Collectors', ann: 'Announcements', users: 'Users', feedback: 'Feedback', profile: 'Profile & settings' };
  /* Ano ang nakikita ng bawat uri ng admin */
  const ALLOW = { reports: ['super', 'municipal', 'barangay', 'management'], schedules: ['super', 'municipal'], collectors: ['super', 'management'], ann: ['super', 'municipal', 'barangay'], users: ['super', 'municipal', 'management', 'barangay'], feedback: ['super', 'municipal', 'management'] };
  const AT = () => C.S.user.adminType || 'super';
  const allowed = (k) => k === 'dash' || k === 'profile' || (ALLOW[k] || []).includes(AT());
  C.U = { col: [], users: [], total: 0, q: '', role: 'all', sort: 'surname', flash: null, counts: null, loading: false };
  const small = () => window.matchMedia('(max-width:860px)').matches;
  const pName = (id) => { const s = C.sched(id); return s ? s.name : id || '—'; };

  C.renderAdmin = function () {
    const S = C.S, u = S.user, v = S.view && TITLES[S.view] && allowed(S.view) ? S.view : 'dash';
    if (S.sideClosed === undefined) { let st = null; try { st = localStorage.getItem('cal_side'); } catch (e) {} S.sideClosed = small() ? true : st === 'closed'; }
    const open = S.reports.filter((r) => r.status !== 'Fixed').length;
    const pages = { dash, reports, schedules, collectors, ann: announcements, users, feedback: C.adminFeedbackHTML, profile: () => C.profileHTML('wide') };
    document.getElementById('app').innerHTML = `<div class="adm ${S.sideClosed ? 'side-closed' : ''}" id="adm">
      <aside class="side" aria-label="Main menu"><div class="brand"><div class="logos"><img class="seal" src="logos/seal.png" alt=""><img src="logos/bangon.png" alt=""></div><div><b>C.A.L.A.U.A.N.</b><small>${esc(C.userRole(u))}</small></div></div>
        <div class="lbl">MENU</div>
        ${NAV.filter((n) => allowed(n[0])).map((n) => `<button class="nv ${v === n[0] ? 'on' : ''}" data-a="nav" data-v="${n[0]}">${ic(n[2])}${n[1]}${n[0] === 'reports' && open ? `<span class="badge">${open}</span>` : ''}</button>`).join('')}
        <div class="sp"></div>
        <button class="me nv ${v === 'profile' ? 'on' : ''}" data-a="nav" data-v="profile" style="width:100%;text-align:left">${C.avatar(u, 'sm')}<span><b>${esc(u.name)}</b><small>${esc(C.userRole(u))} · My profile</small></span></button>
      </aside>
      <div class="scrim" data-a="side"></div>
      <div class="main"><div class="topbar">
        <button class="icon-btn hamb" data-a="side" aria-label="Open or close menu" aria-expanded="${!S.sideClosed}"><i></i><i></i><i></i></button>
        <h1>${TITLES[v]}</h1>
        <div class="tb-date">${ic('calendar')} ${C.fmtDate(C.todayDate(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</div>
        ${C.themeBtn()}</div>
        <div class="view" id="view">${pages[v]()}</div></div></div>`;
    bind(v);
  };

  function bind(v) {
    if (v === 'users') {
      const i = document.getElementById('usearch'), b = document.getElementById('ubox');
      C.userSearch(i, b, (u) => { C.U.q = u.username; C.U.flash = u.id; i.value = u.username; loadUsers(); });
      i.addEventListener('input', () => { C.U.q = i.value.trim(); C.U.flash = null; clearTimeout(bind.t); bind.t = setTimeout(loadUsers, 200); });
      loadUsers();
    }
    if (v === 'dash') { loadCounts(); if (AT() === 'management') loadCollectors(); }
    if (v === 'collectors') loadCollectors();
    const sq = document.getElementById('ssearch');
    if (sq) sq.addEventListener('input', () => { C.S.sq = sq.value; paintSched(); });
  }
  async function loadCounts() {
    try { const r = await C.api('GET', '/users?role=' + (AT() === 'management' ? 'collector' : 'resident') + '&limit=1'); C.U.counts = r.total; const el = document.getElementById('cntRes'); if (el) el.textContent = r.total; } catch (e) {}
  }
  async function loadCollectors() {
    try { const r = await C.api('GET', '/users?role=collector&limit=100&sort=surname'); C.U.col = r.users; C.U.counts = r.total; if (C.S.view === 'collectors' || C.S.view === 'dash') { const h = document.getElementById('view'); if (h && !document.getElementById('modal')) h.innerHTML = (C.S.view === 'dash' ? dash : collectors)(); } } catch (e) { C.toast(e.message, true); }
  }
  let seq = 0;
  async function loadUsers() {
    const my = ++seq; C.U.loading = true;
    try {
      const r = await C.api('GET', '/users?limit=50&sort=' + C.U.sort + '&role=' + C.U.role + '&q=' + encodeURIComponent(C.U.q));
      if (my !== seq) return; C.U.users = r.users; C.U.total = r.total; paintUsers();
    } catch (e) { C.toast(e.message, true); }
  }
  const canRemove = (u) => ['super', 'management'].includes(AT()) && !(u.role === 'admin' && u.adminType !== 'super');
  function paintUsers() {
    const el = document.getElementById('urows'); if (!el) return; const q = C.U.q;
    el.innerHTML = C.U.users.length ? C.U.users.map((u) => `<tr class="urow ur-${u.role} h${[...String(u.id)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 5} ${C.U.flash === u.id ? 'flash' : ''}" data-a="viewuser" data-id="${u.id}" tabindex="0"><td><div class="ucell">${C.avatar(u, 'sm')}<div><b>${C.hl(u.name, q)}</b><div class="muted small">@${C.hl(u.username, q)}</div></div></div></td>
      <td><span class="chip ${u.role === 'admin' ? 'bad' : u.role === 'collector' ? 'info' : ''}">${esc(C.userRole(u))}</span></td><td>${esc(pName(u.brgy))}</td><td class="small">${u.phone ? `<div>${ic('phone')} ${esc(u.phone)}</div>` : ''}${u.email ? `<div class="muted">${ic('mail')} ${C.hl(u.email, q)}</div>` : ''}${u.hasGoogle ? '<span class="chip gray">Google</span>' : ''}${!u.phone && !u.email ? '<span class="muted">—</span>' : ''}</td>
      <td style="text-align:right;white-space:nowrap">${canRemove(u) ? `<button class="btn danger sm" data-a="deluser" data-id="${u.id}" data-name="${esc(u.name)}" aria-label="Remove ${esc(u.name)}">${ic('trash')} Remove</button>` : ''}</td></tr>`).join('')
      : `<tr><td colspan="5"><div class="empty">${ic('search')}No user found${q ? ' for “' + esc(q) + '”' : ''}.</div></td></tr>`;
    const c = document.getElementById('ucount'); if (c) c.textContent = C.U.total + ' user' + (C.U.total === 1 ? '' : 's');
  }

  const repRow = (r) => `<tr class="rrow ${C.stClass(r.status)}" data-a="viewrep" data-id="${r.id}" tabindex="0"><td><div class="ucell">${C.avatar(r, 'sm')}<div><b>${esc(r.userName)}</b><div class="muted small">${esc(pName(r.brgy))}</div></div></div></td><td>${esc(r.type)} ${r.dest === 'municipal' ? '<span class="chip info" style="margin-left:4px">Municipal</span>' : ''}${r.details ? `<div class="muted small clamp">${esc(r.details)}</div>` : ''}</td><td>${esc(r.location || '—')}</td>
    <td>${r.photoId ? `<img src="/api/images/${r.photoId}" alt="Photo" class="mini-photo" loading="lazy">` : '<span class="muted">—</span>'}</td><td class="muted">${C.fmtAgo(r.at)}</td>
    <td><select class="st ${C.stClass(r.status)}" data-change="status" data-id="${r.id}" aria-label="Status">${['Sent', 'Being checked', 'Fixed'].map((x) => `<option ${x === r.status ? 'selected' : ''}>${x}</option>`).join('')}</select></td></tr>`;

  function dash() {
    const S = C.S, u = S.user, at = AT(), R = S.reports, t = C.todayIdx();
    const todayList = S.schedules.filter((s) => s.days.includes(t) && (at !== 'barangay' || s.id === u.brgy));
    const sent = R.filter((r) => r.status === 'Sent').length, chk = R.filter((r) => r.status === 'Being checked').length, fix = R.filter((r) => r.status === 'Fixed').length, tot = R.length || 1;
    const a = sent / tot * 100, b = a + chk / tot * 100, pct = R.length ? Math.round(fix / R.length * 100) : 0;
    const by = {}; R.forEach((r) => { by[r.brgy] = (by[r.brgy] || 0) + 1; });
    const top = Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 5), mx = top.length ? top[0][1] : 1;
    const hello = 'Magandang araw, ' + (at === 'super' ? 'Municipal Admin' : esc(u.name)) + '!';
    if (at === 'management') {
      const duty = S.collectorAreas.filter((x) => x.day === t), names = {}; C.U.col.forEach((c) => { names[c.id] = c.name; });
      const onDuty = [...new Set(duty.map((x) => x.collectorId))];
      return `<div class="dash-hero"><div><div class="hl">${C.DAYS_FULL[t].toUpperCase()}</div><h2>${hello}</h2><p>${onDuty.length ? `<b>${onDuty.length} collector${onDuty.length === 1 ? '' : 's'}</b> ang naka-duty ngayong araw.` : 'Walang naka-assign na collector ngayong araw.'}</p>
        <div class="hero-actions"><button class="btn gold sm" data-a="nav" data-v="collectors">${ic('truck')} Collector schedule</button><button class="btn sm ghost-w" data-a="nav" data-v="feedback">${ic('star')} View feedback</button></div></div>
        <div class="hero-ring" style="--v:${C.U.col.length ? Math.round(onDuty.length / C.U.col.length * 100) : 0}"><b>${C.U.col.length ? Math.round(onDuty.length / C.U.col.length * 100) : 0}%</b><small>on duty today</small></div></div>
        <div class="stats"><div class="stat"><div class="ico">${ic('truck')}</div><div><span>Collectors</span><b id="cntRes">${C.U.counts == null ? '…' : C.U.counts}</b></div></div>
        <div class="stat"><div class="ico ok">${ic('checkc')}</div><div><span>On duty today</span><b>${onDuty.length}</b></div></div>
        <div class="stat"><div class="ico gold">${ic('pin')}</div><div><span>Areas today</span><b>${new Set(duty.map((x) => x.brgy)).size}</b></div></div>
        <div class="stat"><div class="ico warn">${ic('star')}</div><div><span>Feedback</span><b><button class="btn ghost sm" data-a="nav" data-v="feedback">Open</button></b></div></div></div>
        <div class="panel"><div class="ph"><h2>On duty today</h2><span class="muted small">${C.fmtDate(C.todayDate())}</span></div>${onDuty.length ? onDuty.map((id) => `<div class="row between tc"><div class="bold">${esc(names[id] || 'Collector')}</div><div>${duty.filter((x) => x.collectorId === id).map((x) => `<span class="chip" style="margin-left:4px">${esc(pName(x.brgy))}</span>`).join('')}</div></div>`).join('') : `<div class="empty">${ic('leaf')}No collector assigned today.</div>`}</div>`;
    }
    return `<div class="dash-hero"><div><div class="hl">${C.DAYS_FULL[t].toUpperCase()}</div><h2>${hello}</h2>
        <p>${sent + chk ? `May <b>${sent + chk} reklamo</b> na kailangan pang aksyunan.` : 'Wala nang bukas na reklamo.'} ${todayList.length ? (at === 'barangay' ? 'May collection sa barangay mo ngayong araw.' : `${todayList.length} barangay ang may collection ngayong araw.`) : 'Walang naka-schedule na collection ngayong araw.'}</p>
        <div class="hero-actions"><button class="btn gold sm" data-a="nav" data-v="reports">${ic('flag')} View reports</button><button class="btn sm ghost-w" data-a="nav" data-v="ann">${ic('megaphone')} Post announcement</button></div></div>
      <div class="hero-ring" style="--v:${pct}"><b>${pct}%</b><small>reports fixed</small></div></div>
      <div class="stats">
      <div class="stat"><div class="ico">${ic('users')}</div><div><span>Residents</span><b id="cntRes">${C.U.counts == null ? '…' : C.U.counts}</b></div></div>
      <div class="stat"><div class="ico warn">${ic('alert')}</div><div><span>Open reports</span><b>${sent + chk}</b></div></div>
      <div class="stat"><div class="ico ok">${ic('checkc')}</div><div><span>Fixed reports</span><b>${fix}</b></div></div>
      <div class="stat"><div class="ico gold">${ic('truck')}</div><div><span>Barangays today</span><b>${todayList.length}</b></div></div></div>
      <div class="grid2 eq">
        <div class="panel"><div class="ph"><h2>Latest reports</h2><button class="btn ghost sm" data-a="nav" data-v="reports">View all</button></div>
          ${R.length ? R.slice(0, 5).map((r) => `<div class="lr ${C.stClass(r.status)}" data-a="viewrep" data-id="${r.id}" tabindex="0">${C.avatar(r, 'sm')}<div class="grow"><div class="bold">${esc(r.userName)}</div><div class="muted small clamp">${esc(r.type)} · ${esc(pName(r.brgy))} · ${C.fmtAgo(r.at)}</div></div>${C.statusChip(r.status)}</div>`).join('') : `<div class="empty">${ic('flag')}No reports yet.</div>`}</div>
      <div class="panel"><div class="ph"><h2>Report status</h2></div>
        <div class="donut" style="background:conic-gradient(var(--warn) 0 ${a}%,var(--info) ${a}% ${b}%,var(--ok) ${b}% 100%);${R.length ? '' : 'background:var(--p-soft)'}"><b>${R.length}<small>total</small></b></div>
        <div class="row between small lg-row"><span class="chip s-sent"><span class="dot"></span>Sent</span><b>${sent}</b></div><div class="row between small lg-row"><span class="chip s-check"><span class="dot"></span>Being checked</span><b>${chk}</b></div><div class="row between small lg-row"><span class="chip s-fixed"><span class="dot"></span>Fixed</span><b>${fix}</b></div></div>
      </div>
      <div class="grid2 eq ${at === 'barangay' ? 'one' : ''}">
        ${at === 'barangay' ? '' : `<div class="panel"><div class="ph"><h2>Most reports by barangay</h2></div>${top.length ? top.map(([k, n]) => `<div class="barrow"><span class="nm">${esc(pName(k))}</span><div class="progress"><i style="width:${n / mx * 100}%"></i></div><b>${n}</b></div>`).join('') : '<div class="empty">No data yet.</div>'}</div>`}
        <div class="panel"><div class="ph"><h2>Today’s collection</h2><span class="muted small">${C.fmtDate(C.todayDate())}</span></div>${todayList.length ? todayList.map((s2) => `<div class="row between tc"><div><div class="bold">${esc(s2.name)}</div><div class="muted small">${C.fmtTime(s2.time)}</div></div><span class="chip gray">${ic('clock')} ${C.fmtTime(s2.time)}</span></div>`).join('') : `<div class="empty">${ic('leaf')}No collection today.</div>`}</div></div>`;
  }
  function reports() {
    const f = C.S.rfilter || 'All', R = C.S.reports, list = R.filter((r) => f === 'All' || r.status === f);
    const cnt = (x) => x === 'All' ? R.length : R.filter((r) => r.status === x).length;
    return `<div class="panel"><div class="ph"><div class="filters">${['All', 'Sent', 'Being checked', 'Fixed'].map((x) => `<button class="fchip ${x !== 'All' ? C.stClass(x) : ''} ${f === x ? 'on' : ''}" data-a="rfilter" data-f="${x}">${x} <span class="cnt">${cnt(x)}</span></button>`).join('')}</div><span class="muted small">Click a report to view it</span>${AT() === 'barangay' ? `<button class="btn sm" data-a="newreport">${ic('plus')} Report a problem</button>` : ''}</div>
      ${list.length ? `<div class="tw"><table class="rt"><thead><tr><th>Resident</th><th>Problem</th><th>Location</th><th>Photo</th><th>When</th><th>Status</th></tr></thead><tbody>${list.map(repRow).join('')}</tbody></table></div>` : `<div class="empty">${ic('flag')}No reports here.</div>`}</div>`;
  }
  function schedRows() {
    const q = (C.S.sq || '').trim().toLowerCase(), list = C.S.schedules.filter((s) => s.name.toLowerCase().includes(q));
    return list.length ? list.map((s) => `<tr><td class="bold">${C.hl(s.name, C.S.sq || '')}</td><td>${C.DAY_ORDER.filter((d) => s.days.includes(d)).map((d) => `<span class="chip" style="margin-right:4px">${C.DAYS[d]}</span>`).join('')}</td><td>${C.fmtTime(s.time)}</td><td style="text-align:right"><button class="btn ghost sm" data-a="editsched" data-id="${s.id}">${ic('edit')} Edit</button></td></tr>`).join('')
      : `<tr><td colspan="4"><div class="empty">${ic('search')}No barangay found${q ? ' for “' + esc(C.S.sq) + '”' : ''}.</div></td></tr>`;
  }
  function paintSched() { const el = document.getElementById('srows'); if (el) el.innerHTML = schedRows(); const c = document.getElementById('scount'); if (c) c.textContent = C.S.schedules.filter((s) => s.name.toLowerCase().includes((C.S.sq || '').trim().toLowerCase())).length + ' barangays'; }
  function schedules() {
    return `<div class="panel"><div class="ph"><div class="iw" style="flex:1;min-width:240px;max-width:420px">${ic('search')}<input class="input" style="margin:0" id="ssearch" placeholder="Search barangay…" value="${esc(C.S.sq || '')}" autocomplete="off" aria-label="Search barangay"></div><span class="muted small" id="scount">${C.S.schedules.length} barangays</span></div>
      <div class="tw"><table><thead><tr><th>Barangay</th><th>Days</th><th>Time</th><th></th></tr></thead><tbody id="srows">${schedRows()}</tbody></table></div></div>`;
  }
  function collectors() {
    const A = C.S.collectorAreas, list = C.U.col;
    return `<div class="panel"><div class="ph"><div><h2>Collector schedule</h2><div class="muted small">Piliin kung anong barangay ang kokolektahan ng bawat collector sa bawat araw.</div></div>${AT() === 'management' || AT() === 'super' ? `<button class="btn sm" data-a="adduser">${ic('plus')} Add collector</button>` : ''}</div>
      ${list.length ? `<div class="colgrid">${list.map((c) => { const mine = A.filter((x) => x.collectorId === c.id);
        return `<div class="colcard"><div class="row">${C.avatar(c, 'sm')}<div class="grow"><b>${esc(c.name)}</b><div class="muted small">@${esc(c.username)}</div></div><button class="btn ghost sm" data-a="editareas" data-id="${c.id}">${ic('edit')} Schedule</button></div>
          <div class="wkmini">${C.DAY_ORDER.map((d) => { const l = mine.filter((x) => x.day === d); return `<div class="wkd ${l.length ? 'on' : ''} ${d === C.todayIdx() ? 'td' : ''}"><b>${C.DAYS[d]}</b><span>${l.length ? l.map((x) => esc(pName(x.brgy))).join(', ') : '—'}</span></div>`; }).join('')}</div></div>`; }).join('')}</div>` : `<div class="empty">${ic('truck')}${C.U.counts == null ? 'Loading…' : 'Wala pang collector. Pindutin ang Add collector.'}</div>`}</div>`;
  }
  function announcements() {
    return `<div class="grid2"><div class="panel"><div class="ph"><h2>Posted announcements</h2></div>${C.S.announcements.length ? C.S.announcements.map((a) => `<div class="card tint"><div class="row between" style="align-items:flex-start;gap:12px"><span class="tile t3">${ic('megaphone')}</span><div class="grow"><div class="title">${esc(a.title)}</div><p class="small muted" style="margin-top:3px">${esc(a.message)}</p><div class="small muted" style="margin-top:6px">${a.brgy ? ic('pin') + ' ' + esc(pName(a.brgy)) : ic('flag') + ' Calauan'} · ${C.fmtAgo(a.at)}</div></div>${AT() !== 'barangay' || a.brgy === C.S.user.brgy ? `<button class="btn danger sm" data-a="delann" data-id="${a.id}" aria-label="Delete">${ic('trash')}</button>` : ''}</div></div>`).join('') : `<div class="empty">${ic('megaphone')}No announcements yet.</div>`}</div>
      <div class="panel"><div class="ph"><h2>New announcement</h2></div><form data-form="ann" novalidate><label class="f" style="margin-top:0">Title<input class="input" name="title" maxlength="80" placeholder="e.g. No collection on Dec 25"></label><label class="f">Message<textarea class="input" name="message" maxlength="400" placeholder="Write the details…"></textarea></label>
      ${AT() === 'barangay' ? `<label class="f">Para kanino?<select class="input" name="brgy" disabled><option value="${C.S.user.brgy}">${esc(pName(C.S.user.brgy))}</option></select></label><div class="hint">Mapupunta ito sa mga taga-${esc(pName(C.S.user.brgy))}.</div>` : `<label class="f">Para kanino?<select class="input" name="brgy"><option value="">Calauan</option>${C.S.schedules.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>`}<div class="err hide" id="annerr"></div><button class="btn block" style="margin-top:14px" type="submit">${ic('megaphone')} Post announcement</button></form></div></div>`;
  }
  function users() {
    const r = C.U.role;
    return `<div class="panel"><div class="ph"><div class="iw" style="flex:1;min-width:240px;max-width:460px">${ic('search')}<input class="input" style="margin:0" id="usearch" placeholder="Type a name or username…" value="${esc(C.U.q)}" autocomplete="off" aria-label="Search users"><div class="ac hide" id="ubox" role="listbox"></div></div>
      <label class="sortsel">${ic('sort')}<select data-change="usort" aria-label="Sort users">${[['surname', 'Surname A–Z'], ['surname_desc', 'Surname Z–A'], ['name', 'First name A–Z'], ['newest', 'Newest added']].map((x) => `<option value="${x[0]}" ${C.U.sort === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>
      ${['super', 'municipal'].includes(AT()) ? `<div class="filters">${[['all', 'All'], ['resident', 'Residents'], ['collector', 'Collectors'], ['admin', 'Admins']].map((x) => `<button class="fchip ${r === x[0] ? 'on' : ''}" data-a="urole" data-r="${x[0]}">${x[1]}</button>`).join('')}</div>` : ''}
      ${['super', 'management'].includes(AT()) ? `<button class="btn sm" data-a="adduser">${ic('plus')} Add ${AT() === 'management' ? 'collector' : 'user'}</button>` : ''}</div>
      <div class="muted small" id="ucount" style="margin-bottom:6px">…</div>
      <div class="tw"><table class="rt"><thead><tr><th>User</th><th>Role</th><th>Barangay</th><th>Contact</th><th></th></tr></thead><tbody id="urows"><tr><td colspan="5"><div class="empty">Loading…</div></td></tr></tbody></table></div></div>`;
  }

  C.reportModal = function (r) {
    C.modal(`<div class="box wide rview" role="dialog" aria-modal="true" aria-label="Report details">
      <div class="row between" style="align-items:flex-start"><div><div class="lbl-s">REPORT #${r.id}</div><h2>${esc(r.type)}</h2></div><button class="icon-btn" data-a="close" aria-label="Close">${ic('x')}</button></div>
      <div class="rv-st ${C.stClass(r.status)}">${C.statusChip(r.status)}${r.forwarded ? `<span class="chip info">${ic('truck')} With the collectors</span>` : ''}<span class="muted small">${new Date(r.at).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila' })} · ${C.fmtAgo(r.at)}</span></div>
      ${r.photoId ? `<img class="rv-photo" src="/api/images/${r.photoId}" alt="Photo of the problem" data-a="zoom" data-src="/api/images/${r.photoId}">` : `<div class="rv-nophoto">${ic('image')}No photo attached</div>`}
      <div class="rv-grid">
        <div><span>Reported by</span><div class="ucell">${C.avatar(r, 'sm')}<b>${esc(r.userName)}</b></div></div>
        <div><span>Contact</span><b>${esc(r.userPhone || '—')}</b></div>
        <div><span>Barangay</span><b>${esc(pName(r.brgy))}</b></div>
        <div><span>Sent to</span><b>${esc(C.destName(r))}</b></div>
        <div><span>Exact location</span><b>${esc(r.location || '—')}</b></div></div>
      <div class="rv-d"><span>Details</span><p>${r.details ? esc(r.details) : '<i class="muted">No details written.</i>'}</p></div>
      <label class="f">Update status<select class="st ${C.stClass(r.status)}" style="display:flex;align-items:center;margin-top:6px;width:100%;padding:11px 34px 11px 14px" data-change="status" data-id="${r.id}">${['Sent', 'Being checked', 'Fixed'].map((x) => `<option ${x === r.status ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <div class="actions"><button class="btn ghost" data-a="close">Close</button>${AT() === 'barangay' && r.dest === 'barangay' ? `<button class="btn ${r.forwarded ? 'ghost' : ''}" data-a="fwd" data-id="${r.id}" data-on="${r.forwarded ? 0 : 1}">${ic('truck')} ${r.forwarded ? 'Take back from collectors' : 'Send to collectors'}</button>` : ''}</div></div>`);
  };
  const canReset = (u) => AT() === 'super' ? u.id !== C.S.user.id : AT() === 'barangay' ? u.role === 'resident' : AT() === 'management' && u.role === 'collector';
  C.userModal = function (u) {
    C.modal(`<div class="box wide rview" role="dialog" aria-modal="true" aria-label="User details">
      <div class="row between" style="align-items:flex-start"><div><div class="lbl-s">${esc(C.userRole(u)).toUpperCase()}</div><h2>${esc(u.name)}</h2></div><button class="icon-btn" data-a="close" aria-label="Close">${ic('x')}</button></div>
      <div class="uv-head">${C.avatar(u, 'xl')}<div><b>@${esc(u.username)}</b><div class="muted small">${esc(pName(u.brgy))}</div>${u.hasGoogle ? '<span class="chip gray" style="margin-top:6px">Google account</span>' : ''}</div></div>
      <div class="rv-grid">
        <div><span>Role</span><b>${esc(C.userRole(u))}</b></div>
        <div><span>Barangay</span><b>${esc(pName(u.brgy))}</b></div>
        <div><span>Mobile number</span><b>${esc(u.phone || '—')}</b></div>
        <div><span>Email</span><b style="word-break:break-all">${esc(u.email || '—')}</b></div></div>
      <div class="actions">${canReset(u) ? `<button class="btn" data-a="resetpw" data-id="${u.id}" data-name="${esc(u.name)}">${ic('lock')} Reset password</button>` : ''}${canRemove(u) ? `<button class="btn danger" data-a="deluser" data-id="${u.id}" data-name="${esc(u.name)}">${ic('trash')} Remove</button>` : ''}<button class="btn ghost" data-a="close">Close</button></div></div>`);
  };
  /* Schedule ng isang collector: piliin ang araw, tapos ang mga barangay */
  C.CA = null;
  function caBody() {
    const k = C.CA, cnt = (d) => k.map[d].size;
    return `<div class="catabs">${C.DAY_ORDER.map((d) => `<button type="button" class="catab ${k.day === d ? 'on' : ''}" data-a="caday" data-d="${d}">${C.DAYS[d]}${cnt(d) ? `<i>${cnt(d)}</i>` : ''}</button>`).join('')}</div>
      <div class="muted small" style="margin:10px 0 8px">Piliin ang mga barangay na kokolektahan tuwing <b>${C.DAYS_FULL[k.day]}</b>:</div>
      <div class="cabr">${C.S.schedules.map((s) => `<button type="button" class="cab ${k.map[k.day].has(s.id) ? 'on' : ''}" data-a="cabrgy" data-id="${s.id}">${k.map[k.day].has(s.id) ? ic('check') : ''}${esc(s.name)}</button>`).join('')}</div>`;
  }
  C.changes.usort = (el) => { C.U.sort = el.value; loadUsers(); };
  Object.assign(C.actions, {
    resetpw(el) {
      const tmp = 'Cal-' + Math.random().toString(36).slice(2, 6) + Math.floor(10 + Math.random() * 89);
      C.modal(`<form class="box" data-form="resetpw" data-id="${el.dataset.id}" novalidate><h2>Reset password</h2><p class="muted small">Magtakda ng temporary password para kay <b>${esc(el.dataset.name)}</b>. Ibigay ito sa kanya at ipapalit niya sa Profile pagkatapos mag-log in.</p>
        <label class="f">Temporary password<input class="input" name="password" type="text" value="${tmp}" autocomplete="off" required></label>
        <div class="err hide" id="rperr"></div><div class="actions"><button type="button" class="btn ghost" data-a="close">Cancel</button><button class="btn" type="submit">${ic('check')} Save password</button></div></form>`);
    },
    viewuser(el) { const u = C.U.users.find((x) => x.id == el.dataset.id); if (u) C.userModal(u); },
    side() { const c = !document.getElementById('adm').classList.contains('side-closed'); document.getElementById('adm').classList.toggle('side-closed', c); C.S.sideClosed = c; try { localStorage.setItem('cal_side', c ? 'closed' : 'open'); } catch (e) {} const h = document.querySelector('.hamb'); if (h) h.setAttribute('aria-expanded', String(!c)); },
    rfilter(el) { C.S.rfilter = el.dataset.f; C.render(); },
    async fwd(el) {
      const r = C.S.reports.find((x) => x.id == el.dataset.id); if (!r) return; const on = el.dataset.on === '1';
      try { await C.api('PUT', '/reports/' + r.id + '/forward', { forwarded: on }); r.forwarded = on; C.closeModal(); C.toast(on ? 'Report sent to the collectors.' : 'Report taken back from the collectors.'); C.render(); }
      catch (e) { C.toast(e.message, true); }
    },
    newreport() {
      C.modal(`<form class="box" data-form="repnew" novalidate><h2>Report a problem</h2><p class="muted small">Makikita lang ito ng <b>Collector Management</b> at <b>Municipal Admin</b>.</p>
        <label class="f">What happened?</label><div class="opts">${['Truck did not come', 'Garbage pile-up', 'Missed pickup', 'Other'].map((t, i) => `<label class="opt"><input type="radio" name="type" value="${t}" ${i === 1 ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        <label class="f">Exact location <span class="req">*</span><input class="input" name="location" maxlength="80" placeholder="e.g. Purok 3, beside the sari-sari store" required></label>
        <label class="f">Details<textarea class="input" name="details" maxlength="300" placeholder="Tell us more…"></textarea></label>
        <div class="err hide" id="rnerr"></div><div class="actions"><button type="button" class="btn ghost" data-a="close">Cancel</button><button class="btn" type="submit">${ic('send')} Send report</button></div></form>`);
    },
    viewrep(el, e) { if (e && e.target.closest('select')) return; const r = C.S.reports.find((x) => x.id == el.dataset.id); if (r) C.reportModal(r); },
    urole(el) { C.U.role = el.dataset.r; document.querySelectorAll('[data-a=urole]').forEach((b) => b.classList.toggle('on', b === el)); loadUsers(); },
    editsched(el) {
      const s = C.sched(el.dataset.id);
      C.modal(`<form class="box" data-form="sched" data-id="${s.id}" novalidate><h2>${esc(s.name)}</h2><p class="muted small">Choose collection days and time.</p>
        <label class="f">Days</label><div class="days">${C.DAY_ORDER.map((d) => `<label class="opt"><input type="checkbox" name="d" value="${d}" ${s.days.includes(d) ? 'checked' : ''}><span>${C.DAYS[d]}</span></label>`).join('')}</div>
        <label class="f">Time<input class="input" type="time" name="time" value="${s.time}" required></label><div class="err hide" id="serr"></div>
        <div class="actions"><button type="button" class="btn ghost" data-a="close">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
    },
    close() { C.closeModal(); },
    editareas(el) {
      const c = C.U.col.find((x) => x.id == el.dataset.id); if (!c) return;
      const map = {}; C.DAY_ORDER.forEach((d) => { map[d] = new Set(C.S.collectorAreas.filter((x) => x.collectorId === c.id && x.day === d).map((x) => x.brgy)); });
      C.CA = { id: c.id, day: C.todayIdx() === 0 ? 1 : C.todayIdx(), map };
      C.modal(`<div class="box wide" role="dialog" aria-modal="true" aria-label="Collector schedule"><h2>${esc(c.name)}</h2><p class="muted small">Collector schedule: anong barangay siya sa bawat araw.</p><div id="cabody">${caBody()}</div><div class="err hide" id="caerr"></div>
        <div class="actions"><button type="button" class="btn ghost" data-a="close">Cancel</button><button type="button" class="btn" data-a="casave">Save schedule</button></div></div>`);
    },
    caday(el) { C.CA.day = +el.dataset.d; document.getElementById('cabody').innerHTML = caBody(); },
    cabrgy(el) { const set = C.CA.map[C.CA.day]; if (set.has(el.dataset.id)) set.delete(el.dataset.id); else set.add(el.dataset.id); document.getElementById('cabody').innerHTML = caBody(); },
    async casave(el) {
      const k = C.CA, areas = []; C.DAY_ORDER.forEach((d) => k.map[d].forEach((b) => areas.push({ day: d, brgy: b })));
      C.busy(el, true, 'Saving…');
      try { await C.api('PUT', '/collector-areas/' + k.id, { areas }); C.S.collectorAreas = C.S.collectorAreas.filter((x) => x.collectorId !== k.id).concat(areas.map((a) => ({ collectorId: k.id, day: a.day, brgy: a.brgy }))); C.closeModal(); C.toast('Collector schedule saved'); C.render(); }
      catch (e) { C.busy(el, false); const er = document.getElementById('caerr'); er.classList.remove('hide'); er.textContent = e.message; }
    },
    adduser() {
      const mg = AT() === 'management';
      C.modal(`<form class="box" data-form="adduser" novalidate><h2>${mg ? 'Add collector' : 'Add user'}</h2><p class="muted small">${mg ? 'Create a collector account.' : 'Create a collector or another admin account.'}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">First name<input class="input" name="firstName" maxlength="30" required></label><label class="f">Surname<input class="input" name="surname" maxlength="30" required></label></div><label class="f">Username<input class="input" name="username" autocapitalize="none" required></label>
        <label class="f">Password<input class="input" name="password" type="text" placeholder="At least 6 characters" required></label>
        <div class="g2"><label class="f">Mobile <span class="muted">(optional)</span><input class="input" name="phone" type="tel" placeholder="09XX XXX XXXX"></label><label class="f">Email <span class="muted">(optional)</span><input class="input" name="email" type="email"></label></div>
        ${mg ? '<input type="hidden" name="role" value="collector">' : `<label class="f">Role<select class="input" name="role"><option value="collector">Collector</option><option value="admin">Admin</option><option value="resident">Resident</option></select></label>`}
        <div id="brgyrow" class="hide"><label class="f">Barangay<select class="input" name="brgy">${C.S.schedules.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label></div>
        <div class="err hide" id="uerr"></div><div class="actions"><button type="button" class="btn ghost" data-a="close">Cancel</button><button class="btn" type="submit">Create</button></div></form>`);
    },
    async deluser(el) {
      if (!(await C.confirm({ title: 'Remove ' + el.dataset.name + '?', text: 'Their account, photos and reports will be deleted. This cannot be undone.', yes: 'Yes, remove', icon: 'trash', danger: true }))) return;
      try { await C.api('DELETE', '/users/' + el.dataset.id); C.toast('User removed'); loadUsers(); loadCounts(); } catch (e) { C.toast(e.message, true); }
    },
    async delann(el) {
      if (!(await C.confirm({ title: 'Delete this announcement?', yes: 'Delete', icon: 'trash', danger: true }))) return;
      try { await C.api('DELETE', '/announcements/' + el.dataset.id); C.S.announcements = C.S.announcements.filter((a) => a.id != el.dataset.id); C.toast('Announcement deleted'); C.render(); } catch (e) { C.toast(e.message, true); }
    }
  });
  C.forms.repnew = async function (f) {
    const er = document.getElementById('rnerr'), btn = f.querySelector('[type=submit]'); C.busy(btn, true, 'Sending…');
    try { const d = Object.fromEntries(new FormData(f)); const r = await C.api('POST', '/reports', { type: d.type, location: d.location, details: d.details }); C.S.reports.unshift(r.report); C.closeModal(); C.toast('Report sent to Collector Management and Municipal Admin.'); C.render(); }
    catch (e) { C.busy(btn, false); er.classList.remove('hide'); er.textContent = e.message; }
  };
  C.forms.resetpw = async function (f) {
    const er = document.getElementById('rperr'), btn = f.querySelector('[type=submit]'); C.busy(btn, true, 'Saving…');
    try { await C.api('PUT', '/users/' + f.dataset.id + '/password', { password: f.password.value }); C.closeModal(); C.toast('Password updated. Ibigay sa user ang temporary password.'); }
    catch (e) { C.busy(btn, false); er.classList.remove('hide'); er.textContent = e.message; }
  };
  document.addEventListener('change', (e) => { if (e.target.name === 'role' && e.target.form && e.target.form.dataset.form === 'adduser') document.getElementById('brgyrow').classList.toggle('hide', e.target.value !== 'resident'); });

  Object.assign(C.forms, {
    async sched(f) {
      const days = [...f.querySelectorAll('[name=d]:checked')].map((x) => +x.value), er = f.querySelector('#serr');
      if (!days.length) { er.classList.remove('hide'); er.textContent = 'Pick at least one day.'; return; }
      try { await C.api('PUT', '/schedules/' + f.dataset.id, { days, time: f.time.value }); const s = C.sched(f.dataset.id); s.days = [...days].sort((a, b) => C.DAY_ORDER.indexOf(a) - C.DAY_ORDER.indexOf(b)); s.time = f.time.value; C.closeModal(); C.toast('Schedule updated'); C.render(); }
      catch (e) { er.classList.remove('hide'); er.textContent = e.message; }
    },
    async ann(f) {
      const er = f.querySelector('#annerr'), d = Object.fromEntries(new FormData(f));
      if (!d.title.trim() || !d.message.trim()) { er.classList.remove('hide'); er.textContent = 'Please write a title and a message.'; return; }
      try { await C.api('POST', '/announcements', d); await C.refresh(true); C.toast('Announcement posted'); C.render(); } catch (e) { er.classList.remove('hide'); er.textContent = e.message; }
    },
    async adduser(f) {
      const er = f.querySelector('#uerr'), d = Object.fromEntries(new FormData(f));
      if (d.role !== 'resident') delete d.brgy; if (!d.phone) delete d.phone; if (!d.email) delete d.email;
      try { await C.api('POST', '/users', d); C.closeModal(); C.toast('User created'); C.U.q = d.username; C.U.role = 'all'; if (C.S.view === 'collectors') loadCollectors(); else C.render(); } catch (e) { er.classList.remove('hide'); er.textContent = e.message; }
    }
  });
})(window.CAL);
