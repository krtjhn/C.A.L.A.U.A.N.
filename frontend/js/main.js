/* ===== Main: state, router, events, polling ===== */
(function (C) {
  C.S = {}; C.actions = C.actions || {}; C.forms = C.forms || {}; C.changes = C.changes || {}; C.inputs = C.inputs || {};

  C.render = function () {
    const u = C.S.user;
    if (!u) return C.renderLogin();
    ({ resident: C.renderResident, collector: C.renderCollector, admin: C.renderAdmin })[u.role]();
  };

  C.refresh = async function (force) {
    if (!C.S.user) return;
    try {
      const d = await C.api('GET', '/bootstrap');
      const sig = JSON.stringify([d.today, d.schedules, d.announcements, d.reports, d.collectorAreas, d.user]);
      const same = sig === C._sig; C._sig = sig;
      Object.assign(C.S, { today: d.today, schedules: d.schedules, announcements: d.announcements, reports: d.reports, collectorAreas: d.collectorAreas || [], user: d.user });
      if (force || same) return;
      const a = document.activeElement, typing = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
      if (!typing && !document.getElementById('modal') && !['report', 'profile', 'users'].includes(C.S.view)) { const y = window.scrollY; document.body.classList.add('quiet'); C.render(); window.scrollTo(0, y); setTimeout(() => document.body.classList.remove('quiet'), 80); }
    } catch (e) { if (e.status === 401) { C.S = { config: C.S.config }; C.render(); } }
  };

  C.boot = async function () {
    const d = await C.api('GET', '/bootstrap');
    C.S = Object.assign({ config: C.S.config, view: null }, d); C.render(); window.scrollTo(0, 0);
  };

  document.addEventListener('click', (e) => { const el = e.target.closest('[data-a]'); if (el && C.actions[el.dataset.a]) { e.preventDefault(); C.actions[el.dataset.a](el, e); } });
  document.addEventListener('submit', (e) => { const f = e.target.closest('[data-form]'); if (f && C.forms[f.dataset.form]) { e.preventDefault(); C.forms[f.dataset.form](f, e); } });
  document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && C.changes[el.dataset.change]) C.changes[el.dataset.change](el, e); });
  document.addEventListener('input', (e) => { const el = e.target.closest('[data-input]'); if (el && C.inputs[el.dataset.input]) C.inputs[el.dataset.input](el, e); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const el = e.target.closest && e.target.closest('tr[data-a]'); if (el && C.actions[el.dataset.a]) C.actions[el.dataset.a](el, e); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) C.refresh(); });
  setInterval(() => { if (!document.hidden) C.refresh(); }, 20000);

  C.start = async function init() {
    try { C.S.config = await C.api('GET', '/config'); } catch (e) { C.S.config = {}; }
    try {
      const me = await C.api('GET', '/me');
      if (me.user) return await C.boot();
    } catch (e) {}
    C.renderLogin();
  };
})(window.CAL);
