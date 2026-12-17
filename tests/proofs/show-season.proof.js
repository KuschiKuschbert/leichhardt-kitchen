// Proof (17 Dec 2026, docs/show-nights-options/brief.md, the mix M the owner chose): the hotel's ticketed shows on
// Functions and events say their genre, a cancelled show says so in words, a show with two sessions is one row, and
// every show past the card's 14 days waits behind one closed line, Shows ahead, at the card's foot. No new chip, tab
// or page. Made-up shows and acts on the click-test stand-in.
// cd tests && npm run prove -- show-season
const M = require('../../js/functions.js'), A = require('./events-acts.proof.js');
function fixture(L) {
  const x = A.fixture(L), k = Object.keys(x).find(s => /summary\/events$/.test(s)), today = L.ymd(new Date(L.NOW)), D = n => M.addDays(today, n);
  const r = JSON.parse(JSON.stringify(x[k])), G = { 'oz-1': 'Acoustic, rock', 'oz-2': 'Pop, DJ' };
  Object.values(r.days).forEach(l => l.forEach(e => { if (G[e.id]) e.g = G[e.id]; }));
  const y2 = String(+today.slice(0, 4) + 1);
  // the season as the night job writes it: every show from today on, a cancelled one marked, never in the days
  r.shows = [
    { id: 'oz-9', d: today, t: '19:30', n: 'Solo Busker - Unplugged Night', k: 'Concert', g: 'Acoustic', x: 'c' },
    { id: 'oz-1', d: D(2), t: '19:00', n: 'Solo Singer - The Songbook: Unplugged', a: 'with A Guest (Old Band)', k: 'Concert', g: 'Acoustic, rock' },
    { id: 'oz-2', d: D(4), t: '21:00', n: 'Summer Party', a: 'with DJ Example and special guests', k: 'Live music', g: 'Pop, DJ' },
    { id: 'oz-3', d: D(9), t: '18:00', n: 'A Comic - Show and Tell', k: 'Comedy' },
    { id: 'oz-4', d: D(16), t: '21:00', n: 'No Strings: Party Night', k: 'Live music', g: 'Pop, rock' },
    { id: 'oz-5', d: D(42), t: '20:00', n: 'Rapper Example - Summer Tour', a: 'with special guest A Support', k: 'Concert', g: 'Hip hop, rap' },
    { id: 'oz-6', d: D(63), t: '19:00', n: 'Example Tribute Show', k: 'Concert', g: 'Tribute, rock' },
    { id: 'oz-7', d: D(95), t: '19:00', n: 'Reggae Example - Regional Tour', a: 'with special guests A Pie', k: 'Concert', g: 'Reggae, indie', x: 'c' },
    { id: 'oz-8', d: D(150), t: '18:00', n: 'Another Comic - Show and Tell', k: 'Comedy' },
    { id: 'oz-10', d: D(150), t: '20:00', n: 'Another Comic - Show and Tell', k: 'Comedy' },
    { id: 'oz-11', d: y2 + '-11-20', t: '19:00', n: 'A Fourth Comic - Full Circle', k: 'Comedy' }];
  x[k] = r;
  return x;
}
const sv = p => p.evaluate(() => { const a = [...document.querySelectorAll('.fn-daycard a, .fn-page a')].find(e => /Service view/.test(e.textContent)); return a ? Math.round(a.getBoundingClientRect().top) : -1; });
const txt = (p, s) => p.evaluate(q => ((document.querySelector(q) || {}).textContent || '').replace(/\s+/g, ' ').trim(), s);
module.exports = {
  fixture,
  title: 'Functions and events: the shows ahead, their genre, and a cancelled show in words',
  asked: 'Take the events and their acts further, kitchen first, no new chip or page. "I take the recommendation" (the mix M).',
  async run(P) {
    const { L, b } = P;
    let p = await L.open(b, '#/fn', { who: 'ann', extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    await P.step('Ann on a 390 px phone with a function today: tonight\'s show was cancelled', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    await P.check('The closed line says tonight\'s show is cancelled, in words', async () => /Today: Cancelled: 19:30 Solo Busker/.test(await txt(p, '#ev-all summary')));
    const top = await sv(p);
    await P.check('Service view is still on the first screen (top ' + top + ' of 844)', () => top > 0 && top < 844 - 48);
    await p.click('#ev-all summary'); await L.settle(p, 200);
    await P.check('Opened: the genre on a show\'s line', async () => /Concert · Acoustic, rock · one-off/.test(await txt(p, '.ev-card')));
    await P.check('Shows ahead waits closed at the card\'s foot and says what is inside', async () => /^Shows ahead\s?5 shows, to \d{1,2} \w{3} · 1 cancelled$/.test(await txt(p, '#ev-ahead summary')) && await p.evaluate(() => !document.querySelector('#ev-ahead').open));
    await p.click('#ev-ahead summary'); await L.settle(p, 200);
    await P.step('One tap on Shows ahead: every show past the two weeks, each date with its month', p, () => p.evaluate(() => document.querySelector('#ev-ahead').scrollIntoView({ block: 'start' })));
    const far = await txt(p, '#ev-ahead');
    await P.check('A far cancelled show says so in words, nothing struck', async () => /Cancelled: Reggae Example/.test(far) && await p.evaluate(() => getComputedStyle(document.querySelector('#ev-ahead .ev-off .ev-n')).textDecorationLine === 'none'));
    await P.check('Two sessions one night are one row that says "2 shows"', () => (far.match(/Another Comic - Show and Tell/g) || []).length === 1 && /Comedy · 2 shows/.test(far));
    await P.check('A year line where the year turns', async () => (await p.evaluate(() => [...document.querySelectorAll('#ev-ahead .ev-yr')].map(e => e.textContent))).length === 1);
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1080, touch: true, extra: fixture(L), wait: 2200 });
    await L.waitFor(p, () => !!document.querySelector('#ev-ahead'));
    await P.step('Fay, front of house, on the 1920 screen: both weeks, Shows ahead closed under them', p, () => p.evaluate(() => window.scrollTo(0, 0)));
    const top2 = await sv(p);
    await P.check('Service view is still on the first screen at 1920 (top ' + top2 + ' of 1080)', () => top2 > 0 && top2 < 1080 - 48);
    await p.click('#ev-ahead summary'); await L.settle(p, 200);
    await P.step('One tap: the shows in two columns, and the line stays to shut them again', p, () => p.evaluate(() => document.querySelector('#ev-ahead').scrollIntoView({ block: 'center' })));
    await P.check('Two columns, its line still there', async () => p.evaluate(() => { const d = document.querySelector('#ev-ahead'); return getComputedStyle(d.querySelector('ul')).columnCount === '2' && d.querySelector('summary').getClientRects().length === 1; }));
    await P.check('No sideways scroll and no page errors at 1920', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();
  }
};
