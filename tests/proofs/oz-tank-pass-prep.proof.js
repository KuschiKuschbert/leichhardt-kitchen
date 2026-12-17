// Proof (17 Dec 2026): the owner said yes to both. The OZ tank goes in on Thursday as well as Sunday, and Pass and Prep
// wipe their screens every night. Synthetic data: the stand-in kitchen, Sam a chef, the OZ tank job saved as the live
// book has it (Sunday only, the old words), and a kitchen with a Pass and a Prep section loading section cleaning.
// cd tests && npm run prove -- oz-tank-pass-prep
const schedule = require('../../js/cleaning-schedule');
module.exports = {
  title: 'Cleaning: the OZ tank on Thursday too, screens at Pass and Prep',
  asked: 'Should the OZ tank go in the book on Thursday as well as Sunday? Do Pass and Prep have screens to wipe every night? Yes.',
  async run(P) {
    const { L, b } = P;
    const DAY = 86400000, OPEN = 253402178400000;
    const WED = Date.parse('2026-12-23T08:00:00+10:00');   // a Wednesday
    const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
    const ID = 'clean-template-pd-grill-02';
    const oz = schedule.packDownDrafts().find(t => t.plan.template === 'pd-grill-02');
    // the live book's job: loaded on 9 November, Sunday only, in the old words
    const saved = { ...oz, dows: [0], text: 'Sunday grill and OZ tank deep clean',
      plan: { ...oz.plan, method: 'Every Sunday, empty the OZ tank and clean what is in it first. Put the whole grill into the OZ tank. Spray the back of the grill with grill cleaner, leave for 3 minutes, then scrub with steel wool and a spatula.' },
      sectionName: '', root: ID, prev: '', next: '', from: WED - 40 * DAY, until: OPEN, at: WED - 41 * DAY, by: 'sam' };
    for (const [width, height] of [[390, 844], [1280, 900]]) {
      const p = await L.open(b, '#/cleaning', { who: 'sam', clock: WED, extra: { [key('cleaningTasks', ID)]: saved }, wait: 1000, width, height });
      await L.waitFor(p, () => !!document.querySelector('.cln-page') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
      await p.locator('[data-cln="setup"]').first().click();
      await L.waitFor(p, () => !!document.querySelector('#cln-repeat-search'));
      await p.fill('#cln-repeat-search', 'OZ tank');
      await p.click('[data-cln="edit"][data-id="' + ID + '"]');
      await L.waitFor(p, () => !!document.querySelector('#cln-text'));
      await p.evaluate(() => document.querySelector('.cln-repeat').scrollIntoView({ block: 'center' }));
      await L.settle(p, 200);
      await P.step('OZ tank, ' + width + ' px: Sam opens the OZ tank job in Repeat jobs. It is on Sunday only', p);
      await p.click('.cln-repeat [data-cln="repeat"][data-dow="4"]');
      await p.fill('#cln-text', 'Grill and OZ tank deep clean');
      await p.fill('#cln-method', oz.plan.method);
      await p.evaluate(() => document.querySelector('.cln-repeat').scrollIntoView({ block: 'center' }));
      await L.settle(p, 200);
      await P.step('OZ tank, ' + width + ' px: Sam ticks Thursday and changes the words to Sunday and Thursday', p);
      await p.click('[data-cln="save"]', { timeout: 2000 }).catch(() => {});
      await L.waitFor(p, () => /^Saved/.test((document.querySelector('.cln-save-note') || {}).textContent || '') && !LK_PREP.unsent(), null, 5000).catch(() => {});
      await L.settle(p, 200);
      await P.step('OZ tank, ' + width + ' px: Sam saves. It starts tomorrow', p);
      await P.check('OZ tank, ' + width + ' px: from tomorrow it is due on Sunday and Thursday, not Monday, in the new words', async () => p.evaluate(id => {
        const t = Object.values(__fake.dump()).find(r => r.root === id && r.until === 253402178400000 && r.prev), C = LK_PREP.cleaning();
        return !!t && JSON.stringify(t.dows) === '[0,4]' && t.text === 'Grill and OZ tank deep clean' && /^Every Sunday and Thursday,/.test(t.plan.method) &&
          C.due(t, '2026-12-24') && C.due(t, '2026-12-27') && !C.due(t, '2026-12-28');
      }, ID));
      await P.check('OZ tank, ' + width + ' px: the built-in Pack down list says Sunday and Thursday', async () => p.evaluate(() => !!window.LK_CLEANING_SCHEDULE &&
        JSON.stringify(LK_CLEANING_SCHEDULE.packDownDrafts().find(t => t.plan.template === 'pd-grill-02').dows) === '[0,4]'));
      await P.check('OZ tank, ' + width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
    // Pass and Prep: a kitchen with sections of those names loads section cleaning; each screen job goes to its own section
    const SECS = [['grill', 'Grill'], ['pans', 'Pans'], ['fryers', 'Fryers'], ['hl', 'Hot larder'], ['pass', 'Pass'], ['prep', 'Prep']];
    const extra = {};
    SECS.forEach(([id, name]) => { extra[key('sections', id)] = { name, uses: 5, hidden: false }; });
    extra[key('config', 'main')] = { ...L.seed()[key('config', 'main')], kitSecs: SECS.map(([id, name]) => ({ id, name })) };
    for (const [width, height] of [[390, 844], [1280, 900]]) {
      const p = await L.open(b, '#/cleaning', { who: 'sam', clock: WED, extra, wait: 1000, width, height });
      await L.waitFor(p, () => !!document.querySelector('.cln-page') && !/Loading cleaning/.test(document.querySelector('.cln-page').textContent));
      await p.locator('[data-cln="setup"]').first().click();
      await p.click('.cln-section-import summary', { timeout: 3000 }).catch(() => {});
      await p.evaluate(() => { const d = document.querySelector('label[for="cln-import-section-pass"]'); if (d) d.scrollIntoView({ block: 'center' }); });
      await L.settle(p, 200);
      await P.step('Pass and Prep, ' + width + ' px: Load section cleaning offers the Pass and Prep sections by name', p);
      await P.check('Pass and Prep, ' + width + ' px: Pass and Prep are offered their own sections', async () =>
        (await p.inputValue('[data-cln-import-section="pass"]')) === 'pass' && (await p.inputValue('[data-cln-import-section="prep"]')) === 'prep');
      if (await p.$('[data-cln-import-section="fry"]')) await L.pick(p, '[data-cln-import-section="fry"]', 'fryers').catch(() => {});
      await p.click('[data-cln="import-section"]', { timeout: 3000 }).catch(() => {});
      await L.waitFor(p, () => /Loaded section cleaning/.test((document.querySelector('.cln-section-import') || {}).textContent || '') && !LK_PREP.unsent(), null, 6000).catch(() => {});
      await L.settle(p, 200);
      await P.step('Pass and Prep, ' + width + ' px: Sam taps Load section cleaning', p);
      await P.check('Pass and Prep, ' + width + ' px: Pass and Prep each get their own screens job, every night, on their own section', async () => p.evaluate(() => {
        const rows = Object.values(__fake.dump()).filter(r => r && r.plan && ['sc-pass-01', 'sc-prep-01'].includes(r.plan.template));
        const where = Object.fromEntries(rows.map(r => [r.plan.template, r.section + ':' + r.text + ':' + r.dows.length]));
        return rows.length === 2 && where['sc-pass-01'] === 'pass:Wipe down the Pass screens:7' && where['sc-prep-01'] === 'prep:Wipe down the Prep screens:7' &&
          rows.every(t => ['2026-12-24', '2026-12-25', '2026-12-26'].every(d => LK_PREP.cleaning().due(t, d)));
      }));
      await P.check('Pass and Prep, ' + width + ' px: no sideways scroll and no page errors', async () => !(await L.overflow(p)) && p.errors.length === 0);
      await p.context().close();
    }
  }
};
