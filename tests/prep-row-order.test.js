// Urgent, then On it, on every screen (head chef, 2 Dec 2026). The phone's row read tick, words, Urgent, On it, ⋯ while the
// tablet and the section screens read tick, words, On it, Urgent, ⋯ (docs/screen-1920-options/brief.md, measured on
// 26 Nov 2026), so a cook who learned Urgent's place on the phone could press On it at the bench. Now every size, the
// shared screen's list and its Wall board, and large text keep Urgent first, and Tab meets the two in the order they show.
const L = require('./lib');
const { R, ok } = L.results();
const today = L.ymd(new Date(L.NOW));
const key = id => ['kitchens', L.PIN, 'days', today, 'items', id].join('/');
const line = (text, x) => Object.assign({ text, qty: '2 tubs', station: 'Larder', recipe: '', addedBy: 'Sam', addedById: 'sam', addedAt: L.NOW - 3600000, done: false, deleted: false }, x || {});
const extra = { [key('ro1')]: line('Dice carrot'), [key('ro2')]: line('Pick parsley', { urgent: true }), [key('ro3')]: line('Peel garlic', { onBy: 'Bo', onById: 'bo', onAt: L.NOW - 600000 }) };
// where Urgent and On it sit on each open line: Urgent must start left of On it (or above it, when the row wraps), and
// come first in the page's order for the keyboard
const where = p => p.$$eval('#prep-root .nb-row', rows => rows.filter(r => r.querySelector('.nb-star') && r.querySelector('.nb-onbtn')).map(r => {
  const u = r.querySelector('.nb-star').getBoundingClientRect(), o = r.querySelector('.nb-onbtn').getBoundingClientRect();
  const urgentFirst = Math.round(u.top) < Math.round(o.top) - 4 || Math.abs(u.top - o.top) <= 4 && u.left < o.left;
  const domFirst = !!(r.querySelector('.nb-star').compareDocumentPosition(r.querySelector('.nb-onbtn')) & Node.DOCUMENT_POSITION_FOLLOWING);
  return { id: r.id, urgentFirst, domFirst, ux: Math.round(u.left), ox: Math.round(o.left) };
}));
(async () => {
  const b = await L.start();
  const sizes = [[390, 844, true], [768, 1024, true], [1280, 800, false], [1920, 1080, true], [1920, 1080, false]];
  for (const [w, h, touch] of sizes) {
    const tag = w + (touch ? ' touch' : ' mouse');
    const p = await L.open(b, '#/prep', { who: 'ann', extra, width: w, height: h, touch, wait: 1600 });
    const rows = await where(p);
    ok(rows.length >= 2 && rows.every(r => r.urgentFirst && r.domFirst), tag + ': Urgent comes before On it on every open line (' + JSON.stringify(rows) + ')');
    ok(!p.errors.length, tag + ': no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }
  // the shared screen: its list and its Wall board at 1920 with touch
  for (const wall of [false, true]) {
    const p = await L.open(b, '#/prep', { who: 'sam', settings: { shared: true }, extra, width: 1920, height: 1080, touch: true, wait: 1600,
      init: wall ? () => { try { localStorage.setItem('lk.wall', '1'); } catch (e) {} } : undefined });
    if (wall) await L.waitFor(p, () => !!document.querySelector('.wb-cols .nb-row'), null, 6000).catch(() => {});
    const rows = await where(p);
    ok(rows.length >= 2 && rows.every(r => r.urgentFirst && r.domFirst), 'shared screen ' + (wall ? 'Wall board' : 'list') + ' at 1920: Urgent comes before On it (' + JSON.stringify(rows) + ')');
    await p.context().close();
  }
  // large and extra large text on a phone and a section screen, where the buttons sit under the words
  for (const [size, w, h] of [['large', 390, 844], ['xlarge', 390, 844], ['xlarge', 1920, 1080]]) {
    const p = await L.open(b, '#/prep', { who: 'ann', extra, width: w, height: h, touch: true, wait: 1600, settings: { text: size } });
    const rows = await where(p), set = await p.evaluate(() => document.documentElement.getAttribute('data-text'));
    ok(set === size && rows.length >= 2 && rows.every(r => r.urgentFirst && r.domFirst), size + ' text at ' + w + ': Urgent comes before On it (' + JSON.stringify({ set, rows }) + ')');
    await p.context().close();
  }
  await b.close();
  L.report(R);
})();
