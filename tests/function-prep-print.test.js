// The day's prep sheet: a portrait day page in the run sheet look (6 Dec 2026), then the platter tiles on landscape
// pages. Real A4 PDFs, counts by booking day, current recipes and no database work.
const fs = require('fs'), path = require('path');
const L = require('./lib'), M = require('../js/functions.js');
const { R, ok } = L.results();
const today = L.ymd(new Date(L.NOW)), tomorrow = M.addDays(today, 1), yesterday = M.addDays(today, -1);
const key = id => ['kitchens', L.PIN, 'functions', id].join('/');
const ids = ['pizza', 'aussie', 'vege', 'yumcha', 'antipasto', 'seafood'];
function booking(name, date, time, quantities) {
  return M.derive({ name, date, status: 'confirmed', v: 1, start: M.kat(date, M.hmMin(time)), loc: 'Function room', guests: 40, mode: 'all',
    rounds: [{ at: M.kat(date, M.hmMin(time)), note: '' }],
    lines: quantities.map((q, i) => ({ rid: ids[i] + '-platter', name: ids[i] + ' Platter', unit: 'platter', qty: q, u: Array(q).fill(0), spec: '', fp: '' })),
    notes: 'Check dietary requests.', kc: '', upd: L.NOW - 60000, by: 'sam' });
}
async function print(p, day) {
  await p.click('[data-fn="print-prep"][data-day="' + day + '"]');
  await L.waitFor(p, () => window.__printed && !!document.querySelector('.fn-prep-paper'));
}
async function close(p) { await p.evaluate(() => { window.dispatchEvent(new Event('afterprint')); window.__printed = false; }); }
async function pdf(p, filename) {
  const bytes = await p.pdf({ preferCSSPageSize: true, printBackground: false });
  fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'shots', filename), bytes);
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise;
  let text = ''; const each = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i), w = page.view[2], h = page.view[3];
    if (i === 1) ok(Math.abs(w - 595.28) < 1 && Math.abs(h - 841.89) < 1, filename + ': the day page is A4 portrait');
    else ok(Math.abs(w - 841.89) < 1 && Math.abs(h - 595.28) < 1, filename + ': A4 landscape tile page ' + i);
    each.push((await page.getTextContent()).items.map(i => i.str).join(' ')); text += each[each.length - 1];
  }
  return { pages: doc.numPages, text, each };
}
(async () => {
  const browser = await L.start(); let p;
  try {
    const early = booking('Lunch function', today, '12:30', [1, 2, 1, 2, 1, 1]);
    const later = booking('Evening function', today, '18:30', [2, 1, 2, 1, 1, 2]);
    const future = booking('Tomorrow function', tomorrow, '18:00', [3]);
    const cancelled = Object.assign({}, early, { name: 'Cancelled function', status: 'cancelled' });
    const draft = Object.assign({}, later, { name: 'Draft function', status: 'draft' });
    const overnight = booking('Overnight function', yesterday, '23:30', [3]);
    overnight.mode = 'stag'; overnight.rounds.push({ at: M.kat(today, 30), note: 'After midnight' }); overnight.lines[0].u = [0, 0, 1]; M.derive(overnight);
    // booked tomorrow, 2 Pizza at 22:30 and 1 after midnight: all 3 are made on tomorrow's shift (head chef, 6 Dec 2026)
    const late = booking('Late function', tomorrow, '22:30', [3]);
    late.mode = 'stag'; late.rounds.push({ at: M.kat(M.addDays(tomorrow, 1), 30), note: 'After midnight' }); late.lines[0].u = [0, 0, 1]; M.derive(late);
    p = await L.open(browser, '#/fn', { who: 'ann', width: 390, extra: { [key('early')]: early, [key('later')]: later, [key('future')]: future, [key('cancelled')]: cancelled, [key('draft')]: draft, [key('overnight')]: overnight, [key('late')]: late } });
    await L.waitFor(p, () => !!document.querySelector('[data-fn="print-prep"]:not(:disabled)'));
    await p.evaluate(() => { window.print = () => { window.__printed = true; }; });
    const before = await p.evaluate(() => [window.__fake.bill.length, window.__fake.writes.length, JSON.stringify(window.__fake.dump())]);
    await print(p, today);
    const dayPage = await p.$eval('#fn-print .fn-paper-prep', el => el.textContent.replace(/\s+/g, ' '));
    ok((await p.$eval('#fn-print .fn-paper-prep .fn-paper-brand', e => e.textContent)) === 'Leichhardt Hotel' && /Functions prep sheet/.test(dayPage) && (await p.$eval('#fn-print .fn-paper-prep h1', e => e.textContent)) === M.dayName(today) + ' ' + today.slice(0, 4), 'the day page heads like a run sheet: Leichhardt Hotel, the day, Functions prep sheet');
    const fns = await p.$$eval('#fn-print .fn-paper-fn h3', hs => hs.map(h => h.textContent));
    ok(JSON.stringify(fns) === JSON.stringify(['Lunch function', 'Evening function']), 'each function booked today is a tile, in time order, without drafts, cancellations, tomorrow or yesterday\'s after-midnight round (' + fns.join(', ') + ')');
    ok(/12:30/.test(dayPage) && /18:30/.test(dayPage) && /Function room \/ 40 guests/.test(dayPage) && /8 platters/.test(dayPage) && /9 platters/.test(dayPage), 'each function tile shows its first food time, area, guests and platters');
    const make = await p.$$eval('#fn-print .fn-paper-totals li', lis => lis.map(li => li.textContent));
    ok(/To make \/ 17 platters/.test(dayPage) && JSON.stringify(make) === JSON.stringify(['3pizza Platter', '3aussie Platter', '3vege Platter', '3yumcha Platter', '2antipasto Platter', '3seafood Platter']), 'the summary adds up the platters to make (' + make.join(', ') + ')');
    ok(/80/.test(await p.$eval('#fn-print .fn-paper-prep .fn-paper-meta', e => e.textContent)), 'the guests are added up in the heading');
    ok(!/Made in the kitchen|Check you have|To order/.test(dayPage), 'the day page lists functions and platters only, no ingredient list (owner, 6 Dec 2026)');
    let content = await p.$eval('#fn-print .fn-prep-paper', el => el.textContent);
    ok(!(await p.$('.fn-prep-paper header, .fn-prep-paper h1')) && (await p.$eval('.fn-prep-paper footer', e => e.textContent)).length > 0, 'no title or introductory header; the selected prep date stays in the footer');
    ok(!(await p.$('.fn-prep-overview')) && !/Overnight function|Lunch function|Evening function|Tomorrow function|Cancelled function|Draft function/.test(content), 'only platter tiles print, with no function overview or booking descriptions');
    const totals = await p.$$eval('.fn-prep-card h2 span', els => els.map(el => el.textContent));
    ok(JSON.stringify(totals) === JSON.stringify(['3 to prep', '3 to prep', '3 to prep', '3 to prep', '2 to prep', '3 to prep']), 'daily totals count the functions booked today, not yesterday\'s after-midnight platter, excluding drafts, cancellations and tomorrow');
    ok((await p.$$('.fn-prep-card')).length === 6 && (await p.$$('.fn-prep-art svg path')).length > 6, 'all six platter references and real book drawings print once each');
    ok(/1\/2 slab|Margherita pizza/.test(content) && /10ea/.test(content) && /Per platter/.test(content), 'recipe quantities remain per platter');
    const standard = await pdf(p, 'function-prep-sheet.pdf');
    ok(standard.pages === 2 && /Functionsprepsheet/i.test(standard.each[0].replace(/\s+/g, '')) && /Pizza Platter/i.test(standard.each[1]) && /Seafood Platter/i.test(standard.each[1]), 'the day page, then all six platter tiles with drawings and ingredient tables on one A4 landscape page (' + standard.pages + ' pages)');
    const after = await p.evaluate(() => [window.__fake.bill.length, window.__fake.writes.length, JSON.stringify(window.__fake.dump())]);
    ok(JSON.stringify(before) === JSON.stringify(after), 'prep printing adds no reads, writes or saved data');
    ok(!(await p.$('#fn-print a, #fn-print button, #fn-print input')) && !(await p.evaluate(() => window.__fake.readLog.some(k => /\/fncontact\//.test(k)))), 'no booking contacts, app controls or editor are loaded');
    await close(p);
    for (const width of [390, 768, 1280]) { await p.setViewportSize({ width, height: 900 }); await L.settle(p, 100); ok(!(await L.overflow(p)), 'prep controls fit at ' + width + ' px'); }
    await print(p, tomorrow);
    content = await p.$eval('#fn-print .fn-prep-paper', el => el.textContent);
    ok(/To make \/ 6 platters/.test(await p.$eval('#fn-print .fn-paper-totals', el => el.textContent)) && /Late function/.test(await p.$eval('#fn-print .fn-paper-fns', el => el.textContent)), 'the upcoming day page counts the overnight function in full on its booking day');
    ok((await p.$eval('.fn-prep-card h2 span', el => el.textContent)) === '6 to prep', 'upcoming day button prints that day alone, with every platter of a function booked that day, its after-midnight round too');
    const line = await p.$eval('[data-fn="print-prep"][data-day="' + tomorrow + '"]', b => b.closest('.fn-day').querySelector('.fn-dtot').textContent.replace(/\s+/g, ' '));
    ok(/6 \u00d7 pizza Platter/i.test(line), 'the day\'s To make for the day line and its prep sheet give the same count (' + line.trim() + ')');
    ok(!(await p.$('[data-fn="print-prep"][data-day="' + M.addDays(tomorrow, 1) + '"]:not(:disabled)')), 'the day after has no prep sheet of its own for the after-midnight round');
    await close(p);
    await p.goto(L.BASE + '#/fn/now');
    await L.waitFor(p, () => !!document.querySelector('[data-fn="print-prep"]:not(:disabled)'));
    await p.evaluate(() => { window.print = () => { window.__printed = true; }; });
    await print(p, today);
    ok((await p.$eval('.fn-prep-card h2 span', el => el.textContent)) === '3 to prep', 'Service View offers the same full-day platter totals');
    await close(p);
    await p.evaluate(() => {
      const r = window.LK_DATA.recipes.find(r => r.id === 'pizza-platter');
      r.ingredients[0].name = '<img src=x onerror=alert(1)> Updated recipe';
      r.ingredients[0].q = '[Amount to confirm]';
      r.ingredients[0].note = 'EXPLANATION HIDDEN';
      for (let i = 0; i < 70; i++) r.ingredients.push({ name: i === 69 ? 'END OF INGREDIENTS' : 'Additional ingredient ' + i, q: '1 ea' });
      window.LK_ART.plates[r.art] = '<script>alert(1)</script><path onmouseover="alert(1)" d="M0 0L10 10"/>';
      window.LK_DATA.recipes = window.LK_DATA.recipes.filter(r => r.id !== 'aussie-platter');
    });
    await print(p, today);
    content = await p.$eval('#fn-print .fn-prep-paper', el => el.textContent);
    ok(/Updated recipe/.test(content) && /\[Amount to confirm\]/.test(content) && /Recipe missing from the book/.test(content), 'current recipe edits and missing booked recipes appear without made-up replacements');
    ok(!(await p.$('#fn-print img, #fn-print script, #fn-print [onmouseover]')), 'typed text is escaped and SVG is sanitised at print time');
    ok(!/EXPLANATION HIDDEN|Check bought-in labels|Current recipe amounts|G. Banga/.test(content), 'tiles show only the platter, ingredient names and amounts, without explanations');
    const long = await pdf(p, 'function-prep-sheet-long.pdf');
    ok(/END OF INGREDIENTS/.test(long.text), 'long ingredient lists continue rather than being clipped or dropped');
    await close(p); await p.close();
    p = await L.open(browser, '#/fn', { who: 'ann' });
    await L.waitFor(p, () => !!document.querySelector('[data-fn="print-prep"]'));
    ok((await p.$$('.fn-page [data-fn="print-prep"]:not(:disabled)')).length === 0, 'no functions disables printing rather than producing an empty sheet');
    await p.close();
  } catch (e) { ok(false, e.stack || String(e)); }
  finally { await browser.close(); }
  L.report(R);
})();
