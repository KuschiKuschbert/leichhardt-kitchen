// After the nightly fold (3 Dec 2026, docs/recipe-fold.md) the head chef's copy of a recipe says what js/data.js says,
// so LK_RX.sameAsFile() is true and the manage page no longer marks it Book file changed. Pure node: the real
// js/data.js and js/overlay.js in a sandbox, the head chef's copies handed in as the phone takes them from Firestore.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
const root = path.resolve(__dirname, '..');
const clone = x => JSON.parse(JSON.stringify(x));

const store = {};
const ctx = { console: { warn() {}, log() {}, error() {} }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'js/overlay.js'), 'utf8'), ctx);
const X = ctx.LK_RX, file = clone(ctx.LK_DATA.recipes), byId = id => clone(file.find(r => r.id === id));
const pick = f => file.filter(f).map(r => r.id);

ok(typeof X.sameAsFile === 'function', 'LK_RX.sameAsFile is there');
if (typeof X.sameAsFile === 'function') {
  const [a, b, c, d, e, f, g] = pick(r => r.ingredients && r.ingredients.length > 1);
  const withArt = pick(r => typeof r.art === 'string' && r.art && r.pins && r.pins.length)[0];
  const withNone = pick(r => (r.ingredients || []).some(i => i.none === true && !i.link && !(i.tags && i.tags.length)))[0];
  const rec = (r, x) => Object.assign({ r, v: 2, upd: 1, by: 'ann', src: 'book', base: 'abcd1234', removed: false, off: false }, x || {});

  // folded: the copy is the file's recipe, made from an older file (base differs)
  const folded = byId(a);
  // the same recipe with its keys in another order (Firestore does not keep key order)
  const reordered = Object.keys(byId(b)).reverse().reduce((o, k) => { o[k] = byId(b)[k]; return o; }, {});
  // still different from the file
  const changed = Object.assign(byId(c), { name: byId(c).name + ' Deluxe' });
  // a drawing made in the book: the fold keeps the file's drawing and Pass labels
  const drawn = Object.assign(byId(withArt), { art: '@d123', pins: [] });
  // the file's checks carry over: a plain line the file says has no allergens
  const noCheck = byId(withNone); noCheck.ingredients.forEach(i => { if (i.none === true) delete i.none; });
  const docs = [[a, rec(folded)], [b, rec(reordered)], [c, rec(changed)], [withArt, rec(drawn)], [withNone, rec(noCheck)],
    [d, rec(byId(d), { removed: true })], [e, rec(byId(e), { off: true })], [f, rec({ id: f, name: '', kind: 'drink' })], ['made-here', rec({ id: 'made-here', kind: 'side', name: 'Made here', ingredients: [] }, { src: 'new', base: '' })]];
  const idx = { r: {} }; docs.forEach(([id]) => { idx.r[id] = 2; });
  X.take('', idx, docs);

  ok(X.sameAsFile(a) === true && X.fingerprint(a) !== 'abcd1234', 'a folded copy made from an older file is the same as the file');
  ok(X.sameAsFile(b) === true, 'key order does not matter');
  ok(X.sameAsFile(c) === false, 'a copy that still differs is not the same (Book file changed stays)');
  ok(X.sameAsFile(withArt) === true, 'a drawing made in the book counts as the file\'s own drawing and Pass labels (' + withArt + ')');
  ok(X.sameAsFile(withNone) === true, 'the file\'s No allergens checks carry over as the card draws them (' + withNone + ')');
  ok(X.sameAsFile(d) === false && X.sameAsFile(e) === false, 'a hidden copy, or one sent back to the file, is never the same');
  ok(X.sameAsFile(f) === false, 'a copy that does not look like a recipe is not the same');
  ok(X.sameAsFile('made-here') === false && X.sameAsFile(g) === false, 'a recipe made in the book, or one with no copy, is not the same');
  ok(JSON.stringify(ctx.LK_DATA.recipes.find(r => r.id === c)) === JSON.stringify(file.find(r => r.id === c)), 'asking changes nothing in the book');
}

// The round trip: a change the head chef made, folded by scripts/fold-recipes.mjs, then read by a phone on the new file
(async () => {
  const os = require('os'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fold-flag-'));
  fs.mkdirSync(path.join(tmp, 'js')); fs.mkdirSync(path.join(tmp, 'scripts'));
  ['js/data.js', 'js/overlay.js', 'scripts/fold-recipes.mjs'].forEach(f => fs.copyFileSync(path.join(root, f), path.join(tmp, f)));
  const { fold } = await import(path.join(tmp, 'scripts/fold-recipes.mjs'));
  const id = file.find(r => (r.ingredients || []).some(i => i.q === '[Qty]')).id, mine = byId(id);
  mine.ingredients.forEach(i => { if (i.q === '[Qty]') i.q = '123 g'; });
  const doc = { r: mine, v: 3, upd: 1, by: 'ann', src: 'book', base: 'abcd1234', removed: false, off: false };
  // the copy was saved after js/data.js last changed this recipe, so it is folded (the newer change wins, 14 Dec 2026)
  const res = fold(tmp, { recipes: [Object.assign({ id }, doc)], book: [{ id: 'index', r: { [id]: 3 } }] }, { lastChange: () => 0 });
  const phone = (text) => {
    const c = { console: { warn() {}, log() {}, error() {} }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
    c.window = c; vm.createContext(c); vm.runInContext(text, c); vm.runInContext(fs.readFileSync(path.join(root, 'js/overlay.js'), 'utf8'), c);
    c.LK_RX.take('', { r: { [id]: 3 } }, [[id, doc]]);
    return c.LK_RX;
  };
  ok(res.changedAny && phone(res.text).sameAsFile(id) === true, 'after a real fold the phone sees the head chef\'s copy as the same as the file (' + id + ')');
  ok(phone(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8')).sameAsFile(id) === false, 'before the fold the same copy is not');
  fs.rmSync(tmp, { recursive: true, force: true });
  finish();
})().catch(e => { ok(false, 'round trip: ' + (e && e.stack || e)); finish(); });

function finish() {
R.forEach(x => console.log(x));
const failed = R.filter(x => x.startsWith('FAIL')).length;
console.log(failed + ' failed of ' + R.length);
process.exit(failed ? 1 : 0);
}
