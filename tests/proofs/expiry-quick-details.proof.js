// Proof (2 Jan 2027): a tub's usual details in one tap, and Undo. Made-up tubs only.
// cd tests && npm run prove -- expiry-quick-details
module.exports = {
  title: 'One tap fills in a tub\'s details, and Undo takes it back',
  asked: '"Yes, assume a usual storage spot and let us confirm it" and "Yes, add an Undo" (the head chef)',
  async run(P) {
    const { L, b } = P, K = require('../expiry-kitchen');
    const act = n => '[data-p="px-' + n + '"]', on = (n, t) => act(n) + '[data-id="' + t.id + '"]';
    const bare = (id, name, category, ago) => K.tub(id, name, 'Pans', category, ago, { storage: 'unknown', made: '' });
    const words = d => new Date(d + 'T12:00:00+10:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Australia/Brisbane' });
    const text = (p, s) => p.evaluate(q => (document.querySelector(q) || {}).innerText || '', s);
    const tap = (p, s) => p.evaluate(q => { const e = document.querySelector(q); if (e) e.click(); }, s);
    const stored = (p, t) => p.evaluate(k => __fake.dump()[k], t.key);
    const pans = async (p, t) => {
      await tap(p, '.ks-b[data-v="pans"]'); await tap(p, '[data-p="tab"][data-v="Pans"]'); await L.settle(p, 900);
      await p.evaluate(() => { const d = document.querySelector('details.px-expiry[data-section="Pans"]'); if (d && !d.open) d.querySelector('summary').click(); });
      await L.settle(p, 400);
      await show(p, t);
    };
    const show = async (p, t) => {
      await p.evaluate(() => document.querySelectorAll('.px-group:not([open]) > summary').forEach(e => e.click())); await L.settle(p, 300);
      await p.evaluate(s => { const e = document.querySelector(s); if (e && e.getAttribute('aria-expanded') !== 'true') e.click(); }, on('batch', t)); await L.settle(p, 700);
    };
    const pause = p => p.evaluate(() => new Promise(r => setTimeout(r, 700))); // real time: a thumb takes longer than the double tap guard
    for (const [name, width, height] of [['phone', 390, 844], ['tablet', 768, 1024]]) {
      const at = ', on a ' + name, soup = bare('soup', 'Pumpkin soup', 'Soups', 0), rice = bare('rice', 'Cooked rice', 'Cooked rice and pasta', 1), raw = bare('raw', 'Raw chicken pieces', 'Fresh chicken or turkey pieces', 0);
      const p = await L.open(b, '#/prep', { who: 'head', extra: K.kitchen([soup, rice, raw]), wait: 1500, width, height });
      const line = 'Soups. Fridge, made today. Last day ' + words(K.day(2));
      await P.step('Pumpkin soup was ticked today and has no details yet' + at, p, () => pans(p, soup));
      await P.check('One button says what it saves and the last day: "' + line + '"' + at, async () => await text(p, act('usual')) === line);
      await P.check('Something different is beside it' + at, async () => await text(p, on('label', soup)) === 'Something different');
      await P.step('They tap it once' + at, p, async () => { await p.locator(act('usual')).click({ timeout: 3000 }); await L.settle(p, 900); await pause(p); });
      await P.check('The tub is saved as Fridge, made today' + at, async () => { const d = await stored(p, soup); return d.storage === 'fridge' && d.made === K.day(0); });
      await P.check('The message offers Undo' + at, async () => /^Label saved for Tub[\s\S]*Undo$/.test((await text(p, '.px-receipt')).trim()));
      await P.step('Wrong tub: they tap Undo' + at, p, async () => { await p.locator(act('undo')).click({ timeout: 3000 }); await L.settle(p, 900); await pause(p); });
      await P.check('The tub is back as it was' + at, async () => { const d = await stored(p, soup); return d.storage === 'unknown' && d.made === '' && d.lastOp === 'undoLabel'; });
      await P.step('Cooked rice was ticked yesterday: the button names that day' + at, p, () => show(p, rice));
      await P.check('It says made ' + words(K.day(-1)) + at, async () => await text(p, act('usual')) === 'Cooked rice and pasta. Fridge, made ' + words(K.day(-1)) + '. Last day ' + words(K.day(1)));
      await P.step('Raw chicken: the book does not guess' + at, p, () => show(p, raw));
      await P.check('Raw chicken keeps Fill in label and has no quick button' + at, async () => await text(p, on('label', raw)) === 'Fill in label' && !await text(p, act('usual')));
      await P.check('Nothing scrolls sideways' + at, async () => !await L.overflow(p));
      await p.context().close();
    }
  }
};
