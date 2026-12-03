// What staff asked for, on the supplier order's own rows (staff requests council, R, owner 3 Dec 2026,
// docs/supplier-requests-options/brief.md). Today's staff requests are read once when a supplier opens; the asked amount
// and Use sit on the matched row; requests that match nothing are named below the list; a failed read says so and never
// looks like no requests; after Record one line says what was ordered against what was asked; nothing ticks Orders.
// Synthetic suppliers only (tests/supplier-fixtures.js). The test clock is 14:00 in Brisbane.
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results(), { txt } = L;
const qty = id => 'input[data-sf="qty"][data-i="' + id + '"]';
const use = id => '[data-su="ask-use"][data-i="' + id + '"]';
const line = id => '.su-row[data-item="' + id + '"] .su-asked-line';
const requestKey = id => F.key(['orders', F.today, 'lines', id]);
const orderReads = p => p.evaluate(() => (window.__fake.reads || []).filter(k => /\/orders\/\d{4}-\d{2}-\d{2}\/lines/.test(k)).length);
const req = (text, q, by, minsAgo) => ({ text, qty: q, recipes: [], addedBy: by, addedById: by.toLowerCase(), addedAt: L.NOW - minsAgo * 60000, ordered: false, deleted: false });
const copy = x => JSON.parse(JSON.stringify(x));
async function open(b, extra, opts) {
  const p = await L.open(b, '#/suppliers/northside', Object.assign({ who: 'bo', extra, wait: 1800, width: 1280, height: 900 }, opts || {}));
  await L.waitFor(p, () => !!document.querySelector('input[data-sf="qty"]'), null, 15000);
  return p;
}
const settled = p => L.waitFor(p, () => !!document.querySelector('.su-asked-line, .p-readerr, .su-unmatched') || !document.querySelector('[aria-busy="true"]'), null, 6000);

(async () => {
  const b = await L.start();

  // Opening a supplier reads today's requests once, and the matched row says who asked for what, with Use.
  const extra = F.fixture({ [requestKey('eggs')]: req('Eggs', '2 trays', 'Sam', 150), [requestKey('cream')]: req('Cream', '', 'Ann', 90) });
  let p = await open(b, extra);
  await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 6000);
  ok(await orderReads(p) === 1, 'opening a supplier reads today\'s staff requests once (' + await orderReads(p) + ')');
  ok(/^Asked 2 kg · Ann 13:00/.test(await txt(p, line('t-stock'))), 'the matched row says what was asked, who and when (' + await txt(p, line('t-stock')) + ')');
  ok((await p.$$('.su-asked-line')).length === 1, 'only the matched row has a line');
  ok(!(await p.$('[data-su="requests"]')) && !(await p.$('.su-asked')) && !(await p.$('.su-request')), 'no Staff requests chip, no strip above the rows and no small "Staff asked for this"');
  ok(/Asked for\s*1/.test(await txt(p, '[data-su="filter"][data-f="asked"]')), 'Asked for is offered at once with the matched count');
  const box = await p.$eval(use('t-stock'), e => { const r = e.getBoundingClientRect(); return { h: r.height, t: e.textContent }; });
  ok(box.t === 'Use 2 kg' && box.h >= 44, 'Use 2 kg is offered and is at least 44 px tall (' + box.h + ')');
  const un = await txt(p, '.su-unmatched');
  ok(/^Staff requests not on this list: .*Eggs 2 trays, Cream\. They stay on the Order list\.$/.test(un), 'requests that match nothing are named in plain words (' + un + ')');
  ok(await p.evaluate(() => { const u = document.querySelector('.su-unmatched').getBoundingClientRect().top, rows = [...document.querySelectorAll('.su-row')]; return rows.every(r => r.getBoundingClientRect().top < u); }), 'the unmatched line sits below the list, so the first row does not move');

  // Use fills only that row's box; the box then reads as a value, and nothing is ticked on Orders.
  await p.click(use('t-stock')); await L.settle(p, 150);
  ok(await p.inputValue(qty('t-stock')) === '2 kg' && !(await p.$(use('t-stock'))), 'Use fills 2 kg and steps aside');
  ok((await p.$$eval('input[data-sf="qty"]', els => els.filter(e => e.value).length)) === 1, 'no other row was filled');
  ok(await p.$eval(qty('t-stock'), e => getComputedStyle(e).fontWeight) >= 700 && await p.$eval(qty('t-case'), e => getComputedStyle(e).fontWeight) < 700, 'a filled box is bold, an empty box with its hint is not');
  ok(/Asked 2 kg · Ann 13:00/.test(await txt(p, line('t-stock'))), 'the asked words stay after Use');
  ok(/TEST STOCK 1KG BAG: 2 kg added, as staff asked/.test(await p.evaluate(() => (document.querySelector('[aria-live]:not(:empty), .bk-say, [role="status"]') || {}).textContent || '') + await p.evaluate(() => document.body.textContent)), 'the tap says what it did, by name');
  ok((await p.evaluate(() => window.__fake.dump()))[requestKey('request-test')].ordered === false, 'the request is not ticked by Use');

  // Switching suppliers and back reads nothing more.
  await p.click('[data-su="pick"][data-sid="west-bay"]'); await L.settle(p, 400);
  await p.click('[data-su="pick"][data-sid="northside"]'); await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 5000);
  ok(await orderReads(p) === 1, 'switching suppliers reuses the requests already read (' + await orderReads(p) + ')');
  ok(!p.errors.length, 'no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Two requests show the words only; another unit says how the item is ordered; an order newer than the request hides Use.
  p = await open(b, F.fixture({ [requestKey('request-test')]: req('Test stock request', '2 kg', 'Ann', 60), [requestKey('again')]: req('Test stock request', '2 kg', 'Ann', 200) }));
  await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 6000);
  ok(/^Asked 2 kg twice · Ann 10:40 and 13:00$/.test(await txt(p, line('t-stock'))) && !(await p.$(use('t-stock'))), 'two requests: the words only, no Use (' + await txt(p, line('t-stock')) + ')');
  await p.context().close();
  p = await open(b, F.fixture({ [requestKey('request-test')]: req('Test stock request', '3 bags', 'Ann', 60) }));
  await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 6000);
  ok(/Asked 3 bags · Ann 13:00 · ordered by the kg/.test(await txt(p, line('t-stock'))) && !(await p.$(use('t-stock'))), 'another unit: no Use, and it says how the item is ordered (' + await txt(p, line('t-stock')) + ')');
  await p.context().close();
  p = await open(b, F.fixture({ [requestKey('request-test')]: req('Test stock request', '2 kg', 'Ann', 3 * 24 * 60) }));
  await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 6000);
  ok(/Asked 2 kg/.test(await txt(p, line('t-stock'))) && !(await p.$(use('t-stock'))), 'the item was ordered after the request was made: no Use, so it is not ordered twice');
  await p.context().close();

  // A failed read is one plain line above the rows with Try again, never "no requests"; Try again reads again.
  p = await open(b, F.fixture(), { failReads: '/orders/\\d{4}-\\d{2}-\\d{2}/lines' });
  await L.waitFor(p, () => !!document.querySelector('.p-readerr'), null, 6000);
  const fail = await txt(p, '.p-readerr');
  ok(/Could not load today's staff requests/.test(fail) && /Try again/.test(fail), 'a failed read says so, with Try again (' + fail + ')');
  ok(await p.evaluate(() => document.querySelector('.p-readerr').getBoundingClientRect().top < document.querySelector('.su-row').getBoundingClientRect().top), 'the failed-read line sits above the rows');
  ok(!(await p.$('.su-asked-line')) && !(await p.$('.su-unmatched')) && !(await p.$('[data-su="filter"][data-f="asked"]')), 'no row lines, no unmatched line and no Asked for: nothing looks like "no requests"');
  await p.evaluate(() => { window.__fake.failReads = null; });
  await p.click('[data-su="requests-retry"]');
  await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 6000);
  ok(!(await p.$('.p-readerr')) && /Asked 2 kg/.test(await txt(p, line('t-stock'))), 'Try again reads the requests and shows them');
  ok(!p.errors.length, 'failed read: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // After Record: one line from the requests already held, with what was ordered against what was asked, and no read.
  const seed = copy(F.fixture()); seed[F.key(['suppliers', 'northside'])].cutoffId = '';
  p = await open(b, seed);
  await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 6000);
  await p.fill(qty('t-stock'), '1 kg'); await p.fill(qty('t-case'), '1');
  await p.click('[data-su="review"]');
  await L.waitFor(p, () => { const el = document.querySelector('[data-su="record"]'); return el && !el.disabled; }, null, 5000);
  const before = await orderReads(p);
  await p.click('[data-su="record"]');
  await L.waitFor(p, () => !!document.querySelector('.su-asked-after'), null, 10000);
  const after = await txt(p, '.su-asked-after');
  ok(after === 'Staff asked for one of these items. Tick it on the Order list once it is ordered. TEST STOCK 1KG BAG: 1 kg ordered, 2 kg asked.', 'after Record one line says what was ordered against what was asked (' + after + ')');
  ok(await orderReads(p) === before, 'Record reads no staff requests again');
  ok((await p.evaluate(() => window.__fake.dump()))[requestKey('request-test')].ordered === false, 'Record ticks nothing on the Order list');
  ok(!p.errors.length, 'record: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // A phone: the row line and Use fit with no sideways scroll.
  p = await open(b, extra, { width: 390, height: 844 });
  await L.waitFor(p, () => !!document.querySelector('.su-asked-line'), null, 6000);
  ok(!(await L.overflow(p)) && await p.$eval(use('t-stock'), e => e.getBoundingClientRect().height) >= 44, '390 px: no sideways scroll and Use stays 44 px');
  await p.context().close();

  // Same as... (chef first, 3 Dec 2026): the head chef links Eggs to an item where they see it, and can undo it.
  const sup = () => p.evaluate(k => window.__fake.dump()[k], F.key(['suppliers', 'northside']));
  const sameBtn = t => '[data-su="same-as"][data-t="' + t + '"]';
  p = await open(b, extra);
  await L.waitFor(p, () => !!document.querySelector('.su-unmatched'), null, 6000);
  ok(await txt(p, sameBtn('Eggs')) === 'Eggs is on this list as...' && !!(await p.$(sameBtn('Cream'))), 'each unmatched name has its own Same as... for the head chef');
  ok(!(await p.$('.su-same-pick')), 'the picker is closed until a name is tapped');
  await p.click(sameBtn('Eggs')); await L.settle(p, 150);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'su-same-q') && await p.$eval(sameBtn('Eggs'), e => e.getAttribute('aria-expanded')) === 'true', 'tapping Eggs opens the picker in place, with the search ready');
  ok((await p.$$('[data-su="same-pick"]')).length === 6, 'with nothing typed it lists this supplier\'s items');
  await p.type('#su-same-q', '250'); await L.settle(p, 150);
  const picks = await p.$$eval('[data-su="same-pick"]', els => els.map(e => e.getAttribute('data-i')));
  ok(picks.length === 1 && picks[0] === 't-case' && await p.evaluate(() => document.activeElement && document.activeElement.id === 'su-same-q'), 'typing narrows the list and keeps the caret (' + picks.join(',') + ')');
  const v0 = (await sup()).v;
  await p.click('[data-su="same-pick"][data-i="t-case"]');
  await L.waitFor(p, () => !!document.querySelector('.su-same-done'), null, 6000);
  ok(/^Eggs now matches TEST CASE PRODUCT 12 X 250G\. Its request shows on that row\. Undo$/.test(await txt(p, '.su-same-done')), 'it says what it did, by name (' + await txt(p, '.su-same-done') + ')');
  let saved = await sup();
  ok(saved.items.find(i => i.id === 't-case').aliases.includes('Eggs') && saved.v === v0 + 1, 'Eggs is saved as another name on that item, as one new catalogue version');
  ok(/^Asked 2 trays · Sam 11:30/.test(await txt(p, line('t-case'))), 'the request now shows on that row (' + await txt(p, line('t-case')) + ')');
  ok(!/Eggs/.test(await txt(p, '.su-unmatched')) && /Cream/.test(await txt(p, '.su-unmatched')) && !(await p.$(sameBtn('Eggs'))), 'Eggs leaves the unmatched line; Cream stays');
  ok((await p.evaluate(() => window.__fake.dump()))[requestKey('eggs')].ordered === false, 'linking ticks nothing on the Order list');
  await p.click('[data-su="same-undo"]');
  await L.waitFor(p, () => /no longer linked/.test((document.querySelector('.su-same-done') || {}).textContent || ''), null, 6000);
  saved = await sup();
  ok(!saved.items.find(i => i.id === 't-case').aliases.includes('Eggs') && /Eggs 2 trays/.test(await txt(p, '.su-unmatched')) && !(await p.$(line('t-case'))), 'Undo takes the name off again and Eggs is back below the list');
  ok(!p.errors.length, 'same as: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // A sous chef orders but does not change the catalogue: the line stays words only.
  p = await open(b, extra, { who: 'sam' });
  await L.waitFor(p, () => !!document.querySelector('.su-unmatched'), null, 6000);
  ok(!(await p.$('[data-su="same-as"]')), 'a sous chef sees no Same as...');
  await p.context().close();
  // A phone: the picker fits.
  p = await open(b, extra, { width: 390, height: 844 });
  await L.waitFor(p, () => !!document.querySelector('.su-unmatched'), null, 6000);
  await p.click(sameBtn('Eggs')); await L.settle(p, 150);
  ok(!(await L.overflow(p)) && (await p.$$eval('[data-su="same-pick"], [data-su="same-as"], [data-su="same-cancel"]', els => els.every(e => e.getBoundingClientRect().height >= 44))), '390 px: the picker has no sideways scroll and every button is 44 px tall');
  await p.click('[data-su="same-cancel"]'); await L.settle(p, 100);
  ok(!(await p.$('.su-same-pick')) && await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-t') === 'Eggs'), 'Not on this list closes it and hands focus back');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
