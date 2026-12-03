// Charts on a phone (usability U14): drawn at the phone's width, and a tap on a bar shows its numbers.
// Lines each day went (head chef, 3 Dec 2026): Every day at a glance is the day chart, with the busiest and quietest day in words.
const L = require('./lib');
const { R, ok } = L.results();
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
(async () => {
  const b = await L.start();
  const extra = {};
  for (let d = 1; d < 8; d++) { const day = L.ymd(new Date(L.NOW - d * 86400000)); for (let k = 0; k < d + 1; k++) extra[fsKey(['days', day, 'items', 'x' + d + k])] = { text: 'Job ' + k, station: 'Larder', qty: '', addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW - d * 86400000 + k * 3600000, done: true, doneBy: 'Ann', doneById: 'ann', doneAt: L.NOW - d * 86400000 + k * 3600000 + 1800000, deleted: false }; }
  let p = await L.open(b, '#/admin', { admin: true, extra, wait: 2500 });
  const PEOPLE = 'svg.ch[aria-label^="Lines written and ticked by each person"]';
  const vb = await p.evaluate(q => { const s = document.querySelector(q); return s ? +s.getAttribute('viewBox').split(' ')[2] : 0; }, PEOPLE);
  ok(vb > 0 && vb < 400, 'phone: the chart is drawn at the phone width (' + vb + ')');
  const scale = await p.evaluate(q => { const s = document.querySelector(q); return s.getBoundingClientRect().width / +s.getAttribute('viewBox').split(' ')[2]; }, PEOPLE);
  ok(scale > 0.85, 'phone: chart words are not shrunk much (scale ' + scale.toFixed(2) + ')');
  await (await p.$(PEOPLE + ' g')).click(); await L.settle(p, 200);
  ok(/written, \d+ ticked/.test(await p.evaluate(() => (document.querySelector('.ch-read') || {}).textContent || '')), 'phone: a tap on a bar shows its numbers');
  const heads = await p.evaluate(() => [...document.querySelectorAll('.a-ch-h')].map(h => h.textContent.trim()));
  ok(!heads.some(h => /^Lines each day/.test(h)) && heads.some(h => /^Every day at a glance/.test(h)), 'Insights: no Lines each day bar graph; Every day at a glance stays (' + heads.slice(0, 4).join(' | ') + ')');
  const ends = await L.txt(p, '.a-dayends') || '';
  const busy = L.ymd(new Date(L.NOW - 7 * 86400000)), calm = L.ymd(new Date(L.NOW - 86400000));
  const day = d => new Date(d + 'T12:00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  ok(/Busiest day: .*8 lines\. Quietest: .*2 lines\./.test(ends) && ends.indexOf(day(busy)) >= 0 && ends.indexOf(day(calm)) >= 0, 'Insights: the busiest and quietest day are said in words (' + ends + ')');
  ok(await p.evaluate(() => { const e = document.querySelector('.a-dayends'), t = document.querySelector('.a-details'); return !!(e && t && e.closest('.a-card, .a-grid > *') === t.closest('.a-card, .a-grid > *')); }), 'Insights: the daily numbers table sits under the heatmap, in its card');
  ok(p.errors.length === 0, 'no page errors ' + p.errors.join(' | '));
  await p.context().close();
  p = await L.open(b, '#/admin', { admin: true, extra, width: 1280, height: 900, wait: 2500 });
  ok(await p.evaluate(q => +document.querySelector(q).getAttribute('viewBox').split(' ')[2], PEOPLE) === 720, 'laptop: charts stay 720 wide');
  await p.context().close();
  await b.close();
  L.report(R);
})();
