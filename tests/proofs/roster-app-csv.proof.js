// Proof (28 Dec 2026): the roster app's own CSV fills Today's team, like the Humanforce report. Made-up people only.
// cd tests && npm run prove -- roster-app-csv
const { buildApp, weekDays } = require('../roster-fixture.js');
module.exports = {
  title: 'The roster app\'s CSV fills Today\'s team',
  asked: 'Today\'s team reads the whole week from the Humanforce CSV or the Leichhardt roster app CSV.',
  async run(P) {
    const { L, b } = P;
    const dow = (new Date(L.NOW + 10 * 3600000).getUTCDay() + 6) % 7;
    const monday = L.ymd(new Date(L.NOW + (7 - dow) * 86400000)), days = weekDays(monday);
    const people = [{ id: 'gus', name: 'Gus', role: 'head', active: true, add: true, tick: true, del: true }, { id: 'ann', name: 'Ann', role: 'staff', active: true, add: true, tick: true }, { id: 'bo', name: 'Bo', role: 'staff', active: true, add: true, tick: true }];
    const cfg = { people, headId: 'gus', sousIds: [], staffIds: ['gus', 'ann', 'bo'], fnOnlyIds: [], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }, { id: 'dinner', name: 'Dinner', from: 1020, to: 1320 }], kitSecs: [{ id: 'grill', name: 'Grill' }] };
    const shifts = [['Ann', 'Chef', { 0: '10:00-21:30', 1: '10:00-21:30', 4: '10:30-22:15', 5: '10:30-22:15' }], ['Bo', 'Chef', { 2: '10:00-15:00', 3: '10:00-21:30', 4: '16:00-22:15', 6: '10:00-21:30' }]];
    const p = await L.open(b, '#/admin', { admin: true, adminPage: 'plan', extra: { [['kitchens', L.PIN, 'config', 'main'].join('/')]: cfg }, wait: 1800 });
    await L.waitFor(p, () => !!document.querySelector('[data-k="tm-roster-file"]'), null, 9000);
    const choose = async csv => {
      await p.setInputFiles('[data-k="tm-roster-file"]', { name: 'leichhardt-roster-draft.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
      await L.waitFor(p, () => { const s = document.querySelector('.tm-roster [role="status"], .tm-roster [role="alert"]'); return !!s && s.textContent.length > 10; }, null, 9000);
      await L.settle(p, 300);
      await p.evaluate(() => document.querySelector('.tm-roster').scrollIntoView({ block: 'center' }));
    };
    const chip = d => p.evaluate(x => !!document.querySelector('.tm-roster-days [data-day="' + x + '"]'), d);
    await P.step('The head chef chooses a made-up week from the roster app', p, () => choose(buildApp({ monday, people: shifts })));
    await P.check('The whole week, Monday to Sunday, is filled', async () => (await Promise.all(days.map(chip))).every(Boolean));
    await P.step('Friday: Ann and Bo with their rostered hours', p, async () => {
      if (!await chip(days[4])) return;
      await p.locator('.tm-roster-days [data-day="' + days[4] + '"]').click();
      await L.settle(p, 700);
      await p.evaluate(() => { const r = document.querySelector('.tm-person-row[data-id="ann"]'); if (r) r.scrollIntoView({ block: 'center' }); });
    });
    const hours = id => p.evaluate(x => { const r = document.querySelector('.tm-person-row[data-id="' + x + '"] .tm-rostered'); return r ? r.textContent : ''; }, id);
    await P.check('Friday shows Ann 10:30 to 22:15 and Bo 16:00 to 22:15', async () => /10:30 to 22:15/.test(await hours('ann')) && /16:00 to 22:15/.test(await hours('bo')));
    await p.context().close();
  }
};
