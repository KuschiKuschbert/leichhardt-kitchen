// The scheduled takeover must wait for a real entry. Elapsed timers are independent of the shared PIN clock.
const assert = require('node:assert/strict');
const L = require('./lib');
const key = 'kitchens/' + L.PIN + '/config/main';
(async () => {
  const browser = await L.start();
  try {
    const page = await L.open(browser, '#/prep', {
      who: 'ann',
      deviceMode: 'shared',
      profile: { v: 2, mode: 'shared', sec: 'grill', ownerId: '' },
      extra: { [key]: { ...L.seed()[key], kitSecs: [{ id: 'grill', name: 'Grill' }], nightCloseTime: '14:01' } },
      init: () =>
        localStorage.setItem(
          'lk.sec.ann',
          JSON.stringify({
            d: new Date(Date.now() + 36000000).toISOString().slice(0, 10),
            sec: 'grill',
            name: 'Grill',
            self: true,
            at: Date.now()
          })
        )
    });
    await page.locator('#p-text').fill('Late docket lemons');
    await page.clock.fastForward(62000);
    await L.waitFor(page, () => !!document.querySelector('[data-night-action="hold"]'));
    assert.equal(await page.locator('#p-text').inputValue(), 'Late docket lemons');
    assert.equal(await page.evaluate(() => location.hash), '#/prep');
    await page.locator('.p-sheet .nb-addbtn').click();
    await L.waitFor(page, () => location.hash === '#/night-close');
    await page.locator('[data-night-action="books"]').click();
    await page.locator('[data-night-action="book"][data-book="orders"]').click();
    await L.waitFor(page, () => !!document.querySelector('.nc-return'));
    await page.clock.fastForward(121000);
    await L.waitFor(page, () => location.hash === '#/night-close');
    assert.equal(await page.evaluate(() => LK_PREP.privateAccess()), true);
    // an open station close holds the screen (head chef, 1 Dec 2026): ten minutes away no longer locks it
    // (tests/night-close-hold.test.js: the gap, a reload, midnight and the close going off)
    await page.clock.fastForward(601000);
    await page.clock.runFor(16000);
    assert.equal(await page.evaluate(() => LK_PREP.privateAccess() && location.hash), '#/night-close');
    assert.ok(await page.locator('#night-guide').count());
    assert.deepEqual(page.errors, []);
    console.log('PASS active entry across dinner, two-minute book return, and no privacy lock while the close is open');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
