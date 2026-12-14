// Proof (14 Dec 2026, docs/events-options/brief.md, "Smaller and flat: the rest"): the owner asked for the rest of the
// tidy on Functions and events. Cancel is off the function cards (it is last on the function's own page) and Undo
// cancel stays on the card for its two minutes (owner, 14 Dec 2026); a function's start says "Starts 13:45" everywhere
// the kitchen reads it, so "event" means only the hotel's events; a failed read of the hotel's events has the book's own
// Try again; the function pieces read in the book's own text colours, never the hand-mixed grey. Made-up functions and
// people on the click-test stand-in.
// cd tests && npm run prove -- fn-tidy-rest
const E = require('./fn-events.proof.js');
const OLD = 'rgb(59, 58, 54)', INK = 'rgb(28, 29, 31)', MUTED = 'rgb(85, 88, 94)';
// any line on the page still in the hand-mixed grey (#3b3a36)
const oldGrey = p => p.evaluate(o => [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && getComputedStyle(e).color === o).length, OLD);
// the same week with a draft booking, so the booking list (drafts only since 13 Dec 2026) has a line of times and place
function withDraft(L) {
  const x = E.fixture(L), K = (...k) => ['kitchens', L.PIN, ...k].join('/');
  x[K('functions', 'smith')] = Object.assign({}, x[K('functions', 'wed')], { status: 'draft', name: 'Smith 50th', confBy: '', confAt: 0 });
  return x;
}
const evReads = p => p.evaluate(() => (window.__fake.reads || []).filter(r => /summary\/events/.test(r)).length);
module.exports = {
  title: 'Functions and events: Cancel off the cards, Starts on every function, Try again on the events, the book\'s own colours',
  asked: 'Do all of them now please (the rest of the Functions and events tidy).',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/fn', { who: 'bo', extra: E.fixture(L), wait: 2200 });
    await L.waitFor(p, () => document.querySelectorAll('.fn-card').length >= 2);
    await P.step('Bo, the head chef, on a 390 px phone: the function cards', p, () => p.evaluate(() => { const c = document.querySelector('.fn-card'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 120); }));
    await P.check('A card\'s small line says when the function starts ("Starts 12:00"), so "event" means only the hotel\'s events', () => p.evaluate(() => {
      const l = [...document.querySelectorAll('.fn-card .fn-c0')].map(e => e.textContent); return l.length >= 2 && l.every(t => /^Starts \d\d:\d\d/.test(t)); }));
    await P.check('What is booked and when food goes out read in the book\'s ink, not a hand-mixed grey', () => p.evaluate(i => {
      const l = [...document.querySelectorAll('.fn-card .fn-c2, .fn-card .fn-c3')]; return l.length >= 2 && l.every(e => getComputedStyle(e).color === i); }, INK));
    await P.check('Nothing on Functions and events is in the old grey', async () => (await oldGrey(p)) === 0);
    await P.check('No card has Cancel: the card ends with what is booked, so a scroll or a wet thumb never cancels a booking', () => p.evaluate(() => {
      const c = [...document.querySelectorAll('.fn-list-page .fn-card')]; return c.length >= 2 && c.every(x => !x.querySelector('[data-fn="status"]') && x.lastElementChild.tagName === 'A'); }));
    await p.context().close();

    p = await L.open(b, '#/fn/club', { who: 'bo', extra: E.fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.fn-sub'));
    await P.step('Bo opens Club lunch: the line under its name', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    await P.check('The function\'s page says "starts 12:00" too: one word for one time', () => p.evaluate(() => /· starts 12:00/.test((document.querySelector('.fn-sub') || {}).textContent || '')));
    await P.check('Nothing on the function\'s page is in the old grey', async () => (await oldGrey(p)) === 0);
    await P.step('Cancel function is still last on the function\'s own page, alone, with what it does', p, () => p.evaluate(() => { const e = document.querySelector('.fn-end'); if (e) window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 300); }));
    await P.check('The function\'s page keeps Cancel function, last and alone (the same people may cancel)', () => p.evaluate(() => !!document.querySelector('.fn-cardbox > .fn-end [data-fn="status"][data-v="cancel"][data-id="club"]')));
    if (await p.$('.fn-end [data-fn="status"][data-v="cancel"]')) await p.click('.fn-end [data-fn="status"][data-v="cancel"]');
    await L.waitFor(p, () => !!document.querySelector('.fn-end [data-fn="status"][data-v="undo"]'), null, 6000).catch(() => {});
    await p.evaluate(() => { location.hash = '#/fn'; });
    await L.waitFor(p, () => !!document.querySelector('.fn-list-page .fn-card'), null, 6000).catch(() => {});
    await P.step('Bo cancels Club lunch there, then goes back to the list: Undo cancel waits on its card', p, () => p.evaluate(() => { const c = document.querySelector('.fn-card.is-off'); if (c) window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 160); }));
    await P.check('Back on the list, the cancelled card offers Undo cancel for its two minutes, and no other card has a button', () => p.evaluate(() => {
      const c = [...document.querySelectorAll('.fn-list-page .fn-card')], u = c.filter(x => x.querySelector('.fn-card-actions [data-fn="status"][data-v="undo"]'));
      return u.length === 1 && /Club lunch/.test(u[0].textContent) && c.filter(x => x.querySelector('[data-fn="status"]')).length === 1; }));
    await p.context().close();

    p = await L.open(b, '#/functions', { who: 'fay', deviceMode: 'shared', width: 768, height: 1024, touch: true, extra: withDraft(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.fe-r2'));
    await P.step('Fay, front of house, on the kitchen tablet: a draft on the booking list', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    await P.check('The booking list says "Starts" too, in the quiet grey for a line of times and place', () => p.evaluate(m => {
      const l = [...document.querySelectorAll('.fe-r2')]; return l.length >= 1 && l.every(e => /^Starts \d\d:\d\d · food/.test(e.textContent) && getComputedStyle(e).color === m); }, MUTED));
    await P.check('No sideways scroll and no page errors on the booking list', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'ann', extra: E.fixture(L), wait: 2200, init: () => { window.__fake = window.__fake || { mode: 'ok', writes: [], reads: [] }; window.__fake.failReads = /summary\/events/; } });
    await L.waitFor(p, () => /load the hotel's events/.test((document.querySelector('.ev-card') || {}).textContent || ''));
    await P.step('Ann on a 390 px phone when the hotel\'s events could not be read (a bad signal)', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    await P.check('A failed read says so in the book\'s own failed-read line, with Try again', () => p.evaluate(() => !!document.querySelector('.ev-card p.p-err.p-readerr button[data-fn="ev-retry"]') && !/Nothing on at the hotel/.test(document.querySelector('.ev-card').textContent)));
    const before = await evReads(p);
    await p.evaluate(() => { window.__fake.failReads = null; });
    await P.step('The signal is back and Ann taps Try again: the events come in at once', p, async () => {
      if (await p.$('[data-fn="ev-retry"]')) await p.click('[data-fn="ev-retry"]');
      await L.waitFor(p, () => /Family Sundays/.test((document.querySelector('.ev-card') || {}).textContent || ''), null, 4000).catch(() => {});
    });
    await P.check('Try again reads the events once, now, and shows them (not after a 5 minute wait)', async () => (await evReads(p)) - before === 1 && !(await p.$('.ev-card .p-err')) && /Family Sundays/.test(await p.evaluate(() => (document.querySelector('.ev-card') || {}).textContent || '')));
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
