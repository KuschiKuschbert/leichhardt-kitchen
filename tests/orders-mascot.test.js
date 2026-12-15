// The finished order list (owner, 15 Dec 2026; docs/kitchen-mascot.md, Beside a finished order list): when every line
// on today's order list is ordered, read from the server and sent, the mascot stands still beside the page's own
// words "Everything on this list has been ordered." No play, no second count, no read. Synthetic data.
const L = require('./lib');
const { R, ok } = L.results();
const day = L.ymd(new Date(L.NOW));
const order = id => ['kitchens', L.PIN, 'orders', day, 'lines', id].join('/');
const seed = L.seed();
const made = (id, minutes) => ({ ...seed[order(id)], ordered: true, orderedBy: 'Sam', orderedById: 'sam', orderedAt: L.NOW - minutes * 60000 });
const state = p => p.evaluate(() => {
  const fin = document.querySelector('.o-fin'), art = fin && fin.querySelector('[data-ofin-art]'), still = art && art.querySelector('.mascot-still');
  return { fin: !!fin, words: (document.querySelector('.o-main .nb-empty') || {}).textContent || '', still: !!still, state: still ? still.getAttribute('data-state') : '',
    hidden: art ? art.hidden : null, aria: art ? art.getAttribute('aria-hidden') : '', prog: (document.querySelector('.o-page .nb-prog') || {}).textContent || '',
    play: still ? still.getAttribute('data-state') === 'playing' : false };
});

(async () => {
  const b = await L.start();
  try {
    // ---- both lines ordered long enough ago to have left the list: the still stands beside the words ----
    let p = await L.open(b, '#/orders', { who: 'sam', extra: { [order('o1')]: made('o1', 40), [order('o2')]: made('o2', 30) } });
    await L.waitFor(p, () => !!document.querySelector('.o-fin [data-ofin-art] .mascot-still[data-state]'));
    let s = await state(p);
    ok(s.fin && s.still && s.state === 'rest' && s.aria === 'true', 'finished: the still mascot stands beside the words, hidden from a screen reader (' + JSON.stringify(s) + ')');
    ok(s.words === 'Everything on this list has been ordered. See Ordered today below.', 'finished: the page keeps its own words, no new sentence (' + s.words + ')');
    ok(s.prog === '2 of 2 ordered' && !/\d+ of \d+/.test(s.words), 'finished: no second count beside him (' + s.prog + ')');
    await L.settle(p, 1500);
    ok(!(await state(p)).play && !(await p.$('.o-fin .mascot-still[data-state="playing"]')), 'finished: he never plays on Orders');
    ok(!(await L.overflow(p)), 'finished: no sideways scroll at 390 px');
    // Undo one line: the list is no longer finished, and he goes
    await p.click('#o-donebox > summary');
    await p.click('#o-donebox [data-p="otick"][data-id="o1"]');
    await L.waitFor(p, () => !document.querySelector('.o-fin'));
    ok(!(await p.$('.o-fin')) && await p.locator('.o-main [data-p="otick"][data-id="o1"][aria-pressed="false"]').count() >= 1, 'Undo: the line is back on the list and the mascot goes');
    await p.context().close();

    // ---- one line only: an ordinary finish, the plain words ----
    p = await L.open(b, '#/orders', { who: 'sam', extra: { [order('o1')]: made('o1', 40), [order('o2')]: { ...seed[order('o2')], deleted: true } } });
    await L.waitFor(p, () => /has been ordered/.test((document.querySelector('.o-main .nb-empty') || {}).textContent || ''));
    ok(!(await p.$('.o-fin')) && !(await p.$('[data-ofin-art]')), 'one line: the plain words, no mascot');
    await p.context().close();

    // ---- a line still open: no mascot ----
    p = await L.open(b, '#/orders', { who: 'sam', extra: { [order('o1')]: made('o1', 40) } });
    await L.waitFor(p, () => !!document.querySelector('.o-main [data-p="otick"][data-id="o2"]'));
    ok(!(await p.$('.o-fin')), 'a line left to order: no mascot');
    await p.context().close();

    // ---- no signal: a tick or a removal that has not reached the server keeps the plain words (reviewer, 15 Dec 2026) ----
    p = await L.open(b, '#/orders', { who: 'sam', extra: { [order('o1')]: made('o1', 40) } });
    await L.waitFor(p, () => !!document.querySelector('.o-main [data-p="otick"][data-id="o2"]'));
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.click('.o-main .nb-box[data-p="otick"][data-id="o2"]');
    await p.clock.runFor(11 * 60000);
    await L.waitFor(p, () => /has been ordered/.test((document.querySelector('.o-main .nb-empty') || {}).textContent || ''));
    ok(!(await p.$('.o-fin')), 'no signal: the last tick is Not sent, so the words show without him');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(p, () => !!document.querySelector('.o-fin [data-ofin-art]'));
    ok(true, 'the tick reaches the server: he stands beside the words');
    await p.context().close();

    p = await L.open(b, '#/orders', { who: 'sam', extra: { [order('o1')]: made('o1', 40), [order('o3')]: { ...made('o2', 30), text: 'Lemons' } } });
    await L.waitFor(p, () => !!document.querySelector('.o-main [data-p="otick"][data-id="o2"]'));
    await p.evaluate(() => { __fake.mode = 'hold'; });
    await p.evaluate(() => { const x = document.querySelector('.o-main [data-p="odel"][data-id="o2"]'); if (x) x.click(); });
    if (!(await p.evaluate(() => !!LK_PREP.unsent()))) {
      await p.click('.o-main [data-ln$="/o2"] .nb-more, .o-main [data-id="o2"].nb-more').catch(() => {});
      await L.settle(p, 300);
      await p.click('[data-p="odel"][data-id="o2"]');
    }
    await L.waitFor(p, () => !document.querySelector('.o-main [data-p="otick"][data-id="o2"]') && !!LK_PREP.unsent());
    await L.settle(p, 500);
    ok(!(await p.$('.o-fin')), 'no signal: the last open line removed and Not sent, so he does not stand there yet');
    await p.evaluate(() => { __fake.mode = 'ok'; __fake.release(); });
    await L.waitFor(p, () => !!document.querySelector('.o-fin [data-ofin-art]'));
    ok(true, 'the removal reaches the server: he stands beside the words');
    await p.context().close();

    // ---- his file does not come: the words stand alone, with no empty room ----
    p = await L.open(b, '#/prep', { who: 'sam', extra: { [order('o1')]: made('o1', 40), [order('o2')]: made('o2', 30) } });
    await p.context().route(/js\/mascot\.js/, r => r.abort());
    await p.evaluate(() => { location.hash = '#/orders'; });
    await L.waitFor(p, () => !!document.querySelector('.o-fin [data-ofin-art]'));
    await L.waitFor(p, () => document.querySelector('.o-fin [data-ofin-art]').hidden === true);
    ok(/has been ordered/.test(await p.locator('.o-fin .nb-empty').innerText()) && !p.errors.some(e => !/^console:/.test(e)), 'no mascot file: the words stay, the art room is hidden, no page error');
    await p.context().close();

    // ---- a section screen width: the same still, no sideways scroll ----
    p = await L.open(b, '#/orders', { who: 'sam', width: 1920, height: 1080, touch: true, extra: { [order('o1')]: made('o1', 40), [order('o2')]: made('o2', 30) } });
    await L.waitFor(p, () => !!document.querySelector('.o-fin [data-ofin-art] .mascot-still[data-state]'));
    ok((await state(p)).state === 'rest' && !(await L.overflow(p)), 'section screen: the still, no sideways scroll');
    await p.context().close();
  } finally { await b.close(); }
  L.report(R);
})().catch(error => { console.error(error); process.exit(1); });
