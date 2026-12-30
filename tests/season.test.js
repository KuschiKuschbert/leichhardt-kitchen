// Your season (head chef, 1 and 2 Dec 2026; docs/staff-recap-options/brief.md). From 25 December to 7 January a quiet
// paper offer at the top of Home opens a full-screen story of the person's own recap and the kitchen's; Skip counts as
// seen, stamped on their private record, so the offer goes on every device. The chef hat menu keeps Your season until
// 7 May. No record, or a read that could not tell: no offer and nothing kept. Text from the records shows as text.
// One read of the person's own record per device per kitchen day, one of the kitchen's when the story opens. Synthetic
// staff only; the clock is fixed, so the result never depends on the day the tests run.
const L = require('./lib');
const { R, ok } = L.results();
// 08:00 Queensland: 27 December 2026 (offer), 8 January 2027 (no offer, row kept), 8 May 2027 (nothing)
const DEC27 = Date.UTC(2026, 11, 26, 22, 0), JAN8 = Date.UTC(2027, 0, 7, 22, 0), MAY8 = Date.UTC(2027, 4, 7, 22, 0);
const UNTIL = Date.UTC(2027, 4, 7, 14, 0);
const key = p => ['kitchens', L.PIN].concat(p).join('/');
const mine = (x = {}) => ({ season: '2026', from: '2026-11-05', to: '2026-12-24', until: { __fakeTimestamp: UNTIL }, at: DEC27 - 86400000, by: 'season-script',
  mine: { name: 'Pickled red onion', n: 41 }, firsts: { n: 9, names: ['Chimichurri', 'Burnt butter mash', 'Pork crackle', 'Herb oil'] },
  sections: { names: ['Larder', 'Grill'], fresh: ['Grill'] }, note: 'Ann, you made the pickled red onion 41 times and learnt 9 new recipes this season. Thanks for all your work.', ...x });
const kitchen = (x = {}) => ({ season: '2026', from: '2026-10-06', to: '2026-12-24', until: { __fakeTimestamp: UNTIL }, at: DEC27 - 86400000, by: 'season-script',
  lines: 9412, busiest: { day: '2026-12-13', lines: 412 }, deliveries: 214, functions: 38, dish: { name: 'Pulled pork', n: 186 }, fn: { name: 'Wedding reception', guests: 140, day: '2026-12-20' }, ...x });
const seedOf = (a, k) => Object.assign(a ? { [key(['recap', '2026_ann'])]: a } : {}, k ? { [key(['recap', '2026_kitchen'])]: k } : {});
const person = (id, name, role) => ({ id, name, role, active: true, add: true, tick: true, del: true });
const HEAD = { people: [person('sam', 'Sam', 'sous'), person('ann', 'Ann', 'head')], headId: 'ann', staffIds: ['sam', 'ann'], sousIds: ['sam', 'ann'], fnIds: ['sam', 'ann'] };
const realErrors = p => p.errors.filter(e => !/Failed to load resource/.test(e));
const served = (p, k) => p.evaluate(k => (JSON.parse(localStorage.getItem('fake.fs') || '{}'))[k] || null, k);
const offerUp = p => p.evaluate(() => !!document.querySelector('#hm-season .ys-offer'));
const storyUp = p => p.evaluate(() => !!document.querySelector('.ys-st'));
const kept = p => p.evaluate(() => JSON.parse(localStorage.getItem('lk.season.ann') || 'null'));
const reads = (p, re) => p.evaluate(s => (window.__fake.reads || []).filter(k => new RegExp(s).test(k)).length, re.source);
async function menuItems(p) {
  await p.click('.wtop-who'); await L.settle(p, 200);
  const l = await p.evaluate(() => [...document.querySelectorAll('.wm .wm-a')].map(e => e.getAttribute('data-v') || ''));
  await p.keyboard.press('Escape'); await L.settle(p, 150);
  return l;
}

(async () => {
  const b = await L.start(); let p = null;
  async function open(o = {}) {
    p = await L.open(b, o.hash || '#/', { who: 'ann', width: 390, height: 844, clock: DEC27, season: true, extra: seedOf(mine(), kitchen()), wait: 1200,
      ...(o.failFirst === 'stall' ? { init: () => { window.__fake = { mode: 'ok', writes: [], reads: [], stall: /recap\// }; } } : o.failFirst ? { init: () => { window.__fake = { mode: 'ok', writes: [], reads: [], failReads: /recap\// }; } } : {}), ...o });
    return p;
  }
  async function step(label, task) {
    try { await task(); } catch (e) { ok(false, label + ': ' + String(e.message || e).split('\n')[0]); }
    finally { if (p) { ok(!realErrors(p).length, label + ': no browser errors ' + realErrors(p).join(' | ')); await p.context().close(); p = null; } }
  }
  const offered = () => L.waitFor(p, () => !!document.querySelector('#hm-season .ys-offer'), null, 8000);
  const opened = () => L.waitFor(p, () => !!document.querySelector('.ys-st .ys-pan.on'), null, 8000);

  // the story's styles come late: after a lock, a hand-over or another page it stays shut, and nobody is told it failed
  for (const how of ['nothing else', 'a lock', 'Sign out', 'Sign out, then Bo', 'another page', 'a lock, then Ann again on another page']) await step('late styles, ' + how, async () => {
    await open({ deviceMode: 'shared' });
    let let_ = null; const held = new Promise(r => { let_ = r; }); let asked = false;
    await p.context().route(/css\/season\.css/, async r => { asked = true; await held; await r.continue(); });
    await offered(); await p.click('[data-ys="open"]'); for (let i = 0; i < 60 && !asked; i++) await L.settle(p, 100);
    ok(asked && !await storyUp(p), how + ': the styles are asked for, and not here yet');
    if (/^a lock/.test(how)) await p.evaluate(() => LK_PREP.nightLock());
    if (/^Sign out/.test(how)) await p.evaluate(() => LK_PREP.signOut(true));
    await L.settle(p, 300);
    const pin = async (id, n) => { await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500); if (!await p.$('#pf1')) { await p.click('.p-name[data-id="' + id + '"]'); await L.settle(p, 300); } await p.fill('#pf1', n); await L.waitFor(p, () => LK_PREP.privateAccess(), null, 8000); await L.settle(p, 300); };
    if (/Bo$/.test(how)) { await pin('bo', '3333'); await p.evaluate(() => { location.hash = '#/'; }); await L.settle(p, 500); }
    if (/Ann again/.test(how)) await pin('ann', '2222');
    if (how === 'another page') { await p.evaluate(() => { location.hash = '#/recipes'; }); await L.settle(p, 500); }
    let_(); await L.settle(p, 900);
    if (how === 'nothing else') ok(await storyUp(p), how + ': the story opens');
    else {
      ok(!await storyUp(p) && !await p.evaluate(() => document.documentElement.classList.contains('ys-on')), how + ': the story does not open');
      ok(!/did not open|pickled red onion/i.test(await p.innerText('body')), how + ': and nothing is said about it');
      const seen = await served(p, key(['recap', '2026_ann'])); ok(!seen.seenAt, how + ': it is not marked as seen');
    }
  });

  await step('27 December: the offer, the story and seen', async () => {
    await open();
    await offered();
    ok(await p.evaluate(() => /Your season is ready/.test(document.querySelector('.ys-offer').textContent) && !!document.querySelector('.ys-offer [data-ys="open"]')), 'Home: the offer says Your season is ready, with Open');
    ok(await p.evaluate(() => !window.LK_SEASON && !document.getElementById('ys-css')), 'Home: the story is not loaded until Open');
    ok(await reads(p, /recap\/2026_ann$/) === 1 && await reads(p, /recap\/2026_kitchen$/) === 0, 'Home: one read of her own record, none of the kitchen\'s yet');
    const k = await kept(p);
    ok(k && k.has === true && k.seen === false && Object.keys(k).sort().join() === 'd,has,seen', 'the device keeps only has and seen, never the numbers ' + JSON.stringify(k));
    // the offer sits above Your day: Prep is still one tap from the tab bar
    ok(await p.evaluate(() => !!document.querySelector('.tabbar a[href="#/prep"], nav a[href="#/prep"]')), 'Prep is still one tap away');
    await p.click('[data-ys="open"]');
    await opened();
    ok(await p.evaluate(() => !!window.LK_SEASON && !!document.getElementById('ys-css')), 'Open: the story and its styles load');
    ok(await reads(p, /recap\/2026_kitchen$/) === 1, 'Open: one read of the kitchen\'s record');
    ok(/Your season/.test(await p.evaluate(() => document.querySelector('.ys-pan.on').textContent)), 'the story opens on its cover');
    // read and tap Skip in one step: the 600 ms wait cannot pass in between
    const early = await p.evaluate(() => { const k = document.querySelector('.ys-skip'), waiting = k.getAttribute('aria-disabled') === 'true'; k.click(); return { waiting, up: !!document.querySelector('.ys-st') }; });
    ok(early.waiting, 'Skip waits at first, so the tap that opened it cannot land on it');
    ok(early.up, 'Skip while it waits does nothing');
    // seen is stamped on her own record when the story starts
    await L.waitFor(p, k => { const r = (JSON.parse(localStorage.getItem('fake.fs') || '{}'))[k]; return !!(r && r.seenAt); }, key(['recap', '2026_ann']), 6000).catch(() => {});
    const rec = await served(p, key(['recap', '2026_ann']));
    ok(rec && typeof rec.seenAt === 'number' && rec.by === 'ann' && rec.note && rec.mine.n === 41, 'seen: seenAt stamped on her record, the rest kept ' + JSON.stringify(rec && { seenAt: rec.seenAt, by: rec.by }));
    ok(!(await offerUp(p)), 'seen: the offer leaves Home');
    // walk it: Next to the end, the numbers and the line
    const words = [];
    for (let i = 0; i < 12; i++) {
      await p.clock.runFor(400); await L.settle(p, 50);
      words.push(await p.evaluate(() => document.querySelector('.ys-pan.on').textContent));
      if (await p.evaluate(() => document.querySelector('.ys-next').hidden)) break;
      await p.click('.ys-next');
    }
    const all = words.join(' | ');
    ok(/The kitchen, together/.test(all) && /Pulled pork/.test(all) && /Wedding reception/.test(all), 'the kitchen\'s panels: lines, the dish, the biggest night');
    ok(/214 deliveries checked in/.test(all), 'deliveries are the ones checked in, and the words say so');
    ok(/Pickled red onion/.test(all) && /New to you/.test(all) && /Grill/.test(all) && /Counted since 5 Nov/.test(all), 'her panels: your dish, new to you, new sections, counted since');
    ok(/learnt 9 new recipes/.test(all) && await p.evaluate(() => /Chef/.test(document.querySelector('.ys-sig').textContent)), 'the last panel: her line, signed Chef');
    await p.click('.ys-done'); await L.settle(p, 200);
    ok(!(await storyUp(p)), 'Back to the book closes it');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'rtitle'), 'after: focus on the Home heading');
    ok(!(await p.evaluate(() => document.documentElement.classList.contains('ys-on'))), 'after: the page scrolls again');
    // the chef hat keeps it
    ok((await menuItems(p)).includes('season'), 'the chef hat menu has Your season');
    await p.reload(); await L.settle(p, 2000);
    ok(!(await offerUp(p)), 'after a reload: no offer (seen)');
  });

  await step('Another device the same day after seen elsewhere', async () => {
    await open({ extra: seedOf(mine({ seenAt: DEC27 - 3600000 }), kitchen()) });
    await L.waitFor(p, () => !!localStorage.getItem('lk.season.ann'), null, 8000);
    await L.settle(p, 300);
    ok(!(await offerUp(p)), 'seen on another device: no offer here');
    ok((await menuItems(p)).includes('season'), 'seen elsewhere: the chef hat still has it');
  });

  await step('No record', async () => {
    await open({ extra: seedOf(null, kitchen()) });
    await L.waitFor(p, () => (window.__fake.reads || []).some(k => /recap\/2026_ann$/.test(k)), null, 8000);
    await L.settle(p, 400);
    ok(!(await offerUp(p)) && await kept(p) === null, 'no record: no offer, and "none" is not kept on the device');
    ok(!(await menuItems(p)).includes('season'), 'no record: no chef hat row');
    await p.evaluate(() => { window.dispatchEvent(new Event('lk-cfg')); location.hash = '#/prep'; }); await L.settle(p, 500);
    await p.evaluate(() => { location.hash = '#/'; }); await L.settle(p, 800);
    ok(await reads(p, /recap\/2026_ann$/) === 1, 'no record: one read on this page load, whatever is opened');
  });

  // 25 Dec 2026: the recaps were saved at 04:49, after the first phones had looked, and "none" was kept until midnight
  await step('The recaps are saved after this phone first looked', async () => {
    await open({ extra: seedOf(null, kitchen()) });
    await L.waitFor(p, () => (window.__fake.reads || []).some(k => /recap\/2026_ann$/.test(k)), null, 8000);
    await L.settle(p, 400);
    ok(!(await offerUp(p)), 'before the save: no offer');
    await p.evaluate(([k, v]) => {
      const s = JSON.parse(localStorage.getItem('fake.fs') || '{}'); s[k] = v; localStorage.setItem('fake.fs', JSON.stringify(s));
      // what the book before this fix kept on the phone that morning
      localStorage.setItem('lk.season.ann', JSON.stringify({ d: window.LK_TIME.day(), has: false, seen: false }));
    }, [key(['recap', '2026_ann']), mine()]);
    await p.reload();
    await offered().catch(() => {});
    ok(await offerUp(p), 'the book opened again the same day: the offer is there');
    ok((await menuItems(p)).includes('season'), 'and the chef hat has Your season');
  });

  // 26 Dec 2026: one read lost to a weak signal as the phone woke, and the book gave up until the page loaded again
  for (const who of ['a cook', 'the head chef with Google']) await step('The first read is lost, ' + who, async () => {
    await open({ ...(who === 'a cook' ? {} : { admin: true, extra: { ...seedOf(mine(), kitchen()), [key(['config', 'main'])]: HEAD } }), failFirst: 'failReads' });
    await L.settle(p, 800);
    ok(!(await offerUp(p)) && await reads(p, /recap\/2026_ann$/) === 1, who + ', the first read is lost: no offer yet, one read');
    ok((await menuItems(p)).includes('season'), who + ', the first read is lost: the chef hat has Your season all the same');
    await p.evaluate(() => { window.__fake.failReads = null; });
    await p.clock.runFor(6000); await offered().catch(() => {});
    ok(await offerUp(p), who + ', a few seconds later: the offer is there by itself');
    ok(await reads(p, /recap\/2026_ann$/) === 2, who + ': one more read, and no more');
  });
  await step('Never answered, then the row', async () => {
    await open({ failFirst: 'stall' });
    await p.clock.runFor(8500); await L.settle(p, 300);
    ok(!(await offerUp(p)), 'no answer: no offer yet');
    await p.evaluate(() => { window.__fake.stall = null; });
    await p.click('.wtop-who'); await L.settle(p, 200); await p.click('.wm [data-v="season"]');
    await opened(); ok(await storyUp(p), 'the chef hat row asks again and opens the story');
  });
  await step('Reads that keep failing are few', async () => {
    await open({ failFirst: 'failReads' });
    for (let i = 0; i < 12; i++) { await p.clock.runFor(60000); await p.evaluate(() => window.dispatchEvent(new Event('lk-cfg'))); await L.settle(p, 100); }
    const n = await reads(p, /recap\/2026_ann$/);
    ok(n >= 4 && n <= 6, 'twelve minutes without an answer: 4 to 6 tries (' + n + ')');
  });
  await step('The storage is full', async () => {
    await open({ init: () => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/^lk\.season\.ann/.test(k)) throw new Error('QuotaExceededError'); return set.call(this, k, v); }; } });
    await L.settle(p, 1500);
    ok(await offerUp(p), 'a phone with full storage shows the offer');
    ok(await reads(p, /recap\/2026_ann$/) === 1, 'and reads once, not over and over (' + await reads(p, /recap\/2026_ann$/) + ')');
  });

  await step('A read that could not tell', async () => {
    await open({ denyReads: '/recap/' });
    await L.settle(p, 2500);
    ok(!(await offerUp(p)), 'refused: no offer');
    ok(await kept(p) === null, 'refused: nothing kept, so the next page load asks again');
    const before = await reads(p, /recap\/2026_ann$/);
    await p.evaluate(() => { window.dispatchEvent(new Event('lk-cfg')); window.dispatchEvent(new Event('lk-cfg')); }); await L.settle(p, 800);
    ok(before <= 1 && await reads(p, /recap\/2026_ann$/) === before, 'refused: a settings update does not ask again on this page load (' + before + ')');
  });

  await step('8 January: no offer, the row stays', async () => {
    await open({ clock: JAN8 });
    await L.waitFor(p, () => !!localStorage.getItem('lk.season.ann'), null, 8000);
    ok(!(await offerUp(p)), '8 January: no offer');
    ok((await menuItems(p)).includes('season'), '8 January: the chef hat has Your season');
    await p.click('.wtop-who'); await L.settle(p, 200); await p.click('.wm [data-v="season"]');
    await opened();
    ok(await storyUp(p), '8 January: the row opens the story');
    await p.keyboard.press('Escape'); await L.settle(p, 100);
    await p.clock.runFor(800); await p.keyboard.press('Escape'); await L.settle(p, 200);
    ok(!(await storyUp(p)), 'Escape closes it once Skip is ready');
  });

  await step('Opened from the chef hat on Prep', async () => {
    await open({ clock: JAN8, hash: '#/prep' });
    await L.waitFor(p, () => !!localStorage.getItem('lk.season.ann') || true, null, 1000);
    await p.evaluate(() => { location.hash = '#/'; }); await L.waitFor(p, () => !!localStorage.getItem('lk.season.ann'), null, 8000);
    await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 600);
    await p.click('.wtop-who'); await L.settle(p, 200); await p.click('.wm [data-v="season"]');
    await opened();
    await p.evaluate(() => { window.dispatchEvent(new Event('lk-cfg')); window.dispatchEvent(new Event('lk-who')); }); await L.settle(p, 500);
    ok(await storyUp(p), 'on Prep: a settings update does not close the story');
    const depth = await p.evaluate(() => history.length);
    await p.clock.runFor(800); await p.click('.ys-skip'); await L.settle(p, 400);
    ok(!(await storyUp(p)), 'on Prep: Skip closes it');
    ok(await p.evaluate(() => parseInt(location.hash === '#/prep' ? 1 : 0)) === 1, 'on Prep: still on Prep after it closes (' + depth + ')');
  });

  await step('8 May: nothing', async () => {
    await open({ clock: MAY8 });
    await L.settle(p, 2500);
    ok(!(await offerUp(p)) && await reads(p, /\/recap\//) === 0, '8 May: no offer and no read');
    ok(!(await menuItems(p)).includes('season'), '8 May: no chef hat row');
  });

  await step('Off on other test phones', async () => {
    await open({ season: false });
    await L.settle(p, 2500);
    ok(!(await offerUp(p)) && await reads(p, /\/recap\//) === 0, 'lk.season.off: no offer and no read');
  });

  await step('Text from the records stays text', async () => {
    const trap = '<img src=x onerror="window.__ysx=1">';
    await open({ extra: seedOf(mine({ mine: { name: trap, n: 7 }, note: trap, firsts: { n: 3, names: [trap] }, sections: { names: [trap], fresh: [trap] } }),
      kitchen({ dish: { name: trap, n: 3 }, fn: { name: trap, guests: 9, day: '2026-12-20' } })) });
    await offered(); await p.click('[data-ys="open"]'); await opened();
    for (let i = 0; i < 10; i++) { await p.clock.runFor(400); if (await p.evaluate(() => document.querySelector('.ys-next').hidden)) break; await p.click('.ys-next'); }
    ok(await p.evaluate(() => !document.querySelector('.ys-st img') && !window.__ysx), 'no markup from the records runs or shows');
    ok(await p.evaluate(t => document.querySelector('.ys-msg').textContent === t, trap), 'the line shows as typed words');
  });

  await step('Route change closes it', async () => {
    await open();
    await offered(); await p.click('[data-ys="open"]'); await opened();
    await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 600);
    ok(!(await storyUp(p)), 'leaving Home closes the story');
  });

  for (const [w, h] of [[390, 844], [768, 1024], [1920, 1080]]) {
    await step(w + ' px', async () => {
      await open({ width: w, height: h });
      await offered();
      ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + ' px: no sideways scroll with the offer');
      // one card with Open beside its words (the words wrap; the button never drops to a line of its own, whatever the
      // font width: text widths differ between machines, docs/easy-to-break.md)
      const lay = await p.evaluate(() => { const t = document.querySelector('.ys-offer-t').getBoundingClientRect(), b = document.querySelector('.ys-offer-b').getBoundingClientRect(), o = document.querySelector('#hm-season').getBoundingClientRect();
        return { h: Math.round(o.height), beside: b.left >= t.right - 1 && b.top < t.bottom && b.bottom > t.top }; });
      ok(lay.h > 0 && lay.beside, w + ' px: the offer is one card, Open beside its words (' + lay.h + ' px)');
      await p.click('[data-ys="open"]'); await opened();
      ok(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, w + ' px: no sideways scroll with the story');
      const t = await p.evaluate(() => [...document.querySelectorAll('.ys-skip, .ys-next')].map(b => Math.round(b.getBoundingClientRect().height)));
      ok(t.every(x => x >= 44), w + ' px: Skip and Next are 44 px or more ' + t);
    });
  }

  // one place for the dates: the book and the season script agree
  const fs = require('fs'), path = require('path');
  const prep = fs.readFileSync(path.join(__dirname, '..', 'js', 'prep.js'), 'utf8'), script = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'season-recap.mjs'), 'utf8');
  const S = (prep.match(/var SEASON = (\{[^}]+\})/) || [])[1];
  const season = S ? Function('return ' + S)() : {};
  ok(season.id === (script.match(/export const SEASON = '(\d{4})'/) || [])[1], 'the season id matches scripts/season-recap.mjs');
  const until = (script.match(/UNTIL_MS = Date\.parse\('([^']+)'\)/) || [])[1];
  ok(until && new Date(Date.parse(until) + 10 * 3600000 - 1).toISOString().slice(0, 10) === season.keep, 'the keep day (' + season.keep + ') is the last day before the script\'s until (' + until + ')');

  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
