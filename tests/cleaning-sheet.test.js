// Use a spreadsheet in Cleaning's Repeat jobs (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md): download the
// list, change and add rows, bring it back, check what the book read, save the ticked rows. Synthetic built-in jobs and
// people in the Firebase stand-in.
const L = require('./lib'), schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const DAY = 86400000, OPEN = 253402178400000, CLOCK = Date.parse('2026-11-09T08:00:00Z');
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const source = schedule.drafts();
const id = code => 'clean-template-' + code;
function fixture() {
  return Object.fromEntries(source.map(t => [key('cleaningTasks', id(t.plan.template)), {
    ...t, sectionName: '', root: id(t.plan.template), prev: '', next: '', from: CLOCK - 30 * DAY, until: OPEN, at: CLOCK - 31 * DAY, by: 'sam'
  }]));
}
const csvLine = r => r.map(c => /[",\r\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(',');

(async () => {
  const b = await L.start(); let p;
  try {
    p = await L.open(b, '#/cleaning', { who: 'sam', clock: CLOCK, extra: fixture(), wait: 1000, width: 390, height: 844 });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'));
    await p.locator('[data-cln="setup"]').first().click();
    await L.waitFor(p, () => !!document.querySelector('[data-cln="sheet"]'));
    await p.click('[data-cln="sheet"]');
    await L.waitFor(p, () => !!document.querySelector('[data-cln="sheet-down"]'), null, 8000);
    ok(/Download your \d+ jobs/.test(await L.txt(p, '[data-cln="sheet-down"]')) && /Bring it back/.test(await L.txt(p, '.cln-sheet-file')), 'Use a spreadsheet opens Download your list and Bring it back');

    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-cln="sheet-down"]')]);
    const chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    const text = Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '');
    const lines = text.split(/\r\n/);
    ok(/^Job,Area,Section,Days,How to do it,Who,Checks,Book ref/.test(lines[0]) && lines.length === source.length + 1, 'the download is the list with plain headings, one row a job (' + lines.length + ' lines)');

    // change one job's days, add one, and two rows the book cannot read
    const first = lines[1].split(','), ovenId = first[first.length - 1];
    const changed = lines.slice();
    changed[1] = lines[1].replace(/,Every day,|,Mon, Tue, Wed, Thu, Fri, Sat, Sun,/, ',Mon,');
    const added = [csvLine(['Descale dishwasher', 'Dishwasher', 'Shared', 'Wed', '', '', '', '']), csvLine(['', 'Walk-in', 'Shared', 'Mon', '', '', '', '']), csvLine(['Clean ice machine', 'Ice machine', 'Shared', 'Fridays', '', '', '', ''])];
    const back = changed.concat(added).join('\r\n');
    await p.setInputFiles('input[data-cln-sheet="file"]', { name: 'cleaning-jobs.csv', mimeType: 'text/csv', buffer: Buffer.from(back) });
    await L.waitFor(p, () => !!document.querySelector('.cln-sheet-review'), null, 8000);
    const count = await L.txt(p, '.cln-sheet-count');
    ok(/1 new/.test(count) && /1 changed/.test(count) && /2 not read/.test(count), 'the check counts what the book read: ' + count);
    ok(/Row \d+: no job name/.test(await L.txt(p, '.cln-sheet-bad')) && /"fridays" is not a day/.test(await L.txt(p, '.cln-sheet-bad')), 'rows not read say the row and the reason');
    ok(/Days: was .*, now Mon/.test(await L.txt(p, '.cln-sheet-list')), 'a changed job says was and now');
    ok(await p.locator('.cln-template-item').count() === 0, 'the check takes the list\'s place');
    ok(/Save 2 changes/.test(await L.txt(p, '[data-cln="sheet-save"]')), 'Save names what it does');
    ok(await p.evaluate(() => LK_CLEANING.dirty()), 'an unsaved check holds the page like any unsaved edit');
    ok(!(await L.overflow(p)), 'no sideways scroll at 390 px');

    const before = await p.evaluate(() => Object.keys(__fake.dump()).filter(k => /cleaningTasks\//.test(k)).length);
    await p.click('[data-cln="sheet-save"]');
    await L.waitFor(p, () => !document.querySelector('.cln-sheet-review') && /saved from the spreadsheet/.test((document.querySelector('.cln-sheet-done') || {}).textContent || ''), null, 10000);
    const docs = await p.evaluate(() => __fake.dump());
    const tasks = Object.entries(docs).filter(([k]) => /cleaningTasks\//.test(k)).map(([k, v]) => Object.assign({ id: k.split('/').pop() }, v));
    const newJob = tasks.find(t => t.text === 'Descale dishwasher'), next = tasks.find(t => t.root === ovenId && t.prev);
    ok(tasks.length === before + 2, 'two jobs written: one new, one new version (' + (tasks.length - before) + ')');
    ok(newJob && newJob.shared && newJob.dows.join() === '3' && newJob.by === 'sam' && newJob.from <= CLOCK, 'the new job is saved by name, shared, on Wednesday, from today');
    ok(next && next.dows.join() === '1' && next.from > CLOCK, 'the changed job is a new version from tomorrow, on Monday');
    ok(/1 new job and 1 change saved from the spreadsheet\. Changes start tomorrow\./.test(await L.txt(p, '.cln-sheet-done')), 'after Save it says what was saved, by count, and when changes start');
    ok(!(await p.evaluate(() => LK_CLEANING.dirty())), 'nothing is held after Save');
    ok(!p.errors.length, 'no page errors ' + p.errors.join(' | '));
  } catch (e) { ok(false, String(e.stack || e).split('\n').slice(0, 3).join(' ')); }
  if (p) await p.context().close();
  await b.close(); L.report(R);
})().catch(e => { console.error(e.stack || e); process.exit(1); });
