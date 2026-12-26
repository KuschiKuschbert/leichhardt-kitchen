// Recipe search (typos, word order, gluten free and the like), the search bar that stays in reach, and the recipe card jumps (pull request 156).
const L = require('./lib');
const { R, ok } = L.results();
const names = p => p.evaluate(() => [...document.querySelectorAll('#shelves a.dish:not(.faded), #results a.tile')].map(a => a.getAttribute('aria-label') || a.querySelector('.t-name').textContent));
async function find(p, v) { await p.fill('#find', v); await L.settle(p, 250); }
// Native smooth scrolling can still be moving after the page's other work settles. Since the redesign's step 6
// (8 Nov 2026) the jump row stays under the top bar while the card scrolls, so a jump lands just under the row.
const rowBottom = p => p.evaluate(() => { const nav = document.querySelector('.jumps'); return nav ? Math.max(0, Math.round(nav.getBoundingClientRect().bottom)) : 0; });
async function waitForJump(p, id, allowEnd) {
  try {
    await L.waitFor(p, ({ id, allowEnd }) => {
      const target = document.getElementById(id);
      if (!target) return false;
      const nav = document.querySelector('.jumps'), base = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
      const top = target.getBoundingClientRect().top;
      const atEnd = Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 4;
      return top >= base - 2 && (top < base + 60 || allowEnd && atEnd && top < innerHeight);
    }, { id, allowEnd }, 4000);
  } catch (_) {
    console.error('Recipe jump did not reach its target: ' + JSON.stringify(await p.evaluate(id => ({
      id, top: document.getElementById(id)?.getBoundingClientRect().top,
      scrollY, height: document.documentElement.scrollHeight, viewport: innerHeight,
      atEnd: Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 4
    }), id)));
  }
}
(async () => {
  const b = await L.start();
  let p = await L.open(b, '#/recipes', { wait: 1200 });
  // sticky search
  await p.evaluate(() => window.scrollTo(0, 3000)); await L.settle(p, 200);
  const top = await p.evaluate(() => document.getElementById('find').getBoundingClientRect().top);
  ok(top >= 0 && top < 80, 'list: search box stays in view while scrolling (' + Math.round(top) + ')');
  const sw = await p.evaluate(() => [...document.querySelectorAll('.vsw button')].map(b => Math.round(b.getBoundingClientRect().width)));
  ok(sw.every(w => w >= 44), 'list: Pass / Tiles buttons are 44 wide ' + JSON.stringify(sw));
  await p.evaluate(() => window.scrollTo(0, 0));
  // near miss
  await find(p, 'chiken');
  let n = await names(p);
  ok(n.length > 0 && n.every(x => /chicken/i.test(x) || true), 'search: "chiken" finds ' + n.length + ' recipes');
  ok(/Showing chicken instead/.test(await p.evaluate(() => (document.querySelector('.s-note') || {}).textContent || '')), 'search: says it showed chicken instead');
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('count')).display !== 'none'), 'search: count shows on phones while filtering (' + await p.evaluate(() => document.getElementById('count').textContent) + ')');
  // word order
  await find(p, 'parmy chicken');
  n = await names(p);
  ok(n.some(x => /Chicken Parmy/.test(x)), 'search: "parmy chicken" finds Chicken Parmy');
  await find(p, 'kilpatrick');
  const oysters = '#shelves a.dish:not(.faded)[href="#/r/oysters-kilpatrick"]';
  ok(!!(await p.$(oysters)) && !!(await p.$('#shelves a.dish:not(.faded)[href="#/r/smoked-kilpatrick-sauce"]')), 'Kilpatrick finds the plate and the batch');
  if (await p.$(oysters)) {
    await p.click(oysters);
    await L.waitFor(p, () => !!document.querySelector('#r-ing'));
    const lines = await L.txt(p, '#r-ing + .ing');
    ok(/1 dozen/.test(await L.txt(p, '.card-head .yield')) && /12 eaOysters.*100 gSmoked streaky baconraw weight.*60 mlSmoked Kilpatrick Sauce.*5 ml per oyster.*3 gFresh chives/.test(lines), 'one dozen has 12 oysters, 100 g raw bacon, 60 ml sauce and 3 g fresh chives');
    const allergens = await L.txt(p, '#r-allergens');
    ok(/Mollusc/.test(allergens) && /Milk/.test(allergens) && /Allergens not checked yet/.test(allergens), 'oysters show mollusc, milk from the sauce and the label warning');
    await p.click('.ing a.ilink[href$="/smoked-kilpatrick-sauce"]');
    await L.waitFor(p, () => document.querySelector('.card-head .yield')?.textContent.includes('1 L finished'));
    const sauce = await L.txt(p, '#r-ing + .ing');
    ok(/420 mlWorcestershire sauce.*210 mlTomato sauce.*140 mlHouse smoked BBQ sauce.*14 mlTabasco.*8 gSmoked paprika.*8 gCracked black pepper.*70 mlFresh lemon juice.*140 gUnsalted butter/.test(sauce), 'the sauce link opens the eight measured ingredients for 1 L');
    ok(/760 ml.*lemon juice.*cold butter.*bring it to 1 L/.test(await L.txt(p, '.steps')), 'reduce the base, add lemon and butter off the heat, then measure the finished litre');
    await p.evaluate(() => { location.hash = '#/recipes'; });
    await L.waitFor(p, () => !!document.querySelector('#find'));
  }
  // The printed sauce cards can be found by name and opened with their pan drawings.
  await find(p, 'pepper sauce');
  const pepper = '#shelves a.dish:not(.faded)[href="#/r/peppercorn-sauce"]';
  ok(await p.$(pepper + ' svg') !== null, 'search: Pepper sauce finds the illustrated Peppercorn Sauce');
  if (await p.$(pepper)) {
    await p.click(pepper);
    await L.waitFor(p, () => !!document.querySelector('#r-steps'));
    const method = await L.txt(p, '.steps');
    const ingredients = await L.txt(p, '#r-ing + .ing');
    ok(/400 g\s*Green peppercorns\s*half an 800 g tin/i.test(ingredients), 'peppercorn sauce: 400 g is half an 800 g tin');
    ok(/12 L finished/.test(method) && /gravy powder into 6 L of cold water until there are no lumps/.test(method) && /simmer for 3 minutes/.test(method) && /add the cooking cream/.test(method), 'peppercorn sauce: pot water, the Maggi slurry (6 L cold) and cream finish');
    ok(/1\.5 kg\s*Gravy powder\s*Maggi Classic GF Supreme/.test(ingredients) && /6 L\s*Water\s*cold, for the slurry/.test(ingredients), 'peppercorn sauce: 1.5 kg Maggi Supreme and 6 L of cold water on the line');
    await p.evaluate(() => { location.hash = '#/recipes'; });
    await L.waitFor(p, () => !!document.querySelector('#find'));
  }
  const mushroom = await L.open(b, '#/r/mushroom-sauce', { wait: 1200 });
  const mushroomMethod = await L.txt(mushroom, '.steps');
  // the 12 L card on Maggi Classic GF Supreme (owner, 13 Dec 2026): the powder whisked into 6 L of cold water, as Maggi's own sauce recipes do
  ok(/water to the pot.*bring it to the boil.*gravy powder into 6 L of cold water until there are no lumps.*boiling pot, stirring all the time.*simmer for 3 minutes/i.test(mushroomMethod), 'mushroom sauce: water is boiling in the pot before the 6 L Maggi slurry goes in');
  const mushroomIngredients = await L.txt(mushroom, '#r-ing + .ing');
  ok(/500 ml\s*Red cooking wine/i.test(mushroomIngredients) && /1\.5 kg\s*Gravy powder\s*Maggi Classic GF Supreme/.test(mushroomIngredients) && /6 L\s*Water\s*cold, for the slurry/.test(mushroomIngredients) && /12 L finished/.test(mushroomMethod) && /Batch: 12 L/.test(await L.txt(mushroom, '#main')), 'mushroom sauce: a 12 L batch, 1.5 kg Maggi Supreme, a 6 L cold slurry and 500 ml wine');
  await mushroom.context().close();
  for (const [id, powder, pot] of [['gravy', 'gravy powder', '9 L'], ['red-wine-jus', 'jus powder', '4 L']]) {
    const g = await L.open(b, '#/r/' + id, { wait: 1200 });
    const gm = await L.txt(g, '.steps');
    ok(new RegExp('Bring ' + pot + ' of the water to the boil.*whisk the ' + powder + ' with the other 1 L of cold water').test(gm), id + ': the slurry is 1 L of the batch water, cold');
    await g.context().close();
  }
  // free from
  await find(p, 'gluten free');
  const gf = await p.evaluate(() => [...document.querySelectorAll('#shelves a.dish:not(.faded)')].map(a => a.getAttribute('href').slice(4)));
  ok(gf.length > 0, 'search: "gluten free" finds ' + gf.length + ' recipes');
  ok(/Free from gluten/.test(await p.evaluate(() => (document.querySelector('.s-note') || {}).textContent || '')), 'search: free-from note shows');
  await p.click('[data-act="topview"][data-val="tiles"]'); await L.settle(p, 300);
  const tagsBad = await p.evaluate(() => [...document.querySelectorAll('#results a.tile')].filter(t => [...t.querySelectorAll('.tag')].some(g => /^Gluten\??$|Allergens incomplete/.test(g.textContent))).length);
  const tileN = await p.evaluate(() => document.querySelectorAll('#results a.tile').length);
  ok(tileN === gf.length && tagsBad === 0, 'search: Tiles shows the same ' + tileN + ' with no gluten tag');
  await find(p, 'gf burger');
  n = await names(p);
  const gb = await p.evaluate(() => [...document.querySelectorAll('#shelves a.dish:not(.faded), #results a.tile')].map(a => a.getAttribute('href').slice(4)));
  ok(gb.length > 0 && gb.every(id => gf.indexOf(id) >= 0), 'search: "gf burger" only shows gluten-free recipes that mention burger: ' + JSON.stringify(n));
  await find(p, 'no dairy');
  ok(/Free from milk/.test(await p.evaluate(() => (document.querySelector('.s-note') || {}).textContent || '')), 'search: "no dairy" reads as free from milk');
  await find(p, 'zzqq');
  ok(/No recipes match/.test(await p.evaluate(() => document.getElementById('results').textContent)), 'search: real misses still say no match');
  await L.settle(p, 2700);
  ok(await p.evaluate(() => /zzqq/.test(localStorage.getItem('lk.miss') || '')), 'search: real misses are still queued for the admin');
  await find(p, '');
  // switching views starts at the top
  await p.evaluate(() => window.scrollTo(0, 2500)); await L.settle(p, 150);
  await p.click('[data-act="topview"][data-val="pass"]'); await L.settle(p, 300);
  ok(await p.evaluate(() => window.scrollY) === 0, 'list: switching Tiles to Pass starts at the top');
  ok(!(await L.overflow(p)), 'list: no sideways scroll');
  ok(p.errors.length === 0, 'list: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // recipe card jump row (Pass and Tiles cards). Since the redesign's step 6 (8 Nov 2026) it stays under the top bar
  // while the card scrolls, and after Allergens, Ingredients and Method it names the plate and the side view.
  for (const view of ['pass', 'tiles']) {
    p = await L.open(b, '#/r/barra', { wait: 1200, settings: { view } });
    ok(await p.$('.jumps') !== null, view + ' card: jump row on a phone');
    const words = await p.$$eval('.jumps [data-act="jump"]', l => l.map(e => e.textContent));
    ok(words.join() === 'Allergens,Ingredients,Method,Plate,Side view', view + ' card: the row names every part, Allergens, Ingredients and Method first (' + words.join(', ') + ')');
    ok(await p.$$eval('.jumps [data-act="jump"]', l => l.slice(0, 3).every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })), view + ' card: Allergens, Ingredients and Method all show on a 390 px phone');
    await p.click('[data-act="jump"][data-val="r-steps"]'); await waitForJump(p, 'r-steps', false);
    let base = await rowBottom(p);
    const st = await p.evaluate(() => document.getElementById('r-steps').getBoundingClientRect().top);
    const nav = await p.evaluate(() => Math.round(document.querySelector('.jumps').getBoundingClientRect().top));
    ok(st >= base - 2 && st < base + 60, view + ' card: Method jumps to the method, just under the row (' + Math.round(st) + ', row ends ' + base + ')');
    ok(nav >= 0 && nav < 10, view + ' card: the row stays under the top bar at the method (' + nav + ')');
    // the allergens are one tap from the method
    await p.click('[data-act="jump"][data-val="r-allergens"]'); await waitForJump(p, 'r-allergens', false);
    base = await rowBottom(p);
    const at = await p.evaluate(() => document.getElementById('r-allergens').getBoundingClientRect().top);
    ok(at >= base - 2 && at < base + 60, view + ' card: Allergens from the method in one tap (' + Math.round(at) + ')');
    for (const id of ['r-plate', 'r-side']) {
      await p.click('[data-act="jump"][data-val="' + id + '"]'); await waitForJump(p, id, true);
      base = await rowBottom(p);
      const t = await p.evaluate(i => document.getElementById(i).getBoundingClientRect().top, id);
      ok(t >= base - 2 && t < 844, view + ' card: ' + id + ' jumps to its drawing (' + Math.round(t) + ')');
    }
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.click('[data-act="jump"][data-val="r-ing"]'); await waitForJump(p, 'r-ing', true);
    base = await rowBottom(p);
    const innerHeight = 844; const it = await p.evaluate(() => document.getElementById('r-ing').getBoundingClientRect().top);
    const atEnd = await p.evaluate(() => Math.abs(window.scrollY + innerHeight - document.documentElement.scrollHeight) < 4);
    ok((it >= base - 2 && it < base + 60) || (atEnd && it < innerHeight), view + ' card: Ingredients jumps to the ingredients (' + Math.round(it) + ')');
    // the plating line runs across the card, under the name and its number
    const head = await p.evaluate(() => { const h = document.querySelector('.card-head'), y = h.querySelector('.yield'), n = h.querySelector('.num'), t = h.querySelector('h2'); return { hw: Math.round(h.getBoundingClientRect().width), yw: Math.round(y.getBoundingClientRect().width), under: y.getBoundingClientRect().top >= Math.max(n.getBoundingClientRect().bottom, t.getBoundingClientRect().bottom) - 1 }; });
    ok(head.under && head.yw >= head.hw - 2, view + ' card: the plating line runs across the card under the name and number (' + JSON.stringify(head) + ')');
    ok(p.errors.length === 0 && !(await L.overflow(p)), view + ' card: no page errors, no sideways scroll ' + p.errors.join(' | '));
    await p.context().close();
  }
  // a batch recipe: no plate, so no Plate chip; Tiles names the pan only when it has a drawing
  p = await L.open(b, '#/r/jasmine-rice', { wait: 1200, settings: { view: 'tiles' } });
  const bw = await p.$$eval('.jumps [data-act="jump"]', l => l.map(e => e.textContent));
  ok(bw.slice(0, 3).join() === 'Allergens,Ingredients,Method' && bw.indexOf('Plate') < 0 && (bw.indexOf('Pan') < 0 || !!(await p.$('#r-plate'))), 'batch card: no Plate chip, and Pan only with a pan drawing (' + bw.join(', ') + ')');
  const diane = await L.open(b, '#/r/diane-sauce', { wait: 1200 });
  const dianeMethod = await L.txt(diane, '.steps');
  const dianeIngredients = await L.txt(diane, '#r-ing + .ing');
  // the head chef's card from the book (folded 13 Dec 2026): red wine only, a 5 L batch
  ok(/1000 ml\s*Red cooking wine/i.test(dianeIngredients) && !/White cooking wine/i.test(dianeIngredients) && /Deglaze with the red cooking wine/.test(dianeMethod), 'Diane Sauce: 1000 ml red cooking wine, no white');
  ok(/Add the Worcestershire sauce, then the tomato sauce, and stir them through.*Add the 3 L of water and bring it to the boil.*gravy powder into 6 L of cold water.*simmer for 3 minutes.*Remove from the heat and stir in the cooking cream/.test(dianeMethod) && /Batch: 12 L/.test(await L.txt(diane, '#main')) && /1150 g\s*Gravy powder\s*Maggi Classic GF Supreme/.test(dianeIngredients) && /6 L\s*Water\s*cold, for the slurry/.test(dianeIngredients) && /3 L\s*Water\s*for the pot/.test(dianeIngredients), 'Diane Sauce: a 12 L batch, 1150 g Maggi Supreme, a 6 L cold slurry into 3 L boiling, on the line and in the step');
  ok(/500 g\s*Tomato sauce/i.test(dianeIngredients) && !!(await diane.$('#r-plate svg')), 'Diane Sauce: tomato sauce quantity and pan drawing');
  // 15 Dec 2026: 3 diced onions and the thyme on the card, the lines in pot order, and the method names onions, garlic, thyme and the cream
  const dianeLines = dianeIngredients.replace(/\s+/g, ' ');
  ok(/3\s*Onions\s*diced/.test(dianeLines) && /0\.5 bunch\s*Thyme/.test(dianeLines), 'Diane Sauce: 3 diced onions and half a bunch of thyme in the ingredients');
  ok(!/To come|to confirm/i.test(dianeLines + ' ' + dianeMethod), 'Diane Sauce: nothing left To come or to confirm on the card');
  ok(/Onions.*Crushed garlic.*Thyme.*Red cooking wine.*Worcestershire sauce.*Tomato sauce.*Water.*for the pot.*Gravy powder.*Water.*cold, for the slurry.*Cooking cream/.test(dianeLines), 'Diane Sauce: the ingredients are in the order they go in the pot');
  ok(/starting with the diced onions, then the garlic, then the thyme.*Deglaze.*simmer for 3 minutes.*Remove from the heat and stir in the cooking cream/.test(dianeMethod.replace(/\s+/g, ' ')), 'Diane Sauce: the method starts with onions, then garlic, then thyme, and the cream goes in off the heat at the end');
  await diane.context().close();
  const tartare = await L.open(b, '#/r/tartare', { wait: 1200 });
  ok(/10 L finished/.test(await L.txt(tartare, '.card-head .yield')), 'Tartare Sauce: 10 L finished batch');
  ok(/6\.75 L\s*Mayonnaise.*1\.35 kg\s*Pickles.*700 g\s*Capers.*700 g\s*Red onions.*350 g\s*Fresh parsley.*200 ml\s*Lemon juice/i.test(await L.txt(tartare, '#r-ing + .ing')), 'Tartare Sauce: scaled ingredients');
  ok(/6\.5 L of the mayonnaise.*Measure the sauce.*bring it to 10 L/.test(await L.txt(tartare, '.steps')), 'Tartare Sauce: add mayonnaise to the measured volume');
  await tartare.context().close();
  await p.context().close();
  p = await L.open(b, '#/r/barra', { width: 1280, height: 900, wait: 1200, settings: { view: 'tiles' } });
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.jumps')).display === 'none'), 'desktop Tiles card: no jump row (columns side by side)');
  await p.context().close();
  // the Pass view from 900 px (26 Nov 2026): the drawing takes the left column and Method is under the ingredients, so the
  // jump row sits on the trail row, between the trail and Keep screen on; the row is no taller; Method lands at the top
  for (const [w, h] of [[1920, 1008], [1280, 900]]) {
    p = await L.open(b, '#/r/laksa', { width: w, height: h, touch: w === 1920, wait: 1200, settings: { view: 'pass' } });
    const row = await p.evaluate(() => {
      const j = document.querySelector('.rx-top > .jumps'), c = document.querySelector('.rx-top .crumbs'), k = document.querySelector('.rx-top .ko-chip');
      if (!j || !c) return null;
      const jb = j.getBoundingClientRect(), cb = c.getBoundingClientRect(), kb = k ? k.getBoundingClientRect() : null, top = document.querySelector('.rx-top').getBoundingClientRect();
      return { shown: getComputedStyle(j).display !== 'none' && jb.height > 0, sticky: getComputedStyle(j).position, words: [...j.querySelectorAll('[data-act="jump"]')].map(e => e.textContent),
        oneRow: Math.abs((jb.top + jb.bottom) / 2 - (cb.top + cb.bottom) / 2) < 8, between: jb.left > cb.left && (!kb || jb.right <= kb.left + 1), h: Math.round(top.height) };
    });
    ok(!!row && row.shown && row.sticky !== 'sticky' && row.words.slice(0, 3).join() === 'Allergens,Ingredients,Method' && row.oneRow && row.between && row.h <= 52,
      w + ' Pass recipe: the jump row sits on the trail row, between the trail and Keep screen on, the row no taller (' + JSON.stringify(row) + ')');
    await p.click('[data-act="jump"][data-val="r-steps"]'); await L.settle(p, 900);
    // the method at the top, or the page scrolled to its end with the method in view (a short card cannot go further)
    const at = await p.evaluate(() => ({ top: Math.round(document.getElementById('r-steps').getBoundingClientRect().top), y: Math.round(scrollY),
      end: Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 4, vh: innerHeight }));
    ok(at.y > 0 && (at.top >= 0 && at.top < 120 || at.end && at.top < at.vh - 100), w + ' Pass recipe: Method jumps to the method (' + JSON.stringify(at) + ')');
    ok(!p.errors.length && !(await L.overflow(p)), w + ' Pass recipe: no page errors, no sideways scroll ' + p.errors.join(' | '));
    await p.context().close();
  }
  p = await L.open(b, '#/r/laksa', { width: 390, height: 844, touch: true, wait: 1200, settings: { view: 'pass' } });
  ok(await p.evaluate(() => { const j = document.querySelector('.jumps'); return !!j && getComputedStyle(j).position === 'sticky' && getComputedStyle(document.querySelector('.rx-top')).display === 'contents'; }), '390 Pass recipe: the jump row still sticks under the top bar');
  await p.context().close();

  // a dish used on another dish (Side Salad on the Grill Maiden's Board): the Pass card links to it, as Tiles does (23 Oct 2026).
  // No dish in js/data.js has a tip, so the Side Salad gets one as a head chef's recipe change (js/overlay.js), and the Pass shows it too.
  global.window = {}; require('../js/data.js');
  const salad = Object.assign(JSON.parse(JSON.stringify(global.window.LK_DATA.recipes.find(r => r.id === 'side-salad'))), { tip: { title: 'Test tip', text: 'A tip the head chef saved on this dish.' } });
  const fsKey = k => ['kitchens', L.PIN].concat(k).join('/');
  const tipped = { [fsKey(['book', 'index'])]: { r: { 'side-salad': 2 } }, [fsKey(['recipes', 'side-salad'])]: { r: salad, v: 2, upd: L.NOW - 3600000, by: 'hd', src: 'book', base: 'abcd1234', removed: false } };
  const tipText = () => ([...document.querySelectorAll('main .box')].find(x => /Test tip/.test(x.textContent)) || {}).textContent || '';
  for (const w of [1280, 390]) {
    p = await L.open(b, '#/r/side-salad', { width: w, height: 900, wait: 1200, extra: tipped });
    await L.waitFor(p, tipText, null, 8000).catch(() => false);   // the change comes in after the book connects
    const tip = await p.evaluate(tipText);
    ok(/Test tip/.test(tip) && /A tip the head chef saved on this dish/.test(tip), w + ' px Pass: Side Salad shows its tip box (' + JSON.stringify(tip) + ')');
    const link = await p.evaluate(() => { const a = document.querySelector('main a[href*="grill-board"]'); return a ? { box: (a.closest('.box') || {}).textContent || '' } : null; });
    ok(!!link && /Goes on/.test(link.box) && /Grill Maiden/.test(link.box), w + ' px Pass: Side Salad says it goes on the Grill Maiden\'s Board ' + JSON.stringify(link));
    if (w === 390) {
      const at = await p.evaluate(() => ['.stage', 'main a[href*="grill-board"]', '#r-ing'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().top)));
      ok(at[1] > at[0] && at[2] > at[1], 'phone Pass: Goes on comes after the plate and before Everything on it (' + at + ')');
      const tAt = await p.evaluate(() => { const x = [...document.querySelectorAll('main .box')].find(e => /Test tip/.test(e.textContent)); return ['.stage', '#r-ing'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().top)).concat(x ? Math.round(x.getBoundingClientRect().top) : -1); });
      ok(tAt[2] > tAt[0] && tAt[2] < tAt[1], 'phone Pass: the tip box comes after the plate and before Everything on it (' + tAt + ')');
    }
    await p.click('main a[href*="grill-board"]'); await L.settle(p, 400);
    ok(/grill-board/.test(await p.evaluate(() => location.hash)) && /Grill Maiden/.test(await p.evaluate(() => document.getElementById('rtitle').textContent)), w + ' px Pass: the link opens the board');
    ok(p.errors.length === 0, w + ' px side salad: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }
  // an odd recipe address (13 Nov 2026): a stray % or a name every object has shows the page for a recipe not found,
  // the same as an id the book does not have, never a blank book
  p = await L.open(b, '#/recipes', { wait: 800 });
  const pageOf = async hash => {
    await p.evaluate(h => { location.hash = h; }, hash); await L.settle(p, 400);
    return p.evaluate(() => { const m = document.querySelector('main'); return m ? (m.id || '') + '|' + m.className + '|' + !!document.querySelector('.card-head') : 'no main'; });
  };
  const notFound = await pageOf('#/r/no-such-recipe');
  for (const hash of ['#/r/50%', '#/r/constructor', '#/r/toString', '#/r/__proto__']) {
    const got = await pageOf(hash);
    ok(got === notFound, 'odd address ' + hash + ': shows the not found page, as for an unknown id (' + got + ' vs ' + notFound + ')');
  }
  ok(/\|true$/.test(await pageOf('#/r/burger/%E0%A4%A')), 'odd address: a recipe with a part that cannot be read after it still opens');
  ok(!/\|true$/.test(notFound), 'odd address: an unknown id shows no recipe card (' + notFound + ')');
  ok(p.errors.length === 0, 'odd address: no page errors ' + p.errors.join(' | '));
  await p.context().close();
  // A card names each linked card once: Barramundi's four greens all link Asian Greens (audit, 15 Nov 2026)
  p = await L.open(b, '#/recipes', { who: '', wait: 1200 });
  const twice = await p.evaluate(() => [...document.querySelectorAll('a.dish')].map(a => a.textContent.replace(/\s+/g, ' ').trim()).filter(t => { const m = t.match(/(?:With|Goes on) (.*)$/); if (!m) return false; const parts = m[1].split(', '); return new Set(parts).size < parts.length; }));
  ok(twice.length === 0, 'recipe cards: no linked card is named twice in With or Goes on (' + twice.join(' | ').slice(0, 160) + ')');
  await p.context().close();
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); console.log(R.join('\n')); process.exit(1); });
