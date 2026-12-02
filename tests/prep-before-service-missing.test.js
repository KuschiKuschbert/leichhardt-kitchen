// Before service, Not on today's prep first (3 Dec 2026, the smart book audit's C3): the section's minimums with no open
// line today come first, then the ones already open, each part A to Z, so a cook adds what is missing from the top. No
// new control (a filter cost a 52 px row on a 390 px phone), every minimum still shows, and nothing extra is read.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...p) => ['kitchens', L.PIN, ...p].join('/');
const day = L.ymd(new Date(L.NOW));
const sections = [{ id: 'larder', name: 'Larder', off: false }];
const standard = (name, aliases) => ({ sectionId: 'larder', name, aliases: aliases || [], minimum: 2, unit: 'tubs', instruction: 'Check the labelled date.', recipe: '', archived: false, v: 1, at: L.NOW - 60000, by: 'ann' });
const line = (text, done) => ({ text, station: 'Larder', qty: '1 tub', recipe: '', done: !!done, deleted: false, addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 120000,
  ...(done ? { doneBy: 'Bo', doneById: 'bo', doneAt: L.NOW - 60000 } : {}) });
function fixture(items) {
  const out = { [key('config', 'main')]: { ...L.seed()[key('config', 'main')], kitSecs: sections, prepStandardsEnabled: true },
    [key('prepStandards', 'onions')]: standard('Slice onions', ['onions']),
    [key('prepStandards', 'carrots')]: standard('Carrots'),
    [key('prepStandards', 'lemons')]: standard('Lemon wedges'),
    [key('prepStandards', 'apple')]: standard('Apple slaw') };
  Object.keys(items).forEach(id => { out[key('days', day, 'items', id)] = items[id]; });
  return out;
}
const init = { content: 'localStorage.setItem("lk.sec.bo", ' + JSON.stringify(JSON.stringify({ d: L.ymd(new Date(L.NOW)), sec: 'larder', name: 'Larder' })) + ');' };
const reference = '[data-p="ps-view"][data-v="reference"]';
const rows = p => p.evaluate(() => [...document.querySelectorAll('[data-ps-standard]')].map(e => e.getAttribute('data-ps-standard')).join(','));
const controls = p => p.evaluate(() => document.querySelectorAll('.ps-reference [data-p="lv-f"], .ps-reference .lv-sort').length);
const reads = p => p.evaluate(() => __fake.reads.length);
async function open(browser, items, width, height) {
  const p = await L.open(browser, '#/prep', { who: 'bo', width, height, extra: fixture(items), init });
  await p.click(reference);
  await L.waitFor(p, () => !!document.querySelector('.ps-reference [data-ps="add"]:enabled'), null, 8000);
  return p;
}

(async () => {
  const browser = await L.start();
  // apple and onions have open lines, carrots was ticked today, lemons is not on the list
  const today = { 'apple-open': line('Apple slaw'), 'onions-open': line('Onions'), 'carrots-done': line('Carrots', true) };
  for (const [width, height] of [[390, 844], [768, 900], [1280, 800], [1920, 1080]]) {
    const p = await open(browser, today, width, height);
    const firstRow = await p.evaluate(() => { window.scrollTo(0, 0); const e = document.querySelector('[data-ps-standard]'); return e ? Math.round(e.getBoundingClientRect().top) : null; });
    console.log(width + ': first row at y' + firstRow);
    const order = await rows(p);
    ok(order === 'carrots,lemons,apple,onions', width + ': not on today\'s prep first (a ticked one included), then the open ones, each A to Z (' + order + ')');
    ok(await controls(p) === 0, width + ': no filter or sort control added');
    const notes = await p.evaluate(() => [...document.querySelectorAll('[data-ps-standard]')].map(e => /Already on today’s prep/.test(e.textContent) ? 1 : 0).join(''));
    ok(notes === '0011', width + ': only the open ones, at the bottom, say Already on today\'s prep (' + notes + ')');
    ok(await p.locator('.ps-reference [data-ps="add"]:enabled').count() === 4, width + ': every minimum keeps its Add to prep');
    const before = await reads(p);
    await p.fill('.ps-reference .lv-q', 'o'); await p.press('.ps-reference .lv-q', 'Enter'); await L.settle(p, 300);
    ok(await rows(p) === 'carrots,lemons,onions' && await reads(p) === before, width + ': search keeps the order and reads nothing (' + await rows(p) + ')');
    ok(!(await L.overflow(p)) && p.errors.length === 0, width + ': no sideways scroll and no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // nothing on today's prep yet: plain A to Z, as before
  const p = await open(browser, {}, 390, 844);
  ok(await rows(p) === 'apple,carrots,lemons,onions', 'nothing open: the list is A to Z, as before (' + await rows(p) + ')');
  await p.context().close();

  await browser.close();
  L.report(R);
})().catch(e => { console.log(R.join('\n')); console.error(e); process.exit(1); });
