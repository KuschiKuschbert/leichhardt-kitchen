/* Functions page, a card for each day and a Day prep list (5 Dec 2026, docs/fn-day-summary-options/brief.md).
   Today's page on the click-test stand-in with a busy synthetic week, as two roles: Ann (an ordinary cook) and Fay (front of
   house: Functions only). Synthetic data, made-up people. From the repo root, with the click tests' packages installed
   (CHROME=... in a cloud session):
     node docs/fn-day-summary-options/study.cjs              today's app, into docs/fn-day-summary-options/today/
     DESIGN=a node docs/fn-day-summary-options/study.cjs     designs/a.css (and a.js) laid over the app: a preview, never the live book
   Out: a picture of each size, study.json (page height, the day blocks' heights, buttons, sideways scroll, and the check
   that the totals line, the print sheet and the platters agree for the overnight day). */
const path = require('path'), fs = require('fs'), ROOT = process.cwd(), DESIGN = process.env.DESIGN || '';
const DIR = path.join(ROOT, 'docs/fn-day-summary-options'), OUT = path.join(DIR, process.env.OUTDIR || (DESIGN ? 'previews/' + DESIGN : 'today'));
const CSS = DESIGN ? fs.readFileSync(path.join(DIR, 'designs', DESIGN + '.css'), 'utf8') : '';
const JSF = DESIGN && fs.existsSync(path.join(DIR, 'designs', DESIGN + '.js')) ? fs.readFileSync(path.join(DIR, 'designs', 'common.js'), 'utf8') + '\n' + fs.readFileSync(path.join(DIR, 'designs', DESIGN + '.js'), 'utf8') : '';
// a design run also has one amount still to confirm (Antipasto's first ingredient) and one platter with no card (Aussie),
// so every design shows "To come" and the missing words
// OUTDIR=built measures the book as built (#/fn's own day box and fold), with the same tweak, against the previews
const BUILT = process.env.OUTDIR === 'built';
const TWEAK = () => { const R = window.LK_DATA.recipes, a = R.find(r => r.id === 'antipasto-platter'); if (a && a.ingredients[0]) a.ingredients[0].q = '[Amount to confirm]';
  window.LK_DATA.recipes = R.filter(r => r.id !== 'aussie-platter'); window.dispatchEvent(new Event('lk-fn')); };
const L = require(path.join(ROOT, 'tests/lib')), server = require(path.join(ROOT, 'tests/serve')), M = require(path.join(ROOT, 'js/functions.js'));
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm)), day = n => M.addDays(today, n);
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const PL = { a: ['antipasto-platter', 'Antipasto Platter'], p: ['pizza-platter', 'Pizza Platter'], s: ['seafood-platter', 'Seafood Platter'], v: ['vege-platter', 'Vege Platter'], y: ['yumcha-platter', 'Yum Cha Platter'], u: ['aussie-platter', 'Aussie Platter'] };
// o: { name, date, start, rounds: [hm | [hm, dayOffset]], guests, lines: [[key, [per round]]], status }
function fn(o) {
  const date = o.date || today, rounds = (o.rounds || ['18:30']).map(x => Array.isArray(x) ? { at: at(M.addDays(date, x[1]), x[0]), note: '' } : { at: at(date, x), note: '' });
  return M.derive({ v: 1, status: o.status || 'confirmed', name: o.name, date, start: at(date, o.start || '13:30'), loc: o.loc || 'Function room', guests: o.guests || 40,
    mode: rounds.length > 1 ? 'stag' : 'all', notes: o.notes || '', kc: '', kcBy: '', kcAt: 0, rounds,
    lines: (o.lines || [['a', [3]]]).map(([k, a]) => ({ rid: PL[k][0], name: PL[k][1], unit: 'platter', spec: '', fp: '', qty: a.reduce((s, x) => s + x, 0), u: M.toU(a) })),
    was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: 'bo', confAt: 1, by: 'bo', upd: L.NOW - 3600000 });
}
// the busy week: today three functions (one with a very long name), tomorrow a wedding plus an overnight stag night and a cancelled
// hens do, in two days a corporate lunch, in three a quiz night; nothing on the fourth, fifth or sixth day
const FNS = {
  club: fn({ name: 'Club lunch', start: '12:00', rounds: ['14:30'], guests: 25, loc: 'Beer garden', lines: [['a', [4]]] }),
  b60: fn({ name: 'Birthday 60th', start: '13:45', rounds: ['14:10', '14:50', '15:30'], lines: [['a', [2, 1, 0]], ['p', [2, 2, 1]]], notes: '3 gluten free, 1 vegan.' }),
  long: fn({ name: 'Central Queensland Beef Producers Annual Christmas Luncheon and Awards', start: '17:00', rounds: ['18:00', '19:00'], guests: 120, lines: [['a', [3, 3]], ['s', [2, 2]], ['v', [1, 1]], ['u', [2, 0]]] }),
  wed: fn({ name: 'Wedding reception', date: day(1), start: '17:30', rounds: ['18:30'], guests: 80, lines: [['a', [3]], ['p', [2]], ['s', [2]]] }),
  stag: fn({ name: 'Stag night', date: day(1), start: '21:00', rounds: ['22:30', ['00:30', 1]], guests: 30, lines: [['p', [3, 2]], ['u', [1, 1]]] }),
  hens: fn({ name: 'Hens do', date: day(1), start: '19:00', rounds: ['19:30'], guests: 12, lines: [['y', [2]]], status: 'cancelled' }),
  corp: fn({ name: 'Corporate lunch', date: day(2), start: '12:00', rounds: ['12:30'], guests: 35, lines: [['a', [2]], ['v', [2]]] }),
  quiz: fn({ name: 'Quiz night', date: day(3), start: '18:00', rounds: ['19:00'], guests: 30, lines: [['p', [2]], ['a', [1]]] })
};
const base = L.seed(), cfgKey = K('config', 'main');
function data() {
  const x = { [cfgKey]: Object.assign({}, base[cfgKey], { people: [P('bo', 'Bo', 'head'), P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('fay', 'Fay', 'staff')], headId: 'bo', sousIds: ['bo', 'sam'], pingIds: ['bo', 'sam'],
    staffIds: ['bo', 'sam', 'ann', 'fay'], fnIds: ['fay'], fnOnlyIds: ['fay'], showBadges: true }) };
  x[K('pinset', 'fay')] = { at: 1 };
  Object.keys(FNS).forEach(id => { x[K('functions', id)] = FNS[id]; });
  return x;
}
const SIZES = { 1920: [1920, 1080, true], 1280: [1280, 800, false], 768: [768, 1024, true], 390: [390, 844, true] };
const ROLES = { ann: { who: 'ann' }, fay: { who: 'fay' } };
const CASES = [['ann-390', 390, 'ann'], ['ann-768', 768, 'ann'], ['ann-1920', 1920, 'ann'], ['fay-1920', 1920, 'fay'], ['ann-1280', 1280, 'ann'], ['ann-390-14', 390, 'ann', 14]];
const fonts = p => p.addStyleTag({ content: ['barlow:Barlow:400', 'barlow-600:Barlow:600', 'barlow-700:Barlow:700', 'barlow-condensed:Barlow Condensed:700', 'caveat:Caveat:700']
  .map(f => { const [file, fam, w] = f.split(':'); return "@font-face{font-family:'" + fam + "';font-weight:" + w + ";src:url('/docs/cleaning-chef-options/fonts/" + file + ".woff2') format('woff2')}"; }).join('') })
  .then(() => p.evaluate(() => document.fonts.ready.then(() => true)));
const measure = p => p.evaluate(() => {
  const vh = innerHeight, all = q => [...document.querySelectorAll(q)].filter(e => e.getClientRects().length), h = e => Math.round(e.getBoundingClientRect().height);
  const btns = all('.fn-list-page [data-fn="print-prep"], .fn-list-page [data-fn="day-prep"], .fn-list-page a[href="#/fn/now"]');
  return { pageScreens: +(document.documentElement.scrollHeight / vh).toFixed(2), sideways: document.documentElement.scrollWidth > innerWidth + 1,
    dayBlocks: all('.fn-day, .fn-sec').map(e => ({ name: (e.querySelector('h3, h4') || {}).textContent, h: h(e), head: e.querySelector('.fn-day-h, .fn-sec-h') ? h(e.querySelector('.fn-day-h, .fn-sec-h')) : 0 })),
    cardsInView: all('.fn-cards > li').filter(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= vh; }).length, cards: all('.fn-cards > li').length,
    buttons: btns.map(b => ({ t: b.textContent.trim(), w: Math.round(b.getBoundingClientRect().width), h: h(b) })), firstCardTop: all('.fn-cards > li')[0] ? Math.round(all('.fn-cards > li')[0].getBoundingClientRect().top) : null };
});
// do the totals line, the print sheet and the platters agree for each day? (the totals line counts a whole function on its booking date;
// the print sheet counts each round on the day it is on)
async function agree(p) {
  const out = {};
  await p.evaluate(() => { window.print = () => { window.__printed = true; }; });
  for (const d of [today, day(1), day(2)]) {
    const line = await p.evaluate(d => { const b = document.querySelector('[data-fn="print-prep"][data-day="' + d + '"]'); const box = b && (b.closest('.fn-day, .fn-sec')); const t = box && box.querySelector('.fn-dtot ul'); return t ? [...t.querySelectorAll('li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()) : []; }, d);
    await p.evaluate(() => { window.__printed = false; });
    const dis = await p.evaluate(d => { const b = document.querySelector('[data-fn="print-prep"][data-day="' + d + '"]'); return !b || b.disabled; }, d);
    if (dis) { out[d] = { totalsLine: line, printSheet: 'button off' }; continue; }
    await p.click('[data-fn="print-prep"][data-day="' + d + '"]'); await L.waitFor(p, () => window.__printed && !!document.querySelector('.fn-prep-paper'));
    const sheet = await p.$$eval('.fn-prep-card h2', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()).filter(t => !/ 0 to prep$/.test(t)));
    out[d] = { totalsLine: line, printSheet: sheet };
    await p.evaluate(() => { window.dispatchEvent(new Event('afterprint')); window.__printed = false; });
  }
  return out;
}
if (require.main === module) (async () => {
  const port = 20000 + Math.floor(Math.random() * 20000); await new Promise(r => server.listen(port, '127.0.0.1', r));
  const baseUrl = 'http://127.0.0.1:' + port + '/', b = await L.start(), out = { design: DESIGN || process.env.OUTDIR || 'today', today, cases: {}, checks: {} };
  fs.mkdirSync(OUT, { recursive: true });
  const open = async (size, role, days) => {
    const [w, h, touch] = SIZES[size];
    const p = await L.open(b, '#/fn', Object.assign({ deviceMode: 'shared', width: w, height: h, touch, base: baseUrl, extra: data(), wait: 2400 }, ROLES[role]));
    await fonts(p);
    if (days) { await p.click('[data-fn="days"][data-v="14"]'); await L.settle(p, 300); }
    if (CSS) await p.addStyleTag({ content: CSS });
    if (JSF) { await p.evaluate(TWEAK); await p.evaluate(JSF); }
    if (BUILT) { await p.evaluate(TWEAK); await p.evaluate(() => { window.__dpOpen = d => { const b = document.querySelector('[data-fn="day-prep"][data-id="' + d + '"]'); if (!b) return false; b.click(); return { taps: 1 }; }; }); }
    await L.settle(p, 700); return p;
  };
  for (const [name, size, role, days] of CASES) {
    const p = await open(size, role, days);
    out.cases[name] = Object.assign({ errors: p.errors.length }, await measure(p));
    await p.screenshot({ path: path.join(OUT, name + '.png') });
    if (!days) await p.screenshot({ path: path.join(OUT, name + '-whole.png'), fullPage: true });
    if (name === 'ann-1280' && !DESIGN && !BUILT) out.checks.agree = await agree(p);
    if ((DESIGN || BUILT) && !days && await p.evaluate(() => !!window.__dpOpen)) {
      const mon = M.addDays(today, 1), t0 = await p.evaluate(() => document.documentElement.scrollHeight);
      out.cases[name].open = await p.evaluate(d => window.__dpOpen(d), mon);
      await L.settle(p, 400);
      out.cases[name].openGrowth = (await p.evaluate(() => document.documentElement.scrollHeight)) - t0;
      out.cases[name].openSideways = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      await p.evaluate(d => { const b = document.querySelector('[data-fn="day-prep"][data-id="' + d + '"]'), el = document.querySelector('[data-dp-day="' + d + '"]') || (b && b.closest('.fn-daycard')); if (el) el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); }, mon);
      await L.settle(p, 200);
      await p.screenshot({ path: path.join(OUT, name + '-open.png') });
      if (size === 390 || size === 1920) await p.screenshot({ path: path.join(OUT, name + '-open-whole.png'), fullPage: true });
    }
    await p.context().close();
  }
  fs.writeFileSync(path.join(OUT, 'study.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1).slice(0, 4000));
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
