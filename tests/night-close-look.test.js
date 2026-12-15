// Night close, the council's mix (head chef, 1 Dec 2026, docs/night-close-look-options/brief.md): one name per step,
// what holds each step in words, the day page's row words and floor reminder, a refused save shown as refused (never a
// check the phone made itself), one Finish that a tick does not rebuild, two layouts (steps on top, a right-hand column
// from 1100 px), Extra large text, a failed book read, and an older Cleaning script with no compact view. Synthetic data.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const day = '2026-11-30', clock = Date.parse(day + 'T21:01:00+10:00'); // a Monday, a minute after the close time
const key = name => 'kitchens/' + L.PIN + '/' + name;
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pass', name: 'Pass' }];
const all = schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
const base = { from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam', prev: '', next: '' };
function task(code, section) {
  const job = JSON.parse(JSON.stringify(all.find(t => t.plan.template === code)));
  const name = section ? sections.find(s => s.id === section).name : '';
  return Object.assign(job, { section: section || '', sectionName: name, shared: !section, root: code }, base);
}
// Grill's Pack down: a job with two checks and a one-tap job; its Monday job is Cleaning
const programme = {
  [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections, nightCloseTime: '21:00' },
  [key('cleaningTasks/pd-grill-01')]: task('pd-grill-01'),
  [key('cleaningTasks/pd-grill-04')]: task('pd-grill-04'),
  [key('cleaningTasks/sc-grill-01')]: task('sc-grill-01', 'grill')
};
async function station(b, width, more) {
  const p = await L.open(b, '#/', { who: 'ann', clock, width, height: width > 1000 ? 1080 : 844, touch: true, deviceMode: 'shared',
    profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' }, ...(more || {}),
    init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec: 'grill', name: 'Grill', self: true, at: clock }))});`, extra: { ...programme, ...((more || {}).jobs || {}) } });
  await L.waitFor(p, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'));
  await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent) && !!document.querySelector('[data-night-book] .cln-row'));
  if (await p.getAttribute('[data-night-step="0"]', 'aria-current') !== 'step') {
    await p.click('[data-night-step="0"]');
    await L.waitFor(p, () => !!document.querySelector('[data-night-book] .cln-page[aria-label="Pack down"] .cln-row'));
  }
  return p;
}
const tab = (p, i) => p.locator('[data-night-step="' + i + '"] small').textContent();
// a station tick goes to the cook signed in, with no Who did this (head chef, 1 Dec 2026): nothing opens over the list
async function who(p) {
  await L.settle(p, 150);
  ok(!(await p.$('#cln-worker-sheet')), 'a station tick opens no Who did this');
}
(async () => {
  const b = await L.start();
  try {
    // ---- words and order on a phone ----
    let p = await station(b, 390);
    const said = await p.evaluate(() => ({
      tabs: [...document.querySelectorAll('[data-night-step] > span')].map(e => e.textContent).join('|'),
      heading: document.querySelector('.nc-step').textContent,
      floor: /Food away first, then top to bottom\. Floors are last\./.test(document.querySelector('[data-night-book]').innerText),
      meta: document.querySelector('.cln-row[data-id="pd-grill-04"] .nb-meta')?.textContent || '',
      old: /Step 1 of 5|Recheck|Refresh|Return to pack down/.test(document.querySelector('#night-guide').innerText),
      next: document.querySelector('[data-night-action="next"]').textContent,
      finish: document.querySelectorAll('[data-night-finish]').length + ' ' + document.querySelector('[data-night-finish]').innerText.trim(),
      read: document.querySelector('[data-night-when]').textContent,
      status: document.querySelector('[data-night-status]').textContent
    }));
    ok(said.tabs === 'Pack down|Cleaning|Wastage|Orders|Prep' && said.heading === 'Pack down' && said.next === 'Next · Cleaning', 'one name per step on the tabs, the heading and Next (' + said.tabs + ')');
    ok(said.floor && !/Grill|To do/.test(said.meta), 'the day page\'s row words and the floor reminder: no station name, no To do (' + JSON.stringify(said.meta) + ')');
    ok(!said.old && said.status === '0 of 5 done' && said.finish === '1 Finish shows when all five steps are done.' && /^Checked \d\d:\d\d$/.test(said.read), 'no Step 1 of 5, Recheck, Refresh or old words; one Finish line; when the books were checked (' + said.read + ')');
    ok(await tab(p, 0) === '2 left' && await tab(p, 1) === '1 left' && await tab(p, 2) === 'Not reviewed', 'each step says what holds it (' + [await tab(p, 0), await tab(p, 1), await tab(p, 2)].join(', ') + ')');
    const strip = () => p.$eval('.nc-tabs', e => Math.round(e.getBoundingClientRect().height));
    const stripBefore = await strip();
    const words = await p.evaluate(() => { const strip = document.querySelector('.nc-tabs'), smalls = [...strip.querySelectorAll('small')], keep = smalls.map(s => [s.textContent, s.className]), h0 = strip.getBoundingClientRect().height, grew = [];
      [['Refused, try again', 'is-bad'], ['Unable to complete', 'is-bad'], ['Second check', 'is-warn'], ['Could not check', 'is-bad'], ['Needs a link', 'is-warn'], ['Not reviewed', ''], ['Nothing due', ''], ['Not sent', 'is-warn'], ['2 left', ''], ['Done', '']].forEach(([w, c]) => {
        smalls.forEach(s => { s.textContent = w; s.className = c; }); if (Math.abs(strip.getBoundingClientRect().height - h0) > 1) grew.push(w); });
      smalls.forEach((s, i) => { s.textContent = keep[i][0]; s.className = keep[i][1]; }); return grew; });
    ok(!words.length, 'no state word makes the steps taller at ordinary text (' + words.join(', ') + ')');

    // refused: the step and the row say so, in the failure ink; a retry clears it
    const finishNode = await p.evaluateHandle(() => { const f = document.querySelector('[data-night-finish]'); f.__keep = 1; f.firstElementChild.__keep = 1; return f; });
    await p.evaluate(() => { __fake.mode = 'deny'; });
    await p.click('[data-cln="flow-quick"][data-id="pd-grill-04"]');
    await who(p);
    await L.waitFor(p, () => document.querySelector('[data-night-step="0"] small').textContent === 'Refused, try again' && !LK_PREP.unsent());
    const refused = await p.evaluate(() => ({ tab: document.querySelector('[data-night-step="0"] small').className,
      row: document.querySelector('.cln-row[data-id="pd-grill-04"]').className, meta: document.querySelector('.cln-row[data-id="pd-grill-04"] .nb-meta').textContent,
      ink: getComputedStyle(document.querySelector('.cln-row[data-id="pd-grill-04"] .nb-meta')).color }));
    ok(refused.tab === 'is-bad' && /is-refused/.test(refused.row) && refused.meta === 'Refused, try again' && refused.ink === 'rgb(155, 39, 22)', 'refused: the step and its row both say Refused, try again, in the failure ink (' + refused.meta + ', ' + refused.ink + ')');
    ok(await strip() === stripBefore, 'the steps keep one height when a state changes, so the rows do not move (' + stripBefore + ' px)');
    await p.evaluate(() => { __fake.mode = 'ok'; });
    await p.click('[data-cln="flow-quick"][data-id="pd-grill-04"]');
    await who(p);
    await L.waitFor(p, () => Object.values(__fake.dump()).some(r => r.task === 'pd-grill-04' && r.done) && !LK_PREP.unsent());
    await L.waitFor(p, () => document.querySelector('[data-night-step="0"] small').textContent === '1 left');
    ok(!(await p.locator('.cln-row.is-refused').count()), 'retry: the save goes through and nothing says refused any more');
    ok(await p.evaluate(f => f.isConnected && f.__keep === 1 && f.firstElementChild.__keep === 1 && document.querySelectorAll('[data-night-finish]').length === 1, finishNode), 'one Finish, and a tick does not rebuild it under a finger');

    // a check the phone makes itself is never "refused": Unable to complete with no reason written
    await p.click('[data-cln="details"][data-id="pd-grill-01"].cln-task-detail');
    await L.waitFor(p, () => !!document.querySelector('[data-cln="flow-block"]:not([disabled])'));
    await p.click('[data-cln="flow-block"]');
    await L.waitFor(p, () => /Write why this clean cannot be completed/.test(document.querySelector('[data-night-book]').innerText));
    ok(await tab(p, 0) !== 'Refused, try again' && !(await p.locator('.cln-row.is-refused').count()), 'a reason not written yet is not a refused save (' + await tab(p, 0) + ')');
    await p.context().close();

    // ---- two layouts: steps on top below 1100 px, a right-hand column from 1100 px; no sideways scroll ----
    for (const width of [768, 1024, 1100, 1280, 1920]) {
      p = await station(b, width);
      const at = await p.evaluate(() => { const t = document.querySelector('.nc-tabs').getBoundingClientRect(), w = document.querySelector('.nc-work').getBoundingClientRect(), f = document.querySelector('[data-night-finish]').getBoundingClientRect();
        return { right: t.left >= w.right - 1, top: t.bottom <= w.top + 1, finishUnderSteps: f.top >= t.bottom - 1 && f.left >= w.right - 1, finishes: document.querySelectorAll('[data-night-finish]').length,
          over: document.documentElement.scrollWidth > innerWidth }; });
      const wide = width >= 1100;
      ok(!at.over && at.finishes === 1 && (wide ? at.right && at.finishUnderSteps : at.top), width + ' px: ' + (wide ? 'the steps are a column on the right with Finish under them' : 'the steps sit on top of the work') + ', no sideways scroll');
      await p.context().close();
    }

    // ---- Extra large text on a phone: names whole, nothing runs off ----
    p = await station(b, 390, { settings: { text: 'xlarge' } });
    const xl = await p.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth,
      cut: [...document.querySelectorAll('.nc-tabs button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.firstElementChild.textContent) }));
    ok(!xl.over && !xl.cut.length, 'Extra large text at 390 px: every step name fits its tab, no sideways scroll (' + xl.cut.join(', ') + ')');
    // every state word the steps can show, in its colour: the strip keeps one height at Extra large text too
    const steady = await p.evaluate(() => { const strip = document.querySelector('.nc-tabs'), smalls = [...strip.querySelectorAll('small')], h0 = strip.getBoundingClientRect().height, grew = [];
      [['Refused, try again', 'is-bad'], ['Unable to complete', 'is-bad'], ['Second check', 'is-warn'], ['Not sent', 'is-warn'], ['2 left', ''], ['Done', ''], ['Could not check', 'is-bad'], ['Needs a link', 'is-warn'], ['Not reviewed', ''], ['Nothing due', '']].forEach(([w, c]) => {
        smalls.forEach(s => { s.textContent = w; s.className = c; }); if (Math.abs(strip.getBoundingClientRect().height - h0) > 1) grew.push(w); });
      return grew; });
    ok(!steady.length, 'Extra large text: no state word makes the steps taller (' + steady.join(', ') + ')');
    await p.context().close();

    // ---- the narrowest phones at ordinary text: five whole names ----
    for (const width of [360, 375, 390]) {
      p = await station(b, width);
      const narrow = await p.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth,
        cut: [...document.querySelectorAll('.nc-tabs button')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.firstElementChild.textContent) }));
      ok(!narrow.over && !narrow.cut.length, width + ' px: every step name fits its tab (' + narrow.cut.join(', ') + ')');
      // a phone that cannot fetch the book's font draws the steps in its own (the click-test machines use DejaVu Sans):
      // from 375 px every state word still fits two lines, so the strip keeps one height. At 360 px DejaVu Sans wraps the
      // names themselves ("Pack down"), so a later state can add a line once; the book's fonts fit (docs/night-close.md).
      const fallback = width < 375 ? [] : await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '.nc-tabs, .nc-tabs * { font-family: "DejaVu Sans", sans-serif !important; }'; document.head.appendChild(st);
        const strip = document.querySelector('.nc-tabs'), smalls = [...strip.querySelectorAll('small')], grew = [];
        smalls.forEach(x => { x.textContent = 'Done'; x.className = ''; }); const h0 = strip.getBoundingClientRect().height;
        [['Refused, try again', 'is-bad'], ['Unable to complete', 'is-bad'], ['Second check', 'is-warn'], ['Could not check', 'is-bad'], ['Needs a link', 'is-warn'], ['Not reviewed', ''], ['Nothing due', ''], ['Not started', ''], ['2 to check', '']].forEach(([w, c]) => {
          smalls.forEach(x => { x.textContent = w; x.className = c; }); if (Math.abs(strip.getBoundingClientRect().height - h0) > 1) grew.push(w); });
        return grew; });
      if (width >= 375) ok(!fallback.length, width + ' px in a fallback font: no state word makes the steps taller (' + fallback.join(', ') + ')');
      await p.context().close();
    }

    // ---- a mark that does not go through says so by its button, and Check again clears it ----
    p = await station(b, 390);
    await p.click('[data-night-step="2"]');
    await L.waitFor(p, () => !!document.querySelector('[data-night-book] [data-night-action="review"]'));
    await p.evaluate(() => { __fake.mode = 'deny'; });
    await p.click('[data-night-book] [data-night-action="review"]');
    await L.waitFor(p, () => /Not saved/.test((document.querySelector('[data-night-book] .p-err') || {}).textContent || ''));
    ok(await tab(p, 2) === 'Not reviewed', 'a refused mark: the words sit beside its button and the step stays Not reviewed');
    await p.evaluate(() => { __fake.mode = 'ok'; });
    await p.click('[data-night-action="refresh"]');
    await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent) && !document.querySelector('[data-night-book] .p-err'));
    ok(!(await p.locator('[data-night-book] .p-err').count()), 'Check again: the old failure words go');
    await p.context().close();

    // ---- a book that cannot be read says so, and offers no mark ----
    p = await station(b, 390);
    await p.evaluate(() => { __fake.failReads = /\/waste\//; });
    await p.click('[data-night-action="refresh"]');
    await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent) && document.querySelector('[data-night-step="2"] small').textContent !== 'Checking');
    await p.click('[data-night-step="2"]');
    await L.waitFor(p, () => !!document.querySelector('[data-night-book] .hint'));
    ok(await tab(p, 2) === 'Could not check' && !(await p.locator('[data-night-book] [data-night-action="review"]').count()), 'a failed Wastage read: Could not check, and no mark to tap (' + await tab(p, 2) + ')');
    // the form does not need the read: Log wastage stays and opens it (3 Dec 2026: a cook could not reach Wastage,
    // the tab bar is off on a station screen and the button went with the read)
    await p.click('[data-night-book] [data-night-action="add"]');
    await L.waitFor(p, () => location.hash === '#/waste' && !!document.querySelector('#w-text') && !!document.querySelector('.nc-return'));
    ok(true, 'a failed Wastage read: Log wastage still opens the Wastage form, with the way back');
    await p.evaluate(() => { __fake.failReads = null; });
    await p.context().close();

    // ---- the close's own record cannot be read: every review step still offers its add button ----
    p = await station(b, 390);
    await p.evaluate(() => { __fake.failReads = /nightClose/; });
    await p.click('[data-night-action="refresh"]');
    await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent));
    await p.click('[data-night-step="2"]');
    await L.waitFor(p, () => /Could not check/.test((document.querySelector('[data-night-book] .hint') || {}).textContent || ''));
    ok(await p.locator('[data-night-book] [data-night-action="add"]').textContent() === 'Log wastage' &&
      !(await p.locator('[data-night-book] [data-night-action="review"]').count()), 'the whole read failed: Log wastage stays, no mark');
    await p.click('[data-night-book] [data-night-action="add"]');
    await L.waitFor(p, () => location.hash === '#/waste' && !!document.querySelector('#w-text'));
    ok(true, 'the whole read failed: Log wastage opens the Wastage form');
    await p.evaluate(() => { __fake.failReads = null; });
    await p.context().close();

    // ---- an older Cleaning script asks for no compact view: the guide still works, with its own count line ----
    p = await station(b, 390);
    await p.evaluate(() => { const old = LK_CLEANING.mountClose; LK_CLEANING.mountClose = (root, o) => old(root, Object.assign({}, o, { compact: false })); });
    await p.click('[data-night-step="1"]'); await p.click('[data-night-step="0"]');
    await L.waitFor(p, () => /0 of 2 done/.test(document.querySelector('[data-night-book]').innerText));
    ok(await p.locator('[data-night-book] .cln-row').count() === 2 && await tab(p, 0) === '2 left' && await p.locator('.nc-step').textContent() === 'Pack down', 'older Cleaning script: the rows, the count line, the step name and its state still show');
    await p.context().close();

    // a job recorded after each service in Pack down never holds the close (owner, 15 Dec 2026): it is left out of the
    // count, and its row still says Record each service, in plain words (chef first, 15 Dec 2026)
    p = await station(b, 390, { jobs: { [key('cleaningTasks/c03')]: task('c03', 'grill') } });
    await p.evaluate(() => { const old = LK_CLEANING.mountClose; LK_CLEANING.mountClose = (root, o) => old(root, Object.assign({}, o, { compact: false })); });
    await p.click('[data-night-step="1"]'); await p.click('[data-night-step="0"]');
    await L.waitFor(p, () => !!document.querySelector('[data-night-book] .cln-page[aria-label="Pack down"] > .hint .p-link'));
    const line = await p.locator('[data-night-book] .cln-page[aria-label="Pack down"] > .hint').first().innerText();
    const row = await p.locator('[data-night-book] .cln-row[data-id="c03"] .nb-meta').innerText();
    ok(/^0 of 2 done\b/.test(line) && await tab(p, 0) === '2 left', 'record each: Pack down counts only the jobs that can be finished (' + line + ', ' + await tab(p, 0) + ')');
    ok(/Record each service$/.test(row) && !/occurrence/.test(row), 'record each: its row still says Record each service (' + row + ')');
    await p.context().close();

    // Pack down with only a job recorded each service: the step is done, so Finish can show once the rest are
    const ended = { until: Date.parse(day + 'T00:00:00+10:00') }; // ended before today
    p = await station(b, 390, { jobs: { [key('cleaningTasks/c03')]: task('c03', 'grill'),
      [key('cleaningTasks/pd-grill-01')]: Object.assign(task('pd-grill-01'), ended), [key('cleaningTasks/pd-grill-04')]: Object.assign(task('pd-grill-04'), ended) } });
    const only = await p.evaluate(() => ({ tab: document.querySelector('[data-night-step="0"] small').textContent, status: document.querySelector('[data-night-status]').textContent,
      row: (document.querySelector('[data-night-book] .cln-row[data-id="c03"] .nb-meta') || {}).textContent || '' }));
    ok(only.tab === 'Done' && only.status === '1 of 5 done' && /Record each service/.test(only.row), 'record each only: Pack down is Done, it counts toward Finish, and the row is still there to record (' + JSON.stringify(only) + ')');
    await p.context().close();

    // a record of that job waiting on a second check still holds the step, and reopens a finished close (reviewer, 15 Dec 2026)
    const onlyJobs = { [key('cleaningTasks/c03')]: task('c03', 'grill'),
      [key('cleaningTasks/pd-grill-01')]: Object.assign(task('pd-grill-01'), ended), [key('cleaningTasks/pd-grill-04')]: Object.assign(task('pd-grill-04'), ended) };
    const waiting = { day, task: 'c03', done: false, version: 1, by: 'bo', doneAt: clock - 30000, doneById: 'bo', doneBy: 'Bo', workerId: 'bo', worker: 'Bo',
      flow: { slot: 'service-1', kind: 'service', status: 'awaiting', checked: [], note: '', verifiedBy: '', verifiedAt: 0 } };
    p = await station(b, 390, { jobs: { ...onlyJobs, [key('cleaningDone/' + day + '_c03__service-1')]: waiting } });
    await L.waitFor(p, () => document.querySelector('[data-night-step="0"] small').textContent === 'Second check');
    ok(await tab(p, 0) === 'Second check' && await p.evaluate(() => document.querySelector('[data-night-status]').textContent) === '0 of 5 done', 'record each, waiting on a second check: Pack down holds and says Second check');
    await p.context().close();

    // with Grill's Monday section clean ended too, Pack down and Cleaning are both done
    // (opened without station(): with both done the guide moves on to Wastage, which has no cleaning rows)
    p = await L.open(b, '#/', { who: 'ann', clock, width: 390, height: 844, touch: true, deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
      init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec: 'grill', name: 'Grill', self: true, at: clock }))});`,
      extra: { ...programme, ...onlyJobs, [key('cleaningTasks/sc-grill-01')]: Object.assign(task('sc-grill-01', 'grill'), ended) } });
    await L.waitFor(p, () => location.hash === '#/night-close' && (document.querySelector('[data-night-status]') || {}).textContent === '2 of 5 done');
    for (const i of [2, 3, 4]) {
      await p.click('[data-night-step="' + i + '"]');
      await L.waitFor(p, () => !!document.querySelector('[data-night-action="review"]:not([disabled])'));
      await p.click('[data-night-action="review"]');
      await L.waitFor(p, n => document.querySelector('[data-night-status]').textContent === n + ' of 5 done', i + 1);
    }
    await L.waitFor(p, () => !!document.querySelector('[data-night-action="finish"]:not([disabled])'));
    await p.click('[data-night-action="finish"]');
    await L.waitFor(p, () => location.hash === '#/');
    await p.evaluate(([id, rec]) => { __fake.write(id, rec); LK_NIGHT.changed(); }, [key('cleaningDone/' + day + '_c03__service-1'), waiting]);
    await L.waitFor(p, () => location.hash === '#/night-close', null, 12000);
    await L.waitFor(p, () => (document.querySelector('[data-night-step="0"] small') || {}).textContent === 'Second check');
    ok(true, 'record each only, after Finish: a record waiting on a second check reopens the close, and Pack down says Second check');
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
