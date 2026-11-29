// The private panel points to the supplier workspace. Exercise its real entry points and its own access checks.
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const salesDoc = F.key(['suppliersales', 'weekly']);
const sales = '#/suppliers/upload/sales/2026-08-02/2026-08-08';
const catalogue = '#/suppliers/upload/catalogue';
const summary = '#su-upload-report';
const salesButton = '[data-su="sales-import"]', catalogueButton = '[data-su="import"]';
const record = { v: 1, at: L.NOW, by: 'bo', links: [], report: {
  start: '2026-08-02', end: '2026-08-08', rows: [{ name: 'Test dinner', qty: 10 }]
} };
const go = (p, hash) => p.evaluate(h => { location.hash = h; }, hash);
const focused = (p, selector) => L.waitFor(p, q => document.activeElement.matches(q), selector, 10000);
const reads = p => p.evaluate(k => __fake.reads.filter(r => r === k).length, salesDoc);

async function tasks(browser) {
  const p = await L.open(browser, '#/chef', { who: 'bo', extra: F.fixture() });
  let choosers = 0;
  p.on('filechooser', () => choosers++);
  try {
    await go(p, catalogue);
    await focused(p, catalogueButton);
    ok(!choosers && await p.locator(catalogueButton).isVisible(), 'catalogue entry focuses the native file action before any chooser opens');
    const [picker] = await Promise.all([p.waitForEvent('filechooser'), p.click(catalogueButton)]);
    ok((await picker.element().getAttribute('accept')).includes('json'), 'a tap opens the existing catalogue chooser');
    await p.click('.wtop [data-act="back"]');
    await p.waitForURL('**/#/chef');
    await go(p, sales);
    await focused(p, salesButton);
    ok(choosers === 1 && /No sales report/.test(await p.innerText(summary)), 'sales entry focuses the existing import control and distinguishes an empty report');
    await p.click('[data-su="manage"]');
    // Return to the panel with the browser Back button while the supplier workspace is showing its other tab.
    await p.goBack();
    await p.waitForURL('**/#/chef');
    // Another person published while this chef was away.
    await p.evaluate(({ key, value }) => __fake.write(key, value), { key: salesDoc, value: record });
    const before = await reads(p);
    await go(p, sales);
    await focused(p, salesButton);
    ok(await reads(p) > before && /received for this week/i.test(await p.innerText(summary)), 'returning to sales reads and identifies the newly received trading week');
    await p.click('.wtop [data-act="back"]');
    await p.waitForURL('**/#/chef');
    await p.evaluate(() => { __fake.failReads = /\/suppliersales\/weekly$/; });
    await go(p, sales);
    await focused(p, '#su-sales-status');
    ok(/could not check/i.test(await p.innerText(summary)) && !/received|No sales report/i.test(await p.innerText(summary)),
      'a failed recheck does not show the previous report as current or missing');
    await p.evaluate(() => { __fake.failReads = null; });
    await p.click('[data-su="sales-refresh"]');
    await L.waitFor(p, id => /received for this week/i.test(document.querySelector(id)?.textContent), summary);
    ok(!p.errors.length, 'head chef destinations have no page errors ' + p.errors.join(' | '));
  } finally { await p.context().close(); }
}

async function access(browser) {
  const sous = await L.open(browser, sales, { who: 'sam', extra: F.fixture() });
  try {
    await focused(sous, summary);
    ok(/handoff/i.test(await sous.innerText(summary)) && /head chef or admin/i.test(await sous.innerText(summary)) &&
      !await sous.locator(salesButton + ', [data-sf="sales-file"]').count(), 'sous chef receives a focused, read-only handoff for the requested week');
    await go(sous, catalogue);
    await sous.getByText('Head chef access needed').waitFor();
    ok(!await sous.locator(catalogueButton).count(), 'direct catalogue link enforces its publishing permission');
  } finally { await sous.context().close(); }
  const off = await L.open(browser, sales, { who: 'bo', extra: F.fixture(), init: () =>
    Object.defineProperty(window, 'LK_SUPPLIER_SALES_ENABLED', { get: () => false, set() {} }) });
  try {
    await off.getByText('Sales imports are off for this kitchen.').waitFor();
    ok(!await reads(off) && !await off.evaluate(() => !!window.LK_SUP), 'pilot-off direct sales route avoids private sales reads and workspace downloads');
  } finally { await off.context().close(); }
  const p = await L.open(browser, '#/admin', { who: 'ann', deviceMode: 'shared', ownerGoogle: false,
    extra: F.fixture({ [F.key(['config', 'platform'])]: { id: 'ann' } }), init: () => {
      window.__fakePlatform = { email: 'platform@test.local', id: 'ann' };
      window.__fakeGoogleUser = { uid: 'google-plat', email: 'platform@test.local', emailVerified: true, isAnonymous: false, authTime: Math.floor(Date.now() / 1000) };
    } });
  try {
    await p.click('[data-p="signin"]');
    await L.waitFor(p, () => LK_PREP.ownerHere() && LK_PREP.state.level === 'owner');
    const principal = await p.evaluate(k => __fake.dump()[k], F.key(['adminDevices', 'anon-test']));
    await go(p, sales);
    await focused(p, salesButton);
    ok(principal.googleUid === 'google-plat' && principal.by === 'ann', 'matched platform admin with a staff profile can import on their own operational device grant');
    const [picker] = await Promise.all([p.waitForEvent('filechooser'), p.click(salesButton)]);
    await picker.setFiles({ name: 'test.csv', mimeType: 'text/csv', buffer: Buffer.from('Product Name,Quantity\r\nTest steak,3\r\n') });
    await p.fill('[data-sf="sales-start"]', record.report.start);
    await p.fill('[data-sf="sales-end"]', record.report.end);
    await p.check('[data-sf="sales-venue"]');
    await p.click('[data-su="sales-save"]');
    await L.waitFor(p, k => !!__fake.dump()[k], salesDoc);
    ok(await p.evaluate(k => __fake.dump()[k].by === 'ann', salesDoc), 'published report credits the verified admin’s signed-in staff profile');
    await go(p, '#/admin');
    await L.notYou(p);
    ok(!await p.evaluate(() => LK_PREP.ownerHere() || LK_PREP.supplier().edit()), 'signing out on a shared device immediately drops its supplier publishing privilege');
  } finally { await p.context().close(); }
}

(async () => {
  const browser = await L.start();
  try { await tasks(browser); await access(browser); }
  finally { await browser.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
