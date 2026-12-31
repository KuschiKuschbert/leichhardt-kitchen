/*
  Leichhardt Kitchen Book: Manage Recipes & Drawings (#/manage), for head chefs, sous chefs and admins
  ===================================================================================================
  Loaded by js/app.js when an authorised chef or admin first opens the page.
  A chef or admin changes a recipe or adds a new one. The change is saved to Firestore (recipes/<id>,
  book/index) through the prep book's own write path (W in js/prep.js: the writer's id and PIN proof), and every
  phone lays it over js/data.js (js/overlay.js). The rules also check who may write (bookBy() in firestore.rules).

  Pages: #/manage (the recipe list), #/manage/r/<id> (change a recipe), #/manage/new and #/manage/new/<id> (a new
  recipe; with an id, a card still to come). Clicks use data-mg, typing data-f (the field it changes), classes mg-.

  Nothing is lost by accident: every change is kept on this device as it is typed (lk.mg.draft.<id>) until it is
  saved, and is offered back when the recipe is opened again. A save checks the version on the server first, so two
  devices never overwrite each other without the editor confirming the change. Every earlier version is kept (hist).
*/
(function () {
  'use strict';

  var API = 5;
  var D = window.LK_DATA, X = window.LK_RX, A = window.LK_APP, P = window.LK_PREP;
  // a search box as the Recipes pill; an older js/app.js without it draws the plain box (20 Nov 2026)
  function findPill(input) { return A && A.findWrap ? A.findWrap(input) : input; }
  var esc = A.esc, KIND = A.KIND, ALLERGENS = D.allergens;
  // Optional in lazy files: an older saved shell keeps its existing text feedback.
  function inkLabel(text, icon, state) { return window.LK_MOTION ? window.LK_MOTION.label(text, icon || 'save', state || 'busy') : esc(text); }
  function loading(text, icon, rows) { return window.LK_MOTION ? window.LK_MOTION.status(text, { icon: icon, state: 'busy', rows: rows || 0 }) : '<p class="hint" role="status">' + esc(text) + '</p>'; }
  var LS = (function () { try { localStorage.getItem('x'); return localStorage; } catch (e) { return null; } })();
  function lsGet(k) { try { return LS ? LS.getItem(k) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { if (LS) { if (v == null || v === '') LS.removeItem(k); else LS.setItem(k, v); } } catch (e) {} }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function B() { return P.book(); }

  var M = { root: null, sub: [], q: '', chip: 'all', more: false, ed: null, armed: '', armTimer: null, identity: '', turn: 0, suspended: false };
  function identity() { var api = B(); return api.identity ? api.identity() : [api.pin(), api.who()].join('|'); }
  function turn() { var api = B(); return api.handOver ? api.handOver() : 0; }   // the hand-overs so far (js/prep.js)
  function owns(e, owner) { return M.ed === e && M.identity === owner && identity() === owner; }
  function workLock() { var api = B(); return api.workLock ? api.workLock() : null; }

  /* ---------- small helpers ---------- */
  var DISH = { main: 1, snack: 1, side: 1, dessert: 1 };
  var FOR_LINE = { main: 'Plate', snack: 'Snack', side: 'Side', dessert: 'Dessert', batch: 'Batch', component: 'Component' };
  function slug(t) { return String(t || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48); }
  function idOk(id) { return /^[a-z0-9][a-z0-9-]{0,47}$/.test(id); }
  /* The book's one two-tap helper (js/prep.js arm(), armed() and unarm(), through LK_PREP.book(), 11 Nov 2026), drawing
     this page again. Keys start mg: so they never meet a prep page's. A book without unarm() is older than this file:
     the page keeps its own copy then, so MG_API stays as it is. */
  function shared() { var b = B(); return b.arm && b.armed && b.unarm ? b : null; }
  function arm(k) {
    var b = shared(); if (b) return b.arm('mg:' + k, draw);
    if (M.armed === k) { M.armed = ''; clearTimeout(M.armTimer); return true; }
    M.armed = k; clearTimeout(M.armTimer); M.armTimer = setTimeout(function () { M.armed = ''; draw(); }, 4000);
    draw(); return false;
  }
  function armed(k) { var b = shared(); return b ? !!b.armed('mg:' + k) : M.armed === k; }
  // a row moved or gone, or another copy in the form: an armed Remove would stay on whatever row now sits in that place
  // (29 Oct 2026), so it goes
  function unarm() { var b = shared(); if (b) b.unarm(); M.armed = ''; clearTimeout(M.armTimer); }
  var toastEl = null, toastTimer = null;
  // bad: a failure (6 Nov 2026, docs/action-feedback.md): red, with OK, and it stays until OK, the next slip or the page
  // is left. Before, a failure looked like news and went after 4 s.
  function toast(msg, confirmed, bad) {
    if (M.suspended || workLock()) return;
    B().say(msg);
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'p-toasts mg-toasts'; document.body.appendChild(toastEl); }
    toastEl.innerHTML = '<div class="p-toast' + (bad ? ' p-toast-bad' : ' p-toast-plain') + '" role="presentation"><span class="p-toast-msg">' + (confirmed ? inkLabel(msg, 'save', 'done') : esc(msg)) + '</span>' +
      (bad ? '<button type="button" class="p-toast-btn" data-mg-ok="1">OK</button>' : '') + '</div>';
    var ok = toastEl.querySelector('[data-mg-ok]'); if (ok) ok.addEventListener('click', function () { toastEl.innerHTML = ''; });
    clearTimeout(toastTimer); if (!bad) toastTimer = setTimeout(function () { if (toastEl) toastEl.innerHTML = ''; }, 4000);
  }
  function toastBadOff() { if (toastEl && toastEl.querySelector('.p-toast-bad')) toastEl.innerHTML = ''; }
  // every recipe the book knows: those on the cards now, the hidden ones and the ones js/data.js has
  function allIds() {
    var ids = {};
    D.recipes.forEach(function (r) { ids[r.id] = 1; });
    Object.keys(X.changes()).forEach(function (id) { ids[id] = 1; });
    return ids;
  }
  function nameOf(id) {
    var r = A.byId(id); if (r) return r.name;
    var c = X.change(id); if (c && c.r) return c.r.name;
    var p = X.pristine(id); return p ? p.name : id;
  }
  function draftKey(id) { return 'lk.mg.draft.' + (id || 'new'); }
  function hasDraft(id) { return !!lsGet(draftKey(id)); }

  /* ---------- the recipe list (#/manage) ---------- */
  /* What the list shows (3 Nov 2026, recipe editor audit L1): the kinds of thing in one row (Recipes, Drawings, Templates,
     Made in the book, Cards to come), and under Recipes the kind of recipe and what needs a look, with counts. M.chip
     keeps its values, so the filters work as before. */
  var KINDS = [['all', 'Recipes'], ['drawings', 'Drawings'], ['templates', 'Templates'], ['mylib', 'Made in the book'], ['tocome', 'Cards to come']];
  var SORTS = [['all', 'All recipes'], ['dish', 'Dishes'], ['prep', 'Batch and components']];
  var STATES = [['drafts', 'Not saved yet'], ['filechanged', 'Newer card waiting'], ['changed', 'Changed here'], ['new', 'New'], ['hidden', 'Hidden']];
  function kindOf(c) { return /^(drawings|templates|mylib|tocome)$/.test(c) ? c : 'all'; }
  // what the book says about a recipe: from js/data.js, changed here, new, hidden, and whether the file changed since
  /* The newer cards (14 Dec 2026, docs/recipe-newer-card-options/brief.md): taken, the book shows the owner's newer card
     by itself (Newer card showing, quiet); fileChanged, a newer card waits for the head chef's choice (Newer card
     waiting): the nightly fold's waiting list, or, for a copy on neither list (a phone before the lists, a copy with a
     book drawing), the card in the file changed since his copy was made from it, as before. */
  function status(id) {
    // taken shows as Newer card showing only when the newer card differs from his copy: a copy the fold wrote into the
    // file (or one already the same) is taken too, and stays Changed here
    var c = X.change(id), base = X.pristine(id), tk = !!(c && c.taken && !X.sameAsFile(id)), wt = !!(base && X.waiting && X.waiting(id));
    return {
      changed: !!(c && base && !c.off && !tk), isNew: !!(c && !base), hidden: !!(c && c.removed), off: !!(c && c.off), taken: tk, waiting: wt,
      fileChanged: wt || !!(c && base && !c.off && !tk && c.base && c.base !== X.fingerprint(id) && !X.sameAsFile(id)), draft: hasDraft(id), v: c ? c.v : 0
    };
  }
  // when the owner changed the card after the head chef's copy ("13 Dec"), or '' when the fold could not say
  function newerWhen(id) {
    var e = (X.waiting && X.waiting(id)) || (X.taken && X.taken(id)), at = e && e[2];
    return at > 0 ? B().dayShort(at) : '';
  }
  /* What the newer card changes from the head chef's own copy, in a few plain lines (ingredients by name, the name,
     what it makes, the method and the rest), so the choice is made on what changed, not on trust. */
  function newerLines(id) {
    var c = X.mine ? X.mine(id) : X.change(id), file = X.pristine(id);
    var mine = c && c.r && X.tidy(clone(c.r), id);
    if (!mine || !file) return [];
    if (X.carry) X.carry(mine);
    var out = [], nm = function (n) { return String(n || '').trim().toLowerCase(); }, q = function (i) { return trimStr(i.q) ? trimStr(i.q) + ' ' : ''; };
    var mi = {}, fi = {};
    (mine.ingredients || []).forEach(function (i) { mi[nm(i.name)] = i; });
    (file.ingredients || []).forEach(function (i) { fi[nm(i.name)] = i; });
    if (trimStr(file.name) !== trimStr(mine.name)) out.push('Name: ' + file.name);
    (file.ingredients || []).forEach(function (i) {
      var m = mi[nm(i.name)];
      if (!m) out.push('Adds ' + q(i) + i.name);
      else if (trimStr(m.q) !== trimStr(i.q)) out.push(i.name + ': ' + (trimStr(i.q) || 'no amount') + ', yours ' + (trimStr(m.q) || 'no amount'));
      else if (trimStr(m.note) !== trimStr(i.note)) out.push(i.name + ': note changed');
    });
    (mine.ingredients || []).forEach(function (i) { if (!fi[nm(i.name)]) out.push('Takes out ' + i.name); });
    if (trimStr(file.yield) !== trimStr(mine.yield)) out.push('Makes: ' + (trimStr(file.yield) || 'not set'));
    var steps = function (r) { return (r.sections || []).reduce(function (a, x) { return a.concat([x.title]).concat(x.steps); }, []); };
    var sa = steps(file), sb = steps(mine), diff = Math.abs(sa.length - sb.length);
    for (var k = 0; k < Math.min(sa.length, sb.length); k++) if (sa[k] !== sb[k]) diff++;
    if (diff) out.push('Method: ' + diff + (diff === 1 ? ' line changed' : ' lines changed'));
    var rest = ['tip', 'safety', 'contains', 'check', 'labelNote', 'forLine', 'menu', 'short', 'aka', 'no', 'kind'].some(function (k) { return JSON.stringify(file[k]) !== JSON.stringify(mine[k]); });
    if (rest) out.push('Other card details changed');
    return out;
  }
  function listRows() {
    var rows = D.recipes.map(function (r) { return { id: r.id, r: r }; });
    Object.keys(X.changes()).forEach(function (id) {
      var c = X.change(id);
      if (c.removed) rows.push({ id: id, r: c.r, hidden: true });
    });
    return rows;
  }
  function chipOk(row, st, chip) {
    var c = chip || M.chip, k = row.r.kind;
    if (c === 'all') return true;
    if (c === 'dish') return !!DISH[k];
    if (c === 'prep') return !DISH[k];
    if (c === 'changed') return st.changed;
    if (c === 'new') return st.isNew;
    if (c === 'hidden') return st.hidden;
    if (c === 'filechanged') return st.fileChanged;
    if (c === 'drafts') return st.draft;
    return false;
  }
  /* The head chef's templates (drawtpl) and own pieces and servingware (drawlib): one query each, the first time their
     list opens. Hide takes one out of the editor (a new version with removed); drawings made from it keep their copy.
     A read that failed for want of signal (28 Oct 2026) is not "No templates yet": what was read before stays, the list
     says there is no signal, and the two queries go again once, when the phone is back online with the list open or
     when its chip is tapped, never on every draw. A refusal is still nothing to show. */
  var MINE = { tpl: null, lib: null, busy: false, off: false };
  function loadMine(force) {
    if (MINE.busy || (!force && (MINE.off || MINE.tpl && MINE.lib))) return;
    MINE.busy = true; MINE.off = false;
    var api = B(), grab = function (sn) { return sn.docs.map(function (x) { var o = x.data(); o.id = x.id; return o; }); };
    api.ready().then(function () { var fs = api.fs(); return Promise.all([fs.getDocs(api.colRef('drawtpl')), fs.getDocs(api.colRef('drawlib'))]); }).then(function (r) {
      MINE.tpl = grab(r[0]); MINE.lib = grab(r[1]); MINE.busy = false; draw();
    }, function (e) {
      MINE.busy = false;
      if (e && e.code === 'permission-denied') { MINE.tpl = MINE.tpl || []; MINE.lib = MINE.lib || []; } else MINE.off = true;
      draw();
    });
  }
  window.addEventListener('online', function () { if (MINE.off && M.root && (M.chip === 'templates' || M.chip === 'mylib')) loadMine(true); });
  function mineHTML(kind, words) {
    loadMine();
    var list = kind === 'templates' ? MINE.tpl : MINE.lib;
    var off = MINE.off ? '<p class="p-err" role="status">No signal. ' + (kind === 'templates' ? 'Your templates show' : 'What you made in the book shows') + ' when the phone is back online.</p>' : '';
    if (!list) return off || loading('Reading them from the book...', 'recipes', 3);
    list = list.filter(function (x) { return !words.length || words.every(function (w) { return (x.name + ' ' + (x.kw || '') + ' ' + (x.slot || '') + ' ' + (x.cat || '')).toLowerCase().indexOf(w) >= 0; }); });
    var pic = function (x) {
      if (kind === 'templates') return '<svg class="mg-thumb" viewBox="' + esc(/^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/.test(x.vb || '') ? x.vb : '-110 -110 220 220') + '" aria-hidden="true" focusable="false"><g data-surf="1">' + X.clean(x.svgS) + '</g>' + X.clean(x.svgF) + '</svg>';
      if (x.type !== 'item' || !(x.w > 0 && x.h > 0)) return '';
      var top = x.cat === 'build' ? -x.h : -x.h / 2;
      return '<svg class="mg-thumb" viewBox="' + (-x.w / 2 - 4) + ' ' + (top - 4) + ' ' + (x.w + 8) + ' ' + (x.h + 8) + '" aria-hidden="true" focusable="false">' + X.clean(x.body) + '</svg>';
    };
    var what = function (x) { return kind === 'templates' ? { plate: 'Plate', pan: 'Pan', side: 'From the side', build: 'Build' }[x.slot] || x.slot : x.type === 'surf' ? 'Servingware' : 'Library piece'; };
    var none = kind === 'templates' ? 'No templates yet. In the drawing editor, Save as a template keeps a plating for any recipe to start from.' : 'Nothing made in the book yet. In the drawing editor, Save as a library piece, Import a drawing (SVG) and Save this servingware add to the library.';
    return off + (list.length ? '<p class="hint" role="status">' + list.length + (kind === 'templates' ? (list.length === 1 ? ' template' : ' templates') : (list.length === 1 ? ' piece or servingware' : ' pieces and servingware')) + '. Drawings made from them keep their own copy.</p><ul class="mg-list">' + list.map(function (x) {
      var k = (kind === 'templates' ? 'tpl:' : 'lib:') + x.id;
      return '<li class="mg-row">' + pic(x) + '<span class="mg-rt"><b>' + esc(x.name || x.id) + '</b><span class="hint">' + esc(what(x)) + ' · version ' + esc(x.v || 1) + (x.removed ? ' · hidden' : '') + '</span></span>' +
        '<button type="button" class="p-x' + (armed('mine-hide:' + k) ? ' lk-del' : '') + '" data-mg="mine-hide" data-v="' + esc(k) + '">' + (armed('mine-hide:' + k) ? 'Tap again to ' + (x.removed ? 'show it' : 'hide it') : x.removed ? 'Show it again' : 'Hide') + '</button></li>';
    }).join('') + '</ul>' : off ? '' : '<p class="hint">' + none + '</p>');
  }
  function mineHide(k) {
    var api = B(), m = /^(tpl|lib):(.+)$/.exec(k || ''); if (!m) return;
    var list = m[1] === 'tpl' ? MINE.tpl : MINE.lib, x = (list || []).filter(function (o) { return o.id === m[2]; })[0];
    if (!x || !arm('mine-hide:' + k)) return;
    var out = {}; Object.keys(x).forEach(function (f) { if (f !== 'id' && f !== 'by') out[f] = x[f]; });
    out.removed = !x.removed; out.v = (x.v || 1) + 1; out.upd = api.now();
    var nm = x.name || x.id;
    api.ready().then(function () { return api.W([['set', api.docRef(m[1] === 'tpl' ? 'drawtpl' : 'drawlib', x.id), out]]); }).then(function () {
      x.removed = out.removed; x.v = out.v; toast(out.removed ? 'Hidden: ' + nm + '. The drawing editor no longer offers it.' : 'Shown again in the drawing editor: ' + nm + '.'); draw();
    }, function (e) { toast('Not changed: ' + nm + '. ' + (e && e.code === 'permission-denied' ? 'The book refused this change. Try again.' : 'Check the signal and try again.'), false, true); });
  }
  function listHTML() {
    var q = M.q.trim().toLowerCase(), words = q ? q.split(/\s+/) : [];
    var toCome = A.toCome();
    var head = '<div class="mg-head"><h2 id="rtitle" tabindex="-1">Recipes &amp; drawings</h2>' +
      '<p class="hint">Change a recipe or add a new one. Staff see a saved change within half an hour. Put anything not confirmed yet in [square brackets].</p>' +
      '<div class="btn-row"><a class="btn dark" href="#/manage/new">New recipe</a><a class="btn" href="#/manage/print">Print cards</a></div></div>';
    var kind = kindOf(M.chip), n = {};
    if (kind === 'all') listRows().forEach(function (row) { var st = status(row.id); STATES.forEach(function (s) { if (chipOk({ r: row.r }, st, s[0])) n[s[0]] = (n[s[0]] || 0) + 1; }); });
    if (M.chip === 'drafts' && !n.drafts) M.chip = 'all';
    var chips = '<div class="chips scroll mg-kinds" role="group" aria-label="What to show">' + KINDS.map(function (c) {
      return '<button type="button" class="chip" data-mg="kind" data-v="' + c[0] + '" aria-pressed="' + (kind === c[0]) + '">' + esc(c[1]) + (c[0] === 'tocome' && toCome.length ? ' · ' + toCome.length : '') + '</button>';
    }).join('') + '</div>' + (kind !== 'all' ? '' : '<div class="mg-filters"><div class="chips" role="group" aria-label="Which recipes">' + SORTS.map(function (c) {
      return '<button type="button" class="chip" data-mg="chip" data-v="' + c[0] + '" aria-pressed="' + (M.chip === c[0]) + '">' + esc(c[1]) + '</button>';
    }).join('') + '</div>' + (STATES.some(function (s) { return n[s[0]] || M.chip === s[0]; }) ? '<div class="chips mg-need" role="group" aria-label="Needs a look"><span class="label">Needs a look</span>' + STATES.filter(function (s) { return n[s[0]] || M.chip === s[0]; }).map(function (s) {
      return '<button type="button" class="chip" data-mg="chip" data-v="' + s[0] + '" aria-pressed="' + (M.chip === s[0]) + '">' + esc(s[1]) + ' · ' + (n[s[0]] || 0) + '</button>';
    }).join('') + '</div>' : '') + '</div>');
    // the Recipes pill (the consistency sweep, step 3, 20 Nov 2026): the magnifier inside, the label for screen readers
    var find = '<div class="field"><label class="visually-hidden" for="mg-q">Find a recipe</label>' + findPill('<input id="mg-q" class="search" type="search" data-f="q" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Name, card number or ingredient" value="' + esc(M.q) + '">') + '</div>';
    var body;
    if (M.chip === 'templates' || M.chip === 'mylib') body = mineHTML(M.chip, words);
    else if (M.chip === 'drawings') {
      var ART = window.LK_ART || {}, dl = X.arts().filter(function (x) { return !words.length || words.every(function (w) { return (x.name + ' ' + x.id + ' ' + nameOf(x.rid)).toLowerCase().indexOf(w) >= 0; }); });
      var thumbOf = function (x) {
        var k = '@' + x.id, v = x.slot === 'side' ? ART.sides[k] : x.slot === 'build' ? ART.diagrams[k] : null;
        if (v) return '<svg class="mg-thumb" viewBox="' + esc(v.viewBox) + '" aria-hidden="true" focusable="false">' + v.body + '</svg>';
        return A.art({ art: k, kind: x.slot === 'pan' ? 'batch' : 'main' }, 'mg-thumb');
      };
      body = dl.length ? '<p class="hint" role="status">' + dl.length + (dl.length === 1 ? ' drawing' : ' drawings') + ' drawn in the book</p><ul class="mg-list">' + dl.map(function (x) {
        return '<li class="mg-row"><a class="mg-rlink" href="#/manage/draw/' + encodeURIComponent(x.id) + '">' + thumbOf(x) + '<span class="mg-rt"><b>' + esc(x.name || x.id) + '</b><span class="hint">' + esc(nameOf(x.rid)) + ' · version ' + esc(x.v) + (x.removed ? ' · hidden' : '') + '</span></span></a></li>';
      }).join('') + '</ul>' : '<p class="hint">No drawings made in the book yet. Open a recipe and use Draw the plate in the book.</p>';
    } else if (M.chip === 'tocome') {
      var tc = toCome.filter(function (t) { return !words.length || words.every(function (w) { return (t.id + ' ' + t.by.join(' ')).toLowerCase().indexOf(w) >= 0; }); });
      body = tc.length ? '<ul class="mg-list">' + tc.map(function (t) {
        return '<li class="mg-row"><div class="mg-rt"><b>' + esc(t.id) + '</b><span class="hint">Linked from ' + esc(t.by.join(', ')) + '</span></div>' +
          '<a class="p-x" href="#/manage/new/' + encodeURIComponent(t.id) + '">Make this card</a></li>';
      }).join('') + '</ul>' : '<p class="hint">No cards to come. Every linked recipe has a card.</p>';
    } else {
      var rows = listRows().filter(function (row) {
        var st = status(row.id); row.st = st;
        if (!chipOk(row, st)) return false;
        if (!words.length) return true;
        var hay = [row.r.name, row.r.no, row.id, row.r.forLine].concat((row.r.ingredients || []).map(function (i) { return i.name; })).join(' ').toLowerCase();
        return words.every(function (w) { return hay.indexOf(w) >= 0; });
      });
      var shown = M.more ? rows : rows.slice(0, 40);
      body = rows.length ? '<p class="hint" role="status">' + rows.length + (rows.length === 1 ? ' recipe' : ' recipes') + '</p><ul class="mg-list">' + shown.map(function (row) {
        var r = row.r, st = row.st, tags = [];
        if (st.isNew) tags.push('New');
        else if (st.taken) tags.push('Newer card showing');
        else if (st.changed) tags.push('Changed here' + (st.v ? ', version ' + st.v : ''));
        if (st.hidden) tags.push('Hidden');
        if (st.fileChanged) tags.push('Newer card waiting');
        if (st.draft) tags.push('Not saved yet');
        return '<li class="mg-row"><a class="mg-rlink" href="#/manage/r/' + encodeURIComponent(row.id) + '">' + A.art(r, 'mg-thumb') +
          '<span class="mg-rt"><b>' + esc(r.name) + '</b><span class="hint">Card ' + esc(r.no || '-') + ' · ' + esc(KIND[r.kind] || '') + '</span>' +
          (tags.length ? '<span class="chips">' + tags.map(function (t) { return '<span class="tag' + (/Hidden|changed|waiting/.test(t) ? ' maybe' : '') + '">' + esc(t) + '</span>'; }).join('') + '</span>' : '') +
          '</span></a></li>';
      }).join('') + '</ul>' + (rows.length > shown.length ? '<div class="btn-row"><button type="button" class="btn" data-mg="more">Show all ' + rows.length + '</button></div>' : '') : '<p class="hint">No recipe matches.</p>';
    }
    return '<div class="mg-wrap">' + head + find + chips + '<div id="mg-results">' + body + '</div></div>';
  }

  /* ---------- the editor: a draft of one recipe ---------- */
  // the recipe as it is now (the change saved in the book, or js/data.js), never the object js/app.js worked on
  function startFor(id) {
    var c = X.change(id), base = X.pristine(id);
    // a taken copy (X.change gives the newer card for it) opens on the newer card, as a version of his: a save makes his again
    if (c && c.r && !c.off) return { id: id, isNew: false, taken: !!c.taken && !X.sameAsFile(id), d: X.carry ? X.carry(clone(c.r)) : clone(c.r), meta: { v: c.v, src: c.src || (base ? 'book' : 'new'), base: c.base || '', removed: !!c.removed, off: false, by: c.by || '', upd: c.upd || 0 } };
    if (base) return { id: id, isNew: false, d: base, meta: { v: c ? c.v : 0, src: 'book', base: X.fingerprint(id), removed: false, off: !!(c && c.off), by: c ? c.by : '', upd: c ? c.upd : 0 } };
    return null;
  }
  function nextNo() {
    var max = 0;
    Object.keys(allIds()).forEach(function (id) { var n = parseInt((A.byId(id) || X.pristine(id) || (X.change(id) || {}).r || {}).no, 10); if (n > max) max = n; });
    return String(max + 1);
  }
  function startNew(id) {
    return { id: id || '', isNew: true, idTyped: !!id, d: { id: id || '', no: nextNo(), kind: id ? 'batch' : 'main', forLine: id ? 'Batch' : 'Plate', name: '', yield: '', ingredients: [], sections: [{ title: 'Method', steps: [] }], pins: [] }, meta: { v: 0, src: 'new', base: '', removed: false, off: false } };
  }
  function menuOf(id) { return { sec: A.sectionOf(id), after: afterOf(id) }; }
  function afterOf(id) {
    var s = (D.menuOrder || []).filter(function (x) { return x.ids.indexOf(id) >= 0; })[0];
    if (!s) return '';
    var i = s.ids.indexOf(id);
    return i > 0 ? s.ids[i - 1] : '^';
  }
  // The raw snapshot also backs Undo all changes and opening the saved copy.
  function snapOf(e) { return JSON.stringify([e.d, e.menu, e.meta.removed, e.meta.off]); }
  // A plain ingredient can be unchecked without a 'none' field, and Save omits empty tag lists.
  function ingredientsForComparison(rows) {
    if (!Array.isArray(rows)) return rows;
    return rows.map(function (i) {
      if (!i) return i;
      var emptyTags = Array.isArray(i.tags) && i.tags.length === 0;
      var unchecked = i.none === false && !i.link && !(i.tags && i.tags.length);
      if (!emptyTags && !unchecked) return i;
      var row = Object.assign({}, i);
      if (emptyTags) delete row.tags;
      if (unchecked) delete row.none;
      return row;
    });
  }
  // Book cards and saves can put the same fields in a different order. Lists keep the order the chef chose.
  function comparisonJSON(value) {
    return JSON.stringify(value, function (key, data) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
      var fields = Object.create(null);
      Object.keys(data).sort().forEach(function (k) { fields[k] = data[k]; });
      return fields;
    });
  }
  function sameSnap(a, b) {
    if (a === b) return true;
    function forComparison(snap) {
      var parts = JSON.parse(snap);
      if (parts[0]) parts[0].ingredients = ingredientsForComparison(parts[0].ingredients);
      return comparisonJSON(parts);
    }
    return forComparison(a) === forComparison(b);
  }
  // which saved copy of a recipe the form was opened from (none yet when the book was still on its way)
  function stampOf(id) { var c = id && X.change(id); return c ? c.v + ':' + (c.upd || 0) + ':' + !!c.off + ':' + !!c.removed : ''; }
  function openEditor(sub) {
    var e;
    if (sub[0] === 'new') e = startNew(sub[1] ? slug(sub[1]) : '');
    else e = startFor(sub[1]);
    if (!e) { M.ed = { missing: sub[1] || '' }; return; }
    e.menu = e.isNew ? { sec: '', after: '' } : menuOf(e.id);
    e.handTags = !!(e.d.contains || e.d.check);
    e.key = e.isNew ? (sub[1] ? 'new-' + e.id : 'new') : e.id;
    e.snap = snapOf(e);
    e.open = -1; e.pinOpen = -1; e.errs = []; e.warns = []; e.msg = ''; e.hist = null; e.ing0 = ingMap(e.d); e.stamp = stampOf(e.id);
    // Offer a differing draft back. Clear a match only when this device knows whose draft it is.
    try {
      var key = draftKey(e.key), raw = lsGet(key), kept = JSON.parse(raw || 'null');
      if (kept && kept.e && (!kept.identity || kept.identity === M.identity)) {
        if (!sameSnap(snapOf(kept.e), e.snap)) e.kept = kept;
        else if (!e.isNew && kept.identity === M.identity && !(kept.v > e.meta.v) && lsGet(key) === raw) lsSet(key, '');
      }
    } catch (x) {}
    M.ed = e;
  }
  var keepTimer = null;
  // true when the changes are now kept on this device (never while the kept box shows: that draft is not touched)
  function keepNow() {
    clearTimeout(keepTimer);
    if (M.suspended || B().draftStays && !B().draftStays(M.identity, M.turn)) return false;
    var e = M.ed; if (!e || !e.d || e.kept) return false;
    if (sameSnap(snapOf(e), e.snap)) { lsSet(draftKey(e.key), ''); return false; }
    var version = e.draftVersion === undefined ? e.meta.v : e.draftVersion;
    e.keptRaw = JSON.stringify({ identity: M.identity, at: B().now(), v: version, e: { id: e.id, d: e.d, menu: e.menu, meta: e.meta, handTags: e.handTags, idTyped: e.idTyped } });
    lsSet(draftKey(e.key), e.keptRaw);
    dirtyNote();
    return true;
  }
  /* Keep editing them: the changes kept on this device go back in the form. The first change made while the "Changes
     not saved yet" box shows does this first (28 Oct 2026: a tap in a box, a button that changes the recipe, a label
     dragged), so nothing typed lands on the saved copy, where it was never kept and was lost on leaving. */
  function useKept(e) {
    var k = e.kept.e; e.d = k.d; e.menu = k.menu || e.menu; e.meta = Object.assign(e.meta, { removed: !!k.meta.removed, off: !!k.meta.off }); e.handTags = !!k.handTags;
    // Older editors copied the open form's version into its metadata even when the draft started elsewhere.
    var version = e.kept.v;
    e.draftVersion = Number.isInteger(version) && version >= 0 ? version : null;
    if (e.isNew) { e.id = k.id || e.id; e.idTyped = !!k.idTyped; }
    // an open ingredient row stays open (3 Nov 2026), so a tap in its note or link box keeps the focus there
    e.kept = null; if (!(e.open >= 0 && e.open < e.d.ingredients.length)) e.open = -1; e.pinOpen = -1; unarm();
  }
  function keptBack(e) { useKept(e); keepNow(); draw(); toast('Your kept changes are back in the form.'); }
  function keepDraft() { clearTimeout(keepTimer); keepTimer = setTimeout(keepNow, 400); }
  /* A save answered after the form was left (14 Dec 2026): leaving kept the form as a draft, as it was at Save. Once the
     save lands, a draft that holds just what was saved goes, so reopening offers nothing. A change made after Save stays
     kept on the version this save just made. A new recipe's draft moves to its
     name, as the open form does after a save, so it opens on the saved copy too and never on a blank new form. Only a
     draft of this recipe is touched: New recipe shares one draft, so it can hold another new recipe started since. */
  var keptSlip = '';
  function settleLeft(e, owner, id, submitted, version, said, carried) {
    var key = draftKey(e.key), raw = lsGet(key), kept = null;
    if (!raw || raw !== e.keptRaw) return;
    try { kept = JSON.parse(raw || 'null'); } catch (x) {}
    if (!kept || !kept.e || kept.identity && kept.identity !== owner || (kept.e.id || '') !== id) return;
    // the same recipe open in the form again owns its draft from here: that form saves or keeps it, not this late answer
    if (M.ed && M.ed.d && (M.ed.key === e.key || M.ed.id === id)) return;
    var km = kept.e.meta || {}, same = sameSnap(JSON.stringify([kept.e.d, kept.e.menu, km.removed, km.off]), submitted);
    if (same) lsSet(key, '');
    else {
      if (carried) applyLinks(kept.e.d, carried.before, carried.recipe);
      kept.v = version;
      var nextKey = e.isNew ? draftKey(id) : key, next = JSON.stringify(kept);
      if (nextKey === key || !lsGet(nextKey)) {
        lsSet(nextKey, next);
        if (nextKey !== key && lsGet(nextKey) === next) lsSet(key, '');
      }
    }
    // the slip that said "kept as a draft" for this recipe says what is true now, only while it still shows and only
    // for the person who saved: nothing new comes up over the page they went to, and another recipe's slip stays
    if (keptSlip === e.key && identity() === owner && toastEl && /kept as a draft/.test(toastEl.textContent)) { keptSlip = ''; toast('Saved ' + said + (same ? '' : ' Your later changes are kept as a draft on this device.'), true); }
  }
  function dirty() { var e = M.ed; return !!(e && e.d && !sameSnap(snapOf(e), e.snap)); }
  // Save on a recipe already in the book is off until something changed: a save makes a new version, and for a recipe
  // from js/data.js it makes the book's copy win over the file from then on. A new recipe keeps Save on (check() says
  // what it needs). A newer card waiting (14 Dec 2026, was Book file changed with Save on): Keep mine on its note keeps
  // this version, so Save stays off with nothing typed and the note's two choices are the only loud buttons.
  function unchanged(e) { return !!(e && !e.isNew && !dirty()); }
  function dirtyNote() {
    var el = M.root && M.root.querySelector('.mg-state');
    // the chapters' dots and summaries follow typing without a redraw of the form (the focus stays in its box)
    var nav = M.root && M.root.querySelector('.mg-chs');
    if (nav && M.ed && M.ed.d) { var tmp = document.createElement('div'); tmp.innerHTML = chNavHTML(M.ed); nav.innerHTML = tmp.firstChild.innerHTML; }
    // typing does not draw the page again: Save follows here, and an edit ends Saved or Try again on it
    var sb = M.root && M.root.querySelector('[data-mg="save"]');
    if (sb && M.ed && M.ed.d && !M.ed.saving) { if (dirty()) M.ed.doneUntil = 0; btnPatch(sb, saveBtnHTML(M.ed)); }
    if (el) el.innerHTML = stateHTML();
  }
  /* the Save button changed in place, never replaced, so a tap that leaves a box onto it is not lost (btnPatch in
     js/prep.js); an older saved prep.js without it only turns the button on and off, as before */
  function btnPatch(el, html) {
    if (P.btnPatch) { P.btnPatch(el, html); return; }
    el.disabled = / disabled[ >]/.test(html.slice(0, html.indexOf('>') + 1));
  }
  function stateText() {
    var e = M.ed;
    if (e.saving) return e.saving;
    if (dirty()) return 'Not saved yet. Kept on this device.';
    if (e.isNew) return 'New recipe.';
    if (e.savedAt) return 'Version ' + e.meta.v + '.';
    if (e.taken && e.meta.v) return 'Newer card showing. Your version ' + e.meta.v + ' is kept.';
    return e.meta.v ? 'Saved. Version ' + e.meta.v + '.' : 'As in the book file. Nothing changed yet.';
  }
  /* After the tap (5 Nov 2026, docs/action-feedback.md): a save from this form leaves a small green stamp, "Saved 14:02",
     in the bar until the form changes again or another recipe opens. Its time is the kitchen clock of the save. */
  function stateHTML() {
    var e = M.ed, on = e && e.savedAt && !e.saving && !dirty();
    return (on ? '<span class="lk-stamp">Saved ' + esc(e.savedAt) + '</span> ' : '') + esc(stateText());
  }
  /* The Save button tells the story, like the book's other Save buttons (svButton in js/prep.js): Saving... at the same
     width, Saved with a tick for 1.2 s once the server answered, then off until something changes; Try again after a
     failed save, beside the red reason in the bar. */
  function saveBtnHTML(e) {
    var just = !e.saving && e.doneUntil > Date.now() && unchanged(e), fail = !e.saving && !!e.failed && !just;
    return '<button type="button" class="btn dark ink-busy-button sv-btn" data-mg="save" data-idle="Try again" data-wide="Saving..."' +
      (e.saving ? ' disabled aria-busy="true"' : just ? ' disabled data-sv="done" aria-busy="false"' : fail ? ' data-sv="fail"' : unchanged(e) ? ' disabled' : '') + '><span class="sv-now">' +
      (e.saving ? inkLabel('Saving...') : just ? inkLabel('Saved', 'save', 'done') : fail ? 'Try again' : 'Save') + '</span></button>';
  }

  /* ---------- reading the form ---------- */
  function setField(path, val) {
    var e = M.ed, d = e && e.d, p = path.split('.');
    if (p[0] === 'q') { M.q = val; M.more = false; var box = M.root.querySelector('#mg-results'); if (box) { var tmp = document.createElement('div'); tmp.innerHTML = listHTML(); box.innerHTML = tmp.querySelector('#mg-results').innerHTML; } return; }
    if (!e || !d) return;
    if (p[0] === 'multiplier') { e.multiplier = val; return; }
    if (p[0] === 'ing') { d.ingredients[+p[1]][p[2]] = val; if (p[2] === 'link' && !val) delete d.ingredients[+p[1]].link; }
    else if (p[0] === 'sec') {
      var sc = d.sections[+p[1]];
      if (p[2] === 'steps') sc.steps = val.split('\n').map(function (t) { return t.trim(); }).filter(Boolean);
      else sc.title = val;
    }
    else if (p[0] === 'pin') {
      var pn = d.pins[+p[1]];
      pn.own = true;   // written by hand: a drawing saved later keeps it as it is
      if (p[2] === 'x' || p[2] === 'y') pn[p[2]] = Math.max(0, Math.min(100, Number(val) || 0));
      else if (p[2] === 'side') { if (val) pn.side = val; else delete pn.side; }
      else if (p[2] === 'link') { if (val) pn.link = val; else delete pn.link; }
      else pn[p[2]] = val;
    }
    else if (p[0] === 'tip' || p[0] === 'safety') { d[p[0]] = d[p[0]] || { title: '', text: '' }; d[p[0]][p[1]] = val; }
    else if (p[0] === 'menu') { e.menu[p[1]] = val; if (p[1] === 'sec') e.menu.after = '$'; }
    else if (p[0] === 'hand') {
      var a = p[1], list = (val === 'contains' ? 'contains' : val === 'check' ? 'check' : '');
      d.contains = (d.contains || []).filter(function (x) { return x.allergen !== a; });
      d.check = (d.check || []).filter(function (x) { return x.allergen !== a; });
      if (list) d[list].push({ allergen: a, from: '' });
    }
    else if (p[0] === 'handfrom') { ['contains', 'check'].forEach(function (k) { (d[k] || []).forEach(function (x) { if (x.allergen === p[1]) x.from = val; }); }); }
    else if (p[0] === 'id') { e.id = slug(val); d.id = e.id; e.idTyped = true; }
    else if (p[0] === 'kind') { var was = d.kind; d.kind = val; if (!d.forLine || d.forLine === FOR_LINE[was]) d.forLine = FOR_LINE[val]; }
    else if (p[0] === 'done') d.done = !!val;
    else {
      d[p[0]] = val;
      if (p[0] === 'name' && e.isNew && !e.idTyped) { e.id = slug(val); d.id = e.id; var ib = M.root.querySelector('#mg-id'); if (ib) ib.value = e.id; }
    }
    keepDraft();
  }

  /* ---------- the editor page ---------- */
  /* The recipe a line or a label links to: 119 recipes are too many for a dropdown (coding rules, 22 Oct 2026), so it is
     a box that finds them as you type, from one list for the whole form (linkList()). Each choice reads "Name (number)";
     the box keeps the recipe's id in data-id, and a name that is not on the list goes back to what it was. */
  function linkChoices() {
    var prep = [], dish = [], seen = {};
    D.recipes.forEach(function (r) { if (M.ed && r.id === M.ed.id) return; seen[r.id] = 1; (DISH[r.kind] ? dish : prep).push(r); });
    var out = prep.concat(dish).map(function (r) { return { id: r.id, label: r.name + ' (' + r.no + ')' }; });
    A.toCome().filter(function (t) { return !seen[t.id]; }).forEach(function (t) { out.push({ id: t.id, label: t.id + ' (card to come)' }); });
    return out;
  }
  function linkLabel(id) {
    if (!id) return '';
    var c = linkChoices().filter(function (x) { return x.id === id; })[0];
    return c ? c.label : id + ' (card to come)';
  }
  function linkList() { return '<datalist id="mg-rx">' + linkChoices().map(function (c) { return '<option value="' + esc(c.label) + '"></option>'; }).join('') + '</datalist>'; }
  function linkBox(f, sel, id, label) {
    return '<input' + (id ? ' id="' + id + '"' : '') + ' class="search mg-link" type="search" list="mg-rx" data-fl="' + f + '" data-id="' + esc(sel || '') + '" value="' + esc(linkLabel(sel)) + '" placeholder="No link (type to find a recipe)" autocomplete="off" aria-label="' + esc(label) + '">';
  }
  function linkPicked(el) {
    var t = el.value.trim(), f = el.getAttribute('data-fl');
    if (!t) { el.setAttribute('data-id', ''); setField(f, ''); return true; }
    var c = linkChoices().filter(function (x) { return x.label === t; })[0] || linkChoices().filter(function (x) { return x.label.toLowerCase().indexOf(t.toLowerCase() + ' (') === 0; })[0];
    if (!c) return false;
    el.value = c.label; el.setAttribute('data-id', c.id); setField(f, c.id);
    return true;
  }
  /* The ten allergens, and on an ingredient No allergens (19 Nov 2026, docs/allergen-check-options/brief.md): an
     ingredient is checked only when it has an allergen or No allergens. With neither its card says "Allergens not
     checked yet". No allergens comes first, the usual answer, and on a row with allergens it asks first: they go. */
  function tagChips(list, where, i, none, hand) {
    var tags = list || [], ing = where === 'ing';
    var noneB = ing ? '<button type="button" class="chip mg-none' + (none ? ' is-has' : '') + (armed('none:' + i) ? ' lk-del' : '') + '" data-mg="none" data-i="' + i + '" aria-pressed="' + !!none + '">' + (armed('none:' + i) ? 'Tap again: the allergens go' : 'No allergens') + '</button>' : '';
    return (ing && !none && !tags.length && !hand ? '<p class="mg-unk" role="note"><b>Not checked yet.</b> Choose its allergens, or No allergens.</p>' : '') +
      '<div class="chips mg-tags" role="group" aria-label="Allergens in this">' + noneB + ALLERGENS.map(function (a) {
      var st = tags.indexOf(a) >= 0 ? 'has' : tags.indexOf(a + '?') >= 0 ? 'may' : '';
      return '<button type="button" class="chip mg-tag' + (st ? ' is-' + st : '') + '" data-mg="tag" data-w="' + where + '" data-i="' + i + '" data-v="' + esc(a) + '" aria-pressed="' + (!!st) + '">' + esc(a) + (st === 'may' ? '?' : '') + '</button>';
    }).join('') + '</div><p class="hint">' + (ing ? 'No allergens: checked, and none of the ten is in it. ' : '') + 'Tap once: has it. Twice: may have it (check the label). Three times: not in it.</p>';
  }
  function field(id, label, f, val, o) {
    o = o || {};
    var input = o.area
      ? '<textarea id="' + id + '" class="p-bulk" data-f="' + f + '" rows="' + (o.rows || 3) + '"' + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(val) + '</textarea>'
      : '<input id="' + id + '" class="search" data-f="' + f + '" autocomplete="off"' + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + ' value="' + esc(val) + '">';
    return '<div class="field' + (o.cls ? ' ' + o.cls : '') + '"><label class="label" for="' + id + '">' + esc(label) + '</label>' + input + (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + '</div>';
  }
  function basicsHTML(e) {
    var d = e.d;
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-basics"><h3 class="h3" id="mg-h-basics">The card</h3>' +
      field('mg-name', 'Name staff see', 'name', d.name, { max: 80, ph: 'For example: Beer Batter' }) +
      (e.isNew ? field('mg-id', 'Link name', 'id', e.id, { max: 48, ph: 'beer-batter', hint: 'Filled in from the recipe name. It cannot change once the recipe is saved.' }) : '<p class="hint">Link name: <b>' + esc(e.id) + '</b> (links to this card use it)</p>') +
      '<div class="mg-two">' + field('mg-no', 'Card number', 'no', d.no || '', { max: 8, mode: 'numeric' }) +
      '<div class="field"><label class="label" for="mg-kind">Kind</label><select id="mg-kind" class="search" data-f="kind">' + Object.keys(KIND).map(function (k) { return '<option value="' + k + '"' + (d.kind === k ? ' selected' : '') + '>' + esc(KIND[k]) + '</option>'; }).join('') + '</select></div></div>' +
      field('mg-for', 'Where it belongs', 'forLine', d.forLine || '', { max: 80, ph: 'Plate, or For the barramundi' }) +
      field('mg-yield', 'Portion or batch line', 'yield', d.yield || '', { max: 300, ph: 'Per plate, or 5 L batch' }) +
      '<label class="mg-check"><input type="checkbox" data-f="done"' + (d.done ? ' checked' : '') + '> Finished: the card and its drawings are 100% done (green frame)</label></section>';
  }
  /* More card details (3 Nov 2026): the fields that rarely change, folded away. Always drawn, hidden while folded, so a
     kept draft and a redraw keep what is in them. */
  function moreCardHTML(e) {
    var d = e.d, open = !!e.moreOpen;
    return '<div class="mg-more"><button type="button" class="btn mg-more-b" data-mg="more-card" aria-expanded="' + open + '" aria-controls="mg-more-box">' + (open ? 'Fewer card details' : 'More card details') + '</button>' +
      '<div class="mg-more-box" id="mg-more-box"' + (open ? '' : ' hidden') + '><section class="set-block mg-sec" aria-labelledby="mg-h-names"><h3 class="h3" id="mg-h-names">Other names</h3>' +
      field('mg-short', 'Short name (prep lines, optional)', 'short', d.short || '', { max: 40 }) +
      field('mg-menu', 'How the guest menu describes it (optional)', 'menu', d.menu || '', { area: true, rows: 2, max: 400 }) +
      field('mg-avc', 'Name in AVC Live (optional)', 'avc', d.avc || '', { max: 120, hint: 'So a search for the AVC name finds the card. No prices or codes here.' }) +
      field('mg-aka', 'Other names staff search for (optional)', 'aka', d.aka || '', { max: 200 }) + '</section>' +
      menuHTML(e) + boxesHTML(e) + '</div></div>';
  }
  /* Ingredients (recipe editor, 3 Nov 2026, head chef's choice): the amount and the name are typed in the row; the note,
     the recipe link, the allergens and moving open from the row's arrow (e.open is the open row). The row shows what is
     behind the arrow in one short line. */
  var CHEV = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';
  // hand: the recipe sets its allergens by hand, so a row's own allergens do not reach the card
  function ingSum(i, hand) {
    var bits = i.link ? ['<span class="tag mg-ing-ln">' + esc(linkLabel(i.link)) + '</span>'] : (i.tags || []).map(function (t) { return '<span class="tag' + (/\?$/.test(t) ? ' maybe' : '') + '">' + esc(t) + '</span>'; });
    if (!bits.length && !hand) bits.push(i.none ? '<span>No allergens</span>' : '<span class="tag maybe">Not checked</span>');
    if (trimStr(i.note)) bits.push('<span class="mg-ing-note">' + esc(i.note) + '</span>');
    return '<span class="mg-ing-sum">' + bits.join('') + '</span>';
  }
  var ingPanelMedia = window.matchMedia('(min-width: 1150px)');
  function ingDetailHTML(e, k) {
    var i = e.d.ingredients[k], n = e.d.ingredients.length;
    return '<div class="mg-ing-open" id="mg-ing-detail-' + k + '">' +
      '<div class="field mg-ing-field"><label class="label" for="mg-note-' + k + '">Note</label><input id="mg-note-' + k + '" class="search" data-f="ing.' + k + '.note" placeholder="For example: bought in, 170 g" maxlength="200" value="' + esc(i.note || '') + '"></div>' +
      '<div class="field mg-ing-field"><label class="label" for="mg-link-' + k + '">Recipe link</label><div class="mg-linkbox">' + linkBox('ing.' + k + '.link', i.link || '', 'mg-link-' + k, 'Recipe link, ingredient ' + (k + 1)) + '</div>' +
      '<span class="hint">A linked ingredient is tappable on the card and takes its allergens from its own recipe.</span></div>' +
      (i.link ? '' : '<div class="field"><span class="label">Allergens</span>' + tagChips(i.tags, 'ing', k, i.none, e.handTags) + '</div>') +
      '<div class="btn-row mg-mini">' + (k ? '<button type="button" class="btn" data-mg="ing-up" data-i="' + k + '" aria-label="Move ingredient ' + (k + 1) + ' up">Move up</button>' : '') +
      (k < n - 1 ? '<button type="button" class="btn" data-mg="ing-down" data-i="' + k + '" aria-label="Move ingredient ' + (k + 1) + ' down">Move down</button>' : '') +
      '<button type="button" class="p-x lk-del" data-mg="ing-del" data-i="' + k + '" aria-label="' + (armed('ing-del:' + k) ? 'Tap again to remove' : 'Remove') + ' ingredient ' + (k + 1) + '">' + (armed('ing-del:' + k) ? 'Tap again to remove' : 'Remove') + '</button></div></div>';
  }
  function ingPanelHTML(e, k) {
    return '<aside class="mg-ing-panel" aria-labelledby="mg-ing-panel-name"><header class="mg-ing-panel-head"><div>' +
      '<span class="label">Ingredient ' + (k + 1) + '</span><h3 class="h3" id="mg-ing-panel-name">' +
      esc(trimStr(e.d.ingredients[k].name) || 'Ingredient details') + '</h3></div>' +
      '<button type="button" class="btn" data-mg="ing-close" data-i="' + k + '">Close</button></header>' +
      ingDetailHTML(e, k) + '</aside>';
  }
  function ingHTML(e, side) {
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-ing"><div class="mg-sec-head"><h3 class="h3" id="mg-h-ing">Ingredients</h3>' + scaleBtn(e) + '</div>' +
      multiplierHTML(e) +
      '<p class="hint">Type the amount and the name in the row. The arrow opens the note, the recipe link, the allergens and moving.</p>' +
      '<ol class="mg-ings">' + e.d.ingredients.map(function (i, k) {
        var open = e.open === k, nm = trimStr(i.name) || 'ingredient ' + (k + 1);
        return '<li class="mg-ing' + (open ? ' open' : '') + '"><div class="mg-ing-top"><span class="mg-n" aria-hidden="true">' + (k + 1) + '</span>' +
          '<input class="search mg-q" data-f="ing.' + k + '.q" aria-label="Amount, ingredient ' + (k + 1) + '" placeholder="Amount" maxlength="40" value="' + esc(i.q || '') + '">' +
          '<input class="search mg-nm" data-f="ing.' + k + '.name" aria-label="Ingredient ' + (k + 1) + '" placeholder="Ingredient" maxlength="120" value="' + esc(i.name || '') + '">' +
          '<button type="button" class="mg-ing-more" data-mg="ing-open" data-i="' + k + '" aria-expanded="' + open + '"' +
          (open ? ' aria-controls="mg-ing-detail-' + k + '"' : '') + ' aria-label="' + esc('Note, link, allergens and moving for ' + nm) + '">' + CHEV + '</button></div>' + ingSum(i, e.handTags) +
          (open && !side ? ingDetailHTML(e, k) : '') + '</li>';
      }).join('') + '</ol><div class="btn-row"><button type="button" class="btn" data-mg="ing-add">Add an ingredient</button></div></section>';
  }
  function canScale() { return !!(P.bookEdit() && window.LK_AMT && window.LK_AMT.scale); }
  // Scale amounts opens the multiplier (3 Nov 2026): it stays open while it has something to say
  function scaleOpen(e) { return !!(e.scaleOpen || e.scaled || e.scaleMsg); }
  function scaleBtn(e) { return canScale() ? '<button type="button" class="btn mg-scale" data-mg="scale" aria-expanded="' + scaleOpen(e) + '" aria-controls="mg-scale-box">Scale amounts</button>' : ''; }
  function multiplierHTML(e) {
    if (!canScale() || !scaleOpen(e)) return '';
    return '<div class="mg-scale-box" id="mg-scale-box"><div class="mg-two">' + field('mg-multiplier', 'Multiply amounts by', 'multiplier', e.multiplier == null ? '2' : e.multiplier, { mode: 'decimal', max: 16, hint: 'For example: 2 doubles them, 0.5 halves them.' }) +
      '<div class="btn-row"><button type="button" class="btn" data-mg="multiply"' + (e.saving ? ' disabled' : '') + '>Apply multiplier</button>' +
      (e.scaled ? '<button type="button" class="p-x" data-mg="multiply-undo"' + (e.saving ? ' disabled' : '') + '>Undo multiplier</button>' : '') + '</div></div>' +
      '<p class="hint">Applies to the ingredient amounts currently in this form. Check the portion or batch line and method yourself, then Save.</p>' +
      (e.scaleMsg ? '<p class="hint" role="status">' + esc(e.scaleMsg) + '</p>' : '') +
      (e.scaleSkipped && e.scaleSkipped.length ? '<p class="hint">Check by hand: ' + e.scaleSkipped.map(esc).join('; ') + '.</p>' : '') + '</div>';
  }
  function multiply(e) {
    if (e.saving || !P.bookEdit() || !window.LK_AMT || !window.LK_AMT.scale) return;
    var typed = String(e.multiplier == null ? '2' : e.multiplier).trim(), factor = Number(typed.replace(',', '.'));
    if (!/^\d*(?:[.,]\d+)?$/.test(typed) || !isFinite(factor) || factor <= 0) {
      e.scaleMsg = 'Enter a number greater than 0, such as 2 or 0.5.'; draw(); focusId('mg-multiplier'); return;
    }
    if (factor === 1) { e.scaleMsg = 'Amounts are unchanged. Choose a multiplier other than 1.'; draw(); return; }
    var changed = [], skipped = [];
    e.d.ingredients.forEach(function (ing) {
      var q = ing.q || '', out = window.LK_AMT.scale(q, factor);
      if (out === null) { skipped.push((ing.name || 'Unnamed ingredient') + ': ' + (q || 'no amount')); return; }
      if (out !== q) { changed.push({ ing: ing, before: q, after: out }); ing.q = out; }
    });
    e.scaleSkipped = skipped;
    e.scaleMsg = changed.length ? changed.length + ' ingredient amounts multiplied by ' + factor + '. Review them, then Save.' : 'No amounts could be multiplied. Check them by hand.';
    // a second multiplier before Undo keeps each amount from before the first one, so Undo goes back to it
    if (changed.length) {
      var was = e.scaled || [];
      changed.forEach(function (c) {
        var had = was.filter(function (x) { return x.ing === c.ing; })[0];
        if (!had) was.push(c);
        else { if (had.after !== c.before) had.before = c.before; had.after = c.after; }
      });
      e.scaled = was; e.multiplier = '1'; unarm(); keepNow();
    }
    draw();
  }
  function methodHTML(e) {
    var d = e.d, secs = d.sections || [], n = secs.length;
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-method"><h3 class="h3" id="mg-h-method">Method</h3>' +
      '<p class="hint">One step per line. Staff tick the steps off on the card.</p>' +
      secs.map(function (sc, k) {
        return '<div class="mg-step-sec">' + field('mg-st-' + k, 'Section title', 'sec.' + k + '.title', sc.title, { max: 80, ph: 'Method, Cooking, Plating' }) +
          field('mg-ss-' + k, 'Steps', 'sec.' + k + '.steps', sc.steps.join('\n'), { area: true, rows: Math.max(4, sc.steps.length + 1) }) +
          '<div class="btn-row mg-mini">' + (k ? '<button type="button" class="p-x" data-mg="sec-up" data-i="' + k + '">Up</button>' : '') +
          (k < n - 1 ? '<button type="button" class="p-x" data-mg="sec-down" data-i="' + k + '">Down</button>' : '') +
          '<button type="button" class="p-x lk-del" data-mg="sec-del" data-i="' + k + '">' + (armed('sec-del:' + k) ? 'Tap again to remove' : 'Remove this section') + '</button></div></div>';
      }).join('') + '<div class="btn-row"><button type="button" class="btn" data-mg="sec-add">Add a section</button></div></section>';
  }
  function rollTags(ro) { return ro.contains.concat(ro.check.map(function (a) { return a + '?'; })); }
  function allergenHTML(e) {
    var d = e.d, clean = cleanRecipe(e), ro = A.rollFor(clean), now = A.tags(e.id), next = rollTags(ro), unk = ro.unchecked || [];
    var users = A.usedIn(e.id).map(function (id) { return id; });
    var body;
    if (e.handTags) {
      body = '<div class="mg-hand">' + ALLERGENS.map(function (a) {
        var has = (d.contains || []).filter(function (x) { return x.allergen === a; })[0], may = (d.check || []).filter(function (x) { return x.allergen === a; })[0], cur = has ? 'contains' : may ? 'check' : '', from = (has || may || {}).from || '';
        return '<div class="mg-hand-row"><span class="mg-hand-a">' + esc(a) + '</span><select class="search" data-f="hand.' + esc(a) + '" aria-label="' + esc(a) + '"><option value=""' + (!cur ? ' selected' : '') + '>Not in it</option><option value="contains"' + (cur === 'contains' ? ' selected' : '') + '>Has it</option><option value="check"' + (cur === 'check' ? ' selected' : '') + '>May have it</option></select>' +
          (cur ? '<input class="search" data-f="handfrom.' + esc(a) + '" aria-label="' + esc(a) + ' comes from" placeholder="From which part" maxlength="200" value="' + esc(from) + '">' : '') + '</div>';
      }).join('') + '</div>';
    } else body = '<p class="hint">Worked out from the allergens tagged on each ingredient, and from the recipes linked.</p>';
    var change = JSON.stringify(now) === JSON.stringify(next) ? '' : '<p class="mg-change" role="status"><b>After saving:</b> ' + esc(next.length ? next.join(', ') : 'none') + (now.length || !e.isNew ? ' (now: ' + esc(now.length ? now.join(', ') : 'none') + ')' : '') + '</p>';
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-alg"><h3 class="h3" id="mg-h-alg">Allergens</h3>' +
      '<div class="chips" role="group" aria-label="How the allergens are set"><button type="button" class="chip' + (armed('hand') ? ' lk-del' : '') + '" data-mg="hand" data-v="0" aria-pressed="' + !e.handTags + '">' + (armed('hand') ? 'Tap again: hand-set allergens go' : 'Worked out from the ingredients') + '</button><button type="button" class="chip" data-mg="hand" data-v="1" aria-pressed="' + e.handTags + '">Set by hand</button></div>' +
      (e.handTags ? '<p class="hint">This recipe sets its allergens by hand, so the ingredient tags do not change them.</p>' : '') + body +
      '<div class="mg-alg-now"><span class="label">The card shows</span><span class="chips">' + (next.length ? next.map(function (t) { return '<span class="tag' + (/\?$/.test(t) ? ' maybe' : '') + '">' + esc(t) + '</span>'; }).join('') : '<span class="hint">' + (unk.length ? 'None found yet' : 'No allergens') + '</span>') + '</span>' +
      (ro.missing.length ? '<p class="hint">Not complete: ' + esc(ro.missing.join(', ')) + ' has no card yet.</p>' : '') +
      (unk.length ? '<p class="mg-unk" role="note"><b>Not checked yet:</b> ' + esc(unk.join(', ')) + '. The card says Allergens not checked yet until each has its allergens or No allergens.</p>' : '') + '</div>' + change +
      (users.length ? '<p class="hint">Used in ' + esc(users.map(nameOf).join(', ')) + ': their allergens follow this recipe.</p>' : '') +
      field('mg-lnote', 'Label note (optional)', 'labelNote', d.labelNote || '', { max: 300, ph: 'For example: check the bun label for sesame' }) + '</section>';
  }
  function boxesHTML(e) {
    var d = e.d, tip = d.tip || { title: '', text: '' }, sf = d.safety || { title: '', text: '' };
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-box"><h3 class="h3" id="mg-h-box">Boxes on the card (optional)</h3>' +
      '<div class="mg-two">' + field('mg-tipt', 'Tip box title', 'tip.title', tip.title, { max: 80, ph: 'iCombi' }) + field('mg-sft', 'Safety box title', 'safety.title', sf.title, { max: 80, ph: 'Hot oil' }) + '</div>' +
      field('mg-tipx', 'Tip box words', 'tip.text', tip.text, { area: true, rows: 2, max: 1000 }) +
      field('mg-sfx', 'Safety box words (orange)', 'safety.text', sf.text, { area: true, rows: 2, max: 1000 }) + '</section>';
  }
  function menuHTML(e) {
    if (!DISH[e.d.kind]) return '';
    var titles = A.menuTitles(), sec = e.menu.sec, ids = ((D.menuOrder || []).filter(function (s) { return s.title === sec; })[0] || { ids: [] }).ids.filter(function (id) { return id !== e.id; });
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-menu"><h3 class="h3" id="mg-h-menu">On the guest menu</h3>' +
      '<div class="field"><label class="label" for="mg-msec">Menu section</label><select id="mg-msec" class="search" data-f="menu.sec"><option value=""' + (!sec ? ' selected' : '') + '>Not on the guest menu (Other dishes)</option>' +
      titles.map(function (t) { return '<option value="' + esc(t) + '"' + (t === sec ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
      (sec ? '<div class="field"><label class="label" for="mg-mafter">Comes after</label><select id="mg-mafter" class="search" data-f="menu.after"><option value="^"' + (e.menu.after === '^' ? ' selected' : '') + '>First in the section</option>' +
        ids.map(function (id) { return '<option value="' + esc(id) + '"' + (e.menu.after === id ? ' selected' : '') + '>' + esc(nameOf(id)) + '</option>'; }).join('') +
        '<option value="$"' + (e.menu.after === '$' ? ' selected' : '') + '>Last in the section</option></select></div>' : '') + '</section>';
  }
  // the head chef's own drawings ('@<id>') for a slot, from this device's copy of the book
  function bookArts(slot) { return X.arts().filter(function (x) { return x.slot === slot && !x.removed; }).sort(function (a, b) { return (a.rid === M.ed.id ? 0 : 1) - (b.rid === M.ed.id ? 0 : 1) || a.name.localeCompare(b.name); }); }
  function drawBtns(e, slot, cur) {
    var mine = cur && cur.charAt(0) === '@';
    return '<div class="btn-row mg-mini">' + (mine ? '<button type="button" class="btn" data-mg="draw" data-v="' + esc(cur.slice(1)) + '">Change it in the studio</button>' : '') +
      '<button type="button" class="' + (mine ? 'p-x' : 'btn') + '" data-mg="draw" data-v="new:' + slot + '" aria-label="' + (mine ? 'Start a new ' : 'Draw the ') + (slot === 'plate' ? 'plate' : slot === 'pan' ? 'pan' : slot === 'side' ? 'side view' : 'build drawing') + ' in the studio">' + (mine ? 'Start a new one' : 'Draw it in the studio') + '</button></div>';
  }
  /* Drawings (3 Nov 2026, recipe editor): one card per drawing with its picture, and the choice of drawing by name (the
     book's file names stay out of sight). The pictures come from LK_ART: the book's own, or drawings made in the book,
     which js/overlay.js has already cleaned. */
  function slotPic(k, slot) {
    var ART = window.LK_ART || {}, v = slot === 'side' ? (ART.sides || {})[k] : (ART.diagrams || {})[k];
    return v && /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/.test(v.viewBox || '') ? '<svg class="mg-dpic-svg" viewBox="' + esc(v.viewBox) + '" aria-hidden="true" focusable="false">' + v.body + '</svg>' : '';
  }
  function drawCard(title, pic, what, inner) {
    return '<div class="mg-dcard"><div class="mg-dpic">' + (pic || '<span class="hint">No drawing yet</span>') + '</div><div class="mg-dbody"><h4 class="mg-dh">' + esc(title) + '</h4><p class="hint">' + esc(what) + '</p>' + inner + '</div></div>';
  }
  function drawingHTML(e) {
    var d = e.d, dish = !!DISH[d.kind], keys = A.artKeys(), list = dish ? keys.plates : keys.pans, preview = cleanRecipe(e), slot = dish ? 'plate' : 'pan';
    var mineOpts = function (sl, cur) { var l = bookArts(sl); return l.length ? '<optgroup label="Drawn in the book">' + l.map(function (x) { return '<option value="@' + esc(x.id) + '"' + (cur === '@' + x.id ? ' selected' : '') + '>' + esc(x.name || x.id) + '</option>'; }).join('') + '</optgroup>' : ''; };
    var opts = '<option value=""' + (!d.art ? ' selected' : '') + '>No drawing yet (a blank ' + (dish ? 'plate' : 'pan') + ')</option>' + mineOpts(slot, d.art) + '<optgroup label="The book\'s own">' + list.map(function (k) { return '<option value="' + esc(k) + '"' + (d.art === k ? ' selected' : '') + '>' + esc(artName(k)) + '</option>'; }).join('') + '</optgroup>';
    var dopts = '<option value=""' + (!d.diagram ? ' selected' : '') + '>None</option>' + mineOpts('build', d.diagram) + '<optgroup label="The book\'s own">' + keys.diagrams.map(function (k) { return '<option value="' + esc(k) + '"' + (d.diagram === k ? ' selected' : '') + '>' + esc(artName(k)) + '</option>'; }).join('') + '</optgroup>';
    var bookSide = !!(window.LK_ART && window.LK_ART.sides && window.LK_ART.sides[e.id]);
    var sopts = '<option value=""' + (!d.side ? ' selected' : '') + '>' + (bookSide ? 'The book\'s own side view' : 'None') + '</option>' + mineOpts('side', d.side);
    var first = e.isNew ? '<p class="hint">Save the recipe first, then draw it in the studio.</p>' : '';
    var whatOf = function (cur, none) { if (!cur) return none; var mine = cur.charAt(0) === '@' && X.arts().filter(function (x) { return x.id === cur.slice(1); })[0]; return mine ? 'Drawn in the book: ' + (mine.name || mine.id) : 'The book\'s drawing of ' + artName(cur); };
    var sideKey = d.side || (bookSide ? e.id : ''), plateBox = dish ? pinsHTML(e, preview) : '<div class="mg-art-one">' + A.art(preview, 'mg-art') + '</div>';
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-draw"><h3 class="h3" id="mg-h-draw">Drawings</h3>' + first +
      '<div class="mg-dplate"><h4 class="mg-dh">' + (dish ? 'On the plate' : 'In the pan') + '</h4><p class="hint">' + esc(whatOf(d.art, 'No drawing yet: a blank ' + (dish ? 'plate' : 'pan') + '.')) + '</p>' +
      (e.isNew ? '' : drawBtns(e, slot, d.art)) + plateBox +
      '<div class="field"><label class="label" for="mg-art">Use another drawing</label><select id="mg-art" class="search" data-f="art" data-redraw="1">' + opts + '</select></div></div>' +
      '<div class="mg-dcards">' +
      drawCard('From the side', slotPic(sideKey, 'side'), whatOf(d.side, bookSide ? 'The book\'s own side view.' : 'None yet.'), (e.isNew ? '' : drawBtns(e, 'side', d.side)) +
        '<div class="field"><label class="label" for="mg-side">Use another drawing</label><select id="mg-side" class="search" data-f="side">' + sopts + '</select></div>') +
      drawCard('Build or technique', slotPic(d.diagram, 'build'), whatOf(d.diagram, 'None yet.'), (e.isNew ? '' : drawBtns(e, 'build', d.diagram)) +
        '<div class="field"><label class="label" for="mg-diag">Use another drawing</label><select id="mg-diag" class="search" data-f="diagram">' + dopts + '</select></div>') +
      '</div></section>';
  }
  // a recipe's name for its drawing, without the book's file name (the file name only when two recipes share a name)
  function artName(k) {
    var r = A.byId(k), part = '';
    // a build or technique drawing is named after its recipe: burger-build is Chicken Burger, build
    if (!r) { var m = /^(.+?)-(build|diagram|side|technique)$/.exec(k || ''); r = m && A.byId(m[1]); part = m ? ', ' + m[2] : ''; }
    if (!r) return String(k || '').replace(/-/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); });
    var same = D.recipes.filter(function (x) { return x.name === r.name; }).length > 1;
    return r.name + part + (same ? ' (' + k + ')' : '');
  }
  /* Plate labels on the Pass: drag a pin on the drawing, or type its place. */
  function pinsHTML(e, preview) {
    var pins = e.d.pins || [];
    return '<div class="mg-stage" data-mg-stage="1">' + A.art(preview, 'mg-art') + pins.map(function (p, k) {
      return '<button type="button" class="mg-pin' + (e.pinOpen === k ? ' on' : '') + '" style="left: ' + p.x + '%; top: ' + p.y + '%" data-mg="pin-pick" data-i="' + k + '" aria-label="' + esc('Label ' + (k + 1) + ': ' + (p.label || 'no name') + '. Drag to move') + '">' + (k + 1) + '</button>';
    }).join('') + '</div><p class="hint">Plate labels on the Pass: drag a number to where its part sits. Tap one to change it.</p>' +
      '<ol class="mg-pins">' + pins.map(function (p, k) {
        var open = e.pinOpen === k;
        return '<li class="mg-pinrow' + (open ? ' on' : '') + '"><div class="mg-ing-top"><span class="mg-n" aria-hidden="true">' + (k + 1) + '</span>' +
          '<input class="search" data-f="pin.' + k + '.label" aria-label="Label ' + (k + 1) + '" placeholder="Label" maxlength="60" value="' + esc(p.label || '') + '">' +
          '<button type="button" class="p-x" data-mg="pin-pick" data-i="' + k + '" aria-expanded="' + open + '">' + (open ? 'Less' : 'More') + '</button></div>' +
          (open ? '<input class="search" data-f="pin.' + k + '.note" aria-label="Note, label ' + (k + 1) + '" placeholder="What staff read when they tap it" maxlength="400" value="' + esc(p.note || '') + '">' +
            linkBox('pin.' + k + '.link', p.link || '', '', 'Opens recipe, label ' + (k + 1)) +
            '<div class="mg-two"><label class="field"><span class="label">Across %</span><input class="search" inputmode="decimal" data-f="pin.' + k + '.x" value="' + esc(p.x) + '"></label>' +
            '<label class="field"><span class="label">Down %</span><input class="search" inputmode="decimal" data-f="pin.' + k + '.y" value="' + esc(p.y) + '"></label></div>' +
            '<div class="field"><label class="label" for="mg-pside-' + k + '">Label side</label><select id="mg-pside-' + k + '" class="search" data-f="pin.' + k + '.side"><option value=""' + (!p.side ? ' selected' : '') + '>Where it fits</option><option value="left"' + (p.side === 'left' ? ' selected' : '') + '>Left</option><option value="right"' + (p.side === 'right' ? ' selected' : '') + '>Right</option></select></div>' +
            (p.link ? '<p class="hint">Opens its recipe; its allergens come from there.</p>' : '<span class="label">Allergens in this part</span>' + tagChips(p.tags, 'pin', k) + '<p class="hint">These are the label\'s own tags, apart from the ingredient list.</p>') +
            '<div class="btn-row mg-mini"><button type="button" class="p-x lk-del" data-mg="pin-del" data-i="' + k + '">' + (armed('pin-del:' + k) ? 'Tap again to remove' : 'Remove this label') + '</button></div>' : '') + '</li>';
      }).join('') + '</ol><div class="btn-row"><button type="button" class="btn" data-mg="pin-add">Add a label</button></div>';
  }
  function histHTML(e) {
    if (e.isNew) return '';
    var h = e.hist;
    // a failed read (the consistency sweep, step 2, 20 Nov 2026): the shared line, its Try again reads them again
    var list = h === 'loading' ? loading('Reading earlier versions...', 'recipes', 2) : h === 'error' ? histErr((e.histSig ? 'No signal. ' : '') + 'Could not read the earlier versions.') :
      h ? (h.length ? '<ol class="mg-hist">' + h.map(function (x, k) {
        return '<li><span><b>Version ' + esc(x.v) + '</b> · ' + esc(x.when) + (x.who ? ' · ' + esc(x.who) : '') + (x.name ? ' · ' + esc(x.name) : '') + '</span><button type="button" class="p-x' + (armed('hist-use:' + k) ? ' lk-del' : '') + '" data-mg="hist-use" data-i="' + k + '">' + (armed('hist-use:' + k) ? 'Not saved. Tap again' : 'Open this version') + '</button></li>';
      }).join('') + '</ol><p class="hint">Opening a version puts it in the form. Save to make it the card again.</p>' : '<p class="hint">No earlier versions yet.</p>') : '';
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-hist"><h3 class="h3" id="mg-h-hist">Earlier versions</h3>' + list +
      (h ? '' : '<div class="btn-row"><button type="button" class="btn" data-mg="hist">Show earlier versions</button></div>') + '</section>';
  }
  /* Show in the book and Special (head chef, 27 Oct 2026): two switches at the top of the form, saved with Save.
     Hidden keeps the recipe (removed); Special puts a dish in the Specials menu section (LK_APP.specials), which the
     Pass and Tiles show first with its own chip. Turning Special off puts the dish back where it was when the form opened. */
  function swRow(act, on, title, sub) {
    return '<button type="button" class="mg-sw" role="switch" aria-checked="' + on + '" data-mg="' + act + '"><span class="mg-sw-t"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span><span class="mg-sw-k" aria-hidden="true"></span></button>';
  }
  function isSpecial(e) { return e.menu.sec === A.specials; }
  function swHTML(e) {
    var shown = !e.meta.removed, sp = isSpecial(e);
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-sw"><h3 class="h3" id="mg-h-sw">In the book</h3><div class="mg-sws">' +
      swRow('sw-show', shown, 'Show in the book', shown ? 'Staff see this recipe.' : 'Hidden: staff do not see it. It is kept and can be shown again. Links to it show "Card to come".') +
      (DISH[e.d.kind] ? swRow('sw-special', sp, 'Special', sp ? 'In Specials, first on the Pass and Tiles.' : 'Not a special.') : '') +
      '</div>' + (dirty() ? '<p class="hint">Save to make the change.</p>' : '') + '</section>';
  }
  /* The newer cards (14 Dec 2026, docs/recipe-newer-card-options/brief.md). Waiting: the owner changed the card after
     the head chef's version and the book still shows his; he chooses here, with what changed in front of him. Taken:
     the book shows the newer card by itself; his version is kept and comes back in one tap and a Save. */
  function newerHTML(e, st) {
    if (e.isNew || e.savedAt) return '';
    var wh = newerWhen(e.id), who = 'The owner updated this recipe' + (wh ? ' on ' + wh : ''), v = st.v ? 'your version ' + st.v : 'your version';
    if (st.fileChanged && !e.meta.off) {
      var lines = newerLines(e.id), more = lines.length > 6 ? lines.length - 6 : 0, mc = X.mine ? X.mine(e.id) : null;
      // his version has a drawing made in the book (owner, 15 Dec 2026): the newer card has not got it
      var drawn = !!(mc && mc.r && ['art', 'side', 'diagram'].some(function (k) { return typeof mc.r[k] === 'string' && mc.r[k].charAt(0) === '@'; }));
      return '<div class="box beige mg-newer" role="note"><span class="label">A newer card is waiting</span><div>' + esc(who) + ', after ' + esc(v) + '. The book still shows yours.</div>' +
        (lines.length ? '<p class="hint">The newer card:</p><ul class="mg-newer-lines">' + lines.slice(0, 6).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + (more ? '<li>and ' + more + ' more</li>' : '') + '</ul>' : '') +
        '<div class="btn-row"><button type="button" class="btn dark' + (armed('off') ? ' lk-del' : '') + '" data-mg="off">' + (armed('off') ? 'Tap again: show the newer card' : 'Show the newer card') + '</button>' +
        '<button type="button" class="btn" data-mg="keep-mine">Keep mine</button></div>' +
        '<p class="hint">Keep mine: the card stays as yours, and the owner\'s changes are replaced at the next update. Your version stays in Earlier versions either way.</p>' +
        (drawn ? '<p class="hint mg-newer-drawn">Your version has a drawing made in the book. The newer card shows the card\'s own drawing instead, or none, until it is drawn again.</p>' : '') + '</div>';
    }
    if (e.taken && st.taken && !dirty()) {
      return '<div class="box mg-newer" role="note"><span class="label">Newer card showing</span><div>' + esc(who) + ', after ' + esc(v) + '. The book shows the newer card, and ' + esc(v) + ' is kept.</div>' +
        '<div class="btn-row"><button type="button" class="btn" data-mg="mine-use">Use my version again</button></div></div>';
    }
    return '';
  }
  function moreHTML(e) {
    if (e.isNew) return '';
    var st = status(e.id), base = X.pristine(e.id), out = '';
    if (base && !e.meta.off && !st.taken && !st.fileChanged && (st.changed || e.meta.v)) out += '<div class="btn-row"><button type="button" class="btn' + (armed('off') ? ' lk-del' : '') + '" data-mg="off">' + (armed('off') ? 'Tap again: show the book file\'s copy' : 'Go back to the book file\'s copy') + '</button></div><p class="hint">Staff then see the recipe as js/data.js has it. This version stays in the earlier versions.</p>';
    if (!out) return '';
    return '<section class="set-block mg-sec" aria-labelledby="mg-h-more"><h3 class="h3" id="mg-h-more">The book file</h3>' + out + '</section>';
  }
  /* Chapters (recipe editor, 3 Nov 2026, head chef's choice): the form in six short parts, a rail on a computer and a row
     of pills on a phone. Every chapter is drawn and the others are hidden, so a kept draft, an error link and the focus
     after a redraw find their box wherever it is. A chapter shows a dot for a change not saved and ! for a fix. */
  var CHS = [['ing', 'Ingredients'], ['method', 'Method'], ['alg', 'Allergens'], ['draw', 'Drawings'], ['card', 'Card details'], ['hist', 'Earlier versions']];
  var CH_KEYS = { ing: ['ingredients'], method: ['sections'], alg: ['contains', 'check', 'labelNote'], draw: ['art', 'side', 'diagram', 'pins'] };
  var AT_CH = { 'mg-name': 'card', 'mg-id': 'card', 'mg-h-ing': 'ing', 'mg-h-method': 'method' };
  function chOf(e) { return e.ch || (e.isNew ? 'card' : 'ing'); }
  function chChanged(e) {
    var was = JSON.parse(e.snap), d0 = was[0] || {}, d = e.d, out = {}, known = {};
    Object.keys(CH_KEYS).forEach(function (k) {
      out[k] = CH_KEYS[k].some(function (f) {
        known[f] = 1;
        var before = d0[f], after = d[f];
        if (f === 'ingredients') { before = ingredientsForComparison(before); after = ingredientsForComparison(after); }
        return comparisonJSON(after) !== comparisonJSON(before);
      });
    });
    out.card = Object.keys(Object.assign({}, d0, d)).some(function (f) { return !known[f] && comparisonJSON(d[f]) !== comparisonJSON(d0[f]); }) || comparisonJSON(e.menu) !== comparisonJSON(was[1]) || e.meta.removed !== was[2];
    out.hist = e.meta.off !== was[3];
    return out;
  }
  function chSum(e, k) {
    var d = e.d;
    if (k === 'ing') return d.ingredients.length + (d.ingredients.length === 1 ? ' line' : ' lines');
    if (k === 'method') { var st = (d.sections || []).reduce(function (m, s) { return m + s.steps.length; }, 0); return (d.sections || []).length + ((d.sections || []).length === 1 ? ' section, ' : ' sections, ') + st + (st === 1 ? ' step' : ' steps'); }
    if (k === 'alg') { var ar = A.rollFor(cleanRecipe(e)), t = rollTags(ar); return (t.length ? t.join(', ') : (ar.unchecked || []).length ? 'None found yet' : 'None') + ((ar.unchecked || []).length ? ', not checked yet' : ''); }
    if (k === 'draw') { var w = [d.art ? (DISH[d.kind] ? 'plate' : 'pan') : '', d.side ? 'side' : '', d.diagram ? 'build' : ''].filter(Boolean); return (w.length ? w.join(', ') : 'None yet') + (DISH[d.kind] ? ', ' + (d.pins || []).length + ((d.pins || []).length === 1 ? ' label' : ' labels') : ''); }
    if (k === 'card') return 'Card ' + (trimStr(d.no) || '-') + ', ' + (e.meta.removed ? 'hidden' : 'shown') + (e.menu.sec === A.specials ? ', special' : '');
    return e.meta.v ? 'Version ' + e.meta.v : 'The book file';
  }
  function chNavHTML(e) {
    var cur = chOf(e), chg = chChanged(e), bad = {};
    (e.errs || []).forEach(function (x) { bad[AT_CH[x.at] || (/^mg-ss-/.test(x.at) ? 'method' : 'card')] = 1; });
    return '<nav class="mg-chs" aria-label="Parts of this recipe">' + CHS.filter(function (c) { return !(c[0] === 'hist' && e.isNew); }).map(function (c, n) {
      var k = c[0];
      return '<button type="button" class="mg-chb" data-mg="ch" data-v="' + k + '" data-i="' + n + '"' + (cur === k ? ' aria-current="true"' : '') + '><span class="mg-chn">' + c[1] + '</span><small>' + esc(chSum(e, k)) + '</small>' +
        (bad[k] ? '<span class="mg-chx" aria-hidden="true">!</span><span class="visually-hidden">, needs a fix</span>' : chg[k] ? '<span class="mg-chd" aria-hidden="true"></span><span class="visually-hidden">, changed, not saved</span>' : '') + '</button>';
    }).join('') + '</nav>';
  }
  function conflictSaveWords(clash, item) {
    if (!clash) return '';
    var api = B(), rec = clash.rec, ownSave = !!(rec && rec.by && rec.by === api.who());
    var by = ownSave ? ' by you' : clash.who ? ' by ' + esc(clash.who) : '';
    var date = when(rec && rec.upd), at = date ? ' at ' + esc(date) : '';
    var v = esc(clash.v), drawing = item === 'drawing';
    if (clash.older) return 'This is an older draft. ' +
      (clash.v ? 'The saved ' + item + ' is version ' + v + (clash.who ? ', by ' + esc(clash.who) : '') + at + '. ' : '') +
      'Check the ' + (drawing ? 'drawing' : 'recipe card') + ' before you save over it.';
    var count = clash.v - clash.fromVersion;
    if (count > 1) return 'This ' + item + ' has ' + count + ' newer versions. The last was saved' + by + at + ' (version ' + v + ').';
    if (drawing && !ownSave) return 'Version ' + v + ' of this drawing was saved' + by + at + ' after you opened it.';
    return 'Version ' + v + ' was saved' + by + at + ' after you opened this ' + item + '.';
  }
  function editorHTML() {
    var e = M.ed;
    if (e.missing !== undefined) return '<div class="mg-wrap"><h2 id="rtitle" tabindex="-1">Recipe not found</h2><p>There is no recipe "' + esc(e.missing) + '" in the book.</p></div>';
    var d = e.d, st = e.isNew ? null : status(e.id);
    var head = '<div class="mg-head"><h2 id="rtitle" tabindex="-1">' + esc(e.isNew ? (d.name ? 'New: ' + d.name : 'New recipe') : 'Change ' + d.name) + '</h2>' +
      (st && !e.isNew && A.byId(e.id) ? '<a class="p-x" href="#/r/' + encodeURIComponent(e.id) + '">Open the card</a>' : '') + '</div>';
    var kept = e.kept ? '<div class="box beige mg-kept" role="note"><span class="label">Changes not saved yet</span><div>This device kept changes to this recipe from ' + esc(B().dayShort(e.kept.at) + ' ' + B().clock(e.kept.at)) + '.</div>' +
      '<div class="btn-row"><button type="button" class="btn dark" data-mg="kept-use">Keep editing them</button><button type="button" class="btn lk-del" data-mg="kept-drop">' + (armed('kept-drop') ? 'Tap again to throw them away' : 'Throw them away') + '</button></div></div>' : '';
    var fileNote = st ? newerHTML(e, st) : '';
    var clash = !e.saving && e.conflict, conflictWords = conflictSaveWords(clash, 'recipe');
    var conflict = clash ? '<div class="warn" role="alert"><span class="label">Changed on another device</span><span>' + conflictWords + '</span>' +
      '<div class="btn-row"><button type="button" class="btn' + (armed('theirs') ? ' lk-del' : '') + '" data-mg="theirs">' + (armed('theirs') ? 'Tap again: your changes go' : 'Open theirs') + '</button><button type="button" class="btn dark" data-mg="mine">Save mine over it</button></div></div>' : '';
    var errs = e.errs.length ? '<div class="warn" role="alert"><span class="label">Not saved yet</span><ul class="mg-errs">' + e.errs.map(function (x) { return '<li><a href="#' + esc(x.at) + '" data-mg="goto" data-v="' + esc(x.at) + '">' + esc(x.msg) + '</a></li>'; }).join('') + '</ul></div>' : '';
    var warns = e.warns.length ? '<div class="box beige" role="note">' + e.warns.map(function (w) { return '<div>' + esc(w) + '</div>'; }).join('') + '</div>' : '';
    var cur = chOf(e), part = function (k, html) { return '<div class="mg-ch" data-ch="' + k + '"' + (cur === k ? '' : ' hidden') + '>' + html + '</div>'; };
    var side = cur === 'ing' && ingPanelMedia.matches && !!d.ingredients[e.open];
    return '<div class="mg-wrap mg-ed' + (side ? ' mg-with-ing-panel' : '') + '">' + linkList() + head + kept + fileNote + conflict + errs + warns +
      '<div class="mg-body">' + chNavHTML(e) + '<div class="mg-chap">' +
      part('ing', ingHTML(e, side)) + part('method', methodHTML(e)) + part('alg', allergenHTML(e)) + part('draw', drawingHTML(e)) +
      part('card', swHTML(e) + basicsHTML(e) + moreCardHTML(e)) + (e.isNew ? '' : part('hist', histHTML(e) + moreHTML(e))) + '</div>' + (side ? ingPanelHTML(e, e.open) : '') + '</div>' +
      '<div class="mg-bar sv-dock"><span class="mg-state" role="status">' + stateHTML() + '</span>' + (e.msg ? '<span class="p-err" role="alert">' + esc(e.msg) + '</span>' : '') +
      '<div class="btn-row">' + saveBtnHTML(e) +
      (dirty() ? '<button type="button" class="btn' + (armed('undo-all') ? ' lk-del' : '') + '" data-mg="undo-all">' + (armed('undo-all') ? 'Tap again to undo all' : 'Undo all changes') + '</button>' : '') + '</div></div></div>';
  }

  /* ---------- checking and saving ---------- */
  function trimStr(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  // the recipe as it is saved: tidy text, empty rows dropped, and only the fields js/data.js uses
  // the ingredients by the name they had when the form opened (the same objects stay in the list when moved or renamed)
  function bare(n) { return String(n || '').replace(/\s*\([^)]*\)/g, '').trim(); }
  function ingMap(d) { var m = {}; (d.ingredients || []).forEach(function (i) { m[bare(i.name)] = i; }); return m; }
  function labelIngredientIndex(e, name) { return (e.d.ingredients || []).indexOf(e.ing0 && e.ing0[name]); }
  function followPinName(pin, ingredient) {
    var name = ingredient && bare(ingredient.name);
    if (name && name !== pin.ing) { pin.ing = name; pin.label = name.slice(0, 60); }
  }
  function cleanPins(pins, ingredientFor) {
    return (pins || []).filter(function (p) { return trimStr(p.label); }).map(function (p) {
      var o = { label: trimStr(p.label), x: Math.round(Number(p.x) * 10) / 10, y: Math.round(Number(p.y) * 10) / 10 };
      if (p.side) o.side = p.side;
      if (p.link) o.link = p.link; else o.tags = (p.tags || []).slice();
      if (trimStr(p.note)) o.note = trimStr(p.note);
      if (p.ing) o.ing = p.ing;
      if (p.own) o.own = true;
      else if (p.ing) followPinName(o, ingredientFor(p.ing));
      return o;
    });
  }
  function carryPins(pins, ingredients, rows) {
    return pins.map(function (pin) {
      var ingredient = !pin.own && pin.ing && ingredients[rows[bare(pin.ing).toLowerCase()]];
      if (!ingredient) return pin;
      var next = Object.assign({}, pin), tags = pin.tags || [];
      followPinName(next, ingredient);
      // A chef may have added an allergen to the drawing label itself. Keep those tags and add any from the ingredient.
      var added = (ingredient.tags || []).filter(function (tag) { return tags.indexOf(tag) < 0; });
      if (added.length) next.tags = tags.concat(added);
      return next;
    });
  }
  function cleanRecipe(e) {
    var d = e.d, out = { id: e.id, kind: d.kind, no: trimStr(d.no), forLine: trimStr(d.forLine), name: trimStr(d.name), yield: trimStr(d.yield) };
    ['short', 'avc', 'menu', 'labelNote', 'aka', 'art', 'diagram', 'side'].forEach(function (k) { var v = trimStr(d[k]); if (v) out[k] = v; });
    out.ingredients = (d.ingredients || []).filter(function (i) { return trimStr(i.name) || trimStr(i.q); }).map(function (i) {
      var o = { q: trimStr(i.q), name: trimStr(i.name) };
      if (i.link) o.link = i.link;
      if (trimStr(i.note)) o.note = trimStr(i.note);
      // a linked ingredient keeps its tags too: they are its only allergens while the linked card is to come
      if (i.tags && i.tags.length) o.tags = i.tags.slice();
      // a plain line says whether it was checked (19 Nov 2026): true No allergens, false not checked yet. Saved both
      // ways, so js/overlay.js never carries the file's check onto a line the head chef left not checked.
      else if (!i.link) o.none = i.none === true;
      return o;
    });
    out.pins = cleanPins(d.pins, function (name) { return d.ingredients[labelIngredientIndex(e, name)]; });
    var secs = (d.sections || []).map(function (s) { return { title: trimStr(s.title) || 'Method', steps: (s.steps || []).map(trimStr).filter(Boolean) }; }).filter(function (s) { return s.steps.length; });
    if (secs.length) out.sections = secs;
    if (e.handTags) {
      out.contains = (d.contains || []).map(function (x) { return { allergen: x.allergen, from: trimStr(x.from) }; });
      out.check = (d.check || []).map(function (x) { return { allergen: x.allergen, from: trimStr(x.from) }; });
    }
    ['tip', 'safety'].forEach(function (k) { if (d[k] && trimStr(d[k].text)) out[k] = { title: trimStr(d[k].title) || (k === 'tip' ? 'Tip' : 'Safety'), text: trimStr(d[k].text) }; });
    if (d.done) out.done = true;
    return out;
  }
  function linkTaken(id, name, own) {
    var msg = own ? 'You already saved a recipe with the link name ' + id + '. Check it in the recipe list first. If this is a different recipe, add a word to the link name, for example ' + id + '-2.'
      : 'The link name ' + id + ' is already used by ' + name + '. Add a word to it, for example ' + id + '-2.';
    return { at: 'mg-id', msg: msg };
  }
  function check(e) {
    var d = e.d, errs = [], warns = [], ids = allIds();
    if (!trimStr(d.name)) errs.push({ at: 'mg-name', msg: 'Give the recipe a name.' });
    if (e.isNew) {
      if (!idOk(e.id)) errs.push({ at: 'mg-id', msg: 'Give the recipe a name first. The link name is made from it, for example beer-batter.' });
      else if (ids[e.id] || X.pristine(e.id)) {
        var taken = X.mine ? X.mine(e.id) : X.change(e.id);
        errs.push(linkTaken(e.id, nameOf(e.id), taken && taken.by && taken.by === B().who()));
      }
    }
    (d.ingredients || []).forEach(function (i, k) { if (trimStr(i.q) && !trimStr(i.name)) errs.push({ at: 'mg-h-ing', msg: 'Ingredient ' + (k + 1) + ' has an amount but no name.' }); });
    if ((d.ingredients || []).length > 100) errs.push({ at: 'mg-h-ing', msg: 'At most 100 ingredients.' });
    if ((d.sections || []).length > 30) errs.push({ at: 'mg-h-method', msg: 'At most 30 method sections.' });
    // the book keeps 60 steps a section and 600 characters a step (js/overlay.js tidy): say so, never cut them on Save
    (d.sections || []).forEach(function (sc, k) {
      var steps = (sc.steps || []).map(trimStr).filter(Boolean), name = 'Method, ' + (trimStr(sc.title) || 'Method');
      if (steps.length > 60) errs.push({ at: 'mg-ss-' + k, msg: name + ': 60 steps at most.' });
      steps.forEach(function (t, n) { if (t.length > 600) errs.push({ at: 'mg-ss-' + k, msg: name + ': step ' + (n + 1) + ' is over 600 characters.' }); });
    });
    var no = trimStr(d.no);
    if (no) {
      var same = Object.keys(ids).filter(function (id) { if (id === e.id) return false; var r = A.byId(id) || (X.change(id) || {}).r || X.pristine(id); return r && String(r.no) === no; });
      if (same.length) warns.push('Card number ' + no + ' is also used by ' + same.map(nameOf).join(', ') + '.');
    }
    var unk = A.rollFor(cleanRecipe(e)).unchecked || [];
    if (unk.length) warns.push('Allergens not checked yet: ' + unk.join(', ') + '. The card says so, and Free from leaves it out, until each has its allergens or No allergens.');
    if (!X.tidy(cleanRecipe(e), e.id) && !errs.length) errs.push({ at: 'mg-name', msg: 'This does not look like a recipe yet. Check the name and the kind.' });
    e.errs = errs; e.warns = warns;
    return !errs.length;
  }
  // the guest menu with this dish in the place the form says (or none when nothing moved)
  function menuAfter(e) {
    if (!DISH[e.d.kind]) return null;
    var was = e.isNew ? { sec: '', after: '' } : menuOf(e.id);
    if (e.menu.sec === was.sec && (e.menu.after === was.after || (e.menu.after === '$' && was.after === lastOf(was.sec, e.id)))) return null;
    var menu = clone(D.menuOrder || []);
    menu.forEach(function (s) { s.ids = s.ids.filter(function (id) { return id !== e.id; }); });
    if (e.menu.sec) {
      var s = menu.filter(function (x) { return x.title === e.menu.sec; })[0];
      if (!s) { s = { title: e.menu.sec, ids: [] }; if (s.title === A.specials) menu.unshift(s); else menu.push(s); }
      var at = e.menu.after === '^' ? 0 : e.menu.after === '$' || !e.menu.after ? s.ids.length : s.ids.indexOf(e.menu.after) + 1;
      if (at < 0) at = s.ids.length;
      s.ids.splice(at, 0, e.id);
    }
    // seen: the dishes js/data.js has on the guest menu now, so one taken off here stays off (js/overlay.js tidyMenu)
    menu.forEach(function (x) { delete x.seen; });
    if (menu.length) menu[0].seen = [].concat.apply([], X.baseMenu().map(function (x) { return x.ids; }));
    return menu;
  }
  function lastOf(sec, id) { var s = (D.menuOrder || []).filter(function (x) { return x.title === sec; })[0]; return s && s.ids[s.ids.length - 1] === id ? (s.ids.length > 1 ? s.ids[s.ids.length - 2] : '^') : ''; }
  function when(t) { return t ? B().dayShort(t) + ' ' + B().clock(t) : ''; }
  function save(force) {
    var e = M.ed;
    if (!e || e.saving) return;
    // the newer card's choice this tap was for (Show the newer card, Keep mine): only this save, even one turned away
    var choice = e.newerChoice || ''; e.newerChoice = '';
    // nothing changed: Save is off, and a button left on by an older page saves nothing either (Go back to the book
    // file's copy, Hide and Earlier versions change the form first, so they still save; Save mine over it is force)
    if (!force && unchanged(e) && choice !== 'mine') { draw(); return; }
    var baseVersion = e.draftVersion === undefined ? e.meta.v : e.draftVersion;
    var clash = force && e.conflict, expected = clash ? clash.v : baseVersion;
    e.msg = ''; e.failed = false;
    keepNow();   // kept on this device until the save is confirmed
    if (!e.meta.off && !e.meta.removed && !check(e)) { draw(); focusId(e.errs[0].at); return; }
    if (!P.bookEdit()) { e.msg = 'Not saved. Sign in as a head chef, sous chef or admin. Your changes are kept on this device.'; draw(); return; }
    var api = B(), owner = M.identity, context = api.writeContext ? api.writeContext() : null, pin = api.pin();
    var id = e.id, clean = cleanRecipe(e), menu = menuAfter(e), submitted = snapOf(e), recorder = api.who();
    var savedMeta = { src: e.meta.src, removed: !!e.meta.removed, off: !!e.meta.off };
    // A kept draft can have started from a different copy than the one now open. That copy cannot tell us what the chef changed.
    var opened = clash && baseVersion === e.meta.v && !savedMeta.off && !savedMeta.removed ? JSON.parse(e.snap)[0] : null;
    var pinRows = Object.create(null);
    if (opened) (opened.ingredients || []).forEach(function (ingredient) {
      var name = bare(ingredient.name), key = name.toLowerCase();
      // A Studio label drops the brackets. Only a unique name in the opened recipe can tell us which row it followed.
      pinRows[key] = key in pinRows ? -1 : labelIngredientIndex(e, name);
    });
    // the words after the tap for the newer card's two choices (Show the newer card, Keep mine)
    var newerOff = savedMeta.off && !!choice, keptMine = !savedMeta.off && choice === 'mine';
    e.saving = 'Saving...'; draw();
    var slow = setTimeout(function () { if (M.ed === e && e.saving) { e.saving = 'Waiting for the signal. Your changes are kept on this device and go when the signal is back.'; dirtyNote(); } }, 4000);
    var fs, prev, carried;
    api.ready().then(function () {
      fs = api.fs();
      return (api.fromServer ? api.fromServer(api.docRef('recipes', id)) : fs.getDocFromServer(api.docRef('recipes', id))).then(function (sn) { return sn.exists() ? sn.data() : null; }, function () { return 'offline'; });
    }).then(function (server) {
      if (!owns(e, owner)) return null;
      if (server === 'offline' && (expected === null || e.draftVersion !== undefined && e.meta.v > expected)) throw { code: 'unavailable' };
      if (e.isNew && server && server !== 'offline') {
        clearTimeout(slow); e.saving = ''; e.conflict = null;
        e.errs = [linkTaken(id, server.r && server.r.name || nameOf(id), recorder && server.by === recorder)];
        draw(); focusId('mg-id'); return null;
      }
      var sv = server === 'offline' ? expected : (server ? server.v : 0);
      if (sv !== expected && !(e.isNew && server === null && expected === null)) {
        clearTimeout(slow); e.saving = '';
        e.conflict = { v: sv, who: server && server.by ? api.nameOf(server.by) : '', rec: server, older: baseVersion === null, fromVersion: baseVersion };
        draw(); return null;
      }
      // Earlier versions keep the head chef's own copy as saved: with no signal, X.mine, never the newer card X.change shows
      prev = server === 'offline' ? (X.mine ? X.mine(id) : X.change(id)) : server;
      var replacing = opened && (server === 'offline' ? clash.rec : server);
      if (replacing && replacing.r) {
        var saved = JSON.parse(submitted), before = Object.assign({}, saved[0]);
        if (applyLinks(saved[0], opened, replacing.r, clean) && saved[0].pins) {
          var recipe = saved[0];
          recipe.pins = clean.pins = carryPins(recipe.pins, recipe.ingredients, pinRows);
        }
        carried = { before: before, recipe: saved[0], snap: JSON.stringify(saved) };
      }
      var v = sv + 1, rec = { r: clean, v: v, upd: api.now(), src: savedMeta.src, base: savedMeta.src === 'book' ? X.fingerprint(id) : '', removed: savedMeta.removed };
      if (savedMeta.off) rec.off = true;
      var idx = { r: {}, upd: api.now() };
      idx.r[id] = v;
      if (menu) idx.menu = menu;
      var ops = [['set', api.docRef('recipes', id), rec], ['set', api.docRef('book', 'index'), idx, true]];
      if (prev && prev.v) {
        var was = {}; ['r', 'v', 'upd', 'by', 'src', 'base', 'removed', 'off'].forEach(function (k) { if (prev[k] !== undefined) was[k] = prev[k]; });
        ops.push(['set', fs.doc(api.db(), 'kitchens', api.pin(), 'recipes', id, 'hist', String(prev.v)), { was: was, at: api.now() }]);
      }
      // the change shows on this device at once; the save goes when the signal allows
      return api.W(ops, context).then(function () { return { v: v, rec: rec, idx: idx }; });
    }).then(function (done) {
      clearTimeout(slow);
      if (!done) return;
      /* the saved card shows on this device once the server has it, even when the form was left before the answer
         came (Save, then the card or Back on a slow signal): before, the card kept the older copy until the next
         read, up to 30 minutes (14 Dec 2026). Not when this device has moved to another kitchen since. */
      if (!owns(e, owner)) { if (api.pin() === pin) { X.put(pin, id, done.rec, done.idx); api.changed(); settleLeft(e, owner, id, submitted, done.v, (clean.name || id) + '. Version ' + done.v + '.', carried); } return; }
      var newer = !sameSnap(snapOf(e), submitted);
      if (carried) applyLinks(e.d, carried.before, carried.recipe);
      X.put(api.pin(), id, done.rec, done.idx);
      // Switching back to the file or newer card needs changed() to reopen the form.
      if (!savedMeta.off) e.stamp = stampOf(id);
      api.changed();
      e.saving = ''; e.meta.v = done.v; e.meta.by = recorder; e.meta.upd = done.rec.upd; e.draftVersion = undefined; e.conflict = null; e.hist = null; e.taken = false;
      e.savedAt = B().clock(done.rec.upd); e.doneUntil = Date.now() + 1200;
      setTimeout(function () { if (M.ed === e && !e.saving) draw(); }, 1250);
      lsSet(draftKey(e.key), '');
      var wasNew = e.isNew;
      if (wasNew) { e.isNew = false; e.key = e.id = e.d.id = id; e.meta.src = 'new'; }
      /* what this save did to the ingredient list, for the drawings (15 Nov 2026): a plate drawn the older way is kept
         as it is, and the slip names it only when the ingredients changed */
      // (a row renamed in place is the same row, not a new ingredient: its Pass label follows the rename)
      var was0 = e.ing0 || {}, now0 = ingMap(clean), rows0 = Object.keys(was0).map(function (k) { return was0[k]; });
      var drawO = { added: (e.d.ingredients || []).filter(function (i) { return trimStr(i.name) && rows0.indexOf(i) < 0; }).map(function (i) { return trimStr(i.name); }) };
      drawO.ingsChanged = drawO.added.length > 0 || Object.keys(was0).some(function (k) { return !now0[k]; });
      // what a save before could not show (no signal for the picks or a drawing) is carried to this one
      if (e.drawPend) { e.drawPend.added.forEach(function (n) { if (drawO.added.indexOf(n) < 0) drawO.added.push(n); }); drawO.ingsChanged = drawO.ingsChanged || e.drawPend.ingsChanged; }
      e.drawPend = drawO;
      if (!newer) { e.menu = menuOf(id); e.d.pins = clean.pins; e.ing0 = ingMap(e.d); e.snap = snapOf(e); }
      else { e.snap = carried ? carried.snap : submitted; keepNow(); }
      // the slip names the recipe (6 Nov 2026, docs/action-feedback.md): never "Saved" alone when the thing has a name
      var nm = clean.name || id;
      toast(savedMeta.removed ? 'Hidden from the book: ' + nm + '. Version ' + done.v + '.' : savedMeta.off ? (newerOff ? 'Showing the newer card: ' + nm + '. Version ' + done.v + '.' : 'Back to the book file\'s copy: ' + nm + '. Version ' + done.v + '.') : keptMine ? 'Kept your card: ' + nm + '. Version ' + done.v + '.' : 'Saved ' + nm + '. Version ' + done.v + '.', true);
      if (wasNew) {
        if (M.root && !M.suspended && !workLock()) { history.replaceState(history.state, '', '#/manage/r/' + encodeURIComponent(id)); if (A.noteRoute) A.noteRoute(true); M.sub = ['r', id]; }
        else e.savedRoute = ['r', id];
      }
      if (M.ed === e) draw();
      if (!savedMeta.removed && !savedMeta.off) {
        if (M.suspended || workLock()) { e.drawAfterSave = id; e.drawAfterSaveO = drawO; }
        else autoDraw(id, e, drawO);
      }
    }).catch(function (err) {
      clearTimeout(slow);
      if (!owns(e, owner)) return;
      e.saving = ''; e.failed = true;
      var code = err && err.code;
      e.msg = code === 'permission-denied' ? 'Not saved. The book refused this change. Your changes are kept on this device. Try again.' : 'Not saved. Check the signal and try again. Your changes are kept on this device.';
      if (M.ed === e) draw();
    });
  }
  /* Drawn on save (head chef, 21 Oct 2026): after the recipe is saved, its empty drawing slots are drawn and the
     book-made drawings of the dishes that use it are drawn again (js/smart.js autoDraw, with the drawing editor's files),
     and a second note says what was drawn. Those drawings link to the recipe and make its Pass labels, so the open form
     takes the new version and links (an edit made meanwhile stays). */
  var SLOT_WORD = { plate: 'plate', pan: 'GN pan', side: 'side view', build: 'build' };
  var drawingEdits = Object.create(null);
  function applyLinks(data, opened, saved, clean) {
    var artChanged = (data.art || '') !== (opened.art || '');
    var pinsChanged = artChanged || comparisonJSON(data.pins || []) !== comparisonJSON(opened.pins || []);
    ['art', 'side', 'diagram', 'pins'].forEach(function (k) {
      if (k === 'pins' ? pinsChanged : (data[k] || '') !== (opened[k] || '')) return;
      if (saved[k] === undefined) {
        delete data[k];
        if (clean) delete clean[k];
      } else {
        data[k] = clone(saved[k]);
        if (clean) clean[k] = clone(saved[k]);
      }
    });
    return !pinsChanged;
  }
  function followDrawing(id, patch) {
    var run = drawingEdits[id], e = run && run.editor;
    if (!e || run.owner !== identity() || e.meta.v !== patch.fromVersion || e.draftVersion !== undefined) return;
    var saved = JSON.parse(e.snap), old = saved[0];
    if (M.ed === e) {
      applyLinks(e.d, old, patch.rec.r);
    } else {
      var key = draftKey(id), raw = lsGet(key);
      if (!raw || raw !== e.keptRaw || (M.ed && M.ed.id === id)) return;
      var kept = JSON.parse(raw);
      if (kept.v !== patch.fromVersion) return;
      // the drawing has the names as saved: a rename typed since goes onto its new labels (the same rows, in order)
      if (applyLinks(kept.e.d, old, patch.rec.r)) (kept.e.d.pins || []).forEach(function (pin) {
        if (pin.ing && !pin.own) followPinName(pin, kept.e.d.ingredients[labelIngredientIndex(e, pin.ing)]);
      });
      kept.v = patch.v;
      e.keptRaw = JSON.stringify(kept);
      lsSet(key, e.keptRaw);
    }
    applyLinks(old, old, patch.rec.r);
    e.snap = JSON.stringify(saved);
    e.meta.v = patch.v;
    e.stamp = stampOf(id);
    if (M.ed === e) { if (dirty()) keepNow(); draw(); }
  }
  function autoDraw(id, e, o) {
    if (!P.bookEdit()) return;
    var run = { editor: e, owner: identity() };
    drawingEdits[id] = run;
    loadDraw().then(function () {
      var S = window.LK_SMART;
      return S && S.autoDraw ? S.autoDraw(id, o || {}) : null;
    }).then(function (res) {
      if (!res) return;
      // the drawings were checked with this save's ingredient changes: nothing left to carry to the next save
      if (e && !res.nopicks && !res.reload && !(res.unread && res.unread.length)) e.drawPend = null;
      var say = [];
      if (res.drawn.length) say.push('Drawn: ' + res.drawn.map(function (s) { return SLOT_WORD[s] || s; }).join(' and ').replace(/ and (?=.* and )/g, ', ') + '.');
      if (res.redrawn.length) say.push('Redrawn: ' + res.redrawn.join(', ') + '.');
      // nothing drawn for want of signal (28 Oct 2026, js/smart.js autoDraw): said, so a drawing is not taken as done
      if (res.nopicks) say.push('Drawings not drawn again: your picks could not be read. Check the signal and save again.');
      if (res.sideLeft && res.sideLeft.length) say.push('Side view not drawn again, no signal: ' + res.sideLeft.join(', ') + '.');
      // a part of the drawing editor out of date on this phone (js/smart.js fresh()): nothing drawn, said in red
      if (res.reload) say.push('Drawings not drawn: reload the book, a part of the drawing editor is out of date.');
      /* plates drawn the older way are kept as they are until the head chef redraws them (15 Nov 2026): named when the
         ingredients changed, and in red when a new ingredient has no Pass label on one (the allergen lens reads them) */
      var names = function (L) { return L.length > 3 ? L.slice(0, 3).join(', ') + ' and ' + (L.length - 3) + ' more' : L.join(', '); };
      if (res.older && res.older.length) say.push('Kept the older plate drawing: ' + names(res.older) + '. Open ' + (res.older.length === 1 ? 'it' : 'each') + ' and tap Draw it again to show the change.');
      if (res.unlabelled && res.unlabelled.length) say.push(names(res.unlabelled) + (res.unlabelled.length === 1 ? ' has' : ' have') + ' no Pass label yet. Open the plate drawing and tap Draw it again.');
      if (res.unread && res.unread.length) say.push('Drawings not checked, no signal: ' + names(res.unread) + '. They are checked again on the next save.');
      // a drawing not drawn is a failure: red until OK (6 Nov 2026)
      if (say.length) toast(say.join(' '), false, !!(res.nopicks || res.sideLeft && res.sideLeft.length || res.reload || res.unlabelled && res.unlabelled.length || res.unread && res.unread.length));
    }).catch(function () {}).finally(function () { if (drawingEdits[id] === run) delete drawingEdits[id]; });
  }
  function focusId(id) {
    var el = M.root && M.root.querySelector('#' + id), e = M.ed, box = el && el.closest('[data-ch]');
    if (box && box.hidden && e && e.d) { e.ch = box.getAttribute('data-ch'); if (el.closest('.mg-more-box')) e.moreOpen = true; draw(); el = M.root.querySelector('#' + id); }
    else if (el && el.closest('.mg-more-box[hidden]') && e && e.d) { e.moreOpen = true; draw(); el = M.root.querySelector('#' + id); }
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    if (el.focus) el.focus({ preventScroll: true });
  }
  /* A failed read, one look on every page (the consistency sweep, step 2, 20 Nov 2026, docs/design-patterns.md, A
     page): red words with role status, then Try again, which is Show earlier versions' own data-mg="hist". Before,
     the failed state drew no button, so nothing could read them again. LK_PREP.readErr() draws it; an older
     js/prep.js without it gets the same markup here. */
  function histErr(words) {
    var at = 'data-mg="hist"';
    return P.readErr ? P.readErr(words, null, at) : '<p class="p-err p-readerr" role="status">' + esc(words) + ' <button type="button" class="p-link" ' + at + '>Try again</button></p>';
  }
  // Earlier versions: one read of the recipe's hist records on a tap (Show earlier versions or Try again), one read
  // per kept version. A tap while it is out reads nothing more. histSig: No signal was the cause (said only then).
  function loadHist() {
    var e = M.ed, api = B();
    if (!e || e.hist === 'loading') return;
    e.hist = 'loading'; e.histSig = false; draw();
    api.ready().then(function () {
      var fs = api.fs();
      return fs.getDocs(fs.collection(api.db(), 'kitchens', api.pin(), 'recipes', e.id, 'hist'));
    }).then(function (sn) {
      if (M.ed !== e) return;
      e.hist = sn.docs.map(function (dd) {
        var x = dd.data(), w = x.was || {};
        return { v: w.v || +dd.id, when: when(w.upd || x.at), who: w.by ? api.nameOf(w.by) : '', name: w.r ? w.r.name : '', rec: w };
      }).sort(function (a, b) { return b.v - a.v; });
      draw();
    }, function (x) { if (M.ed === e) { e.hist = 'error'; e.histSig = navigator.onLine === false || !!x && (x.code === 'unavailable' || x.code === 'deadline-exceeded'); draw(); } });
  }

  /* A change to a recipe made from somewhere else (the drawing editor links its drawing and makes its Pass labels): the
     newest copy on the server (or this device's, with no signal), changed by mutate, as the batch ops for W(). Null when
     nothing changed. The recipe's own form, if open with changes, is not touched. */
  function patchRecipe(id, mutate) {
    var api = B(), fs;
    return api.ready().then(function () {
      fs = api.fs();
      return (api.fromServer ? api.fromServer(api.docRef('recipes', id)) : fs.getDocFromServer(api.docRef('recipes', id))).then(function (sn) { return sn.exists() ? sn.data() : null; }, function () { return 'offline'; });
    }).then(function (server) {
      var cur = server === 'offline' ? X.change(id) : server, base = X.pristine(id);
      // a taken copy (the newer cards): the book shows the newer card, so the change is made to that card, never to the
      // head chef's older copy, which would quietly bring the old card back on every phone
      var tk = !!(cur && base && (cur.taken || X.taken && X.taken(id, cur)));
      var r = cur && cur.r && !cur.off && !tk ? clone(cur.r) : base;
      if (!r) return null;
      var was = JSON.stringify(r);
      mutate(r);
      if (JSON.stringify(r) === was && cur && !cur.off) return null;
      var t = X.tidy(r, id); if (!t) return null;
      var v = (cur ? cur.v : 0) + 1, rec = { r: t, v: v, upd: api.now(), src: cur && cur.src ? cur.src : (base ? 'book' : 'new'), base: base ? (cur && cur.base && !cur.off && !tk ? cur.base : X.fingerprint(id)) : '', removed: !!(cur && cur.removed) };
      var ops = [['set', api.docRef('recipes', id), rec]];
      if (cur && cur.v) {
        var was0 = server === 'offline' && X.mine ? X.mine(id) || cur : cur;
        var old = {}; ['r', 'v', 'upd', 'by', 'src', 'base', 'removed', 'off'].forEach(function (k) { if (was0[k] !== undefined) old[k] = was0[k]; });
        ops.push(['set', fs.doc(api.db(), 'kitchens', api.pin(), 'recipes', id, 'hist', String(cur.v)), { was: old, at: api.now() }]);
      }
      // Only a patch of the saved recipe can move that form's version forward. A copy taken from the
      // book file can change the recipe itself, even if the drawing supplied only its link and labels.
      return { ops: ops, rec: rec, v: v, fromVersion: cur && cur.r && !cur.off && !tk ? cur.v : null };
    });
  }

  /* ---------- drawing the page ---------- */
  var drawn = '';
  var stopIngPanelFit = null;
  function watchIngPanel(panel) {
    if (stopIngPanelFit) stopIngPanelFit();
    stopIngPanelFit = null;
    if (!panel) return;
    var dock = M.root.querySelector('.mg-bar'), frame = 0;
    function fit() {
      frame = 0;
      // The panel starts below the page heading and then sticks. Fit to the real dock at its current position.
      var bottom = Math.min(window.innerHeight, dock.getBoundingClientRect().top);
      var room = Math.max(0, Math.floor(bottom - panel.getBoundingClientRect().top - 8)) + 'px';
      if (panel.style.getPropertyValue('--mg-ing-panel-room') !== room) panel.style.setProperty('--mg-ing-panel-room', room);
    }
    function schedule() { if (!frame) frame = window.requestAnimationFrame(fit); }
    var observer = window.ResizeObserver ? new ResizeObserver(schedule) : null;
    if (observer) { observer.observe(dock); observer.observe(document.getElementById('app')); }
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    stopIngPanelFit = function () {
      if (observer) observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule);
    };
    fit();
  }
  function draw() {
    if (window.LK_DRAW && window.LK_DRAW.open()) return;
    if (!M.root || !document.body.contains(M.root)) return;
    var ae = document.activeElement, keep = ae && M.root.contains(ae) ? (ae.getAttribute('data-f') || ae.getAttribute('data-mg') + ':' + (ae.getAttribute('data-i') || '')) : '', fl = ae && M.root.contains(ae) ? ae.getAttribute('data-fl') : '';
    var scrollBox = M.root.querySelector('.mg-ing-panel .mg-ing-open'), detailTop = scrollBox && scrollBox.scrollTop, y = window.scrollY;
    var source = ae && ae._uxSource ? ae._uxSource.querySelector('[data-mg="tag"]') : ae;
    var tag = source && scrollBox && scrollBox.contains(source) && source.matches('[data-mg="tag"]') ? source.getAttribute('data-v') : null;
    M.root.innerHTML = M.ed ? editorHTML() : listHTML();
    window.scrollTo(0, y);
    watchIngPanel(M.root.querySelector('.mg-ing-panel'));
    var reappeared = scrollBox && M.root.querySelector('#' + scrollBox.id);
    if (reappeared && reappeared.closest('.mg-ing-panel')) reappeared.scrollTop = detailTop;
    window.dispatchEvent(new Event('lk-nav'));
    // Keep the focused allergen when the existing picker changes its source button and redraws the panel.
    if (tag && reappeared) {
      var tagButton = Array.from(reappeared.querySelectorAll('[data-mg="tag"]')).find(function (b) { return b.getAttribute('data-v') === tag; });
      if (tagButton) {
        if (window.LK_UX) window.LK_UX.enhance(reappeared);
        var group = tagButton.closest('.ux-choice-source');
        reappeared.scrollTop = detailTop;
        (group ? group.nextElementSibling : tagButton).focus({ preventScroll: true });
        return;
      }
    }
    // a recipe link box (data-fl) keeps the focus too
    if (fl) { var lb = M.root.querySelector('[data-fl="' + fl + '"]'); if (lb) lb.focus({ preventScroll: true }); }
    else if (keep) {
      var el = M.root.querySelector('[data-f="' + keep + '"]') || (keep.indexOf(':') > 0 ? M.root.querySelector('[data-mg="' + keep.split(':')[0] + '"]' + (keep.split(':')[1] ? '[data-i="' + keep.split(':')[1] + '"]' : '')) : null);
      if (el && el.focus) el.focus({ preventScroll: true });
    }
  }
  ingPanelMedia.addEventListener('change', function () {
    if (!M.root || !M.ed || !M.ed.d || !M.ed.d.ingredients[M.ed.open] || chOf(M.ed) !== 'ing') return;
    var el = document.activeElement, close = el && el.getAttribute('data-mg') === 'ing-close', caret = el && el.selectionStart, end = el && el.selectionEnd;
    draw();
    if (close && !ingPanelMedia.matches) {
      var arrow = M.root.querySelector('[data-mg="ing-open"][data-i="' + M.ed.open + '"]');
      if (arrow) arrow.focus({ preventScroll: true });
    } else if (caret != null && document.activeElement.setSelectionRange) document.activeElement.setSelectionRange(caret, end);
  });
  /* The drawing editor (js/draw.js), the library (js/library.js, js/lib/) and the smart creator (js/smart.js) load the
     first time a drawing opens. */
  var drawLoad = null;
  function loadDraw() {
    if (window.LK_DRAW && window.LK_DRAW.api !== 5) return Promise.reject(new Error('Reload the book to update the drawing editor.'));
    if (window.LK_DRAW && window.LK_LIB && window.LK_LIB.items.length) return Promise.resolve();
    if (!drawLoad) {
      drawLoad = A.load('js/library.js').then(function () {
        // a category file that fails to load leaves its drawings out; the editor still opens
        return Promise.all(window.LK_LIB.files.map(function (f) { return A.load(f).catch(function () {}); }).concat([A.load('js/draw.js?v=17')]));
      }).then(function () {
        // without the smart creator the editor still works by hand; the recipe reader (js/compose.js) needs it first
        return A.load('js/smart.js').then(function () { return A.load('js/compose.js'); }).catch(function () {});
      }).catch(function (x) { drawLoad = null; throw x; });
    }
    return drawLoad;
  }
  function mountDraw(root, sub) {
    var key = sub.join('/');
    M.root = root; M.ed = null; drawn = 'draw:' + key;
    if (window.LK_DRAW) {
      if (window.LK_DRAW.api === 5) window.LK_DRAW.mount(root, sub);
      else root.innerHTML = '<div class="mg-wrap"><h2 id="rtitle" tabindex="-1">Reload the book</h2><p>The drawing editor on this device needs the current book. Your saved drawings stay.</p><div class="btn-row"><button type="button" class="btn dark" data-act="reload">Reload</button></div></div>';
      return;
    }
    root.innerHTML = '<div class="mg-wrap"><h2 id="rtitle" tabindex="-1">Opening the drawing editor</h2>' + loading('Loading the library...', 'recipes') + '</div>';
    loadDraw().then(function () {
      if (M.root === root && drawn === 'draw:' + key) mountDraw(root, sub);
    }, function () {
      if (M.root === root) root.innerHTML = '<div class="mg-wrap"><h2 id="rtitle" tabindex="-1">Could not open the drawing editor</h2><p>It needs the signal the first time it opens on a device. Check the signal and try again.</p><div class="btn-row"><button type="button" class="btn dark" data-act="mgretry">Try again</button></div></div>';
    });
  }
  /* Print cards (head chef 19 Nov 2026, docs/print-cards-options/brief.md): js/recipe-print.js and its styles load
     the first time a chef opens #/manage/print. Nothing is read from Firestore for it. */
  var printLoad = null;
  function loadPrint() {
    if (window.LK_RCP) return Promise.resolve();
    if (!printLoad) printLoad = new Promise(function (ok, no) {
      var have = document.getElementById('rcp-css');
      if (have) { ok(); return; }
      var l = document.createElement('link'), t = setTimeout(function () { no(new Error('styles')); }, 8000);
      l.rel = 'stylesheet'; l.href = 'css/recipe-print.css?v=3'; l.id = 'rcp-css';
      l.onload = function () { clearTimeout(t); ok(); };
      l.onerror = function () { clearTimeout(t); l.remove(); no(new Error('styles')); };
      document.head.appendChild(l);
    }).then(function () { return A.load('js/recipe-print.js?v=4'); }).catch(function (e) { printLoad = null; throw e; });
    return printLoad;
  }
  function mountPrint(root, sub) {
    var key = sub.join('/');
    M.root = root; M.ed = null; drawn = 'print:' + key;
    if (window.LK_RCP) {
      if (window.LK_RCP.api === 1) window.LK_RCP.mount(root, sub);
      else root.innerHTML = '<div class="mg-wrap"><h2 id="rtitle" tabindex="-1">Reload the book</h2><p>Print cards on this device needs the current book.</p></div>';
      var t = root.querySelector('#rtitle'); if (t) t.focus({ preventScroll: true });
      return;
    }
    root.innerHTML = '<div class="mg-wrap"><h2 id="rtitle" tabindex="-1">Opening Print cards</h2>' + loading('Loading the print layout...', 'recipes') + '</div>';
    loadPrint().then(function () {
      if (M.root === root && drawn === 'print:' + key) mountPrint(root, sub);
    }, function () {
      if (M.root === root && drawn === 'print:' + key) root.innerHTML = '<div class="mg-wrap"><h2 id="rtitle" tabindex="-1">Could not open Print cards</h2><p>It needs the signal the first time it opens on a device. Check the signal and try again.</p><div class="btn-row"><button type="button" class="btn dark" data-act="mgretry">Try again</button></div></div>';
    });
  }
  function mount(root, route) {
    var sub = route.sub || [], key = sub.join('/');
    var owner = identity();
    if (M.identity && (M.identity !== owner || M.turn !== turn())) drop();
    if (workLock() || !P.bookEdit()) return;
    M.identity = owner; M.turn = turn(); M.suspended = false;
    // #/manage/waiting (the chef panel's Today row, 14 Dec 2026): the list, filtered to the newer cards waiting
    if (sub[0] === 'waiting' && !sub[1]) {
      M.chip = 'filechanged'; M.more = false; sub = []; key = ''; drawn = 'waiting';
      history.replaceState(history.state, '', '#/manage'); if (A.noteRoute) A.noteRoute(true);
    }
    if (M.ed && M.ed.drawAfterSave) {
      var saved = M.ed, recipe = saved.drawAfterSave, drawO = saved.drawAfterSaveO; saved.drawAfterSave = ''; saved.drawAfterSaveO = null;
      Promise.resolve().then(function () { if (owns(saved, owner) && !workLock() && P.bookEdit()) autoDraw(recipe, saved, drawO); else if (owns(saved, owner)) { saved.drawAfterSave = recipe; saved.drawAfterSaveO = drawO; } });
    }
    if (M.ed && M.ed.savedRoute && M.ed.sub === key) {
      sub = M.ed.savedRoute; key = sub.join('/'); M.ed.savedRoute = null; M.ed.sub = drawn = key;
      history.replaceState(history.state, '', '#/manage/' + sub.map(encodeURIComponent).join('/')); if (A.noteRoute) A.noteRoute(true);
    }
    M.sub = sub.slice();
    // Keep the last keystroke before a quick Back or another editor clears the current form.
    if (M.ed && M.ed.sub !== key && dirty()) keepNow();
    if (sub[0] === 'print' || sub[0] === 'draw') watchIngPanel(null);
    if (sub[0] !== 'print' && window.LK_RCP) window.LK_RCP.unmount();
    if (sub[0] === 'print') { if (window.LK_DRAW && window.LK_DRAW.open()) window.LK_DRAW.unmount(); mountPrint(root, sub); return; }
    if (sub[0] === 'draw') { mountDraw(root, sub); return; }
    if (window.LK_DRAW && window.LK_DRAW.open()) window.LK_DRAW.unmount();
    if (drawn.indexOf('draw:') === 0) drawn = '';
    var fresh = M.root !== root;
    M.root = root;
    // A received recipe can be ready when its missing form returns on a new page root.
    if (M.ed && !M.ed.d && M.ed.missing !== undefined && M.ed.sub === key && sub[0] === 'r' && M.ed.missing === sub[1] && startFor(sub[1])) M.ed = null;
    if (key !== drawn || !M.ed !== !sub.length) {
      drawn = key;
      if (!sub.length) M.ed = null;
      else if (!(M.ed && M.ed.sub === key)) { openEditor(sub); if (M.ed) M.ed.sub = key; }
      draw();
      var t = root.querySelector('#rtitle'); if (t) t.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
    if (fresh) draw();
  }
  /* A hand-over (Sign out, Not you?, the idle lock: leave() in js/prep.js, 29 Oct 2026): the open form and drawing go
     with the person. Before, the page closing after the sign-out kept them as a draft again, for the next person. */
  // the form's own words go first, so a step that throws never leaves them for the next person (24 Dec 2026)
  function drop() {
    clearTimeout(keepTimer); M.ed = null; M.identity = ''; M.suspended = false; drawn = ''; unarm();
    try { if (window.LK_DRAW && window.LK_DRAW.drop) window.LK_DRAW.drop(); }
    finally { try { if (window.LK_RCP) window.LK_RCP.drop(); } finally { watchIngPanel(null); } }
  }
  function unmount() {
    var hadRoot = !!M.root;
    watchIngPanel(null);
    if (window.LK_RCP) window.LK_RCP.unmount();
    if (window.LK_DRAW && window.LK_DRAW.open()) window.LK_DRAW.unmount();
    var lock = workLock();
    if (M.suspended && !M.root && identity() === M.identity || lock && lock.identity === M.identity) {
      clearTimeout(keepTimer); M.suspended = true; M.root = null;
      if (toastEl) toastEl.innerHTML = '';
      if (hadRoot) window.dispatchEvent(new Event('lk-nav'));
      return;
    }
    // a red slip belongs to the editor: it does not stay over the next page (nothing over a list in service)
    toastBadOff();
    // only when they were kept: while the kept box shows, the form holds the saved copy and nothing is kept
    if (M.ed && dirty() && M.root && keepNow()) { toast('Your changes are kept as a draft on this device.'); keptSlip = M.ed.key; }
    M.root = null; M.sub = []; drawn = ''; M.ed = null; M.identity = ''; M.suspended = false;
    if (hadRoot) window.dispatchEvent(new Event('lk-nav'));
  }

  /* ---------- clicks, typing and dragging ---------- */
  // something set by hand that the ingredients do not give: another choice, or a "from which part" note
  function handOwn(e) {
    var d = e.d, ro = A.rollFor(Object.assign(cleanRecipe(e), { contains: undefined, check: undefined }));
    var list = function (l) { return (l || []).map(function (x) { return x.allergen; }).sort().join('|'); };
    return (d.contains || []).concat(d.check || []).some(function (x) { return trimStr(x.from); }) ||
      list(d.contains) !== ro.contains.slice().sort().join('|') || list(d.check) !== ro.check.slice().sort().join('|');
  }
  function cycleTag(list, a) {
    list = (list || []).slice();
    var has = list.indexOf(a), may = list.indexOf(a + '?');
    if (has >= 0) { list[has] = a + '?'; }
    else if (may >= 0) { list.splice(may, 1); }
    else list.push(a);
    return list;
  }
  // after a switch redraws the form, the same switch keeps the focus
  function focusSw(a) { var b = M.root && M.root.querySelector('[data-mg="' + a + '"]'); if (b) b.focus(); }
  function move(arr, i, to) { var x = arr.splice(i, 1)[0]; arr.splice(to, 0, x); }
  document.addEventListener('click', function (ev) {
    if (!M.root || !M.root.contains(ev.target)) return;
    var el = ev.target.closest('[data-mg]');
    if (!el) return;
    var a = el.getAttribute('data-mg'), i = +el.getAttribute('data-i'), v = el.getAttribute('data-v'), e = M.ed, d = e && e.d;
    if (a === 'chip' || a === 'kind') { M.chip = v; M.more = false; if (MINE.off && (v === 'templates' || v === 'mylib')) loadMine(true); draw(); return; }
    if (a === 'mine-hide') { mineHide(v); return; }
    if (a === 'more') { M.more = true; draw(); return; }
    if (!e || !d) return;
    if (a === 'goto') { ev.preventDefault(); focusId(v); return; }
    if (a === 'draw') {
      if (e.isNew || dirty()) { e.msg = 'Save the recipe first, then draw it.'; draw(); return; }
      location.hash = v.indexOf('new:') === 0 ? '#/manage/draw/new/' + encodeURIComponent(e.id) + '/' + v.slice(4) : '#/manage/draw/' + encodeURIComponent(v);
      return;
    }
    if (a === 'save') { save(false); return; }
    if (a === 'mine') { save(true); return; }
    // a change while the kept box shows: the kept changes come back first, and this tap does nothing else (its row may
    // not be the same row in the kept changes)
    if (e.kept && !/^(kept-use|kept-drop|hist|ing-tags|ing-open|ing-close|scale|ch|more-card|pin-pick|theirs)$/.test(a)) { keptBack(e); return; }
    if (a === 'ch') { if (chOf(e) !== v) { e.ch = v; unarm(); draw(); var top = M.root.querySelector('.mg-body'); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start' }); } return; }
    if (a === 'more-card') { e.moreOpen = !e.moreOpen; draw(); return; }
    if (a === 'theirs') {
      // the changes typed here go: ask first, like Throw them away
      if (dirty() && !arm('theirs')) return;
      var c = e.conflict && e.conflict.rec, saved = JSON.parse(e.snap);
      lsSet(draftKey(e.key), '');
      e.d = c && c.r ? clone(c.r) : saved[0];
      e.menu = c && c.r ? menuOf(e.id) : saved[1];
      if (c && c.r) {
        e.meta = { v: c.v, src: c.src || e.meta.src, base: c.base || '', removed: !!c.removed, off: !!c.off, by: c.by || '', upd: c.upd || 0 };
      } else { e.meta.removed = saved[2]; e.meta.off = saved[3]; }
      e.handTags = !!(e.d.contains || e.d.check); e.ing0 = ingMap(e.d); e.open = -1; e.pinOpen = -1;
      e.hist = null; e.errs = []; e.warns = []; e.msg = ''; e.failed = false;
      e.draftVersion = undefined;
      e.conflict = null; e.snap = snapOf(e); unarm(); draw(); return;
    }
    if (a === 'kept-use') { if (e.kept) useKept(e); draw(); return; }
    if (a === 'kept-drop') { if (!arm('kept-drop')) return; e.kept = null; lsSet(draftKey(e.key), ''); draw(); return; }
    if (a === 'undo-all') { if (!arm('undo-all')) return; var fr = JSON.parse(e.snap); e.d = fr[0]; e.menu = fr[1]; e.meta.removed = fr[2]; e.meta.off = fr[3]; e.handTags = !!(e.d.contains || e.d.check); e.draftVersion = undefined; e.conflict = null; lsSet(draftKey(e.key), ''); draw(); return; }
    if (a === 'scale') { if (scaleOpen(e) && !e.scaled) { e.scaleOpen = false; e.scaleMsg = ''; e.scaleSkipped = []; draw(); return; } e.scaleOpen = true; draw(); focusId('mg-multiplier'); return; }
    if (a === 'multiply') { multiply(e); return; }
    if (a === 'multiply-undo') {
      if (e.saving || !P.bookEdit() || !e.scaled) return;
      // Undo only amounts still as this multiplier left them. Later edits and removed rows stay as the chef left them.
      e.scaled.forEach(function (x) { if (d.ingredients.indexOf(x.ing) >= 0 && x.ing.q === x.after) x.ing.q = x.before; });
      e.scaled = null; e.scaleSkipped = []; e.scaleMsg = 'Multiplier undone. Later edits are kept.'; unarm(); keepNow(); draw(); return;
    }
    if (a === 'ing-add') { d.ingredients.push({ q: '', name: '' }); keepDraft(); draw(); var ins = M.root.querySelectorAll('[data-f$=".q"][data-f^="ing."]'); if (ins.length) ins[ins.length - 1].focus(); return; }
    // an ingredient with anything in it asks first; an empty row added by mistake goes at once
    if (a === 'ing-del') { var ri = d.ingredients[i] || {}; if ((trimStr(ri.q) || trimStr(ri.name) || trimStr(ri.note) || ri.link || (ri.tags || []).length) && !arm('ing-del:' + i)) return; d.ingredients.splice(i, 1); e.open = -1; unarm(); keepDraft(); draw(); return; }
    // the open row moves with its ingredient, and the button that moved it keeps the focus where it is still there
    if (a === 'ing-up' || a === 'ing-down') {
      var to = a === 'ing-up' ? i - 1 : i + 1; if (to < 0 || to >= d.ingredients.length) return;
      move(d.ingredients, i, to); e.open = e.open === i ? to : -1; unarm(); keepDraft(); draw();
      var mb = M.root.querySelector('[data-mg="' + a + '"][data-i="' + to + '"]') || M.root.querySelector('[data-mg="ing-open"][data-i="' + to + '"]'); if (mb) mb.focus({ preventScroll: true });
      return;
    }
    if (a === 'ing-open' || a === 'ing-tags' || a === 'ing-close') {
      e.open = a === 'ing-close' || e.open === i ? -1 : i;
      unarm(); draw();
      var control = a === 'ing-close' ? M.root.querySelector('[data-mg="ing-open"][data-i="' + i + '"]') :
        e.open === i && M.root.querySelector('[data-mg="ing-close"]');
      if (control) control.focus({ preventScroll: a !== 'ing-close' });
      return;
    }
    if (a === 'tag') {
      var w = el.getAttribute('data-w'), obj = w === 'pin' ? d.pins[i] : d.ingredients[i];
      obj.tags = cycleTag(obj.tags, v);
      // an allergen and No allergens never stand together; one tapped back to Not in it leaves the row not checked
      if (w !== 'pin') delete obj.none;
      keepDraft(); draw(); return;
    }
    if (a === 'none') {
      var ni = d.ingredients[i]; if (!ni) return;
      if (ni.none) { delete ni.none; unarm(); keepDraft(); draw(); return; }
      if ((ni.tags || []).length && !arm('none:' + i)) return;
      ni.tags = []; ni.none = true; unarm(); keepDraft(); draw(); return;
    }
    if (a === 'sec-add') { d.sections = d.sections || []; d.sections.push({ title: '', steps: [] }); keepDraft(); draw(); return; }
    if (a === 'sec-del') { if (!arm('sec-del:' + i)) return; d.sections.splice(i, 1); keepDraft(); draw(); return; }
    if (a === 'sec-up') { move(d.sections, i, i - 1); unarm(); keepDraft(); draw(); return; }
    if (a === 'sec-down') { move(d.sections, i, i + 1); unarm(); keepDraft(); draw(); return; }
    if (a === 'hand') {
      // back to worked out from the ingredients drops what was set by hand (a different choice, a "from which part" note):
      // that asks first; allergens that match the ingredients go in one tap
      if (v === '0' && e.handTags && handOwn(e) && !arm('hand')) return;
      e.handTags = v === '1';
      if (e.handTags) { var ro = A.rollFor(Object.assign(cleanRecipe(e), { contains: undefined, check: undefined })); d.contains = ro.contains.map(function (x) { return { allergen: x, from: '' }; }); d.check = ro.check.map(function (x) { return { allergen: x, from: '' }; }); }
      else { delete d.contains; delete d.check; }
      keepDraft(); draw(); return;
    }
    if (a === 'pin-add') { d.pins = d.pins || []; d.pins.push({ label: '', x: 50, y: 50, tags: [], own: true }); e.pinOpen = d.pins.length - 1; keepDraft(); draw(); return; }
    if (a === 'pin-del') { var rp = d.pins[i] || {}; if ((trimStr(rp.label) || trimStr(rp.note) || rp.link || (rp.tags || []).length) && !arm('pin-del:' + i)) return; d.pins.splice(i, 1); e.pinOpen = -1; unarm(); keepDraft(); draw(); return; }
    if (a === 'pin-pick') { if (dragMoved) { dragMoved = false; return; } e.pinOpen = e.pinOpen === i ? -1 : i; draw(); return; }
    if (a === 'hist') { loadHist(); return; }
    // an earlier version goes over the form: changes not saved yet ask first ("Not saved. Tap again")
    if (a === 'hist-use') { if (dirty() && !arm('hist-use:' + i)) return; var hv = e.hist[i].rec; if (hv && hv.r) { e.d = clone(hv.r); e.handTags = !!(hv.r.contains || hv.r.check); e.meta.removed = false; e.meta.off = false; keepDraft(); draw(); toast('Version ' + hv.v + ' is in the form. Save to make it the card again.'); } return; }
    if (a === 'sw-show') { e.meta.removed = !e.meta.removed; if (e.meta.removed) e.meta.off = false; keepDraft(); draw(); focusSw(a); return; }
    if (a === 'sw-special') {
      if (isSpecial(e)) { var was = e.menuWas || (e.isNew ? null : menuOf(e.id)); e.menu = was && was.sec !== A.specials ? clone(was) : { sec: '', after: '' }; }
      else { e.menuWas = clone(e.menu); e.menu = { sec: A.specials, after: '$' }; }
      keepDraft(); draw(); focusSw(a); return;
    }
    if (a === 'off') { if (!arm('off')) return; if (status(e.id).fileChanged) e.newerChoice = 'newer'; e.meta.off = true; e.meta.removed = false; save(false); return; }
    // Keep mine (a newer card waits): his card as it is, saved as a new version, so the book keeps it
    if (a === 'keep-mine') { e.newerChoice = 'mine'; save(false); return; }
    // Use my version again (the book shows the newer card): his kept version goes over the form, Save makes it the card
    if (a === 'mine-use') { var mc = X.mine && X.mine(e.id); if (mc && mc.r) { e.d = X.carry ? X.carry(clone(mc.r)) : clone(mc.r); e.handTags = !!(mc.r.contains || mc.r.check); e.meta.removed = false; e.meta.off = false; keepDraft(); draw(); toast('Your version ' + mc.v + ' is in the form. Save to make it the card again.'); } return; }
  });
  function onField(ev) {
    if (!M.root || !M.root.contains(ev.target)) return;
    var f = ev.target.getAttribute('data-f');
    if (!f) return;
    var val = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
    setField(f, val);
    if (f === 'q') return;
    if (M.ed) {
      dirtyNote();
      if (f === 'ing.' + M.ed.open + '.name') {
        var title = M.root.querySelector('#mg-ing-panel-name');
        if (title) title.textContent = trimStr(val) || 'Ingredient details';
      }
    }
    // a change that alters what else the page shows (kind, drawing, section, links, allergens by hand): draw again
    if (ev.type === 'change' && /^(kind|art|menu\.sec|hand\.|ing\.\d+\.link|pin\.\d+\.link|pin\.\d+\.(x|y)|done)/.test(f)) draw();
  }
  document.addEventListener('input', onField);
  /* A box tapped while the kept box shows: the kept changes come back first, so what is typed goes on them. The form
     is drawn again (draw() keeps the focus on the same box) and the caret goes to the end of what the box holds. */
  document.addEventListener('focusin', function (ev) {
    var e = M.ed, t = ev.target;
    if (!e || !e.kept || !M.root || !M.root.contains(t) || !t.getAttribute || !(t.getAttribute('data-f') || t.getAttribute('data-fl'))) return;
    keptBack(e);
    var n = document.activeElement;
    if (n && M.root.contains(n) && n.setSelectionRange && (n.tagName === 'TEXTAREA' || /^(text|search)$/.test(n.type))) try { n.setSelectionRange(n.value.length, n.value.length); } catch (x) {}
  });
  // the recipe link boxes: a pick from the list (or a whole name typed) links it; anything else goes back when the box is left
  document.addEventListener('change', function (ev) {
    var el = ev.target; if (!M.root || !M.root.contains(el) || !el.getAttribute('data-fl')) return;
    if (!linkPicked(el)) { el.value = linkLabel(el.getAttribute('data-id')); toast('Pick a recipe from the list, or leave it empty for no link.'); return; }
    if (M.ed) dirtyNote();
    setTimeout(draw, 0);   // the change comes as the box loses focus: redraw after that, not in the middle of it
  });
  document.addEventListener('change', function (ev) { if (ev.target.tagName === 'SELECT' || ev.target.type === 'checkbox' || /^pin\.\d+\.(x|y)$/.test(ev.target.getAttribute('data-f') || '')) onField(ev); });
  // ingredients and labels: Enter in the last box adds the next row
  document.addEventListener('keydown', function (ev) {
    if (!M.root || !M.root.contains(ev.target) || ev.key !== 'Enter') return;
    var f = ev.target.getAttribute('data-f') || '';
    var ing = /^ing\.(\d+)\.(q|name|note)$/.exec(f);
    if (!ing) return;
    ev.preventDefault();
    var note = M.root.querySelector('#mg-note-' + ing[1]);
    if (ing[2] === 'note' || !note) M.root.querySelector('[data-mg="ing-add"]').click();
    else if (ing[2] === 'q') ev.target.nextElementSibling.focus();
    else note.focus();
  });
  /* Dragging a plate label (mouse, finger or pen): the number follows, and lets go where the part sits. */
  var drag = null, dragMoved = false;
  document.addEventListener('pointerdown', function (ev) {
    var pin = ev.target.closest && ev.target.closest('.mg-pin');
    if (!pin || !M.root || !M.root.contains(pin)) return;
    var stage = pin.parentNode, r = stage.getBoundingClientRect();
    drag = { pin: pin, i: +pin.getAttribute('data-i'), r: r, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId };
    dragMoved = false;
    try { pin.setPointerCapture(ev.pointerId); } catch (x) {}
  });
  document.addEventListener('pointermove', function (ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    if (Math.abs(ev.clientX - drag.x0) + Math.abs(ev.clientY - drag.y0) < 4 && !dragMoved) return;
    dragMoved = true; ev.preventDefault();
    var x = Math.max(0, Math.min(100, (ev.clientX - drag.r.left) / drag.r.width * 100)), y = Math.max(0, Math.min(100, (ev.clientY - drag.r.top) / drag.r.height * 100));
    drag.pin.style.left = x + '%'; drag.pin.style.top = y + '%';
    drag.x = Math.round(x * 10) / 10; drag.y = Math.round(y * 10) / 10;
  });
  function dragEnd(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    var dd = drag; drag = null;
    if (!dragMoved || !M.ed) return;
    // a label dragged while the kept box shows: the kept changes come back, and the label stays where they had it
    if (M.ed.kept) { keptBack(M.ed); setTimeout(function () { dragMoved = false; }, 0); return; }
    var p = M.ed.d.pins[dd.i]; p.x = dd.x; p.y = dd.y; p.own = true; keepDraft();
    M.ed.pinOpen = dd.i; draw();
    setTimeout(function () { dragMoved = false; }, 0);
  }
  document.addEventListener('pointerup', dragEnd);
  document.addEventListener('pointercancel', dragEnd);
  // Closing the tab asks from one place, the beforeunload in js/prep.js (24 Dec 2026). A page opened before that has a
  // js/prep.js that does not ask for this form, so the form asks itself there
  window.addEventListener('beforeunload', function (ev) { if (!(window.LK_PREP && window.LK_PREP.closeAsks) && dirty() && !(window.LK_UPDATE && window.LK_UPDATE.letGo && window.LK_UPDATE.letGo())) { ev.preventDefault(); ev.returnValue = ''; } });

  // The shared header returns through the task without repeating large controls in the form.
  function back() {
    if (!M.root || !document.body.contains(M.root) || !M.sub.length) return false;
    if (window.LK_DRAW && window.LK_DRAW.open()) return window.LK_DRAW.back();
    if (M.ed && M.ed.saving) return true;
    if (M.ed && dirty()) keepNow();
    A.returnTo('#/manage'); return true;
  }
  window.LK_MG = {
    api: API,
    mount: mount,
    unmount: unmount,
    drop: drop,
    back: back,
    backLabel: function () { return !M.root || !document.body.contains(M.root) || !M.sub.length ? '' : window.LK_DRAW && window.LK_DRAW.open() ? window.LK_DRAW.backLabel() : 'Back to all recipes'; },
    backDisabled: function () { return !!(M.root && document.body.contains(M.root) && ((M.ed && M.ed.saving) || (window.LK_DRAW && window.LK_DRAW.open() && window.LK_DRAW.backDisabled()))); },
    open: function () { return !!(M.root && (M.ed || (window.LK_DRAW && window.LK_DRAW.open()))); },
    dirty: function () { return dirty() || !!(window.LK_DRAW && window.LK_DRAW.dirty()); },
    patchRecipe: patchRecipe,
    followDrawing: followDrawing,
    conflictSaveWords: conflictSaveWords,
    hasDraft: function () { return Object.keys(LS || {}).some(function (k) { return k.indexOf('lk.mg.draft.') === 0 || k.indexOf('lk.dw.draft.') === 0; }); },
    // new recipe changes came in from another device: the list shows them; an open form keeps what is typed. A form
    // nobody has typed in yet opens again from the new copy (the book often arrives just after the form opened)
    changed: function () {
      if (!M.root || !document.body.contains(M.root) || M.suspended || workLock() || !P.bookEdit() || identity() !== M.identity || (window.LK_DRAW && window.LK_DRAW.open())) return;
      var e = M.ed;
      if (!e) { draw(); return; }
      // A new card can arrive after this lazy editor. Recover only its still-open missing route.
      // This uses the copy already received, with no extra read, and offers any kept draft normally.
      if (e.missing !== undefined) {
        if (M.sub[0] !== 'r' || M.sub[1] !== e.missing || !startFor(e.missing)) return;
        var missingKey = e.sub;
        openEditor(M.sub); if (M.ed) M.ed.sub = missingKey; draw();
        return;
      }
      if (!e.d || e.isNew || e.kept || !sameSnap(snapOf(e), e.snap) || stampOf(e.id) === e.stamp) return;
      var key = e.sub; openEditor(['r', e.id]); if (M.ed) M.ed.sub = key; draw();
    }
  };
})();
