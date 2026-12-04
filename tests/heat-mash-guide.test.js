// The bundled guide "Heat up mashed potatoes on the iCombi" (4 Dec 2026): the setting, the steps, the Potato Mash card, no reads.
const L = require('./lib');
const { R, ok } = L.results();
(async () => {
  const b = await L.start();
  const ID = 'lk-heat-mash';
  for (const width of [390, 768, 1280]) {
    const p = await L.open(b, '#/guides', { who: 'ann', width, wait: 1000 });
    ok(await p.locator('.g-grp[aria-label="Equipment"] .g-card[href="#/guides/' + ID + '"]').count() === 1, 'heat mash: listed under Equipment at ' + width);
    for (const q of ['mashed potato', 'heat up mash', 'gastro']) {
      await p.fill('#g-q', q);
      await L.waitFor(p, (id) => !!document.querySelector('.g-card[href="#/guides/' + id + '"]'), ID);
      ok(await p.locator('.g-card[href="#/guides/' + ID + '"]').count() === 1, 'heat mash: search "' + q + '" finds it at ' + width);
    }
    await p.click('.g-card[href="#/guides/' + ID + '"]');
    await p.waitForSelector('.g-veg .g-food-band');
    const band = await p.locator('.g-veg .g-food-band').innerText();
    ok(/Steam bake,\s160\s°C,\s70% steam,\s6\smin/.test(band) && /flat 1\/1 gastro bain/.test(band), 'heat mash: the setting band says steam bake, 160 °C, 70% steam, 6 min, flat 1/1 gastro bain at ' + width);
    const text = await p.locator('.g-doc').innerText();
    ok(/steam bake: 160 °C, 70% steam, 6 min/.test(text) && !/\[/.test(text) && !/—/.test(text), 'heat mash: the steps carry the setting, nothing left to confirm, no em dash at ' + width);
    ok(await p.locator('.g-ol > li').count() === 4, 'heat mash: four written steps at ' + width);
    ok(await p.locator('[data-p="g-change"]').count() === 0 && await p.locator('.g-doc a[download]').count() === 0, 'heat mash: bundled guide is outside upload editing and has no PDF');
    const cards = (await p.locator('.g-rchip').evaluateAll(a => a.map(x => x.getAttribute('href')))).sort();
    ok(cards.join(' ') === '#/r/mash', 'heat mash: on the Potato Mash card only, got ' + cards.join(' '));
    ok(await p.locator('.g-ol a.nt-rl[href="#/r/mash"]').count() === 1, 'heat mash: the first step names the Potato Mash card as a link');
    await p.click('[data-p="g-mode"][data-v="one"]');
    await L.waitFor(p, () => !!document.querySelector('.g-one .g-h3')).catch(() => {});
    const one = await p.evaluate(() => { const s = document.querySelector('.g-steps'); return s ? s.innerText.replace(/\s+/g, ' ').slice(0, 120) : 'no steps'; });
    ok(/Step 1 of 4/i.test(one) && /flat 1\/1 gastro bain/.test(one), 'heat mash: step by step opens on the bain at ' + width + ' (' + one + ')');
    ok(!(await L.overflow(p)), 'heat mash: no sideways scroll at ' + width);
    ok(await p.evaluate((id) => !window.__fake.readLog.some(k => k.indexOf('guides/' + id) >= 0), ID), 'heat mash: no guide database reads');
    if (width === 390) await p.screenshot({ path: __dirname + '/shots/heat-mash-phone.png', fullPage: true });
    await p.goto(L.BASE + '#/r/mash');
    await L.waitFor(p, (id) => !!document.querySelector('#r-guides a[href="#/guides/' + id + '"]'), ID);
    ok(await p.locator('#r-guides a[href="#/guides/' + ID + '"]').count() === 1, 'heat mash: the Potato Mash card links to the guide at ' + width);
    const card = await p.locator('main').innerText();
    ok(/flat 1\/1 gastro bain/.test(card) && /steam bake, 160\s°C, 70% steam, 6 min/i.test(card) && !/20 min/.test(card), 'heat mash: the Potato Mash card shows the new method, not 20 min at ' + width);
    await p.goto(L.BASE + '#/r/rice');
    await L.settle(p, 600);
    ok(await p.locator('#r-guides a[href="#/guides/' + ID + '"]').count() === 0, 'heat mash: other iCombi cards do not carry it');
    await p.goto(L.BASE + '#/r/lamb-rissoles');
    await L.settle(p, 600);
    const rissole = await p.locator('main').innerText();
    ok(/as on the Potato Mash card/.test(rissole) && !/20 min/.test(rissole), 'heat mash: the Lamb Rissoles card points to the Potato Mash card, not 20 min at ' + width);
    await p.goto(L.BASE + '#/r/vegan-rissoles');
    await L.settle(p, 600);
    const vegan = await p.locator('main').innerText();
    ok(/dairy free mash the same way as the Potato Mash card/.test(vegan) && /steam bake, 160\s°C, 70% steam, 6 min/.test(vegan) && !/20 min/.test(vegan), 'heat mash: the Vegan Rissoles card heats the dairy free mash the same way, not 20 min at ' + width);
    ok(p.errors.length === 0, 'heat mash: no browser errors at ' + width);
    await p.context().close();
  }
  const admin = await L.open(b, '#/guides/' + ID, { admin: true, who: '', wait: 800 });
  ok(await admin.locator('.g-veg .g-food-band').count() === 1 && await admin.locator('[data-p="g-change"]').count() === 0, 'heat mash: admin reads it without an editing action');
  await admin.context().close();
  const locked = await L.open(b, '#/guides/' + ID, { who: '', wait: 800 });
  ok(await locked.locator('.g-doc').count() === 0, 'heat mash: personal login boundary stays');
  await locked.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
