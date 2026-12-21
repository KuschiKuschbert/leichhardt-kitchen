// Proof (21 Dec 2026, docs/fn-next-options/brief.md, the mix M the owner chose: "Yeah"): dietary needs as counts and
// each platter's allergens. Fay types 2 coeliac, 1 nut allergy and 3 vegetarian beside the notes; the board says
// Dietary needs on every round, counts first, the allergies bold, then the notes whole; a function with nothing entered
// gets one quiet line; the name opens the allergens by platter; the front of house screen shows them beside the round;
// the card, Home and the run sheet say the same; the largest booking's A4 pages side by side. Made-up kitchen on the stand-in.
// cd tests && npm run prove -- fn-dietary-needs
const DAY = 86400000;
function fixture(L, diet) {
  const M = require('../../js/functions.js');
  const key = p => ['kitchens', L.PIN].concat(p).join('/'), today = L.ymd(new Date(L.NOW)), tomorrow = M.addDays(today, 1), at = (d, hm) => M.kat(d, M.hmMin(hm));
  const people = [
    { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
    { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
    { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
  ];
  const fn = (name, date, start, rounds, lines, notes, d) => {
    const f = { v: 1, status: 'confirmed', name, date, start: at(date, start), st: false, loc: 'Function room', guests: 80, gu: false, mode: rounds.length > 1 ? 'stag' : 'all',
      notes, kc: '', kcBy: '', kcAt: 0, rounds: rounds.map(r => ({ at: at(date, r), note: '' })),
      lines: lines.map(([rid, name, a]) => ({ rid, name, unit: 'platter', spec: '', fp: '', qty: a.reduce((s, x) => s + x, 0), u: M.toU(a) })),
      was: {}, chg: [], cBy: 'fay', cAt: L.NOW - DAY, confBy: 'fay', confAt: L.NOW - DAY, by: 'fay', upd: L.NOW - 3600000 };
    if (d) f.diet = d;
    return M.derive(f);
  };
  return {
    [key(['config', 'main'])]: { people, headId: 'sam', sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'fay'], fnIds: ['fay'], showBadges: true },
    [key(['staffpins', 'fay'])]: { hash: L.sha('lk:fay:5151') }, [key(['pinset', 'fay'])]: { at: 1 },
    [key(['drinks', 'fay'])]: { kind: 'flat', at: 1, by: 'fay' },
    [key(['functions', 'jones'])]: fn('Jones wedding', today, '14:00', ['14:20', '15:00', '15:40'],
      [['antipasto-platter', 'Antipasto Platter', [2, 1, 1]], ['pizza-platter', 'Pizza Platter', [2, 2, 2]], ['seafood-platter', 'Seafood Platter', [1, 1, 0]]],
      'Coeliac guests at table 4: keep their platter apart. Nut allergy at table 9.', diet),
    [key(['functions', 'club'])]: fn('Club lunch', today, '14:00', ['14:40'], [['antipasto-platter', 'Antipasto Platter', [3]]], '', ''),
    [key(['functions', 'big'])]: fn('Big wedding', M.addDays(today, 3), '17:30', ['18:00', '18:20', '18:40', '19:00', '19:20', '19:40', '20:00', '20:20'],
      [['pizza-platter', 'Pizza Platter', [2, 2, 2, 2, 2, 2, 2, 2]], ['aussie-platter', 'Aussie Platter', [1, 1, 1, 1, 1, 1, 1, 1]], ['vege-platter', 'Vege Platter', [1, 1, 1, 1, 1, 1, 1, 1]],
       ['yumcha-platter', 'Yumcha Platter', [1, 1, 1, 1, 1, 1, 1, 1]], ['antipasto-platter', 'Antipasto Platter', [1, 1, 1, 1, 1, 1, 1, 1]], ['seafood-platter', 'Seafood Platter', [1, 1, 1, 1, 1, 1, 1, 1]]],
      'Coeliac guests at tables 2 and 7: their platters go out first, on the marked boards. Nut allergy at table 9. Speeches at 19:30, hold the round.', diet ? 'coeliac:6;nut:2;gf:4;dairy:3;other:1;vegan:5;veg:12;' : ''),
    [key(['functions', 'smith'])]: fn('Smith 60th', tomorrow, '18:00', ['18:30'], [['pizza-platter', 'Pizza Platter', [4]]], 'Speeches at 19:00.', diet ? 'gf:4;vegan:2;' : '')
  };
}
module.exports = {
  title: 'Functions: dietary needs as counts, and each platter\'s allergens',
  asked: 'Build the recommended mix for dietary needs and allergens ("Yeah").',
  async run(P) {
    const { L, b } = P;
    const all = fixture(L, 'coeliac:2;nut:1;veg:3;'), seeded = Object.fromEntries(Object.entries(all).filter(([k]) => !/functions\/big$/.test(k)));
    // the form: Fay types the counts beside the notes
    let p = await L.open(b, '#/functions/jones', { who: 'fay', extra: fixture(L, ''), wait: 1500 });
    await P.step('Fay opens the Jones wedding: a box for each dietary need, beside the notes', p, async () => {
      await L.waitFor(p, () => !!document.querySelector('[data-ff="dt_coeliac"]'), null, 6000);
      for (const [k, v] of [['coeliac', '2'], ['nut', '1'], ['veg', '3']]) { await p.fill('[data-ff="dt_' + k + '"]', v); await p.$eval('[data-ff="dt_' + k + '"]', e => e.dispatchEvent(new Event('change', { bubbles: true }))); }
      await p.evaluate(() => document.querySelector('.fe-diet').scrollIntoView({ block: 'start' }));
    });
    await P.check('The form has a box for each need, the allergies first', async () => (await p.$$eval('.fe-diet-n', l => l.map(x => x.textContent.trim()))).join() === 'Coeliac,Nut allergy,Gluten free,Dairy free,Other allergy,Vegan,Vegetarian');
    await L.tap(p, '[data-fe="save"]').catch(() => {}); await L.settle(p, 900);
    await P.check('Save keeps 2 coeliac, 1 nut allergy and 3 vegetarian on the booking', async () => (((await p.evaluate(() => window.__fake.dump()))[['kitchens', L.PIN, 'functions', 'jones'].join('/')] || {}).diet) === 'coeliac:2;nut:1;veg:3;');
    await p.context().close();

    // the board on a phone
    p = await L.open(b, '#/fn/now', { who: 'ann', extra: seeded, width: 390, height: 844, wait: 1500 });
    await P.step('The board on a phone: Dietary needs on every round, counts first, then the notes; the club lunch says not entered', p, () => L.waitFor(p, () => !!document.querySelector('.fn-svc-board .fn-svc-row'), null, 6000));
    const first = async () => ((await L.txt(p, '.fn-svc-board .fn-svc-row .fn-svc-dt')) || '').replace(/\s+/g, ' ').trim();
    await P.check('A round says 2 coeliac, 1 nut allergy, 3 vegetarian, then the notes whole', async () => (await first()) === '2 coeliac, 1 nut allergy, 3 vegetarian. Coeliac guests at table 4: keep their platter apart. Nut allergy at table 9.');
    await P.check('The coeliac and nut allergy counts are bold, vegetarian is not', async () => (await p.$$eval('.fn-svc-board .fn-svc-row:first-child .fn-svc-dt b', l => l.map(x => x.textContent))).join() === '2 coeliac,1 nut allergy');
    await P.check('A function with nothing entered says "not entered", never 0 or none', async () => (await p.$$eval('.fn-svc-diet.is-none .fn-svc-dt', l => l.map(x => x.textContent))).join() === 'not entered');
    await P.check('"Allergens: tap Jones wedding." once, on its first round', async () => (await p.$$eval('.fn-svc-tap', l => l.map(x => x.textContent))).filter(x => /Jones/.test(x)).length === 1);
    await P.step('Tapping the name opens the sheet: the allergens by platter below Next out', p, async () => {
      await p.click('.fn-svc-board .fn-svc-name[data-id="jones"]'); await L.settle(p, 500);
      await L.waitFor(p, () => !!document.querySelector('.fn-sheet .fn-alg'), null, 6000);
      await p.evaluate(() => { const h = [...document.querySelectorAll('.fn-sheet h3')].filter(x => /Allergens/.test(x.textContent))[0]; if (h) h.scrollIntoView({ block: 'center' }); });
    });
    await P.check('The sheet never says "no allergens found" and says to check the supplier labels', async () => { const t = await p.$eval('.fn-sheet', e => e.textContent); return !/no allergens found/i.test(t) && /Check the supplier labels before answering a guest/.test(t); });
    await P.check('No sideways scroll and no page errors at 390', async () => !(await L.overflow(p)) && p.errors.length === 0);
    await p.context().close();

    // the front of house screen
    p = await L.open(b, '#/fn/now', { who: 'ann', extra: seeded, width: 1920, height: 1080, wait: 1500 });
    await P.step('The front of house screen: the allergens beside the function\'s first round, inside its own row', p, () => L.waitFor(p, () => !!document.querySelector('.fn-svc-board .fn-svc-row'), null, 6000));
    await P.check('On the big screen the allergens sit beside the first round, inside its row', async () => p.evaluate(() => { const r = document.querySelector('.fn-svc-board .fn-svc-row'), s = r && r.querySelector('.fn-svc-alg');
      if (!s || !s.offsetParent) return false; const a = s.getBoundingClientRect(), b = r.getBoundingClientRect(); return a.bottom <= b.bottom + 0.5 && a.left > b.left + b.width / 3; }));
    await p.context().close();

    // the #/fn card and Home
    p = await L.open(b, '#/fn', { who: 'ann', extra: seeded, width: 390, wait: 1500 });
    await P.step('Functions: the card says Dietary needs, counts first, shown whole', p, () => L.waitFor(p, () => !!document.querySelector('.fn-card'), null, 6000));
    await P.check('The card\'s line starts with Dietary needs 2 coeliac', async () => /^Dietary needs 2 coeliac, 1 nut allergy, 3 vegetarian/.test(((await L.txt(p, '.fn-card .fn-cnote')) || '').replace(/\s+/g, ' ').trim()));
    await p.context().close();
    p = await L.open(b, '#/', { who: 'ann', extra: Object.fromEntries(Object.entries(seeded).filter(([k]) => !/functions\/(jones|club)$/.test(k))), width: 390, wait: 1500 });
    await P.step('Home: Function tomorrow has one Dietary needs row, counts then the notes', p, async () => {
      await L.waitFor(p, () => !!document.querySelector('#fn-hm .fn-hu-facts'), null, 6000);
      await p.evaluate(() => document.querySelector('#fn-hm').scrollIntoView({ block: 'start' }));
    });
    await P.check('Home says Dietary needs 4 gluten free, 2 vegan', async () => (await p.$$eval('#fn-hm .fn-hu-facts > div', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()))).some(x => /^Dietary needs4 gluten free, 2 vegan/.test(x)));
    await p.context().close();

    // the run sheet
    p = await L.open(b, '#/fn/jones', { who: 'ann', extra: seeded, width: 768, height: 1100, wait: 1500 });
    await P.step('The run sheet: Dietary needs boxed at the top, the allergens by platter at the end', p, async () => {
      await L.waitFor(p, () => !!document.querySelector('[data-fn="print"]'), null, 6000);
      await p.evaluate(() => { window.print = () => {}; });
      await p.click('[data-fn="print"]'); await L.settle(p, 500);
      await p.emulateMedia({ media: 'print' }); await L.settle(p, 300);
    }, { full: true });
    await P.check('The run sheet has a boxed Dietary needs and Allergens by platter', async () => !!(await p.$('#fn-print .fn-paper-diet')) && /Allergens by platter/i.test(await p.$eval('#fn-print', e => e.textContent)));
    await p.context().close();

    // the largest kind of booking (6 platters, 8 rounds, every need) printed on A4: each page side by side
    p = await L.open(b, '#/fn/big', { who: 'ann', extra: all, width: 768, height: 1100, wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('[data-fn="print"]'), null, 6000);
    await p.evaluate(() => { window.print = () => {}; });
    await p.click('[data-fn="print"]'); await L.settle(p, 500);
    await p.emulateMedia({ media: 'print' }); await L.settle(p, 300);
    const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lk-a4-'));
    // the order on the sheet: Dietary needs (with the counts) before the first round, Allergens by platter after the totals
    const order = await p.$eval('#fn-print', e => { const t = e.innerText.toUpperCase(), at = w => t.indexOf(w);
      return at('DIETARY NEEDS') >= 0 && at('DIETARY NEEDS') < at('SEND IN THIS ORDER') && /6 COELIAC/.test(t) && at('ALLERGENS BY PLATTER') > at('TOTAL BOOKED'); });
    fs.writeFileSync(path.join(dir, 'a4.pdf'), await p.pdf({ preferCSSPageSize: true, printBackground: false }));
    cp.execFileSync('pdftoppm', ['-r', '60', '-png', path.join(dir, 'a4.pdf'), path.join(dir, 'pg')]);
    const pages = fs.readdirSync(dir).filter(f => /^pg.*\.png$/.test(f)).sort();
    const imgs = pages.map(f => 'data:image/png;base64,' + fs.readFileSync(path.join(dir, f)).toString('base64'));
    fs.rmSync(dir, { recursive: true, force: true });
    await p.context().close();
    p = await L.open(b, '#/', { who: 'ann', extra: seeded, width: 1100, height: 760, wait: 300 });
    await P.step('The largest booking on A4: ' + imgs.length + ' page' + (imgs.length > 1 ? 's' : '') + ' (6 platters, 8 rounds, every need)', p, async () => {
      await p.setContent('<body style="margin:0;padding:12px;background:#ccc;display:flex;gap:12px;align-items:flex-start">' +
        imgs.map((u, i) => '<figure style="margin:0;font:14px sans-serif"><img src="' + u + '" style="display:block;width:500px;background:#fff;border:1px solid #888"><figcaption>Page ' + (i + 1) + '</figcaption></figure>').join('') + '</body>');
      await L.settle(p, 300);
    }, { full: true });
    await P.check('The largest booking: Dietary needs with the counts before the first round, the allergens after the totals', async () => order);
    await p.context().close();
  }
};
