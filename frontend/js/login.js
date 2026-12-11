/* ===== Login / Register / Forgot password (sa admin) ===== */
(function (C) {
  const { ic, esc } = C;
  C.loginState = { tab: 'login', role: 'resident', err: '' };
  const logos = () => `<div class="logos"><img class="seal" src="logos/seal.png" alt="Seal of Calauan"><img src="logos/bangon.png" alt="Bangon Calauan 2032"></div>`;
  const cfg = () => C.S.config || {};
  const field = (label, icon, attrs) => `<label class="f">${label}<div class="iw">${ic(icon)}<input class="input" ${attrs}></div></label>`;
  const pwField = (label, name, ac, ph) => `<label class="f">${label}<div class="iw">${ic('lock')}<input class="input" name="${name}" type="password" placeholder="${ph || 'Password'}" autocomplete="${ac}" required><button type="button" class="eye" data-a="eye" aria-label="Show or hide password">${ic('eye')}</button></div></label>`;
  const err = () => C.loginState.err ? `<div class="err" role="alert">${ic('warn')}<span>${esc(C.loginState.err)}</span></div>` : '';
  const titleHTML = 'C<i>.</i>A<i>.</i>L<i>.</i>A<i>.</i>U<i>.</i>A<i>.</i>N<i>.</i>';

  C.renderLogin = function () {
    const st = C.loginState, t = st.tab;
    if (t === 'about') return renderAbout();
    const opts = (cfg().barangays || []).map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
    const notice = st.notice ? `<div class="ok-banner" role="status">${ic('checkc')}<span>${esc(st.notice)}</span></div>` : '';
    let card = '';
    if (t === 'login') {
      card = `<h3>Magandang araw, Calaueño</h3><p class="sub">Mag-log in gamit ang username at password mo.</p>
        <form data-form="login" autocomplete="off" novalidate>
          ${field('Username', 'user', 'name="username" placeholder="Username" autocomplete="off" autocapitalize="none" spellcheck="false" required value="' + esc(st.username || '') + '"')}
          ${pwField('Password', 'password', 'off')}
          <div class="fl"><button type="button" class="linkbtn" data-a="tab" data-t="forgot">Forgot password?</button></div>
          ${notice}${err()}
          <button class="btn block" type="submit">Log in</button>
        </form>
        <div class="fl center" style="margin-top:14px;font-size:12.5px;color:var(--muted)">Wala pang account? <button type="button" class="linkbtn" data-a="tab" data-t="register">Mag-register</button></div>`;
    } else if (t === 'register') {
      card = `<h3>Gumawa ng account</h3><p class="sub">Para sa mga residente ng Calauan</p>
        <form data-form="register" autocomplete="on" novalidate>
          <div class="g2">${field('First name', 'user', 'name="firstName" placeholder="e.g. Juan" autocomplete="given-name" required')}${field('Surname', 'user', 'name="surname" placeholder="e.g. Dela Cruz" autocomplete="family-name" required')}</div>
          <div class="g2">${field('Username', 'user', 'name="username" placeholder="Username" autocomplete="username" autocapitalize="none" required')}${pwField('Password', 'password', 'new-password', 'Min. 6 characters')}</div>
          <div class="g2"><label class="f">Barangay<select class="input" name="brgy" required><option value="">Select</option>${opts}</select></label>${field('Mobile number', 'phone', 'name="phone" type="tel" inputmode="tel" placeholder="09XX XXX XXXX" autocomplete="tel" required')}</div>
          ${err()}<button class="btn block" type="submit">Create account</button>
        </form>
        <div class="fl center" style="margin-top:14px;font-size:12.5px;color:var(--muted)">May account na? <button type="button" class="linkbtn" data-a="tab" data-t="login">Log in</button></div>`;
    } else if (t === 'forgot') {
      const row = (i, who, to) => `<div class="pv-row">${ic(i)}<div><span>${who}</span><b>${to}</b></div></div>`;
      card = `<h3>Nakalimutan ang password?</h3><p class="sub">Lumapit sa admin para ma-reset ang password mo. Bibigyan ka nila ng temporary password na papalitan mo pagkatapos mag-log in.</p>
        <div class="pv-list">${row('home', 'Resident', 'Barangay Admin ng barangay mo')}${row('truck', 'Collector', 'Collector Management')}${row('shield', 'Barangay Admin / Collector Management', 'Municipal Admin')}</div>
        <div class="fl center" style="margin-top:14px"><button type="button" class="linkbtn" data-a="tab" data-t="login">← Back to log in</button></div>`;
    }
    document.getElementById('app').innerHTML = `
    <div class="lg">
      <section class="lg-pic">
        <div class="pic-center">
          <div class="logos"><img class="seal" src="logos/seal.png" alt="Seal of Calauan"><img src="logos/bangon.png" alt="Bangon Calauan 2032"></div>
          <h1 class="acro" aria-label="C.A.L.A.U.A.N. - Community Alerts for Litter, Area Updates, And Neighborhood">
            <span class="lt"><b>C<i>.</i></b><small>Community</small></span><span class="lt"><b>A<i>.</i></b><small>Alerts <u>for</u></small></span><span class="lt"><b>L<i>.</i></b><small>Litter</small></span><span class="lt"><b>A<i>.</i></b><small>Area</small></span><span class="lt"><b>U<i>.</i></b><small>Updates</small></span><span class="lt"><b>A<i>.</i></b><small>And</small></span><span class="lt"><b>N<i>.</i></b><small>Neighborhood</small></span>
          </h1>
        </div>
        <div class="pic-bottom">
          <div class="where">${ic('pin')} CALAUAN, LAGUNA</div>
          <h2>Malinis na bayan, para sa magandang kinabukasan</h2>
        </div>
      </section>
      <section class="lg-form">
        <div class="orbs"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i></div>
        <div class="lg-tools"><button type="button" class="about-btn" data-a="tab" data-t="about">${ic('info')}About Page</button>${C.themeBtn()}</div>
        <div class="lg-mobhead"><div class="logos"><img class="seal" src="logos/seal.png" alt=""><img src="logos/bangon.png" alt=""></div><h1>${titleHTML}</h1><small>Community Alerts for Litter, Area Updates, And Neighborhood</small><span class="tag">Malinis na bayan, para sa magandang kinabukasan</span></div>
        <div class="lg-card">${card}</div>
        <div class="lg-foot">Bangon Calauan 2032 · Calauan, Laguna</div>
      </section>
    </div>`;
    const key = t, card2 = document.querySelector('.lg-card');
    if (C._lgKey === key && card2) card2.classList.add('still');
    if (C._lgShown) document.querySelector('.lg-pic').classList.add('still');
    // Huwag ilabas ang listahan ng mga dating nag-log in: readonly hanggang ma-click ang field
    document.querySelectorAll('form[data-form=login] input[name=username], form[data-form=login] input[name=password]').forEach((i) => {
      if (i.value || navigator.webdriver) return; i.readOnly = true; i.addEventListener('focus', () => { i.readOnly = false; }, { once: true });
    });
    C._lgKey = key; C._lgShown = true;
  };


  function renderAbout() {
    const f = (c, i, h, p) => `<div class="ab"><span class="tile ${c}">${ic(i)}</span><div><b>${h}</b><p>${p}</p></div></div>`;
    document.getElementById('app').innerHTML = `
    <div class="ap">
      <div class="orbs"><i class="orb o1"></i><i class="orb o2"></i><i class="orb o3"></i></div>
      <header class="ap-top"><button class="about-btn" data-a="tab" data-t="login">${ic('back')}Bumalik sa Log in</button>${C.themeBtn()}</header>
      <main class="ap-main">
        <div class="logos"><img class="seal" src="logos/seal.png" alt="Seal of Calauan"><img src="logos/bangon.png" alt="Bangon Calauan 2032"></div>
        <div class="lbl-s">TUNGKOL SA SYSTEM</div>
        <h1 class="ap-title">${titleHTML}</h1>
        <p class="ap-sub">Community Alerts for Litter, Area Updates, And Neighborhood</p>
        <p class="ap-lead">Ang <b>C.A.L.A.U.A.N.</b> ay isang web system para sa koleksyon ng basura sa <b>Calauan, Laguna</b>. Ginawa ito para mas madali ang ugnayan ng mga residente, mga collector, at ng munisipyo, para sa mas malinis at maayos na bayan. Bahagi ito ng <b>Bangon Calauan 2032</b>.</p>
        <div class="ap-grid">
          ${f('t1', 'calendar', 'Schedule ng koleksyon', 'Makikita ng bawat residente kung anong araw dadaan ang garbage truck sa kanilang barangay (17 barangay).')}
          ${f('t2', 'camera', 'Mag-report ng problema', 'Magpadala ng report na may litrato at eksaktong lokasyon, at subaybayan kung nasuri o naayos na.')}
          ${f('t3', 'megaphone', 'Mga anunsyo', 'Agad na malalaman ang mga paalala at balita mula sa munisipyo.')}
          ${f('t4', 'star', 'Feedback', 'Puwedeng mag-rate at magbigay ng komento sa Collector Management ang mga residente, may opsyon na anonymous.')}
        </div>
        <h3 class="ap-h">Para kanino ito?</h3>
        <div class="ap-grid three">
          ${f('t1', 'home', 'Resident', 'Tingnan ang schedule, mag-report sa Barangay Admin o Municipal Admin, at mag-rate.')}
          ${f('t2', 'truck', 'Collector', 'Tingnan ang area na dadaanan at ang mga report na ipinasa ng Barangay Admin.')}
          ${f('t3', 'shield', 'Admin', 'Pamahalaan ang schedule, anunsyo, users, reports at feedback.')}
        </div>
        <p class="ap-foot">Bangon Calauan 2032 · Calauan, Laguna</p>
      </main>
    </div>`;
  }

  Object.assign(C.actions, {
    tab(el) { C.loginState = { tab: el.dataset.t, role: 'resident', err: '', email: C.loginState.email }; C.renderLogin(); },
    eye(el) { const i = el.parentNode.querySelector('input'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.innerHTML = ic(show ? 'eyeoff' : 'eye'); },
  });

  async function submit(form, path, extra) {
    const btn = form.querySelector('[type=submit]'), d = Object.assign(Object.fromEntries(new FormData(form)), extra || {});
    C.loginState.err = '';
    if (path === '/auth/login' && (!d.username || !d.password)) return fail(form, 'Please enter your username and password.');
    if (path === '/auth/register') {
      if (!d.firstName || !d.surname || !d.username || !d.password || !d.brgy) return fail(form, 'Please fill in your first name, surname, username, password and barangay.');
      if (!d.phone) return fail(form, 'Please enter your mobile number.');
    }
    C.busy(btn, true);
    try {
      if (path === '/auth/login') { await C.api('POST', path, d); return await C.boot(); }
      await C.api('POST', path, d);
      if (path === '/auth/register') return created(d.username, 'Account created! Mag-log in na gamit ang username at password mo.');
    } catch (e) { C.busy(btn, false); fail(form, e.message); }
  }
  function created(username, notice) { C.loginState = { tab: 'login', role: 'resident', err: '', notice, username }; C.renderLogin(); const f = document.querySelector('form[data-form=login]'); if (f && username) f.password.focus(); }
  function fail(form, msg) {
    C.loginState.err = msg; const keep = Object.fromEntries(new FormData(form)); C.renderLogin();
    const nf = document.querySelector('.lg-card form'); if (!nf) return;
    const keepPw = form.dataset.form === 'register';
    for (const k in keep) if (nf[k] && (nf[k].type !== 'password' || keepPw)) nf[k].value = keep[k];
    const el = keepPw ? null : nf.querySelector('input[name=password],input[name=code]'); if (el) el.focus();
  }
  Object.assign(C.forms, {
    login: (f) => submit(f, '/auth/login'), register: (f) => submit(f, '/auth/register')
  });
})(window.CAL);
