// Every section's tubs in one Expiry check row on Prep, All, for the head chef and sous chefs
// (head chef, 1 January 2027, docs/expiry-seen-options/brief.md, step 1). Made-up tubs in the Firebase stand-in.
const assert = require('node:assert/strict');
const K = require('./expiry-kitchen');
const { L, tub, kitchen, dated, busy, key, day, STOCK, DAY } = K;

const ROW = 'details.px-every';
const act = name => '[data-p="px-' + name + '"]';
const open = (b, tubs, o = {}) => L.open(b, '#/prep', { who: 'head', extra: kitchen(tubs, o.sections), wait: 1500, ...o });
const loud = p => p.locator(ROW + ' > summary > span').innerText();
const sub = p => p.locator(ROW + ' > summary small').innerText();
const body = p => p.locator(ROW).innerText();
const unfold = p => p.locator(act('every-fold')).click();
const row = (p, name) => p.locator(act('every-tub')).filter({ hasText: name });
const reads = p => p.evaluate(() => __fake.bill.filter(x => /\/expiryBatches/.test(x.path)).map(x => x.kind + ' ' + x.n));
const clear = p => p.evaluate(() => { __fake.bill.length = 0; });
const says = (p, re) => L.waitFor(p, r => new RegExp(r, 'i').test((document.querySelector('details.px-every > summary') || {}).innerText || ''), re.source);
const gone = (p, t) => p.evaluate(([k, d]) => __fake.write(k, d), [t.key, { ...t.data, open: false, outcome: 'used', lastOp: 'used', v: 2, by: 'bo', at: L.NOW - 300000 }]);
// what a chef's tap costs and what it does: the page's own errors end every check
async function page(b, tubs, o, run) {
  const p = await open(b, tubs, o);
  try { await run(p); assert.deepEqual(p.errors, []); } catch (e) { if (process.env.SHOT) { await p.screenshot({ path: process.env.SHOT }); console.log(p.errors, await p.locator('.px-expiry').allInnerTexts()); } throw e; } finally { await p.context().close(); }
}

async function oneRowForChefs(b) {
  for (const who of ['head', 'sam']) await page(b, busy(), { who }, async p => {
    assert.equal(await p.locator('.px-expiry').count(), 1, who + ' has one expiry row on All');
    assert.match(await loud(p), /^2 too old · 3 check today$/);
    assert.match(await sub(p), /^All\s+at 14:00$/);
    assert.deepEqual(await reads(p), ['query 8'], 'one look reads each open tub once and starts no listener');
    assert.equal(await p.evaluate(sel => { const e = document.querySelector(sel), h = document.querySelector('.nb-left .nb-hd'); return !!(e.compareDocumentPosition(h) & 4); }, ROW), true, 'above the first section');
    await unfold(p);
    assert.deepEqual(await p.locator('.px-sec').allInnerTexts().then(x => x.map(t => t.toLowerCase())), ['larder', 'pans', 'grill'], 'sections with a tub past its date first, in the kitchen\'s order');
    assert.deepEqual(await p.locator(act('every-tub') + ' b').allInnerTexts(), ['Potato salad', 'Garden salad', 'Pumpkin soup', 'Cooked rice', 'Raw chicken pieces']);
    assert.match(await body(p), /1 label to fill in/);
    await p.evaluate(() => LK_PREP.state && window.dispatchEvent(new Event('online')));
    await p.locator(act('every-fold')).click(); await p.locator(act('every-fold')).click();
    assert.deepEqual(await reads(p), ['query 8'], 'opening, closing and redrawing the row reads nothing');
    await clear(p);
    await p.locator(act('every-check')).click();
    await L.waitFor(p, () => __fake.bill.some(x => /expiryBatches/.test(x.path)));
    assert.deepEqual(await reads(p), ['query 8'], 'Check again reads each open tub once more');
  });
}

async function staffAndLeadsAsBefore(b) {
  for (const who of ['ann', 'lou']) await page(b, busy(), { who }, async p => {
    await p.locator('.ks-b[data-v="pans"], .nb-left .nb-hd').first().waitFor();
    if (await p.locator('.ks-b[data-v="pans"]').isVisible()) await p.locator('.ks-b[data-v="pans"]').click();
    await p.locator('details.px-expiry[data-section="Pans"]').waitFor();
    assert.equal(await p.locator('.px-expiry').count(), 1, who + ' sees the one section they are on, as before');
    assert.equal(await p.locator(act('every-back')).count(), 0);
    assert.deepEqual((await reads(p)).filter(x => /query/.test(x)), [], who + ' reads no other section');
    const every = p.locator('[data-p="tab"][data-v=""]');
    assert.equal(await every.count(), 1, 'the All tab is there to try');
    await every.click(); await L.settle(p, 500);
    assert.equal(await p.locator('.px-expiry').count(), await p.locator('details.px-expiry[data-section="Pans"]').count(), who + ' keeps only their own section\'s row on All');
    assert.equal(await p.locator(ROW).count(), 0, who + ' has no row for every section on All');
    assert.deepEqual((await reads(p)).filter(x => /query/.test(x)), [], who + ' on All reads no tubs');
  });
  // nobody else's page, and not the wall board or a past day
  await page(b, busy(), { width: 1280, height: 900 }, async p => {
    await p.locator('[data-p="wall"]').click();
    await p.locator('.wb').waitFor();
    assert.equal(await p.locator(ROW).count(), 0, 'the wall board stays a list of jobs');
    await p.locator('[data-p="wall"]').click();
    await p.locator(ROW).waitFor();
    await p.locator('[data-p="day"][data-d="-1"]').click();
    await L.waitFor(p, () => !document.querySelector('details.px-every'));
  });
}

async function threeTapsToUsedUp(b) {
  await page(b, busy(), {}, async p => {
    await unfold(p);
    await clear(p);
    await row(p, 'Pumpkin soup').click();
    const soup = busy()[0], tubSel = act('batch') + '[data-id="' + soup.id + '"]';
    await p.locator(tubSel + '[aria-expanded="true"]').waitFor();
    assert.equal(await p.locator('[data-p="tab"][data-v="Pans"]').getAttribute('aria-pressed'), 'true', 'the tub opens in its own section');
    assert.deepEqual(await reads(p), ['listen 4'], 'only that section\'s own list starts');
    await L.waitFor(p, s => document.activeElement === document.querySelector(s), tubSel);
    await p.locator(act('used')).click();
    await L.waitFor(p, k => __fake.dump()[k].open === false, soup.key);
    await L.waitFor(p, () => /used up/.test((document.querySelector('.px-receipt') || {}).innerText || ''));
    await clear(p);
    await p.locator(act('every-back')).click();
    await says(p, /All\s+at 14:00\s+1 too old · 3 check today/);
    assert.equal(await p.locator(ROW).evaluate(e => e.open), true, 'the list is still open');
    assert.equal(await row(p, 'Pumpkin soup').count(), 0, 'the tub just used up is off the list');
    assert.deepEqual(await reads(p), ['query 7'], 'coming back from a section is one new look');
    await p.locator('[data-p="tab"][data-v="Grill"]').click();
    await L.settle(p, 300);
    await clear(p);
    await p.locator('[data-p="tab"][data-v=""]').click();
    await L.waitFor(p, () => __fake.bill.some(x => /expiryBatches/.test(x.path)));
    assert.deepEqual(await reads(p), ['query 7'], 'opening All again is a new look');
  });
}

// The page moves under the finger: a second tap in the same place never lands on a tub's buttons
// the guard lasts 480 ms on the page's own clock, longer than a quiet page takes to settle
async function guardOver(p) {
  const until = await p.evaluate(() => performance.now() + 500);
  await L.waitFor(p, t => performance.now() > t, until);
}

async function doubleTap(b) {
  await page(b, busy(), { touch: true }, async p => {
    await unfold(p);
    for (const name of ['Potato salad', 'Pumpkin soup', 'Cooked rice']) {
      const t = row(p, name);
      await t.scrollIntoViewIfNeeded();
      const box = await t.boundingBox(), at = [box.x + box.width / 4, box.y + box.height / 2];
      await p.touchscreen.tap(...at); await p.touchscreen.tap(...at);
      await p.locator(act('every-back')).waitFor();
      await guardOver(p);
      assert.equal(await p.locator('dialog.px-sheet').count(), 0);
      await p.locator(act('every-back')).click();
      await p.locator(ROW).waitFor();
      await guardOver(p);
    }
    assert.equal(await p.evaluate(s => Object.entries(__fake.dump()).filter(([k, v]) => k.startsWith(s) && !v.open).length, STOCK), 0, 'no tub was closed by a double tap');
  });
}

async function backToTheSamePlace(b) {
  const many = Array.from({ length: 16 }, (_, i) => tub('m' + i, 'Soup ' + (i + 10), 'Pans', 'Soups', 3));
  await page(b, many, {}, async p => {
    await unfold(p);
    await row(p, 'Soup 24').scrollIntoViewIfNeeded();
    // found and measured in one step: the row is repainted when the read lands, and an element held from before is gone
    const top = () => p.evaluate(() => Math.round([...document.querySelectorAll('[data-p="px-every-tub"]')].find(e => /Soup 24/.test(e.textContent)).getBoundingClientRect().top));
    const before = await top();
    await row(p, 'Soup 24').click();
    const sel = act('batch') + '[data-id="' + many[14].id + '"]';
    await p.locator(sel + '[aria-expanded="true"]').waitFor();
    assert.equal(await p.locator(act('used')).isVisible(), true, 'a tub after the third is not behind another tap');
    await p.evaluate(() => { __fake.slowReads = /\/expiryBatches$/; });
    await p.locator(act('every-back')).click();
    await p.locator(ROW).waitFor();
    const same = async when => { const after = await top(); assert.ok(Math.abs(after - before) <= 2, 'Back returns to the same place ' + when + ' (' + before + ', ' + after + ')'); };
    await same('while it reads again');
    await p.evaluate(() => { __fake.slowReads = null; __fake.arrive(); });
    await says(p, /All\s+at 14:00/);
    await same('after the read lands');
    assert.match(await p.evaluate(() => document.activeElement.innerText), /Soup 24/);
  });
}

async function closedBySomebodyElse(b) {
  await page(b, busy(), {}, async p => {
    await unfold(p);
    await gone(p, busy()[0]);
    assert.equal(await row(p, 'Pumpkin soup').count(), 1, 'the list does not change by itself');
    await row(p, 'Pumpkin soup').click();
    await L.waitFor(p, () => /Pumpkin soup is not on the Pans list any more\./.test((document.querySelector('.px-receipt') || {}).innerText || ''));
    assert.deepEqual((await reads(p)).filter(x => /^get/.test(x)), [], 'no read of the one tub');
    await p.locator(act('every-back')).click();
    await says(p, /1 too old · 3 check today/);
    assert.equal(await row(p, 'Pumpkin soup').count(), 0);
  });
  // the last tub in a section: the way back and the words stay
  await page(b, [tub('only', 'Raw chicken pieces', 'Grill', 'Fresh chicken or turkey pieces', 1)], {}, async p => {
    await unfold(p);
    await row(p, 'Raw chicken').click();
    await p.locator(act('used')).click();
    await L.waitFor(p, () => /used up/.test((document.querySelector('.px-receipt') || {}).innerText || ''));
    await p.locator(act('every-back')).click();
    await says(p, /Nothing to check today/);
    assert.match(await body(p), /No tubs in any section/);
  });
}

async function oddSections(b) {
  const sections = [{ id: 'larder', name: 'Larder' }, { id: 'pans', name: 'Hot pans', was: ['Pans'] }, { id: 'grill', name: 'Grill' }, { id: 'bar', name: 'Bar snacks', off: true }];
  const tubs = [tub('ren', 'Pumpkin soup', 'Pans', 'Soups', 3), tub('off', 'Potato salad', 'Bar snacks', 'Prepared coleslaw, potato or pasta salad', 5),
    tub('odd', 'Garden salad', 'larder', 'Prepared side or garden salads', 2), tub('gen', 'Cooked rice', 'General', 'Cooked rice and pasta', 3)];
  await page(b, tubs, { sections }, async p => {
    assert.match(await loud(p), /3 too old · 1 check today/);
    await unfold(p);
    for (const [name, tab] of [['Pumpkin soup', 'Hot pans'], ['Potato salad', 'Bar snacks'], ['Garden salad', 'larder'], ['Cooked rice', 'General']]) {
      const t = tubs.find(x => x.data.name === name);
      await row(p, name).click();
      await p.locator(act('batch') + '[data-id="' + t.id + '"][aria-expanded="true"]').waitFor();
      assert.equal(await p.locator('.nb-tab[aria-pressed="true"]').getAttribute('data-v'), tab);
      await p.locator(act('used')).click();
      await L.waitFor(p, k => __fake.dump()[k].open === false, t.key);
      await L.waitFor(p, () => /used up/.test((document.querySelector('.px-receipt') || {}).innerText || ''));
      await p.locator(act('every-back')).click();
      await says(p, /All\s+at/);
      assert.equal(await row(p, name).count(), 0, name + ' can be closed from its section');
      await L.settle(p, 500);
    }
    assert.equal(await p.locator('.nb-tab[data-v="Bar snacks"]').count(), 0, 'the switched off section\'s tab goes again');
  });
}

async function nothingDue(b) {
  const quiet = [tub('up', 'Mushroom soup', 'Pans', 'Soups', 0), tub('n1', 'Slaw', 'Larder', '', 0), tub('n2', 'Rocket', 'Larder', '', 0), tub('n3', 'Gravy', 'Pans', '', 0)];
  await page(b, quiet, {}, async p => {
    assert.match(await loud(p), /^Nothing to check today, 3 need labels$/, 'None due always says how many tubs have no date yet');
    assert.equal(await p.locator(ROW).evaluate(e => e.classList.contains('px-attention')), false);
    await unfold(p);
    assert.match(await body(p), /Next to check: Mushroom soup, Pans, /);
    await p.locator(act('every-group')).click();
    await p.locator(act('every-tub')).filter({ hasText: 'Larder: 2 labels to fill in' }).click();
    // step 1 on its own: a label still opens today's label sheet
    await p.locator(act('label')).click();
    await p.locator('dialog [data-px-form="label"]').waitFor();
  });
  // a tub nobody labelled yesterday is not quiet: a section's own check counts it too
  await page(b, quiet.concat(tub('o1', 'Side salad', 'Larder', '', 1)), {}, async p => {
    assert.match(await loud(p), /^1 old label$/);
    assert.equal(await p.locator(ROW).evaluate(e => e.classList.contains('px-attention')), true);
    await unfold(p);
    assert.match(await body(p), /3 labels to fill in, 1 from /);
  });
  await page(b, [], {}, async p => {
    assert.match(await loud(p), /^Nothing to check today$/);
    assert.match(await sub(p), /at 14:00/);
  });
}

async function holdQualityAndOld(b) {
  const hold = tub('hold', 'Pumpkin soup', 'Grill', 'Prepared coleslaw, potato or pasta salad', 0, { storage: 'vac' });
  const old = Array.from({ length: 5 }, (_, i) => tub('w' + i, 'Old soup ' + i, 'Pans', 'Soups', 12 + i));
  await page(b, [hold, ...old, ...dated()], {}, async p => {
    assert.match(await loud(p), /^1 ask chef · 7 too old · 3 check today$/, 'a tub on hold is counted, and first');
    await unfold(p);
    assert.match(await body(p), /5 tubs more than a week too old/);
    assert.equal(await row(p, 'Old soup').count() > 0 && await row(p, 'Old soup').first().isVisible(), false);
    await p.locator(act('every-group')).click();
    assert.equal(await row(p, 'Old soup').count(), 5);
    assert.match(await row(p, 'Pumpkin soup').filter({ hasText: 'Ask the chef' }).innerText(), /Ask the chef/);
  });
}

async function couldNotLoad(b) {
  await page(b, busy(), { init: () => { window.__fake = Object.assign(window.__fake || {}, { mode: 'ok', writes: [], reads: [], failReads: /\/expiryBatches$/ }); } }, async p => {
    await says(p, /Could not load/);
    assert.doesNotMatch(await p.locator(ROW).innerText(), /nothing to check today/i);
    const tries = () => p.evaluate(() => __fake.reads.filter(x => /expiryBatches$/.test(x)).length);
    const n = await tries();
    await unfold(p); await unfold(p); await unfold(p);
    assert.equal(await tries(), n, 'a failed look is not tried again by a redraw');
    assert.match(await body(p), /This does not show what to check/);
    await p.evaluate(() => { __fake.failReads = null; });
    await p.locator(act('every-check')).click();
    await says(p, /2 too old · 3 check today/);
    // a later failure keeps the last numbers and their time
    await p.evaluate(() => { __fake.failReads = /\/expiryBatches$/; });
    await p.clock.fastForward(20 * 60000);
    await p.locator(act('every-check')).click();
    await says(p, /No answer\s+at 14:00/);
    assert.match(await loud(p), /2 too old · 3 check today/);
    // refused: nothing is left on screen
    await p.evaluate(() => { __fake.failReads = null; __fake.denyReads = /\/expiryBatches$/; });
    await p.locator(act('every-check')).click();
    await says(p, /Not allowed/);
    assert.equal(await p.locator(act('every-tub')).count(), 0);
  });
}

async function noSignal(b) {
  await page(b, busy(), {}, async p => {
    const tall = () => p.locator(ROW + ' > summary').evaluate(e => Math.round(e.getBoundingClientRect().height));
    const was = await tall();
    await unfold(p);
    await p.context().setOffline(true);
    await says(p, /No signal\s+at 14:00/);
    assert.equal(await tall(), was, 'with counts too, the closed row keeps its height');
    assert.match(await loud(p), /2 too old · 3 check today/, 'the last numbers stay, with their time');
    assert.match(await body(p), /This is from 14:00, from before the signal dropped/);
    await clear(p);
    await p.locator(act('every-check')).click();
    await L.settle(p, 400);
    assert.match(await loud(p), /2 too old · 3 check today/);
    await p.context().setOffline(false);
    await L.settle(p, 800);
    assert.deepEqual(await reads(p), [], 'the signal coming back reads nothing by itself');
  });
  await page(b, [tub('up', 'Mushroom soup', 'Pans', 'Soups', 0)], {}, async p => {
    assert.match(await loud(p), /^Nothing to check today$/);
    const tall = () => p.locator(ROW + ' > summary').evaluate(e => Math.round(e.getBoundingClientRect().height));
    const was = await tall();
    await p.context().setOffline(true);
    await says(p, /at 14:00\s+Not checked/);
    assert.equal(await tall(), was, 'the closed row keeps its height, so the prep lines under it do not move');
    assert.doesNotMatch(await p.locator(ROW).innerText(), /nothing to check today/i, 'an earlier read never says none due');
  });
}

const upcoming = n => Array.from({ length: n }, (_, i) => tub('a' + String(i).padStart(3, '0'), 'Mushroom soup', 'Pans', 'Soups', 1));

// the first review, of 54661c94: each of these said something the fridges did not
async function staleAfterAFailedCheck(b) {
  const tubs = upcoming(5);
  await page(b, tubs, {}, async p => {
    await unfold(p);
    await p.evaluate(([k, d]) => { __fake.failReads = /\/expiryBatches$/; __fake.write(k, d); }, [tubs[0].key, { ...tubs[0].data, made: day(-9), v: 2 }]);
    await p.locator(act('every-check')).click();
    await says(p, /No answer/);
    assert.match(await loud(p), /^Not checked$/, 'a failed check never says none due');
    await p.evaluate(() => { __fake.failReads = null; });
    await p.locator(act('every-check')).click();
    await says(p, /1 too old/);
    assert.match(await sub(p), /^All\s+at/);
  });
}

async function whatTheSectionShowsReachesAll(b) {
  const tomato = busy()[6];
  await page(b, [dated()[0], tomato], {}, async p => {
    await unfold(p);
    await row(p, 'Pumpkin soup').click();
    await p.locator(act('used')).waitFor();
    // another device finishes the other tub's label: it is due today, and the section shows it
    await p.evaluate(([k, d]) => __fake.write(k, d), [tomato.key, { ...tomato.data, category: 'Soups', storage: 'fridge', made: day(0), useBy: day(0), v: 2, lastOp: 'label' }]);
    await L.waitFor(p, () => /Tomato soup[\s\S]*Last day today/.test(document.querySelector('.px-expiry').innerText));
    await p.locator(act('used')).click();
    await L.waitFor(p, () => /used up/.test((document.querySelector('.px-receipt') || {}).innerText || ''));
    await p.locator(act('every-back')).click();
    await says(p, /1 check today/);
    assert.match(await body(p), /Tomato soup/);
  });
}

const pumpkinLine = (id, more) => ({ [key('days', day(0), 'items', id)]: { text: 'Pumpkin soup', station: 'Pans', qty: '1 tub', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 9000000, done: false, deleted: false, ...more } });
const box = (p, id) => p.locator('[data-p="tick"][data-id="' + id + '"]:visible').first();
const wide = { width: 1280, height: 900 };
const lineDone = (p, id, done) => L.waitFor(p, ([k, d]) => __fake.dump()[k].done === d, [key('days', day(0), 'items', id), done]);
const checkAgain = p => p.locator(act('every-check')).click();

async function undoOnAll(b) {
  const done = tub('soupline', 'Pumpkin soup', 'Pans', 'Soups', 0, { useBy: day(0), by: 'head' });
  const ticked = { done: true, doneAt: done.data.tickAt, doneBy: 'Alex', doneById: 'head', preparedBy: 'Alex', preparedById: 'head', preparedAt: done.data.tickAt, expiryId: done.id };
  await page(b, [done], { ...wide, extra: { ...kitchen([done]), ...pumpkinLine('soupline', ticked) } }, async p => {
    await says(p, /1 check today/);
    await box(p, 'soupline').click();
    await L.waitFor(p, k => __fake.dump()[k].open === false, done.key);
    await says(p, /May be old\s+at/);
    await unfold(p);
    await checkAgain(p);
    await says(p, /Nothing to check today/);
    assert.doesNotMatch(await loud(p), /label/);
  });
  // a tick made on All: the row says it changed, never none due, and reads nothing until asked
  await page(b, [], { ...wide, extra: { ...kitchen([]), ...pumpkinLine('fresh') } }, async p => {
    await says(p, /Nothing to check today/);
    await unfold(p);
    await clear(p);
    await box(p, 'fresh').click();
    await says(p, /at 14:00\s+Not checked/);
    assert.deepEqual((await reads(p)).filter(x => /query/.test(x)), [], 'a tick reads nothing');
    await checkAgain(p);
    await says(p, /Nothing to check today, 1 needs a label/);
    await box(p, 'fresh').click();
    await says(p, /at 14:00\s+Not checked/);
  });
}

// the second review, of f4de3e05
async function refusedUndo(b) {
  await page(b, [dated()[0]], { ...wide, extra: { ...kitchen([dated()[0]]), ...pumpkinLine('fresh') } }, async p => {
    await unfold(p);
    await box(p, 'fresh').click();
    await lineDone(p, 'fresh', true);
    await checkAgain(p);
    await L.waitFor(p, () => /1 label to fill in/.test(document.querySelector('details.px-every').innerText));
    // no signal for the Undo: it waits on this device, and reads show it as if it had happened
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await box(p, 'fresh').click();
    await lineDone(p, 'fresh', false);
    // reads answer again. The book tries a refused Undo once more, as a checked save: the server refuses that too
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.deny = /\/items\/fresh$|\/expiryBatches\//; });
    await says(p, /Not sent/);
    assert.doesNotMatch(await loud(p), /nothing to check today/i);
    await p.locator('.px-go-labels').click();
    await L.settle(p, 900);
    await clear(p);
    await p.locator('[data-p="tab"][data-v=""]').first().click();
    await says(p, /Not sent/);
    await L.settle(p, 500);
    assert.deepEqual((await reads(p)).filter(x => /^query/.test(x)), [], 'nothing is read while it waits');
    assert.doesNotMatch(await loud(p), /nothing to check today/i);
    // then the server refuses it: the tick and its tub are still there
    await p.evaluate(() => __fake.failHeld('permission-denied'));
    await lineDone(p, 'fresh', true);
    await p.locator('[data-p="tab"][data-v=""]').first().click();
    await p.locator(ROW).waitFor();
    if (await p.locator(act('every-check')).count()) await checkAgain(p);
    await L.waitFor(p, () => /1 label to fill in/.test(document.querySelector('details.px-every').innerText));
  });
}

async function refusedStillHere(b) {
  const here = tub('tub0', 'Pumpkin soup', 'Pans', 'Soups', 0, { recheckOn: day(0) });
  await page(b, [here], {}, async p => {
    await says(p, /1 check today/);
    await unfold(p);
    await row(p, 'Pumpkin soup').click();
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.locator(act('still')).click();
    await p.evaluate(() => { __fake.mode = 'ok'; });
    await p.locator(act('every-back')).click();
    await p.locator(ROW).waitFor();
    assert.doesNotMatch(await loud(p), /nothing to check today/i, 'not while it is waiting to send');
    if (await p.locator(act('every-check')).count()) { await checkAgain(p); await L.settle(p, 500); }
    await p.evaluate(() => __fake.failHeld('permission-denied'));
    await L.settle(p, 500);
    if (await p.locator(act('every-check')).count()) await checkAgain(p);
    await L.settle(p, 500);
    assert.match(await loud(p), /^1 check today$/, 'the recheck is still due');
  });
}

async function latePage(b) {
  await page(b, upcoming(2), { ...wide, extra: { ...kitchen(upcoming(2)), ...pumpkinLine('fresh') } }, async p => {
    await says(p, /Nothing to check today/);
    await unfold(p);
    for (const done of [true, false]) {
      await p.evaluate(() => { __fake.slowReads = /\/expiryBatches$/; });
      await clear(p);
      await checkAgain(p);
      await says(p, /Checking/);
      // a second tap while it is reading asks nothing more
      if (await p.locator(act('every-check')).count()) await checkAgain(p);
      await box(p, 'fresh').click();
      await lineDone(p, 'fresh', done);
      await p.evaluate(() => __fake.arrive());
      await L.settle(p, 500);
      assert.match(await loud(p), /^Not checked$/, 'an answer from before the ' + (done ? 'tick' : 'Undo') + ' is dropped');
      assert.match(await sub(p), /^May be old/);
      assert.deepEqual((await reads(p)).filter(x => /^query/.test(x)).length, 1, 'and it is not asked again by itself');
      await checkAgain(p);
      await says(p, /All\s+at/);
      assert.match(await loud(p), done ? /^Nothing to check today, 1 needs a label$/ : /^Nothing to check today$/);
    }
  });
}

async function overAHundred(b) {
  const late = tub('z', 'Potato salad', 'Larder', 'Prepared coleslaw, potato or pasta salad', 0, { category: 'Prepared side or garden salads', made: day(0), useBy: day(0) });
  await page(b, upcoming(230).concat(late), {}, async p => {
    assert.match(await loud(p), /^Check each section$/, 'nothing due in the first hundred is not none due');
    assert.match(await sub(p), /^Not all\s+at 14:00$/);
    assert.deepEqual(await reads(p), ['query 101'], 'a look never reads more than 101');
    await unfold(p);
    assert.match(await body(p), /Only the oldest 100 are shown here\. Some tubs to check today may be missing\. Check each section\./);
    assert.doesNotMatch(await body(p), /nothing to check today|later date|next to check|read them all/i);
    await clear(p);
    await checkAgain(p);
    await says(p, /Not all\s+at/);
    await L.settle(p, 500);
    assert.deepEqual(await reads(p), ['query 101'], 'one read, and no further pages');
  });
  await page(b, upcoming(120).concat(dated()), {}, async p => assert.match(await loud(p), /^2\+ too old/));
}

// over 100 open in a section: a tub on All is among the section's first 100 too, so a missing one has been closed
async function closedInABigSection(b) {
  const soup = tub('a', 'Pumpkin soup', 'Pans', 'Soups', 3);
  await page(b, upcoming(120).concat(soup), {}, async p => {
    await unfold(p);
    await gone(p, soup);
    await row(p, 'Pumpkin soup').click();
    await L.waitFor(p, () => !!(document.querySelector('.px-receipt') || {}).innerText);
    assert.match(await p.locator('.px-receipt').innerText(), /Pumpkin soup is not in the tubs shown yet\. Tap Show more tubs to find it\./, 'a partial list cannot say it was closed');
    assert.equal(await p.locator(act('load')).count(), 1, 'the section has more than a hundred');
  });
}

// another device adds older tubs after the read on All, which pushes this one past the section's first hundred
async function pushedPastAHundred(b) {
  const soup = tub('a', 'Pumpkin soup', 'Pans', 'Soups', 3);
  await page(b, [soup], {}, async p => {
    await unfold(p);
    await p.evaluate(tubs => tubs.forEach(t => __fake.write(t.key, t.data)), Array.from({ length: 110 }, (_, i) => tub('old' + String(i).padStart(3, '0'), 'Older ' + i, 'Pans', 'Soups', 20)));
    await row(p, 'Pumpkin soup').click();
    await L.waitFor(p, () => !!(document.querySelector('.px-receipt') || {}).innerText);
    assert.doesNotMatch(await p.locator('.px-receipt').innerText(), /not on|used up|any more/i, 'it is only further down');
    await p.locator(act('load')).click();
    await L.waitFor(p, () => [...document.querySelectorAll('[data-p="px-batch"]')].some(el => /Pumpkin soup/.test(el.textContent)));
  });
}

// a cooling write is still held when lk-sent fires: Check again must not stay on Waiting to send for ever
async function checkAgainWhileCoolingWaits(b) {
  await page(b, upcoming(2), {}, async p => {
    await L.waitFor(p, () => !!document.querySelector('.cooling-clock:not([hidden])'), null, 10000);
    await p.evaluate(() => LK_PREP.coolingOpen(document.querySelector('.cooling-chip')));
    await L.waitFor(p, () => { const el = document.querySelector('[data-stage="2"]'); return el && !el.disabled; }, null, 8000);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.locator('[data-stage="2"]').click();
    await L.waitFor(p, () => __fake.writes.flat().some(w => /cooling\/current$/.test(w.path)));
    await p.keyboard.press('Escape');
    await unfold(p);
    const before = await reads(p);
    await checkAgain(p);
    await says(p, /Waiting to send/);
    assert.deepEqual(await reads(p), before, 'nothing is asked while it waits');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.settle(p, 1500);
    assert.doesNotMatch(await p.locator(ROW + ' > summary').innerText(), /Waiting to send/, 'it does not stay waiting once the cooling write is sent');
    assert.equal((await reads(p)).length - before.length, 1, 'one read once it is sent');
    assert.match(await loud(p), /^Nothing to check today$/);
  });
}

async function signalDropsAndReturns(b) {
  await page(b, upcoming(2), {}, async p => {
    assert.match(await loud(p), /^Nothing to check today$/);
    await unfold(p);
    await clear(p);
    await p.context().setOffline(true);
    await says(p, /No signal/);
    await p.context().setOffline(false);
    await says(p, /May be old\s+at 14:00/);
    await L.settle(p, 800);
    assert.doesNotMatch(await loud(p), /nothing to check today/i, 'the old None due does not come back with the signal');
    assert.match(await body(p), /This may have changed since 14:00\./);
    assert.deepEqual(await reads(p), [], 'and nothing is read until Check again');
    await checkAgain(p);
    await says(p, /All\s+at/);
    assert.match(await loud(p), /^Nothing to check today$/);
    assert.deepEqual(await reads(p), ['query 2']);
  });
}

// a line the food chart does not know is an ordinary tick: it never goes through the expiry store
const benchLine = { [key('days', day(0), 'items', 'bench')]: { text: 'Set up bench', station: 'Pans', qty: '', recipe: '', addedBy: 'Bo', addedById: 'bo', addedAt: L.NOW - 9000000, done: false, deleted: false } };
async function ordinaryTickWaiting(b) {
  await page(b, upcoming(2), { ...wide, extra: { ...kitchen(upcoming(2)), ...benchLine } }, async p => {
    await says(p, /Nothing to check today/);
    await clear(p);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await box(p, 'bench').click();
    await lineDone(p, 'bench', true);
    await says(p, /Waiting to send/);
    assert.doesNotMatch(await loud(p), /nothing to check today/i, 'not while a tick is unsent');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await says(p, /All\s+at 14:00\s+Nothing to check today/);
    assert.deepEqual((await reads(p)).filter(x => /^query/.test(x)), [], 'an ordinary tick changes no tub: nothing is read again');
  });
}

// the newer answer is kept when an ordinary tick is unsent as it lands, or the old None due would come back
async function ordinaryTickWhileReading(b) {
  await page(b, upcoming(2), { ...wide, extra: { ...kitchen(upcoming(2)), ...benchLine } }, async p => {
    await says(p, /Nothing to check today/);
    await unfold(p);
    const other = tub('late', 'Pumpkin soup', 'Pans', 'Soups', 0, { useBy: day(0) });
    await p.evaluate(([k, d]) => { __fake.write(k, d); __fake.slowReads = /\/expiryBatches$/; }, [other.key, other.data]);
    await clear(p);
    await checkAgain(p);
    await says(p, /Checking/);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await box(p, 'bench').click();
    await lineDone(p, 'bench', true);
    await p.evaluate(() => __fake.arrive());
    await L.settle(p, 500);
    await says(p, /Not sent/);
    assert.doesNotMatch(await loud(p), /nothing to check today/i);
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await says(p, /All\s+at 14:00\s+1 check today/);
    assert.equal((await reads(p)).filter(x => /^query/.test(x)).length, 1, 'the one read is the answer');
  });
}

async function arrivingWithATickWaiting(b) {
  await page(b, upcoming(2), { ...wide, extra: { ...kitchen(upcoming(2)), ...benchLine } }, async p => {
    await says(p, /Nothing to check today/);
    await p.locator('[data-p="tab"][data-v="Pans"]').first().click();
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await box(p, 'bench').click();
    await lineDone(p, 'bench', true);
    await clear(p);
    await p.locator('[data-p="tab"][data-v=""]').first().click();
    await says(p, /Waiting to send/);
    await L.settle(p, 500);
    assert.doesNotMatch(await loud(p), /nothing to check today/i);
    assert.deepEqual((await reads(p)).filter(x => /^query/.test(x)), [], 'nothing is asked while it is unsent');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await says(p, /All\s+at 14:00\s+Nothing to check today/);
    await L.settle(p, 500);
    assert.deepEqual((await reads(p)).filter(x => /^query/.test(x)), ['query 2'], 'one look once it is sent');
  });
}

// A list must not move under a thumb: the closed row is one height in every state and every kitchen, in a font as wide
// as a kitchen tablet's. All the heights are gathered first, so a failure shows every state that grew.
async function oneHeight(b) {
  const seen = {};
  const many = (tag, n, name, ago, more) => Array.from({ length: n }, (_, i) => tub(tag + String(i).padStart(3, '0'), name + ' ' + i, 'Pans', 'Soups', ago, more));
  const old = many('w', 12, 'Old soup', 12), held = Array.from({ length: 11 }, (_, i) => tub('h' + i, 'Held salad ' + i, 'Grill', 'Prepared coleslaw, potato or pasta salad', 0, { storage: 'vac' }));
  const unlabelled = n => Array.from({ length: n }, (_, i) => tub('n' + i, 'Rocket ' + i, 'Larder', '', 2));
  // two digits of every kind among the oldest hundred, and more than a hundred open
  const partMixed = [...old, ...many('p', 30, 'Pea soup', 5), ...many('d', 30, 'Leek soup', 2), ...unlabelled(12), ...held, ...many('z', 20, 'Mushroom soup', 0)];
  const kitchens = [['none due', upcoming(2)], ['a label to finish', upcoming(2).concat(tub('new', 'Rocket', 'Larder', '', 0))],
    ['all four kinds', [...old.slice(0, 2), ...dated(), held[0], ...unlabelled(1)]], ['mixed and partial', partMixed], ['partial with nothing found', upcoming(120)],
    ['two long kinds', [...old, ...Array.from({ length: 12 }, (_, i) => tub('o' + i, 'Slaw ' + i, 'Larder', '', 2))]]];
  const views = [['390', {}], ['1280', wide]];
  const start = async (p, name) => {
    await p.evaluate(() => document.documentElement.style.setProperty('--body', "Verdana, 'DejaVu Sans', sans-serif"));
    return async state => { await L.settle(p, 300); seen[name + ', ' + state] = await p.evaluate(() => {
      const s = document.querySelector('details.px-every > summary');
      return { h: Math.round(s.getBoundingClientRect().height), says: s.innerText.replace(/\s+/g, ' ') };
    }); };
  };
  const again = async p => { await unfold(p); await checkAgain(p); await unfold(p); };
  for (const [view, size] of views) for (const [name, tubs] of kitchens) {
    await page(b, tubs, { ...size, extra: { ...kitchen(tubs), ...benchLine } }, async p => {
      const note = await start(p, view + ' ' + name);
      await note('at rest');
      await p.evaluate(() => { __fake.slowReads = /\/expiryBatches$/; });
      await again(p); await says(p, /Checking/); await note('checking');
      await p.evaluate(() => { __fake.slowReads = null; __fake.arrive(); });
      await p.evaluate(() => { __fake.mode = 'hold'; });
      await box(p, 'bench').click(); await says(p, /Not sent|Waiting to send/); await note('unsent');
      await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
      await p.context().setOffline(true); await says(p, /No signal/); await note('no signal');
      await p.context().setOffline(false); await says(p, /May be old/); await note('may be old');
      await p.evaluate(() => { __fake.failReads = /\/expiryBatches$/; });
      await again(p); await says(p, /No answer/); await note('no answer');
      await p.evaluate(() => { __fake.failReads = null; });
      // every tub is finished somewhere else, then Check again
      await p.evaluate(list => list.forEach(([k, d]) => __fake.write(k, { ...d, open: false, outcome: 'used', v: 2 })), tubs.map(t => [t.key, t.data]));
      await again(p); await says(p, /Nothing to check today/); await note('then nothing to check');
    });
  }
  // before anything has been read
  for (const [view, size] of views) {
    const tubs = dated();
    for (const [state, flag, word] of [['loading', 'slowReads', /Loading/], ['could not load', 'failReads', /Could not load/], ['not allowed', 'denyReads', /Not allowed/]]) {
      await page(b, tubs, { ...size, init: 'window.__fake = Object.assign(window.__fake || {}, { mode: "ok", writes: [], reads: [], ' + flag + ': /\\/expiryBatches$/ });' }, async p => {
        const note = await start(p, view + ' never read');
        await says(p, word); await note(state);
      });
    }
    for (const [state, word] of [['no signal', /No signal/], ['waiting to send', /Waiting to send/]]) {
      await page(b, tubs, { ...size, extra: { ...kitchen(tubs), ...benchLine }, init: 'window.__fake = Object.assign(window.__fake || {}, { mode: "ok", writes: [], reads: [], failReads: /\\/expiryBatches$/ });' }, async p => {
        const note = await start(p, view + ' never read');
        await says(p, /Could not load/);
        if (state === 'no signal') await p.context().setOffline(true);
        else { await p.evaluate(() => { __fake.mode = 'hold'; }); await box(p, 'bench').click(); }
        await says(p, word); await note(state);
      });
    }
  }
  const grown = Object.entries(seen).filter(([, v]) => v.h !== 52).map(([k, v]) => k + ': ' + v.h + ' px, ' + v.says);
  assert.deepEqual(grown, [], Object.keys(seen).length + ' states, every closed row 52 px');
}

// The row's own news repaints the row alone: the keyboard and what is on screen elsewhere are never replaced
async function onlyTheRow(b) {
  await page(b, upcoming(2), { ...wide, extra: { ...kitchen(upcoming(2)), ...benchLine } }, async p => {
    await says(p, /Nothing to check today/);
    await unfold(p);
    const outside = async () => { await box(p, 'bench').focus(); return box(p, 'bench').elementHandle(); };
    const stayed = (h, why) => h.evaluate(el => el.isConnected && document.activeElement === el).then(same => assert.ok(same, why));
    // a read landing
    await p.evaluate(() => { __fake.slowReads = /\/expiryBatches$/; });
    await checkAgain(p);
    await says(p, /Checking/);
    let held = await outside();
    await p.evaluate(() => { __fake.slowReads = null; __fake.arrive(); });
    await says(p, /All\s+at 14:00/);
    await stayed(held, 'a read landing replaces only the row');
    // a write sent
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await box(p, 'bench').click();
    await lineDone(p, 'bench', true);
    await says(p, /Waiting to send/);
    held = await outside();
    // the row's own event, fired alone: the real release also brings the list's own answer, which draws the page
    await p.evaluate(() => { window.dispatchEvent(new Event('lk-sent')); });
    await stayed(held, 'the added write being sent replaces only the row');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await says(p, /Nothing to check today/);
    // and a keyboard on the row itself keeps its place
    await p.locator(act('every-check')).focus();
    await p.keyboard.press('Enter');
    await says(p, /All\s+at 14:00/);
    await L.settle(p, 500);
    assert.equal(await p.evaluate(() => document.activeElement.getAttribute('data-p')), 'px-every-check');
  });
}

async function addSheetAndLeaving(b) {
  for (const width of [390, 1280]) await page(b, busy(), { width, height: 900 }, async p => {
    await unfold(p);
    await clear(p);
    await p.locator('[data-p="write"]:visible').first().click();
    await p.locator('.p-sheet').waitFor();
    await p.locator('#p-text').fill('Cooked rice');
    await L.settle(p, 300);
    assert.equal(await p.locator('.px-expiry').count(), 1, 'Add a line shows no second expiry row');
    await p.locator('.p-sheet [data-p="p-log-close"]').click();
    assert.equal(await p.locator(ROW).evaluate(e => e.open), true);
    assert.deepEqual((await reads(p)).filter(x => /query/.test(x)), [], 'Add a line does not read every section again');
    await p.evaluate(() => { location.hash = '#/orders'; }); await L.settle(p, 500);
    await p.evaluate(() => { location.hash = '#/prep'; });
    await p.locator(ROW).waitFor(); await L.settle(p, 400);
    assert.deepEqual((await reads(p)).filter(x => /query/.test(x)), ['query 8'], 'coming back to Prep is a new look');
    assert.equal(await p.locator(ROW).evaluate(e => e.open), false);
  });
}

async function pastMidnight(b) {
  const late = L.NOW + (9 * 60 + 57) * 60000;   // 23:57 in Queensland
  await page(b, [tub('rice', 'Mushroom soup', 'Pans', 'Soups', 1)], { clock: late, server: late }, async p => {
    assert.match(await loud(p), /^Nothing to check today$/);
    await clear(p);
    await p.clock.pauseAt(late + 4 * 60000); await p.clock.resume();
    await says(p, /1 check today/);
    assert.match(await sub(p), /at 00:0/);
    assert.deepEqual(await reads(p), ['query 1'], 'a new day is one new look');
  });
}

// a tub's name and section are typed by people: shown as words, never as markup
async function wordsStayWords(b) {
  const bad = 'Zz<i id="pwn"></i><img src=x onerror="window.__pwn=1">" data-pwn="1';
  await page(b, [tub('bad', bad, bad, 'Soups', 9)], {}, async p => {
    await unfold(p);
    assert.match(await body(p), /Zz<i id="pwn">/);
    await p.locator(act('every-tub')).click(); await L.settle(p, 500);
    assert.deepEqual(await p.evaluate(() => [!!window.__pwn, document.querySelectorAll('#pwn, [data-pwn]').length]), [false, 0]);
  });
}

async function lockedAway(b) {
  await page(b, busy(), { deviceMode: 'shared', width: 768, height: 1024 }, async p => {
    await p.locator(ROW).waitFor();
    await unfold(p);
    await p.evaluate(() => LK_PREP.nightLock());
    await L.waitFor(p, () => !document.querySelector('details.px-every'));
    assert.doesNotMatch(await p.evaluate(() => document.body.innerText), /Pumpkin soup/);
  });
}

async function fitsEveryScreen(b) {
  for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1920, 1080]]) await page(b, busy().concat(tub('o1', 'Side salad', 'Larder', '', 1)), { width, height, touch: width !== 1920 }, async p => {
    await unfold(p);
    assert.equal(await L.overflow(p), false, width + ' px: no sideways scroll');
    assert.equal(await p.locator(ROW).evaluate(e => !!e.closest('.nb-right')), width >= 900, width + ' px: in the notebook from 900 px, above the list below it');
    const small = await p.locator(ROW).evaluate(e => [...e.querySelectorAll('button, summary')].filter(x => x.getBoundingClientRect().height < 43.9).map(x => x.innerText));
    assert.deepEqual(small, [], width + ' px: tap targets');
  });
}

(async () => {
  const browser = await L.start();
  try {
    for (const test of [oneRowForChefs, staffAndLeadsAsBefore, threeTapsToUsedUp, doubleTap, backToTheSamePlace, closedBySomebodyElse, oddSections, nothingDue, holdQualityAndOld,
      couldNotLoad, noSignal, overAHundred, addSheetAndLeaving, pastMidnight, wordsStayWords, staleAfterAFailedCheck, whatTheSectionShowsReachesAll, undoOnAll, closedInABigSection, pushedPastAHundred, checkAgainWhileCoolingWaits, signalDropsAndReturns, ordinaryTickWaiting, ordinaryTickWhileReading, oneHeight, onlyTheRow, arrivingWithATickWaiting, refusedUndo, refusedStillHere, latePage, lockedAway, fitsEveryScreen]) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(test.name)) continue;
      try { await test(browser); console.log('PASS ' + test.name); }
      catch (e) { if (!process.env.ALL) throw Object.assign(e, { message: test.name + ': ' + e.message }); process.exitCode = 1; console.log('FAIL ' + test.name + ': ' + e.message.split('\n').slice(0, 12).join('\n')); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
