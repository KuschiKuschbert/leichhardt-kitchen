// Proof (17 Dec 2026, docs/show-nights-options/brief.md, the fix before the season): the hotel's ticketed shows keep
// their own read time. A night the ticket search could not be read, but What's On could, the card keeps last night's
// shows and says so, instead of looking up to date. Made-up shows on the click-test stand-in.
// cd tests && npm run prove -- shows-read
const A = require('./events-acts.proof.js');
function fixture(L) {
  const x = A.fixture(L, { noToday: true }), k = Object.keys(x).find(s => /summary\/events$/.test(s));
  // What's On read an hour ago; the ticket search last answered two days ago and failed tonight
  x[k] = Object.assign({}, x[k], { tixOkAt: L.NOW - 2 * 86400000, tixFailedAt: L.NOW - 3600000 });
  return x;
}
const text = p => p.evaluate(() => (document.querySelector('.ev-card') || {}).textContent || '');
module.exports = {
  title: 'Functions and events: the shows say when the ticket list could not be read',
  asked: 'Yes, fix it (the shows looked up to date after a night the ticket list could not be read).',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/fn', { who: 'ann', extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('Ann on a 390 px phone, the morning after the ticket list could not be read', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    let t = await text(p);
    await P.check('The card says the shows could not be read last night, and which day they are from', () => /Couldn't read the hotel's ticketed shows last night\. The shows below are from \w{3} \d{1,2} \w{3}\./.test(t));
    await P.check('The shows and the usual week still show (never an empty list)', () => /Solo Singer/.test(t) && /Parmi Thursdays/.test(t));
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1080, touch: true, extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('Fay, front of house, on the 1920 screen: the same line, once, above both weeks', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    t = await text(p);
    await P.check('Said once at 1920 too', () => (t.match(/Couldn't read the hotel's ticketed shows/g) || []).length === 1);
    await P.check('No sideways scroll and no page errors at 1920', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
