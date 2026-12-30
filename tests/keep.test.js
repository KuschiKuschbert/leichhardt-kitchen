// What already works well and must keep working while the usability plan changes the pages around it:
// "Logged often" fills the whole wastage form, Back walks out of a sub-recipe, the admin lists show more on request,
// the reason sheet closes with Escape, and a read lost to a bad signal does not break the wastage page.
const L = require('./lib');
const { R, ok } = L.results();
// Rice logged as expired stock on two of the last 14 days, as the nightly wastage summary has it (22 Oct 2026)
function riceTwice() {
  return L.wasteSum([{ t: 'Rice', n: 2, r: { expired: 2 }, unit: 'portions', reason: 'expired', sec: 'Pans', amt: 1, last: { unit: 'portions', reason: 'expired', sec: 'Pans', amt: 1 } }]);
}
(async () => {
  const b = await L.start();
  let p;

  // wastage: "Logged often" fills item, unit, reason and section in one tap, and puts the cursor in Amount
  p = await L.open(b, '#/waste', { wait: 1500, extra: riceTwice() });
  await L.wLog(p);
  // found by its selector when it is used, not held: the page can draw again between finding and tapping (docs/flaky-tests.md)
  const often = '[data-p="woften"]';
  ok(/Rice/.test(await p.textContent(often, { timeout: 2000 }).catch(() => '') || ''), 'waste: Rice logged on two days shows under Logged often');
  if (await p.$(often)) await p.click(often);
  await L.settle(p, 250);
  const f = await p.evaluate(() => ({
    text: (document.getElementById('w-text') || {}).value,
    unit: (document.querySelector('[data-p="wunit"][aria-checked="true"]') || {}).textContent,
    reason: (document.querySelector('.w-rbig [aria-checked="true"] strong') || {}).textContent,
    sec: (document.getElementById('w-sec') || {}).value,
    focus: document.activeElement && document.activeElement.getAttribute('data-k')
  }));
  ok(f.text === 'Rice' && f.unit === 'portions' && /Expired stock/.test(f.reason || '') && f.sec === 'Pans', 'waste: Logged often fills item, unit, reason and section ' + JSON.stringify(f));
  ok(f.focus === 'w-amt', 'waste: the cursor goes to Amount (' + f.focus + ')');

  // wastage: the Log waste sheet (3 Nov 2026, with the reasons as chips in it) closes with Escape and gives focus back to its button
  await p.keyboard.press('Escape');
  await L.settle(p, 250);
  ok(await p.$('.w-sheet') === null, 'waste: Escape closes the Log waste sheet');
  ok(await p.evaluate(() => !!document.activeElement && document.activeElement.classList.contains('w-logbtn')), 'waste: focus goes back to Log waste');
  ok(p.errors.length === 0, 'waste: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // the waste hints on the prep and order lists come from the summary too
  p = await L.open(b, '#/prep', { wait: 1500, extra: riceTwice() });
  await p.fill('#p-text', 'Rice'); await L.settle(p, 250);
  ok(/Logged as waste 2 times in 14 days \(mostly expired stock\)/.test(await L.txt(p, '#p-hint') || ''), 'prep: Rice says it was logged as waste twice (' + await L.txt(p, '#p-hint') + ')');
  await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 900);
  await p.fill('#o-text', 'Rice'); await L.settle(p, 250);
  ok(/Expired stock logged 2 times in 14 days\.$/.test(await L.txt(p, '#o-hint') || ''), 'orders: Rice says it was logged as waste, and no advice on how much (' + await L.txt(p, '#o-hint') + ')');
  ok(p.errors.length === 0, 'waste hints: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // wastage: the summary cannot be read (bad signal): it does not break the page or the form
  p = await L.open(b, '#/waste', { wait: 1500, extra: riceTwice(), failReads: '/summary/waste$' });
  await L.wLog(p);
  ok(await p.$('#w-text') !== null && await p.$('.w-row') !== null, 'waste: with the summary unreadable the form and today\'s entries still show');
  ok(await p.evaluate(() => window.__fake.reads.some(r => /\/summary\/waste$/.test(r))), 'waste: the summary was asked for');
  ok(p.errors.length === 0, 'waste, summary unreadable: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // recipes: into a sub-recipe and Back out again, with the trail linking up
  p = await L.open(b, '#/recipes', { wait: 1200 });
  const dishes = await p.evaluate(() => [...document.querySelectorAll('#shelves a.dish')].map(a => a.getAttribute('href')));
  let dish = '', sub = '';
  for (const h of dishes) {
    await p.evaluate(x => { location.hash = x; }, h);
    await L.settle(p, 250);
    sub = await p.evaluate(x => { const a = [...document.querySelectorAll('#main a[href^="' + x + '/"]')][0]; return a ? a.getAttribute('href') : ''; }, h);
    if (sub) { dish = h; break; }
  }
  ok(!!sub, 'recipes: a dish links to a sub-recipe (' + dish + ' to ' + sub + ')');
  if (sub) {
    const dishName = await p.evaluate(() => document.querySelector('.card-head h2').textContent);
    await L.tap(p, '#main a[href="' + sub + '"]');
    await L.settle(p, 300);
    ok(await p.evaluate(() => location.hash) === sub, 'recipes: the sub-recipe opens on its own address');
    ok(await p.$('.trail a[href="' + dish + '"], .crumbs a[href="' + dish + '"]') !== null, 'recipes: the trail links back to the dish');
    ok(await p.locator('.wtop [data-act="back"]').getAttribute('aria-label') === 'Back to recipe' && await p.locator('.zoombar').count() === 0, 'recipes: the header arrow names the parent return without a floating duplicate');
    await p.goBack();
    await L.settle(p, 300);
    ok(await p.evaluate(() => location.hash) === dish && await p.evaluate(() => document.querySelector('.card-head h2').textContent) === dishName, 'recipes: Back returns to the dish');
  }
  ok(p.errors.length === 0, 'recipes: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // admin: a long list shows 15, then more on request, then fewer; the search narrows it
  const cfg = L.seed()[['kitchens', L.PIN, 'config', 'main'].join('/')];
  const many = cfg.people.concat(Array.from({ length: 17 }, (_, i) => ({ id: 'p' + i, name: 'Cook ' + (i + 1), role: 'staff', add: true, tick: true, del: false, active: true })));
  const extra = {}; extra[['kitchens', L.PIN, 'config', 'main'].join('/')] = Object.assign({}, cfg, { people: many });
  p = await L.open(b, '#/admin', { admin: true, wait: 1800, width: 1280, height: 900, extra });
  await L.adminTab(p, 'people');
  await L.settle(p, 300);
  const cnt = () => p.evaluate(() => (document.querySelector('[data-lvb="people"] .lv-count') || {}).textContent || '');
  ok(/Showing 15 of 21 people/.test(await cnt()), 'admin: the people list shows 15 of 21, including the signed-in head (' + await cnt() + ')');
  await p.click('[data-p="lv-more"][data-lv="people"]');
  await L.settle(p, 200);
  ok(/^21 people/.test(await cnt()) && await p.$('[data-p="lv-less"][data-lv="people"]') !== null, 'admin: Show more shows all 21, with Show fewer');
  await p.fill('[data-k="lv-q:people"]', 'cook 1');
  await L.settle(p, 300);
  ok(/matching/.test(await cnt()) && await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-k')) === 'lv-q:people', 'admin: the search narrows the list and keeps the cursor (' + await cnt() + ')');
  ok(p.errors.length === 0, 'admin: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  await b.close();
  L.report(R);
})();
