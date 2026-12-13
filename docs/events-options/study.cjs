/* The hotel's events, council round 2 (10 Dec 2026, docs/events-options/brief.md): today's Today's team and Home on the
   click-test stand-in, and each design (designs/a.js, b.js, c.js over designs/common.js) laid over them. A preview,
   never the live book: the designs add markup after the page draws and never change the book's code.
     node docs/events-options/study.cjs        from the repo root (ONLY=b retakes one design), click test packages installed (CHROME=... in a cloud session)
   Out: previews/<design>/<view>-<width>.png and study.json (where Add staff and the first person row start, how many
   person rows show without scrolling, where Home's Prep by section starts, and any sideways scroll). Synthetic data:
   Thursday 10 Dec 2026 at 14:00, Sam (sous chef), Ann and Bo on lunch and dinner. */
const path = require('path'), fs = require('fs'), ROOT = process.cwd(), DIR = path.join(ROOT, 'docs/events-options');
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve'));
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW));
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }];
const SECS = [['grill', 'Grill'], ['pans', 'Pans'], ['fry', 'Fryers, salads and dessert'], ['hot', 'Hot larder']];
const extra = { [K('config', 'main')]: { ...L.seed()[K('config', 'main')], people, sousIds: ['sam'], staffIds: ['sam', 'ann', 'bo'],
    kitSecs: SECS.map(([id, name]) => ({ id, name, off: false })),
    kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900, off: false }, { id: 'dinner', name: 'Dinner', from: 960, to: 1320, off: false }] },
  [K('team', today)]: { day: today, v: 2, at: 1, upd: 1, by: 'sam', br: [],
    on: [{ id: 'ann', sh: 'lunch', sec: 'grill' }, { id: 'ann', sh: 'dinner', sec: 'grill' }, { id: 'bo', sh: 'dinner', sec: 'pans' }, { id: 'sam', sh: 'dinner', sec: 'hot' }] } };
const VIEWS = { today: ['team', 'team-week', 'home'], a: ['team', 'team-week', 'home'], b: ['team', 'team-week', 'sheet', 'home'], c: ['team', 'team-week', 'team-oneoff', 'home', 'home-oneoff'],
  m: ['team', 'team-week', 'kind', 'team-oneoff', 'home', 'home-oneoff', 'home-shift'] };
const WIDTHS = v => /^(team|kind)$/.test(v) ? [390, 768, 1920] : /^home$/.test(v) ? [390, 1920] : [390];
const JS = d => d === 'today' ? '' : fs.readFileSync(path.join(DIR, 'designs/common.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'designs', d + '.js'), 'utf8');
(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + port + '/', b = await L.start(), out = {};
  const only = (process.env.ONLY || '').split(',').filter(Boolean), prev = only.length && fs.existsSync(path.join(DIR, 'previews/study.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'previews/study.json'), 'utf8')) : {};
  Object.assign(out, prev);
  for (const [d, views] of Object.entries(VIEWS).filter(([d]) => !only.length || only.includes(d))) for (const v of views) for (const w of WIDTHS(v)) {
    const home = /^home/.test(v), p = await L.open(b, home ? '#/' : '#/team', { base, who: home ? 'ann' : 'sam', extra, width: w, height: w === 1920 ? 1008 : w === 768 ? 1024 : 844, touch: true, wait: 1800 });
    await L.settle(p, 500);
    if (v === 'team-week') { await p.click('[data-p="tm-date-toggle"]'); await L.settle(p, 300); }
    if (d !== 'today') await p.evaluate(([js, view]) => { window.EV_VIEW = view; (0, eval)(js); }, [JS(d), v]);
    await L.settle(p, 200);
    const m = await p.evaluate(() => {
      const top = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
      const rows = [...document.querySelectorAll('.tm-tlrow')].map(r => r.getBoundingClientRect().top);
      const tab = document.querySelector('.tabbar'), bottom = tab && getComputedStyle(tab).display !== 'none' ? tab.getBoundingClientRect().top : innerHeight;
      const prep = [...document.querySelectorAll('h3, .hm-bt, .hm-pt')].find(e => /Prep by section/i.test(e.textContent));
      return { addStaff: top('.tm-focus-toolbar'), firstRow: rows.length ? Math.round(rows[0]) : null, rowsSeen: rows.filter(y => y < bottom - 40).length,
        prepBySection: prep ? Math.round(prep.getBoundingClientRect().top) : null, viewBottom: Math.round(bottom), sideways: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    const dir = path.join(DIR, 'previews', d); fs.mkdirSync(dir, { recursive: true });
    await p.screenshot({ path: path.join(dir, v + '-' + w + '.png') });
    out[d + '/' + v + '-' + w] = m; console.log(d, v, w, JSON.stringify(m));
    await p.context().close();
  }
  fs.writeFileSync(path.join(DIR, 'previews/study.json'), JSON.stringify(out, null, 1) + '\n');
  await b.close(); server.close(); process.exit(0);
})();
