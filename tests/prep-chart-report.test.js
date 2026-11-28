// A chef can inspect the background matching report without reading it on ordinary Prep visits.
const L = require('./lib');
const { R, ok } = L.results();
const fs = require('node:fs');
const path = 'kitchens/' + L.PIN + '/analysis/prep-chart';
const region = '#ps-chart-results';
const reads = p => p.evaluate(key => __fake.reads.filter(x => x === key).length, path);
const report = { v: 1, day: L.ymd(new Date(L.NOW - 86400000)), at: L.NOW - 86400000, rows: [
  { id: '1', text: 'Cooked rice', section: 'Pans <i id="ps-unsafe-section">east</i>', done: true, status: 'matched', categories: ['Cooked rice and pasta <i id="ps-unsafe-category">rice</i>'] },
  { id: '2', text: 'Chicken', section: 'Pass', done: false, status: 'review', categories: ['Raw poultry', 'Cooked poultry'] },
  { id: '3', text: '<b id="ps-unsafe">Wash pans</b>', section: '', done: false, status: 'unmatched', categories: [] }
] };
async function waitText(p, words) {
  if (!await L.waitFor(p, args => (document.querySelector(args[0])?.textContent || '').includes(args[1]), [region, words], 8000)) throw new Error('Missing report text: ' + words);
}
(async () => {
  const browser = await L.start();
  const p = await L.open(browser, '#/admin', { admin: true, adminPage: 'prep-standards', extra: { [path]: report } });
  const toggle = p.locator('[data-ps="chart-toggle"]'), refresh = p.locator('[data-ps="chart-refresh"]');
  await toggle.waitFor({ state: 'visible' });
  ok(await reads(p) === 0 && await toggle.getAttribute('aria-expanded') === 'false', 'the Prep room opens without reading the matching report or requiring section setup');
  await toggle.click(); await waitText(p, 'Cooked rice');
  const words = await p.locator(region).innerText();
  ok(await reads(p) === 1 && ['Earlier prep list', 'Matched', 'Needs review', 'No match', 'Pans', 'Ticked', 'Open', 'Raw poultry', 'Cooked poultry'].every(v => words.includes(v)),
    'one document supplies the dated snapshot, match choices, section and completion state');
  ok(['<b id="ps-unsafe">', '<i id="ps-unsafe-section">', '<i id="ps-unsafe-category">'].every(v => words.includes(v)) &&
    !await p.locator('#ps-unsafe, #ps-unsafe-section, #ps-unsafe-category').count(), 'Prep text, section and chart category markup all render literally');
  await p.fill('#lv-q-ps-chart', 'Raw poultry');
  await L.waitFor(p, () => document.querySelectorAll('#ps-chart-results .lv-body li').length === 1, null, 8000);
  const filtered = await p.locator(region + ' .lv-body').innerText();
  ok(filtered.includes('Chicken') && !filtered.includes('Cooked rice') && await reads(p) === 1, 'search filters category names locally');
  await p.evaluate(key => { __fake.failReads = new RegExp(key + '$'); }, path);
  await refresh.click(); await waitText(p, 'Could not read');
  await p.evaluate(key => { __fake.failReads = null; __fake.server = { [key]: null }; }, path);
  await refresh.click(); await waitText(p, 'first matching report');
  await p.evaluate(key => { __fake.server[key] = { v: 1, day: LK_TIME.day(), at: LK_TIME.now() - 3 * 3600000, rows: [] }; }, path);
  await refresh.click(); await waitText(p, 'No prep lines');
  ok((await p.locator(region).innerText()).includes('Recent prep changes may be missing') && await reads(p) === 4, 'refresh distinguishes a failed read, missing publication, and a stale empty run');
  await toggle.click();
  ok(await toggle.getAttribute('aria-expanded') === 'false' && !await p.locator(region).isVisible(), 'closing clears the private report');
  await p.evaluate(() => { window.LK_PREP_CHART_ENABLED = false; });
  await L.adminTab(p, 'inbox'); await L.adminTab(p, 'prep-standards');
  ok(!await toggle.count() && await reads(p) === 4, 'venues without the matcher have no report or read');
  ok(!p.errors.length, 'admin report runs without browser errors: ' + p.errors.join(' | '));
  await p.context().close();
  for (const entry of [['bo', '#/prep'], ['sam', '#/chef']]) {
    const user = await L.open(browser, entry[1], { who: entry[0], extra: { [path]: report } });
    if (entry[0] === 'sam') {
      await user.locator('[data-p="c-group"][data-g="prep"]').click();
      await user.locator('.ps-manager').waitFor({ state: 'visible' });
    }
    ok(!await user.locator('.ps-chart').count() && !await reads(user), entry[0] + ' has no report or read');
    await user.context().close();
  }
  // Release one late server answer only after the original admin session has ended.
  const fake = fs.readFileSync(require.resolve('./fake/firebase-firestore.js'), 'utf8')
    .replace('export function getDocFromServer(ref) {', `export function getDocFromServer(ref) {
      if (ref.path.at(-1) === 'prep-chart' && !window.__finishChart) {
        return new Promise(resolve => { window.__finishChart = () => resolve(result(ref)); });
      }`);
  const late = await L.open(browser, '#/admin', { admin: true, adminPage: 'prep-standards', extra: { [path]: report }, fakeSDK: { 'firebase-firestore.js': fake } });
  await late.locator('[data-ps="chart-toggle"]').click();
  await L.waitFor(late, () => !!window.__finishChart);
  await late.evaluate(() => { LK_PREP.signOut(true); window.__finishChart(); });
  await L.waitFor(late, () => !LK_PREP.privateAccess());
  ok(!await late.locator('.ps-chart').count() && !(await late.locator('body').innerText()).includes('Cooked rice and pasta'), 'a late match response after sign-out cannot redisplay private Prep');
  await late.context().close();
  await browser.close(); L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
