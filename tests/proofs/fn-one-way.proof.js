// Proof (13 Dec 2026): one way into functions. The chef hat had Functions (the booking list) for anyone who may book,
// with Functions and events one tap further behind its Kitchen view button. Now everyone has the one Functions and
// events tile, and Manage functions sits at the top of that page. Made-up people on the click-test stand-in.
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
  title: 'Functions: one way in, Functions and events, with Manage functions at its top',
  asked: 'In the chef hat menu I see Functions, not the new Functions and events. It opens a view with just functions, and then there is a button for Kitchen view. Something is doubled up.',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/prep', { who: 'bo', extra: withBooking(L), wait: 2200 });
    await P.step('Bo, head chef and ticked for Functions, opens the chef hat on a 390 px phone', p, () => hat(p, L));
    await P.check('The chef hat has one functions tile, and it says Functions and events', async () => { const t = await tiles(p); return t.length === 1 && t[0].t === 'Functions and events' && t[0].h === '#/fn'; });
    await P.step('Bo taps Functions and events', p, async () => { await p.click('.wm .wm-tile[href="#/fn"]'); await L.settle(p, 900); await p.evaluate(() => window.scrollTo(0, 0)); });
    await P.check('Functions and events opens, with Manage functions at the top, above the events and the days', () => p.evaluate(() => {
      const h = document.getElementById('rtitle'), m = document.querySelector('#main .fn-manage a[href="#/functions"]'), ev = document.querySelector('.ev-card') || document.querySelector('.fn-daycard');
      return !!h && h.textContent === 'Functions and events' && !!m && !!ev && m.getBoundingClientRect().bottom <= ev.getBoundingClientRect().top + 1 && m.getBoundingClientRect().bottom <= innerHeight; }));
    await P.step('Bo taps Manage functions: the booking list', p, async () => { await p.click('#main .fn-manage a'); await L.settle(p, 1200); await p.evaluate(() => window.scrollTo(0, 0)); });
    await P.check('The booking list is called Manage functions, and its button back says Functions and events, not Kitchen view', () => p.evaluate(() => {
      const r = document.getElementById('fe-root'), h = r && r.querySelector('h2#rtitle'), back = r && r.querySelector('.fe-head a[href="#/fn"]');
      return !!h && h.textContent === 'Manage functions' && !!back && back.textContent === 'Functions and events' && !/Kitchen view/.test(r.textContent); }));
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'ann', extra: withBooking(L), wait: 2200 });
    await P.step('Ann, a cook who does not book, on Functions and events', p);
    await P.check('A cook still has the one Functions and events tile, and no Manage functions', async () => {
      await hat(p, L); const t = await tiles(p); await p.keyboard.press('Escape'); await L.settle(p, 200);
      return t.length === 1 && t[0].t === 'Functions and events' && !(await p.$('#main .fn-manage')); });
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1080, touch: true, extra: withBooking(L), wait: 2200 });
    await P.step('Fay, front of house, on the 1920 front of house screen', p);
    await P.check('On the front of house screen Manage functions sits at the top and the events still show', () => p.evaluate(() => {
      const m = document.querySelector('#main .fn-manage a'), ev = document.querySelector('.ev-card');
      return !!m && !!ev && m.getBoundingClientRect().bottom <= ev.getBoundingClientRect().top && m.getBoundingClientRect().bottom <= innerHeight; }));
    await p.context().close();
  }
};
