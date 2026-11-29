// Smoke check the timed design with the finished single-file preview and the repo's Chrome runner.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { start } = require('../../tests/lib');

async function check() {
  const browser = await start();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Berlin' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const button = name => page.locator('[data-night="' + name + '"]:visible').first();
    await page.goto(pathToFileURL(path.join(__dirname, 'transition.html')).href);
    await button('admin').click();
    await page.locator('[data-night-time]').fill('21:35');
    assert.match(await page.locator('.night-admin-current').innerText(), /21:00/);
    await button('save-time').click();
    await button('play').click();
    await page.locator('.nc-notebook').waitFor();
    assert.match(await page.locator('.nt-arrived').innerText(), /21:35/);
    await page.locator('[data-station=books]').click();
    await page.locator('[data-station=open-book][data-book=prep]').click();
    await page.locator('.ns-prep').waitFor();
    await page.locator('[data-station=return]').click();
    await page.locator('.nc-notebook').waitFor();

    await page.locator('[data-night-scenario]').selectOption('personal-prep');
    await button('prep-add').click();
    const input = page.locator('[data-night-draft]');
    await input.fill('Slice onions');
    await button('play').click();
    await input.focus();
    const before = await input.boundingBox();
    await button('defer').waitFor();
    assert.equal(await input.inputValue(), 'Slice onions');
    assert.equal(await input.evaluate(element => element === document.activeElement), true);
    assert.equal((await input.boundingBox()).y, before.y);
    await button('defer').click();
    await button('start').click();
    await page.locator('[data-act=back-service]').click();
    assert.equal(await input.inputValue(), 'Slice onions');

    await button('admin').click();
    await button('set-manual').click();
    await button('save-time').click();
    await button('admin').click();
    assert.equal(await button('play').isDisabled(), true);
    await button('start').click();
    await page.locator('.nc-notebook').waitFor();
    assert.deepEqual(errors, []);
    console.log('Passed venue time, idle Home handoff, active Prep recovery and manual start.');
  } finally {
    await browser.close();
  }
}
check().catch(error => { console.error(error); process.exit(1); });
