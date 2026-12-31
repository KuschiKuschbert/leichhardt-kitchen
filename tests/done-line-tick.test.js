// A second phone ticks a prep line another phone already ticked (1 Jan 2027). The rules refuse it, the line is done: no
// failure message, no "Save refused" note. A refused tick on a line that is not done, or whose line cannot be read
// again, still says so. "Cracked eggs" matches the expiry chart, so its tick also writes a batch. Synthetic data only.
const L = require('./lib');
const { R, ok } = L.results();
const key = (...parts) => ['kitchens', L.PIN, ...parts].join('/');
const today = L.ymd(new Date(L.NOW));
const itemKey = key('days', today, 'items', 't1');
const actor = (id, name) => ({ id, name, role: 'staff', active: true, add: true, tick: true, del: false });
const config = { people: [actor('ann', 'Ann'), actor('bo', 'Bo')], staffIds: ['ann', 'bo'], showBadges: true };
const BOX = '.nb-box[data-id="t1"]';
const FAIL = /Not saved|Could not save|Not sure this tick/;

async function tickIt(b, text, shared, how, typed) {
  const p = await L.open(b, '#/prep', { who: 'ann', settings: { shared }, width: 390, height: 844, wait: 1500, extra: {
    [key('config', 'main')]: config,
    [itemKey]: { text, qty: '2', station: 'Larder', recipe: '', addedBy: 'Ann', addedById: 'ann', addedAt: L.NOW - 3600000, done: false, deleted: false, ...(typed ? { expiryPrep: true } : {}) } } });
  await L.waitFor(p, s => !!document.querySelector(s), BOX);
  await p.evaluate(([k, how, at, day]) => {
    window.__health = []; const real = LK_HEALTH.report; LK_HEALTH.report = (n, d) => { window.__health.push(n + ': ' + d); return real(n, d); };
    if (how === 'refused') { __fake.deny = /items\/t1$/; return; }
    if (how === 'fine') return;
    // the other phone's tick: in the server's copy only, so this phone's list still shows the line open
    const d = __fake.dump();
    d[k] = Object.assign({}, d[k], { done: true, doneBy: 'Bo', doneById: 'bo', doneAt: at, preparedBy: 'Bo', preparedById: 'bo', preparedAt: at }, how === 'tracked' ? { expiryId: day + '~t1~' + at } : {});
    if (how === 'unread') __fake.failReads = /items\/t1$/;
    if (how === 'stalled') __fake.stall = /items\/t1$/;
  }, [itemKey, how, L.NOW - 1000, today]);
  const before = await p.evaluate(() => __fake.reads.length);
  await p.locator(BOX).first().click();
  await L.settle(p, 600);
  if (typed) {
    await p.locator('.px-sheet [name="made"]').fill(today);
    // the book draws its own picker over the select, so set it as that picker does
    await p.evaluate(() => { const e = document.querySelector('.px-sheet [name="storage"]'); e.value = 'fridge'; e.dispatchEvent(new Event('change', { bubbles: true })); });
    await p.locator('.px-sheet [type="submit"]').click();
    await L.settle(p, 900);
  }
  if (shared) {
    const chip = '#pt-sheet [data-pt="choose"][data-id="ann"]';
    if (!(await p.$(chip))) await p.locator('#pt-sheet [data-pt="others"]').click();
    await p.locator(chip).click();
    await L.settle(p, 1200);
  } else await L.settle(p, 900);
  if (how === 'stalled') await L.settle(p, 11000);
  const got = await p.evaluate(([n, s]) => ({
    said: [(document.querySelector('.p-toast') || {}).textContent, (document.querySelector('#pt-sheet .p-err') || {}).textContent].filter(Boolean).join(' | '),
    health: window.__health, cancel: !!document.querySelector('#pt-sheet .sheet-x:not([disabled])'), reads: __fake.reads.slice(n), pressed: (document.querySelector(s) || { getAttribute: () => null }).getAttribute('aria-pressed')
  }), [before, BOX]);
  if (typed) got.label = await p.evaluate(() => { const d = document.querySelector('.px-sheet'); return d && { open: true, made: d.querySelector('[name="made"]').value, words: d.querySelector('.px-feedback').textContent }; });
  got.errors = p.errors.join(' | ');
  await p.context().close();
  return got;
}

(async () => {
  const b = await L.start();
  for (const shared of [false, true]) {
    const where = shared ? 'shared screen' : 'own phone';
    for (const text of ['Slice onions', 'Cracked eggs']) for (const how of ['plain', 'tracked']) {
      const tag = where + ', ' + text + ', ' + how + ' duplicate';
      const g = await tickIt(b, text, shared, how);
      ok(!FAIL.test(g.said), tag + ': no failure message (' + g.said + ')');
      ok(!g.health.length, tag + ': no health note (' + g.health.join(', ') + ')');
      ok(!/Ticked Slice|Ticked Cracked/.test(g.said), tag + ': not announced as this phone\'s tick (' + g.said + ')');
      if (shared) ok(/ticked elsewhere|prep line changed/.test(g.said), tag + ': the sheet says the line moved on (' + g.said + ')');
      else ok(g.pressed !== 'false', tag + ': the line is not left open (' + g.pressed + ')');
      ok(g.reads.length === 1 && g.reads[0] === itemKey, tag + ': one read, the line itself (' + g.reads.join(', ') + ')');
      ok(!g.errors, tag + ': no page errors ' + g.errors);
    }
    for (const [text, how] of [['Slice onions', 'refused'], ['Cracked eggs', 'refused'], ['Slice onions', 'unread'], ['Cracked eggs', 'unread'], ['Slice onions', 'stalled']]) {
      const tag = where + ', ' + text + ', ' + how;
      const g = await tickIt(b, text, shared, how);
      // a slow look: by the time it gives up, the shared sheet may have heard the line change and says that instead
      ok(FAIL.test(g.said) || shared && how === 'stalled' && /prep line changed/.test(g.said), tag + ': still says it was not saved (' + g.said + ')');
      if (shared && how === 'stalled') ok(g.cancel, tag + ': the sheet is not stuck, Cancel is on');
      ok(g.health.join() === 'Save refused: prep tick', tag + ': the health note is still sent (' + g.health.join(', ') + ')');
      ok(g.reads.length === 1, tag + ': one look at the line (' + g.reads.join(', ') + ')');
    }
    const g = await tickIt(b, 'Slice onions', shared, 'fine');
    ok(!FAIL.test(g.said) && !g.reads.length, where + ', a tick that saves: no extra read (' + g.reads.join(', ') + ')');
  }
  for (const shared of [false, true]) {
    const tag = (shared ? 'shared screen' : 'own phone') + ', a typed label on a duplicate';
    const g = await tickIt(b, 'Cracked eggs', shared, 'plain', true);
    ok(!g.health.length, tag + ': no health note (' + g.health.join(', ') + ')');
    if (shared) ok(/prep line changed|ticked elsewhere/.test(g.said), tag + ': the sheet says the line moved on (' + g.said + ')');
    else ok(g.label && g.label.open && g.label.made === today && /Not saved/.test(g.label.words), tag + ': the label stays open with what was typed, and says it was not saved (' + JSON.stringify(g.label) + ')');
    ok(!g.errors, tag + ': no page errors ' + g.errors);
  }
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
