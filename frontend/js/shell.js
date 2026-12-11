/* ===== Shared: schedule math, mobile shell, report card ===== */
(function (C) {
  const { ic, esc } = C;
  C.sched = (id) => (C.S.schedules || []).find((s) => s.id === id);
  C.todayIdx = () => new Date(C.S.today + 'T00:00:00').getDay();
  C.nextPickup = function (s) {
    if (!s || !s.days.length) return null;
    const t = C.todayIdx();
    for (let o = 0; o < 7; o++) { const d = (t + o) % 7; if (s.days.includes(d)) return { offset: o, day: d }; }
    return null;
  };
  C.pickupText = (n) => !n ? 'No schedule' : n.offset === 0 ? 'Today' : n.offset === 1 ? 'Tomorrow' : C.DAYS_FULL[n.day];
  C.todayDate = () => new Date(C.S.today + 'T00:00:00');
  C.addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  C.fmtDate = (d, o) => d.toLocaleDateString('en-PH', o || { month: 'short', day: 'numeric' });
  C.weekDates = () => { const t = C.todayDate(), mon = C.addDays(t, -((t.getDay() + 6) % 7)); return C.DAY_ORDER.map((_, i) => C.addDays(mon, i)); };
  C.pickupDate = (n) => n ? C.addDays(C.todayDate(), n.offset) : null;
  /* Linggong kalendaryo ng collection: may petsa, truck sa araw ng collection, linya sa paligid ng ngayon */
  C.weekDots = (s, o) => {
    o = Object.assign({ dates: true, legend: true }, o || {});
    const ds = C.weekDates(), t = C.todayDate();
    const cells = C.DAY_ORDER.map((d, i) => { const on = s && s.days.includes(d), td = ds[i].toDateString() === t.toDateString();
      return `<div class="day ${on ? 'on' : ''} ${td ? 'today' : ''} ${o.dates ? 'dated' : ''}" role="listitem" aria-label="${C.DAYS_FULL[d]} ${C.fmtDate(ds[i])}${on ? ', collection day' : ''}${td ? ', today' : ''}"><span>${C.DAYS[d]}</span>${o.dates ? `<strong>${ds[i].getDate()}</strong>` : ''}${on ? C.ic('truck') : '<em></em>'}</div>`; }).join('');
    const range = `${C.fmtDate(ds[0])} – ${C.fmtDate(ds[6], { month: 'short', day: 'numeric', year: 'numeric' })}`;
    return `${o.dates ? `<div class="wrange">${C.ic('calendar')} ${range}</div>` : ''}<div class="week" role="list">${cells}</div>${o.legend ? `<div class="wlegend"><span><b class="k on"></b>Collection day</span><span><b class="k td"></b>Today</span></div>` : ''}`;
  };

  C.mobileShell = function ({ tabs, tab, hello, sub, body, short }) {
    const u = C.S.user, cur = tabs.find((t) => t[0] === tab), title = cur ? cur[1] : 'My profile';
    const date = C.fmtDate(C.todayDate(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    return `<div class="phone tab-${tab} ${C.S.sideClosed ? 'side-closed' : ''}" id="phone">
      <div class="dtop"><button class="icon-btn hamb" data-a="dside" aria-label="Open or close menu"><i></i><i></i><i></i></button><h1>${esc(title)}</h1><div class="tb-date">${ic('calendar')} ${date}</div>${C.themeBtn()}</div>
      <header class="hdr ${short ? 'short' : ''}">
      <div class="top"><div class="brand"><img class="seal" src="logos/seal.png" alt=""><span>C.A.L.A.U.A.N.</span></div>${C.themeBtn('glass')}</div>
      <div class="hello"><button class="icon-btn glass" style="padding:0;border-radius:50%;width:auto;height:auto;border:0;background:none" data-a="nav" data-v="profile" aria-label="My profile">${C.avatar(u)}</button>
      <div class="grow"><h1>${hello}</h1><p>${sub}</p></div></div></header>
      <main class="content v-${tab} ${short ? '' : 'pull'} view" id="view">${body}</main>
      <nav class="nav" aria-label="Main"><div class="side-brand"><img class="seal" src="logos/seal.png" alt=""><img src="logos/bangon.png" alt=""><div><b>C.A.L.A.U.A.N.</b><small>${esc(C.userRole(u))} panel</small></div></div><div class="side-lbl">MENU</div>${tabs.map((t) => `<button data-a="nav" data-v="${t[0]}" class="${tab === t[0] ? 'on' : ''}" ${tab === t[0] ? 'aria-current="page"' : ''}><span class="pill">${ic(t[2])}</span>${t[1]}</button>`).join('')}<button class="side-me ${tab === 'profile' ? 'on' : ''}" data-a="nav" data-v="profile" type="button">${C.avatar(u, 'sm')}<div><b>${esc(u.name)}</b><small>${esc(C.userRole(u))} · My profile</small></div></button></nav></div>`;
  };

  C.scheduleList = function (mine) {
    const q = (C.S.q || '').toLowerCase();
    const list = C.S.schedules.filter((s) => s.name.toLowerCase().includes(q));
    return `<div class="iw" style="margin-bottom:12px">${ic('search')}<input class="input" style="margin:0" data-input="sq" placeholder="Search barangay…" value="${esc(C.S.q || '')}"></div><div class="wlegend" style="margin:0 2px 12px"><span><b class="k on"></b>Collection day</span><span><b class="k td"></b>Today</span></div>` +
      (list.length ? list.map((s) => {
        const n = C.nextPickup(s);
        return `<div class="card" style="${s.id === mine ? 'border-color:var(--p);box-shadow:0 0 0 3px var(--p-ring)' : ''}"><div class="row between"><div class="title">${esc(s.name)}${s.id === mine ? ' <span class="chip">Your barangay</span>' : ''}</div><span class="chip gray">${C.pickupText(n)}</span></div>
        <div class="muted small" style="margin:6px 0 10px">${ic('clock')} ${C.fmtTime(s.time)}</div>${C.weekDots(s, { dates: false, legend: false })}</div>`;
      }).join('') : `<div class="empty">${ic('search')}No barangay found.</div>`);
  };

  C.destName = (r) => r.dest === 'municipal' ? 'Municipal Admin' : r.dest === 'management' ? 'Collector Management & Municipal Admin' : ((C.sched(r.brgy) || {}).name || 'Barangay') + ' Admin';
  C.reportCard = function (r, manage) {
    const idx = ['Sent', 'Being checked', 'Fixed'].indexOf(r.status), b = C.sched(r.brgy);
    return `<div class="card"><div class="rep-h"><div class="row grow">${manage ? C.avatar(r, 'sm') : ''}<div class="grow"><div class="title">${esc(r.type)}</div><div class="muted small">${manage ? esc(r.userName) + ' · ' : ''}${esc(b ? b.name : r.brgy)} · ${C.fmtAgo(r.at)}</div></div></div>${C.statusChip(r.status)}</div>
      <div style="margin-top:8px"><span class="chip ${r.dest === 'barangay' ? 'gray' : 'info'}">${ic('send')} Sent to ${esc(C.destName(r))}</span></div>
      ${r.location ? `<div class="small" style="margin-top:10px">${ic('pin')} ${esc(r.location)}</div>` : ''}
      ${r.details ? `<p class="small muted" style="margin-top:6px">${esc(r.details)}</p>` : ''}
      ${r.photoId ? `<img class="thumb" src="/api/images/${r.photoId}" alt="Photo of the problem" loading="lazy" data-a="zoom" data-src="/api/images/${r.photoId}">` : ''}
      ${manage ? `<label class="f" style="margin-top:12px">Update status<select class="mini input" style="padding:9px 12px" data-change="status" data-id="${r.id}">${['Sent', 'Being checked', 'Fixed'].map((s) => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>` : `<div class="steps" aria-hidden="true"><i class="on"></i><i class="${idx > 0 ? 'on' : ''}"></i><i class="${idx > 1 ? 'on' : ''}"></i></div>`}</div>`;
  };

  C.announcementCard = (a) => `<div class="card tint"><div class="row" style="align-items:flex-start;gap:12px"><span class="tile t3">${ic('megaphone')}</span><div class="grow"><div class="title">${esc(a.title)}</div><p class="small muted" style="margin-top:3px">${esc(a.message)}</p><div class="small muted" style="margin-top:6px">${a.brgy ? ic('pin') + ' ' + esc((C.sched(a.brgy) || {}).name || a.brgy) : ic('flag') + ' Calauan'} · ${C.fmtAgo(a.at)}</div></div></div></div>`;

  Object.assign(C.actions, {
    zoom(el) { C.lightbox(el.dataset.src); },
    nav(el) { C.S.settings = false; C.S.view = el.dataset.v; if (window.matchMedia('(max-width:860px)').matches) C.S.sideClosed = true; if (C.S.view === 'feedback') C.S.fb = null; C.render(); window.scrollTo(0, 0); if (C.S.view === 'feedback') C.loadFb(); },
    theme() { C.toggleTheme(); },
    dside() { C.S.sideClosed = !C.S.sideClosed; const p = document.getElementById('phone'); if (p) p.classList.toggle('side-closed', C.S.sideClosed); }
  });
  Object.assign(C.changes, {
    async status(el) {
      try { await C.api('PATCH', '/reports/' + el.dataset.id, { status: el.value }); const r = C.S.reports.find((x) => x.id == el.dataset.id); if (r) r.status = el.value; C.toast('Status updated: ' + el.value); const hadModal = !!document.getElementById('modal'); C.render(); if (hadModal && r && C.S.user.role === 'admin' && C.reportModal) C.reportModal(r); }
      catch (e) { C.toast(e.message, true); C.refresh(true); }
    }
  });
  Object.assign(C.inputs, { sq(el) { C.S.q = el.value; const pos = el.selectionStart; C.render(); const n = document.querySelector('[data-input=sq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } } });
})(window.CAL);
