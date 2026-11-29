// The Sunday planner can open a normal dated draft. Checking a suggestion must never write to Prep.
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const config = F.key(['config', 'main']);
const name = 'Count test steaks';
function fixtures() {
  const docs = F.fixture();
  docs[config].kitSecs = [{ id: 'grill', name: 'Grill' }, { id: 'old', name: 'Old section', off: true }];
  const standard = { sectionId: 'grill', name, aliases: ['Test steaks'], minimum: 4, unit: 'pieces', archived: false, recipe: 'test-steaks', v: 1 };
  docs[F.key(['prepStandards', 'test'])] = standard;
  docs[F.key(['prepStandards', 'archived'])] = Object.assign({}, standard, { archived: true });
  return docs;
}
async function plan(page, changes) {
  return page.evaluate(({ name, changes }) => {
    const planner = window.LK_PREP.supplier();
    return planner.prepForTomorrow(Object.assign({ name, sectionId: 'grill', amount: 6, unit: 'pieces', day: planner.prepTomorrow() }, changes));
  }, { name, changes });
}
async function checked(page, text) {
  return page.evaluate(text => Object.entries(window.__fake.dump()).filter(([path, row]) => /\/days\/[^/]+\/items\//.test(path) && row.text === text), text);
}
async function run(browser) {
  const admin = await L.open(browser, '#/suppliers/northside', { admin: true, extra: fixtures() });
  await L.waitFor(admin, () => !!window.LK_PREP?.supplier().owner(), null, 15000);
  const bridge = await admin.evaluate(async () => {
    const b = window.LK_PREP.supplier();
    return { sections: b.prepSections(), standards: await b.prepStandards('grill'), tomorrow: b.prepTomorrow() };
  });
  ok(bridge.sections.length === 1 && bridge.sections[0].id === 'grill', 'only configured active kitchen sections are offered');
  ok(bridge.standards.length === 1 && bridge.standards[0].name === name && bridge.standards[0].minimum === 4 &&
    bridge.standards[0].recipe === 'test-steaks', 'section choice reads the active standard and preserves its confirmed recipe link');
  ok(/day has changed/.test(await plan(admin, { day: '2000-01-01' })), 'stale service date refuses the suggestion');
  ok(/section/.test(await plan(admin, { sectionId: 'old' })), 'archived section cannot receive a draft');
  ok(/amount/.test(await plan(admin, { amount: 0 })), 'a zero top-up creates no task');
  ok(await plan(admin) === '', 'verified chef can review tomorrow in the normal Add sheet');
  await admin.locator('#p-qty').waitFor({ state: 'visible' });
  ok(await admin.inputValue('#p-text') === name && await admin.inputValue('#p-section') === 'Grill' &&
    await admin.inputValue('#p-qty') === '6 pieces', 'editable draft keeps the reviewed name, section and units');
  ok((await checked(admin, name)).length === 0, 'opening the draft writes nothing');
  await admin.fill('#p-qty', '5 pieces');
  await admin.click('.p-sheet .nb-addbtn');
  await L.waitFor(admin, text => Object.values(window.__fake.dump()).some(r => r.text === text && r.qty === '5 pieces'), name);
  const saved = await checked(admin, name);
  ok(saved.length === 1 && saved[0][0].includes('/days/' + bridge.tomorrow + '/') && saved[0][1].plan === bridge.tomorrow &&
    saved[0][1].station === 'Grill', 'the normal Add action writes the chef-edited quantity to tomorrow, once');
  ok(!Object.keys(saved[0][1]).some(k => /supplier|sales|forecast|onhand|minimum|sourceweek/i.test(k)), 'approved staff task carries ordinary prep fields');
  await admin.getByRole('link', { name: 'Back to Supplier order' }).click();
  await L.waitFor(admin, () => location.hash === '#/suppliers/northside');
  ok(await plan(admin) === '', 'the chef can return to the planner');
  await admin.locator('#p-text').waitFor({ state: 'visible' });
  await admin.click('.p-sheet .nb-addbtn');
  await L.waitFor(admin, () => document.body.textContent.includes('Planned for tomorrow: Count test steaks, 5 pieces.'));
  const kept = await checked(admin, name);
  ok(kept.length === 1 && kept[0][1].qty === '5 pieces', 'revisiting the original 6-piece suggestion preserves the chef’s existing 5-piece line');
  await admin.fill('#p-text', 'My unfinished prep');
  await admin.getByRole('link', { name: 'Back to Supplier order' }).click();
  await L.waitFor(admin, () => location.hash === '#/suppliers/northside');
  ok(/current work/.test(await plan(admin)), 'a subsequent suggestion preserves an unfinished edited prep line');
  ok(!admin.errors.length, 'planner handoff has no browser errors ' + admin.errors.join(' | '));
  await admin.context().close();
  // At 20:00 the six saved evening lines establish the kitchen's real night list. A sous chef
  // can add to it under the existing permission, although future-day Add remains admin-only.
  const night = fixtures(), evening = L.NOW + 6 * 3600000;
  night[F.key(['summary', 'learned'])] = { day: F.today, items: [], lists: { days: {}, dow: {}, usual: 20 * 60, n: 4 }, at: L.NOW };
  for (let i = 0; i < 6; i++) {
    night[F.key(['days', F.today, 'items', 'night' + i])] = { text: 'Test night job ' + i, qty: '1', station: 'Grill', addedBy: 'Sam',
      addedById: 'sam', addedAt: evening - (12 - i * 2) * 60000, done: false, deleted: false };
  }
  const sous = await L.open(browser, '#/prep', { who: 'sam', clock: evening, extra: night });
  await L.waitFor(sous, () => !!document.querySelector('.nb-tmr-n'));
  await sous.evaluate(() => { location.hash = '#/suppliers/northside'; });
  await L.waitFor(sous, () => !!document.querySelector('#supplier-root') && window.LK_PREP.supplier().read());
  ok(await plan(sous) === '', 'a chef with Add can review the suggestion once tonight’s real list is open');
  await sous.locator('#p-text').waitFor({ state: 'visible' });
  await L.waitFor(sous, day => window.__fake.reads.some(path => path.endsWith('/days/' + day + '/items')), bridge.tomorrow);
  await sous.click('.p-sheet .nb-addbtn');
  await L.waitFor(sous, text => Object.values(window.__fake.dump()).some(r => r.text === text && r.qty === '6 pieces'), name);
  const tonight = await checked(sous, name);
  ok(tonight.length === 1 && tonight[0][0].includes('/days/' + F.today + '/') && !tonight[0][1].plan, 'night list adds once to the ordinary tonight list that rolls to tomorrow');
  await sous.context().close();
  const staff = await L.open(browser, '#/prep', { who: 'ann', extra: fixtures() });
  const denied = await staff.evaluate(async () => {
    const b = window.LK_PREP.supplier();
    try { await b.prepStandards('grill'); return false; }
    catch (e) { return !b.prepSections().length && !!b.prepForTomorrow({}) && e.code === 'permission-denied'; }
  });
  ok(denied, 'ordinary staff cannot invoke the planning bridge');
  await staff.context().close();
}
(async () => {
  const browser = await L.start();
  try { await run(browser); } finally { await browser.close(); }
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
