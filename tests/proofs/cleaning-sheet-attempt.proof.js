// Proof (15 Dec 2026): on Use a spreadsheet, a row whose answer was lost keeps it to itself (the second session's
// review). Synthetic data: the built-in cleaning jobs in the stand-in, two new rows, the first answer lost.
// cd tests && npm run prove -- cleaning-sheet-attempt --old origin/main
const schedule = require('../../js/cleaning-schedule');
module.exports = {
  title: 'Cleaning: Use a spreadsheet keeps each row\'s save to that row',
  asked: 'Keep going until everything open is fixed and retested. The reviewer found a spreadsheet row marked Saved that was never written.',
  async run(P) {
    const { L, b } = P;
    const DAY = 86400000, OPEN = 253402178400000, CLOCK = Date.parse('2026-11-09T08:00:00Z');
    const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
    const extra = Object.fromEntries(schedule.drafts().map(t => [key('cleaningTasks', 'clean-template-' + t.plan.template), {
      ...t, sectionName: '', root: 'clean-template-' + t.plan.template, prev: '', next: '', from: CLOCK - 30 * DAY, until: OPEN, at: CLOCK - 31 * DAY, by: 'sam' }]));
    const csv = r => r.join(',');
    const p = await L.open(b, '#/cleaning', { who: 'sam', clock: CLOCK, extra, wait: 1000, width: 390, height: 844 });
    await L.waitFor(p, () => !!document.querySelector('.cln-page') && !document.querySelector('.cln-loading'));
    await p.locator('[data-cln="setup"]').first().click();
    await L.waitFor(p, () => !!document.querySelector('[data-cln="sheet"]'));
    await p.click('[data-cln="sheet"]');
    await L.waitFor(p, () => !!document.querySelector('[data-cln="sheet-down"]'), null, 8000);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-cln="sheet-down"]')]);
    const chunks = []; for await (const c of await dl.createReadStream()) chunks.push(c);
    const lines = Buffer.concat(chunks).toString('utf8').replace(/^﻿/, '').split(/\r\n/);
    const back = lines.concat([csv(['Descale dishwasher', 'Dishwasher', 'Shared', 'Wed', '', '', '', '']), csv(['Clean ice machine', 'Ice machine', 'Shared', 'Fri', '', '', '', ''])]).join('\r\n');
    await p.setInputFiles('input[data-cln-sheet="file"]', { name: 'cleaning-jobs.csv', mimeType: 'text/csv', buffer: Buffer.from(back) });
    await L.waitFor(p, () => !!document.querySelector('.cln-sheet-review'), null, 8000);
    await p.evaluate(() => {
      const fs = LK_PREP.book().fs(), real = fs.writeBatch;
      fs.writeBatch = function () {
        const batch = real.apply(fs, arguments), set = batch.set, commit = batch.commit; let cleaning = false;
        batch.set = function (ref) { const path = Array.isArray(ref.path) ? ref.path.join('/') : ref.path; if (/\/cleaningTasks\//.test(path)) cleaning = true; return set.apply(batch, arguments); };
        batch.commit = function () { return commit.apply(batch, arguments).then(value => { if (cleaning) { fs.writeBatch = real; throw { code: 'unavailable' }; } return value; }); };
        return batch;
      };
    });
    const jobs = text => p.evaluate(t => Object.entries(__fake.dump()).filter(([k, v]) => /cleaningTasks\//.test(k) && v.text === t).length, text);
    await p.click('[data-cln="sheet-save"]');
    await L.waitFor(p, () => /Not saved/.test(document.body.textContent) && !document.querySelector('[data-cln="sheet-save"][disabled]'), null, 10000).catch(() => {});
    await L.settle(p, 300);
    await p.locator('.cln-sheet-list').first().scrollIntoViewIfNeeded().catch(() => {});
    await P.step('Sam saves two new rows. The signal drops the answer for Descale dishwasher', p);
    await P.check('Clean ice machine is really saved, once', async () => await jobs('Clean ice machine') === 1);
    await p.click('[data-cln="sheet-save"]').catch(() => {});
    await L.waitFor(p, () => !document.querySelector('.cln-sheet-review'), null, 10000).catch(() => {});
    await L.settle(p, 300);
    await P.step('Sam taps Save again', p);
    await P.check('Descale dishwasher is on the list once, not twice', async () => await jobs('Descale dishwasher') === 1);
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
