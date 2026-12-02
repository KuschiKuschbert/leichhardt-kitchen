// A signed-in panel, its existing file owners, and the person's saved weekly reminder.
const L = require('./lib');
const F = require('./supplier-fixtures');
const { R, ok } = L.results();
const sales = F.key(['suppliersales', 'weekly']);
const preference = id => F.key(['salesreminders', id]);
const toggle = '[data-p="uploads-toggle"]';
const reminder = '[data-p="uploads-reminder"]';
const cue = '[data-p="uploads-due"]';
const back = '.wtop [data-act="back"]';
const enabled = '[data-k="uploads-enabled"]', day = '[data-k="uploads-day"]', time = '[data-k="uploads-time"]';
const save = '[data-p="uploads-save"]';
const job = name => '[data-p="uploads-job"][data-v="' + name + '"]';
const today = new Date(L.NOW + 10 * 3600000).getUTCDay();
const dateAgo = days => new Date(L.NOW - days * 86400000 + 10 * 3600000).toISOString().slice(0, 10);
const first = dateAgo(today + 7), last = dateAgo(today + 1);
const old = {
  v: 4, at: L.NOW, by: 'bo', links: [],
  report: { start: dateAgo(today + 14), end: dateAgo(today + 8), rows: [{ name: 'Test meal', qty: 8 }] }
};
const saved = (id, extra) => ({ v: 1, by: id, day: 0, minute: 540, enabled: true, ...extra });
function fixture(extra) {
  const data = F.fixture({ [sales]: old, ...extra });
  const kit = data[F.key(['config', 'main'])];
  kit.kitShifts = [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }];
  kit.kitSecs = [{ id: 'grill', name: 'Grill' }];
  return data;
}
function panel(browser, role, extra, options) {
  return L.open(browser, role === 'admin' ? '#/admin' : '#/chef', {
    who: role === 'sous' ? 'sam' : role === 'staff' ? 'ann' : 'bo',
    admin: role === 'admin', adminPage: '', dashIntro: true, touch: true,
    extra: fixture(extra), ...options
  });
}
async function openKitchen(p, role) {
  const action = role === 'admin' ? 'a-group' : 'c-group';
  await p.locator('[data-p="' + action + '"][data-g="kitchen"]').click();
  if (role === 'admin' && !await p.locator(toggle).isVisible())
    await p.locator('[data-p="a-tab"][data-t="kitchen-home"]').click();
  await p.locator(toggle).waitFor();
}
async function openJobs(p, role) {
  await openKitchen(p, role);
  const button = p.locator(toggle);
  if (await button.getAttribute('aria-expanded') !== 'true') await button.click();
}
async function find(p, query) {
  await p.locator('.a-find:visible').first().click();
  await p.fill('#fd-q', query);
  return p.locator('#fd-list');
}
async function restoredFind(p, query, name) {
  await L.waitFor(p, ([q, label]) => document.querySelector('#fd-q')?.value === q &&
    document.activeElement.closest('#fd-list') && document.activeElement.textContent.includes(label), [query, name]);
}
async function chooser(p, button) {
  const [selected] = await Promise.all([p.waitForEvent('filechooser'), p.locator(button).click()]);
  return selected;
}
const fullRead = (p, key) => p.evaluate(k => __fake.reads.filter(path => path === k).length, key);
async function head(browser) {
  const p = await panel(browser, 'head', { [preference('sam')]: saved('sam') });
  try {
    await p.locator('.chef-panel').waitFor();
    ok(!await p.locator(cue).count() && !await fullRead(p, sales) && !await fullRead(p, preference('sam')),
      'another chef’s schedule cannot trigger the head chef cue or a sales read');
    await openKitchen(p, 'head');
    for (const [width, height] of [[390, 844], [768, 1024], [1280, 800], [1920, 1080]]) {
      await p.setViewportSize({ width, height });
      const b = p.locator(toggle);
      const box = await b.boundingBox();
      ok(box && box.height >= 43.9 && !await L.overflow(p), width + ' px: closed File uploads control fits the five-room panel');
      await b.click();
      ok(await p.locator(job('sales')).isVisible() && !await p.locator(job('roster')).count() &&
        await p.locator(job('catalogue')).isVisible() && !await L.overflow(p), width + ' px: head chef can browse sales and catalogue');
      await b.click();
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await p.locator(toggle).click();
    await p.click('[data-p="uploads-other"]');
    const help = await p.locator('#up-help').innerText();
    ok(/Drawing studio/.test(help) && !/Guide pages/.test(help), 'head chef can locate drawing attachments from the directory');
    await p.locator(reminder).click();
    await p.locator(enabled).waitFor();
    ok(!await p.locator(enabled).isChecked(), 'new schedule starts off');
    await p.locator(enabled).check();
    await L.pick(p, day, String(today));
    await p.fill(time, '09:17');
    await p.evaluate(() => { __fake.deny = /\/salesreminders\//; });
    await p.locator(save).click();
    await L.waitFor(p, k => __fake.writes.some(batch => batch.some(w => w.path === k)), preference('bo'));
    await L.waitFor(p, s => !!document.querySelector(s + ':not(:disabled)'), save);
    ok(!await p.evaluate(k => !!__fake.dump()[k], preference('bo')) && await p.inputValue(time) === '09:17' &&
      await p.locator(enabled).isChecked(), 'a refused save keeps the edited settings available to retry');
    await p.evaluate(() => { __fake.deny = null; });
    await p.locator(time).press('Enter');
    await L.waitFor(p, k => __fake.dump()[k]?.minute === 557, preference('bo'));
    const doc = await p.evaluate(k => __fake.dump()[k], preference('bo'));
    ok(doc.by === 'bo' && doc.enabled && doc.day === today && doc.minute === 557,
      'saving the personal Queensland day and time writes only the head chef’s preference');
    await p.reload({ waitUntil: 'load' });
    await p.locator('[data-p="c-group"][data-g="today"]').click();
    await p.locator(cue).waitFor();
    ok(await p.locator(cue).count() === 1, 'reloaded preference shows one due cue even though the old report was recently edited');
    await p.locator(cue).click();
    const importSales = '[data-su="sales-import"]';
    await L.waitFor(p, s => document.activeElement.matches(s), importSales);
    await p.locator(back).click();
    await L.waitFor(p, s => document.activeElement.matches(s), cue);
    ok(await p.locator(cue).count() === 1, 'returning before publication focuses the still-due action');
    await p.keyboard.press('Enter');
    const input = await chooser(p, importSales);
    // Complete the real importer in the stand-in. Only confirmation of the correct period should clear the cue.
    await input.setFiles({ name: 'test-week.csv', mimeType: 'text/csv',
      buffer: Buffer.from('Product Name,Quantity\r\nTest meal,12\r\n') });
    await p.fill('[data-sf="sales-start"]', first);
    await p.fill('[data-sf="sales-end"]', last);
    await p.locator('[data-sf="sales-venue"]').check();
    await p.click('[data-su="sales-save"]');
    await L.waitFor(p, ({key, end}) => __fake.dump()[key]?.report?.end === end, { key: sales, end: last });
    await p.goBack();
    await p.locator('.chef-panel').waitFor();
    await L.settle(p, 350);
    ok(!await p.locator(cue).count(), 'publishing the expected seven days clears the reminder on return');
    ok(!p.errors.length, 'head chef browser journey has no page errors: ' + p.errors.join(', '));
  } finally { await p.context().close(); }
}

async function admin(browser) {
  const p = await panel(browser, 'admin', { [preference('bo')]: saved('bo') });
  try {
    await p.locator(cue).waitFor();
    ok(await p.evaluate(() => LK_PREP.state.atab === 'inbox'), 'admin sees the due cue in Inbox on first entry');
    // a Venue tab other than Overview (Suppliers & pars until 2 Dec 2026, when it began to open the catalogue itself)
    await L.adminTab(p, 'cutoffs');
    const results = await find(p, 'upload');
    ok(/File uploads/.test(await results.innerText()) && /Weekly roster/.test(await results.innerText()),
      'Admin Find includes the directory and the Humanforce file job');
    await p.press('#fd-q', 'Enter');
    await p.locator(job('roster')).waitFor();
    ok(await p.evaluate(() => LK_PREP.state.atab === 'kitchen-home') &&
      await p.locator(toggle).getAttribute('aria-expanded') === 'true', 'Find reopens Kitchen Overview even after a different Kitchen tab');
    await p.goBack();
    await restoredFind(p, 'upload', 'File uploads');
    ok(await p.evaluate(() => LK_PREP.state.atab === 'cutoffs'), 'Back from the local File uploads directory restores Find on its original Admin page');
    await p.keyboard.press('Enter');
    await p.click('[data-p="uploads-other"]');
    const help = await p.locator('#up-help').innerText();
    ok(/Add a guide/.test(help) && /Drawing studio/.test(help), 'admin can locate guide pages and drawing attachments in their owning editors');
    await p.locator(job('roster')).click();
    const rosterFile = await chooser(p, '[data-p="tm-roster-choose"]');
    ok(/csv/.test(await rosterFile.element().getAttribute('accept')) &&
      await p.evaluate(() => LK_PREP.state.atab === 'plan' && location.hash === '#/admin'),
      'roster reaches the native CSV chooser inside the authorised Admin planner');
    await p.locator(back).click();
    await L.waitFor(p, s => document.activeElement.matches(s), job('roster'));
    ok(await p.evaluate(() => LK_PREP.state.atab === 'kitchen-home'), 'Back from the roster chooser focuses the roster row in Kitchen Overview');
    await L.adminTab(p, 'plan');
    const catalogue = await find(p, 'catalogue');
    await catalogue.getByRole('button', { name: /Supplier catalogue/i }).click();
    const json = await chooser(p, '[data-su="import"]');
    ok(/json/.test(await json.element().getAttribute('accept')), 'catalogue result opens its existing JSON chooser');
    await p.goBack();
    await restoredFind(p, 'catalogue', 'Supplier catalogue');
    ok(await p.evaluate(() => LK_PREP.state.atab === 'plan'), 'Back restores the original Find result, query, focus and Admin page');
  } finally { await p.context().close(); }
}

async function otherRoles(browser) {
  const p = await panel(browser, 'sous', { [preference('sam')]: saved('sam') });
  try {
    await p.locator(cue).waitFor();
    await p.locator(cue).click();
    await p.locator('[data-su="sales-links"]').waitFor();
    await L.waitFor(p, () => document.activeElement.id === 'su-upload-report');
    ok(!await p.locator('[data-su="sales-import"], [data-su="sales-save"]').count() &&
      /Give the export to the head chef or admin/i.test(await L.txt(p, '#su-upload-report')), 'sous due action focuses the handoff and identifies who can publish');
    await p.goBack();
    await p.locator(cue).waitFor();
    const r = await find(p, 'upload');
    ok(/Weekly sales handoff/i.test(await r.innerText()) && !/roster|catalogue/i.test(await r.innerText()),
      'sous Find offers a handoff and hides the restricted file actions');
    await p.fill('#fd-q', 'reminder');
    for (const backMode of ['app', 'browser']) {
      await r.getByRole('button', { name: /My sales reminder/ }).click();
      await p.locator(enabled).waitFor();
      if (backMode === 'app') await p.locator(back).click();
      else await p.goBack();
      await restoredFind(p, 'reminder', 'My sales reminder');
      ok(await p.evaluate(() => LK_PREP.state.ctab === 'dashboard'), backMode + ' Back restores the reminder search in the original Dashboard');
    }
    await p.keyboard.press('Escape');
    await openJobs(p, 'sous');
    await p.click(reminder);
    await p.locator(enabled).uncheck();
    await p.click(save);
    await L.waitFor(p, k => __fake.dump()[k]?.enabled === false, preference('sam'));
    ok(!await p.evaluate(k => !!__fake.dump()[k], preference('bo')), 'sous chef can disable only their own reminder');
    await p.evaluate(k => {
      const cfg = __fake.dump()[k];
      __fake.write(k, { ...cfg, sousIds: [] });
    }, F.key(['config', 'main']));
    await L.waitFor(p, () => /Only head chefs and sous chefs can open this panel/.test(document.querySelector('#prep-root').textContent));
    ok(!await p.locator([cue, reminder, toggle, enabled].join(', ')).count(), 'revoking chef access clears the private editor and cue');
  } finally { await p.context().close(); }
  const staff = await panel(browser, 'staff', { [preference('bo')]: saved('bo') });
  try {
    ok(!await staff.locator(toggle + ', ' + cue).count() && !await fullRead(staff, sales) &&
      !await fullRead(staff, preference('ann')), 'staff outside the private panels see no file controls and incur no reminder reads');
  } finally { await staff.context().close(); }
}

async function statusCases(browser) {
  const future = await panel(browser, 'head', { [preference('bo')]: saved('bo', { day: today, minute: 23 * 60 }) });
  try {
    await future.locator('.chef-panel').waitFor();
    ok(!await future.locator(cue).count() && !await fullRead(future, sales), 'an upcoming schedule does not fetch the report');
  } finally { await future.context().close(); }
  const unavailable = await panel(browser, 'head', { [preference('bo')]: saved('bo') }, {
    failReads: '/suppliersales/weekly$', settings: { text: 'xlarge' }
  });
  try {
    await openJobs(unavailable, 'head');
    await unavailable.locator(job('sales')).getByText('Status unavailable').waitFor();
    ok(!await unavailable.locator(cue).count() && !await L.overflow(unavailable),
      'an unavailable report has a distinct status that fits the phone at extra-large text');
    await unavailable.evaluate(() => { __fake.failReads = null; });
    await unavailable.click('[data-p="uploads-check"]');
    await unavailable.locator(job('sales')).getByText('Due', { exact: true }).waitFor();
    ok(!await unavailable.locator('[data-p="uploads-check"]').count(), 'retrying the status checks the report and resolves the unknown state');
  } finally { await unavailable.context().close(); }
  const off = await panel(browser, 'admin', {}, { init: () =>
    Object.defineProperty(window, 'LK_SUPPLIER_SALES_ENABLED', { get: () => false, set() {} }) });
  try {
    await openJobs(off, 'admin');
    ok(!await off.locator(job('sales') + ', ' + reminder).count() && await off.locator(job('roster')).isVisible() &&
      !await fullRead(off, preference('bo')) && !await fullRead(off, sales), 'pilot-off venue retains its roster and does not offer or read sales reminders');
  } finally { await off.context().close(); }
}

(async () => {
  const browser = await L.start();
  try {
    await head(browser);
    await admin(browser);
    await otherRoles(browser);
    await statusCases(browser);
  } finally { await browser.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
