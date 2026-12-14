// Each cook's line from the covers on Home (step 3, 14 Dec 2026, docs/kbsnap.md; docs/cover-stats-options/brief.md,
// Chosen). On a morning the 03:00 job wrote the person a line, the mascot says it in the welcome bubble instead of the
// welcome. Their own record only, one read; never another day's; a line about working today only when this device holds
// today's plan with the person on it; a lock or another name never shows the last person's line. Made-up data only.
const L = require('./lib');
const { R, ok } = L.results();
const path = (...p) => ['kitchens', L.PIN, ...p].join('/');
const today = L.ymd(new Date(L.NOW)), yday = L.ymd(new Date(L.NOW - 86400000));
const people = [
  { id: 'sam', name: 'Sam', role: 'sous', add: true, tick: true, del: true, active: true },
  { id: 'ann', name: 'Ann', role: 'staff', add: true, tick: true, del: false, active: true },
  { id: 'bo', name: 'Bo', role: 'staff', add: true, tick: true, del: false, active: true }
];
const SHIFTS = [{ id: 'lunch', name: 'Lunch', from: 0, to: 1439, off: false }];
const THERE = 'You and 2 others sent out 300 meals yesterday.', TODAY = 'Saturdays run about 480 meals. You were on for the last four.';
const BO = 'Third night in a row over 300.';
function extra(o = {}) {
  const out = { [path('config', 'main')]: { people, sousIds: ['sam'], showBadges: true, staffSee: { cleaning: true }, kitShifts: SHIFTS } };
  if (o.ann !== false) out[path('cheer', 'ann')] = { v: 1, day: o.day || today, at: L.NOW - 5 * 3600000, lines: o.lines || [{ k: 'there', t: THERE }] };
  out[path('cheer', 'bo')] = { v: 1, day: today, at: L.NOW - 5 * 3600000, lines: [{ k: 'streak', t: BO }] };
  if (o.plan) out[path('team', today)] = { day: today, on: [{ id: 'ann', sh: 'lunch', sec: '' }], off: [], br: [], v: 1, at: L.NOW - 3600000, upd: L.NOW - 3600000, by: 'sam' };
  return out;
}
const head = p => p.evaluate(() => (document.querySelector('#rtitle') || {}).textContent || '');
const reads = (p, id) => p.evaluate(x => window.__fake.bill.filter(r => r.path.endsWith('/cheer/' + x)).length, id);
const said = (p, t) => L.waitFor(p, x => ((document.querySelector('#rtitle') || {}).textContent || '') === x, t, 6000).catch(() => false);

(async () => {
  const b = await L.start();
  for (const width of [390, 768, 1920]) {
    const p = await L.open(b, '#/', { who: 'ann', width, height: width === 1920 ? 1080 : 900, touch: width === 1920 ? true : undefined, extra: extra(), wait: 1600 });
    await said(p, THERE);
    ok(await head(p) === THERE, width + ': the mascot says Ann\'s line in the welcome bubble (' + await head(p) + ')');
    ok(await p.evaluate(() => document.querySelector('#rtitle').classList.contains('hm-say')), width + ': the line is his speech bubble');
    ok(await reads(p, 'ann') === 1 && await reads(p, 'bo') === 0, width + ': one read, her own record only');
    ok(!(await p.$('.hm-cheer-fix')), width + ': a cook gets no Change under it');
    ok(!(await L.overflow(p)), width + ': no sideways scroll');
    if (width === 390) {
      // a lock and another name: Bo sees his own line, never Ann's
      await L.notYou(p);
      await L.settle(p, 400);
      ok(!(await head(p)).includes('300 meals yesterday'), 'after Not me: Ann\'s line has gone (' + await head(p) + ')');
    }
    await p.close();
  }
  // a shared section screen: Ann, Not me, Bo signs in (his own line), then Ann again: hers comes back, with no second read
  {
    const p = await L.open(b, '#/', { who: 'ann', deviceMode: 'shared', profile: { v: 2, mode: 'shared', ownerId: '', sec: '' }, width: 1920, height: 1080, touch: true, extra: extra(), wait: 1600 });
    await said(p, THERE);
    await L.notYou(p); await L.settle(p, 400);
    ok(!(await head(p)).includes('meals'), 'shared screen, after Not me: Ann\'s line has gone (' + await head(p) + ')');
    const sign = async (id, pin) => {
      await p.evaluate(() => { location.hash = '#/prep'; }); await L.settle(p, 500);
      await L.waitFor(p, x => !!document.querySelector('.p-name[data-id="' + x + '"]'), id, 8000);
      await p.click('.p-name[data-id="' + id + '"]'); await L.settle(p, 300);
      await p.fill('#pf1', pin); await L.settle(p, 1500);
      await p.evaluate(() => { location.hash = '#/'; }); await L.settle(p, 800);
    };
    await sign('bo', '3333');
    await said(p, BO);
    ok(await head(p) === BO, 'Bo signs in on the same screen: his own line (' + await head(p) + ')');
    await L.notYou(p); await L.settle(p, 300);
    await sign('ann', '2222');
    await said(p, THERE);
    ok(await head(p) === THERE && await reads(p, 'ann') === 1, 'Ann signs back in: her line comes back, read once today (' + await head(p) + ')');
    await p.close();
  }
  // the record is from another day (the night job not run yet): the usual welcome
  {
    const p = await L.open(b, '#/', { who: 'ann', width: 390, extra: extra({ day: yday }), wait: 1600 });
    await L.settle(p, 600);
    ok(/Ann/.test(await head(p)) && !(await head(p)).includes('meals'), 'yesterday\'s record: the usual welcome (' + await head(p) + ')');
    await p.close();
  }
  // no record: the usual welcome, one read
  {
    const p = await L.open(b, '#/', { who: 'ann', width: 390, extra: extra({ ann: false }), wait: 1600 });
    await L.settle(p, 600);
    ok(/Ann/.test(await head(p)) && await reads(p, 'ann') === 1, 'no record: the usual welcome after one read');
    await p.reload(); await L.settle(p, 1600);
    ok(/Ann/.test(await head(p)) && await reads(p, 'ann') === 0, 'no record, reloaded the same day: no second read');
    await p.close();
  }
  // a line about working today: only when this device holds today's plan with her on it
  {
    const lines = [{ k: 'today', t: TODAY, onToday: true }, { k: 'there', t: THERE }];
    let p = await L.open(b, '#/', { who: 'ann', width: 390, extra: extra({ lines }), wait: 1600 });
    await said(p, THERE);
    ok(await head(p) === THERE, 'no plan for today: the line about today is skipped for the next one (' + await head(p) + ')');
    await p.close();
    p = await L.open(b, '#/', { who: 'ann', width: 390, extra: extra({ lines, plan: true }), wait: 1600 });
    await said(p, TODAY);
    ok(await head(p) === TODAY, 'on today\'s plan: the line about today (' + await head(p) + ')');
    await p.close();
  }
  // the night job's words are shown as words, never as page code
  {
    const lines = [{ k: 'there', t: '<img src=x onerror="window.__cheerX=1">Big night' }];
    const p = await L.open(b, '#/', { who: 'ann', width: 390, extra: extra({ lines }), wait: 1600 });
    await said(p, lines[0].t);
    ok(await head(p) === lines[0].t && !(await p.$('#rtitle img')) && !(await p.evaluate(() => window.__cheerX)), 'a line with page code in it shows as plain words');
    await p.close();
  }
  // Bo on the same kind of screen: his own line
  {
    const p = await L.open(b, '#/', { who: 'bo', width: 390, extra: extra(), wait: 1600 });
    await said(p, BO);
    ok(await head(p) === BO && await reads(p, 'ann') === 0, 'Bo sees his own line and never reads Ann\'s');
    await p.close();
  }
  // the head chef: Not right? Change, to the covers card
  {
    const ex = extra();
    ex[path('cheer', 'head')] = { v: 1, day: today, at: L.NOW, lines: [{ k: 'there', t: THERE }] };
    const p = await L.open(b, '#/', { who: 'head', admin: true, adminPage: '', width: 390, extra: ex, wait: 1600 });
    await said(p, THERE);
    const fix = await p.evaluate(() => { const a = document.querySelector('.hm-cheer-fix a'); return a ? a.getAttribute('href') + '|' + a.closest('p').textContent : ''; });
    ok(fix === '#/chef|Not right? Change', 'head chef: Not right? Change under the line, to the covers card (' + fix + ')');
    await p.close();
  }
  await b.close();
  L.report(R, 'covers-home');
})();
