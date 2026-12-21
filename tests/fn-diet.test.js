// Dietary needs as counts and each platter's allergens (the mix M, owner 21 Dec 2026, docs/fn-next-options/brief.md).
// The form has a box per need beside the notes; an empty box is not entered, never 0. The board says "Dietary needs" on
// every round and trip, counts first with the allergies bold, then the notes whole; nothing entered is one quiet line.
// Each function's first round names its allergens: "Allergens: tap <name>." on a phone, beside the round inside its own
// row on the front of house screen. The sheet, the card, Home and the run sheet say the same. All records are made up.
const L = require('./lib'), M = require('../js/functions.js');
const { R, ok } = L.results(), { tap } = L;
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const today = L.ymd(new Date(L.NOW)), tomorrow = M.addDays(today, 1), at = (d, hm) => M.kat(d, M.hmMin(hm));
const hm = m => { const t = new Date(L.NOW + m * 60000 + 36000000); return String(t.getUTCHours()).padStart(2, '0') + ':' + String(t.getUTCMinutes()).padStart(2, '0'); };
const PEOPLE = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'fay', name: 'Fay', role: 'fnc', add: false, tick: false, del: false, fn: true, active: true }
];
const CFG = { people: PEOPLE, headId: 'sam', sousIds: ['sam'], pingIds: ['sam'], staffIds: ['sam', 'ann', 'fay'], fnIds: ['fay'], showBadges: true };
const base = {
  [key(['config', 'main'])]: CFG,
  [key(['staffpins', 'fay'])]: { hash: L.sha('lk:fay:5151') }, [key(['pinset', 'fay'])]: { at: 1 },
  [key(['drinks', 'fay'])]: { kind: 'flat', at: 1, by: 'fay' }
};
function fn(o) {
  const date = o.date || today, rounds = (o.rounds || [hm(20)]).map(x => ({ at: at(date, x), note: '' }));
  const f = { v: 1, status: 'confirmed', name: o.name, date, start: at(date, o.start || hm(-30)), st: false, loc: 'Function room', guests: 60, gu: false,
    mode: rounds.length > 1 ? 'stag' : 'all', notes: o.notes || '', kc: '', kcBy: '', kcAt: 0, rounds,
    lines: (o.lines || [['antipasto-platter', 'Antipasto Platter', [3]]]).map(([rid, name, a]) => ({ rid, name, unit: 'platter', spec: '', fp: '', qty: a.reduce((s, x) => s + x, 0), u: M.toU(a) })),
    was: {}, chg: [], cBy: 'fay', cAt: L.NOW - 86400000, confBy: 'fay', confAt: L.NOW - 86400000, by: 'fay', upd: L.NOW - 3600000 };
  if (o.diet != null) f.diet = o.diet;
  return M.derive(f);
}
const F = {
  jones: fn({ name: 'Jones wedding', rounds: [hm(20), hm(60), hm(100)], diet: 'coeliac:2;nut:1;veg:3;', notes: 'Coeliac guests at table 4: keep their platter apart.',
    lines: [['antipasto-platter', 'Antipasto Platter', [2, 1, 1]], ['pizza-platter', 'Pizza Platter', [2, 2, 2]], ['gone-platter', 'Gone Platter', [1, 0, 0]]] }),
  club: fn({ name: 'Club lunch', rounds: [hm(40)] }),
  smith: fn({ name: 'Smith 60th', date: tomorrow, rounds: ['18:00'], diet: 'gf:4;vegan:2;', notes: 'Speeches at 19:00.' })
};
const extra = (fs = F) => Object.assign({}, base, ...Object.keys(fs).map(id => ({ [key(['functions', id])]: fs[id] })));
const store = p => p.evaluate(() => window.__fake.dump());
const flat = s => String(s || '').replace(/\s+/g, ' ').trim();
const setV = async (p, sel, v) => { await p.fill(sel, v); await p.$eval(sel, e => e.dispatchEvent(new Event('change', { bubbles: true }))); await L.settle(p, 80); };

(async () => {
  // 0. the model: one writer and one reader, in the rules' order, never 0; the Got it signature keeps a booking with none
  ok(M.dietText({ veg: 3, coeliac: 2, nut: 0, gf: '4', dairy: 2001, other: 1.5 }) === 'coeliac:2;veg:3;', 'model: only whole numbers 1 to 2000, in order, never 0');
  ok(JSON.stringify(M.dietRead('coeliac:2;nut:02;x:3;gf:5;gf:6;<b>')) === '{"coeliac":2,"gf":5}', 'model: anything else in the text is ignored, never guessed');
  const g = fn({ name: 'Sig' });
  ok(M.kitchenSig(g) === M.kitchenSig(Object.assign({}, g, { diet: '' })) && M.kitchenSig(g) !== M.kitchenSig(Object.assign({}, g, { diet: 'nut:1;' })), 'model: no counts keeps the Got it; counts added bring the card back as Changed');
  ok(M.changes(g, Object.assign({}, g, { diet: 'coeliac:2;veg:3;' })).join() === 'Dietary needs now 2 coeliac, 3 vegetarian' && M.changes(Object.assign({}, g, { diet: 'nut:1;' }), Object.assign({}, g, { diet: '' })).join() === 'Dietary needs taken off' &&
    !M.changes(g, Object.assign({}, g, { diet: '' })).length, 'model: the history says what the counts became; none to none says nothing');

  const b = await L.start();
  let p;

  // 1. the form: a box per need beside the notes, in order; empty saves nothing; 0 and 2001 are named before the save
  p = await L.open(b, '#/functions/new', { who: 'fay', extra: base, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="dt_coeliac"]'));
  const boxes = await p.$$eval('.fe-diet-n', l => l.map(x => x.textContent.trim()));
  ok(boxes.join() === 'Coeliac,Nut allergy,Gluten free,Dairy free,Other allergy,Vegan,Vegetarian', 'form: a box per need, the allergies first (' + boxes.join() + ')');
  ok(/Leave a need empty when nobody asked/.test(await L.txt(p, '.fe-diet')), 'form: says empty is not entered');
  const side = await p.evaluate(() => { const d = document.querySelector('.fe-diet'), n = document.getElementById('fe-notes'); return !!(d && n && d.parentNode === n.closest('.fe-side') && (d.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  ok(side, 'form: the boxes sit beside the notes, above them');
  const h44 = await p.$eval('[data-ff="dt_coeliac"]', e => e.getBoundingClientRect().height);
  ok(h44 >= 44, 'form: each box takes a 44 px thumb (' + h44 + ')');
  await setV(p, '#fe-name', 'Diet draft');
  await setV(p, '[data-ff="dt_coeliac"]', '0');
  await tap(p, '[data-fe="save"]'); await L.settle(p, 400);
  ok(/Coeliac: leave it empty when nobody asked/.test(await L.txt(p, '#fe-e-dt_coeliac') || '') && !Object.values(await store(p)).some(x => x && x.name === 'Diet draft'), 'form: 0 is named and not saved (empty means nobody asked)');
  await setV(p, '[data-ff="dt_coeliac"]', '2001');
  await tap(p, '[data-fe="save"]'); await L.settle(p, 400);
  ok(/Coeliac: a whole number up to 2000/.test(await L.txt(p, '#fe-e-dt_coeliac') || ''), 'form: 2001 is named before the save');
  await setV(p, '[data-ff="dt_coeliac"]', '2');
  await setV(p, '[data-ff="dt_veg"]', '3');
  await tap(p, '[data-fe="save"]'); await L.settle(p, 800);
  let d = Object.values(await store(p)).filter(x => x && x.name === 'Diet draft')[0] || {};
  ok(d.diet === 'coeliac:2;veg:3;', 'form: the counts save in the rules\' form, the empty boxes left out (' + d.diet + ')');
  ok(!p.errors.length && !(await L.overflow(p)), 'form 390: no page errors, no sideways scroll ' + p.errors.join(' | '));
  await p.context().close();

  // an old booking with no counts saves '' (not entered), never 0; a booking with counts opens with them in the boxes
  p = await L.open(b, '#/functions/jones', { who: 'fay', extra: extra(), wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('[data-ff="dt_coeliac"]'));
  const vals = await p.$$eval('.fe-diet-n input', l => l.map(x => x.value));
  ok(vals.join() === '2,1,,,,,3', 'form: a saved booking opens with its counts, the rest empty (' + vals.join() + ')');
  await setV(p, '[data-ff="dt_coeliac"]', ''); await setV(p, '[data-ff="dt_nut"]', ''); await setV(p, '[data-ff="dt_veg"]', '');
  await tap(p, '[data-fe="save"]'); await L.settle(p, 800);
  d = (await store(p))[key(['functions', 'jones'])] || {};
  ok(d.diet === '' && d.v === 2 && /Dietary needs taken off/.test((d.chg[0] || {}).what || ''), 'form: every box cleared saves none entered, and the history says so (' + JSON.stringify(d.diet) + ')');
  await p.context().close();

  // 2. the board at 390: Dietary needs on every round, counts first and the allergies bold, then the notes whole;
  // nothing entered is one quiet line; "Allergens: tap <name>." once, on each function's first round
  p = await L.open(b, '#/fn/now', { who: 'sam', extra: extra(), width: 390, height: 844, wait: 1500 });
  await L.waitFor(p, () => document.querySelectorAll('.fn-svc-board .fn-svc-row').length === 4);
  const rows = await p.$$eval('.fn-svc-board .fn-svc-row', l => l.map(r => ({ name: r.querySelector('.fn-svc-name').textContent, diet: (r.querySelector('.fn-svc-dt') || {}).textContent || '',
    bold: [...r.querySelectorAll('.fn-svc-dt b')].map(x => x.textContent), none: !!r.querySelector('.fn-svc-diet.is-none'), tap: (r.querySelector('.fn-svc-tap') || {}).textContent || '',
    tapShown: !!(r.querySelector('.fn-svc-tap') && r.querySelector('.fn-svc-tap').offsetParent), sideShown: !!(r.querySelector('.fn-svc-alg') && r.querySelector('.fn-svc-alg').offsetParent) })));
  const j = rows.filter(r => r.name === 'Jones wedding'), c = rows.filter(r => r.name === 'Club lunch')[0] || {};
  ok(j.length === 3 && j.every(r => r.diet === '2 coeliac, 1 nut allergy, 3 vegetarian. Coeliac guests at table 4: keep their platter apart.'), 'board: Dietary needs on every round, counts first, then the notes whole (' + (j[0] || {}).diet + ')');
  ok(j[0].bold.join() === '2 coeliac,1 nut allergy', 'board: the allergies bold, vegetarian not (' + j[0].bold.join() + ')');
  ok(c.none && c.diet === 'not entered', 'board: a function with nothing entered gets one quiet line, never 0 or none (' + c.diet + ')');
  ok(j[0].tap === 'Allergens: tap Jones wedding.' && j[0].tapShown && !j[1].tap && !j[2].tap && c.tap === 'Allergens: tap Club lunch.' && !j[0].sideShown, 'board 390: the allergens line once, on each function\'s first round');
  const html = await p.$eval('.fn-svc-board', e => e.innerHTML);
  ok(!/no allergens found/i.test(html), 'board: never "no allergens found"');
  ok(!p.errors.length && !(await L.overflow(p)), 'board 390: no page errors, no sideways scroll ' + p.errors.join(' | '));
  // the name opens the sheet: Dietary needs first, the allergens by platter below Next out, before Whole function
  await p.click('.fn-svc-board .fn-svc-name[data-id="jones"]'); await L.settle(p, 500);
  await L.waitFor(p, () => !!document.querySelector('.fn-sheet .fn-alg'));
  const sh = await p.evaluate(() => { const s = document.querySelector('.fn-sheet'), hs = [...s.querySelectorAll('h3.fn-h')].map(h => h.textContent.trim());
    return { hs, alg: [...s.querySelectorAll('.fn-alg li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()), lab: (s.querySelector('.fn-alg-lab') || {}).textContent || '', next: !!s.querySelector('.fn-next') && !!(s.querySelector('.fn-next').compareDocumentPosition(s.querySelector('.fn-alg')) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
  ok(sh.hs[0] === 'Dietary needs' && sh.hs.indexOf('Allergens by platter') > 0 && sh.next, 'sheet: Dietary needs first, the allergens by platter after Next out (' + sh.hs.join(' | ') + ')');
  const anti = sh.alg.filter(x => /^Antipasto:/.test(x))[0] || '', gone = sh.alg.filter(x => /^Gone:/.test(x))[0] || '';
  ok(/^Antipasto: Contains /.test(anti) && /Ingredients not checked yet: /.test(anti) && !/no allergens/i.test(sh.alg.join()), 'sheet: a platter names what it contains and the parts nobody checked (' + anti + ')');
  ok(gone === 'Gone: No longer in the book: check the label.', 'sheet: a platter gone from the book says so, never a guess (' + gone + ')');
  ok(sh.lab === 'Worked out from the ingredients. Check the supplier labels before answering a guest.', 'sheet: says to check the supplier labels');
  await p.context().close();

  // 3. the front of house screen (1280): the allergens beside the function's first round, inside its own row; the row grows
  p = await L.open(b, '#/fn/now', { who: 'sam', extra: extra(), width: 1280, height: 900, wait: 1500 });
  await L.waitFor(p, () => document.querySelectorAll('.fn-svc-board .fn-svc-row').length === 4);
  const wide = await p.evaluate(() => [...document.querySelectorAll('.fn-svc-board .fn-svc-row')].map(r => {
    const s = r.querySelector('.fn-svc-alg'), t = r.querySelector('.fn-svc-tap'), rb = r.getBoundingClientRect(), sb = s && s.getBoundingClientRect(), top = r.querySelector('.fn-svc-top').getBoundingClientRect();
    return { side: !!(s && s.offsetParent), tap: !!(t && t.offsetParent), inside: !!sb && sb.bottom <= rb.bottom + 0.5 && sb.top >= rb.top - 0.5, beside: !!sb && sb.left >= top.right - 1 };
  }));
  ok(wide[0].side && wide[0].inside && wide[0].beside && !wide[0].tap, 'board 1280: the first round\'s allergens sit beside it, inside its own row (' + JSON.stringify(wide[0]) + ')');
  ok(wide.filter(r => r.side).length === 2, 'board 1280: once per function, on its first round');
  ok(!p.errors.length && !(await L.overflow(p)), 'board 1280: no page errors, no sideways scroll ' + p.errors.join(' | '));
  await p.context().close();

  // 4. #/fn: the card's line is Dietary needs, counts first, shown whole; Home's card has a Dietary needs row above Notes
  p = await L.open(b, '#/fn', { who: 'sam', extra: extra(), width: 390, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.fn-card .fn-cnote'));
  const note = await p.evaluate(() => { const n = [...document.querySelectorAll('.fn-card')].filter(c => /Jones wedding/.test(c.textContent))[0].querySelector('.fn-cnote');
    return { t: n.textContent.replace(/\s+/g, ' ').trim(), whole: n.scrollHeight <= n.clientHeight + 1, b: [...n.querySelectorAll('b')].map(x => x.textContent) }; });
  ok(note.t === 'Dietary needs 2 coeliac, 1 nut allergy, 3 vegetarian. Coeliac guests at table 4: keep their platter apart.' && note.whole && note.b.length === 2, 'card: Dietary needs, counts first, shown whole (' + note.t + ')');
  await p.context().close();
  p = await L.open(b, '#/', { who: 'sam', extra: extra({ smith: F.smith }), width: 390, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('#fn-hm .fn-hu-facts'), null, 8000).catch(() => {});
  const facts = await p.$$eval('#fn-hm .fn-hu-facts > div', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
  ok(facts.indexOf('Dietary needs4 gluten free, 2 vegan') >= 0 && facts.indexOf('Dietary needs4 gluten free, 2 vegan') === facts.findIndex(x => /^Notes/.test(x)) - 1, 'Home: a Dietary needs row above Notes (' + facts.join(' | ') + ')');
  await p.context().close();

  // 5. safe text: whatever is saved in the counts, only numbers and the book's own words reach the page
  const odd = fn({ name: 'Odd', rounds: [hm(30)], diet: 'coeliac:2;<img src=x onerror=alert(1)>;nut:1;', notes: '<b>bold</b>' });
  p = await L.open(b, '#/fn/now', { who: 'sam', extra: extra({ odd }), width: 390, wait: 1500 });
  await L.waitFor(p, () => !!document.querySelector('.fn-svc-board .fn-svc-dt'));
  const dt = await p.$eval('.fn-svc-board .fn-svc-dt', e => ({ t: e.textContent, img: !!e.querySelector('img'), b: [...e.querySelectorAll('b')].map(x => x.textContent) }));
  ok(dt.t === '2 coeliac, 1 nut allergy. <b>bold</b>' && !dt.img && dt.b.join() === '2 coeliac,1 nut allergy', 'safe text: odd counts are left out and the notes stay text (' + dt.t + ')');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
