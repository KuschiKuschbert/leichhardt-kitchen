// The hotel's events on Functions and events (owner, 13 Dec 2026, docs/events-options/brief.md, design F3).
// One card across the top of #/fn, labelled as events, never as functions; this week listed, next week behind a fold on
// a phone and beside it on a wide screen; read only. Front of house only staff see it too. One read a day (lk.ev), none
// on a second open the same day. A failed read never says "nothing on". An old record says when it was read. Today's
// team shows a word and a time under each event night. A ticketed show says its act. Made-up events and people on the
// click-test stand-in.
const L = require('./lib'), M = require('../js/functions.js');
const { R, ok } = L.results();
const K = (...p) => ['kitchens', L.PIN, ...p].join('/'), today = L.ymd(new Date(L.NOW)), D = n => M.addDays(today, n);
const at = (d, hm) => M.kat(d, M.hmMin(hm));
const P = (id, name, role) => ({ id, name, role, add: true, tick: true, del: role !== 'staff', active: true });
const ev = (id, n, t, k, o) => Object.assign({ id, n, t, e: '', k }, o || {});
function record(o = {}) {
  const days = {};
  days[today] = [ev('trivia', 'Quiz Night <b>', '18:30', 'Trivia'), ev('steak', 'Steak Tuesdays', '', 'Food special')];
  days[D(2)] = [ev('live', 'Live Night', '21:00', 'Live music')];
  days[D(4)] = [ev('santa', 'Breakfast with Santa', '08:00', 'Family', { e: '10:00', one: true })];
  days[D(9)] = [ev('nye', 'Early New Year', '16:00', '', { one: true })];
  // a ticketed show with its act (14 Dec 2026)
  days[D(5)] = [ev('oz-7', 'Solo Singer - Songbook', '19:00', 'Concert', { one: true, a: 'with A Guest (Old Band)' })];
  return Object.assign({ v: 1, from: today, okAt: L.NOW - 3600000, triedAt: L.NOW - 3600000, failedAt: 0, days }, o);
}
function data(o = {}) {
  const base = L.seed(), cfgKey = K('config', 'main');
  const x = { [cfgKey]: Object.assign({}, base[cfgKey], {
    people: [P('bo', 'Bo', 'head'), P('sam', 'Sam', 'sous'), P('ann', 'Ann', 'staff'), P('fay', 'Fay', 'staff')], headId: 'bo', sousIds: ['bo', 'sam'],
    staffIds: ['bo', 'sam', 'ann', 'fay'], fnIds: ['fay'], fnOnlyIds: ['fay'] }), [K('pinset', 'fay')]: { at: 1 }, [K('pinset', 'ann')]: { at: 1 } };
  if (o.noFn !== true) x[K('functions', 'club')] = M.derive({ v: 1, status: 'confirmed', name: 'Club lunch', date: today, start: at(today, '12:00'), loc: 'Beer garden', guests: 25, mode: 'all',
    notes: '', kc: '', kcBy: '', kcAt: 0, rounds: [{ at: at(today, '23:00'), note: '' }], lines: [{ rid: 'antipasto-platter', name: 'Antipasto Platter', unit: 'platter', spec: '', fp: '', qty: 2, u: M.toU([2]) }],
    was: {}, chg: [], cBy: 'bo', cAt: 1, confBy: 'bo', confAt: 1, by: 'bo', upd: L.NOW - 3600000 });
  if (o.rec !== null) x[K('summary', 'events')] = o.rec || record();
  return x;
}
const reads = (p, re) => p.evaluate(src => window.__fake.reads.filter(k => new RegExp(src).test(k)).length, re);
const card = p => p.evaluate(() => {
  const c = document.querySelector('.ev-card'); if (!c) return null;
  const d = c.querySelector('#ev-next'), r = c.getBoundingClientRect(), fnCard = document.querySelector('.fn-daycard');
  return { text: c.textContent.replace(/\s+/g, ' '), rows: c.querySelectorAll('li').length, open: d ? d.open : null,
    above: fnCard ? r.bottom <= fnCard.getBoundingClientRect().top + 1 : false, h2: (document.getElementById('rtitle') || {}).textContent,
    sideBySide: (() => { const w = c.querySelectorAll('.ev-wk'); return w.length === 2 && Math.abs(w[0].getBoundingClientRect().top - w[1].getBoundingClientRect().top) < 4; })(),
    wide: document.documentElement.scrollWidth <= innerWidth, html: c.innerHTML };
});

(async () => {
  const b = await L.start();
  try {
    // A cook on a phone: the card on top, labelled as events, this week listed, next week folded
    let p = await L.open(b, '#/fn', { who: 'ann', extra: data(), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    // a function on today, on a phone: one closed line, so Service view stays on the first screen (owner, 13 Dec 2026)
    const shut = await p.evaluate(() => { const d = document.querySelector('.ev-card #ev-all'), s = d && d.querySelector('summary'), sv = [...document.querySelectorAll('.fn-daycard a')].find(a => /Service view/.test(a.textContent));
      return { closed: !!d && !d.open, line: s ? s.textContent : '', h: s ? Math.round(s.getBoundingClientRect().height) : 0, sv: sv ? sv.getBoundingClientRect().bottom <= innerHeight : false }; });
    ok(shut.closed && shut.line === 'Events at the hotelToday: 18:30 Quiz Night <b> +1', 'a function on today, on a phone: the card is one closed line (' + shut.line + ')');
    ok(shut.h >= 44 && shut.h < 60, 'the closed line is one tap target, one line high (' + shut.h + ' px)');
    ok(shut.sv, 'Service view stays on the first screen');
    await p.click('#ev-all summary'); await L.settle(p, 200);
    // say it once: opened, the list shows today's event, so the closed line's "Today: ..." goes
    ok(await p.evaluate(() => { const s = document.querySelector('#ev-all summary span'); return !!s && !s.getClientRects().length; }), 'opened on a phone, the closed line\'s "Today" is not said a second time');
    let c = await card(p);
    ok(c.h2 === 'Functions and events', 'the page is called Functions and events (' + c.h2 + ')');
    ok(/Events at the hotel/.test(c.text) && /Not functions: nothing to prep or send/.test(c.text), 'the card says it holds events, not functions');
    ok(c.above, 'the card sits above today\'s functions');
    ok(/Quiz Night/.test(c.text) && /18:30/.test(c.text) && /Live Night/.test(c.text) && /Breakfast with Santa/.test(c.text), 'this week\'s events listed with their times');
    ok(/Family · one-off · until 10:00/.test(c.text), 'a one-off says so, with its end time');
    ok(/Solo Singer - Songbook with A Guest \(Old Band\) Concert · one-off/.test(c.text), 'a ticketed show says its act after its name (14 Dec 2026)');
    ok(await p.evaluate(() => [...document.querySelectorAll('.ev-card li')].filter(li => li.querySelector('.ev-a')).length === 1), 'only the show with an act has an act line');
    ok(/Today/.test(c.text), 'today\'s events say Today');
    const sum = await p.evaluate(() => document.querySelector('#ev-next summary').textContent);
    ok(c.open === false && sum === 'Next week1 event', 'next week folded on a phone, with its count (' + sum + ')');
    ok(!c.html.includes('<b>') || !/Quiz Night <b>/.test(c.html), 'a name is escaped');
    ok(c.html.includes('Quiz Night &lt;b&gt;'), 'a name shows as typed, not as markup');
    ok(c.wide, 'no sideways scroll at 390');
    ok(/Not functions: nothing to prep or send/.test(c.text), 'opened on a phone, it still says it holds events, not functions');
    ok(!/Couldn't|said on/.test(c.text), 'a fresh record shows no read line');
    await p.click('#ev-next summary'); await L.settle(p, 200);
    c = await card(p);
    ok(c.open === true && /Early New Year/.test(c.text) && /Kind to come/.test(c.text), 'next week opens in place; a kind not matched says Kind to come');
    ok(await p.evaluate(() => !!document.querySelector('[data-fn="days"][data-v="7"]')), 'Functions opens on 14 days (its button offers 7)');
    const first = await reads(p, '/summary/events');
    ok(first === 1, 'one read of the events record (' + first + ')');
    ok(await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('lk.ev') || 'null'); return !!(c && c.v && c.v.days); }), 'kept on the phone for the day (lk.ev)');
    await p.reload(); await L.settle(p, 2000);
    const again = await reads(p, '/summary/events'), shown = !!(await card(p));
    ok(again === 0 && shown, 'a second open the same day reads nothing and still shows the card (' + again + ', ' + shown + ')');
    ok(p.errors.length === 0, 'cook: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // No function today, on a phone: the card is open, as before
    p = await L.open(b, '#/fn', { who: 'ann', extra: data({ noFn: true }), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    ok(await p.evaluate(() => !document.querySelector('#ev-all') && /Quiz Night/.test(document.querySelector('.ev-card ul').textContent)), 'no function today: the card is open on a phone');
    // The look ("Smaller and flat" in docs/events-options/brief.md, owner, 14 Dec 2026): a quiet flat list under the page's own
    // section heading, never a box, so a function stays the only raised thing and an event is not taken for one
    await L.waitFor(p, () => [...document.querySelectorAll('.fn-sec-h')].some(e => /Upcoming functions/.test(e.textContent)));
    const look = await p.evaluate(() => {
      const c = document.querySelector('.ev-card'), cs = getComputedStyle(c), h = c.querySelector('.ev-h'), up = [...document.querySelectorAll('.fn-sec-h')].find(e => /Upcoming functions/.test(e.textContent));
      const wl = c.querySelector('.ev-wk h4.ev-wl'), src = c.querySelector('.ev-h .ev-src');
      return { box: cs.borderTopStyle + '|' + cs.boxShadow + '|' + cs.backgroundColor, tag: h.tagName, sec: h.classList.contains('fn-sec-h'), same: !!up && getComputedStyle(h).fontSize === getComputedStyle(up).fontSize,
        sub: (h.querySelector('.fn-sec-d') || {}).textContent, label: wl ? getComputedStyle(wl).color : '', src: src ? src.textContent : '' };
    });
    ok(look.box === 'none|none|rgba(0, 0, 0, 0)', 'the events card has no edge, no shadow and no fill (' + look.box + ')');
    ok(look.tag === 'H3' && look.sec && look.same && look.sub === 'Not functions: nothing to prep or send', 'it wears the page\'s section heading, with the words on the same line (' + look.tag + ', ' + look.sub + ')');
    ok(look.label === 'rgb(85, 88, 94)', 'the week label is the neutral grey, not orange, one level under the heading (' + look.label + ')');
    ok(look.src === 'From the hotel\'s website, read each night.', 'the heading line ends with where the list comes from, as Up to date does on Today (' + look.src + ')');
    await p.context().close();

    // Front of house only, on the 1920 screen: the card too, both weeks side by side
    p = await L.open(b, '#/fn', { who: 'fay', deviceMode: 'shared', width: 1920, height: 1008, touch: true, extra: data(), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    c = await card(p);
    ok(c && c.open === true && c.sideBySide, 'front of house sees the card, two weeks side by side at 1920 (' + JSON.stringify(c && { open: c.open, side: c.sideBySide }) + ')');
    // a day is not a second raised box round the raised function cards (one raised level), and the name is 1.3rem
    const raised = await p.evaluate(() => { const fd = document.querySelector('.fn-daycard'), fn = document.querySelector('.fn-card'); return { day: fd ? getComputedStyle(fd).boxShadow + '|' + getComputedStyle(fd).borderTopStyle : '', card: fn ? getComputedStyle(fn).boxShadow : '', name: fn ? parseFloat(getComputedStyle(fn.querySelector('.fn-c1 b')).fontSize) : 0 }; });
    ok(/^none\|none$/.test(raised.day) && raised.card !== 'none' && raised.name > 20 && raised.name <= 21, 'a day is flat and its function card stays raised, the name 1.3rem (' + JSON.stringify(raised) + ')');
    ok(p.errors.length === 0, 'front of house: no page errors ' + p.errors.join(' | '));
    await p.context().close();

    // The night's read failed: the last good list, and when it was read
    p = await L.open(b, '#/fn', { who: 'ann', extra: data({ rec: record({ failedAt: L.NOW - 1800000, okAt: L.NOW - 86400000 - 3600000 }) }), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    c = await card(p);
    ok(/Couldn't read the hotel's website last night\. This is what it said on/.test(c.text) && /Quiz Night/.test(c.text), 'a failed night keeps the list and says when it was read');
    ok(await p.evaluate(() => /^Events at the hotelOld list\. Today:/.test(document.querySelector('#ev-all summary').textContent)), 'closed on a phone, the line says the list is old');
    await p.context().close();

    // What's On read tonight, the ticket search not (17 Dec 2026, docs/show-nights-options/brief.md): the shows say they are old
    p = await L.open(b, '#/fn', { who: 'ann', extra: data({ rec: record({ tixOkAt: L.NOW - 2 * 86400000, tixFailedAt: L.NOW - 1800000 }) }), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    c = await card(p);
    ok(/Couldn't read the hotel's ticketed shows last night\. The shows below are from \w{3} \d{1,2} \w{3}\./.test(c.text) && /Solo Singer/.test(c.text) && /Quiz Night/.test(c.text), 'a failed ticket search keeps the shows and says when they were read');
    ok(!/Couldn't read the hotel's website/.test(c.text) && /From the hotel's website, read each night/.test(c.text), 'What\'s On was read: its own line stays as usual');
    ok(await p.evaluate(() => /^Events at the hotelOld shows\. Today:/.test(document.querySelector('#ev-all summary').textContent)), 'closed on a phone, the line says the shows are old');
    await p.context().close();
    p = await L.open(b, '#/fn', { who: 'ann', extra: data({ rec: record({ tixOkAt: L.NOW - 3600000, tixFailedAt: 0 }) }), wait: 2000 });
    await L.waitFor(p, () => !!document.querySelector('.ev-card'));
    c = await card(p);
    ok(!/Couldn't read/.test(c.text), 'shows read tonight: no read line');
    await p.context().close();

    // The record could not be read: one quiet line, never "Nothing on at the hotel"
    p = await L.open(b, '#/fn', { who: 'ann', extra: data(), wait: 2000, init: () => { window.__fake = window.__fake || { mode: 'ok', writes: [], reads: [] }; window.__fake.failReads = /summary\/events/; } });
    await p.evaluate(() => { window.__fake.failReads = /summary\/events/; localStorage.removeItem('lk.ev'); });
    await L.waitFor(p, () => /load the hotel's events/.test((document.querySelector('.ev-card') || {}).textContent || ''), null, 6000).catch(() => {});
    c = await card(p);
    ok(!!c && /load the hotel's events/.test(c.text) && !/Nothing on at the hotel/.test(c.text), 'a failed read says so, never that nothing is on');
    // Try again (14 Dec 2026): the book's own failed-read line, and a tap reads the events once more now, not in 5 minutes
    ok(await p.evaluate(() => !!document.querySelector('.ev-card p.p-err.p-readerr button[data-fn="ev-retry"]')), 'a failed read has Try again, in the book\'s failed-read look');
    const evReads = () => p.evaluate(() => window.__fake.reads.filter(r => /summary\/events/.test(r)).length);
    const before = await evReads();
    await p.evaluate(() => { window.__fake.failReads = null; });
    if (await p.$('[data-fn="ev-retry"]')) await p.click('[data-fn="ev-retry"]');
    await L.waitFor(p, () => /Quiz Night/.test((document.querySelector('.ev-card') || {}).textContent || ''), null, 4000).catch(() => {});
    c = await card(p);
    ok(!!c && /Quiz Night/.test(c.text) && !(await p.$('.ev-card .p-err')) && (await evReads()) - before === 1, 'Try again reads the events once and shows them (' + ((await evReads()) - before) + ' read)');
    await p.context().close();

    // No record yet (before the first night): no card, the functions as before
    p = await L.open(b, '#/fn', { who: 'ann', extra: data({ rec: null }), wait: 2000 });
    await L.settle(p, 800);
    ok(!(await card(p)) && await p.evaluate(() => !!document.querySelector('.fn-daycard')), 'no record yet: no card');
    await p.context().close();

    // Today's team: a word and a time under each event night in the week strip
    p = await L.open(b, '#/team', { who: 'sam', extra: data(), wait: 2000 });
    await L.waitFor(p, () => document.querySelectorAll('.tm-daypick .tm-ev').length > 0, null, 8000).catch(() => {});
    const strip = await p.evaluate(() => [...document.querySelectorAll('.tm-daypick')].map(x => ({ d: x.getAttribute('data-d'), w: (x.querySelector('.tm-ev') || {}).textContent || '', a: x.getAttribute('aria-label') })));
    const of = d => (strip.find(x => x.d === d) || {});
    ok(of(today).w === 'Trivia 18:30', 'today: Trivia 18:30 (' + of(today).w + ')');
    ok(!of(D(2)).d || of(D(2)).w === 'Live 21:00', 'live music: Live 21:00 (' + of(D(2)).w + ')');
    ok(/at the hotel: Trivia 18:30/.test(of(today).a || ''), 'the strip says it aloud');
    ok(p.errors.length === 0, 'team: no page errors ' + p.errors.join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  R.forEach(r => console.log(r));
  const bad = R.filter(r => r.startsWith('FAIL')).length;
  console.log(bad + ' failed of ' + R.length);
  process.exit(bad ? 1 : 0);
})();
