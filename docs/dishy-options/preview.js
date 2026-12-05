// Dishy on Today's team: the three round 2 designs, drawn into the real page in the click-test stand-in (tests/fake),
// so each preview keeps the real top bar, rows and Save dock. Preview only: nothing here is loaded by the book.
// Run from tests/: CHROME=... node ../docs/dishy-options/preview.js <out dir>
const L = require('../../tests/lib');
const OUT = (process.argv[2] || 'shots') + '/';
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW));
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'cy', name: 'Cy', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'di', name: 'Di', role: 'staff', add: true, tick: true, del: false, active: true }
];
const SECS = [{ id: 'grill', name: 'Grill', off: false }, { id: 'pans', name: 'Pans', off: false }, { id: 'larder', name: 'Larder', off: false }, { id: 'fryer', name: 'Fryer', off: false }];
const SHIFTS = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }];
const cfg = { [fsKey(['config', 'main'])]: { people, sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'bo', 'cy', 'di'], showBadges: true, prepStandardsEnabled: true, kitSecs: SECS, kitShifts: SHIFTS },
  [fsKey(['team', today])]: { day: today, v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam', br: [{ id: 'ann', sh: 'lunch', at: 750, len: 30 }],
    on: [{ id: 'sam', sh: 'lunch', sec: '' }, { id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'bo', sh: 'lunch', sec: 'larder' }, { id: 'ann', sh: 'dinner', sec: 'grill' }, { id: 'cy', sh: 'dinner', sec: 'pans' }, { id: 'di', sh: 'dinner', sec: 'fryer' }, { id: 'bo', sh: 'dinner', sec: 'larder' }] } };

// the state drawn: ordinary (Lunch Larder, Dinner Grill) or attention (Lunch not set, Dinner on a section nobody is on)
const STATES = { set: { lunch: 'Larder', dinner: 'Grill' }, odd: { lunch: '', dinner: 'Fryer', gone: 'dinner' } };
const RUN = { lunch: ['Grill', 'Larder'], dinner: ['Grill', 'Larder', 'Pans', 'Fryer'] };

const CSS = `
.dy-cards { display: grid; grid-template-columns: 1fr 1fr; gap: .6rem; margin: .6rem 0 .2rem; }
.dy-card { border: 1.5px solid var(--line); border-radius: var(--radius); background: var(--paper); padding: .55rem .7rem .7rem; min-width: 0; }
.dy-card .dy-k { display: block; font: 700 .8125rem/1.2 var(--body); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin-bottom: .35rem; }
.dy-card .ux-picker-trigger { width: 100%; }
.dy-warn { display: block; font-size: .875rem; font-weight: 700; margin-top: .3rem; color: var(--ink); }
.dy-warn::before { content: "! "; }
.dy-tag { display: inline-block; margin-left: .4rem; font-size: .8125rem; font-weight: 700; padding: .1rem .45rem; border-radius: 6px; border: 1.5px solid var(--ink); background: var(--paper); vertical-align: middle; white-space: nowrap; }
.dy-in { display: flex !important; align-items: center; gap: .35rem; margin-top: .25rem; color: var(--ink) !important; font-weight: 600; }
.dy-in .ux-picker-trigger { min-height: 44px; padding: 0 .75rem; font-size: .9375rem; }
.dy-fold { margin: .3rem 0 .4rem; }
.dy-fold summary { list-style: none; min-height: 44px; display: flex; align-items: center; gap: .4rem; padding: .5rem 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); font: 600 .9375rem var(--body); cursor: pointer; }
.dy-fold summary::-webkit-details-marker { display: none; }
.dy-fold summary b { font-weight: 700; }
.dy-sumt { flex: 1 1 auto; min-width: 0; }
.dy-fold summary .dy-chev { margin-left: auto; text-decoration: underline; }
.dy-svc { padding: .55rem 0 .2rem; }
.dy-svc > b { display: block; font: 700 1rem var(--display); margin-bottom: .3rem; }
.dy-chips { display: flex; flex-wrap: wrap; gap: .4rem; }
.dy-sug { font-size: .875rem; color: var(--muted); margin: .35rem 0 0; }
.dy-line { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem .5rem; padding: .3rem 0; border-top: 1px solid var(--line); }
.dy-line > .dy-k { font: 700 1rem var(--display); }
.dy-line .dy-one { display: inline-flex; align-items: center; gap: .25rem; font-weight: 600; font-size: .9375rem; }
.dy-line .ux-picker-trigger { min-height: 44px; padding: 0 .6rem; font-size: .9375rem; }
.dy-line .dy-warn { flex-basis: 100%; margin: 0; }
.dy-hm { display: block; font-size: .875rem; font-weight: 700; margin-top: .15rem; }
`;

async function design(p, d, st) {
  const s = STATES[st];
  await p.evaluate(({ d, s, CSS, RUN }) => {
    const add = (h) => { const st = document.createElement('style'); st.textContent = h; document.head.appendChild(st); };
    add(CSS);
    const names = { lunch: 'Lunch', dinner: 'Dinner' };
    const tagRows = () => {
      // A and C: a small Dishy tag on each service line whose section has Dishy
      document.querySelectorAll('.tm-tlsvc').forEach(line => {
        const sh = line.getAttribute('data-sh'), btn = line.querySelector('.tm-tlsvc-sec .ux-picker-trigger');
        if (!btn) return;
        const sec = btn.textContent.replace(' ▾', '').trim();
        if (s[sh] && sec === s[sh] && !(s.gone === sh)) btn.insertAdjacentHTML('afterend', '<span class="dy-tag">+ Dishy</span>');
      });
    };
    if (d === 'A') {
      const bar = document.querySelector('ul.tm-people');
      const html = '<div class="dy-cards" role="group" aria-label="Dishy">' + ['lunch', 'dinner'].map(sh => {
        const v = s[sh], gone = s.gone === sh;
        return '<div class="dy-card"><span class="dy-k">Dishy ' + names[sh] + '</span><button type="button" class="ux-picker-trigger">' + (v || 'Not set') + ' ▾</button>' + (gone ? '<span class="dy-warn">Nobody on ' + v + ' at ' + names[sh] + '</span>' : '') + '</div>';
      }).join('') + '</div>';
      bar.insertAdjacentHTML('beforebegin', html);
      tagRows();
    }
    if (d === 'B') {
      document.querySelectorAll('.tm-planhead .tm-grid-sh').forEach((el, i) => {
        const sh = i ? 'dinner' : 'lunch', v = s[sh], gone = s.gone === sh;
        el.insertAdjacentHTML('beforeend', '<small class="dy-in">Dishy <button type="button" class="ux-picker-trigger">' + (v || 'Not set') + ' ▾</button></small>' + (gone ? '<small class="dy-warn">Nobody on ' + v + '</small>' : ''));
      });
    }
    if (d === 'M') {
      // the mix: B's pickers on a plain line just above the sticky services head (not inside it), said once, no row tags
      const head = document.querySelector('.tm-planhead');
      const one = sh => '<span class="dy-one">' + names[sh] + ' <button type="button" class="ux-picker-trigger">' + (s[sh] || 'Not set') + ' ▾</button></span>';
      const warn = s.gone ? '<span class="dy-warn">Nobody on ' + s[s.gone] + ' at ' + names[s.gone] + '. Pick another section or Not set.</span>' : '';
      head.insertAdjacentHTML('beforebegin', '<li class="dy-li"><div class="dy-line" role="group" aria-label="Dishy"><span class="dy-k">Dishy</span>' + one('lunch') + one('dinner') + warn + '</div></li>');
    }
    if (d === 'C') {
      const head = document.querySelector('.tm-planhead');
      const sum = st => ['lunch', 'dinner'].map(sh => names[sh] + ' <b>' + (s[sh] || 'not set') + '</b>' + (s.gone === sh ? ' (nobody on it)' : '')).join(' · ');
      const chips = sh => '<div class="dy-svc"><b>' + names[sh] + '</b><div class="dy-chips">' + RUN[sh].map(n => '<button type="button" class="chip sp" aria-pressed="' + (s[sh] === n) + '">' + n + '</button>').join('') +
        '<button type="button" class="chip sp" aria-pressed="' + (!s[sh]) + '">No Dishy</button></div></div>';
      const open = !s.lunch || !!s.gone;
      const html = '<li class="dy-li"><details class="dy-fold"' + (open ? ' open' : '') + '><summary><span class="dy-sumt">Dishy: ' + sum() + '</span><span class="dy-chev">' + (open ? 'Close' : 'Change') + '</span></summary>' +
        chips('lunch') + chips('dinner') + (!s.lunch ? '<p class="dy-sug">Last Saturday: Lunch Larder, Dinner Grill. <button type="button" class="p-link">Use them</button></p>' : '') + '</details></li>';
      head.insertAdjacentHTML('beforebegin', html);
      tagRows();
    }
  }, { d, s, CSS, RUN });
}

async function home(p, d) {
  await p.evaluate(({ d, CSS }) => {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const row = document.querySelector('#hm-day li[data-hm-priority="section"]');
    if (!row) return;
    if (d === 'A' || d === 'M') row.querySelector('.hm-w').insertAdjacentHTML('beforeend', '<span class="dy-hm">and Dishy at Dinner</span>');
    if (d === 'B') {
      const li = row.cloneNode(true);
      li.setAttribute('data-hm-priority', 'dishy');
      li.querySelector('.hm-t').textContent = 'Dishy';
      li.querySelector('.hm-s').textContent = 'Dinner · 16:00 to 22:00 · with Grill';
      li.querySelector('.hm-day-value').textContent = 'Tonight';
      row.insertAdjacentElement('afterend', li);
    }
    if (d === 'C') {
      row.querySelector('.hm-day-value').insertAdjacentHTML('afterend', '');
      row.querySelector('.hm-s').textContent = 'Lunch · 10:00 to 15:00 · Dishy at Dinner';
      const th = [...document.querySelectorAll('.hm-rota tbody th')].find(e => e.textContent === 'Larder');
      if (th) th.insertAdjacentHTML('beforeend', ' <span class="dy-tag">Dishy</span>');
    }
  }, { d, CSS });
}

(async () => {
  const srv = await new Promise(res => { const s = require('../../tests/serve'); s.listen(8777, '127.0.0.1', () => res(s)); });
  const b = await L.start();
  const shot = async (p, name, full) => p.screenshot({ path: OUT + name + '.png', fullPage: !!full });
  for (const d of (process.argv[3] || 'A,B,C,M').split(',')) {
    for (const [w, h] of [[390, 844], [768, 1024], [1920, 1080]]) {
      for (const st of (w === 390 ? ['set', 'odd'] : ['set'])) {
        const p = await L.open(b, '#/team', { who: 'sam', extra: cfg, wait: 2000, width: w, height: h, touch: true });
        await L.settle(p, 800);
        await design(p, d, st); await L.settle(p, 200);
        const m = await p.evaluate(() => { const r = document.querySelector('.tm-tlrow'); const vh = innerHeight - (document.querySelector('.tabbar, .lk-tabbar, nav.tabs') || { getBoundingClientRect: () => ({ height: 0 }) }).getBoundingClientRect().height; return { firstRowTop: r ? Math.round(r.getBoundingClientRect().top) : null, viewport: Math.round(vh) }; });
        console.log(d, w, st, JSON.stringify(m));
        await shot(p, d + '-team-' + w + (st === 'odd' ? '-attention' : ''));
        await p.context().close();
      }
    }
    const q = await L.open(b, '#/', { who: 'ann', extra: cfg, wait: 2000, width: 390, height: 844, touch: true });
    await L.settle(q, 800); await home(q, d); await L.settle(q, 200);
    await shot(q, d + '-home-390');
    await q.context().close();
  }
  const p = await L.open(b, '#/team', { who: 'sam', extra: cfg, wait: 2000 });
  await L.settle(p, 800);
  console.log('baseline 390', await p.evaluate(() => Math.round(document.querySelector('.tm-tlrow').getBoundingClientRect().top)));
  srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
