// Booked covers on Home: designs A, B, C and the mix M drawn into the real Home in the click-test stand-in. Made-up numbers.
// From tests/ with the folder served on 8777: CHROME=... node ../docs/bookings-home-options/study.cjs [a b c m states]
const path = require('path'), { L, extra } = require('./today.cjs');
const out = path.join(__dirname, 'previews'), pick = process.argv.slice(2);
// runs in the page
function draw(o) {
  const H = { l: [['11:00', 4], ['12:00', 14], ['13:00', 10]], d: [['17:00', 12], ['18:00', 31], ['19:00', 16], ['20:00', 5]] };
  const T2 = { l: [['11:00', 6], ['12:00', 18], ['13:00', 12]], d: [['17:00', 14], ['18:00', 38], ['19:00', 28], ['20:00', 8]] };
  const W = [['Sat 2', 36, 88], ['Sun 3', 42, 51], ['Mon 4', 0, 12], ['Tue 5', 6, 18], ['Wed 6', 0, 0], ['Thu 7', 9, 22], ['Fri 8', 14, 70]];
  const st = o.state || '', at = st === 'old' ? 'Old numbers, from 06:10' : 'Numbers from 12:10', next = o.next || 'both';
  const plus = h => ('0' + (+h.slice(0, 2) + 1)).slice(-2) + ':00';
  const hours = (a, name, n, max) => '<div class="bk-svc"><div class="bk-sh"><b>' + name + '</b><span>' + n + ' booked</span></div>' + a.map(([h, c]) =>
    '<div class="bk-hr"><span>' + h + ' to ' + plus(h) + '</span><span class="nb-hbar"><i style="width:' + Math.round(c / max * 100) + '%"></i></span><b>' + c + '</b></div>').join('') + '</div>';
  const day = (H, l, d) => st === 'nohours' ? '<p class="bk-q">Hours not in yet. The totals are right.</p>' : '<div class="bk-two">' + hours(H.l, 'Lunch', l, 38) + hours(H.d, 'Dinner', d, 38) + '</div><p class="bk-q">When people are booked to arrive. Walk-ins not counted.</p>';
  const week = () => '<table class="bk-w"><thead><tr><th>Day</th><th>Lunch</th><th>Dinner</th><th>Day total</th></tr></thead><tbody>' + W.map(r => '<tr><th scope="row">' + r[0] + '</th>' + (r[1] + r[2] ? '<td>' + r[1] + '</td><td>' + r[2] + '</td><td><b>' + (r[1] + r[2]) + '</b></td>' : '<td colspan="3" class="bk-none">No bookings yet</td>') + '</tr>').join('') + '</tbody></table>';
  const big = () => '<div class="bk-big"><div><span>Lunch</span><b>28</b></div><div><span>Dinner</span><b>64</b></div></div>';
  const fold = (t, body, open) => '<details class="hm-full-team bk-f"' + (open ? ' open' : '') + '><summary>' + t + '</summary>' + body + '</details>';
  const s = document.createElement('style');
  s.textContent = `.bk-two{display:grid;gap:.9rem}.bk-sh{display:flex;justify-content:space-between;align-items:baseline;padding:.3rem 0;border-bottom:1px solid var(--line)}.bk-sh b{font-weight:700}.bk-sh span{font-weight:600}
  .bk-hr{display:grid;grid-template-columns:7.2rem 1fr 2rem;gap:.6rem;align-items:center;min-height:30px;font-variant-numeric:tabular-nums}.bk-hr>b{text-align:right;font-size:1.0625rem}.bk-hr .nb-hbar{width:100%;flex:none;margin:0}.bk-hr .nb-hbar i{background:#6b737c}
  .bk-q{margin:.5rem 0 .2rem;font-size:.8125rem;color:var(--muted)}.bk-w{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.bk-w th,.bk-w td{padding:.42rem 0;text-align:right;border-top:1px solid var(--line)}.bk-w thead th{border-top:0;font:700 .75rem var(--display);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}.bk-w th:first-child{text-align:left}.bk-w tbody th{font-weight:600}.bk-w .bk-none{color:var(--muted)}
  .bk-big{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.bk-big>div{display:flex;align-items:baseline;justify-content:space-between;border-top:1px solid var(--line);padding-top:.35rem}.bk-big span{font-weight:600}.bk-big b{font:700 1.9rem/1.1 var(--display)}
  .bk-line{display:flex;align-items:center;gap:.6rem;min-height:52px;margin:0 0 1rem;padding:.35rem .9rem;border-radius:12px;background:var(--surface-paper);color:var(--ink);text-decoration:none;box-shadow:var(--lift-raised);width:100%;border:0;font:inherit;text-align:left}.bk-line>span{flex:1;font-weight:600}.bk-line b{font:700 1.3rem/1 var(--display)}.bk-line small{display:block;font-weight:400;font-size:.8125rem;color:var(--muted)}.bk-line i{font-style:normal;font-size:1.3rem}
  .bk-old{font-weight:700!important;color:var(--ink)!important}.bk h3,.bk .hm-pt{color:var(--ink)}.bk .hm-ph span{font-size:.8125rem;color:var(--muted)}.bk-f>summary{justify-content:flex-start}.bk-sub{margin:.9rem 0 .2rem;font:700 .8rem var(--display);letter-spacing:.12em;text-transform:uppercase}
  .bk-in1{display:inline!important;margin-left:.4rem}
  .bk-page{max-width:900px;display:grid;gap:1.1rem}
  @media(max-width:719px){.hm-staff-first>#hm-day{order:0}.hm-staff-first>.bk-up{order:1}.hm-staff-first>*:not(#hm-day):not(.bk){order:2}.hm-staff-first>.bk-low{order:3}}
  @media(min-width:720px){.bk-col{grid-column:2;grid-row:1/span 2;display:grid;gap:1.5rem;align-content:start}.bk-page .bk-two{grid-template-columns:1fr 1fr;gap:1.6rem}.bk-hr{grid-template-columns:7.4rem 1fr 2rem}}
  @media(min-width:1100px){.bk-wide .bk-two{grid-template-columns:1fr 1fr;gap:1.4rem}.bk-col .bk-hr{grid-template-columns:7.9rem 1fr 1.7rem;gap:.4rem;font-size:1rem}.bk-hr>span{white-space:nowrap}.bk-hr{min-height:34px;font-size:1.0625rem}.bk-w{font-size:1.0625rem}.bk-big b{font-size:2.4rem}}`;
  document.head.appendChild(s);
  const first = document.querySelector('.hm-staff-first'), date = document.querySelector('.wall-date'), wide = innerWidth >= 1100;
  const card = (html, cls) => { const e = document.createElement('section'); e.className = 'hm-paper bk bk-wide ' + cls; e.innerHTML = html; if (innerWidth >= 720) { const c = document.createElement('div'); c.className = 'bk-col'; c.append(document.querySelector('#hm-with'), e); first.appendChild(c); } else first.appendChild(e); return e; };
  const words = next === 'dinner' ? 'Dinner <b>64</b> booked' : 'Booked today: lunch <b>28</b>, dinner <b>64</b>';
  const small = '<small' + (st === 'old' ? ' class="bk-old"' : '') + '>' + at + (st === 'old' ? '. Check with a chef.' : '') + '</small>';
  const head = t => '<div class="hm-ph"><h3 class="hm-pt">' + t + '</h3><span' + (st === 'old' ? ' class="bk-old"' : '') + '>' + at + (st === 'old' ? '. Check with a chef.' : '') + '</span></div>';
  if (o.d === 'a') {
    if (o.view === 'page') {
      document.querySelector('#main').innerHTML = '<h2 class="wall-h">Booked covers</h2><p class="wall-date">' + at + ' · Walk-ins not counted</p><div class="bk-page"><section class="hm-paper bk bk-wide"><div class="hm-ph"><h3 class="hm-pt">Today · Fri 1 Jan</h3><span>92 booked</span></div>' + day(H, 28, 64) + '</section><section class="hm-paper bk bk-wide"><div class="hm-ph"><h3 class="hm-pt">Tomorrow · Sat 2 Jan</h3><span>124 booked</span></div>' + day(T2, 36, 88) + '</section><section class="hm-paper bk"><div class="hm-ph"><h3 class="hm-pt">Next 7 days</h3></div>' + week() + '</section></div>';
      scrollTo(0, 0);
    } else date.insertAdjacentHTML('afterend', '<a class="bk-line" href="#/"><span>' + words + small + '</span><i aria-hidden="true">›</i></a>');
  }
  if (o.d === 'b') card(head('Booked today') + big() + fold('By hour', day(H, 28, 64), o.open) + fold('Next 7 days', week(), o.open === 'all'), 'bk-up');
  if (o.d === 'c') card(head('Booked today · 92') + day(H, 28, 64) + '<h4 class="bk-sub">Next 7 days</h4>' + week(), 'bk-low');
  /* The mix: A's line and page on a phone and a tablet; from 1100 px a card in the right column with today's hours open
     (C) under the large figures (B), and the page for the rest. Repairs: the day total, walk-ins once, dinner leads after
     lunch, both figures stay when the hours are missing, each day once, 0 in words, a real next step for old numbers. */
  if (o.d === 'm') {
    const late = o.late, oldW = 'Old numbers, from 06:10. Look in SevenRooms.', when = st === 'old' ? oldW : 'Numbers from 12:10';
    const blk = (a, name, n, max) => st === 'nohours' ? '<div class="bk-svc"><div class="bk-sh"><b>' + name + '</b><span>' + n + ' booked</span></div></div>' : hours(a, name, n, max);
    const d2 = (H, l, d) => '<div class="bk-two">' + blk(H.l, 'Lunch', l, 38) + blk(H.d, 'Dinner', d, 38) + '</div>' + (st === 'nohours' ? '<p class="bk-q">Hours not in yet.</p>' : '');
    const wk = W.slice(1).map(r => '<tr><th scope="row">' + r[0] + '</th><td>' + (r[1] || 'None') + '</td><td>' + (r[2] || 'None') + '</td><td><b>' + (r[1] + r[2] || 'None') + '</b></td></tr>').join('');
    if (o.view === 'page') {
      if (innerWidth < 720 && !document.querySelector('.bk-back')) document.querySelector('.wtop-start').insertAdjacentHTML('afterbegin', '<span class="bk-back" style="font-size:1.6rem;color:#fff;padding:0 .8rem 0 .2rem">‹</span>');
      document.querySelector('#main').innerHTML = '<h2 class="wall-h">Booked covers</h2><p class="wall-date">' + when + '. By the hour people are booked to arrive. Walk-ins not counted.</p><div class="bk-page"><section class="hm-paper bk"><div class="hm-ph"><h3 class="hm-pt">Today · Fri 1 Jan</h3><span>92 booked</span></div>' + d2(H, 28, 64) + '</section><section class="hm-paper bk"><div class="hm-ph"><h3 class="hm-pt">Tomorrow · Sat 2 Jan</h3><span>124 booked</span></div>' + d2(T2, 36, 88) + '</section><section class="hm-paper bk"><div class="hm-ph"><h3 class="hm-pt">After that</h3></div><table class="bk-w"><thead><tr><th>Day</th><th>Lunch</th><th>Dinner</th><th>Day total</th></tr></thead><tbody>' + wk + '</tbody></table></section></div>';
      scrollTo(0, 0);
    } else if (wide) {
      const e = card('<div class="hm-ph"><h3 class="hm-pt">Booked today · 92</h3><span' + (st === 'old' ? ' class="bk-old"' : '') + '>' + when + '</span></div><div class="bk-big"><div><span>Lunch</span><b>28</b></div><div><span>Dinner</span><b>64</b></div></div>' +
        (st === 'nohours' ? '<p class="bk-q">Hours not in yet.</p>' : '<div class="bk-two bk-mw">' + hours(H.l, '', '', 38) + hours(H.d, '', '', 38) + '</div>') + '<a class="hm-pl" href="#/">Tomorrow and the week</a>', 'bk-low');
      e.querySelectorAll('.bk-mw .bk-sh').forEach(x => x.remove());
      if (o.nofn) document.querySelectorAll('.hm-staff-first > *:not(#hm-day):not(.bk-col)').forEach(x => x.remove());
    } else {
      const w = late ? 'Dinner <b>64</b> booked <small class="bk-in1">lunch was 28</small>' : 'Booked today <b>92</b>: lunch <b>28</b>, dinner <b>64</b>';
      date.insertAdjacentHTML('afterend', '<a class="bk-line" href="#/"><span>' + w + '<small' + (st === 'old' ? ' class="bk-old"' : '') + '>' + (st === 'old' ? oldW : when + ' · Hours and the week') + '</small></span><i aria-hidden="true">›</i></a>');
    }
  }
}
module.exports = { draw };
if (require.main === module) (async () => {
  const b = await L.start();
  const S = { 390: 844, 768: 1024, 1920: 1080 }, jobs = [];
  for (const d of ['a', 'b', 'c', 'm']) { if (pick.length && !pick.includes(d)) continue;
    for (const w of [390, 768, 1920]) jobs.push([d + '-' + w, +w, { d }]);
    if (d === 'a') for (const w of [390, 768, 1920]) jobs.push(['a-page-' + w, +w, { d, view: 'page' }]);
    if (d === 'm') { for (const w of [390, 768, 1920]) jobs.push(['m-page-' + w, +w, { d, view: 'page' }]); jobs.push(['m-nofn-1920', 1920, { d, nofn: true }], ['m-late-390', 390, { d, late: true }], ['m-old-390', 390, { d, state: 'old' }], ['m-old-1920', 1920, { d, state: 'old' }], ['m-nohours-390', 390, { d, state: 'nohours', view: 'page' }], ['m-nohours-1920', 1920, { d, state: 'nohours' }]); }
    if (d === 'b') jobs.push([d + '-open-390', 390, { d, open: 'all' }]);
  }
  if (!pick.length || pick.includes('states')) for (const d of ['a', 'b', 'c']) for (const state of ['old', 'nohours']) jobs.push([d + '-' + state + '-390', 390, { d, state, open: state === 'nohours' ? 'all' : '', view: d === 'a' && state === 'nohours' ? 'page' : '' }]);
  const one = async ([name, w, o]) => {
    const p = await L.open(b, '#/', { who: 'ann', width: w, height: S[w], touch: true, extra: extra(), wait: 1500 });
    await L.settle(p, 700); await p.evaluate(draw, o); await L.settle(p, 250);
    await p.screenshot({ path: path.join(out, name + '.png') });
    if (w === 390) await p.screenshot({ path: path.join(out, name + '-full.png'), fullPage: true });
    console.log(name, JSON.stringify(await p.evaluate(() => { const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; };
      return { covers: g('.bk-line') || g('.bk'), card: g('.bk'), day: g('#hm-day'), gotit: g('.hm-staff-first .btn'), withYou: g('#hm-with'), now: g('#hm-board'), prep: g('#hm-prep'), side: document.documentElement.scrollWidth > innerWidth }; })));
    await p.close();
  };
  for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map(one));
  await b.close(); process.exit(0);
})();
