// Functions, each day a card and its ingredients behind one fold (head chef, 6 Dec 2026, docs/fn-day-summary-options/brief.md).
const L = require('./lib'), M = require('../js/functions.js');
const { R, ok } = L.results();
const today = L.ymd(new Date(L.NOW)), mon = M.addDays(today, 1), tue = M.addDays(today, 2);
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), at = (d, hm) => M.kat(d, M.hmMin(hm));
const PL = { a: ['antipasto-platter', 'Antipasto Platter'], p: ['pizza-platter', 'Pizza Platter'], s: ['seafood-platter', 'Seafood Platter'], u: ['aussie-platter', 'Aussie Platter'], y: ['yumcha-platter', 'Yumcha Platter'] };
function fn(o) {
  const date = o.date || today, rounds = (o.rounds || ['18:30']).map(x => Array.isArray(x) ? { at: at(M.addDays(date, x[1]), x[0]), note: '' } : { at: at(date, x), note: '' });
  return M.derive({ v: 1, status: o.status || 'confirmed', name: o.name, date, start: at(date, '13:30'), loc: 'Function room', guests: 40, mode: rounds.length > 1 ? 'stag' : 'all', notes: '', kc: '', rounds,
    lines: o.lines.map(([k, a]) => ({ rid: PL[k][0], name: PL[k][1], unit: 'platter', spec: '', fp: '', qty: a.reduce((s, x) => s + x, 0), u: M.toU(a) })),
    was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: 'bo', confAt: 1, by: 'bo', upd: L.NOW - 3600000 });
}
const FNS = {
  club: fn({ name: 'Club lunch', rounds: ['14:30'], lines: [['a', [4]]] }),
  wed: fn({ name: 'Wedding reception', date: mon, lines: [['a', [3]], ['p', [2]], ['s', [2]]] }),
  // booked Monday, a round after midnight: all of it counts on Monday (booking day, #1038)
  stag: fn({ name: 'Stag night', date: mon, rounds: ['22:30', ['00:30', 1]], lines: [['p', [3, 2]], ['u', [1, 1]]] }),
  hens: fn({ name: 'Hens do', date: mon, status: 'cancelled', lines: [['y', [2]]] })
};
function data() {
  const base = L.seed(), x = {}, cfg = K('config', 'main');
  x[cfg] = Object.assign({}, base[cfg], { fnIds: ['fay'], fnOnlyIds: ['fay'],
    people: (base[cfg].people || []).concat([{ id: 'fay', name: 'Fay', role: 'staff', add: true, tick: true, del: false, active: true }]), staffIds: (base[cfg].staffIds || []).concat(['fay']) });
  x[K('pinset', 'fay')] = { at: 1 };
  Object.keys(FNS).forEach(id => { x[K('functions', id)] = FNS[id]; });
  return x;
}
// one bracketed amount on Antipasto and no card for the Aussie Platter, so "Amount to come" and the missing card show
const TWEAK = () => {
  const R = window.LK_DATA.recipes, a = R.find(r => r.id === 'antipasto-platter');
  a.ingredients[0].q = '[Amount to confirm]';
  a.ingredients.push({ name: '<img src=x onerror=window.__xss=1> Test olives', q: '50g' });
  window.LK_DATA.recipes = R.filter(r => r.id !== 'aussie-platter');
  window.dispatchEvent(new Event('lk-fn'));
};
const box = d => '[data-fn="day-prep"][data-id="' + d + '"]';
(async () => {
  const b = await L.start(); let p;
  try {
    p = await L.open(b, '#/fn', { who: 'ann', width: 390, extra: data(), wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('.fn-day'));
    await p.evaluate(TWEAK); await L.settle(p, 300);
    const before = await p.evaluate(() => [window.__fake.bill.length, window.__fake.writes.length]);
    ok(await p.$$eval('.fn-daycard', els => els.length) === 2 && !!(await p.$('.fn-sec.fn-daycard')), 'every day with a function is a card, Today too');
    // closed: counts linked to their card, the missing card in words outside the fold, amounts to come on the closed line
    const closed = await p.$eval(box(mon), b => { const d = b.closest('.fn-dtot'); return { text: d.textContent.replace(/\s+/g, ' '), links: [...d.querySelectorAll(':scope > ul a')].map(a => a.getAttribute('href')), open: b.getAttribute('aria-expanded'), h: b.getBoundingClientRect().height }; });
    ok(/3 × Antipasto Platter ?2 × Aussie Platter ?7 × Pizza Platter ?2 × Seafood Platter/.test(closed.text), 'Monday counts every platter of the stag night on its booking day, and not the cancelled hens do (' + closed.text.slice(0, 120) + ')');
    ok(closed.links.length === 3 && closed.links.every(h => /^#\/r\/(antipasto|pizza|seafood)-platter$/.test(h)), 'each platter with a card links to it; the Aussie Platter, with no card, has no link');
    ok(/No recipe card for Aussie Platter\. Its ingredients are not in the list below\. Check before prep\./.test(closed.text), 'a platter with no card is said in words while the box is shut');
    ok(closed.open === 'false' && /Show the day’s ingredients · \d+ amounts? to come/.test(closed.text) && !(await p.$('.fn-dp-list')), 'the ingredients start shut, with the amounts to come on the closed line');
    ok(closed.h >= 44, 'the fold is at least 44 px tall (' + Math.round(closed.h) + ')');
    // open: the groups, amounts first, "for N platters", Amount to come, no yum cha from the cancelled function
    await p.click(box(mon)); await L.waitFor(p, () => !!document.querySelector('.fn-dp-list'));
    const open = await p.evaluate(d => {
      const b = document.querySelector('[data-fn="day-prep"][data-id="' + d + '"]'), l = b.closest('.fn-dtot').querySelector('.fn-dp-list'), rows = [...l.querySelectorAll('li')].map(li => li.textContent.replace(/\s+/g, ' ').trim());
      const yum = (window.LK_DATA.recipes.find(r => r.id === 'yumcha-platter') || { ingredients: [] }).ingredients.map(i => i.name), others = ['antipasto-platter', 'pizza-platter', 'seafood-platter'].flatMap(id => window.LK_DATA.recipes.find(r => r.id === id).ingredients.map(i => i.name));
      return { heads: [...l.querySelectorAll('h5')].map(h => h.textContent), rows, focus: document.activeElement === b, expanded: b.getAttribute('aria-expanded'), word: b.textContent,
        yumOnly: yum.filter(n => !others.includes(n) && rows.some(r => r.includes(n))), img: !!l.querySelector('img'), xss: !!window.__xss };
    }, mon);
    ok(JSON.stringify(open.heads.filter(h => ['Made in the kitchen', 'Check you have', 'To order'].includes(h))) === JSON.stringify(open.heads) && open.heads.length >= 2, 'open: the groups Orders uses, in its order (' + open.heads.join(', ') + ')');
    ok(open.rows.some(r => /^Amount to come.* for 3 platters$/.test(r)), 'an amount the card does not give is "Amount to come", never a guess');
    ok(open.rows.every(r => / for \d+ platters?$/.test(r)), 'every row says how many platters it is for');
    ok(open.yumOnly.length === 0, 'nothing from the cancelled function is added up');
    ok(open.img === false && open.xss === false && open.rows.some(r => r.includes('<img src=x')), 'an ingredient name is shown as text, never as markup');
    ok(open.expanded === 'true' && /^Hide the day’s ingredients/.test(open.word) && open.focus, 'the same button now says Hide and keeps the focus');
    // a server answer redraws the page: the day stays open and the button keeps the focus
    await p.evaluate(k => { window.__fake.write(k, Object.assign({}, window.__fake.dump()[k], { guests: 90, upd: Date.now() })); }, K('functions', 'wed'));
    await L.settle(p, 600);
    ok(await p.evaluate(d => { const b = document.querySelector('[data-fn="day-prep"][data-id="' + d + '"]'); return !!b && b.getAttribute('aria-expanded') === 'true' && !!document.querySelector('.fn-dp-list') && document.activeElement === b && /90 guests/i.test(document.getElementById('main').textContent); }, mon),
      'a change from the server redraws the page and the open day stays open, focus on its button');
    ok(!(await L.overflow(p)), 'open at 390 px: no sideways scroll');
    for (const width of [768, 1280, 1920]) { await p.setViewportSize({ width, height: 1000 }); await L.settle(p, 150); ok(!(await L.overflow(p)), 'open at ' + width + ' px: no sideways scroll'); }
    // Today's box opens on its own; shutting Monday's leaves Today's alone
    await p.click(box(today)); await L.settle(p, 200); await p.click(box(mon)); await L.settle(p, 200);
    ok(await p.$eval(box(today), b => b.getAttribute('aria-expanded')) === 'true' && await p.$eval(box(mon), b => b.getAttribute('aria-expanded')) === 'false', 'each day opens and shuts on its own');
    const after = await p.evaluate(() => [window.__fake.bill.length, window.__fake.writes.length]);
    ok(after[1] === before[1] && after[0] - before[0] <= 2, 'opening the ingredients reads and writes nothing (reads ' + (after[0] - before[0]) + ', from the server change)');
    await p.context().close();
    // Fay (front of house, Functions only) reads the same
    p = await L.open(b, '#/fn', { who: 'fay', width: 1920, height: 1080, extra: data(), wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('[data-fn="day-prep"]'));
    await p.click(box(mon)); await L.waitFor(p, () => !!document.querySelector('.fn-dp-list'));
    ok(await p.$$eval('.fn-dp-list li', els => els.length) > 5, 'Fay opens the day\'s ingredients too');
    await p.context().close();
  } catch (e) { ok(false, 'threw: ' + (e && e.stack || e)); }
  await b.close();
  L.report(R);
})();
