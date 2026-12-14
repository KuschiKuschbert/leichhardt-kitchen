// scripts/fold-recipes.mjs folds the head chef's recipe changes from a Backup into js/data.js (28 Oct 2026).
// Pure node, no browser. Works on a copy of the real js/data.js and js/overlay.js with a stand-in Backup.
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), cp = require('child_process');
const R = [], ok = (c, m) => R.push((c ? 'PASS ' : 'FAIL ') + m);
const root = path.resolve(__dirname, '..');
const clone = x => JSON.parse(JSON.stringify(x));

function repoCopy() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fold-'));
  fs.mkdirSync(path.join(d, 'js')); fs.mkdirSync(path.join(d, 'scripts'));
  ['js/data.js', 'js/overlay.js', 'scripts/fold-recipes.mjs'].forEach(f => fs.copyFileSync(path.join(root, f), path.join(d, f)));
  // the checks start from a file with no newer card lists (bookCards), whatever the real js/data.js holds tonight: the
  // fold writes them, so a real file with lists would make "nothing changes" take them out (15 Dec 2026)
  const f = path.join(d, 'js/data.js');
  fs.writeFileSync(f, noLists(fs.readFileSync(f, 'utf8')));
  return d;
}
// js/data.js without its bookCards block (the lines from '  bookCards: {' to the next '  },')
function noLists(t) {
  const L = t.split('\n'), i = L.indexOf('  bookCards: {');
  if (i < 0) return t;
  const j = L.indexOf('  },', i);
  return L.slice(0, i).concat(L.slice(j + 1)).join('\n');
}
// js/overlay.js on the real js/data.js, for its tidy()
function loadOverlay() {
  const ctx = { console: { warn() {}, log() {}, error() {} }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } }; ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), ctx); vm.runInContext(fs.readFileSync(path.join(root, 'js/overlay.js'), 'utf8'), ctx);
  return ctx.LK_RX;
}
function loadData(file) {
  const ctx = { console, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } }; ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  return ctx.LK_DATA;
}
const writeTmp = t => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fold-t-')), 'data.js'); fs.writeFileSync(f, t); return f; };
// the text of one recipe's block, to compare the ones that must not change
const blockOf = (text, id) => {
  const L = text.split('\n'), i = L.findIndex((l, n) => l.indexOf("      id: '" + id + "',") === 0 && L[n - 1] === '    {');
  let j = i + 1; while (L[j] !== '    }' && L[j] !== '    },') j++;
  return L.slice(i - 1, j + 1).join('\n');
};
// no recipe or menu changed in the file (the book card lists may still change, 14 Dec 2026)
const noRecipe = res => !res.report.changed.length && !res.report.added.length && !res.report.menu;
const rec = (id, r, x) => Object.assign({ id, r, v: 1, upd: 1, by: '', src: 'book', base: '', removed: false, off: false }, x || {});

(async () => {
  const { fold, summary } = await import(path.join(root, 'scripts/fold-recipes.mjs'));
  const repo = repoCopy(), dataFile = path.join(repo, 'js/data.js'), text = fs.readFileSync(dataFile, 'utf8');
  const D = loadData(dataFile), by = id => clone(D.recipes.filter(r => r.id === id)[0]);
  const withQty = D.recipes.filter(r => r.ingredients.some(i => i.q === '[Qty]'))[0];
  const withArt = D.recipes.filter(r => r.art && r.pins && r.pins.length && !/^@/.test(r.art))[0];
  const other = D.recipes.filter(r => r.id !== withQty.id && r.id !== withArt.id).map(r => r.id);

  // nothing in the Backup: nothing changes
  let res = fold(repo, { recipes: [], book: [] });
  ok(!res.changedAny && res.text === text, 'no changes in the Backup: js/data.js is left exactly as it is');

  // a recipe the head chef changed: the [Qty] filled in and a step added
  const a = by(withQty.id);
  a.ingredients.forEach(i => { if (i.q === '[Qty]') i.q = '123 g'; });
  a.sections = (a.sections || []).concat([{ title: 'Added in the book', steps: ["Check the chef's note.", 'Second step.'] }]);
  res = fold(repo, { recipes: [rec(a.id, a)], book: [{ id: 'index', r: { [a.id]: 1 } }] });
  fs.writeFileSync(path.join(repo, 'out.js'), res.text);
  let got = loadData(path.join(repo, 'out.js')), g = got.recipes.filter(r => r.id === a.id)[0];
  ok(res.changedAny && res.report.changed.join() === a.id && res.report.added.length === 0, 'a changed recipe is folded (' + a.id + ')');
  ok(g.ingredients.some(i => i.q === '123 g') && !g.ingredients.some(i => i.q === '[Qty]') && g.sections.some(s => s.title === 'Added in the book' && s.steps[0] === "Check the chef's note."), 'its new amount and step read back from js/data.js');
  ok(other.every(id => blockOf(res.text, id) === blockOf(text, id)), 'every other recipe is byte for byte what it was');
  ok(got.recipes.length === D.recipes.length && JSON.stringify(got.menuOrder) === JSON.stringify(D.menuOrder), 'the recipe count and the guest menu are unchanged');
  ok(res.text.split('\n').filter((l, n, all) => l !== text.split('\n')[n]).length > 0 && /updated: '/.test(res.text), 'the file changed');

  // run again on the folded file: nothing left to fold
  fs.copyFileSync(path.join(repo, 'out.js'), dataFile);
  res = fold(repo, { recipes: [rec(a.id, a)], book: [{ id: 'index', r: { [a.id]: 1 } }] });
  ok(!res.changedAny && res.report.same >= 1, 'folding the same Backup again changes nothing');
  fs.writeFileSync(dataFile, text);

  // a new recipe made in the book, put on the menu; one with a drawing made in the book
  const n = { id: 'test-new', no: '99', kind: 'main', forLine: 'Plate', name: "Fish 'n' Test", yield: 'Per plate.', ingredients: [{ q: '1', name: 'Bun', tags: ['Gluten'] }], pins: [], sections: [{ title: 'Cook', steps: ['Do it.'] }] };
  const n2 = Object.assign(clone(n), { id: 'test-drawn', name: 'Drawn Test', art: '@d-1', pins: [{ label: 'Bun', x: 40, y: 50, ing: 'Bun' }] });
  const menu = D.menuOrder.map(s => ({ title: s.title, ids: s.ids.slice() }));
  menu[0].ids.push('test-new');
  res = fold(repo, { recipes: [rec(n.id, n, { src: 'new' }), rec(n2.id, n2, { src: 'new' })], book: [{ id: 'index', r: { [n.id]: 1, [n2.id]: 1 }, menu }] });
  fs.writeFileSync(path.join(repo, 'out.js'), res.text); got = loadData(path.join(repo, 'out.js'));
  const gn = got.recipes.filter(r => r.id === 'test-new')[0], gd = got.recipes.filter(r => r.id === 'test-drawn')[0];
  ok(res.report.added.sort().join() === 'test-drawn,test-new' && got.recipes.length === D.recipes.length + 2, 'new recipes are added to the end of the list');
  ok(gn && gn.name === "Fish 'n' Test" && gn.sections[0].steps[0] === 'Do it.', 'a name with an apostrophe reads back');
  ok(gd && !gd.art && !gd.pins.length && res.report.newBookDrawing.join() === 'test-drawn', 'a new recipe with a book drawing comes in with no drawing and no Pass labels, and is listed');
  ok(got.menuOrder[0].ids.indexOf('test-new') >= 0 && res.report.menu, 'the guest menu order is folded');
  // the last recipe in the file gets a comma when more come after it
  const bare = b => b.replace(/\}, ?$/, '}');
  ok(D.recipes.every(r => bare(blockOf(res.text, r.id)) === bare(blockOf(text, r.id))), 'recipes already in the file are untouched');

  // a recipe in the file that now has a drawing made in the book: the file keeps its drawing and its Pass labels
  const d = by(withArt.id); d.art = '@d-2'; d.pins = [{ label: 'New label', x: 1, y: 2, ing: 'X' }]; d.yield = 'Changed in the book.';
  res = fold(repo, { recipes: [rec(d.id, d)], book: [{ id: 'index', r: { [d.id]: 1 } }] });
  fs.writeFileSync(path.join(repo, 'out.js'), res.text); got = loadData(path.join(repo, 'out.js')); g = got.recipes.filter(r => r.id === d.id)[0];
  ok(g.yield === 'Changed in the book.' && g.art === withArt.art && JSON.stringify(g.pins) === JSON.stringify(withArt.pins) && res.report.bookDrawing.join() === d.id, 'a book drawing stays in the book: the words fold, the file keeps its drawing and Pass labels (' + d.id + ')');

  // hidden, sent back to the file's copy, and not a recipe: all left alone and listed
  const h = by(other[0]), o = by(other[1]), bad = by(other[2]); bad.name = '';
  res = fold(repo, { recipes: [rec(h.id, h, { removed: true }), rec(o.id, Object.assign(o, { name: 'Different' }), { off: true }), rec(bad.id, bad)], book: [{ id: 'index', r: { [h.id]: 1, [o.id]: 1, [bad.id]: 1 } }] });
  ok(!res.changedAny && res.text === text, 'hidden, sent back and broken recipes change nothing');
  ok(res.report.hidden.join() === h.id && res.report.off.join() === o.id && res.report.notRecipe.join() === bad.id, 'and each is listed in the report');

  // The newer change wins (owner, 14 Dec 2026). The nightly fold of 14 Dec would have put the 12 L sauces back to 5 L,
  // the five new cards back on numbers other cards have, and the rissoles' mash step out: the head chef's copies were
  // older than the file's changes of 13 Dec. Before this the head chef's copy always won.
  const { fileHistory } = await import(path.join(root, 'scripts/fold-recipes.mjs'));
  const c = by(other[3]); c.yield = 'Head chef copy.';
  const one = (r, x, lc) => fold(repo, { recipes: [rec(r.id, r, x)], book: [{ id: 'index', r: { [r.id]: 1 } }] }, lc === undefined ? {} : { lastChange: lc });
  // the file changed the recipe after the copy was saved: the file keeps its newer copy
  res = one(c, { base: 'deadbeef', upd: 1000 }, () => 5000);
  ok(noRecipe(res) && blockOf(res.text, c.id) === blockOf(text, c.id) && (res.report.fileNewer || []).join() === c.id && !res.report.changed.length, 'a copy older than the file\'s change is not folded: the file keeps its newer copy (' + c.id + ')');
  ok(/the file's newer copy stays/.test(summary(res.report)) && /Waiting for the head chef's choice/.test(summary(res.report)) && !/Go back to the book file's copy/.test(summary(res.report)), 'the report says the file kept it and that the card waits for the head chef\'s choice');
  // a copy made as a new recipe (no base) that the file has changed since: the file keeps it (the renumbered cards)
  res = one(c, { src: 'new', upd: 1000 }, () => 5000);
  ok(noRecipe(res) && (res.report.fileNewer || []).join() === c.id, 'a new-recipe copy older than the file\'s change is not folded either');
  // saved in the book after the file last changed it: folded, and listed to check when made from an older file
  res = one(c, { base: 'deadbeef', upd: 9000 }, () => 5000);
  ok(res.report.changed.join() === c.id && res.report.conflicts.join() === c.id && !(res.report.fileNewer || []).length, 'a copy saved after the file\'s change is folded, and listed to check when made from an older file');
  ok(/Changed in the book and folded: 1/.test(summary(res.report)) && /check these/.test(summary(res.report)), 'the report says so in plain words');
  res = one(c, { upd: 9000 }, () => 5000);
  ok(res.report.changed.join() === c.id && !res.report.conflicts.length, 'a newer copy made from the current file is folded with nothing to check');
  // no history to go by: a copy made from an older file stays out, any other is folded
  res = one(c, { base: 'deadbeef', upd: 9000 }, () => null);
  ok(noRecipe(res) && (res.report.fileNewer || []).join() === c.id, 'with no history, a copy made from an older file is not folded');
  res = one(c, { upd: 9000 }, null);
  ok(res.report.changed.join() === c.id, 'with no history, a copy with no sign of an older file is folded');
  // a recipe new to the file never waits for the history
  res = fold(repo, { recipes: [rec('test-only-new', { id: 'test-only-new', no: '98', kind: 'batch', forLine: 'Batch', name: 'Only New', yield: 'x', ingredients: [{ q: '1', name: 'Salt', none: true }], sections: [] }, { src: 'new', upd: 1 })], book: [{ id: 'index', r: { 'test-only-new': 1 } }] }, { lastChange: (id, upd) => upd - 1 });
  ok(res.report.added.join() === 'test-only-new', 'a recipe the file never had is added');
  res = fold(repo, { recipes: [rec('test-only-new', { id: 'test-only-new', no: '98', kind: 'batch', forLine: 'Batch', name: 'Only New', yield: 'x', ingredients: [{ q: '1', name: 'Salt', none: true }], sections: [] }, { src: 'new', upd: 1000 })], book: [{ id: 'index', r: { 'test-only-new': 1 } }] }, { lastChange: () => 5000 });
  ok(!res.changedAny && !res.report.added.length && (res.report.takenOut || []).join() === 'test-only-new' && /Taken out of js\/data\.js/.test(summary(res.report)), 'a recipe taken out of the file after the copy was saved stays out, and is listed');

  // the history itself: when js/data.js last changed each recipe, from git
  ok(typeof fileHistory === 'function', 'the fold reads js/data.js\'s history');
  if (typeof fileHistory === 'function') {
    const g = fs.mkdtempSync(path.join(os.tmpdir(), 'fold-git-'));
    const gx = (args, t) => cp.execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', '-c', 'init.defaultBranch=main'].concat(args), { cwd: g, encoding: 'utf8', env: Object.assign({}, process.env, t ? { GIT_COMMITTER_DATE: t + ' +0000', GIT_AUTHOR_DATE: t + ' +0000' } : {}) });
    const file = (x, y, quoted) => 'window.LK_DATA = {\n  recipes: [\n    ' + (quoted ? '{ "id": "x", "yield": "' + x + '" }' : "{ id: 'x', yield: '" + x + "' }") + ",\n    { id: 'y', yield: '" + y + "' }\n  ]\n};\n";
    const put = (txt, t) => { fs.writeFileSync(path.join(g, 'js/data.js'), txt); gx(['add', '-A']); gx(['commit', '-q', '-m', 'c'], t); };
    gx(['init', '-q']); fs.mkdirSync(path.join(g, 'js'));
    const T = s => Date.parse(s);
    put(file('x1', 'y1'), '2026-12-01T00:00:00');
    put(file('x2', 'y1'), '2026-12-10T00:00:00');
    put(file('x2', 'y1', true), '2026-12-12T00:00:00');   // a change of quote style only
    put(file('x2', 'y1', true).replace("yield: 'y1' }", "yield: 'y1', none: true }"), '2026-12-12T06:00:00');   // the checks stamped only
    let lc = fileHistory(g);
    ok(typeof lc === 'function', 'the history is read from git');
    ok(lc('x', T('2026-12-05T00:00:00Z')) === T('2026-12-10T00:00:00Z'), 'a recipe changed after the copy was saved: the time of that change');
    ok(lc('x', T('2026-12-11T00:00:00Z')) < T('2026-12-11T00:00:00Z'), 'a change of layout or quote style alone does not count');
    ok(lc('y', T('2026-12-05T00:00:00Z')) < T('2026-12-05T00:00:00Z'), 'a recipe not changed since the copy was saved: a time before it');
    ok(lc('y', T('2026-11-01T00:00:00Z')) === T('2026-12-01T00:00:00Z'), 'a recipe the same since the first commit: the first commit');
    ok(lc('z', T('2026-12-05T00:00:00Z')) < T('2026-12-05T00:00:00Z'), 'a recipe the file never had does not stop the walk');
    ok(lc('y', T('2026-12-11T00:00:00Z')) < T('2026-12-11T00:00:00Z'), 'stamping the checks (none) is not a change, as for the book\'s fingerprint');
    fs.writeFileSync(path.join(g, 'js/data.js'), file('x3', 'y1'));
    ok(fileHistory(g)('x', T('2026-12-20T00:00:00Z')) === Infinity, 'a change not committed yet counts as the newest');
    gx(['checkout', '-q', '--', 'js/data.js']);
    // a fold's own merge is the book's change: a head chef save between the fold and its merge still folds next night
    const foldMsg = (extra) => 'The recipe file takes in 1 recipe the head chef changed in the book (#9)\n\n* The recipe file takes in 1 recipe the head chef changed in the book\n\nFrom last night\'s backup.\n\nFolded-by: recipe-fold workflow\n' + (extra || '');
    fs.writeFileSync(path.join(g, 'js/data.js'), file('x2', 'y2', true)); gx(['add', '-A']); gx(['commit', '-q', '-m', foldMsg('\n* Merge remote-tracking branch origin/main\n')], '2026-12-14T02:00:00');
    lc = fileHistory(g);
    ok(lc('y', T('2026-12-14T01:00:00Z')) < T('2026-12-14T01:00:00Z'), 'a fold\'s own merge (with merges of main in it) does not count as the file\'s change');
    fs.writeFileSync(path.join(g, 'js/data.js'), file('x2', 'y3', true)); gx(['add', '-A']); gx(['commit', '-q', '-m', foldMsg('\n* Owner: y is 12 L\n')], '2026-12-14T03:00:00');
    ok(fileHistory(g)('y', T('2026-12-14T02:30:00Z')) === T('2026-12-14T03:00:00Z'), 'a fold someone added their own commit to counts as the file\'s change');
    const { onlyFold } = await import(path.join(root, 'scripts/fold-recipes.mjs'));
    ok(onlyFold(foldMsg()) && onlyFold('x\n\nFolded-by: recipe-fold workflow') && !onlyFold('x') && !onlyFold(foldMsg('* Recipe fold: keep the file\'s newer version\n')), 'a fold commit is told by its mark, and only when nothing but the fold and merges of main is in it');
    // a recipe taken out of the file after the copy was saved
    fs.writeFileSync(path.join(g, 'js/data.js'), "window.LK_DATA = {\n  recipes: [\n    { id: 'x', yield: 'x2' }\n  ]\n};\n"); gx(['add', '-A']); gx(['commit', '-q', '-m', 'y goes'], '2026-12-15T00:00:00');
    ok(fileHistory(g)('y', T('2026-12-14T12:00:00Z')) === T('2026-12-15T00:00:00Z'), 'a recipe taken out after the copy was saved: the time it went');
    ok(fileHistory(g)('never', T('2026-12-14T12:00:00Z')) < T('2026-12-14T12:00:00Z'), 'a recipe the file never had: a time before the copy');
    const sh = g + '-shallow';
    cp.execFileSync('git', ['clone', '-q', '--depth=1', 'file://' + g, sh]);
    ok(fileHistory(sh)('y', T('2026-11-01T00:00:00Z')) === null, 'a shallow clone that ends before the answer says it cannot tell');
    ok(fileHistory(path.join(g, 'nope')) === null, 'no git: no history');
    fs.rmSync(g, { recursive: true, force: true }); fs.rmSync(sh, { recursive: true, force: true });
  }

  // the check before writing: a recipe that cannot be written back is refused, nothing is returned
  const weird = by(other[4]); weird.ingredients[0].name = 'Back\\slash "quote" \'apostrophe\'';
  res = fold(repo, { recipes: [rec(weird.id, weird)], book: [{ id: 'index', r: { [weird.id]: 1 } }] });
  fs.writeFileSync(path.join(repo, 'out.js'), res.text); got = loadData(path.join(repo, 'out.js'));
  ok(got.recipes.filter(r => r.id === weird.id)[0].ingredients[0].name === weird.ingredients[0].name, 'quotes and a backslash in a name read back as typed');

  // a recipe written in quoted style ("id": "...", like the smoker batches): it is found, folded and reads back
  // (12 Dec 2026: the nightly fold stopped with "Could not find the block for house-bbq-sauce")
  const qm = /^ {6}"id": "([^"]+)",$/m.exec(text);
  ok(!!qm, 'js/data.js has a recipe written in quoted style to test with');
  if (qm) {
    const qd = by(qm[1]); qd.yield = 'Quoted style, changed in the book.';
    res = fold(repo, { recipes: [rec(qd.id, qd)], book: [{ id: 'index', r: { [qd.id]: 1 } }] });
    fs.writeFileSync(path.join(repo, 'out.js'), res.text); got = loadData(path.join(repo, 'out.js'));
    ok(res.report.changed.join() === qd.id && got.recipes.filter(r => r.id === qd.id)[0].yield === qd.yield && got.recipes.length === D.recipes.length, 'a recipe in quoted style is folded and reads back (' + qd.id + ')');
    ok(other.filter(id => id !== qd.id && text.indexOf("      id: '" + id + "',") >= 0).every(id => blockOf(res.text, id) === blockOf(text, id)), 'and every other recipe is byte for byte what it was');
  }

  // allergen marks the file has and the book copy has not are kept (head chef, 12 Dec 2026): the book copies made
  // before 19 Nov dropped marks like milk on mash, and the fold wrote them out of js/data.js
  const mk = D.recipes.filter(r => !/"id"/.test(blockOf(text, r.id)) && r.ingredients.filter(i => i.tags && i.tags.length && !i.link).length >= 2 &&
    r.ingredients.some(i => i.none === true && !i.link) && r.pins && r.pins.some(p => p.tags && p.tags.length))[0];
  ok(!!mk, 'js/data.js has a recipe with allergen marks to test with');
  if (mk) {
    const m = by(mk.id), tagged = m.ingredients.filter(i => i.tags && i.tags.length && !i.link), plain = m.ingredients.filter(i => i.none === true && !i.link)[0];
    const pin = m.pins.filter(p => p.tags && p.tags.length)[0], own = tagged[1];
    // only the marks dropped: nothing to fold
    const bare = clone(m); bare.ingredients.forEach(i => { if (i.tags && i.tags.length) delete i.tags; if (i.none === true) i.none = false; }); bare.pins.forEach(p => { if (p.tags && p.tags.length) delete p.tags; });
    res = fold(repo, { recipes: [rec(m.id, bare)], book: [{ id: 'index', r: { [m.id]: 1 } }] });
    ok(noRecipe(res) && blockOf(res.text, m.id) === blockOf(text, m.id) && res.report.same >= 1, 'a book copy that only lacks the file\'s allergen marks changes no recipe (' + m.id + ')');
    ok(JSON.stringify(loadData(writeTmp(res.text)).bookCards.taken[m.id]) === '[1,1,0]', 'and the card is taken, so every phone shows the file\'s marks, not the copy without them');
    // marks dropped, one line marked its own way in the book, a new line with no marks and a changed yield
    const b = clone(m);
    b.yield = 'Changed in the book, marks dropped.';
    b.ingredients[m.ingredients.indexOf(tagged[0])].tags = [];
    b.ingredients[m.ingredients.indexOf(own)].tags = ['Sesame'];
    delete b.ingredients[m.ingredients.indexOf(plain)].tags; b.ingredients[m.ingredients.indexOf(plain)].none = false;
    delete b.pins[m.pins.indexOf(pin)].tags;
    b.ingredients.push({ q: '5 g', name: 'Added in the book, not checked', none: false });
    res = fold(repo, { recipes: [rec(m.id, b)], book: [{ id: 'index', r: { [m.id]: 1 } }] });
    fs.writeFileSync(path.join(repo, 'out.js'), res.text); got = loadData(path.join(repo, 'out.js'));
    const gm = got.recipes.filter(r => r.id === m.id)[0], line = n => gm.ingredients.filter(i => i.name === n)[0];
    ok(gm.yield === b.yield && JSON.stringify(line(tagged[0].name).tags) === JSON.stringify(tagged[0].tags), 'a line the book left unmarked keeps its allergens from js/data.js (' + tagged[0].name + ')');
    ok(line(plain.name).none === true, 'a plain line keeps No allergens from js/data.js (' + plain.name + ')');
    ok(JSON.stringify(gm.pins.filter(p => p.label === pin.label)[0].tags) === JSON.stringify(pin.tags), 'a Pass label keeps its allergens (' + pin.label + ')');
    ok(JSON.stringify(line(own.name).tags) === '["Sesame"]', 'a line the book marked itself keeps the book\'s marks');
    const nb = line('Added in the book, not checked');
    ok(nb && !(nb.tags && nb.tags.length) && nb.none !== true, 'a new book line is not marked for it');
    ok((res.report.marksKept || []).join() === m.id && /Allergen marks kept/.test(summary(res.report)), 'the report lists the recipe');
    ok(other.filter(id => id !== m.id && text.indexOf("      id: '" + id + "',") >= 0).every(id => blockOf(res.text, id) === blockOf(text, id)), 'and every other recipe is byte for byte what it was');
  }

  // The book card lists (owner, 14 Dec 2026, docs/recipe-newer-card-options/brief.md): the fold writes into js/data.js which
  // head chef copies the card holds (taken: every phone shows the file's card) and which wait for his choice (waiting).
  {
    const lists = t => { const d = loadData(writeTmp(t)); return JSON.parse(JSON.stringify(d.bookCards || { taken: {}, waiting: {} })); };
    const ids = other.slice(10, 16), [p1, p2, p3, p4, p5, p6] = ids.map(by);
    p1.yield = 'Folded tonight.';
    const drawn = clone(p5); drawn.art = '@d-book';
    const B = (docs) => ({ recipes: docs, book: [{ id: 'index', r: docs.reduce((o, d) => { o[d.id] = d.v; return o; }, {}) }] });
    res = fold(repo, B([rec(p1.id, p1, { v: 3, upd: 9000 }), rec(p2.id, p2, { v: 2, upd: 9000 }), rec(p3.id, p3, { v: 4, upd: 9000, removed: true }), rec(p4.id, p4, { v: 5, upd: 9000, off: true }), rec(p5.id, drawn, { v: 6, upd: 9000 })]), { lastChange: () => 5000, held: null });
    let L1 = lists(res.text);
    ok(JSON.stringify(L1.taken[p1.id]) === '[3,9000,0]' && JSON.stringify(L1.taken[p2.id]) === '[2,9000,0]', 'a copy folded tonight and a copy already the same as the file are taken');
    ok(!L1.taken[p3.id] && !L1.taken[p4.id] && !L1.taken[p5.id] && !Object.keys(L1.waiting).length, 'a hidden copy, one sent back and one with a drawing made in the book are in neither list');
    ok(res.changedAny && res.report.lists && res.text.indexOf('  bookCards: {') >= 0 && res.text.indexOf('  bookCards: {') < res.text.indexOf('  menuOrder: ['), 'the lists are written into js/data.js, before the menu');
    // the second night: nothing new, nothing written
    fs.writeFileSync(dataFile, res.text);
    let res2 = fold(repo, B([rec(p1.id, p1, { v: 3, upd: 9000 }), rec(p2.id, p2, { v: 2, upd: 9000 }), rec(p3.id, p3, { v: 4, upd: 9000, removed: true }), rec(p4.id, p4, { v: 5, upd: 9000, off: true }), rec(p5.id, drawn, { v: 6, upd: 9000 })]), { lastChange: () => 5000, held: null });
    ok(!res2.changedAny && !res2.report.lists && res2.text === res.text, 'the second night with nothing new writes nothing');
    // the owner changes a taken card: it stays taken, whatever the history says (none tonight), with when it changed
    const p1b = by(p1.id); p1b.yield = 'Changed by the owner after.';
    fs.writeFileSync(dataFile, res.text.replace(blockOf(res.text, p1.id), blockOf(res.text, p1.id).replace("yield: 'Folded tonight.'", "yield: 'Changed by the owner after.'")));
    res2 = fold(repo, B([rec(p1.id, p1, { v: 3, upd: 9000 })]), { lastChange: () => 12000, held: null });
    let L2 = lists(res2.text);
    ok((res2.report.fileNewer || []).join() === p1.id && JSON.stringify(L2.taken[p1.id]) === '[3,9000,12000]' && !L2.waiting[p1.id], 'a taken copy the owner changed on top stays taken (carried forward, not asked again)');
    // a copy with a drawing made in the book, changed by the owner after: it waits for the head chef (owner, 15 Dec 2026),
    // even when the file held his words, as the newer card has not got his drawing
    const drawnOld = Object.assign(clone(drawn), { yield: 'His older words.' });
    const res4 = fold(repo, B([rec(p5.id, drawnOld, { v: 6, upd: 9000 })]), { lastChange: () => 12000, held: () => true });
    const L4 = lists(res4.text);
    ok(JSON.stringify(L4.waiting[p5.id]) === '[6,9000,12000]' && !L4.taken[p5.id] && noRecipe(res4) && (res4.report.waiting || []).join() === p5.id, 'a copy with a book drawing the owner changed after waits for the head chef, never taken by itself');
    ok(!L2.taken[p2.id] && Object.keys(L2.taken).length === 1, 'a copy no longer in the book leaves the lists');
    fs.writeFileSync(dataFile, text);
    // a copy older than the owner's change: taken only when the file held it after it was saved
    const p6c = clone(p6); p6c.yield = 'His change.';
    res2 = fold(repo, B([rec(p6.id, p6c, { v: 7, upd: 9000 })]), { lastChange: () => 12000, held: () => true });
    L2 = lists(res2.text);
    ok(JSON.stringify(L2.taken[p6.id]) === '[7,9000,12000]' && noRecipe(res2) && (res2.report.taken || []).join() === p6.id, 'held by the file, then changed on top: taken by itself, and the report lists it');
    ok(/Newly showing the newer card by themselves/.test(summary(res2.report)), 'the report says it shows the newer card by itself');
    res2 = fold(repo, B([rec(p6.id, p6c, { v: 7, upd: 9000 })]), { lastChange: () => 12000, held: () => false });
    L2 = lists(res2.text);
    ok(JSON.stringify(L2.waiting[p6.id]) === '[7,9000,12000]' && !L2.taken[p6.id] && noRecipe(res2), 'never held by the file: it waits for the head chef\'s choice, and no recipe changes');
    res2 = fold(repo, B([rec(p6.id, p6c, { v: 7, upd: 9000 })]), { lastChange: () => 12000, held: () => null });
    ok(lists(res2.text).waiting[p6.id] && !lists(res2.text).taken[p6.id], 'when the history cannot say, it waits: never taken on a guess');
    // the head chef chooses: Keep mine (a newer save) is folded and named; Show the newer card (sent back) leaves the lists
    fs.writeFileSync(dataFile, res2.text);
    let res3 = fold(repo, B([rec(p6.id, p6c, { v: 8, upd: 20000 })]), { lastChange: () => 12000, held: () => false });
    ok(res3.report.changed.join() === p6.id && JSON.stringify(lists(res3.text).taken[p6.id]) === '[8,20000,0]' && !lists(res3.text).waiting[p6.id], 'Keep mine: his newer save is folded and taken');
    ok((res3.report.keptOverNewer || []).join() === p6.id && /kept his version over a newer change/.test(summary(res3.report)), 'and the report names it as kept over a newer change');
    res3 = fold(repo, B([rec(p6.id, p6c, { v: 8, upd: 20000, off: true })]), { lastChange: () => 12000, held: () => false });
    ok(noRecipe(res3) && res3.text.indexOf('  bookCards: {') < 0 && res3.changedAny, 'Show the newer card: the copy is sent back, the lists empty and their block taken out of js/data.js');
    fs.writeFileSync(dataFile, text);
  }

  // the held check on a real git history
  {
    const { fileHeld } = await import(path.join(root, 'scripts/fold-recipes.mjs'));
    ok(typeof fileHeld === 'function', 'the fold can ask the history whether the file held a copy');
    if (typeof fileHeld === 'function') {
      const g = fs.mkdtempSync(path.join(os.tmpdir(), 'fold-held-'));
      const gx = (args, t) => cp.execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.com', '-c', 'init.defaultBranch=main'].concat(args), { cwd: g, encoding: 'utf8', env: Object.assign({}, process.env, t ? { GIT_COMMITTER_DATE: t + ' +0000', GIT_AUTHOR_DATE: t + ' +0000' } : {}) });
      fs.mkdirSync(path.join(g, 'js')); gx(['init', '-q']);
      const id = other[20], base = by(id), T = x => Date.parse(x);
      const put = (r, t) => { fs.writeFileSync(path.join(g, 'js/data.js'), text.replace(blockOf(text, id), blockOf(text, id).replace(/^ {6}yield: .*$/m, '      yield: ' + JSON.stringify(r.yield) + ','))); gx(['add', '-A']); gx(['commit', '-q', '-m', 'c'], t); };
      const mine = clone(base); mine.yield = 'Head chef yield.';
      put(base, '2026-12-01T00:00:00');
      put(mine, '2026-12-05T00:00:00');                       // the fold put his copy in
      put(Object.assign(clone(base), { yield: 'Owner yield.' }), '2026-12-10T00:00:00');   // the owner changed it on top
      const h = fileHeld(g, loadOverlay());
      ok(h(id, T('2026-12-03T00:00:00Z'), mine) === true, 'a copy the file held after it was saved, then changed on top: held');
      ok(h(id, T('2026-12-06T00:00:00Z'), mine) === false, 'held only before the copy was saved (a restore of an older version): not held');
      const other2 = clone(base); other2.yield = 'Never in the file.';
      ok(h(id, T('2026-12-03T00:00:00Z'), other2) === false, 'a copy the file never held: not held');
      const marked = clone(mine); (marked.ingredients || []).forEach(i => { if (!i.link && !(i.tags && i.tags.length)) i.none = true; });
      const anyPlain = (base.ingredients || []).some(i => !i.link && !(i.tags && i.tags.length) && i.none !== true);
      ok(!anyPlain || h(id, T('2026-12-03T00:00:00Z'), marked) === false, 'a copy with No allergens marks the file never had: not held, so his marks wait for him');
      fs.rmSync(g, { recursive: true, force: true });
      ok(fileHeld(fs.mkdtempSync(path.join(os.tmpdir(), 'fold-nogit-')), loadOverlay()) === null, 'no git: the history cannot say');
    }
  }

  // the command line: report only by default, --write changes js/data.js
  const backup = path.join(repo, 'backup.json');
  fs.writeFileSync(backup, JSON.stringify({ recipes: [rec(a.id, a)], book: [{ id: 'index', r: { [a.id]: 1 } }], config: { people: [{ name: 'Secret Name' }] } }));
  const run = args => cp.spawnSync(process.execPath, [path.join(repo, 'scripts/fold-recipes.mjs'), ...args], { encoding: 'utf8' });
  let r1 = run([backup]);
  ok(r1.status === 0 && fs.readFileSync(dataFile, 'utf8') === text && /Report only/.test(r1.stdout), 'command line: no --write leaves js/data.js alone');
  ok(!/Secret Name/.test(r1.stdout + r1.stderr), 'command line: nothing but recipe ids and counts is printed');
  r1 = run([backup, '--write']);
  ok(r1.status === 0 && /Written: js\/data.js/.test(r1.stdout) && loadData(dataFile).recipes.filter(r => r.id === a.id)[0].ingredients.some(i => i.q === '123 g'), 'command line: --write changes js/data.js');
  ok(run([]).status === 2 && run([path.join(repo, 'nope.json')]).status === 2, 'command line: no file or an unreadable file stops with a message');

  fs.rmSync(repo, { recursive: true, force: true });
  R.forEach(x => console.log(x));
  const failed = R.filter(x => x.startsWith('FAIL')).length;
  console.log(failed + ' failed of ' + R.length);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); console.log('1 failed of ' + (R.length + 1)); process.exit(1); });
