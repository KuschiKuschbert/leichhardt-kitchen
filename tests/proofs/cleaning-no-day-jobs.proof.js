// Proof (16 Dec 2026): the head chef's cleaning lines with no day get the days the council gave them, and the owner took.
// The live book loaded the section list before, so a chef loads it again and only the 8 new jobs are added. Synthetic
// data: the stand-in kitchen, Sam a chef, Ann a cook on Pans, the 21 section jobs already saved to their sections.
// cd tests && npm run prove -- cleaning-no-day-jobs
const schedule = require('../../js/cleaning-schedule');
const NEW = ['sc-grill-04', 'sc-grill-05', 'sc-grill-06', 'sc-pans-04', 'sc-pans-05', 'sc-fry-06', 'sc-hot-08', 'sc-gen-04'];
module.exports = {
  title: 'Cleaning: the lines with no day get their days',
  asked: 'Run a council on the open questions, be critical and respect the rules, and then I\'ll take their recommendations.',
  async run(P) {
    const { L, b } = P;
    const DAY = 86400000, OPEN = 253402178400000;
    const WED = Date.parse('2026-12-23T08:00:00+10:00');   // a Wednesday
    const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
    const SECS = [['grill', 'Grill'], ['pans', 'Pans'], ['fryers', 'Fryers'], ['hl', 'Hot larder']];
    const GROUP = { grill: 'grill', pans: 'pans', fry: 'fryers', hot: 'hl' };
    const extra = {};
    SECS.forEach(([id, name]) => { extra[key('sections', id)] = { name, uses: 5, hidden: false }; });
    extra[key('config', 'main')] = { ...L.seed()[key('config', 'main')], kitSecs: SECS.map(([id, name]) => ({ id, name })) };
    schedule.sectionDrafts().filter(t => !NEW.includes(t.plan.template)).forEach(t => {
      const id = 'clean-template-' + t.plan.template, sec = GROUP[schedule.sectionGroupOf(t)] || '', name = (SECS.find(s => s[0] === sec) || [])[1] || '';
      extra[key('cleaningTasks', id)] = { ...t, section: sec, sectionName: name, shared: !sec, root: id, prev: '', next: '', from: WED - 30 * DAY, until: OPEN, at: WED - 30 * DAY, by: 'sam' };
    });
    for (const [width, height] of [[390, 844], [1280, 900]]) {
      const p = await L.open(b, '#/cleaning', { who: 'sam', clock: WED, extra, wait: 1000, width, height });
      await L.waitFor(p, () => !!document.querySelector('.cln-page') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
      await p.locator('[data-cln="setup"]').first().click();
      await p.click('.cln-section-import summary', { timeout: 3000 }).catch(() => {});
      await p.evaluate(() => { const d = document.querySelector('.cln-section-import'); if (d) d.scrollIntoView({ block: 'start' }); });
      await L.settle(p, 200);
      await P.step(width + ' px: Sam opens Repeat tasks and Load section cleaning. 21 of its jobs are already in the book', p);
      if (await p.$('[data-cln-import-section="fry"]')) await L.pick(p, '[data-cln-import-section="fry"]', 'fryers').catch(() => {});
      await p.click('[data-cln="import-section"]', { timeout: 3000 }).catch(() => {});
      await L.waitFor(p, () => /Loaded section cleaning/.test((document.querySelector('.cln-section-import') || {}).textContent || '') && !LK_PREP.unsent(), null, 6000).catch(() => {});
      await L.settle(p, 200);
      await P.step(width + ' px: Sam taps Load section cleaning', p);
      await P.check(width + ' px: the page says 8 added and 21 already there', async () =>
        /Loaded section cleaning: 8 added, 21 already present/.test(await p.locator('.cln-section-import').textContent()));
      await P.check(width + ' px: each new job is saved on its day, nothing on Friday or Saturday', async () => p.evaluate(() => {
        const want = { 'sc-grill-04': [2], 'sc-grill-05': [4], 'sc-grill-06': [1], 'sc-pans-04': [1], 'sc-pans-05': [3], 'sc-fry-06': [3], 'sc-hot-08': [3], 'sc-gen-04': [0] };
        const saved = Object.values(__fake.dump()).filter(r => r && r.plan && want[r.plan.template]);
        return saved.length === 8 && saved.every(r => JSON.stringify(r.dows) === JSON.stringify(want[r.plan.template]));
      }));
      await P.check(width + ' px: the two unclear lines are not added (which top; Hot larder\'s weekly fridges)', async () => p.evaluate(() =>
        !Object.values(__fake.dump()).some(r => r && typeof r.text === 'string' && (/step up/i.test(r.text) || /empty out the fridges/i.test(r.text + ((r.plan || {}).method || ''))))));
      await P.check(width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
