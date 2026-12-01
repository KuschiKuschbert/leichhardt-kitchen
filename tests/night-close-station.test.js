// Exercise the actual router and shared PIN lock on the Firebase stand-in.
const assert = require('node:assert/strict');
const L = require('./lib');
const key = ['kitchens', L.PIN, 'config', 'main'].join('/');
const config = { ...L.seed()[key], kitSecs: [{ id: 'grill', name: 'Grill' }], nightCloseTime: '13:59' };
function pick() {
  localStorage.setItem(
    'lk.sec.ann',
    JSON.stringify({
      d: new Date(Date.now() + 36000000).toISOString().slice(0, 10),
      sec: 'grill',
      name: 'Grill',
      self: true,
      at: Date.now()
    })
  );
}
async function switchKitchen(page, enabled) {
  await page.evaluate(([path, enabled]) => {
    __fake.write(path, { ...__fake.dump()[path], nightCloseEnabled: enabled });
  }, [key, enabled]);
}
(async () => {
  const browser = await L.start();
  try {
    for (const width of [390, 768, 1280, 1920]) {
      const page = await L.open(browser, '#/', {
        width,
        who: 'ann',
        deviceMode: 'shared',
        profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
        init: pick,
        extra: { [key]: config }
      });
      const action = (k) => page.locator('[data-night-action="' + k + '"]').first();
      await L.waitFor(page, () => !!document.querySelector('#night-guide [data-night-step]'));
      assert.equal(await page.locator('[data-night-step]').count(), 5);
      // step 5 of the device coverage plan, F1 (30 Nov 2026): the title takes focus so a screen reader says where it is,
      // but shows no orange ring, since nobody tapped it (a shared screen opens night close by itself)
      const title = await page.evaluate(() => { const h = document.querySelector('#night-guide h1'); return { focused: document.activeElement === h, ring: getComputedStyle(h).outlineStyle }; });
      assert.equal(title.focused, true, 'night close moves focus to its title at ' + width);
      assert.equal(title.ring, 'none', 'no focus ring on the night close title at ' + width);
      assert.equal(await L.overflow(page), false);
      await page.locator('[data-night-step="3"]').click();
      await page.evaluate(() => {
        location.hash = '#/recipes';
      });
      await L.waitFor(page, () => location.hash === '#/night-close');
      await action('books').click();
      await page.locator('[data-night-action="book"][data-book="orders"]').click();
      await L.waitFor(page, () => location.hash === '#/orders' && !!document.querySelector('.nc-return'));
      // the way back can be read: its words against its own button, its button against the charcoal bar (1 Dec 2026: 1.0:1)
      const back = await page.evaluate(() => {
        const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(n => { n /= 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const b = document.querySelector('.nc-return [data-night-action="return"]'), s = getComputedStyle(b), bar = getComputedStyle(document.querySelector('.nc-return')).backgroundColor;
        b.focus({ focusVisible: true }); const ring = b.matches(':focus-visible') ? getComputedStyle(b).outlineColor : 'rgb(0, 0, 0)';
        return { words: ratio(s.color, s.backgroundColor), button: ratio(s.backgroundColor, bar), ring: ratio(ring, bar), text: b.textContent };
      });
      assert.ok(back.words >= 4.5 && back.button >= 3, 'Return to pack down reads at ' + width + ': words ' + back.words.toFixed(2) + ':1, button ' + back.button.toFixed(2) + ':1 on the bar');
      assert.ok(back.ring >= 3, 'its focus ring shows on the charcoal bar at ' + width + ' (' + back.ring.toFixed(2) + ':1)');
      await action('return').click();
      await L.waitFor(page, () => document.querySelector('[aria-current="step"]')?.dataset.nightStep === '3');
      if (width === 390) {
        await switchKitchen(page, false);
        await page.waitForURL(/#\/$/);
        await page.evaluate(() => { location.hash = '#/night-close'; });
        await L.waitFor(page, () => location.hash === '#/' && !LK_NIGHT.menuLabel());
        await switchKitchen(page, true);
        await L.waitFor(page, () => document.querySelector('[aria-current="step"]')?.dataset.nightStep === '3');
        await page.locator('[data-night-step="4"]').click();
        await action('add').click();
        await page.locator('#o-text').fill('Extra lemons');
        await switchKitchen(page, false);
        await L.waitFor(page, () => location.hash === '#/orders' && !document.querySelector('.nc-return') && !LK_NIGHT.restricted());
        assert.equal(await page.locator('#o-text').inputValue(), 'Extra lemons');
        await page.locator('[data-p-form="oadd"] button[type="submit"]').click();
        await L.waitFor(page, () => Object.values(__fake.dump()).some(x => x.text === 'Extra lemons'));
        assert.equal(await page.evaluate(() => location.hash), '#/orders');
        await page.evaluate(() => { location.hash = '#/recipes'; });
        await page.waitForURL(/#\/recipes$/);
        await switchKitchen(page, true);
        await L.waitFor(page, () => !!document.querySelector('#night-guide [data-night-step]'));
      }
      await action('lock').click();
      assert.equal(await page.locator('#night-guide,.nc-return').count(), 0);
      assert.equal(await page.evaluate(() => LK_PREP.privateAccess()), false);
      await page.context().close();
    }
    const admin = await L.open(browser, '#/admin', {
      admin: true,
      who: '',
      adminPage: 'kitchen-home',
      extra: { [key]: config }
    });
    await admin.click('[data-p="k-row"][data-r="night"]');
    const time = value => admin.locator('[data-p="night-time"][data-v="' + value + '"]');
    assert.equal(await time('13:59').getAttribute('aria-pressed'), 'true');
    assert.equal(await admin.locator('#k-b-night input[type=time]').count(), 0);
    for (const value of ['20:30', '', '21:00']) {
      await time(value).click();
      assert.equal(await time(value).getAttribute('aria-pressed'), 'true');
      await admin.click('[data-p="a-save"]:visible');
      await L.waitFor(admin, ([path, expected]) => (__fake.dump()[path].nightCloseTime || '') === expected, [key, value]);
    }
    const toggle = admin.getByRole('switch', { name: 'Guided pack down', exact: true });
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-checked'), 'false');
    assert.equal(await time('21:00').isDisabled(), true);
    await admin.click('[data-p="a-save"]:visible');
    await L.waitFor(admin, path => __fake.dump()[path].nightCloseEnabled === false, key);
    assert.equal(await time('21:00').getAttribute('aria-pressed'), 'true');
    await toggle.click();
    await admin.click('[data-p="a-save"]:visible');
    await L.waitFor(admin, path => __fake.dump()[path].nightCloseEnabled === true, key);
    for (const width of [390, 768, 1280, 1920]) {
      await admin.setViewportSize({width, height: 900});
      await L.waitFor(admin, () => document.querySelector('[data-p="night-toggle"]')?.getBoundingClientRect().height >= 44);
      assert.equal(await L.overflow(admin), false);
    }
    // A delayed time change cannot undo another owner's pause.
    await time('21:30').click();
    await admin.evaluate(() => { __fake.mode = 'hold'; });
    await admin.click('[data-p="a-save"]:visible');
    await L.waitFor(admin, () => LK_PREP.unsent());
    await switchKitchen(admin, false);
    await admin.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(admin, path => __fake.dump()[path].nightCloseTime === '21:30', key);
    assert.equal(await admin.evaluate(path => __fake.dump()[path].nightCloseEnabled, key), false);
    await admin.context().close();
    const phone = await L.open(browser, '#/prep', {
      who: 'ann',
      deviceMode: 'personal',
      init: pick,
      extra: { [key]: config }
    });
    await L.waitFor(phone, () => !!document.querySelector('[data-night-action="later"]'));
    await switchKitchen(phone, false);
    await L.waitFor(phone, () => !document.querySelector('#night-cue') && !LK_NIGHT.menuLabel());
    await switchKitchen(phone, true);
    await phone.locator('[data-night-action="later"]').click();
    assert.equal(await phone.evaluate(() => location.hash), '#/prep');
    assert.equal(await phone.locator('[data-night-action="later"]').count(), 0);
    assert.equal(await phone.locator('#night-cue').count(), 0);
    await phone.click('.wtop-who');
    await phone.getByRole('button', { name: 'Night close' }).click();
    await L.waitFor(phone, () => !!document.querySelector('#night-guide [data-night-step]'));
    assert.equal(await phone.locator('.wm-wrap').count(), 0);
    await phone.click('.wtop-who');
    assert.equal(await phone.locator('.wm [data-night-action="start"]').count(), 0);
    await phone.keyboard.press('Escape');
    await phone.locator('[data-night-action="exit"]').click();
    await phone.waitForURL(/#\/prep$/);
    console.log('PASS shared close, book routing, private lock, four widths and quiet personal invitation');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
