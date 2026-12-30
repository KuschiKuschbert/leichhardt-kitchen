// Proof (31 Dec 2026): a roster file that says its breaks fills them on Today's team, in place of the usual breaks.
// Made-up people only. cd tests && npm run prove -- roster-file-breaks
const { buildApp, weekDays } = require('../roster-fixture.js');
module.exports = {
  title: 'The roster file\'s breaks fill Today\'s team',
  asked: 'Shifts come into Today\'s team with their breaks from Humanforce. The Humanforce break replaces the usual break pre-fill.',
  async run(P) {
    const { L, b } = P;
    const dow = (new Date(L.NOW + 10 * 3600000).getUTCDay() + 6) % 7;
    const monday = L.ymd(new Date(L.NOW + (7 - dow) * 86400000)), days = weekDays(monday), key = (...k) => ['kitchens', L.PIN, ...k].join('/');
    const people = [{ id: 'gus', name: 'Gus', role: 'head', active: true, add: true, tick: true, del: true }, { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true }, { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true }];
    const cfg = { people, headId: 'gus', sousIds: [], staffIds: ['gus', 'ann', 'bo'], fnOnlyIds: [], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'dinner', name: 'Dinner', from: 900, to: 1320 }], kitSecs: [{ id: 'grill', name: 'Grill' }] };
    // the kitchen's usual breaks, every weekday: a meal break at 13:00 at Lunch and 18:30 at Dinner
    const brk = {}; for (let d = 0; d < 7; d++) Object.assign(brk, { [d + '|lunch']: { s: [870, 4, 8], m: [780, 4, 8] }, [d + '|dinner']: { m: [1110, 4, 8] } });
    const shifts = [['Ann', 'Chef', { 0: '10:00-18:00', 4: '10:00-18:00' }], ['Bo', 'Chef', { 0: '16:00-22:00', 4: '16:00-22:00' }]];
    // the file's breaks: Ann 14:00 to 14:30, Bo none on Monday and 19:15 to 20:00 on Friday
    const meal = (full, d) => full === 'Ann' ? '14:00-14:30' : d === 4 ? '19:15-20:00' : '';
    const p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: { [key('config', 'main')]: cfg, [key('teamsum', 'main')]: { day: L.ymd(new Date(L.NOW)), to: L.ymd(new Date(L.NOW - 86400000)), days: [], usual: {}, learn: {}, brk } }, wait: 1800 });
    await L.waitFor(p, () => !!document.querySelector('[data-k="tm-roster-file"]'), null, 9000);
    await P.step('The head chef chooses a made-up week downloaded from Humanforce, with breaks', p, async () => {
      await p.setInputFiles('[data-k="tm-roster-file"]', { name: 'humanforce-roster-' + monday + '-leichhardt-hotel-food.csv', mimeType: 'text/csv', buffer: Buffer.from('\uFEFF' + buildApp({ monday, people: shifts, meal })) });
      await L.waitFor(p, () => { const s = document.querySelector('.tm-roster [role="status"], .tm-roster [role="alert"]'); return !!s && s.textContent.length > 10; }, null, 9000);
      await L.settle(p, 300);
      await p.evaluate(() => document.querySelector('.tm-roster').scrollIntoView({ block: 'center' }));
    });
    const card = () => p.evaluate(() => (document.querySelector('.tm-roster') || { textContent: '' }).textContent.replace(/\s+/g, ' '));
    await P.check('The card says the breaks came from the file, in place of the usual breaks', async () => /3 breaks from the file filled in across the filled days, in place of the usual breaks/.test(await card()));
    const row = id => p.evaluate(x => { const r = document.querySelector('.tm-person-row[data-id="' + x + '"]'); return r ? r.textContent.replace(/\s+/g, ' ') : ''; }, id);
    const open = async d => {
      if (!await p.locator('.tm-roster-days [data-day="' + d + '"]').count()) return;
      await p.locator('.tm-roster-days [data-day="' + d + '"]').click();
      await L.settle(p, 700);
      await p.evaluate(() => { const r = document.querySelector('.tm-person-row[data-id="ann"]'); if (r) r.scrollIntoView({ block: 'center' }); });
    };
    await P.step('Monday: Ann has the file\'s break, Bo has none in the file', p, () => open(days[0]));
    await P.check('Monday: Ann\'s break is 14:00, the file\'s time, not the usual 13:00', async () => /Break 14:00 to 14:30/.test(await row('ann')) && !/13:00 to 13:30/.test(await row('ann')));
    await P.check('Monday: Bo, with no break in the file, is not given the usual 18:30', async () => /No break yet/.test(await row('bo')) && !/18:30/.test(await row('bo')));
    await P.step('Friday: Bo has the file\'s 45 minute break', p, () => open(days[4]));
    await P.check('Friday: Bo\'s break is 19:15 to 20:00, from the file', async () => /Break 19:15 to 20:00/.test(await row('bo')));
    await p.context().close();
  }
};
