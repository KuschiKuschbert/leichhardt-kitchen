// Prep, Clean notebook (3 Nov 2026, work pages redesign A, docs/work-pages-design-options/brief.md): the list comes
// first. Add a line opens the add form as a sheet (on a phone the button floats above the tab bar). Start here is
// numbered on the lines themselves, "3 of 13 done" is the way to Done today, the line's ! is the one urgent control, and
// the lines written after tonight's list was started sit last under Tonight, for tomorrow.
const L = require('./lib');
const { R, ok } = L.results(), { txt } = L;
const today = L.ymd(new Date(L.NOW));
const fsKey = p => ['kitchens', L.PIN].concat(p).join('/');
const store = p => p.evaluate(() => window.__fake.dump());
const lines = async (p, text) => Object.entries(await store(p)).filter(([k, v]) => k.indexOf(fsKey(['days', today, 'items'])) === 0 && v.text === text);
const extra = {};
extra[fsKey(['days', today, 'items', 'stuck1'])] = { text: 'Cure salmon', station: 'Larder', qty: '', recipe: '', addedBy: 'Rolled over', addedById: '', addedAt: L.NOW - 8 * 3600000, rolled: 3, done: false, deleted: false };
(async () => {
  const b = await L.start();

  // a sous chef's phone: the list first, the form behind Add a line
  let p = await L.open(b, '#/prep', { who: 'sam', extra, wait: 1600 });
  ok(!(await p.$('#p-text')) && !(await p.$('.nb-foot .nb-add')), 'phone: no add form on the page until Add a line');
  const btn = await p.evaluate(() => { const b = document.querySelector('.nb-addline').getBoundingClientRect(), t = document.querySelector('.tabbar').getBoundingClientRect(); return { above: b.bottom <= t.top, inView: b.top >= 0 && b.right <= innerWidth, h: Math.round(b.height) }; });
  ok(btn.above && btn.inView && btn.h >= 48, 'phone: Add a line floats above the tab bar, in thumb reach (' + JSON.stringify(btn) + ')');
  ok(await p.evaluate(() => document.querySelector('.nb-row').getBoundingClientRect().top < 420), 'phone: the first line starts in the top half of the screen');

  // Start here, numbered on the lines
  const nums = await p.$$eval('.nb-row .nb-t[data-n]', l => l.map(e => e.getAttribute('data-n')).join(','));
  ok(nums.split(',').sort().join(',') === '1,2,3' && !(await p.$('.nb-start')), 'Start here: 1, 2 and 3 on three lines, no separate Start here box (' + nums + ')');

  // one urgent control: Stuck lines (rolled 3 times) offers no Urgent button of its own
  ok(/Cure salmon/.test(await txt(p, '.nb-stuck') || '') && !(await p.$('.nb-stuck [data-p="urgent"]')) && !!(await p.$('[data-ln$="/stuck1"] .nb-star')), 'one urgent control: the line\'s !, no Urgent button in Stuck lines');

  // Add a line: a sheet over a dimmed page, the cursor in the box; Escape closes it and keeps the words
  await p.click('[data-p="write"]'); await L.settle(p, 250);
  ok(await p.evaluate(() => !!document.querySelector('.p-sheet[role="dialog"]') && !!document.querySelector('.sheet-bg') && document.activeElement && document.activeElement.id === 'p-text'), 'Add a line: a sheet over a dimmed page, the cursor in the box');
  await p.keyboard.type('Zest limes');
  await p.keyboard.press('Escape'); await L.settle(p, 200);
  ok(!(await p.$('.p-sheet')) && await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('nb-addline')), 'Escape closes it, back on Add a line');
  await L.pLog(p);
  ok(await p.evaluate(() => document.getElementById('p-text').value) === 'Zest limes', 'the words typed are still there');
  await p.evaluate(() => document.getElementById('p-text').focus()); await p.keyboard.press('Enter'); await L.settle(p, 500);
  ok((await lines(p, 'Zest limes')).length === 1 && !!(await p.$('.p-sheet')) && await p.evaluate(() => document.activeElement && document.activeElement.id === 'p-text' && !document.activeElement.value), 'Add saves the line; the sheet stays for the next one, the box empty');
  // since 5 Nov 2026 (docs/action-feedback.md, step 2b) the open sheet says it under the box, and no slip covers the page
  ok(await p.evaluate(() => { const r = document.querySelector('.p-sheet .just-r'); return !!r && /Added just now/i.test(r.textContent) && /Zest limes/.test(r.textContent) && !document.querySelector('.p-toast'); }), 'the sheet says Added just now under the box, with no slip over the page');
  await p.click('.p-sheet [data-p="p-log-close"]'); await L.settle(p, 200);
  ok(!(await p.$('.p-sheet')), 'Close closes it');

  // Done today behind the count
  ok(!(await p.$('[data-p="donejump"]')), 'nothing ticked: the count is not a button');
  await p.click('.nb-row .nb-box'); await L.settle(p, 400);
  await p.evaluate(() => window.scrollTo(0, 0));
  ok(/^1 of \d+ done$/.test((await txt(p, 'button.nb-prog') || '').trim()), 'one ticked: "1 of n done" is a button');
  await p.click('button.nb-prog'); await L.settle(p, 900);
  ok(await p.evaluate(() => { const r = document.getElementById('nb-donebox').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), 'a tap on the count goes to Done today');
  await p.evaluate(key => __fake.write(key, { text: 'Blanch beans', station: 'Pans', done: true, doneAt: Date.now(), doneBy: 'Ann', doneById: 'ann' }),
    fsKey(['days', today, 'items', 'another']));
  await L.waitFor(p, () => document.querySelectorAll('#nb-history-list li').length === 2);
  ok(await p.locator('#nb-history-list li:visible').count() === 2 && await p.locator('[data-p="history-fold"]').getAttribute('aria-expanded') === 'true',
    'a progress jump with one tick keeps the full history open when a second cook ticks');
  ok(!(await L.overflow(p)) && p.errors.length === 0, 'phone: no sideways scroll, no page errors ' + p.errors.join(' | '));
  await p.context().close();

  // Tonight, for tomorrow: a line written after tonight's list was started sits last under its own heading
  p = await L.open(b, '#/prep', { who: 'sam', wait: 1600 });
  await p.clock.fastForward('07:00:00'); await L.settle(p, 600);
  await L.pLog(p);
  await p.fill('#p-text', 'Pickle red onion'); await p.press('#p-text', 'Enter'); await L.settle(p, 500);
  await p.keyboard.press('Escape'); await L.settle(p, 200);
  const last = await p.evaluate(() => { const hs = [...document.querySelectorAll('.nb-left .nb-hd')]; const h = hs[hs.length - 1]; const row = h && h.nextElementSibling && h.nextElementSibling.nextElementSibling; return { head: h ? h.textContent : '', row: row ? row.textContent : '' }; });
  ok(/^Tonight, for tomorrow/.test(last.head) && /Pickle red onion/.test(last.row), 'tonight: the new line is last, under Tonight, for tomorrow (' + JSON.stringify(last) + ')');
  ok(p.errors.length === 0, 'tonight: no page errors ' + p.errors.join(' | '));
  await p.context().close();

  const finished = {};
  for (let i = 0; i < 12; i++) {
    finished[fsKey(['days', today, 'items', 'finished' + i])] = { text: 'Roast veg batch ' + i, station: 'Pans', qty: '2 trays',
      done: true, doneBy: 'Ann', doneById: 'ann', doneAt: L.NOW - (i + 1) * 60000, deleted: false };
  }
  // Tablet and laptop: one receipt, an explicit history fold, and the usual Undo.
  for (const [w, h] of [[768, 1024], [1280, 900]]) {
    p = await L.open(b, '#/prep', { who: 'sam', extra: finished, width: w, height: h, wait: 1600 });
    await L.waitFor(p, () => document.querySelectorAll('#nb-history-list li').length === 12);
    const history = p.locator('#nb-history-list');
    const fold = p.getByRole('button', { name: /^(Show|Hide) earlier/ });
    ok(await history.locator('li:visible').count() === 1 && /Roast veg batch 0/.test(await history.innerText()) &&
      await fold.innerText() === 'Show earlier (11)', w + ' px: only the latest receipt and eligible Undo are shown');
    await history.getByRole('button', { name: 'Undo the tick on Roast veg batch 0' }).focus();
    const added = fsKey(['days', today, 'items', 'newest']);
    await p.evaluate(([key, row]) => __fake.write(key, row), [added, { ...Object.values(finished)[0], text: 'Dress slaw', doneAt: L.NOW }]);
    await L.waitFor(p, () => document.querySelector('#nb-history-list li')?.innerText.includes('Dress slaw'));
    ok(await fold.evaluate(el => el === document.activeElement) && await history.locator('li:visible').count() === 1,
      w + ' px: if another cook overtakes the focused compact Undo, focus moves to Show earlier');
    await p.click('[data-p="donejump"]');
    ok(await history.locator('li:visible').count() === 13 && await history.evaluate(el => !el.scrollTop && el === document.activeElement) &&
      await fold.getAttribute('aria-expanded') === 'true', w + ' px: the progress count opens all ticks in one tap and focuses the list');
    await fold.click();
    ok(await history.locator('li:visible').count() === 1 && await fold.getAttribute('aria-expanded') === 'false',
      w + ' px: Hide earlier restores the one-line history');
    await fold.click();
    const old = history.locator('[data-ln$="/finished4"]');
    const offset = () => old.evaluate(el => el.offsetTop - el.parentElement.scrollTop);
    await old.evaluate(el => { el.parentElement.scrollTop = el.offsetTop + 4; });
    const before = await offset();
    const second = fsKey(['days', today, 'items', 'next']);
    await p.evaluate(([key, row]) => __fake.write(key, row), [second, { ...Object.values(finished)[0], text: 'Chop dill', doneAt: L.NOW + 1 }]);
    await L.waitFor(p, () => document.querySelector('#nb-history-list li')?.innerText.includes('Chop dill'));
    ok(Math.abs(await offset() - before) <= 1, w + ' px: another cook finishing a job keeps the older tick in place');
    await p.getByRole('button', { name: 'Undo the tick on Roast veg batch 4' }).click();
    await L.waitFor(p, () => !document.querySelector('#nb-history-list [data-ln$="/finished4"]'));
    ok(await p.locator('#nbr-finished4 .nb-box').getAttribute('aria-pressed') === 'false', w + ' px: Undo on an earlier tick returns the job to Prep');
    const nextOffset = await history.locator('[data-ln$="/finished5"]').evaluate(el => el.offsetTop - el.parentElement.scrollTop);
    ok(Math.abs(nextOffset) < 44, w + ' px: undoing the top visible tick keeps its older neighbour in view');
    await p.click('[data-p="donejump"]');
    ok(await history.evaluate(el => !el.scrollTop && el === document.activeElement), w + ' px: the progress count focuses the newest tick in one tap');
    if (w === 1280) {
      await fold.click();
      await p.evaluate(() => { __fake.mode = 'hold'; });
      await p.locator('#nbr-finished4 .nb-box').click();
      await p.clock.runFor(4000);
      const pendingRow = history.locator('[data-ln$="/finished4"]');
      await L.waitFor(p, () => !!document.querySelector('#nb-history-list [data-ln$="/finished4"] .nb-unsent'));
      await p.evaluate(([key, row]) => __fake.write(key, { ...row, text: 'Whisk dressing', doneAt: Date.now() + 1000 }),
        [fsKey(['days', today, 'items', 'after-held']), Object.values(finished)[0]]);
      await L.waitFor(p, () => document.querySelector('#nb-history-list li')?.textContent.includes('Whisk dressing'));
      ok(await pendingRow.isVisible() && await history.locator('li:visible').count() === 2 && await fold.getAttribute('aria-expanded') === 'false',
        'a newer tick leaves the older Not sent receipt in the compact history');
      await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
      await L.waitFor(p, () => !document.querySelector('#nb-history-list [data-ln$="/finished4"] .nb-unsent'));
      ok(!await pendingRow.isVisible() && await history.locator('li:visible').count() === 1,
        'acknowledgement folds the older job again and keeps the latest visible');
    }
    const inHead = await p.evaluate(() => !!document.querySelector('.nb-ph .nb-addline') && getComputedStyle(document.querySelector('.nb-addline')).position !== 'fixed');
    await L.pLog(p);
    const fits = await p.evaluate(() => { const s = document.querySelector('.p-sheet').getBoundingClientRect(); return s.left >= 0 && s.right <= innerWidth && s.top >= 0 && s.bottom <= innerHeight; });
    ok(inHead && fits && !(await L.overflow(p)), w + ' px: Add a line in the page header, the sheet fits, no sideways scroll');
    ok(p.errors.length === 0, w + ' px: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  }

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
