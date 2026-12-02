// A failed tick on a shared screen (open item of the 1920 section-screen council, docs/screen-1920-options/brief.md,
// "The answer lands far from the hand"). On a shared screen a tick opens Who did this?; the save then fails three ways:
// refused by the rules (deny), no answer at all (fail: unavailable), and a write that never comes back (hold).
// For each, on the Prep list and on the Wall board, at 1920 x 1080 with touch and at 390 x 844: the row is not left
// ticked, the cook is told in words that name the line, the words sit near the tapped row, they stay until dismissed,
// Try again works, and nothing throws. Distances are measured and printed, then held to a bound. Synthetic data only.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const today = L.ymd(new Date(L.NOW));
const itemKey = id => key('days', today, 'items', id);
const actor = (id, name) => ({ id, name, role: 'staff', active: true, add: true, tick: true, del: false });
const people = [actor('ann', 'Ann'), actor('bo', 'Bo')];
const line = (text, station) => ({ text, qty: '2 tubs', station, recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 3600000, done: false, deleted: false });
const extra = {
  [key('config', 'main')]: { people, staffIds: ['ann', 'bo'], showBadges: true },
  [itemKey('t1')]: line('Slice onions', 'Larder'), [itemKey('t2')]: line('Pick coriander', 'Larder'),
  [itemKey('t3')]: line('Portion rump', 'Grill')
};
function init() {
  if (sessionStorage.getItem('sharedTickFailFixture')) return;
  sessionStorage.setItem('sharedTickFailFixture', '1');
  const day = new Date(Date.now() + 10 * 3600000).toISOString().slice(0, 10);
  localStorage.setItem('lk.prep.here', JSON.stringify({ d: day, ids: ['bo'] }));
}
// the page runs these by their text, so each stands alone
function wallInit() {
  if (sessionStorage.getItem('sharedTickFailFixture')) return;
  sessionStorage.setItem('sharedTickFailFixture', '1');
  const day = new Date(Date.now() + 10 * 3600000).toISOString().slice(0, 10);
  localStorage.setItem('lk.prep.here', JSON.stringify({ d: day, ids: ['bo'] }));
  try { localStorage.setItem('lk.wall', '1'); } catch (e) {}
}
const done = (p, id) => p.evaluate(k => !!(window.__fake.dump()[k] || {}).done, itemKey(id));
const box = (p, id) => p.locator('#nbr-' + id + ' .nb-box').first();
// the nearest the words come to the row: the box's centre to the box's centre, and the gap between the rectangles
async function away(p, rowSel, wordsSel) {
  return p.evaluate(([r, w]) => {
    const a = document.querySelector(r), b = document.querySelector(w);
    if (!a || !b) return null;
    const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(), vis = y.width > 0 && y.height > 0;
    const dx = Math.max(0, x.left - y.right, y.left - x.right), dy = Math.max(0, x.top - y.bottom, y.top - x.bottom);
    return { gap: Math.round(Math.hypot(dx, dy)), vis, inView: y.top >= 0 && y.bottom <= innerHeight && y.left >= 0 && y.right <= innerWidth };
  }, [rowSel, wordsSel]);
}
async function run(b, where, w, h, init0, mode, expect) {
  const tag = where + ' at ' + w + ', ' + mode;
  const p = await L.open(b, '#/prep', { who: 'ann', touch: true, settings: { shared: true }, extra, width: w, height: h, init: init0, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('#nbr-t1 .nb-box'));
  await box(p, 't1').click(); await L.settle(p, 250);
  ok(!!(await p.$('#pt-sheet')), tag + ': a tick on a shared screen asks Who did this?');
  await p.evaluate(m => { __fake.mode = m; }, mode);
  if (!(await p.$('#pt-sheet [data-pt="choose"][data-id="bo"]'))) { await p.locator('#pt-sheet [data-pt="others"]').click(); await L.settle(p, 150); }
  await p.locator('#pt-sheet [data-pt="choose"][data-id="bo"]').click(); await L.settle(p, mode === 'hold' ? 1200 : 500);
  const row = '#nbr-t1', alert = '#pt-sheet [role="alert"]';
  const said = (await L.txt(p, alert)) || '', sheet = (await L.txt(p, '#pt-sheet .pt-sheet')) || '';
  const pressed = await box(p, 't1').getAttribute('aria-pressed');
  ok(pressed === 'false' && (mode === 'hold' || !(await done(p, 't1'))), tag + ': the row is not left ticked (aria-pressed ' + pressed + ', ' + (await p.evaluate(() => document.querySelector('#nbr-t1') ? document.querySelector('#nbr-t1').className : 'no row')) + ')');
  ok(!/Ticked/.test((await L.txt(p, '.p-toast')) || ''), tag + ': never announced as Ticked');
  if (mode === 'hold') {
    ok(/Slice onions/.test(sheet), tag + ': while it waits, the sheet still names the line (' + sheet.slice(0, 90) + ')');
    ok(await p.evaluate(() => LK_PREP.unsent()), tag + ': the waiting save counts as Not sent');
  } else {
    ok(expect.test(said), tag + ': the cook is told in words: "' + said + '"');
    ok(/Slice onions/.test(sheet), tag + ': the sheet names the line (' + sheet.slice(0, 90) + ')');
    ok(!!(await p.$('#pt-sheet [data-pt="retry"]')), tag + ': Try again is offered');
    const d = await away(p, row, alert);
    console.log('MEASURE ' + tag + ': row to message gap ' + (d && d.gap) + ' px, message in view ' + (d && d.inView));
    ok(d && d.vis && d.inView, tag + ': the message is on screen');
    ok(d && d.gap <= (w >= 1280 ? 700 : 500), tag + ': the message is near the tapped row (' + (d && d.gap) + ' px)');
    await L.settle(p, 14000);
    ok(/./.test((await L.txt(p, alert)) || ''), tag + ': the message is still there after 14 seconds (no timer)');
    await p.evaluate(() => { __fake.mode = 'ok'; });
    await p.locator('#pt-sheet [data-pt="retry"]').click(); await L.settle(p, 700);
    ok(await done(p, 't1') && !(await p.$('#pt-sheet')), tag + ': Try again saves it once the signal is back');
  }
  ok(p.errors.length === 0, tag + ': no page errors ' + p.errors.join(' | '));
  await p.context().close();
}
(async () => {
  const b = await L.start();
  try {
    for (const [w, h] of [[1920, 1080], [390, 844]]) {
      for (const [where, init0] of [['list', init], ['wall board', wallInit]]) {
        await run(b, where, w, h, init0, 'deny', /Could not save\. The line is not ticked/);
        await run(b, where, w, h, init0, 'fail', /Not sure this tick was saved/);
        await run(b, where, w, h, init0, 'hold', null);
      }
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
