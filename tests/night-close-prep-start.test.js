// Night close's Prep step can start tomorrow's list (head chef, 1 Dec 2026: "In tonight's close they should be able to
// start the prep list. Right after they're done with the other tasks in night close"). Prep is the last step. From the
// close time it writes on today's list, as the night list is written every night, and counts this section's lines
// added since the close time until the book recognises the night list (6 lines in one batch, unchanged).
const assert = require('node:assert/strict');
const L = require('./lib');
const prefix = 'kitchens/' + L.PIN + '/';
const day = L.ymd(new Date(L.NOW));
const at = Date.parse(day + 'T21:06:00+10:00');
const cfg = prefix + 'config/main';
// no night list yet tonight: nothing written for tomorrow, the usual night list at 21:12
const source = {
  [cfg]: { ...L.seed()[cfg], kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }], nightCloseTime: '21:05', staffSee: { ...(L.seed()[cfg].staffSee || {}), cleaning: true } },
  [prefix + 'shifts/' + day + '_ann']: { day, sec: 'grill', name: 'Grill', auto: false, at, by: 'ann' },
  [prefix + 'summary/learned']: { day, items: [], lists: { days: {}, dow: {}, usual: 1272, n: 28 }, at }
};
const snapshot = (page, book, section = 'grill') => page.evaluate(([b, d, s]) => LK_PREP.nightBooks.snapshot(b, d, s), [book, day, section]);
const openForm = (page, book) => page.evaluate(([b, d]) => LK_PREP.nightBooks.open(b, d, 'grill'), [book, day]);
(async () => {
  const browser = await L.start();
  try {
    // 1. Before the close time the list cannot be started from the close
    let page = await L.open(browser, '#/prep', { who: 'ann', clock: Date.parse(day + 'T20:30:00+10:00'), extra: source, width: 1280 });
    await L.waitFor(page, () => LK_PREP.kitchenAccess() && LK_PREP.state.configFull && LK_PREP.state.itemsState === 'ok' && LK_PREP.state.lists);
    let prep = await snapshot(page, 'prep');
    assert.equal(prep.canAdd, false, 'before the close time: Prep cannot start the list');
    assert.equal(prep.revision, '');
    await page.context().close();

    // 2. From the close time: the step can be checked with nothing on it, or start the list
    page = await L.open(browser, '#/prep', { who: 'ann', clock: at, extra: source, width: 1280 });
    await L.waitFor(page, () => LK_PREP.kitchenAccess() && LK_PREP.state.configFull && LK_PREP.state.itemsState === 'ok' && LK_PREP.state.lists);
    await page.evaluate(() => { window.bookReceipts = []; addEventListener('lk:night-book-saved', event => bookReceipts.push(event.detail)); });
    prep = await snapshot(page, 'prep');
    assert.equal(prep.canAdd, true, 'from the close time Prep can start tomorrow\'s list');
    assert.match(prep.revision, /^[0-9a-f]{64}$/, 'an empty Prep step can be checked');
    assert.equal(prep.lines.length, 0);
    assert.equal(await openForm(page, 'prep'), '');
    await page.locator('#p-section').fill('Grill');
    await page.locator('#p-text').fill('Portion lemons');
    await page.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(page, () => bookReceipts.some(x => x.book === 'prep' && x.sectionId === 'grill'));
    const saved = Object.entries(await page.evaluate(() => __fake.dump())).find(([k, v]) => v.text === 'Portion lemons');
    assert.ok(saved && saved[0].includes('/days/' + day + '/items/'), 'the line goes on today\'s list, as the night list does');
    prep = await snapshot(page, 'prep');
    assert.deepEqual(prep.lines.map(x => x.text), ['Portion lemons'], 'the first station to write sees its own line before the night list is recognised');
    assert.equal((await snapshot(page, 'prep', 'pans')).lines.length, 0, 'another section does not see it');
    await page.context().close();

    // 3. On the station screen: Prep is the last step and offers to start the list
    page = await L.open(browser, '#/', { who: 'ann', clock: at, extra: source, width: 1920, height: 1080, touch: true, deviceMode: 'shared',
      profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
      init: () => localStorage.setItem('lk.sec.ann', JSON.stringify({ d: new Date(Date.now() + 36000000).toISOString().slice(0, 10), sec: 'grill', name: 'Grill', self: true, at: Date.now() })) });
    await L.waitFor(page, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'));
    const names = await page.locator('[data-night-step] span').allTextContents();
    assert.deepEqual(names, ['Pack down', 'Cleaning', 'Wastage', 'Orders', 'Prep'], 'Prep is the last step');
    await page.locator('[data-night-step="4"]').click();
    await L.waitFor(page, () => !!document.querySelector('[data-night-book] [data-night-action="add"]'));
    assert.equal(await page.locator('[data-night-book] [data-night-action="add"]').innerText(), 'Add tomorrow’s prep');
    assert.equal(await page.locator('[data-night-book] [data-night-action="review"]').innerText(), 'Checked, nothing to add');
    assert.match(await page.locator('[data-night-book]').innerText(), /Nothing on tomorrow’s list for this section yet\./);
    assert.equal(await page.locator('[data-night-step="4"] small').textContent(), 'Not reviewed');
    // 4. Any section, line after line (head chef, 8 Dec 2026): Grill's close writes for Pans and Grill in one visit,
    // the sheet stays open after each line, and Close comes back to the close
    const writes = () => page.evaluate(() => Object.values(__fake.dump()).filter(x => x.addedById === 'ann' && /^(Pans crumb|Grill garnish)$/.test(x.text)).map(x => x.text + '|' + x.station).sort());
    await page.locator('[data-night-book] [data-night-action="add"]').click();
    await L.waitFor(page, () => location.hash === '#/prep' && !!document.querySelector('.p-sheet #p-text'));
    assert.match(await page.locator('.p-sheet').innerText(), /any section/);
    await page.locator('#p-section').fill('Pans');
    await page.locator('#p-text').fill('Pans crumb');
    await page.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(page, () => !LK_PREP.unsent() && Object.values(__fake.dump()).some(x => x.text === 'Pans crumb'));
    await L.settle(page, 300);
    assert.equal(await page.evaluate(() => location.hash), '#/prep', 'the visit stays after a line');
    assert.equal(await page.locator('.p-sheet #p-text').count(), 1, 'the sheet stays open for the next line');
    await page.locator('#p-section').fill('Grill');
    await page.locator('#p-text').fill('Grill garnish');
    await page.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(page, () => !LK_PREP.unsent() && Object.values(__fake.dump()).some(x => x.text === 'Grill garnish'));
    assert.deepEqual(await writes(), ['Grill garnish|Grill', 'Pans crumb|Pans']);
    await page.locator('.p-sheet [data-p="p-log-close"].sheet-x').click();
    await L.waitFor(page, () => location.hash === '#/night-close' && !!document.querySelector('[data-night-book] .nc-lines'));
    const listed = await page.locator('[data-night-book] .nc-lines').innerText();
    assert.match(listed, /Grill garnish/, 'Grill\'s step lists its own line');
    assert.doesNotMatch(listed, /Pans crumb/, 'the Pans line is on Pans\'s step, not Grill\'s');
    // left alone with the sheet open and nothing typed, the visit comes back after two minutes like any other
    await page.locator('[data-night-book] [data-night-action="add"]').click();
    await L.waitFor(page, () => location.hash === '#/prep' && !!document.querySelector('.p-sheet #p-text'));
    await page.clock.runFor(125000);
    await L.waitFor(page, () => location.hash === '#/night-close');
    await page.locator('[data-night-step="4"]').click();
    await page.locator('[data-night-step="3"]').click();
    await L.waitFor(page, () => !!document.querySelector('[data-night-book] [data-night-action="add"]'));
    assert.equal(await page.locator('[data-night-book] [data-night-action="add"]').innerText(), 'Add order request', 'Orders keeps its own add button');
    assert.deepEqual(page.errors, []);
    await page.context().close();
    console.log('PASS Prep is last and starts tomorrow\'s list from the close time; the first station sees its own lines; any section, line after line');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
