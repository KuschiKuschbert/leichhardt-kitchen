// Proof (14 Dec 2026, docs/sales-links-recipe-options/brief.md, "Card changed"): a recipe card the head chef changed in
// the book after its dish was linked. Sales links says each raised line, now and before, and asks the chef to check
// the link with Change; it never guesses which supplier item is the line's (head chef's choice, 14 Dec 2026). The line
// goes once Change saves the new amount. The Steak Sandwich and 250 g Rump cards are the book's own, changed
// here the way the recipe editor saves a change; the till names, the sales, the supplier items and the links are made up.
// cd tests && npm run prove -- sales-links-card-changed
const F = require('../supplier-fixtures');
const C = require('../../js/supplier-sales-core.js');
global.window = global.window || {}; require('../../js/data.js');
const D = global.window.LK_DATA, book = id => JSON.parse(JSON.stringify(D.recipes.find(r => r.id === id)));
// js/overlay.js fingerprint(): how the editor marks the js/data.js copy a change was made on
function fingerprint(x) {
  const s = JSON.stringify(x, (k, v) => k === 'none' ? undefined : v); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
module.exports = {
  title: 'Sales links says when a recipe card changed after its dish was linked, and the chef checks it with Change',
  asked: 'Build the card-changed warning. Then, after the last review: safe now, Update later. Every dish whose card went up after it was linked says so, with no guess and no one tap, and the chef checks the link with Change.',
  async run(P) {
    const { L, b } = P;
    const day = ms => L.ymd(new Date(ms));
    const start = day(L.NOW - 7 * 86400000), end = day(L.NOW - 86400000), sid = 'northside';
    const base = F.items[0];
    const own = (id, name, par, row, extra) => ({ ...base, id, name, par, aliases: [], source: { ...base.source, row, name, par }, ...extra });
    const kg = { pack: 'by the kg', parUnit: 'kg', orderUnit: 'kg', factor: 1 };
    const topside = own('t-topside', 'TOPSIDE STEAK', '4', 7, kg), rump = own('t-rump', 'RUMP STEAK GRAIN FED', '5', 8, kg);
    const grams = (item, amount) => ({ sid, iid: item.id, amount, unit: 'g', perOrder: 1000, orderUnit: 'kg', catalogueKey: C.catalogKey(item) });
    const rows = [['TEST COLA', 80], ['Steak Sandwich', 40], ['250g Rump', 30], ['500g Rump', 12]].map(([name, qty]) => ({ name, qty }));
    // linked last week from the cards: 165 g is the Steak Sandwich's 150 g plus 10 %, 275 g the 250 g Rump's 250 g plus 10 %
    const links = [{ name: 'TEST COLA', parts: [] }, { name: 'Steak Sandwich', parts: [grams(topside, 165)] }, { name: '250g Rump', parts: [grams(rump, 275)] },
      { name: '500g Rump', parts: [{ ...grams(rump, 0.55), unit: 'kg', perOrder: 1 }] }];
    // two days ago Bo raised the Steak Sandwich's topside to 180 g and the 250 g Rump to 300 g in the recipe editor
    const changed = (id, at, q) => { const r = book(id), n = r.ingredients.findIndex(i => i.name === at); r.ingredients[n] = { ...r.ingredients[n], q }; return r; };
    const rec = r => ({ r, v: 1, upd: L.NOW - 2 * 86400000, by: 'bo', src: 'book', base: fingerprint(book(r.id)), removed: false });
    const salesDoc = F.key(['suppliersales', 'weekly']);
    const extra = F.fixture({ [salesDoc]: { v: 1, at: L.NOW - 3 * 86400000, by: 'bo', links, report: { start, end, rows } },
      [F.key(['book', 'index'])]: { r: { 'steak-sandwich': 1, 'rump-250': 1 } },
      [F.key(['recipes', 'steak-sandwich'])]: rec(changed('steak-sandwich', 'Topside steak', '180 g')),
      [F.key(['recipes', 'rump-250'])]: rec(changed('rump-250', 'Rump', '300 g')) });
    const cat = extra[F.key(['suppliers', sid])];
    cat.items = cat.items.concat([topside, rump]);
    const su = n => '[data-su="' + n + '"]';
    const row = (p, name) => p.locator('.su-sales-link-row', { has: p.locator('b', { hasText: new RegExp('^' + name + '$') }) });
    const warn = async (p, name) => (await row(p, name).locator('.su-card-changed').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    const amount = async (p, name) => { const l = (await p.evaluate(k => window.__fake.dump()[k].links, salesDoc)).find(x => x.name === name); return l && l.parts[0].amount; };
    const show = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
    const amountBox = '[data-sf="sales-amount"][data-part="0"]';

    const p = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 390, height: 844, wait: 1200 });
    await p.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo, the head chef, opens the Northside order: Sales links counts the two changed cards', p, async () => {
      await L.waitFor(p, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 8000).catch(() => {});
      await show(p, su('sales-links'));
    });
    await P.check('The order page says Sales links (2): two dishes whose card changed after they were linked', async () =>
      (await p.locator(su('sales-links')).innerText()).replace(/\s+/g, ' ').trim() === 'Sales links (2)');

    await P.step('Bo opens Sales links: each changed card is said on its dish', p, async () => {
      await p.click(su('sales-links'));
      await p.locator('.su-sales-count').waitFor({ state: 'visible', timeout: 6000 });
      await show(p, '.su-sales-count');
    });
    await P.check('The count line says 2 with a changed card, and To link shows the two dishes', async () =>
      /^Nothing to link · 2 with a changed card · 1 linked · 1 left out$/.test(await L.txt(p, '.su-sales-count') || '') &&
      (await p.$$eval('.su-sales-link-row b', bs => bs.map(x => x.textContent))).join(' | ') === 'Steak Sandwich | 250g Rump');
    await P.check('Steak Sandwich: who changed the card and when, topside now 180 g, was 150 g, and Check this link with Change', async () =>
      /^Card changed by Bo on \w{3} \d{1,2} \w{3}\. Topside steak is now 180 g, was 150 g\. Check this link with Change\.$/.test(await warn(p, 'Steak Sandwich')));
    await P.check('250g Rump: the card is now 300 g, was 250 g, and the till name still says 250 g', async () =>
      /^Card changed by Bo on [^.]+\. Rump \(120 days grain-fed, QLD\) is now 300 g, was 250 g\. The till name still says 250 g\. Check this link with Change\.$/.test(await warn(p, '250g Rump')));
    await P.check('No guess: neither line names a supplier item or an amount to save, and there is no Update button', async () =>
      !/TOPSIDE|RUMP STEAK|counts|198|275/.test(await warn(p, 'Steak Sandwich') + await warn(p, '250g Rump')) && !await p.locator(su('sales-card-update')).count());

    await P.step('Bo reads the two dishes, each with its Change button', p, async () => {
      await show(p, '.su-sales-link-list');
    });

    await P.step('Bo taps Change on the Steak Sandwich: the saved 165 g, with the card now for reference', p, async () => {
      await row(p, 'Steak Sandwich').locator(su('sales-link')).click();
      await p.locator(amountBox).waitFor({ state: 'visible', timeout: 6000 });
      await show(p, '#su-sales-link-title');
    });
    await P.check('Change opens on the saved 165 g and shows the card now: Topside steak, 180 g', async () =>
      await p.inputValue(amountBox) === '165' && /Topside steak, 180 g/.test(await L.txt(p, '#su-sales-links') || ''));

    await P.step('Bo types 198 g (180 g plus the 10 % trim) and taps Save link', p, async () => {
      await p.fill(amountBox, '198');
      await p.click(su('sales-save-link'));
      await L.waitFor(p, () => /1 with a changed card/.test((document.querySelector('.su-sales-count') || {}).textContent || ''), null, 8000).catch(() => {});
      await show(p, '.su-sales-count');
    });
    await P.check('One save: the Steak Sandwich counts 198 g and leaves To link; the 250g Rump is still said', async () =>
      await amount(p, 'Steak Sandwich') === 198 && !await row(p, 'Steak Sandwich').count() &&
      /^Nothing to link · 1 with a changed card · 2 linked · 1 left out$/.test(await L.txt(p, '.su-sales-count') || '') && await row(p, '250g Rump').locator('.su-card-changed').count() === 1);
    await P.check('No sideways scroll and no page errors at 390 px', async () => !(await L.overflow(p)) && p.errors.length === 0);

    const sous = await L.open(b, '#/suppliers/' + sid, { who: 'sam', extra, width: 390, height: 844, wait: 1200 });
    await sous.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Sam, a sous chef, opens Sales links', sous, async () => {
      await L.waitFor(sous, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 8000).catch(() => {});
      await sous.click(su('sales-links'));
      await sous.locator('.su-sales-count').waitFor({ state: 'visible', timeout: 6000 });
      await show(sous, '.su-card-changed');
    });
    await P.check('Sam sees the same line, told to ask the head chef, with no Change', async () =>
      /Topside steak is now 180 g, was 150 g\. Ask the head chef to update it\.$/.test(await warn(sous, 'Steak Sandwich')) && !await sous.locator(su('sales-link')).count());

    const wide = await L.open(b, '#/suppliers/' + sid, { who: 'bo', extra, width: 1280, height: 800, wait: 1200 });
    await wide.locator('[data-sf="qty"]').first().waitFor({ state: 'visible', timeout: 15000 });
    await P.step('Bo on the office laptop (1280 px)', wide, async () => {
      await L.waitFor(wide, () => /Sales links \(2\)/.test(document.querySelector('[data-su="sales-links"]').textContent), null, 8000).catch(() => {});
      await wide.click(su('sales-links'));
      await wide.locator('.su-sales-count').waitFor({ state: 'visible', timeout: 6000 });
      await show(wide, '.su-sales-count');
    });
    await P.check('At 1280 px the line and Change fit, with no sideways scroll', async () =>
      await row(wide, 'Steak Sandwich').locator('.su-card-changed').isVisible().catch(() => false) &&
      await row(wide, 'Steak Sandwich').locator(su('sales-link')).isVisible().catch(() => false) && !(await L.overflow(wide)) && wide.errors.length === 0);
  }
};
