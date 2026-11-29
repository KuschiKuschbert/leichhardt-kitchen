// The Handy page beside the prep list shows only what the list does not already show. No "Do these first" box and no
// "Progress by section" bars. Quick add is one row of one-tap chips: due today, then usual for this weekday, then
// regulars, each line once and never one that is already on the list. On a phone or tablet the chips are in the add
// box only; Handy's copy is for big screens, where the add box has none (23 Oct 2026).
const L = require('./lib');
const { R, ok } = L.results();
const today = L.ymd(new Date(L.NOW));
const ago = n => L.ymd(new Date(L.NOW - n * 86400000));
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const store = page => page.evaluate(() => window.__fake.dump());
const dow = String(new Date(L.NOW).getDay());
const dname = new Date(L.NOW).toLocaleDateString('en-AU', { weekday: 'long' });
// where: the chips that show at this width, Handy's (big screens) or the add box's (phones and tablets)
const side = (page, where) => page.evaluate(w => {
  const r = document.querySelector('.nb-right'), q = r.querySelector('.nb-quick');
  return {
    heads: [...r.querySelectorAll('h3.nb-sh')].map(e => e.textContent.trim()),
    text: r.innerText,
    sub: (r.querySelector('.nb-ph .nb-date') || {}).innerText,
    handyQuick: !!q && q.getClientRects().length > 0,
    chips: [...document.querySelectorAll(w + ' .nb-usual .chip')].map(e => ({ p: e.getAttribute('data-p'), t: e.textContent.trim() })),
    due: document.querySelectorAll('[data-p="due"]').length
  };
}, where);
(async () => {
  const b = await L.start();
  const extra = {}, dw = {};
  dw[dow] = 3;
  // Make aioli: made every 2 days, last 2 days ago, so it is due. It is a regular too, but shows once (as due).
  [6, 4, 2].forEach(n => { extra[fsKey(['days', ago(n), 'items', 'a' + n])] = { text: 'Make aioli', station: 'Sauce', qty: '', recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - n * 86400000, done: true, doneBy: 'Ann', doneById: 'ann', doneAt: L.NOW - n * 86400000 + 3600000, deleted: false }; });
  extra[fsKey(['learned', 'make-aioli'])] = { text: 'Make aioli', uses: 5, typed: 5, secs: { sauce: { name: 'Sauce', n: 5 } }, dow: {} };
  extra[fsKey(['learned', 'pick-mint'])] = { text: 'Pick mint', uses: 3, typed: 3, qtys: { bunch: { q: '2 bunches', n: 3 } }, secs: { larder: { name: 'Larder', n: 3 } }, dow: dw };
  extra[fsKey(['learned', 'mise-onions'])] = { text: 'Mise onions', uses: 6, typed: 6, secs: { larder: { name: 'Larder', n: 6 } }, dow: {} };
  // on today's list already, so never a chip
  extra[fsKey(['learned', 'slice-onions'])] = { text: 'Slice onions', uses: 9, typed: 9, secs: { larder: { name: 'Larder', n: 9 } }, dow: dw };

  for (const w of [390, 1280]) {
    const tag = w + ' px: ';
    const p = await L.open(b, '#/prep', { extra, width: w, height: w > 400 ? 900 : 844, wait: 1600 });
    const wide = w >= 900, where = wide ? '.nb-right' : '.nb-qadd';
    if (!wide) await L.pLog(p);   // on a phone the add box, and its chips, are in the Add a line sheet
    const h = await side(p, where);
    ok(h.sub === (wide ? 'Done today and quick add' : 'Done today'), tag + 'Handy says what is on it (' + h.sub + ')');
    ok(!/Do these first/.test(h.text), tag + 'no Do these first box');
    ok(!h.heads.some(x => /Progress by section|^Due today$|^Regulars$|^Usual for/.test(x)), tag + 'no separate Progress, Due today, Usual or Regulars headings (' + h.heads.join(', ') + ')');
    ok(h.heads.indexOf('Quick add') > h.heads.indexOf('Done today (0)') && h.heads.indexOf('Done today (0)') >= 0 && h.heads.indexOf('Tools') < 0, tag + 'Done today, then Quick add, and no Tools (they moved to the chef menu)');
    if (wide) {
      ok(h.handyQuick && /Tap to add/.test(h.text) && !await p.locator('[data-k="p-quick-find"]').count(), tag + 'a short Quick add list needs only its one-tap suggestions');
      ok(await p.evaluate(() => !document.querySelector('.nb-qadd') || !document.querySelector('.nb-qadd').getClientRects().length), tag + 'the add box has no second row of chips');
    } else {
      ok(!h.handyQuick && !/Tap to add/.test(h.text), tag + 'Handy shows no second copy of Quick add: the chips are in the add box');
    }
    const names = h.chips.map(c => c.t.replace(/\s+/g, ' '));
    ok(names.length === 3 && /^Make aioli/.test(names[0]) && /^Pick mint/.test(names[1]) && /^Mise onions/.test(names[2]), tag + 'one row: due, then usual, then regular, each once (' + names.join(' | ') + ')');
    ok(!names.some(n => /Slice onions/.test(n)), tag + 'a line already on the list is not offered');
    ok(/every 2 days, last \w{3}/.test(names[0] || ''), tag + 'due chip says how often and when last');
    ok(new RegExp('3 ' + dname + 's').test(names[1] || ''), tag + 'usual chip says how many ' + dname + 's');
    ok(/6 uses/.test(names[2] || ''), tag + 'regular chip says how many times');
    ok(names[0].includes('Sauce · Due today') && names[1].includes('2 bunches Larder'), tag + 'the chip shows its usual amount and destination before the reason');
    ok(h.chips.every(c => c.p === 'quick') && h.due === 0, tag + 'every chip uses the one quick add tap');
    ok(!(await L.overflow(p)), tag + 'no sideways scroll');

    if (w === 390) {
      // tap the due chip: it goes on with its section, says so, and leaves Quick add
      await p.evaluate(() => { const c = [...document.querySelectorAll('.nb-qadd [data-p="quick"]')].find(x => /Make aioli/.test(x.textContent)); c.scrollIntoView(); c.click(); });
      await L.settle(p, 400);
      // the chip is in the open add sheet: its receipt says it (step 2b, 5 Nov 2026)
      const t = await p.evaluate(() => { const e = document.querySelector('.p-sheet .just-l:last-child .just-n'); return e ? e.textContent : ''; });
      ok(/^Make aioli to Sauce$/i.test(t.trim()), 'tap: the sheet says Make aioli to Sauce (' + t + ')');
      const s = await store(p);
      ok(Object.keys(s).filter(k => k.indexOf('/days/' + today + '/items/') > 0 && s[k].text === 'Make aioli' && s[k].station === 'Sauce' && !s[k].deleted).length === 1, 'tap: one Make aioli line written for today');
      const after = await side(p, where);
      ok(!after.chips.some(c => /Make aioli/.test(c.t)), 'tap: the chip leaves Quick add once the line is on the list');
    }
    ok(p.errors.length === 0, tag + 'no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }
  // A long list in Handy can be searched by item or destination without changing the Add sheet draft.
  const offers = {};
  for (let i = 0; i < 13; i++) {
    const text = i === 0 ? 'Pick basil' : 'Prep tray ' + i;
    offers[fsKey(['learned', i === 0 ? 'pick-basil' : 'prep-tray-' + i])] = {
      text, uses: 20 - i, typed: 20 - i, dow: {}, secs: i ? {} : { larder: { name: 'Larder', n: 4 } }
    };
  }
  const p = await L.open(b, '#/prep', { extra: offers, width: 1280 });
  const find = p.getByRole('searchbox', { name: 'Find a Quick add item or section' });
  const card = p.locator('.nb-quick'), visible = card.locator('[data-p="quick"]:visible');
  const interruption = fsKey(['days', today, 'items', 'interruption']);
  await find.fill('b');
  await p.evaluate(([key, sample]) => __fake.write(key, { ...__fake.dump()[sample], text: 'Prep tray 1' }), [interruption, fsKey(['days', today, 'items', 'i1'])]);
  await L.waitFor(p, () => document.querySelectorAll('.nb-quick [data-p="quick"]').length === 12);
  ok(await p.evaluate(() => document.activeElement.matches('[data-k="p-quick-find"]') && document.activeElement.value === 'b'), 'a live drop to twelve offers keeps an unfinished one-letter search and keyboard focus');
  await p.evaluate(key => __fake.write(key, { ...__fake.dump()[key], deleted: true }), interruption);
  await L.waitFor(p, () => document.querySelectorAll('.nb-quick [data-p="quick"]').length === 13);
  await find.fill('lArDeR');
  await L.waitFor(p, () => document.querySelector('.nb-quick [data-k="p-quick-find"]').dataset.committedQuery === 'lArDeR');
  ok(await visible.count() === 1 && /Pick basil/.test(await visible.innerText()), 'a section filter finds the right suggestion, ignoring case');
  await p.evaluate(key => __fake.write(key, { ...__fake.dump()[key], qty: '3 tubs' }), fsKey(['days', today, 'items', 'i1']));
  await L.waitFor(p, () => /3 tubs/.test(document.querySelector('#nbr-i1').textContent));
  ok(await visible.count() === 1 && await find.evaluate(el => el === document.activeElement && el.value === 'lArDeR'), 'another cook editing a line preserves the filter, results and focus');
  await find.fill('unknown dish');
  await card.getByText('No matching suggestions.').waitFor();
  ok(await visible.count() === 0 && await card.getByRole('button', { name: 'Clear search' }).isVisible(), 'an unmatched search explains the empty list and can be cleared');
  await card.getByRole('button', { name: 'Clear search' }).click();
  ok(await visible.count() === 13, 'clearing restores every suggestion');
  await find.fill('tray');
  await L.waitFor(p, () => document.querySelector('[data-k="p-quick-find"]').dataset.committedQuery === 'tray');
  await visible.filter({ hasText: 'Prep tray 6' }).focus();
  const busyKey = fsKey(['days', today, 'items', 'another-tray']);
  await p.evaluate(([key, sample]) => __fake.write(key, { ...__fake.dump()[sample], text: 'Prep tray 1' }), [busyKey, fsKey(['days', today, 'items', 'i1'])]);
  await L.waitFor(p, () => document.querySelectorAll('.nb-quick [data-p="quick"]:not([hidden])').length === 11);
  ok(await p.evaluate(() => document.activeElement.textContent.includes('Prep tray 6')), 'another cook adding an earlier suggestion preserves keyboard focus on the same item');
  await p.evaluate(key => __fake.write(key, { ...__fake.dump()[key], deleted: true }), busyKey);
  await L.waitFor(p, () => document.querySelectorAll('.nb-quick [data-p="quick"]:not([hidden])').length === 12);
  await find.fill('basil');
  await L.waitFor(p, () => document.querySelector('[data-k="p-quick-find"]').dataset.committedQuery === 'basil');
  await p.evaluate(() => { location.hash = '#/orders'; });
  await card.waitFor({ state: 'detached' });
  await p.evaluate(() => { location.hash = '#/prep'; });
  await find.waitFor();
  ok(await find.inputValue() === '' && await visible.count() === 13, 'returning to Prep starts with every suggestion and a fresh search');
  await find.fill('basil');
  await L.waitFor(p, () => document.querySelector('[data-k="p-quick-find"]').dataset.committedQuery === 'basil');
  await visible.focus();
  await visible.press('Enter');
  await card.getByText('No matching suggestions.').waitFor();
  ok(await find.evaluate(el => document.activeElement === el), 'adding the last filtered offer by keyboard returns focus to its search');
  const added = Object.values(await store(p)).filter(x => x.text === 'Pick basil' && x.station === 'Larder' && !x.deleted);
  ok(added.length === 1 && await find.inputValue() === 'basil', 'one tap adds the filtered item once with its shown destination and keeps the active filter at twelve offers');
  await card.getByRole('button', { name: 'Clear search' }).click();
  ok(await visible.count() === 12 && /General/.test(await visible.first().innerText()), 'unknown sections are shown under General');
  ok(!(await L.overflow(p)) && !p.errors.length, 'search and clear keep the page within the viewport without errors');
  await p.evaluate(prefix => {
    const sample = __fake.dump()[prefix + 'i1'];
    for (let i = 1; i < 13; i++) __fake.write(prefix + 'finished-tray-' + i, { ...sample, text: 'Prep tray ' + i });
  }, fsKey(['days', today, 'items']) + '/');
  await card.waitFor({ state: 'detached' });
  ok(!await find.count(), 'once every suggestion is on the list the card gives all its space back');
  await p.context().close();

  const config = fsKey(['config', 'main']);
  const staff = await L.open(b, '#/prep', { width: 1280, who: 'ann', extra: {
    ...extra, [config]: { ...L.seed()[config], kitSecs: [{ id: 'grill', name: 'Grill' }] }
  } });
  await staff.locator('.ks-b[data-v="grill"]').click();
  const mint = staff.locator('.nb-quick [data-p="quick"]').filter({ hasText: 'Pick mint' });
  await mint.waitFor();
  ok(/2 bunches Grill/.test((await mint.textContent()).trim()), 'a cook with an assigned section sees their actual destination on the suggestion');
  await mint.click();
  await L.waitFor(staff, () => Object.values(__fake.dump()).some(x => x.text === 'Pick mint' && x.station === 'Grill' && x.qty === '2 bunches'));
  ok(!(await mint.count()), 'the assigned cook adds the shown amount to Grill and the suggestion leaves the list');
  await staff.context().close();
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
