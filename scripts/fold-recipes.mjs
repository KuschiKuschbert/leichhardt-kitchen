/*
  Fold the head chef's recipe changes back into js/data.js (28 Oct 2026).

  Recipes the head chef changes or adds in the book live in Firestore and are laid over js/data.js (js/overlay.js);
  phones without the kitchen PIN still show js/data.js. This reads a Backup file (the admin Backup button, or the
  decrypted nightly backup) and writes what the book shows into js/data.js, so the file and the book agree.

    node scripts/fold-recipes.mjs <backup.json>            report only: what would change, nothing is written
    node scripts/fold-recipes.mjs <backup.json> --write    write js/data.js

  How it works: js/data.js and js/overlay.js are loaded in node, the Backup's book/index and recipes go through the
  book's own LK_RX.take and LK_RX.apply, and each recipe that differs from the file is written back in the file's own
  layout. Nothing else in the file is touched. The result is loaded again and checked against what the book shows
  before anything is written; if it does not match, nothing is written.

  Kept as they are, and listed in the report:
  - A drawing made in the book (art, side or diagram set to @<drawing id>) cannot live in js/data.js. The file keeps
    its own drawing, and for a plate the file's Pass labels (they belong to the drawing). A new recipe with a book
    drawing comes in with no drawing and no Pass labels.
  - A recipe hidden in the book stays in the file (the report lists it).
  - A recipe the head chef sent back to the file's copy (off) is not changed.
  - Allergen marks the file has and the head chef's copy has not stay in the file (12 Dec 2026, keepMarks below).
  The newer change wins (owner, 14 Dec 2026). js/data.js's git history says when the file last changed each recipe
  (fileHistory below); the head chef's copy says when it was last saved (upd). A copy saved after the file last changed
  that recipe is folded; a copy older than the file's change is not, so the file is never put back to an older copy
  (13 Dec 2026: the fold would have put the 12 L sauces back to 5 L). The report lists both kinds. Without the history
  (no git, or a shallow clone that does not reach back far enough) a copy made from an older file (its base fingerprint)
  is kept out, and any other is folded.

  The Backup holds the whole kitchen (staff names, pings, minutes): keep it outside the repository and never commit
  it. This script reads only book and recipes from it and prints recipe ids and counts, never the file's other contents.
*/
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HEADER_END = 'yield';
const DEFAULT_ORDER = ['id', 'no', 'kind', 'forLine', 'name', 'short', 'aka', 'avc', 'menu', 'art', 'side', 'diagram', 'yield',
  'ingredients', 'pins', 'sections', 'contains', 'check', 'labelNote', 'tip', 'safety', 'done'];
const LISTED = { ingredients: 1, pins: 1, sections: 1 };   // one element to a line

/* ---------- writing JavaScript in the file's own style ---------- */
function str(s) {
  const esc = t => t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '');
  if (s.indexOf("'") < 0) return "'" + esc(s) + "'";
  if (s.indexOf('"') < 0) return '"' + esc(s) + '"';
  return "'" + esc(s).replace(/'/g, "\\'") + "'";
}
const keyName = k => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : str(k));
function inline(v) {
  if (v === null) return 'null';
  if (typeof v === 'string') return str(v);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (Array.isArray(v)) return '[' + v.map(e => inline(e)).join(', ') + ']';
  const ks = Object.keys(v);
  return ks.length ? '{ ' + ks.map(k => keyName(k) + ': ' + inline(v[k])).join(', ') + ' }' : '{}';
}
export function recipeBlock(r, trailingComma) {
  const keys = Object.keys(r), cut = keys.indexOf(HEADER_END);
  const head = cut < 0 ? keys : keys.slice(0, cut), rest = cut < 0 ? [] : keys.slice(cut);
  const out = ['    {', '      ' + head.map(k => keyName(k) + ': ' + inline(r[k])).join(', ') + (rest.length ? ',' : '')];
  rest.forEach((k, i) => {
    const comma = i < rest.length - 1 ? ',' : '', v = r[k];
    if (LISTED[k] && Array.isArray(v) && v.length) {
      out.push('      ' + k + ': [');
      v.forEach((e, j) => out.push('        ' + inline(e) + (j < v.length - 1 ? ',' : '')));
      out.push('      ]' + comma);
    } else out.push('      ' + keyName(k) + ': ' + inline(v) + comma);
  });
  out.push('    }' + (trailingComma ? ',' : ''));
  return out;
}
function menuLines(menu) {
  return menu.map((sec, i) => '    { title: ' + str(sec.title) + ', ids: ' + inline(sec.ids) + ' }' + (i < menu.length - 1 ? ',' : ''));
}

/* ---------- loading the book's own code ---------- */
function load(repo, dataText, noLists) {
  const store = {};
  const ctx = { console: { warn() {}, log() {}, error() {} }, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(dataText, ctx, { filename: 'data.js' });
  ctx.lists = cardLists(ctx.LK_DATA && ctx.LK_DATA.bookCards);
  if (noLists && ctx.LK_DATA) delete ctx.LK_DATA.bookCards;
  vm.runInContext(fs.readFileSync(path.join(repo, 'js/overlay.js'), 'utf8'), ctx, { filename: 'overlay.js' });
  return ctx;
}
const clone = x => JSON.parse(JSON.stringify(x));
const canon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, n) => { o[n] = x[n]; return o; }, {}) : x));
/* When js/data.js last changed each recipe, from its git history (owner, 14 Dec 2026: the newer change wins).
   Returns lastChange(id, upd): the time in ms of the newest commit that changed that recipe, or a time before upd when
   the recipe has not changed since before upd (the walk stops there), or Infinity when the file in the folder differs
   from the last commit, or null when the history cannot say (no git, a broken old file, or a shallow clone that ends
   first). Recipes are compared as plain objects without the ingredient checks (none), as the book's fingerprint does,
   so a change of layout or quote style, or stamping the checks, is not a change. A fold's own merge (its mark, and no
   other commit in it but merges of main) is the book's change, not the file's, so it does not count either: a head chef
   save made between the fold and its merge is still folded the next night. Each commit's file is read once. */
const FOLD_MARK = 'Folded-by: recipe-fold workflow';
const noChecks = r => JSON.parse(JSON.stringify(r, (k, v) => (k === 'none' ? undefined : v)));
// a commit that is only a fold: the mark, and every other commit squashed into it a merge of main
export function onlyFold(message) {
  const lines = String(message || '').split('\n');
  if (lines.indexOf(FOLD_MARK) < 0) return false;
  const parts = lines.filter(l => /^\* /.test(l));
  return parts.filter(l => !/^\* The recipe file takes in /.test(l) && !/^\* Merge /.test(l)).length === 0;
}
function plainRecipes(text) {
  const ctx = { console: { warn() {}, log() {}, error() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(text, ctx, { filename: 'data.js', timeout: 5000 });
  const m = {};
  ((ctx.LK_DATA && ctx.LK_DATA.recipes) || []).forEach(r => { if (r && typeof r.id === 'string' && !(r.id in m)) m[r.id] = canon(noChecks(r)); });
  return m;
}
export function fileHistory(repo, file) {
  file = file || 'js/data.js';
  const git = args => execFileSync('git', ['-C', repo].concat(args), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  let commits, shallow, now;
  try {
    commits = git(['log', '--format=%x1e%H %ct%n%B', '--', file]).split('\x1e').filter(Boolean).map(e => {
      const nl = e.indexOf('\n'), p = (nl < 0 ? e : e.slice(0, nl)).split(' ');
      return { h: p[0], t: Number(p[1]) * 1000, fold: onlyFold(nl < 0 ? '' : e.slice(nl + 1)) };
    });
    shallow = git(['rev-parse', '--is-shallow-repository']).trim() === 'true';
    now = plainRecipes(fs.readFileSync(path.join(repo, file), 'utf8'));
  } catch (e) { return null; }
  if (!commits.length) return null;
  const cache = new Map();
  const at = h => {
    if (!cache.has(h)) { let m = null; try { m = plainRecipes(git(['show', h + ':' + file])); } catch (e) { m = null; } cache.set(h, m); }
    return cache.get(h);
  };
  return (id, upd) => {
    let prev = now[id], prevT = Infinity, prevFold = false;
    for (const c of commits) {
      const m = at(c.h);
      if (!m) return null;
      if (m[id] !== prev && !prevFold) return prevT;   // changed in the version after this commit (a fold's change is the book's)
      if (c.t < upd) return c.t;                       // no change of the file's own since before the copy was saved
      prev = m[id]; prevT = c.t; prevFold = c.fold;
    }
    if (shallow) return null;
    return prevFold ? -Infinity : prevT;               // the same since the file's first commit
  };
}
/* The book card lists (owner, 14 Dec 2026, docs/recipe-newer-card-options/brief.md). The fold writes into js/data.js
   which head chef copies the card already holds (taken) and which wait for his choice (waiting), each as
   id: [version, saved at (upd), when js/data.js changed the card after it (ms, 0 when the card is his copy)]. Every
   phone (js/overlay.js) shows the file's card for a taken copy and keeps showing a waiting copy until he chooses. */
export function cardLists(v) {
  const out = { taken: {}, waiting: {} };
  ['taken', 'waiting'].forEach(k => {
    const m = v && typeof v === 'object' && v[k] && typeof v[k] === 'object' ? v[k] : {};
    Object.keys(m).sort().forEach(id => {
      const e = m[id];
      if (Array.isArray(e) && e.length >= 2 && e.slice(0, 3).every(n => typeof n === 'number' && isFinite(n))) out[k][id] = [e[0], e[1], e[2] || 0];
    });
  });
  return out;
}
function listLines(lists) {
  const part = k => {
    const ids = Object.keys(lists[k]).sort();
    if (!ids.length) return ['    ' + k + ': {}'];
    return ['    ' + k + ': {'].concat(ids.map((id, i) => '      ' + keyName(id) + ': ' + inline(lists[k][id]) + (i < ids.length - 1 ? ',' : '')), ['    }']);
  };
  const t = part('taken'), w = part('waiting');
  t[t.length - 1] += ',';
  return ['  bookCards: {'].concat(t, w, ['  },']);
}
/* Did js/data.js hold the head chef's copy word for word at some commit made after he saved it (upd)? Then the card's
   later change was made on top of his, and the card can be shown by itself. Each past file is compared as the fold would
   have written the copy into it: the file's allergen marks kept on lines he left unmarked, his own marks (No allergens
   included) kept. Returns true, false, or null when the history cannot say (no git, a broken file, a shallow clone that
   ends before upd). */
export function fileHeld(repo, X, file) {
  file = file || 'js/data.js';
  const git = args => execFileSync('git', ['-C', repo].concat(args), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
  let commits, shallow;
  try {
    commits = git(['log', '--format=%H %ct', '--', file]).split('\n').filter(Boolean).map(l => { const p = l.split(' '); return { h: p[0], t: Number(p[1]) * 1000 }; });
    shallow = git(['rev-parse', '--is-shallow-repository']).trim() === 'true';
  } catch (e) { return null; }
  const cache = new Map();
  const at = h => {
    if (!cache.has(h)) {
      let m = null;
      try {
        const ctx = { console: { warn() {}, log() {}, error() {} } }; ctx.window = ctx; vm.createContext(ctx);
        vm.runInContext(git(['show', h + ':' + file]), ctx, { filename: 'data.js', timeout: 5000 });
        m = {}; ((ctx.LK_DATA && ctx.LK_DATA.recipes) || []).forEach(r => { if (r && typeof r.id === 'string' && !(r.id in m)) m[r.id] = clone(r); });
      } catch (e) { m = null; }
      cache.set(h, m);
    }
    return cache.get(h);
  };
  return (id, upd, mine) => {
    if (!commits.length) return null;
    for (const c of commits) {
      if (c.t < upd) return false;
      const m = at(c.h);
      if (!m) return null;
      const old = m[id];
      if (!old) continue;
      const r = X.tidy(clone(mine), id);
      if (!r) return false;
      keepMarks(r, old);
      Object.keys(r).forEach(k => { if (Array.isArray(r[k]) && !r[k].length && !(k in old)) delete r[k]; });
      const a = X.tidy(clone(old), id), b = X.tidy(r, id);
      if (a && b && canon(a) === canon(b)) return true;
    }
    return shallow ? null : false;
  };
}
const isBook = v => typeof v === 'string' && v.charAt(0) === '@';
/* Allergen marks the file has and the head chef's copy has not (head chef, 12 Dec 2026). A line in the book copy with
   no allergens and no "No allergens" takes the marks of the line with the same name in the same recipe in the file:
   its allergens (tags), or "No allergens" (none: true) on a plain line. A line the book marked itself is left as it is,
   and so is a line the file has not marked either. Ingredients and Pass labels both. r: changed in place. Returns how
   many lines took a mark. */
const nm = i => String((i.name !== undefined ? i.name : i.label) || '').trim().toLowerCase();   // an ingredient's name, a Pass label's label
const marked = i => !!(i && ((Array.isArray(i.tags) && i.tags.length) || (i.none === true && !i.link)));
function keepMarks(r, old) {
  let n = 0;
  ['ingredients', 'pins'].forEach(k => {
    if (!Array.isArray(r[k]) || !Array.isArray(old[k])) return;
    const from = Object.create(null);
    old[k].forEach(i => { if (marked(i) && nm(i) && !(nm(i) in from)) from[nm(i)] = i; });
    r[k].forEach(i => {
      const f = i && !marked(i) && from[nm(i)];
      if (!f) return;
      if (Array.isArray(f.tags) && f.tags.length) { i.tags = clone(f.tags); if (i.none === false) delete i.none; }
      else if (!i.link) { i.none = true; if (Array.isArray(i.tags) && !i.tags.length) delete i.tags; }
      else return;
      n++;
    });
  });
  return n;
}

/* ---------- the fold ---------- */
export function fold(repo, backup, opts) {
  opts = opts || {};
  const dataPath = path.join(repo, 'js/data.js');
  const text = fs.readFileSync(dataPath, 'utf8');
  const ctx = load(repo, text, true), X = ctx.LK_RX, file = clone(ctx.LK_DATA.recipes), fileMenu = clone(ctx.LK_DATA.menuOrder || []);
  const prevLists = ctx.lists;
  const fileById = {}; file.forEach(r => { fileById[r.id] = r; });
  const report = { changed: [], added: [], hidden: [], bookDrawing: [], newBookDrawing: [], conflicts: [], fileNewer: [], takenOut: [], notRecipe: [], off: [], marksKept: [], menu: false, same: 0,
    taken: [], waiting: [], keptOverNewer: [], lists: false };
  const outcome = {};   // what the fold did with each recipe the book shows: same, changed, added, fileNewer, takenOut
  // when the file last changed each recipe (the newer change wins); opts.lastChange stands in for the git history in tests
  const lastChange = opts.lastChange !== undefined ? opts.lastChange : fileHistory(repo);

  const recs = (backup && Array.isArray(backup.recipes) ? backup.recipes : []).filter(d => d && typeof d.id === 'string');
  const index = ((backup && Array.isArray(backup.book) ? backup.book : []).filter(d => d && d.id === 'index')[0]) || { r: {} };
  // the recipes the index lists, as the phone reads them
  const idx = { r: {}, menu: index.menu };
  recs.forEach(d => { idx.r[d.id] = d.v || 0; });
  X.take('', idx, recs.map(d => [d.id, d]));
  X.apply(false);
  const shown = clone(ctx.LK_DATA.recipes), shownMenu = clone(ctx.LK_DATA.menuOrder || []);

  const recById = {}, baseMoved = {};
  recs.forEach(d => {
    recById[d.id] = d;
    if (d.off) report.off.push(d.id);
    else if (d.removed) { if (fileById[d.id]) report.hidden.push(d.id); }
    else if (!X.tidy(d.r, d.id)) report.notRecipe.push(d.id);
    else if (fileById[d.id] && d.base && d.base !== X.fingerprint(d.id)) baseMoved[d.id] = true;
  });
  // is the file's copy of this recipe newer than the head chef's? Then the file keeps it.
  const fileWins = id => {
    const d = recById[id];
    if (!d) return true;
    const upd = Number(d.upd) || 0, t = lastChange ? lastChange(id, upd) : null;
    if (t !== null && t !== undefined) return !(upd > t);
    return !!baseMoved[id];
  };

  // what the file should say for each recipe
  const want = {}, order = [];
  shown.forEach(t => {
    const old = fileById[t.id];
    if (old && canon(X.tidy(clone(old), t.id)) === canon(t)) { report.same++; outcome[t.id] = 'same'; return; }
    // drawings made in the book stay in the book
    const r = clone(t);
    if (old) {
      let kept = false;
      ['art', 'side', 'diagram'].forEach(k => {
        if (isBook(r[k])) { kept = true; if (old[k] !== undefined) r[k] = old[k]; else delete r[k]; if (k === 'art') r.pins = clone(old.pins || []); }
      });
      if (kept) report.bookDrawing.push(t.id);
      if (keepMarks(r, old)) report.marksKept.push(t.id);
      if (canon(X.tidy(clone(old), t.id)) === canon(X.tidy(clone(r), t.id))) { report.same++; outcome[t.id] = 'same'; return; }
      // the file changed this recipe after the head chef last saved it: the file's newer copy stays, nothing is folded
      if (fileWins(t.id)) {
        report.fileNewer.push(t.id); outcome[t.id] = 'fileNewer';
        ['bookDrawing', 'marksKept'].forEach(k => { const i = report[k].indexOf(t.id); if (i >= 0) report[k].splice(i, 1); });
        return;
      }
      if (baseMoved[t.id]) report.conflicts.push(t.id);
    } else {
      // taken out of js/data.js after the head chef last saved it: it stays out (a number from the history only)
      const d = recById[t.id], t2 = d && lastChange ? lastChange(t.id, Number(d.upd) || 0) : null;
      if (typeof t2 === 'number' && !(Number(d.upd) > t2)) { report.takenOut.push(t.id); outcome[t.id] = 'takenOut'; return; }
      let kept = false;
      ['art', 'side', 'diagram'].forEach(k => { if (isBook(r[k])) { kept = true; delete r[k]; if (k === 'art') r.pins = []; } });
      if (kept) report.newBookDrawing.push(t.id);
    }
    // key order: the file's own order for a recipe in it, then the usual order; empty lists the file did not have stay out
    const keys = (old ? Object.keys(old).filter(k => k in r) : []).concat(DEFAULT_ORDER.filter(k => k in r && !(old && k in old)));
    Object.keys(r).forEach(k => { if (keys.indexOf(k) < 0) keys.push(k); });
    const o = {};
    keys.forEach(k => {
      if (Array.isArray(r[k]) && !r[k].length && old && !(k in old)) return;
      o[k] = r[k];
    });
    want[t.id] = o; order.push(t.id);
    (old ? report.changed : report.added).push(t.id); outcome[t.id] = old ? 'changed' : 'added';
  });
  Object.keys(fileById).forEach(id => { if (!shown.some(t => t.id === id) && report.hidden.indexOf(id) < 0) report.hidden.push(id); });

  // the guest menu
  report.menu = canon(shownMenu) !== canon(fileMenu);

  // the book card lists: which head chef copies the card holds (taken) and which wait for his choice (waiting)
  const lists = { taken: {}, waiting: {} };
  const held = opts.held !== undefined ? opts.held : (lastChange ? fileHeld(repo, X) : null);
  const same = (e, d) => !!e && e[0] === (Number(d.v) || 0) && e[1] === (Number(d.upd) || 0);
  recs.forEach(d => {
    const id = d.id, out = outcome[id];
    if (d.off || d.removed || !X.tidy(d.r, id) || !out || out === 'takenOut') return;
    const v = Number(d.v) || 0, upd = Number(d.upd) || 0;
    const t = out === 'fileNewer' && lastChange ? lastChange(id, upd) : 0;
    const when = typeof t === 'number' && isFinite(t) && t > 0 ? t : 0;
    // a drawing made in the book stays in the book: the file cannot hold it, so a copy the file took in keeps winning. One
    // the owner changed after waits for the head chef's choice, never taken by itself, as the newer card has not got his
    // drawing (owner, 15 Dec 2026)
    if (['art', 'side', 'diagram'].some(k => isBook(d.r[k]))) { if (out === 'fileNewer') lists.waiting[id] = [v, upd, when]; return; }
    // taken before and not saved again since: it stays taken, whatever the history says tonight
    if (same(prevLists.taken[id], d)) { lists.taken[id] = [v, upd, out === 'fileNewer' ? (when || prevLists.taken[id][2] || 0) : 0]; return; }
    if (out !== 'fileNewer') {
      lists.taken[id] = [v, upd, 0];
      const w = prevLists.waiting[id];
      if (w && (w[0] !== v || w[1] !== upd) && out === 'changed') report.keptOverNewer.push(id);
    } else if (held && held(id, upd, d.r) === true) lists.taken[id] = [v, upd, when];
    else lists.waiting[id] = [v, upd, when];
  });
  // taken: the ones new tonight; waiting: every one, as each still needs the head chef
  report.taken = Object.keys(lists.taken).filter(id => !same(prevLists.taken[id], recById[id] || {})).sort();
  report.waiting = Object.keys(lists.waiting).sort();
  report.lists = canon(lists) !== canon(prevLists);

  // write the file
  const lines = text.split('\n');
  const blockOf = id => {
    // a recipe written in the file's own style (id: '...') or pasted in quoted style ("id": "...", the smoker batches)
    const starts = ["      id: '" + id + "',", '      "id": ' + JSON.stringify(id) + ','];
    const i = lines.findIndex((l, n) => starts.some(s => l.indexOf(s) === 0) && lines[n - 1] === '    {');
    if (i < 0) return null;
    let j = i + 1; while (j < lines.length && lines[j] !== '    }' && lines[j] !== '    },') j++;
    return j < lines.length ? { from: i - 1, to: j, comma: lines[j] === '    },' } : null;
  };
  // from the bottom up, so the line numbers above stay right
  const spots = [];
  order.filter(id => fileById[id]).forEach(id => {
    const b = blockOf(id);
    if (!b) throw new Error('Could not find the block for ' + id + ' in js/data.js.');
    spots.push(Object.assign({ id }, b));
  });
  spots.sort((a, b) => b.from - a.from).forEach(b => { lines.splice(b.from, b.to - b.from + 1, ...recipeBlock(want[b.id], b.comma)); });
  const adds = order.filter(id => !fileById[id]).sort();
  if (adds.length) {
    const end = lines.lastIndexOf('  ]');
    if (end < 0 || lines[end - 1].indexOf('    }') !== 0) throw new Error('Could not find the end of the recipe list in js/data.js.');
    if (lines[end - 1] === '    }') lines[end - 1] = '    },';
    const add = [];
    adds.forEach((id, i) => add.push(...recipeBlock(want[id], i < adds.length - 1)));
    lines.splice(end, 0, ...add);
  }
  if (report.menu) {
    const a = lines.indexOf('  menuOrder: ['), b = a < 0 ? -1 : lines.indexOf('  ],', a);
    if (a < 0 || b < 0) throw new Error('Could not find menuOrder in js/data.js.');
    lines.splice(a + 1, b - a - 1, ...menuLines(shownMenu));
  }
  if (report.lists) {
    const a = lines.indexOf('  bookCards: {');
    let b = a < 0 ? -1 : a; while (b >= 0 && b < lines.length && lines[b] !== '  },') b++;
    const none = !Object.keys(lists.taken).length && !Object.keys(lists.waiting).length;
    if (a >= 0) { if (b >= lines.length) throw new Error('Could not find the end of bookCards in js/data.js.'); lines.splice(a, b - a + 1, ...(none ? [] : listLines(lists))); }
    else if (!none) {
      const m = lines.indexOf('  menuOrder: [') >= 0 ? lines.indexOf('  menuOrder: [') : lines.indexOf('  menuOrder: [],');
      if (m < 0) throw new Error('Could not find menuOrder in js/data.js.');
      lines.splice(m, 0, ...listLines(lists));
    }
  }
  let out = lines.join('\n');
  const changedAny = order.length > 0 || report.menu || report.lists;
  if ((order.length > 0 || report.menu) && opts.updated) out = out.replace(/^(  updated: )'[^']*'/m, "$1'" + opts.updated + "'");

  // check: load the new file again and compare it with what the book shows
  if (changedAny) {
    const again = load(repo, out), got = again.LK_DATA.recipes, gotMenu = again.LK_DATA.menuOrder || [];
    const tidied = r => canon(again.LK_RX.tidy(clone(r), r.id));
    order.forEach(id => {
      const g = got.filter(r => r.id === id)[0];
      if (!g || tidied(g) !== canon(X.tidy(clone(want[id]), id))) throw new Error('Check failed: ' + id + ' does not read back the same from the new js/data.js. Nothing was written.');
    });
    if (report.menu && canon(gotMenu) !== canon(shownMenu)) throw new Error('Check failed: the menu does not read back the same. Nothing was written.');
    if (canon(again.lists) !== canon(lists)) throw new Error('Check failed: the book card lists do not read back the same. Nothing was written.');
    if (got.length !== file.length + adds.length) throw new Error('Check failed: the recipe count is ' + got.length + ', expected ' + (file.length + adds.length) + '. Nothing was written.');
    // recipes not folded are exactly as they were
    file.forEach(r => { if (!want[r.id] && canon(got.filter(x => x.id === r.id)[0]) !== canon(r)) throw new Error('Check failed: ' + r.id + ' changed and should not have. Nothing was written.'); });
  }
  return { text: out, report, changedAny };
}

export function summary(rep) {
  const list = (label, a) => (a.length ? label + ' (' + a.length + '): ' + a.join(', ') : '');
  return [
    'Changed in the book and folded: ' + rep.changed.length + (rep.changed.length ? ' (' + rep.changed.join(', ') + ')' : ''),
    list('New recipes folded', rep.added),
    rep.menu ? 'Guest menu order folded.' : '',
    list('Allergen marks kept from js/data.js where the book copy had none', rep.marksKept),
    list('Drawing stays in the book, the file keeps its own drawing and Pass labels', rep.bookDrawing),
    list('New recipe with a drawing made in the book, folded with no drawing and no Pass labels', rep.newBookDrawing),
    list('Hidden in the book, left in js/data.js (decide: remove, or show again)', rep.hidden),
    list('Sent back to the file copy in the book, not changed', rep.off),
    list('Do not look like a recipe, left out', rep.notRecipe),
    list('Saved in the book after js/data.js last changed them, but made from an older js/data.js: the head chef\'s copy was folded, check these', rep.conflicts),
    list('js/data.js changed these after the head chef last saved them, so the file\'s newer copy stays', rep.fileNewer || []),
    list('Newly showing the newer card by themselves (js/data.js held the head chef\'s change, then changed it on top)', (rep.taken || []).filter(id => (rep.fileNewer || []).indexOf(id) >= 0)),
    list('Waiting for the head chef\'s choice (his change was never in js/data.js, and the file changed the recipe after it): the book keeps showing his card until he picks Show the newer card or Keep mine', rep.waiting || []),
    list('Head chef kept his version over a newer change of js/data.js', rep.keptOverNewer || []),
    list('Taken out of js/data.js after the head chef last saved them, so they stay out. The book still shows them until they are hidden there', rep.takenOut || []),
    'Already the same as the file: ' + rep.same
  ].filter(Boolean).join('\n');
}

/* ---------- command line ---------- */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), write = args.indexOf('--write') >= 0, file = args.filter(a => a.charAt(0) !== '-')[0];
  if (!file) { console.error('Usage: node scripts/fold-recipes.mjs <backup.json> [--write]'); process.exit(2); }
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  let backup;
  try { backup = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error('Could not read the backup file as JSON.'); process.exit(2); }
  // kitchen time (Queensland, UTC+10, no daylight saving)
  const q = new Date(Date.now() + 10 * 3600000), months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const updated = q.getUTCDate() + ' ' + months[q.getUTCMonth()] + ' ' + q.getUTCFullYear();
  try {
    const res = fold(repo, backup, { updated });
    console.log(summary(res.report));
    if (!res.changedAny) { console.log('js/data.js already has everything. Nothing to write.'); }
    else if (write) { fs.writeFileSync(path.join(repo, 'js/data.js'), res.text); console.log('Written: js/data.js (updated: ' + updated + '). Run the tests before the pull request.'); }
    else console.log('Report only. Run again with --write to change js/data.js.');
  } catch (e) { console.error(e.message); process.exit(1); }
}
