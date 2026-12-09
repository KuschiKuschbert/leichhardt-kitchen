/* Baseline for the "cancelled functions keep showing" council (9 Dec 2026). Opens the real book in the click-test
   stand-in (no Firebase, nothing written to the real book) with made-up people and functions, then saves screenshots
   and measurements of every place a cancelled function shows today.
   The day (14:00 Queensland, the stand-in's clock):
   - Smith 60th, tonight 18:30: cancelled at 10:00 today by Fay (functions manager). It was confirmed.
   - Jones wedding, tonight 19:00: confirmed, on.
   - Brown wake, tomorrow 12:00: cancelled yesterday.
   - Lee birthday, in 3 days: confirmed.
   Run from tests/: cp ../docs/cancelled-fn-options/capture-baseline.cjs zz-cfb.test.js && npm test -- zz-cfb; rm zz-cfb.test.js
   (the copy runs inside the test runner, which serves the repo on 127.0.0.1:8777). */
const path = require('path'), fs = require('fs');
const root = path.resolve(process.cwd(), '..');
const L = require(path.join(root, 'tests/lib')), M = require(path.join(root, 'js/functions.js'));
const out = path.join(root, 'docs/cancelled-fn-options/baseline');
fs.mkdirSync(out, { recursive: true });
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const DAY = 86400000, today = L.ymd(new Date(L.NOW)), at = (d, hm) => M.kat(d, M.hmMin(hm));
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const cfg = { people: [P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('bo', 'Bo', 'staff'), { id: 'fay', name: 'Fay', role: 'fnc', active: true }],
  headId: 'sam', sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'bo', 'fay'], fnIds: ['fay'], fnOnlyIds: ['fay'], showBadges: true };
function fn(id, name, plus, start, rounds, o) {
  o = o || {};
  const date = M.addDays(today, plus);
  const f = { v: 2, status: o.status || 'confirmed', name, date, start: at(date, start), loc: o.loc || 'Function room', guests: o.guests || 40,
    mode: rounds.length > 1 ? 'stag' : 'all', notes: '', kc: '', kcBy: '', kcAt: 0, rounds: rounds.map(x => ({ at: at(date, x), note: '' })),
    lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 4, u: M.toU(rounds.length > 1 ? [2, 2] : [4]) },
      { rid: 'pizza-platter', name: 'Pizza Platter', unit: 'platter', spec: '', fp: '', qty: 3, u: M.toU(rounds.length > 1 ? [2, 1] : [3]) }],
    was: {}, chg: [], cBy: 'fay', cAt: L.NOW - 9 * DAY, confBy: 'fay', confAt: L.NOW - 8 * DAY, by: 'fay', upd: L.NOW - DAY, od: '' };
  if (f.status === 'cancelled') { f.canBy = 'fay'; f.canAt = o.canAt; f.upd = o.canAt; }
  return M.derive(f);
}
const FN = {
  smith: fn('smith', 'Smith 60th', 0, '18:00', ['18:30', '19:15'], { status: 'cancelled', canAt: L.NOW - 4 * 3600000, guests: 60 }),
  jones: fn('jones', 'Jones wedding', 0, '18:30', ['19:00'], { loc: 'Beer garden', guests: 90 }),
  brown: fn('brown', 'Brown wake', 1, '11:30', ['12:00'], { status: 'cancelled', canAt: L.NOW - DAY }),
  lee: fn('lee', 'Lee birthday', 3, '18:00', ['18:30'])
};
function extra(fns) {
  const e = { [key(['config', 'main'])]: cfg };
  Object.keys(fns).forEach(id => { e[key(['functions', id])] = fns[id]; });
  return e;
}
(async () => {
  const b = await L.start(), notes = [];
  const pages = [['home', '#/'], ['prep', '#/prep'], ['orders', '#/orders'], ['recipes', '#/recipes'], ['fn', '#/fn']];
  const widths = [[390, 844, true], [768, 1024, true], [1920, 1080, true]];
  for (const [name, hash] of pages) for (const [w, h, touch] of widths) {
    const p = await L.open(b, hash, { who: 'ann', extra: extra(FN), width: w, height: h, touch, wait: 2500 });
    await L.settle(p, 1800);
    const m = await p.evaluate(() => {
      const band = document.getElementById('fn-band'), r = band && !band.hidden ? band.getBoundingClientRect() : null;
      const fold = band && band.querySelector('.fn-fold');
      const txt = s => ((document.querySelector(s) || {}).textContent || '').replace(/\s+/g, ' ').trim();
      // prep lines whose top is on the first screen
      const lines = Array.prototype.filter.call(document.querySelectorAll('#prep-list li, .p-line, .pl-row'), e => { const q = e.getBoundingClientRect(); return q.height && q.top >= 0 && q.bottom <= innerHeight; }).length;
      const mentions = (document.body.innerText.match(/Smith 60th/g) || []).length + ' Smith, ' + (document.body.innerText.match(/Brown wake/g) || []).length + ' Brown';
      return { band: r ? Math.round(r.height) : 0, bandText: band ? band.textContent.replace(/\s+/g, ' ').trim().slice(0, 240) : '',
        canFold: !!fold && fold.getAttribute('aria-disabled') !== 'true', foldLabel: fold ? fold.getAttribute('aria-label') : '',
        ahead: txt('.fn-ahead').slice(0, 160), linesOnFirstScreen: lines, mentions, overflow: document.documentElement.scrollWidth - innerWidth };
    });
    notes.push({ page: name, hash, width: w, height: h, ...m });
    await p.screenshot({ path: path.join(out, name + '-' + w + '.png') });
    await p.context().close();
  }
  fs.writeFileSync(path.join(out, 'measures.json'), JSON.stringify(notes, null, 1));
  console.log(JSON.stringify(notes, null, 1));
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
