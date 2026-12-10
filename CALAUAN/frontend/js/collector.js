/* ===== Collector ===== */
(function (C) {
  const { ic, esc } = C;
  const TABS = [['today', 'Today', 'truck'], ['schedule', 'Schedule', 'calendar'], ['reports', 'Reports', 'flag'], ['feedback', 'Feedback', 'star'], ['profile', 'Profile', 'user']];
  C.renderCollector = function () {
    const S = C.S, u = S.user, v = S.view || 'today', t = C.todayIdx();
    let body, hello = 'Hi, ' + esc(u.name.split(' ')[0]) + '!', sub = ic('calendar') + ' ' + C.fmtDate(C.todayDate(), { weekday: 'long', month: 'long', day: 'numeric' }), short = true;
    if (v === 'today') {
      short = false;
      const mineToday = S.collectorAreas.filter((x) => x.day === t).map((x) => C.sched(x.brgy)).filter(Boolean).sort((x, y) => x.time.localeCompare(y.time));
      body = `<div class="card area-card"><div class="lbl">Your area today</div>${mineToday.length ? `<div class="big">${mineToday.map((s) => esc(s.name)).join(', ')}</div><div class="ndate">${ic('calendar')} ${C.fmtDate(C.todayDate(), { weekday: 'long', month: 'long', day: 'numeric' })}</div>` : `<div class="big one">No area today</div><div class="ndate muted">Pahinga muna, o hintayin ang schedule mula sa Collector Management.</div>`}<div class="truck">${ic('truck')}</div></div>
        ${mineToday.length ? `<div class="sec"><h2>Pickup order</h2></div><div class="card" style="padding:4px 16px">${mineToday.map((s) => `<div class="trow"><span class="tile">${ic('pin')}</span><div class="grow"><div class="title">${esc(s.name)}</div><div class="muted small">${ic('clock')} ${C.fmtTime(s.time)}</div></div></div>`).join('')}</div>` : ''}
      `;
    } else if (v === 'schedule') { hello = 'My schedule'; sub = 'Where you collect each day'; body = C.myWeek() + '<div class="sec"><h2>All barangays</h2></div>' + C.scheduleList(); }
    else if (v === 'reports') { hello = 'Reports'; sub = 'Ipinasa ng Barangay Admin'; body = S.reports.length ? S.reports.map((r) => C.reportCard(r, true)).join('') : `<div class="empty">${ic('flag')}Wala pang ipinapasang report</div>`; }
    else if (v === 'feedback') { hello = 'My feedback'; sub = 'What residents say about the team'; body = C.collectorFeedbackHTML(); }
    else { hello = 'My profile'; sub = 'Tap the gear for settings'; body = C.profileHTML(); }
    document.getElementById('app').innerHTML = C.mobileShell({ tabs: TABS, tab: v, hello, sub, body, short });
  };
  /* Linggong schedule ng collector: anong barangay sa anong araw */
  C.myWeek = function (areas, mini) {
    const A = areas || C.S.collectorAreas, t = C.todayIdx();
    return `<div class="card myweek" style="padding:6px 16px">${C.DAY_ORDER.map((d) => {
      const list = A.filter((x) => x.day === d).map((x) => (C.sched(x.brgy) || {}).name || x.brgy);
      return `<div class="wk ${d === t ? 'today' : ''}"><div class="wd">${C.DAYS[d]}${d === t ? '<small>Today</small>' : ''}</div><div class="grow">${list.length ? list.map((n) => `<span class="chip">${esc(n)}</span>`).join(' ') : '<span class="muted small">No area</span>'}</div></div>`;
    }).join('')}</div>`;
  };
  Object.assign(C.actions, {
    rfilter(el) { C.S.rfilter = el.dataset.f; C.render(); }
  });
})(window.CAL);
