// Run with the repository's tests dependencies installed. Serve only the fictional standalone study.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { start } = require('../../tests/lib');
const html = fs.readFileSync(path.join(__dirname, 'night-close.html'));
const server = http.createServer((request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(html);
});

async function click(page, action, value) {
  const attribute = value === undefined ? '' : '[data-val="' + value + '"]';
  await page.locator('[data-act="' + action + '"]' + attribute).filter({ visible: true }).first().click();
}

async function check() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await start();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const cook = await context.newPage();
    const other = await context.newPage();
    const errors = [];
    for (const page of [cook, other]) {
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://127.0.0.1:' + server.address().port + '/#M');
      await click(page, 'start');
      await click(page, 'step', '4');
    }

    // The focused cook has not yet seen the other cook's confirmed addition.
    await cook.locator('#nw-item').focus();
    await other.locator('#nw-item').fill('Fennel');
    await click(other, 'nw-add');
    await cook.waitForFunction(() => ledger.Grill[4].entries.some(entry => entry.item === 'Fennel'));
    assert.equal(await cook.locator('.nw-saved li').count(), 0);
    await click(cook, 'nw-review');
    assert.equal(await cook.locator('.nw-reviewed').count(), 0);
    assert.match(await cook.locator('.nw-response').textContent(), /Another cook/);
    assert.match(await cook.locator('.nw-saved').textContent(), /Fennel/);
    await click(cook, 'nw-review');
    assert.match(await cook.locator('.nw-reviewed').textContent(), /Reviewed/);

    // The book and guide have independent places, even when they share a form.
    await click(cook, 'step', '3');
    await click(cook, 'book', '3');
    await cook.locator('#nw-item').fill('Slice onions');
    await click(cook, 'resume');
    await cook.locator('.nc-section-picker summary').click();
    await click(cook, 'section', 'Pans');
    await click(cook, 'back-service');
    assert.equal(await cook.locator('.nw-work').getAttribute('data-nw-section'), 'Grill');
    assert.equal(await cook.locator('#nw-item').inputValue(), 'Slice onions');
    await click(cook, 'resume');
    assert.equal(await cook.locator('.nw-work').getAttribute('data-nw-section'), 'Pans');

    // Changing simulated workers while an input has focus must retain private drafts.
    await click(cook, 'step', '2');
    await click(cook, 'settings');
    await cook.locator('#nw-item').fill('Private draft');
    await cook.locator('[data-setting="device"]').selectOption('personal');
    await click(cook, 'start');
    await click(cook, 'step', '2');
    assert.equal(await cook.locator('#nw-item').inputValue(), '');
    await cook.locator('[data-setting="device"]').selectOption('shared');
    assert.equal(await cook.locator('#nw-item').inputValue(), 'Private draft');
    assert.deepEqual(errors, []);
    console.log('Passed shared review, two-place navigation and private draft checks.');
  } finally {
    await browser.close();
    server.close();
  }
}

check().catch(error => { console.error(error); process.exit(1); });
