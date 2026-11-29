// The Handy page beside the prep list shows only what the list does not already show. No "Do these first" box and no
// "Progress by section" bars. Quick add shows the first three ranked offers. More suggestions opens the rest.
// Every row adds with one tap, from the narrow Add a line sheet or the wide Handy column.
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
    ok(h.heads.includes('Done today (0)') && h.heads.indexOf('Tools') < 0, tag + 'Handy retains Done today, with Tools in the chef menu');
    if (wide) {
      ok(h.handyQuick && h.heads.indexOf('Quick add') < h.heads.indexOf('Done today (0)') && !await p.locator('[data-p="quick-more"]').count(), tag + 'the short list shows the three actions above Done today with no More control');
      ok(await p.evaluate(() => !document.querySelector('.nb-qadd') || !document.querySelector('.nb-qadd').getClientRects().length), tag + 'the add box has no second row of chips');
    } else {
      ok(!h.handyQuick && !p.errors.length, tag + 'the narrow sheet alone shows Quick add');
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
  await card.getByRole('button', { name: 'More suggestions (10)' }).waitFor();
  ok(await visible.count() === 3 && !await find.count(), 'three labelled rows make the shortlist with search behind More');
  await card.getByRole('button', { name: 'More suggestions (10)' }).click();
  ok(await find.evaluate(el => el === document.activeElement), 'More opens the complete list and focuses its search');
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
  await card.getByRole('button', { name: 'More suggestions (10)' }).waitFor();
  ok(await visible.count() === 3 && !await find.count(), 'returning to Prep starts with the shortlist');
  await card.getByRole('button', { name: 'More suggestions (10)' }).click();
  ok(await find.inputValue() === '' && await visible.count() === 13, 'reopening shows every available suggestion with a fresh search');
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
  // Another device writes one or more offers onto the list while the local cook is browsing.
  const takeTrays = (page, start, end) => page.evaluate(([prefix, start, end]) => {
    const sample = __fake.dump()[prefix + 'i1'];
    for (let i = start; i <= end; i++) __fake.write(prefix + 'finished-tray-' + i, { ...sample, text: 'Prep tray ' + i });
  }, [fsKey(['days', today, 'items']) + '/', start, end]);
  await find.focus();
  await takeTrays(p, 1, 12);
  await card.waitFor({ state: 'detached' });
  ok(!await find.count() && await p.locator('[data-p="write"]').evaluate(el => el === document.activeElement),
    'when the last offer disappears while searching, focus returns to Add a line');
  await p.context().close();

  const phone = await L.open(b, '#/prep', { extra: offers, width: 390, height: 844 });
  await L.pLog(phone);
  const sheet = phone.locator('.nb-qadd');
  const rows = sheet.locator('[data-p="quick"]:visible');
  const more = sheet.locator('[data-p="quick-more"]');
  const search = sheet.locator('[data-k="p-quick-find"]');
  ok(await rows.count() === 3 && await rows.first().getByText('Add', { exact: true }).isVisible(), 'phone shows three rows with a visible Add action');
  await more.click();
  await search.fill('basil');
  await L.waitFor(phone, () => document.querySelector('.nb-qadd [data-k="p-quick-find"]').dataset.committedQuery === 'basil');
  await rows.first().focus();
  await phone.evaluate(k => __fake.write(k, { ...__fake.dump()[k], qty: '4 tubs' }), fsKey(['days', today, 'items', 'i1']));
  await L.waitFor(phone, () => /4 tubs/.test(document.querySelector('#nbr-i1').textContent));
  ok(await rows.count() === 1 && await rows.first().evaluate(el => el === document.activeElement), 'a live edit keeps the filtered phone result focused in the sheet');
  await rows.first().press('Enter');
  await sheet.getByText('No matching suggestions.').waitFor();
  ok(await search.evaluate(el => el === document.activeElement), 'adding the last phone match returns focus to search');
  await more.click();
  ok(await rows.count() === 3 && !await search.count() && await more.evaluate(el => el === document.activeElement), 'Show fewer resets the search and returns to three suggestions');
  await more.click();
  ok(await rows.count() === 12 && await search.inputValue() === '', 'opening More after collapsing starts a fresh search');
  await phone.locator('.p-sheet .sheet-x').click();
  await L.pLog(phone);
  ok(await rows.count() === 3 && !await search.count(), 'closing the sheet resets disclosure on the next open');
  await more.click();
  await takeTrays(phone, 1, 9);
  await L.waitFor(phone, () => document.querySelectorAll('.nb-qadd [data-p="quick"]').length === 3);
  await more.press('Enter');
  ok(!await more.count() && await rows.first().evaluate(el => el === document.activeElement),
    'when only three offers remain, Show fewer returns focus to the first visible Add row');
  await takeTrays(phone, 10, 12);
  await sheet.waitFor({ state: 'detached' });
  ok(await phone.locator('#p-text').evaluate(el => el === document.activeElement),
    'when the last suggestion disappears in the Add sheet, focus returns to the editable line');
  ok(!await L.overflow(phone) && !phone.errors.length, 'phone shortlist and expanded results fit without page errors');
  await phone.context().close();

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
