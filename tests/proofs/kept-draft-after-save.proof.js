// Proof (14 Dec 2026): Ann saves a recipe on a slow signal and goes to the card before the save is answered. Leaving the
// form kept her changes as a draft. Once the save lands, that draft goes and the slip says it was saved: reopening the
// form offers no "Changes not saved yet". A change she made after Save is still kept, and the slip says so.
// cd tests && npm run prove -- kept-draft-after-save
const ing = (name, x) => Object.assign({ q: '1 kg', name }, x || {});
const RICE = { id: 'zz-rice', no: '901', kind: 'batch', forLine: 'Batch', name: 'Zz Test Rice', yield: '5 kg', ingredients: [ing('Long grain rice'), ing('Water')] };
const P0 = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
function extra(L) {
  const k = p => ['kitchens', L.PIN].concat(p).join('/');
  return {
    [k(['config', 'main'])]: { people: [P0('sam', 'Sam', 'sous'), P0('ann', 'Ann', 'head'), P0('bo', 'Bo', 'staff')], headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], showBadges: true },
    [k(['book', 'index'])]: { r: { 'zz-rice': 1 } },
    [k(['recipes', 'zz-rice'])]: { r: RICE, v: 1, upd: L.NOW - 3600000, by: 'ann', src: 'new', base: '', removed: false }
  };
}
const slip = p => p.evaluate(() => { const t = document.querySelector('.mg-toasts .p-toast'); return t ? t.textContent : ''; });
const kept = p => p.evaluate(() => JSON.parse(localStorage.getItem('lk.mg.draft.zz-rice') || 'null'));
const stored = (p, L) => p.evaluate(k => window.__fake.dump()[k], ['kitchens', L.PIN, 'recipes', 'zz-rice'].join('/'));
// Ann ticks No allergens on the rice and taps Save with no signal; the write is in the kitchen, the answer is held back
async function slowSave(P, p, L) {
  await p.evaluate(() => { location.hash = '#/manage/r/zz-rice'; });
  await L.waitFor(p, () => !!document.getElementById('mg-name'), null, 6000);
  await L.openRow(p, 0);
  await p.click('[data-mg="none"][data-i="0"]'); await L.settle(p, 200);
  await p.evaluate(() => { window.__fake.mode = 'hold'; });
  await p.click('[data-mg="save"]');
  await L.waitFor(p, k => { const s = window.__fake.dump()[k]; return !!(s && s.v === 2); }, ['kitchens', L.PIN, 'recipes', 'zz-rice'].join('/'), 8000);
}
module.exports = {
  title: 'A save that lands after the form was left leaves no stale draft behind',
  asked: 'When a recipe save lands after the chef left the form, the draft kept on leaving goes, so reopening the recipe offers no old changes. A change made after Save stays kept.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/recipes', { who: 'ann', extra: extra(L), wait: 1500 });
    await L.waitFor(p, () => !!(window.LK_RX && window.LK_RX.syncedAt() && window.LK_APP && window.LK_APP.byId('zz-rice')), null, 8000);
    await P.step('Slow signal: Ann ticks No allergens on the rice, taps Save and goes straight to the card. The slip says her changes are kept', p, async () => {
      await slowSave(P, p, L);
      await p.evaluate(() => { location.hash = '#/r/zz-rice'; });
      await L.waitFor(p, () => /kept as a draft/.test((document.querySelector('.mg-toasts .p-toast') || {}).textContent || ''), null, 3000).catch(() => false);
    });
    await P.step('The answer comes: the slip now says the recipe was saved', p, async () => {
      await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
      await L.waitFor(p, () => { const x = (document.getElementById('r-allergens') || {}).textContent || ''; return /Water/.test(x) && !/Long grain rice/.test(x); }, null, 4000).catch(() => false);
      await L.waitFor(p, () => /Saved Zz Test Rice/.test((document.querySelector('.mg-toasts .p-toast') || {}).textContent || ''), null, 2000).catch(() => false);
    });
    await P.check('Once the save lands, the slip says "Saved Zz Test Rice. Version 2.", not that changes are kept', async () => { const t = await slip(p); return /Saved Zz Test Rice\. Version 2\./.test(t) && !/kept as a draft/.test(t); });
    await P.check('No draft of the saved changes is left on this phone', async () => !(await kept(p)));
    await P.step('Ann opens the recipe form again: no "Changes not saved yet" box, the form is the saved version', p, async () => {
      await p.evaluate(() => { location.hash = '#/manage/r/zz-rice'; });
      await L.waitFor(p, () => !!document.getElementById('mg-name'), null, 6000);
      await L.settle(p, 300);
    });
    await P.check('Reopening offers no kept changes', async () => !(await p.$('.mg-kept')));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/recipes', { who: 'ann', extra: extra(L), wait: 1500 });
    await L.waitFor(p, () => !!(window.LK_RX && window.LK_RX.syncedAt() && window.LK_APP && window.LK_APP.byId('zz-rice')), null, 8000);
    await P.step('Slow signal again: Ann taps Save, then changes the yield to 6 kg before the answer, and goes to the card', p, async () => {
      await slowSave(P, p, L);
      await L.reveal(p, '#mg-yield'); await p.fill('#mg-yield', '6 kg'); await L.settle(p, 600);
      await p.evaluate(() => { location.hash = '#/r/zz-rice'; });
      await L.settle(p, 300);
    });
    await P.step('The answer comes: the slip says it was saved and the later change is kept', p, async () => {
      await p.evaluate(() => { window.__fake.mode = 'ok'; window.__fake.release(); });
      await L.waitFor(p, () => /Saved Zz Test Rice/.test((document.querySelector('.mg-toasts .p-toast') || {}).textContent || ''), null, 4000).catch(() => false);
    });
    await P.check('The slip says Version 2 was saved and the later changes are kept as a draft', async () => { const t = await slip(p); return /Saved Zz Test Rice\. Version 2\./.test(t) && /later changes are kept as a draft/.test(t); });
    await P.check('The 6 kg yield is still kept on this phone', async () => { const d = await kept(p); return !!(d && d.e.d.yield === '6 kg'); });
    await P.step('Ann opens the form, taps Keep editing them and Save: version 3, no "Changed on another device"', p, async () => {
      await p.evaluate(() => { location.hash = '#/manage/r/zz-rice'; });
      await L.waitFor(p, () => !!document.querySelector('.mg-kept'), null, 6000).catch(() => false);
      if (await p.$('.mg-kept')) { await p.click('[data-mg="kept-use"]'); await L.settle(p, 200); await p.click('[data-mg="save"]'); }
      await L.waitFor(p, k => { const s = window.__fake.dump()[k]; return !!(s && s.v >= 3 && s.r.yield === '6 kg'); }, ['kitchens', L.PIN, 'recipes', 'zz-rice'].join('/'), 6000).catch(() => false);
      await L.settle(p, 300);
    });
    // the save is version 3; a GN pan the book then draws for it links to it as one more version
    await P.check('Her save goes in as version 3 or later, with the 6 kg yield and No allergens on the rice, and no clash', async () => {
      const s = await stored(p, L);
      return !!(s && s.v >= 3 && s.r.yield === '6 kg' && s.r.ingredients[0].none === true) && !(await p.evaluate(() => /Changed on another device/.test(document.body.textContent)));
    });
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
