/* Functions further, council round 2 (21 Dec 2026, docs/fn-next-options/brief.md): dietary needs as counts and each
   platter's allergens, items 6 and 1, drawn three ways over the book on the click-test stand-in. A preview, never the
   live book: each design (designs/a.js, b.js, c.js, and the mix m.js, over designs/common.js) changes the page after it
   draws and never changes the book's code. "now" is the book as it is, from the same made-up functions.
     node docs/fn-next-options/study.cjs     from the repo root (ONLY=b retakes one design), click test packages
                                             installed (CHROME=... in a cloud session)
   Out: previews/<design>/<view>.png at deviceScaleFactor 1 (then saved in 256 colours) and previews/study.json: where
   the first Send and the board end, the board's height, lines of text in it, and any sideways scroll.
   Made-up data, today at 14:00: Club lunch (25 guests, a round at 15:00, no dietary counts entered), Jones wedding (80
   guests, three rounds from 18:30, 2 coeliac, 1 nut allergy, 3 vegetarian), and Smith 60th on Thursday for Home's
   Function this week (4 gluten free, 6 vegetarian). Ann (cook) on a phone, Fay (front of house) on the 1920 screen and
   the booking form. */
const path = require('path'), fs = require('fs'), ROOT = process.cwd(), DIR = path.join(ROOT, 'docs/fn-next-options');
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve'));
const M = require(path.join(ROOT, 'js/functions.js'));
const DAY = 86400000;
function fixture() {
  const key = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), thu = M.addDays(today, 3), at = (d, hm) => M.kat(d, M.hmMin(hm));
  const people = [
    { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
    { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
  ];
  // lines: [rid, name, per round]
  const fn = (name, date, start, rounds, lines, guests, notes) => M.derive({ v: 2, status: 'confirmed', name, date, start: at(date, start), st: false, loc: 'Function room', guests,
    mode: rounds.length > 1 ? 'stag' : 'all', notes: notes || '', kc: '', kcBy: '', kcAt: 0, rounds: rounds.map(r => ({ at: at(date, r), note: '' })),
    lines: lines.map(([rid, nm, a]) => ({ rid, name: nm, unit: 'platter', spec: '', fp: '', qty: a.reduce((s, x) => s + x, 0), u: M.toU(a) })),
    was: {}, chg: [], cBy: 'fay', cAt: L.NOW - 9 * DAY, confBy: 'fay', confAt: L.NOW - 8 * DAY, by: 'fay', upd: L.NOW - DAY, od: '' });
  return {
    [key('config', 'main')]: { people, headId: 'sam', sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'bo', 'fay'], fnIds: ['fay'], showBadges: true },
    [key('staffpins', 'fay')]: { hash: L.sha('lk:fay:5151') }, [key('pinset', 'fay')]: { at: 1 }, [key('drinks', 'fay')]: { kind: 'flat', at: 1, by: 'fay' },
    [key('functions', 'club')]: fn('Club lunch', today, '12:00', ['15:00'], [['antipasto-platter', 'Antipasto Platter', [3]]], 25),
    [key('functions', 'jones')]: fn('Jones wedding', today, '17:30', ['18:30', '19:30', '20:30'],
      [['antipasto-platter', 'Antipasto Platter', [2, 1, 1]], ['pizza-platter', 'Pizza Platter', [2, 2, 2]], ['seafood-platter', 'Seafood Platter', [1, 1, 0]]], 80,
      'Two coeliac guests at table 4: keep their platter apart. One nut allergy, table 9.'),
    [key('functions', 'smith')]: fn('Smith 60th', thu, '18:00', ['18:30'], [['pizza-platter', 'Pizza Platter', [4]], ['vege-platter', 'Vege Platter', [2]]], 60, 'Speeches at 19:00.')
  };
}
const DESIGNS = (process.env.ONLY || 'now,a,b,c').split(',');
// view: [hash, width, height, who, what to do before the picture]
const VIEWS = {
  'now-390': ['#/fn/now', 390, 844, 'ann'],
  'now-1920': ['#/fn/now', 1920, 1080, 'fay'],
  'sheet-390': ['#/fn/now', 390, 844, 'ann', 'sheet'],
  'fn-390': ['#/fn', 390, 844, 'ann', 'day'],
  'home-390': ['#/', 390, 844, 'ann', 'home'],
  'form-390': ['#/functions/jones', 390, 844, 'fay', 'form'],
  'paper-768': ['#/fn/now', 768, 1024, 'ann', 'paper']
};
const JS = d => d === 'now' ? '' : fs.readFileSync(path.join(DIR, 'designs/common.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'designs', d + '.js'), 'utf8');
(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + port + '/', b = await L.start();
  const file = path.join(DIR, 'previews/study.json'), out = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const d of DESIGNS) for (const [v, [hash, w, h, who, act]] of Object.entries(VIEWS)) {
    const p = await L.open(b, hash, { base, who, extra: fixture(), width: w, height: h, touch: true, deviceMode: w === 1920 ? 'shared' : undefined, wait: 2400 });
    await L.settle(p, 600);
    const draw = async () => { if (d !== 'now') await p.evaluate(([js, view]) => { if (!window.FX_DRAW) (0, eval)(js); window.FX_DRAW(view); }, [JS(d), v]); await L.settle(p, 200); };
    await draw();
    if (act === 'sheet') { await p.click('.fn-svc-name[data-id="jones"]').catch(() => {}); await L.settle(p, 600); await draw(); }
    if (act === 'form') { await p.evaluate(() => { const n = document.getElementById('fe-notes'); if (n) n.scrollIntoView({ block: 'start' }); window.scrollBy(0, -170); }); }
    if (act === 'day') await p.evaluate(() => { const c = document.querySelector('.fn-daycard'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 70); });
    if (act === 'home') await p.evaluate(() => { const c = document.getElementById('fn-hm'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 70); });
    if (act === 'paper') {
      // the run sheet: the print copy shown on screen as the printer gets it (the print dialog itself is stubbed out)
      await p.evaluate(() => { window.print = () => {}; });
      await p.click('[data-fn="print-day"]').catch(() => {}); await L.settle(p, 800);
      await p.emulateMedia({ media: 'print' }); await draw();
      await p.evaluate(() => { const j = [...document.querySelectorAll('#fn-print article')].find(a => /Jones wedding/.test(a.textContent)); if (j) window.scrollTo(0, j.getBoundingClientRect().top + scrollY); });
    }
    await L.settle(p, 250);
    const m = await p.evaluate(() => {
      const board = document.querySelector('.fn-svc-board'), send = document.querySelector('.fn-sent-b'), tab = document.querySelector('.tabbar');
      const bottom = tab && getComputedStyle(tab).display !== 'none' ? tab.getBoundingClientRect().top : innerHeight;
      const r = e => e ? Math.round(e.getBoundingClientRect().top) : null;
      return { boardTop: r(board), boardHeight: board ? Math.round(board.getBoundingClientRect().height) : null, firstSend: r(send),
        sendOnFirstScreen: send ? send.getBoundingClientRect().bottom <= bottom : null, viewBottom: Math.round(bottom),
        sideways: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    m.errors = p.errors.length;
    const dir = path.join(DIR, 'previews', d); fs.mkdirSync(dir, { recursive: true });
    await p.screenshot({ path: path.join(dir, v + '.png') });
    out[d + '/' + v] = m; console.log(d, v, JSON.stringify(m), p.errors.join(' | '));
    await p.context().close();
  }
  fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
  await b.close(); server.close(); process.exit(0);
})();
