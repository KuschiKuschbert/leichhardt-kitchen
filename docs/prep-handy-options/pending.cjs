// node docs/prep-handy-options/pending.cjs
// Exercise the chosen app when another cook finishes three jobs during a held retry.
// The original B and mix comparison is recorded at b26481cb.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { L, fixture, item } = require('./shift.cjs');
const server = require('../../tests/serve');
const fontPage = fs.readFileSync(path.join(__dirname, '../reminder-options/index.html'), 'utf8');
const fonts = fontPage.match(/@font-face\{[^}]+\}/g).join('\n');
process.env.CLOSING_SOON = '1';

async function position(locator) {
  return locator.evaluate(el => {
    const r = el.getBoundingClientRect();
    let top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (!/hidden|auto|scroll|clip/.test(getComputedStyle(p).overflowY)) continue;
      const bounds = p.getBoundingClientRect();
      top = Math.max(top, bounds.top);
      bottom = Math.min(bottom, bounds.bottom);
    }
    const centre = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { top: Math.round(r.top), bottom: Math.round(r.bottom),
      visiblePx: Math.max(0, Math.round(bottom - top)), centreHit: !!centre && el.contains(centre) };
  });
}

function fullyVisible(metric) {
  assert(metric.centreHit && metric.visiblePx > 0);
  assert(Math.abs(metric.visiblePx - (metric.bottom - metric.top)) <= 1);
}

async function run(browser, base) {
  const p = await L.open(browser, '#/prep', {base, width: 1280, height: 900, who: 'ann',
    deviceMode: 'personal', extra: fixture(), wait: 1100});
  try {
    await p.emulateMedia({reducedMotion: 'reduce'});
    await p.addStyleTag({content: fonts});
    const chooser = p.locator('.ks-b[data-v="pans"]');
    if (await chooser.isVisible()) await chooser.click();
    const tab = p.locator('[data-p="tab"][data-v="Pans"]');
    if (await tab.getAttribute('aria-pressed') !== 'true') await tab.click();
    await p.getByText('Closing soon', {exact: true}).filter({visible:true}).first().waitFor();
    await p.evaluate(() => document.fonts.ready.then(() => true));

    await p.evaluate(() => { __fake.mode = 'fail'; });
    const retry = p.locator('.nb-box[data-id="fixture0"]');
    await retry.click();
    const warning = p.locator('#nbr-fixture0').getByText('Not saved. Tap the box to retry.', {exact: true});
    await warning.waitFor();
    const result = { refusal: await position(warning), retry: await position(retry) };
    fullyVisible(result.refusal);
    fullyVisible(result.retry);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await retry.click();
    await p.clock.runFor(4000);

    for (const id of ['fixture1', 'fixture2', 'fixture3']) {
      await p.clock.runFor(1100);
      await p.evaluate(key => __fake.write(key, {...__fake.dump()[key], done: true,
        doneBy: 'Bo', doneById: 'bo', doneAt: Date.now()}), item(id));
      await L.settle(p, 250);
    }
    const history = p.locator('#nb-history-list li');
    const pending = history.filter({hasText: 'Blanch broccolini'});
    assert.match(await history.nth(3).innerText(), /Blanch broccolini.*Not sent/s);
    const band = p.locator('.p-sync');
    assert.match(await band.innerText(), /Not sent yet/);
    result.band = await position(band);
    fullyVisible(result.band);
    result.railBottom = await p.locator('.nb-side').evaluate(el => Math.round(el.getBoundingClientRect().bottom));
    result.namedPending = await position(pending);
    const bandName = band.locator('[data-pending-tick]');
    assert.match(await bandName.innerText(), /Blanch broccolini/);
    result.pendingNameInBand = await position(bandName);
    fullyVisible(result.pendingNameInBand);

    await p.locator('[data-p="donejump"]').click();
    await L.settle(p, 300);
    result.afterProgress = await position(pending);
    fullyVisible(result.afterProgress);
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.settle(p, 350);
    result.afterAck = await pending.innerText();
    assert.match(result.afterAck, /Blanch broccolini/);
    assert.doesNotMatch(result.afterAck, /Not sent/);
    assert.doesNotMatch(await band.textContent(), /Blanch broccolini/);
    return result;
  } finally {
    await p.context().close();
  }
}

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await L.start();
    const base = 'http://127.0.0.1:' + server.address().port + '/';
    const results = {viewport: [1280, 900], fixture: 'Closing soon, three newer remote completions'};
    results.chosen = await run(browser, base);
    fs.writeFileSync(path.join(__dirname, 'shots/Chosen-pending.json'), JSON.stringify(results, null, 2) + '\n');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
