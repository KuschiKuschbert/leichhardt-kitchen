// Felt taps (head chef, 1 Dec 2026, the flatness audit, then the service council): an open add sheet enters once and
// keeps still through the page redrawing it, while a different popup opened as one closes always enters;
// a new line flashes once (carried through a redraw, gone after 1.6 s, never scrolled to), a tick does not; a Cleaning tick the server confirmed washes its row green once, never
// while Not sent; a recipe step ticked here draws its tick in. Classes and words, not timing (docs/action-feedback.md,
// Tests). Synthetic data.
const L = require('./lib');
const schedule = require('../js/cleaning-schedule');
const { R, ok } = L.results();
const flashOf = (p, sel) => p.evaluate(s => { const r = document.querySelector(s); return r ? { flash: r.classList.contains('is-flash'), delay: r.style.animationDelay } : null; }, sel);
// Cleaning on a section screen (as tests/night-close-look.test.js): Grill's one-tap pack down job
const day = '2026-11-30', clock = Date.parse(day + 'T21:01:00+10:00');
const key = name => 'kitchens/' + L.PIN + '/' + name;
const sections = [{ id: 'grill', name: 'Grill' }, { id: 'pass', name: 'Pass' }];
const all = schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts());
const base = { from: clock - 7 * 86400000, until: 253402178400000, at: clock - 7 * 86400000, by: 'sam', prev: '', next: '' };
function task(code, section) {
  const job = JSON.parse(JSON.stringify(all.find(t => t.plan.template === code)));
  const name = section ? sections.find(s => s.id === section).name : '';
  return Object.assign(job, { section: section || '', sectionName: name, shared: !section, root: code }, base);
}
const programme = {
  [key('config/main')]: { ...L.seed()[key('config/main')], kitSecs: sections, nightCloseTime: '21:00' },
  [key('cleaningTasks/pd-grill-01')]: task('pd-grill-01'),
  [key('cleaningTasks/pd-grill-04')]: task('pd-grill-04'),
  [key('cleaningTasks/sc-grill-01')]: task('sc-grill-01', 'grill')
};
(async () => {
  const b = await L.start();
  try {
    // ---- Prep: the sheet enters once; a new line and a tick flash; the section bar grows ----
    let p = await L.open(b, '#/prep', { wait: 1500 });
    // each copy of the sheet as the page puts it in: whether it keeps still, and its entrance delay
    await p.evaluate(() => { window.__sheets = []; new MutationObserver(() => document.querySelectorAll('.p-sheet').forEach(s => { if (!s.__seen) { s.__seen = 1; setTimeout(() => __sheets.push({ still: s.classList.contains('ux-modal-still'), delay: s.style.animationDelay }), 0); } })).observe(document.body, { childList: true, subtree: true }); });
    await L.pLog(p); await L.settle(p, 100);
    const opened = await p.evaluate(() => __sheets);
    ok(opened.length && !opened[0].still && opened.every(x => !x.still), 'prep sheet: it enters when it opens, and a redraw while it opens carries the entrance on (' + JSON.stringify(opened) + ')');
    await L.settle(p, 400);   // the entrance is over (0.18 s); an Add after it must not play it again
    await p.fill('#p-section', 'Sauce'); await p.fill('#p-text', 'Slice tomatoes'); await p.press('#p-text', 'Enter'); await L.settle(p, 200);
    ok(!!(await p.$('.p-sheet.ux-modal-still')), 'prep sheet: after an Add the page redrew it, and it keeps still (no second fade from nothing)');
    await L.tap(p, '.p-sheet .sheet-x[data-p="p-log-close"]'); await L.settle(p, 150);
    const added = await p.evaluate(() => { const r = [...document.querySelectorAll('.nb-row')].find(x => /^Slice tomatoes/.test((x.querySelector('.nb-t') || {}).textContent || '')); return r && r.id; });
    let f = await flashOf(p, '#' + added);
    ok(f && f.flash && /^-\d+ms$/.test(f.delay), 'prep: the new line flashes once its sheet closes, carried on through redraws (' + JSON.stringify(f) + ')');
    const tk = await p.evaluate(() => { const b = [...document.querySelectorAll('.nb-row:not(.is-done) .nb-box[data-p="tick"]:not([disabled])')][0]; b.click(); return b.closest('.nb-row').id; });
    await L.settle(p, 120);
    f = await flashOf(p, '#' + tk);
    ok(f && !f.flash, 'prep: a tick does not flash: the box, the slip and Not sent answer it (the council, 1 Dec 2026) (' + JSON.stringify(f) + ')');
    ok(!(await p.$('.nb-hbar i.is-grow')), 'prep: the section bar does not animate (cut by the council)');
    await L.settle(p, 1800);
    f = await flashOf(p, '#' + added);
    ok(f && !f.flash && !f.delay, 'prep: after 1.6 s the new line\'s flash has gone, with no redraw needed (' + JSON.stringify(f) + ')');
    // a different popup (its own heading) opened as one closes enters; a redraw of the same sheet is what keeps still
    const popped = await p.evaluate(async () => {
      const make = h => { const w = document.createElement('div'); w.innerHTML = '<div class="sheet-bg"></div><div class="sheet probe-sheet"><h3>' + h + '</h3></div>'; document.body.appendChild(w); return w; };
      const one = make('Ping from Ann'); await new Promise(r => setTimeout(r, 300));
      one.remove(); const two = make('New mail'); await new Promise(r => setTimeout(r, 60));
      const s = two.querySelector('.probe-sheet'), out = { swipe: s.classList.contains('ux-swipe'), still: s.classList.contains('ux-modal-still'), delay: s.style.animationDelay };
      two.remove(); return out;
    });
    ok(popped.swipe && !popped.still && !popped.delay, 'a different popup opened as one closes enters afresh (' + JSON.stringify(popped) + ')');
    ok(p.errors.length === 0, 'prep: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // ---- Orders: a new line flashes ----
    p = await L.open(b, '#/orders', { wait: 1500 });
    await L.oLog(p); await L.settle(p, 400);
    await p.fill('#o-text', 'Butter'); await p.press('#o-text', 'Enter'); await L.settle(p, 300);
    const os = await p.evaluate(() => { const s = document.querySelector('.o-sheet'); return s && { still: s.classList.contains('ux-modal-still'), delay: s.style.animationDelay }; });
    ok(os && os.still, 'orders sheet: after an Add it keeps still, never fades in again (' + JSON.stringify(os) + ')');
    await L.tap(p, '.o-sheet .sheet-x[data-p="o-log-close"]'); await L.settle(p, 300);
    f = await p.evaluate(() => { const r = [...document.querySelectorAll('.nb-row')].find(x => /^Butter/.test((x.querySelector('.nb-t') || {}).textContent || '')); return r && r.classList.contains('is-flash'); });
    ok(f, 'orders: the new line flashes once its sheet closes');
    ok(p.errors.length === 0, 'orders: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // ---- Cleaning: green only once the server has the tick ----
    p = await L.open(b, '#/', { who: 'ann', clock, width: 390, touch: true, deviceMode: 'shared',
      profile: { v: 2, mode: 'shared', ownerId: '', sec: 'grill' },
      init: `localStorage.setItem('lk.sec.ann', ${JSON.stringify(JSON.stringify({ d: day, sec: 'grill', name: 'Grill', self: true, at: clock }))});`, extra: programme });
    await L.waitFor(p, () => location.hash === '#/night-close' && !!document.querySelector('#night-guide [data-night-step]'), null, 12000);
    await L.waitFor(p, () => !/Checking/.test(document.querySelector('[data-night-status]').textContent), null, 12000);
    if (await p.getAttribute('[data-night-step="0"]', 'aria-current') !== 'step') await p.click('[data-night-step="0"]');
    await L.waitFor(p, () => !!document.querySelector('[data-night-book] .cln-row [data-cln="flow-quick"]'), null, 12000);
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.click('[data-cln="flow-quick"]');
    await L.settle(p, 300);
    ok(!(await p.$('.cln-row.is-saved-now')), 'cleaning: no green while the tick waits (Not sent)');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(p, () => !!document.querySelector('.cln-row.is-saved-now'), null, 6000).catch(() => {});
    ok(!!(await p.$('.cln-row.is-saved-now')), 'cleaning: the row washes green once the server has the tick');
    ok(p.errors.length === 0, 'cleaning: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // ---- A recipe step: the tick draws in only when ticked here ----
    p = await L.open(b, '#/r/smash', { wait: 1200 });
    await L.waitFor(p, () => !!document.querySelector('.step[data-act="tick"]'));
    await p.click('.step[data-act="tick"]');
    ok(!!(await p.$('.step[aria-pressed="true"] .dot.is-just path')), 'recipe: a step ticked here draws its tick in');
    await p.click('.step[data-act="tick"]');
    ok(!(await p.$('.step .dot.is-just')), 'recipe: unticked, the number is back and nothing draws');
    ok(p.errors.length === 0, 'recipe: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
