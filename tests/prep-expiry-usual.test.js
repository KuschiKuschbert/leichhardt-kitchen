// One tap fills in a tub's usual details, and Undo takes them back (head chef, 2 January 2027,
// docs/expiry-seen-options/brief.md, step 2). Made-up tubs in the Firebase stand-in. Who may save and undo, the version
// and the two minutes are the server's: tests/rules/expiry-check.test.mjs.
const assert = require('node:assert/strict');
const K = require('./expiry-kitchen');
const { categories } = require('../js/food-expiry.js');
const { L, tub, kitchen, day, CONFIG, STOCK, DAY } = K;

const act = name => '[data-p="px-' + name + '"]';
const on = (name, t) => act(name) + '[data-id="' + t.id + '"]';
// a tub as a plain tick leaves it: its food known or not, no spot and no day
const bare = (id, name, category, ago = 0, more = {}) => tub(id, name, 'Pans', category, ago, { storage: 'unknown', made: '', ...more });
const soup = (id = 'soup', ago = 0, more) => bare(id, 'Pumpkin soup', 'Soups', ago, more);
const stored = (p, t) => p.evaluate(k => __fake.dump()[k], t.key);
const words = (p, date) => p.evaluate(d => { const [y, m, n] = d.split('-').map(Number); return new Date(y, m - 1, n).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); }, date);
const field = (p, t, name, value) => L.waitFor(p, ([k, f, v]) => __fake.dump()[k][f] === v, [t.key, name, value]);
const receipt = (p, re) => L.waitFor(p, r => new RegExp(r).test((document.querySelector('.px-receipt') || {}).innerText || ''), re.source);
const pause = async (p, ms) => { const until = await p.evaluate(n => performance.now() + n, ms); await L.waitFor(p, t => performance.now() > t, until); };
const KEPT = { v: 1, storage: 'unknown', made: '' };

async function section(p) {
  const pick = p.locator('.ks-b[data-v="pans"]');
  if (await pick.isVisible()) await pick.click();
  const tab = p.locator('[data-p="tab"][data-v="Pans"]');
  if (await tab.getAttribute('aria-pressed') !== 'true') await tab.click();
  await p.locator('details.px-expiry[data-section="Pans"]').waitFor();
  if (!await p.locator('details.px-expiry[data-section="Pans"]').evaluate(e => e.open)) await p.locator('details.px-expiry[data-section="Pans"] > summary').click();
}
async function show(p, t) {
  for (const fold of ['more', 'upcoming']) {
    const closed = p.locator('.px-group:not([open]) > ' + act(fold));
    if (await closed.count()) await closed.click();
  }
  if (await p.locator(on('batch', t)).getAttribute('aria-expanded') !== 'true') await p.locator(on('batch', t)).click();
  await p.locator(on('batch', t) + '[aria-expanded="true"]').waitFor();
}
async function page(b, tubs, o, run) {
  const extra = kitchen(tubs);
  if (o.change) o.change(extra);
  const p = await L.open(b, '#/prep', { who: 'head', extra, wait: 1500, ...o });
  try { await section(p); await run(p); assert.deepEqual(p.errors.filter(e => !/net::ERR_(FAILED|INTERNET_DISCONNECTED)/.test(e)), []); }
  catch (e) { if (process.env.SHOT) { await p.screenshot({ path: process.env.SHOT }); console.log(p.errors, await p.locator('.px-expiry').allInnerTexts()); } throw e; }
  finally { await p.context().close(); }
}

// Every food on the chart: the button is there for food made here with a fixed fridge time, and for nothing else
const USUAL = { 'Cooked fish (seafood row)': 3, 'Cooked shellfish': 4, 'Leftover cooked meat or vegetable dishes': 3, 'Stock-based gravy and steak sauces': 3, 'Leftover cooked poultry and fish': 3,
  Soups: 3, 'Vegetable-based pasta sauces': 5, 'Cream-based sauces': 3, 'Cooked rice and pasta': 3, 'Prepared coleslaw, potato or pasta salad': 4, 'Prepared side or garden salads': 3,
  'Hard-cooked eggs': 2, 'Soft or semi-cooked eggs': 1, 'House-made desserts': 4, 'Cut or processed fruit and vegetables': 5, 'Fresh eggs out of shell': 1, 'Mesclun, rocket or spinach': 4, 'Iceberg or cos lettuce': 7 };
async function whichFoods(b) {
  const tubs = categories.map((c, i) => bare('food' + String(i).padStart(2, '0'), 'Made-up food ' + i, c));
  await page(b, tubs, {}, async p => {
    for (const t of tubs) {
      const c = t.data.category, seen = await p.evaluate(([row, id]) => {
        const e = document.querySelector(row); if (e.getAttribute('aria-expanded') !== 'true') e.click();
        const text = a => { const x = document.querySelector('[data-p="px-' + a + '"][data-id="' + id + '"]'); return x ? x.textContent : ''; };
        return [text('usual'), text('label')];
      }, [on('batch', t), t.id]);
      if (USUAL[c]) assert.deepEqual(seen, [c + '. Fridge, made today. Last day ' + await words(p, day(USUAL[c] - 1)), 'Something different'], c);
      else assert.deepEqual(seen, ['', 'Fill in label'], c + ' has no usual spot');
    }
  });
}

// One known food and nothing filled in yet. Anything else keeps the label sheet as it was
async function whenItShows(b) {
  const later = day(3), not = {
    unknown: bare('unknown', 'Slaw', ''), several: bare('several', 'Gravy', ''), storage: soup('storage', 0, { storage: 'vac' }), made: soup('made', 0, { made: day(-1) }),
    useBy: soup('useby', 0, { useBy: later }), best: soup('best', 0, { bestBefore: later }), look: soup('look', 0, { checkOn: later }), otherDay: soup('otherday', 0, { sourceDay: day(-1) }),
    asked: bare('asked', 'Tomato soup', ''), nameOnly: bare('namedonly', 'Tomato soup', ''), yesterday: bare('yesterday', 'Pumpkin soup', '', 1)
  };
  not.otherDay.key = STOCK + not.otherDay.id;
  await page(b, Object.values(not), { change: x => {
    // the hourly check knows this line's words as more than one food in this kitchen
    x[K.key('days', day(0), 'items', 'asked')] = { text: 'Tomato soup', station: 'Pans', done: true, doneAt: not.asked.data.tickAt, doneBy: 'Bo', doneById: 'bo', deleted: false, addedAt: L.NOW - DAY / 4, addedBy: 'Bo', addedById: 'bo', expiryId: not.asked.id,
      prepChartHint: { day: day(0), text: 'Tomato soup', station: 'Pans', status: 'review', categories: ['Soups', 'Vegetable-based pasta sauces'] } };
  } }, async p => {
    for (const [why, t] of Object.entries(not)) {
      await show(p, t);
      assert.equal(await p.locator(act('usual')).count(), 0, why + ': no quick button');
      assert.equal(await p.locator(on('label', t)).innerText(), 'Fill in label', why + ': the label sheet as before');
    }
    for (const [why, t] of Object.entries(not)) assert.deepEqual(await stored(p, t), t.data, why + ' is untouched');
  });
}

async function savesWhatItSays(b) {
  const today = soup('today'), before = soup('before', 1), other = soup('other', 0);
  await page(b, [today, before, other], {}, async p => {
    await show(p, before);
    assert.equal(await p.locator(act('usual')).innerText(), 'Soups. Fridge, made ' + await words(p, day(-1)) + '. Last day ' + await words(p, day(1)), 'a tub ticked yesterday names that day');
    await p.evaluate(() => { __fake.bill.length = 0; });
    await p.locator(act('usual')).click();
    await field(p, before, 'made', day(-1));
    await receipt(p, /Label saved for Tub/);
    const saved = await stored(p, before);
    const { at: stamped, ...keptValues } = saved.labelBefore;
    assert.ok(stamped, 'the save carries the server\'s time');
    assert.deepEqual({ ...saved, labelBefore: keptValues }, { ...before.data, storage: 'fridge', made: day(-1), labelBefore: KEPT, v: 2, lastOp: 'label', by: 'head', at: saved.at });
    await pause(p, 600); // the saved tub folds into To check later, under the spot that takes no second tap
    await show(p, before);
    assert.match(await p.locator(on('batch', before)).innerText(), new RegExp('Later\\s+Last day ' + await words(p, day(1))), 'the tub has the day the button named');
    // the section's own live list hears the saved tub, as after any label save
    assert.deepEqual(await p.evaluate(() => __fake.bill.filter(x => /expiryBatches/.test(x.path) && !/^listen/.test(x.kind)).map(x => x.kind)), [], 'nothing more is read');
    assert.equal(await p.locator(on('label', before)).textContent(), 'Add date from packet', 'a packet date can still be added');
    // today's sheet is beside it, unchanged
    await show(p, today);
    await p.locator(act('label')).click();
    const form = p.locator('dialog [data-px-form="label"]');
    await form.waitFor();
    assert.deepEqual([await form.locator('[name="storage"]').inputValue(), await form.locator('[name="made"]').inputValue()], ['unknown', ''], 'the sheet assumes nothing');
    await p.keyboard.press('Escape');
    assert.deepEqual(await stored(p, today), today.data);
    assert.deepEqual(await stored(p, other), other.data);
  });
}

// Left open past midnight, the button names the day of the tick and saves it
async function pastMidnight(b) {
  const late = L.NOW + (9 * 60 + 57) * 60000, t = soup('late');
  t.data.tickAt = t.data.at = late - 60000; t.id = day(0) + '~late~' + t.data.tickAt; t.key = STOCK + t.id;
  const typed = soup('typed');
  await page(b, [t, typed], { clock: late, server: late, change: x => { x[K.key('days', day(1), 'items', 'next')] = { text: 'After midnight job', station: 'Pans', done: false, deleted: false, addedAt: late, addedBy: 'Bo', addedById: 'bo' }; } }, async p => {
    await show(p, t);
    assert.match(await p.locator(act('usual')).innerText(), /^Soups\. Fridge, made today\./);
    await show(p, typed);
    await p.locator(act('label')).click();
    await p.locator('dialog [name="useBy"]').fill(day(1));
    await p.clock.pauseAt(late + 4 * 60000); await p.clock.resume();
    await L.waitFor(p, () => !!document.querySelector('#nbr-next'));
    await section(p);
    await show(p, t);
    assert.equal(await p.locator(act('usual')).innerText(), 'Soups. Fridge, made ' + await words(p, day(0)) + '. Last day ' + await words(p, day(2)));
    await p.locator(act('usual')).click();
    await field(p, t, 'made', day(0));
    await show(p, typed);
    assert.equal(await p.locator(act('usual')).count(), 0, 'a packet date typed and not saved yet is not passed over');
    assert.equal(await p.locator(on('label', typed)).innerText(), 'Fill in label');
  });
}

/* A second tap never lands on Used up, Thrown out or another tub's button. The tubs here are ticked long enough ago to stay
   in place once saved, so Used up really does come up under the finger: each case checks that it did. */
const closed = p => p.evaluate(s => Object.entries(__fake.dump()).filter(([k, v]) => k.startsWith(s) && (!v.open || v.lastOp !== 'tick' && v.lastOp !== 'label')).map(([k]) => k), STOCK);
const under = (p, [x, y]) => p.evaluate(([a, c]) => { const e = document.elementFromPoint(a, c), b = e && e.closest('[data-p]'); return b ? b.getAttribute('data-p') : ''; }, [x, y]);
async function doubleTap(b) {
  for (const ago of [2, 4]) for (const wait of ['at once', 'just after the save lands']) await page(b, [soup('a', ago), soup('b', ago)], { touch: true }, async p => {
    const a = soup('a', ago), at = ago + ' days, ' + wait + ': ';
    await show(p, a);
    const quick = p.locator(act('usual'));
    await quick.scrollIntoViewIfNeeded();
    const box = await quick.boundingBox(), first = [box.x + 20, box.y + box.height / 2], second = [box.x + 50, box.y + box.height / 2];
    if (wait !== 'at once') await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.touchscreen.tap(...first);
    if (wait !== 'at once') {
      await L.waitFor(p, () => /Saving\. Please wait\./.test((document.querySelector('.px-actions') || {}).innerText || ''));
      await pause(p, 600);
      await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
      await L.waitFor(p, () => !!document.querySelector('.px-receipt'));
    }
    await p.touchscreen.tap(...second);
    await receipt(p, /Label saved/);
    assert.match(await under(p, second), /^px-(used|discard|prep-more)$/, at + 'the tub\'s own buttons are now under the finger');
    await pause(p, 700);
    assert.deepEqual(await closed(p), [], at + 'the second tap did nothing');
    assert.equal(await p.locator('dialog').count(), 0, at + 'and opened nothing');
    assert.equal((await stored(p, a)).v, 2, at + 'one save');
    assert.deepEqual(await stored(p, soup('b', ago)), soup('b', ago).data, at + 'the other tub is untouched');
    // a tap the cook means works again straight after
    await p.touchscreen.tap(...second);
    await L.waitFor(p, () => !!document.querySelector('dialog') || /used up|added to Prep/.test((document.querySelector('.px-receipt') || {}).innerText || ''));
  });
  // opening a tub closes the one above it, so its own Used up comes up under the finger: the second tap must do nothing
  for (const drift of [0, 25]) await page(b, [soup('a', 2), soup('b', 2)], { touch: true }, async p => {
    const ids = await p.locator(act('batch')).evaluateAll(e => e.map(x => x.dataset.id)), [upper, lower] = ids.map(id => ({ id }));
    await show(p, upper);
    const row = p.locator(on('batch', lower));
    await row.scrollIntoViewIfNeeded();
    await pause(p, 600);
    const box = await row.boundingBox(), first = [box.x + 30, box.y + box.height / 2], second = [first[0] + drift, first[1]];
    await p.touchscreen.tap(...first); await p.touchscreen.tap(...second);
    await pause(p, 700);
    assert.equal(await under(p, second), 'px-used', 'Used up is now under the finger');
    assert.deepEqual(await p.evaluate(s => Object.entries(__fake.dump()).filter(([k, v]) => k.startsWith(s) && v.v !== 1).length, STOCK), 0, drift + ' px apart: opening a tub with a double tap saves nothing');
    // a tap the cook means works straight after
    await p.touchscreen.tap(...second);
    await receipt(p, /used up\.$/);
  });
}

async function noSignalAndFailed(b) {
  const t = soup('t', 2);
  await page(b, [t], {}, async p => {
    await show(p, t);
    await p.evaluate(() => { __fake.mode = 'hold'; }); await p.context().setOffline(true);
    await p.locator(act('usual')).click();
    await L.waitFor(p, () => /Not sent yet\. Waiting to send\./.test((document.querySelector('.px-actions') || {}).innerText || ''));
    assert.equal(await p.locator('.px-usual').count(), 0, 'no second save while it waits');
    assert.equal(await p.locator('.px-receipt').count(), 0, 'and it never says saved');
    await p.context().setOffline(false); await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await receipt(p, /Label saved/);
    assert.equal((await stored(p, t)).made, day(-2));
  });
  for (const mode of ['fail', 'deny']) await page(b, [t], {}, async p => {
    await show(p, t);
    await p.evaluate(m => { __fake.mode = m; }, mode);
    await p.locator(act('usual')).click();
    await receipt(p, mode === 'fail' ? /No signal\. It may not have saved/ : /Not saved\./);
    assert.deepEqual(await stored(p, t), t.data, mode + ': nothing is saved');
    assert.equal(await p.locator(act('undo')).count(), 0, mode + ': nothing to undo');
    await p.evaluate(() => { __fake.mode = 'ok'; });
    await pause(p, 600);
    await p.locator(act('usual')).click();
    await field(p, t, 'made', day(-2));
  });
}

async function twoDevices(b) {
  const t = soup('t', 2);
  await page(b, [t], {}, async p => {
    await show(p, t);
    await p.locator(act('usual')).waitFor();
    const theirs = { ...t.data, storage: 'vac', made: day(-3), v: 2, lastOp: 'label', by: 'bo', at: L.NOW };
    await p.evaluate(([k, d]) => __fake.write(k, d), [t.key, theirs]);
    await L.waitFor(p, () => !document.querySelector('[data-p="px-usual"]'));
    await show(p, t);
    assert.match(await p.locator('.px-chart').evaluate(e => e.textContent), /Vacuum packed/, 'the other device\'s details are shown');
    assert.equal(await p.locator(act('undo')).count(), 0, 'and are not this phone\'s to undo');
    assert.deepEqual(await stored(p, t), theirs);
  });
}

async function whoSeesIt(b) {
  const t = soup('t', 2);
  for (const [who, tick] of [['ann', true], ['lou', true], ['sam', true], ['bo', false]]) await page(b, [t], { who, change: x => { x[CONFIG].people.find(q => q.id === 'bo').tick = false; } }, async p => {
    await show(p, t);
    assert.equal(await p.locator('.px-usual').count(), tick ? 1 : 0, who + (tick ? ' can tick, so can fill it in' : ' cannot tick, so has no button'));
    assert.equal(await p.locator(act('label')).count(), tick ? 1 : 0);
  });
}

async function undo(b) {
  const t = soup('t', 2), slip = act('undo');
  await page(b, [t], { touch: true }, async p => {
    await show(p, t);
    await p.locator(act('usual')).click();
    await receipt(p, /Label saved for Tub .*Undo/);
    await pause(p, 600);
    const undoAt = await p.locator(slip).boundingBox(), spot = [undoAt.x + undoAt.width / 2, undoAt.y + undoAt.height / 2];
    await p.touchscreen.tap(...spot); await p.touchscreen.tap(spot[0] + 15, spot[1]);
    await receipt(p, /^Undone\. Tub .* is back as it was\.$/);
    await pause(p, 600);
    // the stand-in merges a map in an update, where Firestore replaces it: the emulator test proves the emptied labelBefore
    const { labelBefore, ...back } = await stored(p, t);
    assert.ok(labelBefore);
    assert.deepEqual(back, { ...t.data, v: 3, lastOp: 'undoLabel', by: 'head', at: back.at }, 'everything about the tub is as it was');
    await show(p, t);
    assert.equal(await p.locator(act('usual')).count(), 1, 'the quick button is back');
    // the whole sheet has the same Undo, and a changed food goes back too
    await p.locator(act('label')).click();
    await L.pick(p, 'dialog [name="storage"]', 'vac');
    await L.pick(p, 'dialog [name="category"]', 'Cream-based sauces');
    await p.locator('dialog [name="made"]').fill(day(-3)); await p.locator('dialog [name="useBy"]').fill(day(2));
    await p.locator('dialog [type="submit"]').click();
    await field(p, t, 'useBy', day(2));
    const { at: sheetAt, ...sheetKept } = (await stored(p, t)).labelBefore;
    assert.ok(sheetAt);
    assert.deepEqual(sheetKept, { v: 3, category: 'Soups', storage: 'unknown', made: '', useBy: '' }, 'only what the save replaced is kept');
    await receipt(p, /Label saved for Tub .*Undo/);
    await p.evaluate(() => { __fake.mode = 'fail'; });
    await p.locator(slip).click();
    await receipt(p, /No signal\. .*Undo/);
    assert.equal((await stored(p, t)).useBy, day(2), 'no signal: nothing changed and Undo can be tried again');
    await p.evaluate(() => { __fake.mode = 'ok'; });
    await pause(p, 600);
    await p.locator(slip).click();
    await field(p, t, 'useBy', '');
    const again = await stored(p, t);
    assert.deepEqual([again.category, again.storage, again.made], ['Soups', 'unknown', '']);
  });
  // two minutes, then only the words stay. A refusal says so. The next thing done to the tub takes Undo away
  await page(b, [t], {}, async p => {
    await show(p, t);
    await p.locator(act('usual')).click();
    await receipt(p, /Undo/);
    await p.clock.fastForward(110000);
    assert.equal(await p.locator(slip).count(), 1, 'still there after 110 seconds');
    await p.clock.fastForward(11000);
    await L.waitFor(p, () => !document.querySelector('[data-p="px-undo"]'));
    assert.match(await p.locator('.px-receipt').innerText(), /^Label saved for Tub/);
    assert.equal((await stored(p, t)).storage, 'fridge');
  });
  await page(b, [t], {}, async p => {
    await show(p, t);
    await p.locator(act('usual')).click();
    await receipt(p, /Undo/);
    await p.evaluate(() => { __fake.deny = /expiryBatches/; });
    await p.locator(slip).click();
    await receipt(p, /^This can no longer be undone\.$/);
    assert.equal((await stored(p, t)).storage, 'fridge', 'refused: the details stay');
    await p.evaluate(() => { __fake.deny = null; });
  });
  await page(b, [t], {}, async p => {
    await show(p, t);
    await p.locator(act('usual')).click();
    await receipt(p, /Undo/);
    await pause(p, 600);
    await p.locator(act('used')).click();
    await receipt(p, /used up\.$/);
    assert.equal(await p.locator(slip).count(), 0, 'a used up tub has no Undo for its label');
  });
}

const slip = act('undo');
async function saveOne(p, t) { await show(p, t); await p.locator(act('usual')).click(); await receipt(p, /Undo/); await pause(p, 600); }

// Firebase's default sends a transaction five times, so a tap with no signal could land later by itself
async function undoSentOnce(b) {
  const t = soup('t', 2);
  await page(b, [t], {}, async p => {
    await saveOne(p, t);
    await p.evaluate(() => { __fake.attempts = []; });
    await p.context().setOffline(true);
    await p.locator(slip).click();
    await receipt(p, /No signal\. .*Undo/);
    await p.context().setOffline(false);
    await pause(p, 1500);
    assert.equal((await stored(p, t)).lastOp, 'label', 'nothing happens later by itself');
    await p.locator(slip).click();
    await field(p, t, 'lastOp', 'undoLabel');
    assert.deepEqual(await p.evaluate(() => __fake.attempts), [1, 1], 'two taps, each sent once at most: Firebase never sends one again by itself');
  });
}

// The Undo landed, no answer came and the tub could not be read. The second tap is refused by the version: it is not late
async function undoAnswerLost(b) {
  const t = soup('t', 2);
  await page(b, [t], {}, async p => {
    await saveOne(p, t);
    await p.evaluate(() => { __fake.lose = /expiryBatches/; __fake.failReads = /expiryBatches\//; });
    await p.locator(slip).click();
    await field(p, t, 'lastOp', 'undoLabel');
    await receipt(p, /No signal\. .*Undo/);
    await p.evaluate(() => { __fake.lose = null; __fake.failReads = null; __fake.deny = /expiryBatches/; });
    await pause(p, 600);
    await p.locator(slip).click();
    await receipt(p, /^Undone\./);
    await p.evaluate(() => { __fake.deny = null; });
  });
}

// A save that waited three minutes for signal is stamped by the server when it lands, so it can still be undone then
async function undoAfterALateSave(b) {
  const t = soup('t', 2);
  await page(b, [t], {}, async p => {
    await show(p, t);
    await p.evaluate(() => { __fake.mode = 'hold'; }); await p.context().setOffline(true);
    await p.locator(act('usual')).click();
    await L.waitFor(p, () => /Waiting to send/.test((document.querySelector('.px-actions') || {}).innerText || ''));
    await p.clock.fastForward(180000);
    await p.context().setOffline(false); await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await receipt(p, /Label saved for Tub .*Undo/);
  });
}

async function keyboard(b) {
  const t = soup('t', 2);
  await page(b, [t], { width: 1280, height: 900 }, async p => {
    await show(p, t);
    await p.locator(act('usual')).focus(); await p.keyboard.press('Enter');
    await receipt(p, /Label saved/);
    await L.waitFor(p, s => document.activeElement === document.querySelector(s), on('batch', t));
    await p.locator(act('undo')).focus(); await p.keyboard.press('Enter');
    await receipt(p, /^Undone/);
    await L.waitFor(p, s => document.activeElement === document.querySelector(s), on('batch', t));
  });
}

async function fits(b) {
  const long = bare('long', 'Leftover roast vegetables', 'Leftover cooked meat or vegetable dishes', 1);
  for (const [width, height] of [[390, 844], [768, 1024], [1280, 900]]) await page(b, [soup('t', 2), long], { width, height }, async p => {
    await p.evaluate(() => document.documentElement.style.setProperty('--body', "Verdana, 'DejaVu Sans', sans-serif"));
    for (const t of [soup('t', 2), long]) {
      await show(p, t);
      const got = await p.evaluate(() => ['usual', 'label'].map(a => { const e = document.querySelector('.px-usual [data-p="px-' + a + '"]'), r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, h: r.height, cut: e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 }; }));
      assert.ok(got.every(x => x.h >= 43.9 && !x.cut && x.l >= 0 && x.r <= width), width + ' px: both buttons whole and big enough ' + JSON.stringify(got));
      assert.ok(Math.abs(got[0].t - got[1].t) < 2 && got[0].r <= got[1].l, width + ' px: side by side');
      assert.equal(await L.overflow(p), false, width + ' px: no sideways scroll');
    }
    await p.locator(act('usual')).click();
    await receipt(p, /Undo/);
    assert.ok((await p.locator(act('undo')).boundingBox()).height >= 43.9);
    assert.equal(await L.overflow(p), false, width + ' px: no sideways scroll with Undo');
  });
}

(async () => {
  const browser = await L.start();
  try {
    for (const test of [whichFoods, whenItShows, savesWhatItSays, pastMidnight, doubleTap, noSignalAndFailed, twoDevices, whoSeesIt, undo, undoSentOnce, undoAnswerLost, undoAfterALateSave, keyboard, fits]) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(test.name)) continue;
      try { await test(browser); console.log('PASS ' + test.name); }
      catch (e) { if (!process.env.ALL) throw Object.assign(e, { message: test.name + ': ' + e.message }); process.exitCode = 1; console.log('FAIL ' + test.name + ' (' + (String(e.stack).match(/usual\.test\.js:\d+/) || [''])[0] + '): ' + e.message.split('\n').slice(0, 12).join('\n')); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
