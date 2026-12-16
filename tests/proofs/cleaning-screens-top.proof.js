// Proof (17 Dec 2026): the owner's answers. The screens are wiped every night at every section, and Fryers steps up to
// clean the top of the ovens every Wednesday. Two kitchens: one that loaded only the first 21 section jobs, and one
// that loaded all 29 (its screens on Wednesday, the live book's case if the head chef tapped Load after 16 Dec).
// Synthetic data: the stand-in kitchen, Sam a chef, the section jobs saved to their sections.
// cd tests && npm run prove -- cleaning-screens-top
const schedule = require('../../js/cleaning-schedule');
const { ADDED_17_DEC } = require('../cleaning-plan-jobs');
const ADDED_16_DEC = ['sc-grill-04', 'sc-grill-05', 'sc-grill-06', 'sc-pans-04', 'sc-pans-05', 'sc-fry-06', 'sc-hot-08', 'sc-gen-04'];
const SCREENS = ['sc-pans-05', 'sc-hot-08'];
module.exports = {
  title: 'Cleaning: screens every night, the top of the ovens on Wednesday',
  asked: 'Screens on all sections have to be cleaned every night. Top of the ovens?',
  async run(P) {
    const { L, b } = P;
    const DAY = 86400000, OPEN = 253402178400000;
    const WED = Date.parse('2026-12-23T08:00:00+10:00');   // a Wednesday
    const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
    const SECS = [['grill', 'Grill'], ['pans', 'Pans'], ['fryers', 'Fryers'], ['hl', 'Hot larder']];
    const GROUP = { grill: 'grill', pans: 'pans', fry: 'fryers', hot: 'hl' };
    const kitchen = skip => {
      const extra = {};
      SECS.forEach(([id, name]) => { extra[key('sections', id)] = { name, uses: 5, hidden: false }; });
      extra[key('config', 'main')] = { ...L.seed()[key('config', 'main')], kitSecs: SECS.map(([id, name]) => ({ id, name })) };
      schedule.sectionDrafts().filter(t => !skip.includes(t.plan.template)).forEach(t => {
        const id = 'clean-template-' + t.plan.template, sec = GROUP[schedule.sectionGroupOf(t)] || '', name = (SECS.find(s => s[0] === sec) || [])[1] || '';
        // A kitchen that loaded the screens on 16 Dec saved them on Wednesday, as the list said then.
        const dows = SCREENS.includes(t.plan.template) ? [3] : t.dows;
        extra[key('cleaningTasks', id)] = { ...t, dows, section: sec, sectionName: name, shared: !sec, root: id, prev: '', next: '', from: WED - 30 * DAY, until: OPEN, at: WED - 30 * DAY, by: 'sam' };
      });
      return extra;
    };
    const cases = [
      ['First load', ADDED_16_DEC.concat(ADDED_17_DEC), /Loaded section cleaning: 9 added, 21 already present/, 'every day'],
      ['Loaded on 16 Dec', ADDED_17_DEC, /Loaded section cleaning: 1 added, 29 already present/, 'Wednesday']
    ];
    for (const [label, skip, said, screens] of cases) {
      for (const [width, height] of [[390, 844], [1280, 900]]) {
        const p = await L.open(b, '#/cleaning', { who: 'sam', clock: WED, extra: kitchen(skip), wait: 1000, width, height });
        await L.waitFor(p, () => !!document.querySelector('.cln-page') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
        await p.locator('[data-cln="setup"]').first().click();
        await p.click('.cln-section-import summary', { timeout: 3000 }).catch(() => {});
        await p.evaluate(() => { const d = document.querySelector('.cln-section-import'); if (d) d.scrollIntoView({ block: 'start' }); });
        if (await p.$('[data-cln-import-section="fry"]')) await L.pick(p, '[data-cln-import-section="fry"]', 'fryers').catch(() => {});
        await p.click('[data-cln="import-section"]', { timeout: 3000 }).catch(() => {});
        await L.waitFor(p, () => /Loaded section cleaning/.test((document.querySelector('.cln-section-import') || {}).textContent || '') && !LK_PREP.unsent(), null, 6000).catch(() => {});
        await L.settle(p, 200);
        await P.step(label + ', ' + width + ' px: Sam taps Load section cleaning', p);
        await P.check(label + ', ' + width + ' px: the page says what was added', async () => said.test(await p.locator('.cln-section-import').textContent()));
        await P.check(label + ', ' + width + ' px: Fryers gets "Step up and clean the top of the ovens" on Wednesday', async () => p.evaluate(() => {
          const t = Object.values(__fake.dump()).find(r => r && r.plan && r.plan.template === 'sc-fry-07');
          return !!t && t.section === 'fryers' && t.text === 'Step up and clean the top of the ovens' && JSON.stringify(t.dows) === '[3]';
        }));
        await P.check(label + ', ' + width + ' px: the Pans and Hot larder screens are due ' + screens, async () => p.evaluate(every => {
          const rows = Object.values(__fake.dump()).filter(r => r && r.plan && ['sc-pans-05', 'sc-hot-08'].includes(r.plan.template) && r.until === 253402178400000);
          // The week after the load: a job loaded today starts from today, so Monday and Tuesday before it are not due.
          const days = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'];
          return rows.length === 2 && rows.every(t => days.every(d => LK_PREP.cleaning().due(t, d) === (every || d === '2026-12-30')));
        }, screens === 'every day'));
        await P.check(label + ', ' + width + ' px: nothing for Hot larder\'s weekly fridges (it is its Monday fridges)', async () => p.evaluate(() =>
          !Object.values(__fake.dump()).some(r => r && typeof r.text === 'string' && /empty out the fridges/i.test(r.text + ((r.plan || {}).method || '')))));
        await P.check(label + ', ' + width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
        await p.context().close();
      }
    }
  }
};
