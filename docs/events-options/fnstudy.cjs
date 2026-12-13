/* The hotel's events on Functions (#/fn), design F (owner, 13 Dec 2026; docs/events-options/brief.md). Today's Functions
   page on the click-test stand-in with the busy synthetic week from docs/fn-day-summary-options/study.cjs (copied here:
   three functions today, a wedding, a stag night and a cancelled hens do tomorrow, a corporate lunch, a quiz night), and
   design F laid over it: a preview, never the live book. Synthetic events: the hotel's usual week from What's On (food
   specials, Trivia Tuesday 18:30, Leichhardt Live Friday and Saturday 21:00) and Breakfast with Santa, Sun 20 Dec.
     node docs/events-options/fnstudy.cjs          from the repo root, click test packages installed (CHROME=... in a cloud session)
   Out: previews/today-fn/ and previews/f/ (<who>-<width>[-14].png, -whole.png), fn.json (page length in screens, where
   the first function card starts, sideways scroll). */
const path = require('path'), fs = require('fs'), ROOT = process.cwd(), DIR = path.join(ROOT, 'docs/events-options');
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve')), M = require(path.join(ROOT, 'js/functions.js'));
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm)), day = n => M.addDays(today, n);
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const PL = { a: ['antipasto-platter', 'Antipasto Platter'], p: ['pizza-platter', 'Pizza Platter'], s: ['seafood-platter', 'Seafood Platter'], v: ['vege-platter', 'Vege Platter'], y: ['yumcha-platter', 'Yum Cha Platter'], u: ['aussie-platter', 'Aussie Platter'] };
function fn(o) {
  const date = o.date || today, rounds = (o.rounds || ['18:30']).map(x => Array.isArray(x) ? { at: at(M.addDays(date, x[1]), x[0]), note: '' } : { at: at(date, x), note: '' });
  return M.derive({ v: 1, status: o.status || 'confirmed', name: o.name, date, start: at(date, o.start || '13:30'), loc: o.loc || 'Function room', guests: o.guests || 40,
    mode: rounds.length > 1 ? 'stag' : 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds,
    lines: (o.lines || [['a', [3]]]).map(([k, a]) => ({ rid: PL[k][0], name: PL[k][1], unit: 'platter', spec: '', fp: '', qty: a.reduce((s, x) => s + x, 0), u: M.toU(a) })),
    was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: 'bo', confAt: 1, by: 'bo', upd: L.NOW - 3600000 });
}
const FNS = {
  club: fn({ name: 'Club lunch', start: '12:00', rounds: ['14:30'], guests: 25, loc: 'Beer garden', lines: [['a', [4]]] }),
  b60: fn({ name: 'Birthday 60th', start: '13:45', rounds: ['14:10', '14:50', '15:30'], lines: [['a', [2, 1, 0]], ['p', [2, 2, 1]]] }),
  wed: fn({ name: 'Wedding reception', date: day(1), start: '17:30', rounds: ['18:30'], guests: 80, lines: [['a', [3]], ['p', [2]], ['s', [2]]] }),
  stag: fn({ name: 'Stag night', date: day(1), start: '21:00', rounds: ['22:30', ['00:30', 1]], guests: 30, lines: [['p', [3, 2]], ['u', [1, 1]]] }),
  corp: fn({ name: 'Corporate lunch', date: day(2), start: '12:00', rounds: ['12:30'], guests: 35, lines: [['a', [2]], ['v', [2]]] }),
  quiz: fn({ name: 'Quiz night', date: day(3), start: '18:00', rounds: ['19:00'], guests: 30, lines: [['p', [2]], ['a', [1]]] })
};
const base = L.seed(), cfgKey = K('config', 'main');
function data() {
  const x = { [cfgKey]: Object.assign({}, base[cfgKey], { people: [P('bo', 'Bo', 'head'), P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('fay', 'Fay', 'staff')], headId: 'bo', sousIds: ['bo', 'sam'],
    staffIds: ['bo', 'sam', 'ann', 'fay'], fnIds: ['fay'], fnOnlyIds: ['fay'], showBadges: true }) };
  x[K('pinset', 'fay')] = { at: 1 };
  Object.keys(FNS).forEach(id => { x[K('functions', id)] = FNS[id]; });
  return x;
}
// the hotel's usual week (What's On, read 10 Dec 2026) by weekday, and one dated one-off
const WEEK = { 2: [['', 'Steak Special Tuesdays', 'Food special'], ['18:30', 'Honky Tonk Trivia Tuesday', 'Trivia']], 3: [['', 'Wild Wing Wednesdays', 'Food special']], 4: [['', 'Parmi Thursdays', 'Food special']],
  5: [['21:00', 'Leichhardt Live', 'Live music']], 6: [['21:00', 'Leichhardt Live', 'Live music']], 0: [['', "Rockin' Sunday Brisket Roast", 'Food special']] };
const ONEOFF = today <= '2026-12-20' ? '2026-12-20' : day(7);
let KIND = 'Family event';   // F guessed it; F2 shows a name the word list has no match for as Kind to come
const evOn = d => (WEEK[new Date(d + 'T12:00:00Z').getUTCDay()] || []).concat(d === ONEOFF ? [['08:00 to 10:00', 'Breakfast with Santa', KIND, 1]] : []).sort((a, b) => (b[3] || 0) - (a[3] || 0));
const EV = n => ({ today: evOn(today), days: Array.from({ length: n }, (_, i) => { const d = day(i + 1); return { d, name: M.dayName(d), ev: evOn(d) }; }) });
const JS = d => fs.readFileSync(path.join(DIR, 'designs', d.replace(/-.*/, '') + '.js'), 'utf8');
const SIZES = { 1920: [1920, 1080, true], 768: [768, 1024, true], 390: [390, 844, true] };
const CASES = [['ann-390', 390, 'ann'], ['ann-768', 768, 'ann'], ['ann-1920', 1920, 'ann'], ['fay-1920', 1920, 'fay'], ['bo-390-14', 390, 'bo', 14]];
(async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const baseUrl = 'http://127.0.0.1:' + port + '/', b = await L.start(), fj = path.join(DIR, 'previews/fn.json'), out = Object.assign(process.env.ONLY && fs.existsSync(fj) ? JSON.parse(fs.readFileSync(fj, 'utf8')) : {}, { today, oneoff: ONEOFF });
  for (const design of (process.env.ONLY ? process.env.ONLY.split(',') : ['today-fn', 'f', 'f2', 'f2-failed', 'f3', 'f3-failed'])) {
    const OUT = path.join(DIR, 'previews', design); fs.mkdirSync(OUT, { recursive: true });
    for (const [name, size, who, days] of CASES) {
      const [w, h, touch] = SIZES[size];
      const p = await L.open(b, '#/fn', { deviceMode: 'shared', width: w, height: h, touch, base: baseUrl, extra: data(), wait: 2400, who });
      if (days || /^f3/.test(design)) { await p.click('[data-fn="days"][data-v="14"]'); await L.settle(p, 400); }
      KIND = /^f[23]/.test(design) ? '' : 'Family event';
      if (design !== 'today-fn') await p.evaluate(([js, ev]) => { window.EV_F = ev; (0, eval)(js); }, [JS(design), Object.assign(EV(/^f3/.test(design) ? 14 : days || 7), /-failed$/.test(design) ? { failed: 'Fri 11 Dec' } : {}, { todayName: M.dayName(today) })]);
      await p.evaluate(() => window.scrollTo(0, 0)); await L.settle(p, 500);
      const m = await p.evaluate(() => { const c = document.querySelector('.fn-cards > li'); return { screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(2),
        firstCard: c ? Math.round(c.getBoundingClientRect().top) : null, evLines: document.querySelectorAll('.evF li').length, sideways: document.documentElement.scrollWidth > innerWidth + 1 }; });
      out[design + '/' + name] = m; console.log(design, name, JSON.stringify(m));
      await p.screenshot({ path: path.join(OUT, name + '.png') });
      await p.screenshot({ path: path.join(OUT, name + '-whole.png'), fullPage: true });
      await p.context().close();
    }
  }
  fs.writeFileSync(path.join(DIR, 'previews/fn.json'), JSON.stringify(out, null, 1) + '\n');
  await b.close(); server.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
