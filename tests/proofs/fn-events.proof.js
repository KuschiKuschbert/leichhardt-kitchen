// Proof (13 Dec 2026, docs/events-options/brief.md): the hotel's events on Functions and events, read only, two weeks
// ahead, front of house too, and the event nights on Today's team. Made-up events and people on the click-test stand-in.
// cd tests && npm run prove -- fn-events
const M = require('../../js/functions.js');
function fixture(L, o = {}) {
  const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), D = n => M.addDays(today, n);
  const at = (d, hm) => M.kat(d, M.hmMin(hm)), base = L.seed(), cfgKey = K('config', 'main');
  const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
  const ev = (id, n, t, k, x) => Object.assign({ id, n, t, e: '', k }, x || {});
  const days = {};
  // today is Sunday 13 December in the stand-in
  days[today] = [ev('family', 'Family Sundays', '12:00', 'Family'), ev('roast', 'Sunday Roast', '', 'Food special')];
  days[D(1)] = [ev('kids', 'Kids Eat Free', '', 'Food special')];
  days[D(2)] = [ev('trivia', 'Trivia Night', '18:30', 'Trivia'), ev('steak', 'Steak Tuesdays', '', 'Food special')];
  days[D(3)] = [ev('wings', 'Wing Wednesdays', '', 'Food special')];
  days[D(4)] = [ev('parmi', 'Parmi Thursdays', '', 'Food special')];
  days[D(5)] = [ev('live', 'Live Night', '21:00', 'Live music')];
  days[D(6)] = [ev('live', 'Live Night', '21:00', 'Live music')];
  days[D(7)] = [ev('santa', 'Breakfast with Santa', '08:00', 'Family', { e: '10:00', one: true }), ev('family', 'Family Sundays', '12:00', 'Family')];
  days[D(9)] = [ev('trivia', 'Trivia Night', '18:30', 'Trivia')];
  days[D(12)] = [ev('xmas', 'Christmas Day Lunch', '11:00', 'Food special', { one: true })];
  const x = { [cfgKey]: Object.assign({}, base[cfgKey], {
    people: [P('bo', 'Bo', 'head'), P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('fay', 'Fay', 'staff')], headId: 'bo', sousIds: ['bo', 'sam'],
    staffIds: ['bo', 'sam', 'ann', 'fay'], fnIds: ['fay'], fnOnlyIds: ['fay'] }), [K('pinset', 'fay')]: { at: 1 }, [K('pinset', 'ann')]: { at: 1 } };
  const fn = (id, name, date, start, round, guests) => { x[K('functions', id)] = M.derive({ v: 1, status: 'confirmed', name, date, start: at(date, start), loc: 'Function room', guests, mode: 'all',
    notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: at(date, round), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 3, u: M.toU([3]) }],
    was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: 'bo', confAt: 1, by: 'bo', upd: L.NOW - 3600000 }); };
  fn('club', 'Club lunch', today, '12:00', '23:00', 25);
  fn('wed', 'Wedding reception', D(3), '17:30', '18:30', 80);
  x[K('summary', 'events')] = Object.assign({ v: 1, from: today, okAt: L.NOW - 3600000, triedAt: L.NOW - 3600000, failedAt: 0, days }, o.rec || {});
  return x;
}
const card = p => p.evaluate(() => { const c = document.querySelector('.ev-card'); return c ? c.textContent.replace(/\s+/g, ' ') : ''; });
module.exports = {
  fixture,
  title: 'Functions and events: the hotel\'s events, read only, two weeks ahead',
  asked: 'Build F2: front of house sees events, 14 days by default, the page called Functions and events, and one card across the top with the events, clearly labelled as events so they are not taken for functions.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/fn', { who: 'ann', extra: fixture(L), wait: 2200 });
    await P.step('Ann opens Functions and events on a 390 px phone: a function today, so the events are one closed line', p);
    await P.check('On a phone with a function today, the events card is one closed line and Service view is on the first screen', () => p.evaluate(() => {
      const d = document.querySelector('#ev-all'), sv = [...document.querySelectorAll('.fn-daycard a')].find(a => /Service view/.test(a.textContent));
      return !!d && !d.open && /Events at the hotel/.test(d.querySelector('summary').textContent) && !!sv && sv.getBoundingClientRect().bottom <= innerHeight; }));
    await P.step('Ann taps the line: the events open in place', p, async () => { await p.click('#ev-all summary'); await L.settle(p, 300); });
    P.ok(await p.evaluate(() => (document.getElementById('rtitle') || {}).textContent === 'Functions and events'), 'The page is called Functions and events');
    await P.check('One card at the top says Events at the hotel, not functions', async () => /Events at the hotel/.test(await card(p)) && /Not functions: nothing to prep or send/.test(await card(p)));
    await P.check('This week\'s events show with their times', async () => /Family Sundays/.test(await card(p)) && /Trivia Night/.test(await card(p)) && /21:00/.test(await card(p)));
    await P.step('Ann scrolls down: today\'s functions follow the card', p, async () => { await p.evaluate(() => { const c = document.querySelector('.fn-daycard'); if (c) c.scrollIntoView({ block: 'start' }); }); await L.settle(p, 300); });
    await P.check('The events card sits above today\'s functions', () => p.evaluate(() => { const c = document.querySelector('.ev-card'), f = document.querySelector('.fn-daycard'); return !!c && !!f && c.getBoundingClientRect().bottom <= f.getBoundingClientRect().top + 1; }));
    await P.check('Functions opens on 14 days', () => p.evaluate(() => /the next 14 days/.test((document.querySelector('.fn-sec:not(.fn-daycard) .fn-sec-h') || {}).textContent || '')));
    await P.step('Ann opens Next week in the card', p, async () => { await p.evaluate(() => window.scrollTo(0, 0)); await p.evaluate(() => document.querySelector('#ev-next summary').scrollIntoView({ block: 'center' })); await p.click('#ev-next summary'); await L.settle(p, 300); await p.evaluate(() => document.querySelector('#ev-next').scrollIntoView({ block: 'center' })); });
    await P.check('Next week opens in place', async () => /Breakfast with Santa/.test(await card(p)) && /Christmas Day Lunch/.test(await card(p)));
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1080, touch: true, extra: fixture(L), wait: 2200 });
    await P.step('Fay, front of house only, on the 1920 front of house screen', p);
    await P.check('Front of house sees the events, both weeks side by side', () => p.evaluate(() => { const w = document.querySelectorAll('.ev-card .ev-wk'); return w.length === 2 && Math.abs(w[0].getBoundingClientRect().top - w[1].getBoundingClientRect().top) < 4 && /Christmas Day Lunch/.test(w[1].textContent); }));
    await P.check('Service view still in view on the front of house screen', () => p.evaluate(() => { const a = [...document.querySelectorAll('a')].find(x => /Service view/.test(x.textContent) && !x.closest('#fn-band')); return !!a && a.getBoundingClientRect().bottom <= innerHeight; }));
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'ann', extra: fixture(L, { rec: { failedAt: L.NOW - 1800000, okAt: L.NOW - 86400000 - 3600000 } }), wait: 2200 });
    await P.step('The hotel\'s website could not be read last night', p);
    await P.check('The card keeps the last good list and says when it was read', async () => /Couldn't read the hotel's website last night\. This is what it said on/.test(await card(p)) && /Trivia Night/.test(await card(p)));
    await p.context().close();

    p = await L.open(b, '#/team', { who: 'sam', extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => document.querySelectorAll('.tm-daypick .tm-ev').length > 0, null, 6000).catch(() => {});
    await P.step('Sam opens the week on Today\'s team: tonight\'s event under today', p, async () => {
      await p.evaluate(() => { const t = document.querySelector('[data-p="tm-date-toggle"]'); if (t && t.getAttribute('aria-expanded') !== 'true') t.click(); });
      await L.settle(p, 400); await P.check('Today, Sunday, says Family 12:00 under the date', () => p.evaluate(() => [...document.querySelectorAll('.tm-daypick.is-today .tm-ev')].some(x => x.textContent === 'Family 12:00')));
    });
    await P.step('Sam steps to next week, the week being rostered', p, async () => {
      await p.click('[data-p="tm-week-next"]'); await L.settle(p, 800);
      await p.evaluate(() => { const w = document.querySelector('.tm-weeknav'); if (w) w.scrollIntoView({ block: 'center' }); }); await L.settle(p, 200);
    });
    await P.check('Next week shows Trivia 18:30 on Tuesday and Live 21:00 on Friday and Saturday', () => p.evaluate(() => {
      const w = [...document.querySelectorAll('.tm-daypick')].map(x => (x.querySelector('.tm-ev') || {}).textContent || '');
      const vis = [...document.querySelectorAll('.tm-daypick .tm-ev')].some(x => x.getClientRects().length && x.getBoundingClientRect().bottom <= innerHeight);
      return vis && w[1] === 'Trivia 18:30' && w[4] === 'Live 21:00' && w[5] === 'Live 21:00';
    }));
    await P.check('No sideways scroll and no page errors on Today\'s team', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
