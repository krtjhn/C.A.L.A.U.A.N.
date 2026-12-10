/* Mga visual effect: animated na kalsada + truck, count-up na numero */
(function () {
  const C = window.CAL;
  const pine = (x, s) => `<g transform="translate(${x} ${40 - 30 * s}) scale(${s})"><path d="M12 2c-1 3-3 4-3 6 1-1 2-1.500 3-1.500S14 7 15 8c0-2-2-3-3-6z" fill="#34D399"/><path d="M8 9l-3-2 1 4zM16 9l3-2-1 4z" fill="#34D399"/><ellipse cx="12" cy="20" rx="7" ry="11" fill="#FBBF24"/><path d="M7 15l10 10M17 15L7 25M12 10v20" stroke="#B45309" stroke-width=".8" opacity=".5"/></g>`;
  const house = (x, w, h, c) => `<g><rect x="${x}" y="${40 - h}" width="${w}" height="${h}" rx="2" fill="${c}"/><path d="M${x - 2} ${40 - h}l${w / 2 + 2} -8 ${w / 2 + 2} 8z" fill="${c}"/></g>`;
  const tree = (x, h) => `<g><rect x="${x + 3}" y="${40 - h / 2}" width="3" height="${h / 2}" fill="#7C5A2B"/><circle cx="${x + 4.500}" cy="${40 - h / 1.500}" r="${h / 3}" fill="#34D399"/></g>`;
  const svg = `<svg class="skyline" viewBox="0 0 400 40">${tree(8, 22)}${house(26, 26, 14, '#A78BFA')}${pine(66, .8)}${house(92, 22, 11, '#C4B5FD')}${tree(124, 20)}${house(142, 28, 16, '#8B5CF6')}${pine(184, .9)}${tree(214, 24)}${house(232, 24, 12, '#A78BFA')}${pine(266, .75)}${house(290, 30, 15, '#C4B5FD')}${tree(330, 22)}${house(348, 24, 13, '#8B5CF6')}${tree(380, 18)}</svg>`;
  const scene = () => `<div class="road" aria-hidden="true">
    <div class="sky">${svg}${svg}${svg}${svg}</div>
    <div class="lane"><i></i></div><span class="rt">${C.ic('truck')}</span></div>`;
  function count(el) {
    const n = el.firstChild;
    if (!n || n.nodeType !== 3) return;
    const m = /^(\d+)(.*)$/.exec(n.textContent.trim());
    if (!m) return;
    const to = +m[1], tail = m[2]; if (to < 1) return;
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(to * e) + tail; if (k < 1) requestAnimationFrame(step); };
    n.textContent = '0' + tail; requestAnimationFrame(step);
  }
  C.enhance = function () {
    const quiet = document.body.classList.contains('quiet');
        if (quiet) return;
    document.querySelectorAll('.stat b, .hero-ring b, .ring b, .donut b').forEach(count);
  };
  const r = C.render;
  C.render = function () { r.apply(this, arguments); try { C.enhance(); } catch (e) {} };
})();

/* Walang lumalabas na dating isinulat (browser autofill list) sa mga form field */
(function () {
  let t = 0;
  const off = () => { t = 0; document.querySelectorAll('input:not([autocomplete]):not([type=radio]):not([type=checkbox]):not([type=file]),textarea:not([autocomplete])').forEach((e) => e.setAttribute('autocomplete', 'off')); };
  new MutationObserver(() => { if (!t) t = setTimeout(off, 30); }).observe(document.documentElement, { childList: true, subtree: true });
  off();
})();
