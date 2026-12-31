// Proof (31 Dec 2026): a roster file's 75, 95 and 105 minute breaks are filled on Today's team.
// Made-up people only. cd tests && npm run prove -- break-lengths-fill
const { buildApp, weekDays } = require('../roster-fixture.js');
module.exports = {
  title: 'The roster file fills 75, 95 and 105 minute breaks',
  asked: 'Should we change the kitchenbook to accept those breaks too? (step 2 of 2: fill them from the roster file, and pick them by hand)',
  async run(P) {
    const { L, b } = P;
    const dow = (new Date(L.NOW + 10 * 3600000).getUTCDay() + 6) % 7;
    const monday = L.ymd(new Date(L.NOW + (7 - dow) * 86400000)), days = weekDays(monday), key = (...k) => ['kitchens', L.PIN, ...k].join('/');
    const people = [{ id: 'gus', name: 'Gus', role: 'head', active: true, add: true, tick: true, del: true }, { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true }, { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true }];
    const cfg = { people, headId: 'gus', sousIds: [], staffIds: ['gus', 'ann', 'bo'], fnOnlyIds: [], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'dinner', name: 'Dinner', from: 900, to: 1320 }], kitSecs: [{ id: 'grill', name: 'Grill' }] };
    // the kitchen's usual breaks, every weekday: a meal break at 13:00 at Lunch and 18:30 at Dinner
    const brk = {}; for (let d = 0; d < 7; d++) Object.assign(brk, { [d + '|lunch']: { s: [870, 4, 8], m: [780, 4, 8] }, [d + '|dinner']: { m: [1110, 4, 8] } });
    const shifts = [['Ann', 'Chef', { 0: '10:00-18:00', 4: '10:00-18:00' }], ['Bo', 'Chef', { 0: '16:00-22:00', 4: '16:00-22:00' }]];
    // the file's breaks: Ann 75 minutes on Monday and 105 on Friday, Bo 95 both days
    const meal = (full, d) => full === 'Ann' ? (d === 0 ? '13:00-14:15' : '13:00-14:45') : '18:00-19:35';
    const p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: { [key('config', 'main')]: cfg, [key('teamsum', 'main')]: { day: L.ymd(new Date(L.NOW)), to: L.ymd(new Date(L.NOW - 86400000)), days: [], usual: {}, learn: {}, brk } }, wait: 1800 });
    await L.waitFor(p, () => !!document.querySelector('[data-k="tm-roster-file"]'), null, 9000);
    await P.step('The head chef chooses a made-up week downloaded from Humanforce, with breaks', p, async () => {
      await p.setInputFiles('[data-k="tm-roster-file"]', { name: 'humanforce-roster-' + monday + '-leichhardt-hotel-food.csv', mimeType: 'text/csv', buffer: Buffer.from('\uFEFF' + buildApp({ monday, people: shifts, meal })) });
      await L.waitFor(p, () => { const s = document.querySelector('.tm-roster [role="status"], .tm-roster [role="alert"]'); return !!s && s.textContent.length > 10; }, null, 9000);
      await L.settle(p, 300);
      await p.evaluate(() => document.querySelector('.tm-roster').scrollIntoView({ block: 'center' }));
    });
    const card = () => p.evaluate(() => (document.querySelector('.tm-roster') || { textContent: '' }).textContent.replace(/\s+/g, ' '));
    await P.check('All four breaks in the file are filled, none left out', async () => /4 breaks from the file filled in/.test(await card()) && !/cannot keep/.test(await card()));
    const len = id => p.evaluate(x => { const s = document.querySelector('.tm-person-row[data-id="' + x + '"] select[data-k^="tm-blen:"]'); return s ? s.value : ''; }, id);
    const open = async d => {
      if (!await p.locator('.tm-roster-days [data-day="' + d + '"]').count()) return;
      await p.locator('.tm-roster-days [data-day="' + d + '"]').click();
      await L.settle(p, 700);
      await p.evaluate(() => { const r = document.querySelector('.tm-person-row[data-id="ann"]'); if (r) r.scrollIntoView({ block: 'center' }); });
    };
    await P.step('Monday: Ann has 75 minutes, Bo has 95', p, () => open(days[0]));
    await P.check('Monday: Ann 75 minutes, Bo 95 minutes', async () => await len('ann') === '75' && await len('bo') === '95');
    await P.step('Friday: Ann has 105 minutes', p, () => open(days[4]));
    await P.check('Friday: Ann 105 minutes', async () => await len('ann') === '105');
    await P.check('75, 95 and 105 can be picked by hand for one person', () => p.evaluate(() => { const s = document.querySelector('.tm-person-row[data-id="ann"] select[data-k^="tm-blen:"]'); return !!s && ['75', '95', '105'].every(v => [...s.options].some(o => o.value === v)); }));
    await p.context().close();
  }
};
