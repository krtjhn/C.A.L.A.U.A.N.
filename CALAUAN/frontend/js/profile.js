/* ===== Profile (para sa Resident, Collector at Admin) ===== */
(function (C) {
  const { ic, esc } = C;
  C.pending = { avatar: null, remove: false };

  const editHTML = function (layout) {
    const u = C.S.user, res = u.role === 'resident';
    const av = C.pending.remove ? { name: u.name } : C.pending.avatar ? { name: u.name, avatarId: null, _src: C.pending.avatar } : u;
    const avatarHTML = C.pending.avatar ? `<span class="av xl"><img src="${C.pending.avatar}" alt=""></span>` : C.avatar(av, 'xl');
    const opts = C.S.schedules.map((s) => `<option value="${s.id}" ${s.id === u.brgy ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
    const hasPic = (u.avatarId && !C.pending.remove) || C.pending.avatar;
    const wide = layout === 'wide';
    const camera = `<label class="cam" title="Change picture" aria-label="Change profile picture">${ic('camera')}<input class="sr" type="file" accept="image/*" data-change="avatar"></label>`;
    const roleChip = `<span class="chip">${ic(u.role === 'admin' ? 'shield' : u.role === 'collector' ? 'truck' : 'home')}${C.roleLabel(u.role)}</span>${u.hasGoogle ? '<span class="chip gray">Google account</span>' : ''}`;
    const rm = hasPic ? `<button type="button" class="btn plain sm" data-a="rmavatar" style="margin-top:6px">Remove picture</button>` : '';
    const sideCard = `<aside class="pf-side"><div class="pf-banner"></div><div class="avwrap">${avatarHTML}${camera}</div><div class="pf-name">${esc(u.name)}</div><div class="muted small">@${esc(u.username)}</div><div class="chips">${roleChip}</div>${rm}
      <div class="info"><div>${ic('phone')} ${esc(u.phone || 'No mobile number')}</div><div>${ic('mail')} ${esc(u.email || 'No email')}</div><div>${ic('calendar')} Member since ${u.joinedAt ? new Date(u.joinedAt).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' }) : '—'}</div></div></aside>`;
    const fields = `<div class="card">
        <h3 style="font-size:15px">Personal information</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">First name<input class="input" name="firstName" value="${esc(C.nameSplit(u).first)}" maxlength="30" required></label><label class="f">Surname<input class="input" name="surname" value="${esc(C.nameSplit(u).sur)}" maxlength="30" required></label></div>
        <div class="g2"><label class="f">Mobile number<div class="iw">${ic('phone')}<input class="input" name="phone" type="tel" value="${esc(u.phone || '')}" placeholder="09XX XXX XXXX"></div></label>
        <label class="f">Email<div class="iw">${ic('mail')}<input class="input" name="email" type="email" value="${esc(u.email || '')}" placeholder="you@example.com"></div></label></div>
        <div class="hint">Optional. Kung makalimutan ang password, lumapit sa Barangay Admin para ma-reset ito.</div>
        ${res ? `<label class="f">Barangay<select class="input" name="brgy">${opts}</select></label>
        <label class="f">Location / address<div class="iw">${ic('pin')}<input class="input" name="address" value="${esc(u.address || '')}" maxlength="120" placeholder="e.g. Purok 2, near the chapel"></div></label>
        <div class="hint">This helps collectors find your area faster.</div>` : ''}
      </div>
      <div class="card">
        <h3 style="font-size:15px">Change password</h3>
        <div class="g2"><label class="f">Current password<div class="iw">${ic('lock')}<input class="input" type="password" name="currentPassword" autocomplete="current-password"></div></label>
        <label class="f">New password<div class="iw">${ic('lock')}<input class="input" type="password" name="newPassword" autocomplete="new-password" placeholder="At least 6 characters"></div></label></div>
        <div class="hint">Leave blank if you do not want to change it.</div>
      </div>
      <div class="err hide" id="pferr" role="alert"></div>`;
    if (wide) return `<form class="pf-wide" data-form="profile" novalidate>${sideCard}<div class="pf-main">${fields}<div class="actions-row"><button class="btn" type="submit">${ic('check')} Save changes</button><button class="btn danger" type="button" data-a="logout">${ic('logout')} Log out</button></div></div></form>`;
    return `<form data-form="profile" novalidate>
      <div class="card"><div class="profile-top">
        <div class="avwrap">${avatarHTML}<label class="cam" title="Change picture" aria-label="Change profile picture">${ic('camera')}<input class="sr" type="file" accept="image/*" data-change="avatar"></label></div>
        <b style="font-size:18px">${esc(u.name)}</b><span class="muted small">@${esc(u.username)}</span><span class="chip">${ic(u.role === 'admin' ? 'shield' : u.role === 'collector' ? 'truck' : 'home')}${C.roleLabel(u.role)}</span>${u.hasGoogle ? '<span class="chip gray">Google account</span>' : ''}
        ${hasPic ? `<button type="button" class="btn plain sm" data-a="rmavatar">Remove picture</button>` : ''}
      </div></div>
      <div class="card">
        <h3 style="font-size:15px">Personal information</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="f">First name<input class="input" name="firstName" value="${esc(C.nameSplit(u).first)}" maxlength="30" required></label><label class="f">Surname<input class="input" name="surname" value="${esc(C.nameSplit(u).sur)}" maxlength="30" required></label></div>
        <div class="g2"><label class="f">Mobile number<div class="iw">${ic('phone')}<input class="input" name="phone" type="tel" value="${esc(u.phone || '')}" placeholder="09XX XXX XXXX"></div></label>
        <label class="f">Email<div class="iw">${ic('mail')}<input class="input" name="email" type="email" value="${esc(u.email || '')}" placeholder="you@example.com"></div></label></div>
        <div class="hint">Optional. Kung makalimutan ang password, lumapit sa Barangay Admin para ma-reset ito.</div>
        ${res ? `<label class="f">Barangay<select class="input" name="brgy">${opts}</select></label>
        <label class="f">Location / address<div class="iw">${ic('pin')}<input class="input" name="address" value="${esc(u.address || '')}" maxlength="120" placeholder="e.g. Purok 2, near the chapel"></div></label>
        <div class="hint">This helps collectors find your area faster.</div>` : ''}
      </div>
      <div class="card">
        <h3 style="font-size:15px">Change password <span class="muted small">(optional)</span></h3>
        <label class="f">Current password<div class="iw">${ic('lock')}<input class="input" type="password" name="currentPassword" autocomplete="current-password"></div></label>
        <label class="f">New password<div class="iw">${ic('lock')}<input class="input" type="password" name="newPassword" autocomplete="new-password" placeholder="At least 6 characters"></div></label>
      </div>
      <div class="err hide" id="pferr" role="alert"></div>
      <button class="btn block" type="submit" style="margin-top:12px">${ic('check')} Save changes</button>
      <button class="btn danger block" type="button" data-a="logout">${ic('logout')} Log out</button>
    </form>`;
  };

  /* Profile = buod lang. Nasa gear (Settings) ang lahat ng edit. */
  C.profileHTML = function (layout) {
    if (C.S.settings) return `<button type="button" class="btn plain sm set-back" data-a="closeset">${ic('back')} Back to profile</button><h2 class="set-title">${ic('gear')} Settings</h2>${editHTML(layout)}`;
    const u = C.S.user, brgy = (C.S.schedules.find((x) => x.id === u.brgy) || {}).name;
    const row = (i, label, v) => `<div class="pv-row">${ic(i)}<div><span>${label}</span><b>${esc(v || '—')}</b></div></div>`;
    return `<div class="card pv"><button type="button" class="icon-btn pv-gear" data-a="openset" aria-label="Settings" title="Settings">${ic('gear')}</button>
      <div class="profile-top">${C.avatar(u, 'xl')}<b style="font-size:19px">${esc(u.name)}</b><span class="muted small">@${esc(u.username)}</span><span class="chip">${ic(u.role === 'admin' ? 'shield' : u.role === 'collector' ? 'truck' : 'home')}${esc(C.userRole(u))}</span></div>
      <div class="pv-list">${row('phone', 'Mobile number', u.phone)}${row('mail', 'Email', u.email)}${brgy ? row('pin', 'Barangay', brgy) : ''}${u.role === 'resident' ? row('home', 'Address', u.address) : ''}${row('calendar', 'Member since', u.joinedAt ? new Date(u.joinedAt).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' }) : '')}</div>
      <button class="btn danger block" type="button" data-a="logout">${ic('logout')} Log out</button></div>`;
  };

  Object.assign(C.actions, {
    openset() { C.S.settings = true; C.render(); window.scrollTo(0, 0); },
    closeset() { C.S.settings = false; C.pending = { avatar: null, remove: false }; C.render(); window.scrollTo(0, 0); },
    rmavatar() { C.pending = { avatar: null, remove: true }; C.render(); },
    async logout() {
      if (await C.confirm({ title: 'Are you sure you want to log out?', text: 'You will need to log in again to continue.', yes: 'Yes, log out', no: 'Stay logged in', icon: 'logout' })) {
        try { await C.api('POST', '/auth/logout'); } catch (e) {}
        C.S = { config: C.S.config }; C.loginState = { tab: 'login', role: 'resident', err: '' }; C.pending = { avatar: null, remove: false }; C.renderLogin();
      }
    }
  });
  Object.assign(C.changes, {
    async avatar(el) {
      const f = el.files && el.files[0]; if (!f) return;
      try { C.pending = { avatar: await C.resizeImage(f, 400, 0.85), remove: false }; keep(); } catch (e) { C.toast(e.message, true); }
    }
  });
  function keep() { const f = document.querySelector('form[data-form=profile]'); const v = f ? Object.fromEntries(new FormData(f)) : {}; C.render(); const n = document.querySelector('form[data-form=profile]'); if (n) for (const k in v) if (n[k] && n[k].type !== 'file') n[k].value = v[k]; }

  C.forms.profile = async function (form) {
    const d = Object.fromEntries(new FormData(form)), btn = form.querySelector('[type=submit]'), er = form.querySelector('#pferr');
    const body = { firstName: d.firstName, surname: d.surname, phone: d.phone, email: d.email };
    if ('brgy' in d) { body.brgy = d.brgy; body.address = d.address; }
    if (C.pending.avatar) body.avatar = C.pending.avatar; if (C.pending.remove) body.removeAvatar = true;
    if (d.newPassword) { body.newPassword = d.newPassword; body.currentPassword = d.currentPassword; }
    C.busy(btn, true, 'Saving…');
    try {
      const r = await C.api('PUT', '/profile', body); C.S.user = r.user; C.pending = { avatar: null, remove: false };
      C.toast('Profile saved'); C.S.settings = false; C.render();
    } catch (e) { C.busy(btn, false); er.classList.remove('hide'); er.innerHTML = ic('warn') + '<span>' + esc(e.message) + '</span>'; er.scrollIntoView({ block: 'center' }); }
  };
})(window.CAL);
