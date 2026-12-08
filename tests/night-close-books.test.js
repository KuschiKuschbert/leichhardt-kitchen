// Station close opens the normal forms and bases each review on that book's server-confirmed work.
const assert = require('node:assert/strict');
const L = require('./lib');
const prefix = 'kitchens/' + L.PIN + '/';
const at = L.NOW + 7 * 3600000;
const day = L.ymd(new Date(at)), next = L.ymd(new Date(at + 86400000));
const cfg = prefix + 'config/main';
const source = {
  [cfg]: { ...L.seed()[cfg], kitSecs: [{id: 'grill', name: 'Grill'}, {id: 'pans', name: 'Pans'}] },
  [prefix + 'shifts/' + day + '_ann']: { day, sec: 'grill', name: 'Grill', auto: false, at, by: 'ann' },
  [prefix + 'summary/learned']: { day, items: [], lists: { days: {}, dow: {}, usual: 1200, n: 4 }, at },
  [prefix + 'days/' + next + '/items/planned']: { text: 'Portion fish', station: 'Grill', qty: '2 trays', plan: next, done: false, deleted: false },
  [prefix + 'orders/' + day + '/lines/pans']: { text: 'Pans request', station: 'Pans', qty: '2', ordered: false, deleted: false }
};
for (let i = 0; i < 6; i++) {
  source[prefix + 'days/' + day + '/items/night' + i] = { text: 'Late prep ' + i, station: i < 5 ? 'Grill' : 'Pans', qty: '', addedById: 'ann', addedAt: at - (20 - i) * 60000, done: false, deleted: false };
}
const options = { who: 'ann', clock: at, extra: source, width: 1280 };
const snapshot = (page, book, section = 'grill') => page.evaluate(([b, d, s]) => LK_PREP.nightBooks.snapshot(b, d, s), [book, day, section]);
const openForm = (page, book) => page.evaluate(([b, d]) => LK_PREP.nightBooks.open(b, d, 'grill'), [book, day]);
async function run() {
  const browser = await L.start();
  try {
    const page = await L.open(browser, '#/prep', options);
    await L.waitFor(page, () => LK_PREP.kitchenAccess() && LK_PREP.state.configFull && LK_PREP.state.itemsState === 'ok' && LK_PREP.state.lists);
    await page.evaluate(() => { window.bookReceipts = []; addEventListener('lk:night-book-saved', event => bookReceipts.push(event.detail)); });
    const prep = await snapshot(page, 'prep');
    assert.match(prep.revision, /^[0-9a-f]{64}$/);
    assert.equal(prep.canAdd, true);
    assert.equal(prep.lines.filter(x => x.text.startsWith('Late prep')).length, 5);
    assert.ok(prep.lines.some(x => x.text === 'Portion fish'));
    assert.equal(await openForm(page, 'prep'), '');
    const prepWrites = () => page.evaluate(() => __fake.writes.flat().filter(op => op.path.includes('/items/')).length);
    const beforeRecipe = await prepWrites();
    // Prep takes any section (owner, 8 Dec 2026): the Grill close can write tomorrow's line for Pans
    const grillBefore = (await snapshot(page, 'prep')).revision;
    assert.match(await page.locator('.p-sheet').innerText(), /Night close · for \w{3} \d+ \w{3} · any section/);
    await page.locator('#p-section').fill('Pans');
    await page.locator('[data-p="recipe-toggle"]').click();
    await page.locator('.ux-picker[open] [role="option"]').first().click();
    await L.waitFor(page, () => bookReceipts.length === 1);
    assert.equal(await prepWrites(), beforeRecipe + 1, 'A Grill close files a recipe under Pans');
    const pansRecipe = Object.values(await page.evaluate(() => __fake.dump())).find(x => x.station === 'Pans' && x.recipe && x.addedById === 'ann');
    assert.ok(pansRecipe, 'the recipe line is Pans\'s');
    assert.ok((await snapshot(page, 'prep', 'pans')).lines.some(x => x.text === pansRecipe.text), 'Pans sees its line');
    assert.equal((await snapshot(page, 'prep')).revision, grillBefore, 'Grill\'s step is unchanged by a Pans line');
    // an empty section is never guessed in the close
    await page.locator('#p-section').fill('');
    await page.locator('#p-text').fill('Nobody\'s line');
    await page.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(page, () => document.body.innerText.includes('Pick the section this line is for.'));
    assert.equal(await prepWrites(), beforeRecipe + 1, 'no section, no line');
    await page.locator('#p-section').fill('Grill');
    await page.locator('#p-text').fill('Fresh tomato garnish');
    await page.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(page, () => bookReceipts.length === 2);
    assert.ok((await snapshot(page, 'prep')).lines.some(x => x.text === 'Fresh tomato garnish'));
    await page.evaluate(() => LK_PREP.nightBooks.leave());
    const order = await snapshot(page, 'orders');
    assert.ok(order.lines.some(x => x.text === 'Milk'));
    assert.ok(!order.lines.some(x => x.text === 'Pans request'));
    assert.equal(await openForm(page, 'orders'), '');
    await page.locator('#o-text').fill('Close fennel');
    await page.evaluate(() => { __fake.mode = 'hold'; document.querySelector('[data-p-form="oadd"]').requestSubmit(); });
    await L.waitFor(page, () => LK_PREP.unsent());
    assert.ok(!await page.evaluate(() => bookReceipts.some(x => x.book === 'orders')));
    await page.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(page, () => bookReceipts.some(x => x.book === 'orders' && x.sectionId === 'grill'));
    assert.notEqual((await snapshot(page, 'orders')).revision, order.revision);
    assert.ok(!(await snapshot(page, 'orders', 'pans')).lines.some(x => x.text === 'Close fennel'));
    await page.evaluate(() => LK_PREP.nightBooks.leave());
    assert.equal(await openForm(page, 'waste'), '');
    await page.locator('#w-text').fill('Odd tomatoes');
    await page.locator('#w-amt').fill('1');
    await page.locator('[data-p="wreason"][data-v="excess"]').first().click();
    await page.locator('[data-p-form="wadd"]').evaluate(form => form.requestSubmit());
    await L.waitFor(page, () => bookReceipts.some(x => x.book === 'waste' && x.sectionId === 'grill'));
    assert.ok((await snapshot(page, 'waste')).lines.some(x => x.text === 'Odd tomatoes' && x.qty === '1 kg'));
    // Wastage takes any section too (owner, 8 Dec 2026): the Grill close logs Pans's waste under Pans
    assert.match(await page.locator('.w-sheet').innerText(), /Night close · \w{3} \d+ \w{3} dinner · any section/);
    const grillWaste = (await snapshot(page, 'waste')).revision, wasteSaves = await page.evaluate(() => bookReceipts.filter(x => x.book === 'waste').length);
    await page.locator('#w-sec').fill('Pans');
    await page.locator('#w-text').fill('Burnt crumb');
    await page.locator('#w-amt').fill('2');
    await page.locator('[data-p="wreason"][data-v="excess"]').first().click();
    await page.locator('[data-p-form="wadd"]').evaluate(form => form.requestSubmit());
    await L.waitFor(page, n => bookReceipts.filter(x => x.book === 'waste').length > n, wasteSaves);
    assert.ok(Object.values(await page.evaluate(() => __fake.dump())).some(x => x.text === 'Burnt crumb' && x.station === 'Pans'), 'the waste is Pans\'s');
    assert.ok((await snapshot(page, 'waste', 'pans')).lines.some(x => x.text === 'Burnt crumb'), 'Pans sees it');
    assert.equal((await snapshot(page, 'waste')).revision, grillWaste, 'Grill\'s Wastage step is unchanged');
    assert.equal(await page.locator('.w-sheet #w-text').count(), 1, 'the sheet stays open for the next line');
    await page.evaluate(() => { LK_PREP.nightBooks.leave(); __fake.failReads = /\/waste\/.*\/lines$/; });
    await assert.rejects(snapshot(page, 'waste'));
    await page.evaluate(() => { __fake.failReads = null; });
    assert.equal(await openForm(page, 'orders'), '');
    await page.locator('#o-text').fill('Refused spring onions');
    await page.evaluate(() => { __fake.deny = /orders.*lines/; document.querySelector('[data-p-form="oadd"]').requestSubmit(); });
    await L.waitFor(page, () => LK_PREP.state.otext === 'Refused spring onions');
    assert.equal(await page.evaluate(() => bookReceipts.filter(x => x.book === 'orders').length), 1);
    await page.evaluate(() => { __fake.deny = null; LK_PREP.nightBooks.leave(); });
    assert.equal(await openForm(page, 'orders'), '');
    assert.equal(await page.locator('#o-text').inputValue(), 'Refused spring onions');
    await page.locator('[data-p-form="oadd"]').evaluate(form => form.requestSubmit());
    await L.waitFor(page, () => bookReceipts.filter(x => x.book === 'orders').length === 2);
    assert.equal((await snapshot(page, 'orders')).lines.filter(x => x.text === 'Refused spring onions').length, 1);
    await page.evaluate(() => LK_PREP.nightBooks.leave());
    await L.oLog(page);
    await page.locator('#o-text').fill('Ordinary service order');
    await page.locator('[data-p-form="oadd"]').evaluate(form => form.requestSubmit());
    await L.waitFor(page, () => bookReceipts.some(x => x.book === 'orders' && !x.day && !x.sectionId));
    assert.deepEqual(page.errors, []);
    await page.context().close();
    const locked = await L.open(browser, '#/waste', { ...options, deviceMode: 'shared' });
    assert.equal(await openForm(locked, 'waste'), '');
    await locked.locator('#w-text').fill('Private wilted greens');
    await locked.evaluate(() => {
      localStorage.setItem('lk.prep.seen', String(Date.now() - 610000));
      window.dispatchEvent(new Event('lk-clock'));
    });
    await L.waitFor(locked, () => !!LK_PREP.workLock() && !!document.querySelector('#pf1'));
    assert.equal(await locked.locator('#w-text').count(), 0);
    assert.ok(await openForm(locked, 'waste'));
    await locked.locator('#pf1').fill('2222');
    await L.waitFor(locked, () => LK_PREP.kitchenAccess() && LK_PREP.state.who === 'ann' && !LK_PREP.workLock() &&
      LK_PREP.state.configFull && LK_PREP.state.configState === 'ok' && !LK_PREP.unsent(), null, 10000);
    assert.equal(await openForm(locked, 'waste'), '');
    assert.equal(await locked.locator('#w-text').inputValue(), 'Private wilted greens');
    await locked.context().close();
    const quiet = await L.open(browser, '#/prep', { who: 'ann', extra: { [cfg]: source[cfg], [prefix+'shifts/'+day+'_ann']: source[prefix+'shifts/'+day+'_ann'] } });
    await L.waitFor(quiet, () => LK_PREP.kitchenAccess() && LK_PREP.state.configFull);
    const noCut = await snapshot(quiet, 'prep');
    assert.equal(noCut.revision, '');
    assert.equal(noCut.canAdd, false);
    assert.match(await openForm(quiet, 'prep'), /night list/);
    await quiet.context().close();
    const late = await L.open(browser, '#/waste', {...options, clock: Date.parse(day + 'T23:59:20+10:00')});
    assert.equal(await openForm(late, 'waste'), '');
    await late.locator('#w-text').fill('Sunday late waste');
    await late.locator('#w-amt').fill('2');
    await late.locator('[data-p="wreason"][data-v="excess"]').first().click();
    await late.clock.runFor(45000);
    await late.locator('[data-p-form="wadd"]').evaluate(form => form.requestSubmit());
    assert.equal(await late.evaluate(() => LK_PREP.state.wf.text), 'Sunday late waste');
    assert.equal(await late.evaluate(() => Object.values(__fake.dump()).some(x => x.text === 'Sunday late waste')), false);
    assert.equal((await snapshot(late, 'waste')).revision, '');
    assert.match(await openForm(late, 'waste'), /Wastage date has ended/);
    await late.context().close();
    const earlyKey = prefix + 'days/' + day + '/items/morning';
    const evening = await L.open(browser, '#/prep', {...options, extra: {...source, [earlyKey]: {
      text:'Portion lemons', station:'Grill', qty:'', addedById:'ann', addedAt:at - 6 * 3600000, done:false, deleted:false
    }}});
    await L.waitFor(evening, () => LK_PREP.kitchenAccess() && LK_PREP.state.itemsState === 'ok' && LK_PREP.state.lists);
    assert.equal(await openForm(evening, 'prep'), '');
    await evening.locator('#p-text').fill('Portion lemons');
    await evening.evaluate(() => LK_PREP.nightBooks.leave(true));
    await evening.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(evening, () => Object.values(__fake.dump()).some(x => x.text === 'Portion lemons' && x.dupOk === true));
    assert.equal(await evening.evaluate(path => __fake.dump()[path].deleted, earlyKey), false);
    await evening.context().close();
    const admin = await L.open(browser, '#/orders', {admin: true, extra: {[cfg]: source[cfg]}, clock: at});
    await L.waitFor(admin, () => LK_PREP.ownerHere());
    assert.equal(await openForm(admin, 'prep'), '');
    await admin.locator('#p-text').fill('Roast carrots');
    // The station releases the trip while the ordinary book keeps the draft and its destination.
    await admin.evaluate(path => {
      LK_PREP.nightBooks.leave(true);
      __fake.write(path, {...__fake.dump()[path], nightCloseEnabled:false});
      window.dispatchEvent(new Event('lk-night-render'));
    }, cfg);
    await L.waitFor(admin, target => LK_PREP.nightCloseOff() && LK_PREP.state.date === target, next);
    await admin.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(admin, target => Object.entries(__fake.dump()).some(([key, x]) => key.includes('/days/' + target + '/items/') && x.plan === target && x.station === 'Grill' && x.text === 'Roast carrots'), next);
    await admin.context().close();
    console.log('Passed canonical writes, acknowledgement, refusal/retry, normal trips, lock recovery, scoped revisions, midnight protection and admin planning.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exit(1); });
