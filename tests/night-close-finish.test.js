// A section earns its release through the five real actions. A later request needs a fresh review.
const assert = require('node:assert/strict');
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const day = '2026-11-30';
const evening = Date.parse(day + 'T21:00:00+10:00');
const key = path => 'kitchens/' + L.PIN + '/' + path;
const configKey = key('config/main');
const config = {
  ...L.seed()[configKey],
  kitSecs: [{id: 'grill', name: 'Grill'}],
  nightCloseTime: '20:59'
};
const packJob = 'pd-grill-04', cleanJob = 'sc-grill-01';
const programme = schedule.packDownDrafts().concat(schedule.sectionDrafts());
function task(code, section) {
  return {
    ...programme.find(job => job.plan.template === code), section, sectionName: section ? 'Grill' : '',
    shared: !section, root: code, from: evening - 86400000, until: 253402178400000, at: evening - 86400000, by: 'sam'
  };
}
const fixture = {
  [configKey]: config,
  [key('shifts/' + day + '_ann')]: {day, sec: 'grill', name: 'Grill', self: true, at: evening - 3600000, by: 'ann'},
  [key('summary/learned')]: { day, items: [], lists: {days: {}, dow: {}, usual: 1200, n: 4}, at: evening },
  [key('cleaningTasks/' + packJob)]: task(packJob, ''),
  [key('cleaningTasks/' + cleanJob)]: task(cleanJob, 'grill')
};
// This dinner owns its book contents even when the shared seed happens to use the same date.
const dinnerBooks = ['orders/' + day + '/lines/', 'waste/' + day + '/lines/', 'days/' + day + '/items/'].map(key);
for (const path of Object.keys(L.seed())) {
  if (dinnerBooks.some(prefix => path.startsWith(prefix))) fixture[path] = undefined;
}
for (let i = 0; i < 6; i++) {
  fixture[key('days/' + day + '/items/late' + i)] = {
    text: 'Prep job ' + (i + 1), station: 'Grill', qty: '', addedAt: evening - (20 - i) * 60000,
    addedBy: 'Ann', addedById: 'ann', by: 'ann', done: false, deleted: false
  };
}
async function checkOvernight(browser) {
  const page = await L.open(browser, '#/', {
    who: 'ann', clock: Date.parse(day + 'T23:59:30+10:00'), deviceMode: 'shared',
    profile: { v: 2, mode: 'shared', sec: 'grill', ownerId: '' }, extra: fixture
  });
  await page.waitForURL(/#\/night-close$/);
  const heading = page.locator('.nc-head small');
  await heading.waitFor();
  const dinner = await heading.innerText();
  assert.match(dinner, /30 Nov.*Grill/);
  await page.clock.runFor(31000);
  await L.waitFor(page, () => LK_TIME.day() === '2026-12-01' && !!document.querySelector('.nc-work'));
  assert.equal(await heading.innerText(), dinner);
  // after midnight the station's cleaning day has ended: the page says why in words and the tab says Day ended (1 Dec 2026)
  await page.locator('[data-night-step="0"]').click();
  await L.waitFor(page, () => /This cleaning day has ended/.test(document.querySelector('[data-night-book]')?.innerText || ''));
  assert.equal(await page.locator('[data-night-book] .cln-close > .hint[role="status"]').evaluate(e => e.classList.contains('visually-hidden')), false, 'the reason is on the page, not hidden');
  assert.equal(await page.locator('[data-night-step="0"] small').textContent(), 'Day ended');
  await page.evaluate(() => { location.hash = '#/recipes'; });
  await page.waitForURL(/#\/night-close$/);
  await page.locator('[data-night-action="books"]').click();
  await page.locator('[data-night-action="book"][data-book="orders"]').click();
  await page.waitForURL(/#\/orders$/);
  // The ordinary book may ask the recorder about Tuesday's shift after midnight.
  const shiftPicker = page.locator('.ux-section-picker[open]');
  await page.addLocatorHandler(shiftPicker, dialog => dialog.locator('[role="option"][data-v=""]').click());
  await page.locator('.nc-return [data-night-action="return"]').click();
  await page.waitForURL(/#\/night-close$/);
  assert.equal(await heading.innerText(), dinner);

  const beforeCutoff = Date.parse('2026-12-01T03:59:55+10:00');
  const activity = () => page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: true })));
  let left = beforeCutoff - await page.evaluate(() => LK_TIME.now());
  while (left > 0) {
    await activity();
    await page.clock.fastForward(Math.min(left, 8 * 60000));
    left = beforeCutoff - await page.evaluate(() => LK_TIME.now());
  }
  assert.equal(await page.evaluate(() => LK_PREP.privateAccess()), true);
  assert.equal(await heading.innerText(), dinner);
  // A station must lock even when the separate nightly download cannot refresh the shell.
  await page.evaluate(() => Object.defineProperty(navigator, 'onLine', { configurable: true, value: false }));
  await page.clock.runFor(6200);
  await activity();
  await page.locator('#pf1:visible,.p-name[data-id="ann"]:visible').first().waitFor();
  assert.equal(await page.locator('.nc-work').count(), 0);
  assert.equal(await page.evaluate(() => LK_PREP.privateAccess()), false);
  await page.evaluate(() => { delete navigator.onLine; window.dispatchEvent(new Event('online')); });
  if (!await page.locator('#pf1').isVisible()) await page.locator('.p-name[data-id="ann"]').click();
  await page.locator('#pf1').fill('2222');
  await L.waitFor(page, () => LK_PREP.privateAccess() && LK_PREP.state.who === 'ann' && location.hash === '#/', null, 12000);
  assert.equal(await page.locator('#night-guide').count(), 0);
  assert.deepEqual(page.errors, []);
  await page.context().close();
}
async function run() {
  const browser = await L.start();
  try {
    const page = await L.open(browser, '#/', {
      who: 'ann', clock: evening, width: 1280, deviceMode: 'shared',
      profile: { v: 2, mode: 'shared', sec: 'grill', ownerId: '' }, extra: fixture
    });
    const action = name => page.locator('[data-night-action="' + name + '"]');
    const step = i => page.locator('[data-night-step="' + i + '"]');
    const checked = i => L.waitFor(page, n => document.querySelector('[data-night-step="' + n + '"] small')?.textContent === 'Done', i, 9000);
    await page.waitForURL(/#\/night-close$/);
    assert.equal(await action('finish').isVisible(), false);
    // motion that says what happened (1 Dec 2026, the council): a Done step's own tab wears the green underline, a step
    // that becomes Done draws its tick once, and only a real step change slides the work in (never a recheck)
    const underlined = () => page.evaluate(() => [...document.querySelectorAll('[data-night-step]')].map(b => b.classList.contains('is-done') ? 1 : 0).join(''));
    const fresh = i => page.evaluate(n => { const s = document.querySelector('[data-night-step="' + n + '"] small'); return !!s.querySelector('.nc-tick') && s.classList.contains('is-new'); }, i);
    assert.equal(await underlined(), '00000', 'nothing done: no tab is underlined');
    // a step finished here moves on to the next by itself once its tick has drawn (owner, 8 Dec 2026)
    const on = i => L.waitFor(page, n => document.querySelector('[data-night-step="' + n + '"]')?.getAttribute('aria-current') === 'step', i, 4000);
    await step(0).click();
    for (const [i, job] of [packJob, cleanJob].entries()) {
      await on(i);
      await page.locator('[data-cln="flow-quick"][data-id="' + job + '"]').click();   // one tap: the cook signed in
      await checked(i);
      assert.equal(await fresh(i), true, 'a step that became Done here draws its tick');
      assert.equal(await underlined(), i ? '11000' : '10000', 'only the confirmed step\'s own tab is underlined');
      await on(i + 1);
      assert.equal(await page.locator('.nc-work.nc-in').count(), 1, 'Pack down and Cleaning done: the next step slides in by itself');
    }
    await action('refresh').click();
    assert.equal(await page.locator('.nc-work.nc-in').count(), 0, 'Check again draws the same step still');
    for (const i of [2, 3, 4]) {
      await on(i);
      await action('review').click();
      await checked(i);
      assert.equal(await fresh(i), true, 'a checked step draws its tick');
    }
    await L.settle(page, 1200);
    assert.equal(await step(4).getAttribute('aria-current'), 'step', 'all five done: the close stays on Prep, with Finish');
    assert.equal(await underlined(), '11111', 'five of five: every tab underlined');
    await action('finish').click();
    await page.waitForURL(/#\/$/);
    assert.equal(await page.locator('#night-guide').count(), 0);
    await L.waitFor(page, () => /night close finished\. All five steps done\./.test(document.body.innerText), null, 4000);

    const listeners = await page.evaluate(day => __fake.bill.filter(row => row.kind === 'listen' &&
      (row.path.endsWith('/orders/' + day + '/lines') || row.path.endsWith('/waste/' + day + '/lines'))), day);
    assert.equal(listeners.length, 2);
    assert.equal(listeners.reduce((n, row) => n + row.n, 0), 2, 'Both empty lists use one initial read');
    await L.settle(page, 700);
    const marker = await page.evaluate(() => __fake.bill.length);
    const late = { text: 'Late fennel request', station: 'Grill', qty: '1 box', addedBy: 'Bo', addedById: 'bo', by: 'bo',
      addedAt: evening + 5000, ordered: false, deleted: false };
    await page.evaluate(([id, line]) => __fake.write(id, line), [key('orders/' + day + '/lines/reopened'), late]);
    await page.waitForURL(/#\/night-close$/, {timeout: 12000});
    await checked(0);
    await L.waitFor(page, () => document.querySelector('[data-night-status]')?.textContent === '4 of 5 done');
    assert.equal(await action('finish').isVisible(), false);
    const changedReads = await page.evaluate(i => __fake.bill.slice(i).filter(row => /\/(orders|waste)\/.*\/lines$/.test(row.path)), marker);
    console.log('Late book reads:', JSON.stringify(changedReads.map(row => [row.kind, row.path.split('/')[2], row.n])));
    assert.ok(changedReads.some(row => row.kind === 'listen+' && row.n === 1));
    await step(3).click();   // Orders (Prep is the last step since 1 Dec 2026)
    assert.match(await page.locator('[data-night-book]').innerText(), /Late fennel request/);
    await action('review').click();
    await checked(3);
    await action('finish').click();
    await page.waitForURL(/#\/$/);
    // The same payload can reach the listener first from cache, then as an authoritative server answer.
    await page.evaluate(([id, item]) => {
      __fake.cold = /\/orders\/.*\/lines$/;
      __fake.write(id, item);
    }, [key('orders/' + day + '/lines/cached'), {...late, text: 'Late lemons'}]);
    await L.settle(page, 400);
    assert.equal(await page.evaluate(() => location.hash), '#/');
    await page.evaluate(() => __fake.warm());
    await page.waitForURL(/#\/night-close$/, {timeout: 12000});
    await L.waitFor(page, () => document.querySelector('[data-night-status]')?.textContent === '4 of 5 done');
    await step(3).click();
    await action('review').click();
    await checked(3);
    await action('finish').click();
    await page.waitForURL(/#\/$/);
    // A lost signal cannot undo an earned release. Manually reopening the guide still needs live evidence.
    await page.evaluate(() => { __fake.mode = 'fail'; window.dispatchEvent(new Event('focus')); });
    await L.settle(page, 800);
    assert.equal(await page.evaluate(() => location.hash), '#/');
    await page.click('.wtop-who');
    assert.match(await action('start').innerText(), /View section close/);
    await action('start').click();
    await page.waitForURL(/#\/night-close$/);
    await L.waitFor(page, () => /Could not confirm/.test(document.querySelector('[data-night-status]')?.textContent));
    assert.equal(await action('finish').isVisible(), false);
    assert.equal(await page.locator('[data-night-step] small', {hasText: 'Done'}).count(), 0);
    await page.evaluate(() => { __fake.mode = 'ok'; window.dispatchEvent(new Event('focus')); });
    await L.waitFor(page, () => document.querySelector('[data-night-status]')?.textContent === '5 of 5 done', null, 12000);
    assert.deepEqual(page.errors, []);
    await page.context().close();
    await checkOvernight(browser);
    console.log('PASS overnight station pinning, temporary Orders access and fresh sign-in at 04:00');
    console.log('PASS all five recorded steps release Grill, a late order restores the guide, and a new review releases Grill again');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exit(1); });
