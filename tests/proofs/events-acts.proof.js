// Proof (14 Dec 2026, docs/events-options/brief.md, ticketed shows): the hotel's ticketed shows join its events on
// Functions and events, each with its act said after its name ("with A Guest"), read each night from the search the
// hotel's Ticketed Events page uses. The usual week stays as it was. Made-up shows and acts on the click-test stand-in.
// cd tests && npm run prove -- events-acts
const M = require('../../js/functions.js'), E = require('./fn-events.proof.js');
function fixture(L, o = {}) {
  const x = E.fixture(L), K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), days = {};
  const ev = (id, n, t, k, y) => Object.assign({ id, n, t, e: '', k }, y || {});
  const WEEK = { 2: [['Honky Tonk Trivia Tuesday', '18:30', 'Trivia']], 4: [['Parmi Thursdays', '', 'Food special']], 5: [['Leichhardt Live', '21:00', 'Live music']], 6: [['Beer Garden Sessions', '', 'Live music']] };
  for (let i = 0; i < 14; i++) {
    const d = M.addDays(today, i), l = (WEEK[new Date(d + 'T12:00:00Z').getUTCDay()] || []).map((w, j) => ev('w' + i + j, w[0], w[1], w[2]));
    // the ticketed shows, as the night job writes them
    if (i === 2) l.push(ev('oz-1', 'Solo Singer - The Songbook: Unplugged', '19:00', 'Concert', { one: true, a: 'with A Guest (Old Band)' }));
    if (i === 4) l.push(ev('oz-2', 'Summer Party', '21:00', 'Live music', { one: true, a: 'with DJ Example and special guests' }));
    if (i === 9) l.push(ev('oz-3', 'A Comic - Show and Tell', '18:00', 'Comedy', { one: true }));
    if (l.length) days[d] = l.sort((a, b) => (a.t || '99') < (b.t || '99') ? -1 : 1);
  }
  x[K('summary', 'events')] = { v: 1, from: today, okAt: L.NOW - 3600000, triedAt: L.NOW - 3600000, failedAt: 0, days };
  if (o.noToday) delete x[K('functions', 'club')];
  return x;
}
const rows = p => p.evaluate(() => [...document.querySelectorAll('.ev-card li')].map(li => ({ t: li.textContent.replace(/\s+/g, ' ').trim(), a: (li.querySelector('.ev-a') || {}).textContent || '' })));
module.exports = {
  fixture,
  title: 'Functions and events: ticketed shows with their acts',
  asked: 'So when we scrape the data for the events from What\'s On, can we find out the artists for live events? (Yes, please.)',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/fn', { who: 'ann', extra: fixture(L, { noToday: true }), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('Ann opens Functions and events on a 390 px phone: the ticketed shows sit in the week with their acts', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    let r = await rows(p);
    await P.check('A ticketed show says its act after its name: "Solo Singer - The Songbook: Unplugged with A Guest (Old Band)"', () => r.some(x => /Solo Singer - The Songbook: Unplugged with A Guest \(Old Band\)/.test(x.t)));
    await P.check('A party names its DJ and its support: "Summer Party with DJ Example and special guests"', () => r.some(x => /Summer Party with DJ Example and special guests/.test(x.t)));
    await P.check('A show is marked one-off with its kind (Concert, Comedy)', () => r.some(x => /Concert · one-off/.test(x.t)));
    await P.check('The usual week is as before, with no act line on it', () => r.filter(x => /Trivia Tuesday|Leichhardt Live|Parmi/.test(x.t)).every(x => !x.a));
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.click('#ev-next summary').catch(() => {}); await L.settle(p, 200);
    await P.step('Next week opened in place: a comedy show further on', p, () => p.evaluate(() => { const d = document.querySelector('#ev-next'); if (d) window.scrollTo(0, d.getBoundingClientRect().top + scrollY - 80); }));
    r = await rows(p);
    await P.check('Next week lists the comedy show, its kind said: "A Comic - Show and Tell, Comedy · one-off"', () => r.some(x => /A Comic - Show and Tell Comedy · one-off/.test(x.t)));
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1080, touch: true, extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('Fay, front of house, on the 1920 screen: both weeks side by side, the acts in line', p, () => p.evaluate(() => window.scrollTo(0, 0)), { full: true });
    await P.check('Both weeks show, with every act line', async () => (await rows(p)).filter(x => x.a).length === 2);
    await P.check('No sideways scroll and no page errors at 1920', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

  }
};
