// The newer cards (14 Dec 2026, docs/recipe-newer-card-options/brief.md). The nightly fold writes two lists into
// js/data.js: taken (the file holds the head chef's copy and the owner changed the card after it: every phone shows the
// newer card with no tap) and waiting (the file never held his copy: his card shows and he chooses). Each counts only
// while his saved copy is still that version. These checks fail on a book without the lists: the burger shows the
// older copy, the editor and a quick change start from it, and nothing asks about the aioli.
const L = require('./lib');
const { R, ok } = L.results();
const clone = x => JSON.parse(JSON.stringify(x));
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
// Ann is the head chef here (headId), Sam a sous chef
const cfg = () => ({ [fsKey(['config', 'main'])]: { people: [P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'head'), P('bo', 'Bo', 'staff')], headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], showBadges: true } });
const wait = (p, fn, arg, t) => L.waitFor(p, fn, arg, t || 6000).catch(() => false);
const store = p => p.evaluate(() => window.__fake.dump());
const toast = p => wait(p, () => { const t = document.querySelector('.mg-toasts .p-toast'); return t && !t.dataset.read ? t.textContent : ''; }, null, 10000);
const toastText = p => p.evaluate(() => { const t = document.querySelector('.mg-toasts .p-toast'); if (!t) return null; t.dataset.read = '1'; return t.textContent; });
const editor = p => wait(p, () => !!document.getElementById('mg-name'));
const text = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, sel);
async function go(p, hash) { await p.evaluate(h => { location.hash = h; }, hash); await L.settle(p, 300); }

global.window = {}; require('../js/data.js');
const file = id => JSON.parse(JSON.stringify(global.window.LK_DATA.recipes.find(r => r.id === id)));
const AT = Date.UTC(2026, 11, 12, 22);   // 08:00 on 13 Dec, Queensland: when the owner changed the two cards
// the burger: his version 3, an older card (one line fewer, another yield); the file held it, then the owner changed it
const burgerOld = Object.assign(file('burger'), { yield: '[Older copy]' }); burgerOld.ingredients.pop();
// the aioli: his version 2 with lemon juice; the file never held it, and the owner changed the card after it
const aioliMine = Object.assign(file('aioli'), { yield: '[Mine]' }); aioliMine.ingredients.push({ q: '1 tsp', name: 'Lemon juice', none: true });
// a copy the fold wrote into the file (the same as the file now): taken with no owner change, so it stays Changed here
const SAME = global.window.LK_DATA.recipes.find(r => r.kind === 'batch' && r.id !== 'aioli').id;
const doc = (r, v, upd) => ({ r, v, upd, by: 'ann', src: 'book', base: 'abcd1234', removed: false, off: false });
const extra = () => Object.assign(cfg(), {
  [fsKey(['book', 'index'])]: { r: { burger: 3, aioli: 2, [SAME]: 5 } },
  [fsKey(['recipes', SAME])]: doc(file(SAME), 5, 9),
  [fsKey(['recipes', 'burger'])]: doc(burgerOld, 3, 5),
  [fsKey(['recipes', 'aioli'])]: doc(aioliMine, 2, 7)
});
const lists = t => t.replace('\n  menuOrder: [', '\n  bookCards: {\n    taken: { burger: [3, 5, ' + AT + '], \'' + SAME + '\': [5, 9, 0] },\n    waiting: { aioli: [2, 7, ' + AT + '] }\n  },\n  menuOrder: [');
const synced = p => wait(p, () => !!(window.LK_RX && window.LK_RX.change('aioli') && window.LK_RX.change('burger')), null, 8000);

(async () => {
  const b = await L.start();
  let p, s;
  const fileBurger = file('burger'), fileAioli = file('aioli');

  p = await L.open(b, '#/r/burger', { who: 'ann', extra: extra(), dataJs: lists, wait: 1400 });
  await synced(p);
  await L.settle(p, 300);
  const shown = await p.evaluate(() => ({ burger: window.LK_APP.byId('burger').yield, n: window.LK_APP.byId('burger').ingredients.length, aioli: window.LK_APP.byId('aioli').yield, waiting: window.LK_RX.waitingIds() }));
  ok(shown.burger === fileBurger.yield && shown.n === fileBurger.ingredients.length, 'taken: every phone shows the newer burger card, not his older copy, with no tap (' + shown.burger + ', ' + shown.n + ' lines)');
  ok(shown.aioli === '[Mine]', 'waiting: the aioli still shows his card until he chooses (' + shown.aioli + ')');
  ok(shown.waiting.join() === 'aioli', 'waiting: the phone counts one card waiting, from the lists, with no read (' + shown.waiting.join() + ')');

  // the chef panel: one quiet row, only while a card waits, opening that recipe
  await go(p, '#/chef');
  await wait(p, () => !!document.querySelector('.c-newer'));
  const row = await text(p, '.c-newer');
  const rowHref = await p.evaluate(() => { const a = document.querySelector('.c-newer a'); return a ? a.getAttribute('href') : ''; });
  const rowQuiet = await p.evaluate(() => { const a = document.querySelector('.c-newer a'); return !!a && !a.classList.contains('dark') && !!document.querySelector('.c-newer .dsh-need-flat'); });
  ok(/A newer card is waiting: Garlic Aioli/.test(row) && rowHref === '#/manage/r/aioli', 'chef Today: one row names the waiting card and Choose opens it (' + row.slice(0, 90) + ' | ' + rowHref + ')');
  ok(rowQuiet, 'chef Today: the row is quiet (no orange button)');

  // the recipe list: the burger is Newer card showing (quiet), the aioli Newer card waiting under Needs a look
  await go(p, '#/manage');
  await wait(p, () => !!document.querySelector('.mg-row a[href="#/manage/r/burger"]'));
  const tags = await p.evaluate(() => {
    const tag = id => [...(document.querySelector('.mg-row a[href="#/manage/r/' + id + '"]') || document.createElement('a')).querySelectorAll('.tag')].map(t => t.textContent + (t.classList.contains('maybe') ? '!' : ''));
    const chip = document.querySelector('.mg-need [data-v="filechanged"]');
    return { burger: tag('burger'), aioli: tag('aioli'), chip: chip ? chip.textContent : '' };
  });
  ok(tags.burger.join() === 'Newer card showing', 'list: the burger says Newer card showing, quiet, and nothing needs a look (' + tags.burger.join() + ')');
  ok(/Newer card waiting · 1$/.test(tags.chip), 'list: Needs a look counts the one waiting card, not the taken one (' + tags.chip + ')');
  await go(p, '#/manage/waiting');
  await L.settle(p, 300);
  const filtered = await p.evaluate(() => ({ hash: location.hash, rows: [...document.querySelectorAll('.mg-row a')].map(a => a.getAttribute('href').split('/').pop()), tags: [...document.querySelectorAll('.mg-row a .tag')].map(t => t.textContent + (t.classList.contains('maybe') ? '!' : '')) }));
  ok(filtered.hash === '#/manage' && filtered.rows.join() === 'aioli', 'the row\'s list: #/manage/waiting opens the list filtered to the waiting cards (' + filtered.hash + ' ' + filtered.rows.join() + ')');
  ok(filtered.tags.indexOf('Newer card waiting!') >= 0, 'list: the aioli says Newer card waiting, marked to look at (' + filtered.tags.join() + ')');

  // the editor on a taken card starts from the newer card, as his version 3
  await go(p, '#/manage/r/burger');
  await editor(p);
  await p.evaluate(() => { const c = document.querySelector('.mg-chb[data-v="card"]'); if (c) c.click(); });
  await L.settle(p, 200);
  const ed = await p.evaluate(() => ({ y: (document.getElementById('mg-yield') || {}).value, state: document.querySelector('.mg-state').textContent, note: (document.querySelector('.mg-newer') || {}).textContent || '', save: document.querySelector('[data-mg="save"]').disabled }));
  ok(ed.y === fileBurger.yield, 'taken editor: the form starts from the newer card (' + ed.y + ')');
  ok(/Newer card showing\. Your version 3 is kept\./.test(ed.state), 'taken editor: the bar says Newer card showing. Your version 3 is kept. (' + ed.state + ')');
  ok(/Newer card showing/.test(ed.note) && / on \w+, 13 Dec|on 13 Dec/.test(ed.note) && !/file|js\/data|fold|copy/i.test(ed.note), 'taken editor: the note names the owner\'s change and its day, in kitchen words (' + ed.note.slice(0, 160) + ')');
  ok(ed.save, 'taken editor: Save is off with nothing changed');

  // a quick change (the drawing editor) on a taken card changes the newer card, never his older copy
  const quick = await p.evaluate(() => window.LK_MG.patchRecipe('burger', r => { r.labelNote = 'Quick'; }).then(x => x && { y: x.rec.r.yield, n: x.rec.r.ingredients.length, off: !!x.rec.off, v: x.v, base: x.rec.base, fp: window.LK_RX.fingerprint('burger') }));
  ok(quick && quick.y === fileBurger.yield && quick.n === fileBurger.ingredients.length && !quick.off && quick.v === 4 && quick.base === quick.fp, 'taken quick change: made to the newer card as version 4, not his older copy (' + JSON.stringify(quick) + ')');

  // Use my version again puts his version 3 in the form; Undo all goes back to the newer card
  await p.evaluate(() => { const c = document.querySelector('.mg-chb[data-v="ing"]'); if (c) c.click(); });
  await p.click('[data-mg="mine-use"]');
  await toast(p);
  const mineSaid = await toastText(p) || '';
  const mineForm = await p.evaluate(() => document.querySelectorAll('[data-f^="ingredients."][data-f$=".name"], .mg-ing-row, .mg-ings > li').length);
  const mineYield = await p.evaluate(() => { const c = document.querySelector('.mg-chb[data-v="card"]'); if (c) c.click(); return (document.getElementById('mg-yield') || {}).value; });
  ok(/Your version 3 is in the form\. Save to make it the card again\./.test(mineSaid) && mineYield === '[Older copy]', 'Use my version again: his version 3 goes in the form, with words that say Save makes it the card (' + mineSaid + ' | ' + mineYield + ', ' + mineForm + ')');
  await p.click('[data-mg="undo-all"]'); await p.click('[data-mg="undo-all"]');
  await L.settle(p, 200);
  await p.evaluate(() => { const c = document.querySelector('.mg-chb[data-v="card"]'); if (c) c.click(); });
  ok(await p.evaluate(() => (document.getElementById('mg-yield') || {}).value) === fileBurger.yield, 'Use my version again, then Undo all: back to the newer card');

  // an edit on the taken card saves the newer card with the edit, as his version 4, and the card shows it
  await p.fill('#mg-yield', 'Edited on the newer card');
  await p.click('[data-mg="save"]'); await toast(p);
  const savedSaid = await toastText(p) || '';
  s = await store(p);
  const rb = s[fsKey(['recipes', 'burger'])] || {};
  ok(/Saved Chicken Burger\. Version 4\./.test(savedSaid) && rb.v === 4 && !rb.off && rb.r.yield === 'Edited on the newer card' && rb.r.ingredients.length === fileBurger.ingredients.length, 'taken edit: saved as version 4 from the newer card, with the edit (' + savedSaid + ', ' + rb.r.ingredients.length + ' lines)');
  await go(p, '#/r/burger');
  ok(await p.evaluate(() => window.LK_APP.byId('burger').yield) === 'Edited on the newer card' && await p.evaluate(() => !window.LK_RX.taken('burger')), 'taken edit: his new version shows on the card, and it is no longer taken');

  // waiting: the aioli editor asks, with the changed lines in front of him; Keep mine keeps his card
  await go(p, '#/manage/r/aioli');
  await editor(p);
  await wait(p, () => !!document.querySelector('.mg-newer'));
  const wn = await text(p, '.mg-newer');
  ok(/A newer card is waiting/.test(wn) && /13 Dec/.test(wn) && /after your version 2/.test(wn), 'waiting editor: a newer card is waiting, updated by the owner on 13 Dec, after his version 2 (' + wn.slice(0, 120) + ')');
  ok(/Takes out Lemon juice/.test(wn) && wn.indexOf('Makes: ' + fileAioli.yield) >= 0, 'waiting editor: the changed lines show what the newer card changes (' + wn.slice(0, 260) + ')');
  ok(!/file|js\/data|fold/i.test(wn), 'waiting editor: kitchen words only, no file or fold');
  ok(await p.evaluate(() => document.querySelector('[data-mg="save"]').disabled), 'waiting editor: Save is off with nothing typed, so the note\'s two choices are the loud buttons');
  await p.click('[data-mg="keep-mine"]'); await toast(p);
  const keptSaid = await toastText(p) || '';
  s = await store(p);
  const ra = s[fsKey(['recipes', 'aioli'])] || {};
  ok(/Kept your card: Garlic Aioli\. Version 3\./.test(keptSaid) && ra.v === 3 && !ra.off && ra.r.ingredients.some(i => i.name === 'Lemon juice'), 'Keep mine: his card saved again as version 3, named (' + keptSaid + ')');
  ok(await p.evaluate(() => window.LK_RX.waitingIds().length === 0 && window.LK_APP.byId('aioli').yield === '[Mine]'), 'Keep mine: nothing waits any more, and his card shows');
  await go(p, '#/chef');
  await L.settle(p, 400);
  ok(await p.evaluate(() => !document.querySelector('.c-newer')), 'Keep mine: the chef Today row is gone');
  ok(p.errors.length === 0, 'no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // waiting, the other choice: Show the newer card (two taps) sends his copy back and the newer card shows
  p = await L.open(b, '#/manage/r/aioli', { who: 'ann', extra: extra(), dataJs: lists, wait: 1400 });
  await synced(p);
  await go(p, '#/manage'); await go(p, '#/manage/r/aioli');
  await editor(p);
  await wait(p, () => !!document.querySelector('.mg-newer [data-mg="off"]'));
  await p.click('.mg-newer [data-mg="off"]');
  const armedSaid = await text(p, '.mg-newer [data-mg="off"]');
  await p.click('.mg-newer [data-mg="off"]'); await toast(p);
  const offSaid = await toastText(p) || '';
  s = await store(p);
  ok(/Tap again: show the newer card/.test(armedSaid) && /Showing the newer card: Garlic Aioli\. Version 3\./.test(offSaid) && (s[fsKey(['recipes', 'aioli'])] || {}).off === true, 'Show the newer card: two taps, named, his copy sent back as version 3 (' + armedSaid + ' | ' + offSaid + ')');
  ok(await p.evaluate(y => window.LK_APP.byId('aioli').yield === y && window.LK_RX.waitingIds().length === 0, fileAioli.yield), 'Show the newer card: the newer card shows and nothing waits');
  ok(p.errors.length === 0, 'Show the newer card: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // a copy taken because the fold wrote it into the file: Changed here, no newer card words, no Use my version again
  p = await L.open(b, '#/manage', { who: 'ann', extra: extra(), dataJs: lists, wait: 1400 });
  await synced(p);
  await go(p, '#/manage'); await go(p, '#/manage/r/' + SAME);
  await editor(p);
  const same = await p.evaluate(() => ({ note: !!document.querySelector('.mg-newer'), mine: !!document.querySelector('[data-mg="mine-use"]'), state: document.querySelector('.mg-state').textContent }));
  ok(!same.note && !same.mine && /Saved\. Version 5\./.test(same.state), 'folded copy: no newer card words or Use my version again, the bar says Saved. Version 5. (' + same.state + ')');
  await go(p, '#/manage');
  await p.evaluate(() => { const c = document.querySelector('.mg-need [data-v="changed"]'); if (c) c.click(); });
  await L.settle(p, 300);
  const sameTag = await p.evaluate(id => { const a = document.querySelector('.mg-row a[href="#/manage/r/' + id + '"]'); return a ? [...a.querySelectorAll('.tag')].map(t => t.textContent).join() : 'no row'; }, SAME);
  ok(sameTag === 'Changed here, version 5', 'folded copy: the list says Changed here, version 5, not Newer card showing (' + sameTag + ')');

  // with no signal, a save on a taken card keeps the head chef's own version 3 in Earlier versions, not the newer card
  await go(p, '#/manage/r/burger');
  await editor(p);
  await p.evaluate(() => { const c = document.querySelector('.mg-chb[data-v="card"]'); if (c) c.click(); window.__fake.mode = 'hold'; });
  await p.fill('#mg-yield', 'Edited with no signal');
  await p.click('[data-mg="save"]');
  await wait(p, k => !!window.__fake.dump()[k], fsKey(['recipes', 'burger', 'hist', '3']));
  s = await store(p);
  const h3 = (s[fsKey(['recipes', 'burger', 'hist', '3'])] || {}).was || {};
  ok(h3.v === 3 && h3.r && h3.r.yield === '[Older copy]' && h3.r.ingredients.length === burgerOld.ingredients.length, 'no signal: Earlier versions keep his own version 3, not the newer card (' + (h3.r && h3.r.yield) + ')');
  ok((s[fsKey(['recipes', 'burger'])] || {}).r.yield === 'Edited with no signal', 'no signal: the save is version 4 from the newer card, with the edit');
  await p.evaluate(() => window.__fake.release());
  ok(p.errors.length === 0, 'folded copy and no signal: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // a waiting copy with a drawing made in the book (owner, 15 Dec 2026): the note says the newer card has not got it
  {
    const ex = extra(); ex[fsKey(['recipes', 'aioli'])] = doc(Object.assign(clone(aioliMine), { art: '@d-aioli' }), 2, 7);
    p = await L.open(b, '#/manage', { who: 'ann', extra: ex, dataJs: lists, wait: 1400 });
    await synced(p);
    await go(p, '#/manage/r/aioli');
    await editor(p);
    await wait(p, () => !!document.querySelector('.mg-newer'));
    const dn = await text(p, '.mg-newer-drawn');
    ok(/drawing made in the book/.test(dn) && /until it is drawn again/.test(dn), 'waiting with a book drawing: the note says the newer card has not got the drawing (' + dn + ')');
    await go(p, '#/manage/r/burger'); await editor(p);
    ok(await p.evaluate(() => !document.querySelector('.mg-newer-drawn')), 'a card with no book drawing has no drawing line');
    ok(p.errors.length === 0, 'book drawing: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  // a phone with no lists in its js/data.js (before the first fold that writes them): nothing changes, as before
  p = await L.open(b, '#/r/burger', { who: 'ann', extra: extra(), wait: 1400 });
  await synced(p);
  await L.settle(p, 300);
  ok(await p.evaluate(() => window.LK_APP.byId('burger').yield === '[Older copy]' && window.LK_RX.waitingIds().length === 0 && !window.LK_RX.taken('burger')), 'no lists: his copies show as before, and nothing is taken or waiting');
  await p.context().close();

  await b.close();
  L.report(R);
})().catch(e => { console.log(R.join("\n")); console.error(e); process.exit(1); });
