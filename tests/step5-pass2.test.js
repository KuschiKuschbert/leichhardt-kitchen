// Step 5 of the device coverage plan, second pass (head chef, 30 Nov 2026, docs/device-coverage/step5/findings.md, P1 to P4).
// P1: a page's title takes focus as it opens but shows no ring (Print cards and the recipe editor showed one).
// P2: on a wide screen Print cards' list lines up with its paper sizes and Print button.
// P3: Close on the Your day sheet is the plain outline, as on the Pings sheet.
// P4: the drawing studio's Fit takes a 44 px tap.
// Synthetic people and data on the click-test stand-in.
const L = require('./lib');
const { R, ok } = L.results();
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), base = L.seed(), cfg = K('config', 'main');
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const head = { [cfg]: Object.assign({}, base[cfg], { people: [P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'head'), P('bo', 'Bo', 'staff')], headId: 'ann', sousIds: ['sam', 'ann'], pingIds: ['sam', 'ann'], showBadges: true }) };
// Ann on Pans at lunch, so Prep shows "Lunch: Pans", which opens Your day
const team = { [cfg]: Object.assign({}, base[cfg], { kitSecs: [{ id: 'pans', name: 'Pans' }], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }] }),
  [K('team', today)]: { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'pans' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' } };
const ring = p => p.evaluate(() => { const a = document.activeElement; return { title: !!a && a.id === 'rtitle', ring: a ? getComputedStyle(a).outlineStyle : '' }; });

(async () => {
  const b = await L.start();
  try {
    for (const [w, h, touch] of [[390, 844, true], [1280, 900, false], [1920, 1008, true]]) {
      // P1 and P2: Print cards
      let p = await L.open(b, '#/manage/print/burger', { who: 'sam', width: w, height: h, touch, wait: 1500 });
      await L.waitFor(p, () => !!document.querySelector('.rcp-list') && !!document.querySelector('.rcp-papers'));
      let r = await ring(p);
      ok(r.title && r.ring === 'none', w + ' px Print cards: the title takes focus with no ring (' + JSON.stringify(r) + ')');
      const line = await p.evaluate(() => { const a = document.querySelector('.rcp-list').getBoundingClientRect(), b = document.querySelector('.rcp-papers').getBoundingClientRect(); return { list: [Math.round(a.left), Math.round(a.right)], bar: [Math.round(b.left), Math.round(b.right)] }; });
      ok(Math.abs(line.list[0] - line.bar[0]) <= 2 && Math.abs(line.list[1] - line.bar[1]) <= 2, w + ' px Print cards: the list and the paper sizes line up (' + JSON.stringify(line) + ')');
      ok(!(await L.overflow(p)) && !p.errors.length, w + ' px Print cards: no sideways scroll, no page errors ' + p.errors.join(' | '));
      await p.context().close();
      // P1: the recipe editor
      p = await L.open(b, '#/manage/r/burger', { who: 'sam', width: w, height: h, touch, wait: 1500 });
      await L.waitFor(p, () => !!document.querySelector('#mg-name'));
      r = await ring(p);
      ok(r.title && r.ring === 'none', w + ' px recipe editor: the title takes focus with no ring (' + JSON.stringify(r) + ')');
      await p.context().close();
    }
    // P3: Your day's Close is the plain outline, like the Pings sheet's
    let p = await L.open(b, '#/prep', { who: 'ann', width: 390, height: 844, touch: true, extra: team, wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('[data-tm="day"]'));
    await p.click('[data-tm="day"]');
    await L.waitFor(p, () => !!document.querySelector('.nt-foot [data-tm="close"]'));
    const close = await p.evaluate(() => { const c = document.querySelector('.nt-foot [data-tm="close"]'), cs = getComputedStyle(c); return { cls: c.className, fill: cs.backgroundColor, edge: cs.borderTopColor, focus: document.activeElement === c }; });
    ok(/nt-later/.test(close.cls) && close.fill === 'rgba(0, 0, 0, 0)' && close.focus, 'Your day: Close is the plain outline and has the focus (' + JSON.stringify(close) + ')');
    await p.click('.nt-foot [data-tm="close"]');
    await L.waitFor(p, () => !document.querySelector('[data-tm="close"]'));
    ok(!p.errors.length, 'Your day: Close closes it, no page errors ' + p.errors.join(' | '));
    await p.context().close();
    // P4: the studio's Fit
    p = await L.open(b, '#/manage/draw/new/burger/plate', { who: 'ann', width: 390, height: 844, touch: true, extra: head, wait: 1500 });
    await L.waitFor(p, () => !!document.querySelector('.dw-fit'), null, 15000);
    const fit = await p.evaluate(() => { const r = document.querySelector('.dw-fit').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    ok(fit[0] >= 44 && fit[1] >= 44, 'studio: Fit takes a 44 px tap (' + fit.join(' x ') + ')');
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
