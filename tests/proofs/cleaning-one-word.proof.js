// Proof (15 Dec 2026): one word on Cleaning (chef first, plain words, docs/chef-first.md). A chef's Cleaning said
// "groups" for its lists and "sections" for the kitchen's sections. The search now says what it found and "Show the
// whole list"; Repeat tasks' picker says Show and Every job; loading the section jobs says the cleaning list has its
// own section names, and a Pack down is tied "while all of its jobs" are in one section.
// cd tests && npm run prove -- cleaning-one-word
const schedule = require('../../js/cleaning-schedule');
const MON = Date.parse('2026-11-30T04:00:00Z');   // Monday 30 November 2026, 14:00 in the kitchen
const OPEN = 253402178400000, DAY = 86400000;
const all = () => schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
function extra(L, codes) {
  const k = (...p) => ['kitchens', L.PIN, ...p].join('/'), out = {};
  out[k('config', 'main')] = { ...L.seed()[k('config', 'main')], kitSecs: [{ id: 'grill', name: 'Grill' }, { id: 'pans', name: 'Pans' }] };
  codes.forEach(code => {
    const d = JSON.parse(JSON.stringify(all().find(t => t.plan.template === code))), id = 'clean-template-' + code;
    out[k('cleaningTasks', id)] = Object.assign(d, { section: '', sectionName: '', shared: true, root: id }, { from: MON - 7 * DAY, until: OPEN, at: MON - 7 * DAY, by: 'sam', prev: '', next: '' });
  });
  return out;
}
module.exports = {
  title: 'Cleaning: one word, section or list, never group',
  asked: 'Plain words: Cleaning said "groups" and "sections" for the same thing. It now says section for the kitchen\'s sections and list for a cleaning list, and never "group".',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/cleaning', { who: 'sam', width: 390, height: 844, wait: 1000, clock: MON,
      extra: extra(L, ['c01', 'c03', 'pd-hot-01', 'pd-hot-02', 'pd-grill-01', 'pd-pans-01']) });
    await L.waitFor(p, () => !!document.querySelector('#cln-search'), null, 8000);
    await p.fill('#cln-search', 'fridge parmie'); await L.settle(p, 500);
    await L.waitFor(p, () => !!document.querySelector('.cln-filter-note'), null, 8000);
    await P.step('Sam, the head chef, searches Cleaning Today for "fridge parmie"', p);
    await P.check('The line under the search says "1 job found. Show the whole list"', async () => (await p.locator('.cln-filter-note').innerText()).trim() === '1 job found. Show the whole list');
    await P.check('The search box says "Find a job"', async () => await p.getAttribute('#cln-search', 'placeholder') === 'Find a job');
    await p.click('[data-cln="clear-work"]'); await L.settle(p, 300);

    await p.locator('[data-cln="setup"]').first().click(); await L.settle(p, 500);
    await L.waitFor(p, () => !!document.querySelector('#cln-repeat-group'), null, 8000);
    await p.fill('#cln-repeat-search', 'fridge'); await L.settle(p, 500);
    await p.locator('label[for="cln-repeat-group"]').scrollIntoViewIfNeeded();
    await P.step('Repeat tasks, searching for "fridge"', p);
    await P.check('The list picker says Show, starting with Every job', async () => await p.$eval('#cln-repeat-group', e => e.closest('label').querySelector('.label').textContent + '|' + e.options[0].textContent) === 'Show|Every job');
    await P.check('The search says "Searching every job. Clear the search to show one list again."', async () => (await p.locator('.cln-repeat-scope').innerText()).trim() === 'Searching every job. Clear the search to show one list again.');
    await p.fill('#cln-repeat-search', ''); await L.settle(p, 300);

    await p.click('.cln-section-import summary'); await L.settle(p, 400);
    await p.evaluate(() => document.querySelectorAll('.cln-section-import .hint')[1].scrollIntoView({ block: 'center' })); await L.settle(p, 200);
    await P.step('Repeat tasks, Section cleaning: choosing the kitchen\'s section for each of the cleaning list\'s own sections', p);
    await P.check('It says "The cleaning list has its own section names. Choose the kitchen\'s section for each one."', async () => (await p.locator('.cln-section-import').innerText()).includes('The cleaning list has its own section names. Choose the kitchen\'s section for each one.'));
    await P.check('No "group" anywhere on Cleaning', async () => !/\bgroups?\b/i.test(await p.locator('.cln-page, [data-cln-root], main').first().innerText()));
    await P.check('No sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
