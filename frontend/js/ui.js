/* ===== UI helpers: icons, theme, modal, toast, image resize, api ===== */
window.CAL = window.CAL || {};
(function (C) {
  const P = {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/>',
    alert: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.01"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3.5-5.5 7-5.5s7 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 15c2.5.7 4 2.4 4 5"/>',
    truck: '<path d="M2 6h11v10H2zM13 9h5l4 4v3h-9"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    checkc: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    megaphone: '<path d="M3 10v4h4l8 5V5L7 10H3z"/><path d="M18 9a4 4 0 010 6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
    pin: '<path d="M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16v4z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.8M6.5 7.6A17 17 0 002 12s4 7 10 7c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 004.2 4.2"/>',
    moon: '<path d="M21 13.5A9 9 0 1110.5 3a7 7 0 0010.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    warn: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.01"/>',
    leaf: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15zM5 19l8-8"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>'
  };
  /* Duotone icons: may light na kulay sa loob ng hugis */
  Object.assign(P, {
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10" fill="currentColor" fill-opacity=".16"/><path d="M10 20v-6h4v6"/>',
    calendar: '<rect x="3" y="4" width="18" height="17" rx="3.5" fill="currentColor" fill-opacity=".16"/><path d="M8 2v4M16 2v4M3 10h18"/>',
    alert: '<path d="M12 3.2l9.6 17H2.4L12 3.2z" fill="currentColor" fill-opacity=".16"/><path d="M12 10v4.5M12 17.6v.01"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5z" fill="currentColor" fill-opacity=".16"/>',
    list: '<rect x="5" y="4" width="14" height="17" rx="3" fill="currentColor" fill-opacity=".16"/><path d="M9 3h6v3H9z"/><path d="M9 12h6M9 16h4"/>',
    user: '<circle cx="12" cy="8" r="4" fill="currentColor" fill-opacity=".16"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6" fill="currentColor" fill-opacity=".16"/>',
    users: '<circle cx="9" cy="8" r="3.5" fill="currentColor" fill-opacity=".16"/><path d="M2 20c0-3.5 3.5-5.5 7-5.5s7 2 7 5.5" fill="currentColor" fill-opacity=".16"/><path d="M16 4.5a3.5 3.5 0 010 7M18 15c2.5.7 4 2.4 4 5"/>',
    truck: '<path d="M2 6h11v10H2z" fill="currentColor" fill-opacity=".16"/><path d="M13 9h5l4 4v3h-9" fill="currentColor" fill-opacity=".16"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    megaphone: '<path d="M3 10v4h4l8 5V5L7 10H3z" fill="currentColor" fill-opacity=".16"/><path d="M18 9a4 4 0 010 6"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2.2" fill="currentColor" fill-opacity=".16"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2.2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2.2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.2" fill="currentColor" fill-opacity=".16"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" fill="currentColor" fill-opacity=".16"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" fill="currentColor" fill-opacity=".16"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="13" r="3.8"/>',
    pin: '<path d="M12 22s7-6.5 7-12a7 7 0 10-14 0c0 5.5 7 12 7 12z" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="10" r="2.5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3" fill="currentColor" fill-opacity=".16"/><path d="M3 7l9 6 9-6"/>',
    /* Theme: buwan na may kislap (light mode) at araw (dark mode) */
    moon: '<path d="M20.5 14.2A8.6 8.6 0 119.8 3.5a7 7 0 0010.7 10.7z" fill="currentColor" fill-opacity=".16"/><path d="M18 2.5v3.5M16.25 4.25h3.5"/>',
    sun: '<circle cx="12" cy="12" r="4.3" fill="currentColor" fill-opacity=".28"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
    leaf: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z" fill="currentColor" fill-opacity=".16"/><path d="M5 19l8-8"/>',
    bell: '<path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15z" fill="currentColor" fill-opacity=".16"/><path d="M10 21h4"/>'
  });
  P.sort = '<path d="M7 4v16M3.500 16.500L7 20l3.500-3.500M17 20V4M13.500 7.500L17 4l3.500 3.500"/>';
  P.send = '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>';
  P.info = '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>';
  P.gear = '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>';
  P.back = '<path d="M15 5l-7 7 7 7"/>';
  C.nameSplit = (u) => { const n = (u.name || '').trim(); let sur = (u.surname || '').trim(); if (!sur) { const i = n.lastIndexOf(' '); sur = i > 0 ? n.slice(i + 1) : ''; } const first = sur && n.endsWith(sur) ? n.slice(0, n.length - sur.length).trim() : n; return { first, sur }; };
  C.ic = (n, cls) => `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
  C.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const esc = C.esc;

  C.DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  C.DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  C.DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
  C.fmtTime = (t) => { const [h, m] = String(t || '00:00').split(':').map(Number); return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + ' ' + (h >= 12 ? 'PM' : 'AM'); };
  C.fmtAgo = (ms) => {
    const d = (Date.now() - ms) / 1000;
    if (d < 60) return 'just now'; if (d < 3600) return Math.floor(d / 60) + ' min ago';
    if (d < 86400) return Math.floor(d / 3600) + ' hr ago'; if (d < 604800) return Math.floor(d / 86400) + ' day(s) ago';
    return new Date(ms).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' });
  };
  C.initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  C.avatar = (u, cls) => {
    const id = u && (u.avatarId || u.userAvatar);
    return `<span class="av ${cls || ''}">${id ? `<img src="/api/images/${id}" alt="" loading="lazy">` : esc(C.initials(u && (u.name || u.userName)))}</span>`;
  };
  C.hl = (text, q) => {
    const t = String(text || ''); if (!q) return esc(t);
    const i = t.toLowerCase().indexOf(q.toLowerCase()); if (i < 0) return esc(t);
    return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length));
  };
  C.stClass = (s) => ({ Sent: 's-sent', 'Being checked': 's-check', Fixed: 's-fixed' }[s] || '');
  C.statusChip = (s) => `<span class="chip ${C.stClass(s)}"><span class="dot"></span>${esc(s)}</span>`;
  C.stars = (v, cls) => `<span class="stars ${cls || ''}" role="img" aria-label="${v} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => `<svg class="ic star ${v >= i - 0.25 ? 'on' : v >= i - 0.75 ? 'half' : ''}" viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/></svg>`).join('')}</span>`;
  C.userRole = (u) => u.role === 'admin' ? ({ super: 'Municipal Admin', municipal: 'Municipal Admin', management: 'Collector Management', barangay: 'Barangay Admin' }[u.adminType] || 'Admin') : C.roleLabel(u.role);
  C.roleLabel = (r) => ({ resident: 'Resident', collector: 'Collector', admin: 'Admin' }[r] || r);

  /* ---- Theme ---- */
  C.theme = () => document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  C.toggleTheme = () => {
    const n = C.theme() === 'dark' ? 'light' : 'dark';
    const h = document.documentElement; h.classList.add('theming'); setTimeout(() => h.classList.remove('theming'), 600);
    document.documentElement.setAttribute('data-theme', n);
    try { localStorage.setItem('cal_theme', n); } catch (e) {}
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = n === 'dark' ? '#0F0B1A' : '#6D28D9';
  };
  C.themeBtn = (cls) => `<button class="theme-btn ${cls || ''}" data-a="theme" aria-label="Switch light/dark mode" title="Light / Dark mode">${C.ic('moon', 'moon')}${C.ic('sun', 'sun')}</button>`;

  /* ---- Toast + modal ---- */
  let toastT;
  C.toast = (msg, bad) => {
    document.querySelectorAll('.toast').forEach((e) => e.remove());
    const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'status');
    t.innerHTML = C.ic(bad ? 'warn' : 'checkc') + '<span>' + esc(msg) + '</span>'; document.body.appendChild(t);
    clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2800);
  };
  C.closeModal = () => { const m = document.getElementById('modal'); if (m) m.remove(); };
  C.modal = (html, cls) => {
    C.closeModal();
    const m = document.createElement('div'); m.id = 'modal'; m.className = 'modal ' + (cls || '');
    m.innerHTML = html; m.addEventListener('mousedown', (e) => { if (e.target === m) C.closeModal(); });
    document.body.appendChild(m);
    const f = m.querySelector('[autofocus],input,select,textarea,button.btn'); if (f) f.focus();
    return m;
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') C.closeModal(); });
  C.confirm = ({ title, text, yes, no, icon, danger }) => new Promise((resolve) => {
    const m = C.modal(`<div class="box confirm" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="bubble ${danger ? 'bad' : ''}">${C.ic(icon || 'warn')}</div><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}
      <div class="actions"><button class="btn ghost" data-r="0">${esc(no || 'Cancel')}</button><button class="btn ${danger ? 'danger solid' : ''}" data-r="1" autofocus>${esc(yes || 'Yes')}</button></div></div>`);
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { C.closeModal(); resolve(b.dataset.r === '1'); } });
    const obs = new MutationObserver(() => { if (!document.body.contains(m)) { obs.disconnect(); resolve(false); } });
    obs.observe(document.body, { childList: true });
  });
  C.lightbox = (src) => C.modal(`<img src="${esc(src)}" alt="Photo">`, 'lightbox');

  /* ---- Image resize (bago i-upload) ---- */
  C.resizeImage = (file, maxDim, quality) => new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('Please choose an image file.'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      let { width: w, height: h } = img; const r = Math.min(1, maxDim / Math.max(w, h)); w = Math.round(w * r); h = Math.round(h * r);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url); resolve(cv.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Cannot read this image.')); };
    img.src = url;
  });

  /* ---- API ---- */
  C.api = async (method, path, body) => {
    let res;
    try {
      res = await fetch('/api' + path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
    } catch (e) { const er = new Error('No internet connection. Please try again.'); er.offline = true; throw er; }
    let data = null; try { data = await res.json(); } catch (e) {}
    if (!res.ok) { const er = new Error((data && data.error) || 'Something went wrong (' + res.status + ').'); er.status = res.status; throw er; }
    return data;
  };
  C.busy = (btn, on, label) => {
    if (!btn) return; if (on) { btn.dataset.l = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>' + (label ? esc(label) : ''); }
    else { btn.disabled = false; if (btn.dataset.l) btn.innerHTML = btn.dataset.l; }
  };

  /* ---- Live user search (autocomplete) ---- */
  C.userSearch = function (input, box, onPick) {
    let t, seq = 0, items = [], idx = -1, q = '';
    const close = () => { box.classList.add('hide'); idx = -1; };
    const paint = (res) => {
      items = res.users; idx = -1;
      box.innerHTML = items.length ? items.map((u, i) => `<div class="it" data-i="${i}" role="option">${C.avatar(u, 'sm')}<div class="grow"><b>${C.hl(u.name, q)}</b><small>@${C.hl(u.username, q)} · ${C.roleLabel(u.role)}${u.brgy ? ' · ' + esc(brgyName(u.brgy)) : ''}</small></div></div>`).join('') + (res.total > items.length ? `<div class="foot">Showing ${items.length} of ${res.total}. Keep typing to narrow down…</div>` : '')
        : `<div class="none">No user found for “${esc(q)}”.</div>`;
      box.classList.remove('hide');
    };
    const brgyName = (id) => { const s = (C.S.schedules || []).find((x) => x.id === id); return s ? s.name : id; };
    input.addEventListener('input', () => {
      q = input.value.trim(); clearTimeout(t); if (!q) return close();
      t = setTimeout(async () => { const my = ++seq; try { const r = await C.api('GET', '/users?limit=6&q=' + encodeURIComponent(q)); if (my === seq && input.value.trim() === q) paint(r); } catch (e) {} }, 150);
    });
    input.addEventListener('keydown', (e) => {
      const els = box.querySelectorAll('.it'); if (box.classList.contains('hide') || !els.length) { if (e.key === 'Escape') close(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length; els.forEach((x, i) => x.classList.toggle('on', i === idx)); els[idx].scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); const u = items[idx >= 0 ? idx : 0]; if (u) { close(); onPick(u, q); } }
      else if (e.key === 'Escape') close();
    });
    box.addEventListener('mousedown', (e) => { const it = e.target.closest('.it'); if (it) { e.preventDefault(); close(); onPick(items[+it.dataset.i], q); } });
    input.addEventListener('focus', () => { if (q && items.length) box.classList.remove('hide'); });
    document.addEventListener('click', (e) => { if (!box.contains(e.target) && e.target !== input) close(); });
  };
})(window.CAL);
