// Night close holds a station screen (head chef, 1 Dec 2026: "the night close is supposed to be on all the time not
// logged out when the night pack down is on"). While a station's close is open the shared screen does not lock when
// left alone. A gap of 10 minutes or more during the hold locks the screen the moment the hold ends, so the next person
// never gets the first cook's session on another page. Midnight and the close going off end the hold.
const assert = require('node:assert/strict');
const L = require('./lib');
const key = ['kitchens', L.PIN, 'config', 'main'].join('/');
const config = { ...L.seed()[key], kitSecs: [{ id: 'grill', name: 'Grill' }], nightCloseTime: '13:59' };
function pick() {
  localStorage.setItem('lk.sec.ann', JSON.stringify({ d: new Date(Date.now() + 36000000).toISOString().slice(0, 10), sec: 'grill', name: 'Grill', self: true, at: Date.now() }));
}
const station = { who: 'ann', deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' }, init: pick, width: 1920, height: 1080, touch: true };
// nobody has touched the screen for ms (the shared idle clock), then the clock event every lock check listens for
const away = (page, ms) => page.evaluate(ms => { localStorage.setItem('lk.prep.seen', String(Date.now() - ms)); window.dispatchEvent(new Event('lk-clock')); }, ms);
const locked = page => page.evaluate(() => !!LK_PREP.state.privacyLocked);
async function switchKitchen(page, enabled) {
  await page.evaluate(([path, enabled]) => { __fake.write(path, { ...__fake.dump()[path], nightCloseEnabled: enabled }); }, [key, enabled]);
}
async function openClose(browser, o) {
  const page = await L.open(browser, '#/', { ...station, ...o, extra: { [key]: (o && o.config) || config } });
  await L.waitFor(page, () => location.hash === '#/night-close' && LK_NIGHT.restricted() && !!document.querySelector('#night-guide [data-night-step]'));
  await L.waitFor(page, () => !!sessionStorage.getItem('lk.prep.nighthold'));
  return page;
}
(async () => {
  const browser = await L.start();
  try {
    // 1. Forty minutes away during the close: still open, still Ann, and the next tap works
    let page = await openClose(browser);
    await away(page, 40 * 60000);
    await page.clock.runFor(16000);   // the 15-second lock check
    assert.equal(await locked(page), false, 'an open close does not lock after 40 minutes away');
    assert.equal(await page.locator('#pf1').count(), 0);
    await page.locator('[data-night-step="1"]').click();
    await L.waitFor(page, () => document.querySelector('[aria-current="step"]')?.dataset.nightStep === '1');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('lk.prep.nightgap')), 'ann', 'the gap is kept');
    // the screen stays on the close: another page cannot open on Ann's session
    await page.evaluate(() => { location.hash = '#/settings'; });
    await L.waitFor(page, () => location.hash === '#/night-close');
    // a reload (an update, a power blip) keeps the hold and the close
    await page.reload();
    await L.waitFor(page, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]') && LK_PREP.privateAccess());
    assert.equal(await locked(page), false, 'a reload during the close keeps it open');
    // a closed tab opened again after the gap is a new start: it locks as usual (the hold lives in the tab, like the close)
    await away(page, 40 * 60000);
    const again = await page.context().newPage();
    again.errors = []; again.on('pageerror', e => again.errors.push(String(e)));
    await again.goto(page.url());
    await L.waitFor(again, () => !!window.LK_PREP && !!LK_PREP.state.privacyLocked && !!document.querySelector('#pf1'), null, 10000);
    assert.equal(await again.evaluate(() => LK_PREP.privateAccess()), false, 'a reopened tab after 40 minutes away locks');
    await again.close();
    // the close goes off after the gap: the screen locks before anything else shows
    await switchKitchen(page, false);
    await L.waitFor(page, () => !!LK_PREP.state.privacyLocked && !!document.querySelector('#pf1'));
    assert.equal(await page.evaluate(() => LK_PREP.privateAccess()), false);
    assert.equal(await page.evaluate(() => (sessionStorage.getItem('lk.prep.nighthold') || '') + '|' + (sessionStorage.getItem('lk.prep.nightgap') || '')), '|');
    // Ann's own PIN opens the screen again with no gap left behind
    await page.locator('#pf1').fill('2222');
    await L.waitFor(page, () => LK_PREP.kitchenAccess() && LK_PREP.state.who === 'ann' && !LK_PREP.state.privacyLocked, null, 10000);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('lk.prep.nightgap') || ''), '');
    await page.context().close();

    // 2. No gap: the close ends with someone at the screen, it stays signed in, and the usual 10 minutes apply again
    page = await openClose(browser);
    await away(page, 3 * 60000);
    await switchKitchen(page, false);
    await L.waitFor(page, () => !sessionStorage.getItem('lk.prep.nighthold') && !LK_NIGHT.restricted());
    assert.equal(await locked(page), false, 'no gap, no lock when the hold ends');
    await away(page, 11 * 60000);
    await L.waitFor(page, () => !!LK_PREP.state.privacyLocked, null, 5000);
    await page.context().close();

    // 3. Change cook still locks at once during the close
    page = await openClose(browser);
    await page.locator('[data-night-action="lock"]').first().click();
    await L.waitFor(page, () => !!LK_PREP.state.privacyLocked && !document.querySelector('#night-guide'));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('lk.prep.nighthold') || ''), '');
    await page.context().close();

    // 4. Midnight ends the hold: a screen left alone across it locks; the close's day takes no more work
    const day = new Date(Date.now() + 36000000).toISOString().slice(0, 10);
    page = await openClose(browser, { clock: Date.parse(day + 'T23:50:00+10:00'), config: { ...config, nightCloseTime: '21:05' } });
    await away(page, 40 * 60000);
    await page.clock.runFor(16000);
    assert.equal(await locked(page), false, 'still held at 23:50');
    await page.clock.fastForward(11 * 60000);
    await page.clock.runFor(16000);
    await L.waitFor(page, () => !!LK_PREP.state.privacyLocked, null, 5000);
    await page.context().close();

    // 6. The screen locked before the close time; another cook signs in after it: Your section today is a question, not
    // an entry, so no "when this entry is finished" band; their section answered, the close opens
    const day6 = new Date(Date.now() + 36000000).toISOString().slice(0, 10);
    page = await L.open(browser, '#/prep', { ...station, clock: Date.parse(day6 + 'T13:50:00+10:00'), extra: { [key]: config } });
    await L.waitFor(page, () => LK_PREP.kitchenAccess() && LK_PREP.state.configFull);
    await away(page, 11 * 60000);
    await L.waitFor(page, () => !!LK_PREP.state.privacyLocked);
    await page.clock.fastForward(10 * 60000);
    await page.getByRole('button', { name: 'Not me' }).click();
    await page.locator('button', { hasText: /^Bo$/ }).first().click();
    await page.locator('#pf1').fill('3333');
    await L.waitFor(page, () => LK_PREP.kitchenAccess() && LK_PREP.state.who === 'bo' && !!document.querySelector('dialog.ux-section-picker[open]'), null, 10000);
    await L.settle(page, 500);
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /when this entry is finished/, 'no entry band while Your section today asks');
    await page.locator('dialog.ux-section-picker button', { hasText: /^\s*grill\s*$/i }).first().click();
    await L.waitFor(page, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'));
    await page.context().close();

    // 5. A personal phone has no idle lock and never holds
    page = await L.open(browser, '#/', { who: 'ann', deviceMode: 'personal', init: pick, extra: { [key]: config } });
    await L.waitFor(page, () => LK_PREP.kitchenAccess() && !!document.querySelector('#night-cue, #night-guide'));
    assert.equal(await page.evaluate(() => sessionStorage.getItem('lk.prep.nighthold') || ''), '');
    await page.context().close();
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
