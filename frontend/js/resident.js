/* ===== Resident ===== */
(function (C) {
  const { ic, esc } = C;
  const TABS = [['home', 'Home', 'home'], ['schedule', 'Schedule', 'calendar'], ['report', 'Report', 'alert'], ['mine', 'My reports', 'list'], ['feedback', 'Rate', 'star'], ['profile', 'Profile', 'user']];
  C.reportDraft = { type: 'Garbage pile-up', location: '', details: '', photo: null, brgy: '', dest: 'barangay' };

  C.renderResident = function () {
    const S = C.S, u = S.user, v = S.view || 'home', s = C.sched(u.brgy), n = C.nextPickup(s);
    const mine = S.reports;
    let body, hello = 'Hi, ' + esc(u.name.split(' ')[0]) + '!', sub = ic('pin') + ' ' + esc(s ? s.name : ''), short = true;
    if (v === 'home') {
      short = false;
      const nd = C.pickupDate(n);
      body = `<div class="card next-card"><div class="next"><div><div class="lbl">Next pickup</div><div class="big">${C.pickupText(n)}</div>
        ${nd ? `<div class="ndate">${ic('calendar')} ${C.fmtDate(nd, { weekday: 'long', month: 'long', day: 'numeric' })}</div>` : ''}
        <span class="chip">${ic('clock')} ${s ? C.fmtTime(s.time) : ''}</span></div><div class="truck">${ic('truck')}</div></div></div>
        <div class="card"><div class="title" style="margin-bottom:10px">Collection days in ${esc(s ? s.name : '')}</div>${C.weekDots(s)}</div>
        <div class="sec"><h2>Announcements</h2></div>${S.announcements.length ? S.announcements.slice(0, 3).map(C.announcementCard).join('') : `<div class="empty">${ic('megaphone')}No announcements yet.</div>`}`;
    } else if (v === 'schedule') {
      hello = 'Collection schedule'; sub = '17 barangays of Calauan'; body = C.scheduleList(u.brgy);
    } else if (v === 'report') {
      hello = 'Report a problem'; sub = 'Help us keep Calauan clean';
      const d = C.reportDraft, opts = `<option value="${u.brgy}">${esc((C.sched(u.brgy) || {}).name || u.brgy)}</option>`;
      body = `<form data-form="report" novalidate><div class="card">
        <label class="f" style="margin-top:0">What happened?</label><div class="opts">${['Truck did not come', 'Garbage pile-up', 'Missed pickup', 'Other'].map((t) => `<label class="opt"><input type="radio" name="type" value="${t}" ${d.type === t ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
        <label class="f">Barangay<select class="input" name="brgy" disabled>${opts}</select></label>
        <label class="f">Send this report to</label><div class="dest">${[['barangay', ((C.sched(u.brgy) || {}).name || 'Barangay') + ' Admin', '', 'home'], ['municipal', 'Municipal Admin', '', 'flag']].map((x) => `<label class="dopt"><input type="radio" name="dest" value="${x[0]}" ${(d.dest || 'barangay') === x[0] ? 'checked' : ''}><span><i class="tile ${x[0] === 'municipal' ? 't4' : ''}">${ic(x[3])}</i><b>${x[1]}</b></span></label>`).join('')}</div>
        <label class="f">Exact location <span class="req">*</span><div class="iw">${ic('pin')}<input class="input" name="location" maxlength="80" placeholder="e.g. Purok 3, beside the sari-sari store" value="${esc(d.location)}" required></div></label>
        <label class="f">Details<textarea class="input" name="details" maxlength="500" placeholder="Tell us more…">${esc(d.details)}</textarea></label>
        <label class="f">Photo</label>
        ${d.photo ? `<div class="preview"><img src="${d.photo}" alt="Preview"><button type="button" class="icon-btn" data-a="rmphoto" aria-label="Remove photo">${ic('x')}</button></div>`
          : `<label class="drop">${ic('camera')}<div class="bold">Take or upload a photo</div><div class="small">It helps collectors find the problem faster</div><input class="sr" type="file" accept="image/*" data-change="photo"></label>`}
        <div class="err hide" id="rperr" role="alert"></div></div>
        <button class="btn block" type="submit">${ic('check')} Send report</button></form>`;
    } else if (v === 'mine') {
      hello = 'My reports'; sub = mine.length + ' sent so far';
      const cnt = (f) => mine.filter(f).length; body = mine.length ? `<div class="rep-sum"><div><b>${mine.length}</b><span>Total sent</span></div><div><b>${cnt((r) => r.status !== 'Fixed')}</b><span>Still open</span></div><div><b>${cnt((r) => r.status === 'Fixed')}</b><span>Fixed</span></div></div>` + mine.map((r) => C.reportCard(r)).join('') : `<div class="empty">${ic('flag')}You have not sent any report yet.<br><br><button class="btn sm" data-a="nav" data-v="report">Report a problem</button></div>`;
    } else if (v === 'feedback') {
      hello = 'Rate a collector'; sub = 'Your feedback matters'; body = C.residentFeedbackHTML();
    } else { hello = 'My profile'; sub = 'Tap the gear for settings'; body = C.profileHTML(); }
    document.getElementById('app').innerHTML = C.mobileShell({ tabs: TABS, tab: v, hello, sub, body, short });
  };

  Object.assign(C.actions, { rmphoto() { saveDraft(); C.reportDraft.photo = null; C.render(); } });
  function saveDraft() { const f = document.querySelector('form[data-form=report]'); if (!f) return; const d = Object.fromEntries(new FormData(f)); Object.assign(C.reportDraft, { type: d.type || C.reportDraft.type, dest: d.dest || 'barangay', brgy: d.brgy, location: d.location, details: d.details }); }
  Object.assign(C.changes, {
    rbrgy(el) { const s = C.sched(el.value), b = document.querySelector('.dopt b'); if (b) b.textContent = (s ? s.name : 'Barangay') + ' Admin'; },
    async photo(el) {
      const f = el.files && el.files[0]; if (!f) return; saveDraft();
      try { C.reportDraft.photo = await C.resizeImage(f, 1280, 0.8); C.render(); } catch (e) { C.toast(e.message, true); }
    }
  });
  C.forms.report = async function (form) {
    saveDraft(); const d = C.reportDraft, btn = form.querySelector('[type=submit]'), er = form.querySelector('#rperr');
    if (d.location.trim().length < 3) { er.classList.remove('hide'); er.innerHTML = ic('warn') + '<span>Exact location is required.</span>'; return; }
    C.busy(btn, true, 'Sending…');
    try {
      const r = await C.api('POST', '/reports', { type: d.type, dest: d.dest || 'barangay', brgy: d.brgy || C.S.user.brgy, location: d.location, details: d.details, photo: d.photo });
      C.S.reports.unshift(r.report); C.reportDraft = { type: 'Garbage pile-up', location: '', details: '', photo: null, brgy: '', dest: 'barangay' };
      C.S.view = 'mine'; C.toast('Report sent. Salamat!'); C.render(); window.scrollTo(0, 0);
    } catch (e) { C.busy(btn, false); er.classList.remove('hide'); er.innerHTML = ic('warn') + '<span>' + esc(e.message) + '</span>'; }
  };
})(window.CAL);
