/* ===== Feedback para sa collector: resident nagre-rate, collector at admin nakakakita ===== */
(function (C) {
  const { ic, esc } = C;
  C.loadFb = async function () {
    try { C.S.fb = await C.api('GET', '/feedback'); } catch (e) { C.S.fb = { error: e.message }; }
    if (['feedback'].includes(C.S.view)) C.render();
  };
  const loading = (fb) => !fb ? `<div class="empty">${ic('refresh')}Loading…</div>` : fb.error ? `<div class="empty">${ic('warn')}${esc(fb.error)}</div>` : '';
  const avgText = (avg, n) => n ? `<b>${avg.toFixed(1)}</b> <span class="muted small">(${n} rating${n === 1 ? '' : 's'})</span>` : '<span class="muted small">No ratings yet</span>';
  const fbItem = (x, who) => `<div class="card tint rt${x.rating}"><div class="row" style="align-items:flex-start">${who ? C.avatar({ name: who, avatarId: x.residentAvatar }, 'sm') : ''}<div class="grow"><div class="row between"><div class="title">${esc(who || 'Resident')}</div><span class="muted small">${C.fmtAgo(x.at)}</span></div>
    <div style="margin:2px 0">${C.stars(x.rating)}</div>${x.comment ? `<p class="small" style="margin-top:4px">${esc(x.comment)}</p>` : '<p class="small muted">No comment.</p>'}</div></div></div>`;

  C.residentFeedbackHTML = function () {
    const fb = C.S.fb; if (!fb || fb.error) return loading(fb);
    return `<div class="card tint small muted">Nakakatulong ang feedback mo para gumanda ang serbisyo ng buong Collector Management.</div>
      ${fb.collectors.length ? fb.collectors.map((c) => `<div class="card rate-card"><div class="row">${C.avatar(c)}<div class="grow"><div class="title">${esc(c.name)}</div><div class="muted small">Buong team ng mga collector</div><div>${C.stars(c.avg)} ${avgText(c.avg, c.count)}</div></div>
        <button class="btn sm" data-a="rate" data-id="${c.id}" data-name="${esc(c.name)}">${ic('star')} Rate</button></div></div>`).join('') : `<div class="empty">${ic('truck')}Wala pang puwedeng i-rate.</div>`}
      <div class="sec"><h2>My feedback</h2></div>
      ${fb.mine.length ? fb.mine.map((x) => `<div class="card tint rt${x.rating}"><div class="row between"><div class="title">${esc(x.collectorName)}</div><span class="muted small">${C.fmtAgo(x.at)}</span></div><div style="margin:2px 0">${C.stars(x.rating)}${x.anonymous ? ' <span class="chip gray">Anonymous</span>' : ''}</div>${x.comment ? `<p class="small" style="margin-top:4px">${esc(x.comment)}</p>` : ''}</div>`).join('') : `<div class="empty">${ic('star')}You have not rated anyone yet.</div>`}`;
  };

  C.collectorFeedbackHTML = function () {
    const fb = C.S.fb; if (!fb || fb.error) return loading(fb);
    const s = fb.summary, mx = Math.max(1, ...s.dist);
    const pos = s.count ? Math.round((s.dist[3] + s.dist[4]) / s.count * 100) : 0, last = fb.items[0];
    return `<div class="card fb-sum"><div class="fb-score"><div class="fb-num">${s.count ? s.avg.toFixed(1) : '–'}</div>${C.stars(s.avg, 'big')}<div class="muted small" style="margin-top:2px">${s.count} rating${s.count === 1 ? '' : 's'}</div></div>
      <div class="fb-bars">${[5, 4, 3, 2, 1].map((n) => `<div class="dist"><span>${n}★</span><div class="progress"><i class="d${n}" style="width:${s.dist[n - 1] / mx * 100}%"></i></div><b>${s.dist[n - 1]}</b></div>`).join('')}</div>
      <div class="fb-facts"><div class="fb-fact"><span class="tile t3">${ic('star')}</span><div><b>${pos}%</b><small>satisfied residents (4–5★)</small></div></div>
      <div class="fb-fact"><span class="tile t2">${ic('clock')}</span><div><b>${last ? C.fmtAgo(last.at) : '—'}</b><small>latest feedback</small></div></div></div></div>
      <div class="sec"><h2>What residents say</h2></div>
      ${fb.items.length ? fb.items.map((x) => fbItem(x, x.anonymous ? 'Anonymous' : x.residentName)).join('') : `<div class="empty">${ic('star')}No feedback yet.</div>`}`;
  };

  C.adminFeedbackHTML = function () {
    const fb = C.S.fb; if (!fb || fb.error) return `<div class="panel">${loading(fb)}</div>`;
    return `<div class="grid2"><div class="panel"><div class="ph"><h2>All feedback</h2><span class="muted small">${fb.items.length} total</span></div>
      ${fb.items.length ? `<div class="tw"><table class="rt fb"><thead><tr><th>For</th><th>Rating</th><th>Comment</th><th>From</th><th>When</th><th></th></tr></thead><tbody>${fb.items.map((x) => `<tr class="frow rt${x.rating}"><td class="bold">${esc(x.collectorName)}</td><td>${C.stars(x.rating)}</td><td style="max-width:160px;overflow-wrap:anywhere">${esc(x.comment || '—')}</td><td>${x.residentName ? esc(x.residentName) : '<span class="muted">Anonymous</span>'}${x.anonymous && x.residentName ? ' <span class="chip gray">anonymous</span>' : ''}</td><td class="muted">${C.fmtAgo(x.at)}</td><td style="text-align:right;white-space:nowrap"><button class="btn danger sm" data-a="delfb" data-id="${x.id}" aria-label="Delete feedback">${ic('trash')}</button></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">${ic('star')}No feedback yet.</div>`}</div>
      <div class="panel"><div class="ph"><h2>Collector Management</h2></div>${fb.collectors.length ? fb.collectors.map((c) => `<div class="row" style="margin:10px 0">${C.avatar(c, 'sm')}<div class="grow"><div class="bold">${esc(c.name)}</div><div>${C.stars(c.avg)}</div></div><div class="small">${avgText(c.avg, c.count)}</div></div>`).join('') : '<div class="empty">Walang management account.</div>'}</div></div>`;
  };

  Object.assign(C.actions, {
    rate(el) {
      C.modal(`<form class="box" data-form="rate" data-id="${el.dataset.id}" novalidate><h2>Rate ${esc(el.dataset.name)}</h2><p class="muted small">How was the garbage collection service?</p>
        <div class="rate" role="radiogroup" aria-label="Rating">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="rt${n}" value="${n}"><label for="rt${n}" title="${n} star${n > 1 ? 's' : ''}">${C.ic('star')}</label>`).join('')}</div>
        <label class="f">Comment <span class="muted">(optional)</span><textarea class="input" name="comment" maxlength="300" placeholder="e.g. On time, polite, clean pickup…"></textarea></label>
        <label class="chk"><input type="checkbox" name="anonymous"> Send anonymously</label>
        <div class="err hide" id="rterr"></div>
        <div class="actions"><button type="button" class="btn ghost" data-a="close">Cancel</button><button class="btn" type="submit">Send</button></div></form>`);
    },
    close() { C.closeModal(); },
    async delfb(el) {
      if (!(await C.confirm({ title: 'Delete this feedback?', yes: 'Delete', icon: 'trash', danger: true }))) return;
      try { await C.api('DELETE', '/feedback/' + el.dataset.id); C.toast('Feedback deleted'); C.loadFb(); } catch (e) { C.toast(e.message, true); }
    }
  });
  C.forms.rate = async function (f) {
    const er = f.querySelector('#rterr'), d = Object.fromEntries(new FormData(f)), btn = f.querySelector('[type=submit]');
    if (!d.rating) { er.classList.remove('hide'); er.textContent = 'Please choose 1 to 5 stars.'; return; }
    C.busy(btn, true);
    try { await C.api('POST', '/feedback', { collectorId: +f.dataset.id, rating: +d.rating, comment: d.comment, anonymous: !!d.anonymous }); C.closeModal(); C.toast('Salamat sa feedback!'); C.loadFb(); }
    catch (e) { C.busy(btn, false); er.classList.remove('hide'); er.textContent = e.message; }
  };
})(window.CAL);
