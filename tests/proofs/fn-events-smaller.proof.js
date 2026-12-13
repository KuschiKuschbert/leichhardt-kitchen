// Proof (14 Dec 2026, docs/events-options/brief.md, "Smaller and flat", proposed and held for the owner): the hotel's events and the function cards on
// Functions and events are smaller and wear the book's own look. The events are a quiet flat list under the page's own
// section heading (no dashed box); a function stays a raised card, so the two are never taken for each other. The day's
// box around its cards is flat. A made-up usual week of events and a busy week of functions on the click-test stand-in.
// cd tests && npm run prove -- fn-events-smaller
const M = require('../../js/functions.js'), E = require('./fn-events.proof.js');
function fixture(L, o = {}) {
  const x = E.fixture(L), K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), days = {};
  const ev = (id, n, t, k, y) => Object.assign({ id, n, t, e: '', k }, y || {});
  // the hotel's usual week by weekday, for the next 14 days, and one dated one-off
  const WEEK = { 1: [['Kids Eat Free', '', 'Family']], 2: [['Steak Special Tuesdays', '', 'Food special'], ['Honky Tonk Trivia Tuesday', '18:30', 'Trivia']], 3: [['Wild Wing Wednesdays', '', 'Food special']],
    4: [['Parmi Thursdays', '', 'Food special']], 5: [['Leichhardt Live', '21:00', 'Live music']], 6: [['Leichhardt Live', '21:00', 'Live music']], 0: [['Rockin\' Sunday Brisket Roast', '', 'Food special']] };
  for (let i = 0; i < 14; i++) {
    const d = M.addDays(today, i), l = (WEEK[new Date(d + 'T12:00:00Z').getUTCDay()] || []).map((w, j) => ev('w' + i + j, w[0], w[1], w[2]));
    if (i === 5) l.unshift(ev('santa', 'Breakfast with Santa', '08:00', 'Family', { e: '10:00', one: true }));
    if (l.length) days[d] = l;
  }
  x[K('summary', 'events')] = { v: 1, from: today, okAt: L.NOW - 3600000, triedAt: L.NOW - 3600000, failedAt: 0, days };
  if (o.noToday) delete x[K('functions', 'club')];   // no function today: the card is open on a phone
  return x;
}
const shape = p => p.evaluate(() => {
  const c = document.querySelector('.ev-card'), h = c && c.querySelector('.ev-h'), up = [...document.querySelectorAll('.fn-sec-h')].find(e => /Upcoming functions/.test(e.textContent)), wl = c && c.querySelector('.ev-wk h4, .ev-wk h3');
  const cs = c && getComputedStyle(c), fd = document.querySelector('.fn-daycard'), fc = document.querySelector('.fn-card'), fcs = fc && getComputedStyle(fc), name = fc && getComputedStyle(fc.querySelector('.fn-c1 b'));
  const row = [...(c ? c.querySelectorAll('li') : [])].find(l => /Steak Special/.test(l.textContent)), lh = row && parseFloat(getComputedStyle(row).lineHeight);
  const r = c && c.getBoundingClientRect(), f = document.querySelector('.fn-daycard');
  return { boxed: !!cs && (cs.borderTopStyle !== 'none' || cs.boxShadow !== 'none' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)'), h: r ? Math.round(r.height) : 0,
    headSame: !!h && !!up && getComputedStyle(h).fontSize === getComputedStyle(up).fontSize && h.classList.contains('fn-sec-h'),
    labelGrey: !!wl && getComputedStyle(wl).color === 'rgb(85, 88, 94)', oneLine: !!row && row.getBoundingClientRect().height < lh * 1.6 + 8,
    dayFlat: !!fd && getComputedStyle(fd).boxShadow === 'none' && getComputedStyle(fd).borderTopStyle === 'none', cardRaised: !!fcs && fcs.boxShadow !== 'none',
    nameSize: name ? parseFloat(name.fontSize) : 0, firstFn: f ? Math.round(f.getBoundingClientRect().top + scrollY) : 0, page: document.documentElement.scrollHeight };
});
module.exports = {
  title: 'Functions and events: the events and the function cards are smaller and quieter',
  asked: 'Build the events and the functions events a bit smaller, and style them more according to our guidelines.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/fn', { who: 'ann', extra: fixture(L, { noToday: true }), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('Ann opens Functions and events on a 390 px phone with no function today: the events are open', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    let s = await shape(p);
    await P.check('The events are a quiet list, no box, no shadow (a function is the raised card)', () => !s.boxed);
    await P.check('The events wear the page\'s own section heading, the same size as Upcoming functions', () => s.headSame);
    await P.check('This week is a neutral grey label (nothing here asks for action, so no orange)', () => s.labelGrey);
    await P.check('A food special and its kind are one line on a phone', () => s.oneLine);
    await P.check('The events take at most 440 px on a 390 px phone (the old card took 581)', () => s.h > 0 && s.h <= 440);
    await P.check('On a phone the event names start in one straight column', () => p.evaluate(() => { const x = [...document.querySelectorAll('.ev-card .ev-n')].map(n => Math.round(n.getBoundingClientRect().left)); return x.length > 3 && Math.max(...x) - Math.min(...x) <= 1; }));
    await P.step('The same page, scrolled to the functions below', p, () => p.evaluate(() => { const d = document.querySelector('.fn-daycard'); if (d) window.scrollTo(0, d.getBoundingClientRect().top + scrollY - 80); }));
    await P.check('The function name is smaller (20.8 px, was 23.2 px) and the card is still raised', () => s.nameSize > 0 && s.nameSize <= 21 && s.cardRaised);
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'bo', width: 360, height: 780, extra: fixture(L, { noToday: true }), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.fn-card'));
    await P.step('Bo, the head chef, on a narrow 360 px phone: the functions below the events', p, () => p.evaluate(() => { const d = document.querySelector('.fn-card'); if (d) window.scrollTo(0, d.getBoundingClientRect().top + scrollY - 140); }));
    await P.check('On a 360 px phone "guests" never sits alone on a line: the count stays with it', () => p.evaluate(() => [...document.querySelectorAll('.fn-card .fn-c0')].every(e => {
      const r = document.createRange(), t = [...e.querySelectorAll('.fn-nw')].pop(); if (!t) return false; r.selectNodeContents(t); return r.getClientRects().length === 1; })));
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'ann', extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('With a function today the events stay one closed line, so Service view is on the first screen', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    await P.check('The closed line is one 44 px tap, and Service view is on the first screen', () => p.evaluate(() => {
      const d = document.querySelector('#ev-all'), sm = d && d.querySelector('summary'), sv = [...document.querySelectorAll('.fn-daycard a')].find(a => /Service view/.test(a.textContent));
      return !!d && !d.open && sm.getBoundingClientRect().height >= 44 && !!sv && sv.getBoundingClientRect().bottom <= innerHeight; }));
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1080, touch: true, extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('Fay, front of house, on the 1920 screen: the two weeks side by side, the day\'s cards below', p, () => p.evaluate(() => window.scrollTo(0, 0)), { full: true });
    s = await shape(p);
    await P.check('Both weeks are side by side, with no box round them', async () => (await p.evaluate(() => { const w = document.querySelectorAll('.ev-card .ev-wk'); return w.length === 2 && Math.abs(w[0].getBoundingClientRect().top - w[1].getBoundingClientRect().top) < 4; })) && !s.boxed);
    await P.check('The day\'s box is flat and its function cards stay raised: one raised level, not two', () => s.dayFlat && s.cardRaised);
    await P.check('The events take at most 340 px on the 1920 screen (the old card took 387)', () => s.h > 0 && s.h <= 340);
    await P.check('No sideways scroll and no page errors at 1920', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
