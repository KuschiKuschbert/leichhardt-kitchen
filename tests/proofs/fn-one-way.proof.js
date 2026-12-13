// Proof (13 Dec 2026): one page for functions. The chef hat had Functions (the booking list) for anyone who may book,
// with Functions and events one tap further behind its Kitchen view button, and both listed the coming functions. Now
// everyone has the one Functions and events tile; someone who may book finds New function and Drafts at its top and
// Past, cancelled and deleted at its foot, and the booking list keeps only those. Made-up people on the stand-in.
// cd tests && npm run prove -- fn-one-way
const { fixture } = require('./fn-events.proof.js');
function withBooking(L) {
  const x = fixture(L), k = ['kitchens', L.PIN, 'config', 'main'].join('/');
  x[k] = Object.assign({}, x[k], { fnIds: ['bo', 'fay'] });   // Bo, the head chef, is ticked for Functions too
  return x;
}
const hat = async (p, L) => { await p.evaluate(() => { const g = document.querySelector('.nt-got'); if (g) g.click(); }); await p.click('.wtop-who'); await L.settle(p, 300); };
const tiles = p => p.evaluate(() => [...document.querySelectorAll('.wm .wm-tile')].filter(a => /Functions/.test(a.textContent)).map(a => ({ t: a.querySelector('b').textContent, h: a.getAttribute('href') })));
module.exports = {
  title: 'Functions: one page, Functions and events, with New function and Drafts at its top',
  asked: 'Functions seems doubled up: the chef hat says Functions, not the new Functions and events, it opens a view with just functions and a Kitchen view button. Can we simplify the workflow a bit more? (Chosen: one page.)',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/prep', { who: 'bo', extra: withBooking(L), wait: 2200 });
    await P.step('Bo, head chef and ticked for Functions, opens the chef hat on a 390 px phone', p, () => hat(p, L));
    await P.check('The chef hat has one functions tile, and it says Functions and events', async () => { const t = await tiles(p); return t.length === 1 && t[0].t === 'Functions and events' && t[0].h === '#/fn'; });
    await P.step('Bo taps Functions and events', p, async () => { await p.click('.wm .wm-tile[href="#/fn"]'); await L.settle(p, 900); await p.evaluate(() => window.scrollTo(0, 0)); });
    await P.check('New function and Drafts sit at the top, above the events and the days, on the first screen', () => p.evaluate(() => {
      const n = document.querySelector('#main .fn-manage a[href="#/functions/new"]'), d = document.querySelector('#main .fn-manage a[href="#/functions"]'), ev = document.querySelector('.ev-card') || document.querySelector('.fn-daycard');
      return !!n && !!d && !!ev && n.getBoundingClientRect().bottom <= ev.getBoundingClientRect().top + 1 && n.getBoundingClientRect().bottom <= innerHeight; }));
    await P.step('Bo taps the wedding: its sheet, with Change this function', p, async () => { await p.click('#main .fn-cards a[href="#/fn/wed"]'); await L.settle(p, 900); await p.evaluate(() => { const a = [...document.querySelectorAll('#main a')].find(x => x.textContent === 'Change this function'); if (a) a.scrollIntoView({ block: 'center' }); }); });
    await P.check('A function is changed from its own sheet', () => p.evaluate(() => [...document.querySelectorAll('#main a')].some(x => x.textContent === 'Change this function' && x.getAttribute('href') === '#/functions/wed')));
    await P.step('Back on Functions and events, Bo scrolls to the foot', p, async () => { await p.goto(L.BASE + '#/fn'); await L.settle(p, 900); await p.evaluate(() => { const a = document.querySelector('#main .fn-past'); if (a) a.scrollIntoView({ block: 'center' }); }); await L.settle(p, 200); });
    await P.check('Past, cancelled and deleted functions are one quiet line at the foot', () => p.evaluate(() => !!document.querySelector('#main .fn-past a[href="#/functions/past"]')));
    await P.step('Bo taps Drafts: the booking list, drafts first, no Coming up', p, async () => { await p.evaluate(() => window.scrollTo(0, 0)); await p.click('#main .fn-manage a[href="#/functions"]'); await L.settle(p, 1200); await p.evaluate(() => window.scrollTo(0, 0)); });
    await P.check('The booking list opens on Drafts, has no Coming up, and its way back says Functions and events, not Kitchen view', () => p.evaluate(() => {
      const r = document.getElementById('fe-root'), h = r && r.querySelector('h2#rtitle'), back = r && r.querySelector('.fe-head a[href="#/fn"]'), on = r && r.querySelector('[data-fe="chip"][aria-pressed="true"]');
      return !!h && h.textContent === 'Drafts and past functions' && !!back && back.textContent === 'Functions and events' && !!on && on.dataset.v === 'draft' && !/Coming up|Kitchen view/.test(r.textContent); }));
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'ann', extra: withBooking(L), wait: 2200 });
    await P.step('Ann, a cook who does not book, on Functions and events', p);
    await P.check('A cook has the one Functions and events tile, and no New function, Drafts or past line', async () => {
      await hat(p, L); const t = await tiles(p); await p.keyboard.press('Escape'); await L.settle(p, 200);
      return t.length === 1 && t[0].t === 'Functions and events' && !(await p.$('#main .fn-manage')) && !(await p.$('#main .fn-past')); });
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1080, touch: true, extra: withBooking(L), wait: 2200 });
    await P.step('Fay, front of house, on the 1920 front of house screen', p);
    await P.check('On the front of house screen New function and Drafts sit at the top and the events still show', () => p.evaluate(() => {
      const m = document.querySelector('#main .fn-manage a'), ev = document.querySelector('.ev-card');
      return !!m && !!ev && m.getBoundingClientRect().bottom <= ev.getBoundingClientRect().top && m.getBoundingClientRect().bottom <= innerHeight; }));
    await p.context().close();
  }
};
