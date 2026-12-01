// Step 5 of the device coverage plan (head chef, 30 Nov 2026, docs/device-coverage/step5/findings.md, F5, F8).
// F8: the small buttons take the kitchen's 44 px tap: Prep's "Lunch: Pans" line (without moving the list), the Suppliers
// chips (drawn as before), and Order list on the cut-off band (without the band growing).
// F5: on a 1920 screen the booking form keeps TBC beside Event start and its Room picker on one line.
// Synthetic people and data on the click-test stand-in.
const L = require('./lib'), F = require('./supplier-fixtures');
const { R, ok } = L.results();
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), base = L.seed(), cfg = K('config', 'main');
// Ann on Pans at lunch, so Prep shows "Lunch: Pans" under its title
const team = { [cfg]: Object.assign({}, base[cfg], { kitSecs: [{ id: 'pans', name: 'Pans' }, { id: 'grill', name: 'Grill' }], kitShifts: [{ id: 'lunch', name: 'Lunch', from: 600, to: 900 }] }),
  [K('team', today)]: { day: today, on: [{ id: 'ann', sh: 'lunch', sec: 'pans' }], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' } };
// the tap reaches a point: the element under it is the control or inside it
const hits = (p, sel, dy) => p.evaluate(([sel, dy]) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2 + dy); return !!t && e.contains(t); }, [sel, dy]);

(async () => {
  const b = await L.start();
  try {
    for (const [w, h] of [[390, 844], [768, 1024], [1920, 1008]]) {
      // Prep: "Lunch: Pans" takes a tap 44 px high, and the first row of the list does not move for it
      let p = await L.open(b, '#/prep', { who: 'ann', width: w, height: h, touch: true, extra: team, wait: 1500 });
      await L.waitFor(p, () => !!document.querySelector('.nb-tmday') && !!document.querySelector('.nb-row'));
      const day = await p.evaluate(() => { const e = document.querySelector('.nb-tmday'), r = e.getBoundingClientRect(); return { h: Math.round(r.height), text: Math.round(e.firstChild ? (() => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().top; })() : r.top), row: Math.round(document.querySelector('.nb-row').getBoundingClientRect().top) }; });
      ok(day.h >= 44 && await hits(p, '.nb-tmday', 20), w + ' px Prep: "Lunch: Pans" takes a tap 44 px high (' + day.h + ' px)');
      // the same page with the tap area taken away: the words and the first row sit where they were
      await p.addStyleTag({ content: '.nb-tmday, .nb-pw-row .nb-tmday { padding-top: 0 !important; padding-bottom: 0 !important; margin-bottom: 0 !important; } .nb-tmday { margin-top: 0.15rem !important; } .nb-pw-row .nb-tmday { margin-top: 0 !important; }' });
      await L.settle(p, 100);
      const was = await p.evaluate(() => { const e = document.querySelector('.nb-tmday'), g = document.createRange(); g.selectNodeContents(e); return { text: Math.round(g.getBoundingClientRect().top), row: Math.round(document.querySelector('.nb-row').getBoundingClientRect().top) }; });
      ok(Math.abs(was.text - day.text) <= 1 && Math.abs(was.row - day.row) <= 1, w + ' px Prep: the words and the list stay where they were (' + JSON.stringify([day, was]) + ')');
      ok(!(await L.overflow(p)) && !p.errors.length, w + ' px Prep: no sideways scroll, no page errors ' + p.errors.join(' | '));
      await p.context().close();

      // Suppliers: the tool and filter chips are 44 px; Order list on the cut-off band takes a 44 px tap, the band the same height
      p = await L.open(b, '#/suppliers', { who: 'bo', extra: F.fixture(), width: w, height: h, touch: true, wait: 2000 });
      await L.waitFor(p, () => !!document.querySelector('.su-tools .chip'));
      // drawn 36 to 38 px as the phone layout needs; a tap 20 px above or below the middle still lands on the chip
      const chips = await p.evaluate(() => [...document.querySelectorAll('.su-tools .chip, .su-filters .chip, .su-jumps .chip')].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.left >= 0 && r.right <= innerWidth; }).map(e => {   // the chips on screen; a scrolling row's last one may sit past the edge
        const r = e.getBoundingClientRect(), x = r.left + Math.min(20, r.width / 2), y = r.top + r.height / 2, at = d => { const t = document.elementFromPoint(x, y + d); return !!t && e.contains(t); };
        return at(-20) && at(20) ? 44 : Math.round(r.height); }));
      ok(chips.length && chips.every(x => x >= 44), w + ' px Suppliers: every tool and filter chip takes a 44 px tap (' + chips.join(',') + ')');
      if (await p.$('.cut-go')) {
        const go = await p.evaluate(() => { const e = document.querySelector('.cut-go'); return { h: Math.round(e.getBoundingClientRect().height), band: Math.round(e.closest('.cut-top').getBoundingClientRect().height) }; });
        await p.addStyleTag({ content: '.cut-go { padding-block: 0 !important; margin-block: 0 !important; display: inline !important; }' }); await L.settle(p, 100);
        const band = await p.evaluate(() => Math.round(document.querySelector('.cut-top').getBoundingClientRect().height));
        ok(go.h >= 44 && Math.abs(go.band - band) <= 1, w + ' px Suppliers: Order list takes a 44 px tap and the cut-off band keeps its height (' + go.h + ', ' + go.band + ' was ' + band + ')');
      }
      ok(!(await L.overflow(p)) && !p.errors.length, w + ' px Suppliers: no sideways scroll, no page errors ' + p.errors.join(' | '));
      await p.context().close();
    }

    // the booking form on a 1920 screen: TBC beside the start time, the Room picker on one line
    for (const touch of [false, true]) {
      const p = await L.open(b, '#/functions/new', { admin: true, who: '', width: 1920, height: 1008, touch, wait: 1800 });
      await L.waitFor(p, () => !!document.querySelector('#fe-startT') && !!document.querySelector('#fe-loc-picker, [aria-label^="Choose Room"]'));
      const f = await p.evaluate(() => { const box = document.querySelector('#fe-startT').getBoundingClientRect(), tbc = document.querySelector('input[data-ff="st"]').closest('label').getBoundingClientRect(),
        pick = document.querySelector('#fe-loc-picker, [aria-label^="Choose Room"]'); return { beside: tbc.left >= box.right && tbc.top < box.bottom && tbc.bottom > box.top, pickH: Math.round(pick.getBoundingClientRect().height), pick: pick.textContent.trim() }; });
      ok(f.beside, '1920 ' + (touch ? 'touch' : 'mouse') + ' form: TBC sits beside the start time');
      ok(f.pickH <= 48 && /^Choose Room ▾$/.test(f.pick), '1920 ' + (touch ? 'touch' : 'mouse') + ' form: the Room picker keeps one line (' + f.pick + ', ' + f.pickH + ' px)');
      ok(!(await L.overflow(p)) && !p.errors.length, '1920 form: no sideways scroll, no page errors ' + p.errors.join(' | '));
      await p.context().close();
    }
  } finally { await b.close(); }
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
