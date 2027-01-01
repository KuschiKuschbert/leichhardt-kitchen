/*
  Leichhardt Kitchen Book
  Plain JavaScript, no build step. Recipes live in js/data.js, drawings in js/art.js.

  Pages (hash links, so the phone's back button works):
    #/                 landing page: six dockets (Recipes, Prep, Orders, Wastage, Transfers, Guides)
    #/recipes          the recipes, as The Pass or Tiles
    #/r/barra/laksa    a recipe; the path is the trail you took to get there
    #/prep, #/orders, #/waste, #/transfers, #/minutes, #/mail, #/drinks, #/todo, #/admin   the prep book (js/prep.js)
    #/settings         settings
*/
(function () {
  'use strict';

  // Touch browsers can defer :active until release; keep navigation feedback visible during the actual press.
  var navPress = null;
  function navRelease() { if (navPress) navPress.classList.remove('is-pressed'); navPress = null; }
  document.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary || e.button !== 0) return;
    navRelease();
    var el = e.target.closest && e.target.closest('.wtop-btn, .tm-chip, .pnav a, .tabbar a, .wm-a');
    if (el && !el.matches(':disabled, [aria-disabled="true"]')) { navPress = el; el.classList.add('is-pressed'); }
  }, { passive: true });
  document.addEventListener('pointermove', function (e) {
    if (!navPress || !e.isPrimary) return;
    var r = navPress.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) navRelease();
  }, { passive: true });
  document.addEventListener('pointerup', navRelease, { passive: true });
  document.addEventListener('pointercancel', navRelease, { passive: true });
  window.addEventListener('blur', navRelease);
  document.addEventListener('visibilitychange', navRelease);

  var D = window.LK_DATA;
  var ART = window.LK_ART;
  var app = document.getElementById('app');

  var KIND = { main: 'Main', snack: 'Snack', side: 'Side', dessert: 'Dessert', batch: 'Batch recipe', component: 'Component' };
  var VIEWS = [
    { id: 'pass', name: 'The Pass', desc: 'Dishes as plates, batch recipes as pans. Tap the food to go deeper.' },
    { id: 'tiles', name: 'Tiles', desc: 'Every recipe as a card with its drawing, search and filters on top.' }
  ];
  var TEXT = [['normal', 'Normal'], ['large', 'Large'], ['xlarge', 'Extra large']];

  /* ---------- index: worked out when the page loads, and again when the head chef's recipe changes come in ----------
     (js/overlay.js lays them over js/data.js; js/prep.js says when new ones arrived: lk-rx) */
  var byId, usedIn, rolled, rows, tags, hay, missing, unchecked;
  var MENU, PREP, placed, memb, GROUPS, SHELVES;
  var SPECIALS = 'Specials';   // the menu section the recipe form's Special switch uses (27 Oct 2026)
  // A recipe with no contains or check list gets them worked out from its ingredient tags (byTags: then every own
  // ingredient must be checked, docs/allergen-check-options/brief.md). One that sets them by hand is checked as a whole.
  function fromTags(r) {
    r.contains = []; r.check = []; r.byTags = true;
    r.ingredients.forEach(function (i) {
      (i.tags || []).forEach(function (t) {
        var maybe = t.slice(-1) === '?', a = maybe ? t.slice(0, -1) : t, list = maybe ? r.check : r.contains, from = i.name.toLowerCase();
        var have = list.filter(function (x) { return x.allergen === a; })[0];
        if (!have) list.push({ allergen: a, from: from });
        else if (have.from.split(', ').indexOf(from) < 0) have.from += ', ' + from;
      });
    });
  }
  function index() {
    // byId has no prototype, so a link or address such as constructor or toString is not a recipe
    byId = Object.create(null); usedIn = {}; rolled = {}; rows = {}; tags = {}; hay = {}; missing = {}; unchecked = {};
    D.recipes.forEach(function (r) {
      r.ingredients = r.ingredients || []; r.sections = r.sections || []; r.pins = r.pins || [];
      if (!r.contains && !r.check) fromTags(r);
      r.contains = r.contains || []; r.check = r.check || [];
      byId[r.id] = r;
    });
    D.recipes.forEach(function (r) {
      r.ingredients.forEach(function (i) { if (i.link && byId[i.link]) { var u = usedIn[i.link] = usedIn[i.link] || []; if (u.indexOf(r.id) < 0) u.push(r.id); } });
    });

    /* ---------- menu sections: the guest menu in its printed order, then the prep recipes ---------- */
    // Each group is { key, title, list }. All three views (Tiles, List, The Pass) use these.
    MENU = []; PREP = []; placed = {}; memb = {};
    // Specials (27 Oct 2026): the head chef's Special switch puts a dish in this section; it always comes first
    var menu = (D.menuOrder || []).filter(function (s) { return s.title === SPECIALS; }).concat((D.menuOrder || []).filter(function (s) { return s.title !== SPECIALS; }));
    menu.forEach(function (s, i) {
      var list = (s.ids || []).filter(function (id) { return byId[id] && !placed[id]; });
      list.forEach(function (id) { placed[id] = true; byId[id].sec = s.title; });
      if (list.length) MENU.push({ key: s.title === SPECIALS ? 'sp' : 'm' + i, title: s.title, list: list.map(function (id) { return byId[id]; }) });
    });
    // A dish that is in no menu section still shows, so nothing goes missing.
    var other = D.recipes.filter(function (r) { return !placed[r.id] && (r.kind === 'main' || r.kind === 'snack' || r.kind === 'side' || r.kind === 'dessert'); });
    other.forEach(function (r) { r.sec = 'Other dishes'; });
    if (other.length) MENU.push({ key: 'mx', title: 'Other dishes', list: other });
    [['batch', 'Batch recipes'], ['component', 'Components']].forEach(function (k) {
      var list = D.recipes.filter(function (r) { return r.kind === k[0]; });
      if (list.length) PREP.push({ key: k[0], title: k[1], list: list });
    });
    GROUPS = MENU.concat(PREP);
    GROUPS.forEach(function (g) { memb[g.key] = {}; g.list.forEach(function (r) { memb[g.key][r.id] = true; }); });
    SHELVES = MENU.concat([{ key: 'prep', title: 'Bains and prep', list: PREP.reduce(function (all, g) { return all.concat(g.list); }, []) }]);

    D.recipes.forEach(function (r) {
      var ro = roll(r.id, {}), list = [], t = [];
      Object.keys(ro.contains).forEach(function (a) { list.push({ label: a, from: ro.contains[a].join(', '), maybe: false }); t.push(a); });
      Object.keys(ro.check).forEach(function (a) {
        if (ro.contains[a]) return;
        list.push({ label: a + '?', from: 'check: ' + ro.check[a].join(', '), maybe: true });
        t.push(a + '?');
      });
      rows[r.id] = list;
      tags[r.id] = t;
      missing[r.id] = ro.missing;
      unchecked[r.id] = ro.unchecked;
      hay[r.id] = [r.name, r.avc || '', r.menu || '', r.yield, KIND[r.kind], r.sec || '', r.forLine, r.aka || ''].concat(r.ingredients.map(function (i) { return i.name; }), t).join(' ').toLowerCase();
    });
  }
  // A recipe change that breaks the book's own index is dropped: the book falls back to js/data.js alone
  // (js/overlay.js then skips the changes at the next start too, until new ones come in).
  function indexSafe() {
    try { index(); } catch (e) {
      if (!window.LK_RX) throw e;
      if (window.console) console.warn('Kitchen Book: the recipe changes could not be drawn, showing js/data.js only.', e);
      window.LK_RX.apply(true); index();
    }
  }
  indexSafe();
  /* New recipe changes came in (js/prep.js, lk-rx): lay them over js/data.js again and work the index out again.
     Ticks on a recipe whose steps changed are cleared, a kind chip that no longer exists goes back to All. */
  function reindex() {
    var was = {};
    D.recipes.forEach(function (r) { was[r.id] = JSON.stringify(r.sections); });
    if (window.LK_RX) window.LK_RX.apply();
    indexSafe();
    sq = { key: null }; vocab = null; maskCache = {};
    if (ui.kind !== 'all' && !memb[ui.kind]) ui.kind = 'all';
    var cut = false;
    Object.keys(ticks).forEach(function (k) {
      var id = k.split(':')[0];
      if (!byId[id] || JSON.stringify(byId[id].sections) !== was[id]) { delete ticks[k]; cut = true; }
    });
    if (cut) saveTicks();
  }

  function addTo(bucket, a, src) { if (!bucket[a]) bucket[a] = []; if (bucket[a].indexOf(src) < 0) bucket[a].push(src); }
  /* An ingredient nobody has checked for allergens (19 Nov 2026): no allergen tags, no "No allergens" (none: true), no
     recipe link, in a recipe that works its allergens out from the ingredients. Its card says "Allergens not checked
     yet" and Free from leaves it out, so an untagged line never reads as allergen free. */
  function notChecked(r, i) { return !!(r.byTags && !i.link && !i.none && !(i.tags && i.tags.length)); }
  function roll(id, seen) {
    if (rolled[id]) return rolled[id];
    var r = byId[id], out = { contains: {}, check: {}, missing: [], unchecked: [] };
    if (!r || seen[id]) return out;
    seen[id] = true;
    function miss(name) { if (out.missing.indexOf(name) < 0) out.missing.push(name); }
    function unk(name) { if (out.unchecked.indexOf(name) < 0) out.unchecked.push(name); }
    r.contains.forEach(function (c) { addTo(out.contains, c.allergen, c.from); });
    r.check.forEach(function (c) { addTo(out.check, c.allergen, c.from); });
    r.ingredients.forEach(function (i) {
      if (!i.link) { if (notChecked(r, i)) unk(i.name); return; }
      // Linked to a recipe that is not in the book yet: its allergens are unknown.
      if (!byId[i.link]) { miss(i.name); return; }
      var sub = roll(i.link, seen);
      Object.keys(sub.contains).forEach(function (a) { addTo(out.contains, a, byId[i.link].name); });
      Object.keys(sub.check).forEach(function (a) { addTo(out.check, a, byId[i.link].name); });
      sub.missing.forEach(miss);
      // a recipe it uses with a part not checked: named by that recipe, where the check is done
      if (sub.unchecked.length) unk(byId[i.link].name);
    });
    rolled[id] = out;
    return out;
  }

  /* ---------- settings (saved on this device) and ticked steps (this visit) ---------- */
  var SKEY = 'lk.settings.v1', TKEY = 'lk.ticks.v1';
  function store(kind) { try { var s = window[kind]; s.getItem('x'); return s; } catch (e) { return null; } }
  var LS = store('localStorage'), SS = store('sessionStorage');
  function readJSON(s, key) { if (!s) return null; try { return JSON.parse(s.getItem(key) || 'null'); } catch (e) { return null; } }
  function writeJSON(s, key, val) { if (!s) return; try { s.setItem(key, JSON.stringify(val)); } catch (e) {} }
  var settings = Object.assign({ view: null, text: 'normal' }, readJSON(LS, SKEY) || {});
  if (settings.view !== 'tiles') settings.view = 'pass'; // the list view is gone: everyone starts on the pass
  var ticks = readJSON(SS, TKEY) || {};
  function saveSettings() { writeJSON(LS, SKEY, settings); }
  function saveTicks() { writeJSON(SS, TKEY, ticks); }
  document.documentElement.setAttribute('data-text', settings.text);

  /* ---------- what the person is doing right now ---------- */
  var ui = { query: '', kind: 'all', free: [], lens: null, pick: null };

  /* ---------- small helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function isDish(r) { return r.kind === 'main' || r.kind === 'snack' || r.kind === 'side' || r.kind === 'dessert'; }
  function inKind(r) { return ui.kind === 'all' || !!(memb[ui.kind] && memb[ui.kind][r.id]); }
  function q() { return ui.query.trim().toLowerCase(); }
  function matches(id) {
    var s = search();
    if (s.free && !freeFrom(id, s.free)) return false;
    return !s.words.length || s.words.every(function (w) { return hay[id].indexOf(w) >= 0; });
  }
  /* What the search box means, worked out once per change of the box:
     - "gluten free", "gf", "no dairy", "nut free" and so on: the recipes free from those allergens (same rule as Free from)
     - otherwise every word must be in the recipe, in any order ("parmy chicken" finds Chicken Parmy)
     - and when nothing matches, a word one slip away from a word in the book is put right ("chiken" finds Chicken) */
  var ALG = { gluten: ['Gluten'], wheat: ['Gluten'], coeliac: ['Gluten'], celiac: ['Gluten'], dairy: ['Milk'], milk: ['Milk'], lactose: ['Milk'], egg: ['Egg'], eggs: ['Egg'],
    soy: ['Soy'], soya: ['Soy'], peanut: ['Peanut'], peanuts: ['Peanut'], nut: ['Peanut', 'Tree nut'], nuts: ['Peanut', 'Tree nut'], fish: ['Fish'],
    shellfish: ['Crustacean', 'Mollusc'], seafood: ['Fish', 'Crustacean', 'Mollusc'], crustacean: ['Crustacean'], prawn: ['Crustacean'], prawns: ['Crustacean'], mollusc: ['Mollusc'], sesame: ['Sesame'] };
  // Pulls the free-from part out of a search ("gf burger" is burgers free from gluten). Returns { list, rest }.
  function freeQuery(s) {
    var out = [], rest = (' ' + s + ' ').replace(/-/g, ' ').replace(/\b(gf)\b/g, ' gluten free ').replace(/\b(df)\b/g, ' dairy free ')
      .replace(/\b(?:no|without)\s+([a-z]+)|\b([a-z]+)\s+free\b/g, function (m, a, b) { var w = ALG[a || b]; if (!w) return m; w.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); }); return ' '; });
    if (!out.length) return { list: null, rest: s };
    return { list: out, rest: rest.replace(/\b(and|or)\b|[,+&]/g, ' ').replace(/\s+/g, ' ').trim() };
  }
  // not sure yet: a part with no card, or a part nobody checked for allergens. Never "free from" anything.
  function unsure(id) { return !!(missing[id].length || unchecked[id].length); }
  function freeFrom(id, list) {
    if (unsure(id)) return false;
    var ro = rolled[id];
    return list.every(function (a) { return !ro.contains[a] && !ro.check[a]; });
  }
  var sq = { key: null }, vocab = null;
  function search() {
    var s = q();
    if (sq.key === s) return sq;
    var fq = freeQuery(s);
    sq = { key: s, words: fq.rest ? fq.rest.split(/\s+/) : [], free: fq.list, fixed: '' };
    if (!sq.words.length) return sq;
    var hits = function (ws) { return D.recipes.some(function (r) { return (!sq.free || freeFrom(r.id, sq.free)) && ws.every(function (w) { return hay[r.id].indexOf(w) >= 0; }); }); };
    if (hits(sq.words)) return sq;
    if (!vocab) { vocab = {}; D.recipes.forEach(function (r) { hay[r.id].split(/[^a-z]+/).forEach(function (w) { if (w.length >= 3) vocab[w] = (vocab[w] || 0) + 1; }); }); }
    var changed = false, fixed = sq.words.map(function (w) {
      if (w.length < 4 || vocab[w] || D.recipes.some(function (r) { return hay[r.id].indexOf(w) >= 0; })) return w;
      var maxd = w.length >= 8 ? 2 : 1, best = null, bn = 0, tie = false;
      Object.keys(vocab).forEach(function (c) {
        if (Math.abs(c.length - w.length) > maxd || osa(w, c) > maxd) return;
        if (!best || vocab[c] > bn) { best = c; bn = vocab[c]; tie = false; } else if (vocab[c] === bn) tie = true;
      });
      if (best && !tie) { changed = true; return best; }
      return w;
    });
    if (changed && hits(fixed)) { sq.words = fixed; sq.fixed = fixed.join(' '); }
    return sq;
  }
  function osa(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 1; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  /* One line above the results when the search was read as something else. */
  function searchNote() {
    var s = search();
    var out = '';
    if (s.fixed) out += '<p class="s-note" role="status">Nothing for "' + esc(q()) + '". Showing <b>' + esc(s.fixed) + '</b> instead.</p>';
    if (s.free) out += '<p class="s-note" role="status"><b>Free from ' + esc(s.free.join(', ').toLowerCase()) + ':</b> recipes with none of it and no "may have". Recipes with a card still to come, or with allergens not checked yet, are left out. Always check the supplier labels before answering a guest.</p>';
    var gl = guideHits();
    if (gl.length) out += '<p class="s-note g-hits"><b>' + (gl.length === 1 ? 'Guide' : 'Guides') + ':</b> ' + gl.map(function (g) { return '<a href="#/guides/' + encodeURIComponent(g.id) + '">' + esc(g.title) + '</a>'; }).join(', ') + '</p>';
    return out;
  }
  /* How-to guides that match the search ("icombi", "fryer"), from the list kept on this phone */
  function guideHits() { return q().length >= 3 && window.LK_PREP && window.LK_PREP.guideSearch ? window.LK_PREP.guideSearch(q()) : []; }
  function freeOk(id) {
    if (!ui.free.length) return true;
    if (unsure(id)) return false; // can't promise free-from until every part has a card and is checked
    var ro = rolled[id];
    for (var k = 0; k < ui.free.length; k++) { if (ro.contains[ui.free[k]] || ro.check[ui.free[k]]) return false; }
    return true;
  }
  function hit(t) {
    if (!ui.lens || !t) return null;
    if (t.indexOf(ui.lens) >= 0) return 'has';
    if (t.indexOf(ui.lens + '?') >= 0) return 'may';
    return null;
  }
  // A recipe with parts still to come, or not checked yet, counts as "may have" for every allergen.
  function hitId(id) { return hit(tags[id]) || (ui.lens && unsure(id) ? 'may' : null); }
  function lensWord(h) { return h === 'may' ? ui.lens + '?' : ui.lens; }
  function href(stack) { return stack.length ? '#/r/' + stack.join('/') : '#/recipes'; }
  function stackTo(stack, id) { var i = stack.indexOf(id); return i >= 0 ? stack.slice(0, i + 1) : stack.concat([id]); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  var ICON = {
    // the search pill's magnifier (.find-i), drawn inside every search box since the consistency sweep, step 3 (20 Nov 2026)
    find: '<svg class="find-i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 L21 21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    todo: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5H7a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V6A1.5 1.5 0 0 0 17 4.5h-2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><rect x="9" y="3" width="6" height="3" rx="1" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M9 13l2 2 4-4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chef: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14.2A3.6 3.6 0 1 1 8.6 7.4a4.6 4.6 0 0 1 6.8 0A3.6 3.6 0 1 1 17 14.2V20H7Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M7 16.8h10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    cup: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h11v5.5A4.5 4.5 0 0 1 11.5 19h-2A4.5 4.5 0 0 1 5 14.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    exit: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M14 8l4 4-4 4M18 12H9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bell: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a5 5 0 0 0-5 5v3.5c0 1.6-1 2.7-2 4h14c-1-1.3-2-2.4-2-4V9a5 5 0 0 0-5-5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M10 19.5c.4 1 1 1.5 2 1.5s1.6-.5 2-1.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    doc: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9.5 11h5M9.5 14.5h5M9.5 18h3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    team: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="16.5" cy="9" r="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M16.5 14.2c2.2 0 3.7 1.6 4.1 4.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    mail: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3.5 7l8.5 6.5L20.5 7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
    key: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 12h9M18 12v3M21 12v2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    gear: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M19.4 13.5l1.6 1.2-1.8 3.1-1.9-.7a7.6 7.6 0 0 1-1.7 1l-.3 2h-3.6l-.3-2a7.6 7.6 0 0 1-1.7-1l-1.9.7L5 14.7l1.6-1.2a7.4 7.4 0 0 1 0-2L5 10.3l1.8-3.1 1.9.7a7.6 7.6 0 0 1 1.7-1l.3-2h3.6l.3 2a7.6 7.6 0 0 1 1.7 1l1.9-.7 1.8 3.1-1.6 1.2a7.4 7.4 0 0 1 0 2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    left: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 L5 8 L10 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    right: '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" style="flex:0 0 14px"><path d="M6 3 L11 8 L6 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path pathLength="100" d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    out: '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M5 13 L13 5 M7 5 H13 V11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    zoom: '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5.5 8.5 H11.5 M13 13 L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    plate: '<svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="9" r="3.5" fill="#E2602A"/></svg>',
    cal: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/></svg>',
    temp: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 11v6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    truck: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6h11v10h-11ZM13.5 9.5h4l3 3.5v3h-7Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="6.5" cy="17.5" r="1.8" fill="var(--paper)" stroke="currentColor" stroke-width="1.9"/><circle cx="17" cy="17.5" r="1.8" fill="var(--paper)" stroke="currentColor" stroke-width="1.9"/></svg>',
    spot: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.4-6-11a6 6 0 0 1 12 0c0 5.6-6 11-6 11Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.2" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>',
    pen: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="14" r="6.5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="9" cy="14" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M14.5 9.5 L20 4 L21.5 5.5 L16 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>'
  };

  var PRINT_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3.5h10V9M7 17.5H4.5v-7A1.5 1.5 0 0 1 6 9h12a1.5 1.5 0 0 1 1.5 1.5v7H17M7 14h10v6.5H7Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>';
  // A card flagged done: true in data.js is 100% finished: green frame on the card and its drawings, plus a Finished chip.
  var DONE_TAG = '<span class="tag done-tag">Finished</span>';

  // a drawing made in the book ('@<id>', js/overlay.js) has its own frame (LK_ART.vb); the book's own use the plate and pan frames
  function art(r, cls) {
    var vb = ART.vb && r.art ? ART.vb[r.art] : '';
    if (r.art && ART.plates[r.art]) return '<svg class="' + cls + '" viewBox="' + (vb || '2 16 212 212') + '" aria-hidden="true" focusable="false">' + ART.plates[r.art] + '</svg>';
    if (r.art && ART.pans[r.art]) return '<svg class="' + cls + '" viewBox="' + (vb || '0 0 200 140') + '" aria-hidden="true" focusable="false">' + ART.pans[r.art] + '</svg>';
    if (isDish(r)) return '<svg class="' + cls + '" viewBox="2 16 212 212" aria-hidden="true" focusable="false"><circle cx="106" cy="120" r="100" fill="#FFFFFF" stroke="#D3CEC4" stroke-width="2"/><circle cx="106" cy="120" r="60" fill="none" stroke="#C9C3B6" stroke-width="2" stroke-dasharray="6 6"/></svg>';
    return '<svg class="' + cls + '" viewBox="0 0 200 140" aria-hidden="true" focusable="false"><rect x="4" y="6" width="192" height="128" rx="14" fill="#DADDE1" stroke="#A9AFB6" stroke-width="2"/><rect x="20" y="22" width="160" height="96" rx="6" fill="none" stroke="#A9AFB6" stroke-width="2" stroke-dasharray="6 6"/></svg>';
  }

  /* ---------- shared page parts ---------- */
  var NAV_ICON = {
    home: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 30L32 10l24 20"/><path d="M14 26v28h36V26"/><path d="M27 54V38h10v16"/></svg>',
    recipes: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="13" stroke-dasharray="4 5"/><path d="M6 14v14M10 14v14M14 14v14M6 28h8M10 28v22"/><path d="M58 14c-3 2-5 6-5 11v3h5v22"/></svg>',
    prep: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="12" y="10" width="40" height="48" rx="5"/><path d="M24 10V7h16v3"/><path d="M20 24l3 3 5-6M20 38l3 3 5-6"/><path d="M34 25h12M34 39h12"/></svg>',
    orders: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 20l24-12 24 12v26L32 58 8 46z"/><path d="M8 20l24 12 24-12M32 32v26"/><path d="M20 14l24 12"/></svg>',
    waste: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 18h44"/><path d="M25 18v-6h14v6"/><path d="M15 18l3 38h28l3-38"/><path d="M27 28v18M37 28v18"/></svg>',
    // two arrows, one each way: stock that goes out to the other venues and comes in from them
    transfers: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 22h40"/><path d="M42 14l8 8-8 8"/><path d="M54 42H14"/><path d="M22 34l-8 8 8 8"/></svg>',
    cleaning: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 28h18l6 28H18zM28 28V16h10v12M28 16V9h17M38 9v7h8"/><path d="m25 42 5 5 10-11M50 22v8M46 26h8"/></svg>',
    guides: '<svg width="26" height="26" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M32 16c-6-4-14-6-24-6v38c10 0 18 2 24 6 6-4 14-6 24-6V10c-10 0-18 2-24 6z"/><path d="M32 16v38"/><path d="M14 21c4 0 8 1 12 3M14 31c4 0 8 1 12 3M38 24c4-2 8-3 12-3M38 34c4-2 8-3 12-3"/></svg>'
  };
  var NAV = [['recipes', 'Recipes', '#/recipes'], ['prep', 'Prep', '#/prep'], ['orders', 'Orders', '#/orders'], ['waste', 'Wastage', '#/waste'], ['transfers', 'Transfers', '#/transfers'], ['cleaning', 'Cleaning', '#/cleaning']];
  /* The head chef can hold Guides back from staff for now (People tab in the admin panel); js/prep.js knows who is on this phone */
  function featOn(k) { return !window.LK_PREP || !window.LK_PREP.featOn || window.LK_PREP.featOn(k); }
  function cleaningOK() { return !!(window.LK_PREP && window.LK_PREP.cleaningOK && window.LK_PREP.cleaningOK()); }
  function guidesOK() { return !!(window.LK_PREP && window.LK_PREP.kitchenAccess() && featOn('guides')); }
  function navList() { return NAV.filter(function (t) { if (window.LK_PREP && (!window.LK_PREP.privateAccess() || window.LK_PREP.functionOnly())) return t[0] === 'recipes'; return t[0] !== 'cleaning' || cleaningOK(); }); }
  function navActive() {
    var n = parseRoute().name;
    return n === 'landing' ? 'home' : (n === 'home' || n === 'recipe') ? 'recipes' : n === 'prep' ? 'prep' : n === 'orders' || n === 'order-names' ? 'orders' : n === 'waste' ? 'waste' : n === 'transfers' ? 'transfers' : n === 'cleaning' ? 'cleaning' : '';
  }
  function pillNav() {
    var a = navActive();
    return '<nav class="pnav" aria-label="Main">' + navList().map(function (t) { return '<a href="' + t[2] + '"' + (a === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + '</a>'; }).join('') + '</nav>';
  }
  function tabBar() {
    var a = navActive();
    return '<nav class="tabbar" aria-label="Main">' + navList().map(function (t) { return '<a href="' + t[2] + '"' + (a === t[0] ? ' aria-current="page"' : '') + '>' + NAV_ICON[t[0]] + '<span>' + t[1] + '</span></a>'; }).join('') + '</nav>';
  }
  /* Touch shortcuts use the same permitted main tabs. Nothing is prefetched or saved by a gesture.
     Start away from system Back edges; fields, sheets and horizontal scrollers keep their own gestures. */
  var pageSwipe = null, pageSwipeClick = 0, pageSwipeArrival = null, pageSwipeMotion = null;
  var pageSwipeFields = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"]';
  function pageSwipeReady() {
    var P = window.LK_PREP, active = document.activeElement, selection = window.getSelection();
    return !!(P && P.privateAccess() && !P.functionOnly() && !P.workLock() && !P.sendFirst() &&
      document.visibilityState !== 'hidden' && !(active && active.matches(pageSwipeFields)) &&
      !(selection && !selection.isCollapsed && selection.toString()) && !(window.visualViewport && visualViewport.scale > 1.05) &&
      !document.querySelector('.wm-wrap, .cooling-wrap, .fn-pop, .sheet-bg, .p-sheet, .nt-wrap, .mlp-wrap, .gz-wrap, dialog[open], [aria-modal="true"]'));
  }
  function pageSwipeFrom(el) {
    if (!el.closest || !el.closest('.page') || el.closest(pageSwipeFields + ', summary, canvas, nav, .wtop, .tabbar, [data-no-page-swipe]')) return false;
    var action = el.closest('button, [role="button"]');
    if (action && !action.closest('.nb-row')) return false;
    var link = el.closest('a');
    if (link && !link.matches('.dish, .tile')) return false;
    for (var n = el; n && n !== app; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return false;
    }
    return true;
  }
  function pageSwipeQuiet() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function pageSwipeClearMotion() {
    var motion = pageSwipeMotion; pageSwipeMotion = null;
    if (motion) { motion.animation.cancel(); motion.page.classList.remove('page-swipe-surface'); }
    app.classList.remove('page-swiping');
  }
  function pageSwipeSettle(page, from) {
    pageSwipeClearMotion();
    if (!page || !page.isConnected || !from || pageSwipeQuiet()) return;
    page.classList.add('page-swipe-surface'); app.classList.add('page-swiping');
    // Relative position keeps the Add dock anchored to the viewport; a transform would move its containing block.
    var animation = page.animate([{ left: from + 'px' }, { left: '0px' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
    pageSwipeMotion = { page: page, animation: animation };
    animation.onfinish = function () { if (pageSwipeMotion && pageSwipeMotion.animation === animation) pageSwipeClearMotion(); };
  }
  function pageSwipeReset(settle) {
    var drag = pageSwipe; pageSwipe = null;
    if (!drag) return;
    drag.page.classList.remove('page-swipe-surface'); drag.page.style.removeProperty('--page-swipe-x');
    app.classList.remove('page-swiping');
    if (drag.moved) pageSwipeClick = performance.now() + 400;
    if (settle) pageSwipeSettle(drag.page, drag.offset || 0);
  }
  document.addEventListener('touchstart', function (e) {
    pageSwipeClick = 0;
    if (pageSwipe) { pageSwipeReset(true); return; }
    if (e.touches.length !== 1 || e.defaultPrevented || !pageSwipeReady() || !pageSwipeFrom(e.target)) return;
    var t = e.touches[0], hash = location.hash, tabs = navList(), index = tabs.findIndex(function (tab) { return tab[2] === hash; });
    if (index < 0 || t.clientX < 24 || t.clientX > innerWidth - 24) return;
    pageSwipeClearMotion();
    pageSwipe = { id: t.identifier, x: t.clientX, y: t.clientY, hash: hash, tabs: tabs, index: index, page: e.target.closest('.page'), moved: false };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    var drag = pageSwipe; if (!drag) return;
    var t = e.touches.length === 1 && e.touches[0];
    if (!t || t.identifier !== drag.id || location.hash !== drag.hash || !drag.page.isConnected || !pageSwipeReady()) { pageSwipeReset(true); return; }
    var dx = t.clientX - drag.x, dy = t.clientY - drag.y;
    if (!drag.moved) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.5 || !e.cancelable) { pageSwipeReset(false); return; }
      drag.to = drag.tabs[drag.index + (dx < 0 ? 1 : -1)];
      if (!drag.to) { pageSwipeReset(false); return; }
      drag.direction = dx < 0 ? 1 : -1; drag.moved = true;
    }
    if (e.cancelable) e.preventDefault();
    if (!pageSwipeQuiet()) {
      drag.offset = Math.max(-64, Math.min(64, dx * .28));
      drag.page.classList.add('page-swipe-surface'); app.classList.add('page-swiping');
      drag.page.style.setProperty('--page-swipe-x', drag.offset + 'px');
    }
  }, { passive: false });
  document.addEventListener('touchend', function (e) {
    var drag = pageSwipe; if (!drag) return;
    var t = Array.prototype.find.call(e.changedTouches, function (touch) { return touch.identifier === drag.id; });
    if (!t) return;
    var dx = t.clientX - drag.x, dy = t.clientY - drag.y;
    var go = drag.moved && !e.touches.length && Math.abs(dx) >= 72 && Math.abs(dx) >= Math.abs(dy) * 1.5 &&
      (dx < 0 ? 1 : -1) === drag.direction && location.hash === drag.hash && drag.page.isConnected && pageSwipeReady() &&
      navList().some(function (tab) { return tab[2] === drag.to[2]; });
    pageSwipeReset(!go);
    if (!go) return;
    if (e.cancelable) e.preventDefault();
    pageSwipeArrival = { hash: drag.to[2], direction: drag.direction };
    location.hash = drag.to[2];
  }, { passive: false });
  document.addEventListener('touchcancel', function () { pageSwipeReset(true); }, { passive: true });
  document.addEventListener('click', function (e) {
    if (e.isTrusted && e.detail && performance.now() < pageSwipeClick) {
      e.preventDefault(); e.stopImmediatePropagation(); pageSwipeClick = 0;
    }
  }, true);
  window.addEventListener('hashchange', function () { pageSwipeReset(false); pageSwipeClearMotion(); });
  /* A tap on a main tab settles the page in from the side it comes from, as a swipe does, but shorter (16 px, 180 ms;
     head chef, 1 Dec 2026, the flatness audit). The tab bar stays put; reduced motion and Back or Forward stay still,
     since only a tab tap sets the arrival. Nothing waits for it: the page is usable at once. */
  var tabReturns = null;
  document.addEventListener('click', function (e) {
    var link = !e.defaultPrevented && e.target.closest && e.target.closest('.tabbar a[href], .pnav a[href]');
    if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey) { tabReturns = null; return; }
    var to = link.getAttribute('href'), tabs = navList();
    var from = tabs.findIndex(function (t) { return t[2] === location.hash; }), at = tabs.findIndex(function (t) { return t[2] === to; });
    if (from < 0 || at < 0 || from === at) { tabReturns = null; return; }
    pageSwipeArrival = { hash: to, direction: at > from ? 1 : -1, px: 16 };
    // A short run of alternating tabs is a clue to investigate, never proof of a mistake.
    // Count only consecutive real taps. Keep no history, names or route parameters.
    var health = window.LK_HEALTH;
    if (!health || !e.isTrusted) { tabReturns = null; return; }
    var visit = health.active(), time = performance.now();
    if (visit < 0) { tabReturns = null; return; }
    var previous = tabReturns;
    if (!previous || previous.visit !== visit || previous.from !== at || previous.to !== from || time - previous.start > 30000) {
      previous = { start: time, count: 0 };
    }
    tabReturns = { visit: visit, from: from, to: at, count: previous.count + 1, start: previous.start };
    if (tabReturns.count === 4) {
      tabReturns = null;
      health.report('Repeated tab returns', 'Four consecutive switches in 30 seconds ending on ' + tabs[at][1]);
    }
  });
  /* A tap on a link inside the page (a recipe, a Home docket or board row) fades the new page in from 0.55 over
     0.18 s, with nothing moving (head chef's choice after the council's round 2, 1 Dec 2026, docs/navigation.md).
     Back and Forward, the main tabs (their own settle) and reduced motion stay still; a second draw of the same page
     within the 0.18 s carries the fade on (a negative delay) instead of starting it again. */
  var pageFade = null;
  document.addEventListener('click', function (e) {
    var link = !e.defaultPrevented && e.target.closest && e.target.closest('#app a[href^="#/"]');
    if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey || link.closest('.tabbar, .pnav, .wtop')) return;
    var to = link.getAttribute('href');
    if (to !== location.hash) pageFade = { hash: to, at: 0 };
  });
  function pageFadePaint() {
    if (!pageFade) return;
    if (pageFade.hash !== location.hash) { pageFade = null; return; }
    var t = pageFade.at ? performance.now() - pageFade.at : 0;
    if (!pageFade.at) pageFade.at = performance.now();
    var pg = app.querySelector('.page, #main');
    if (t >= 180 || !pg || pageSwipeQuiet()) { if (t >= 180) pageFade = null; return; }
    pg.classList.add('lk-fade-in'); pg.style.animationDelay = t ? '-' + Math.round(t) + 'ms' : '';
    // the fade is over once it has played: take its class off, so the page Back leaves never still carries it
    // (a recipe left by Back kept .lk-fade-in until the list was drawn: felt-taps-2 "Back stays still", 2 Dec 2026)
    if (!pg.lkFadeEnd) { pg.lkFadeEnd = true; pg.addEventListener('animationend', function end(ev) { if (ev.target !== pg) return; pg.removeEventListener('animationend', end); pg.lkFadeEnd = false; pg.classList.remove('lk-fade-in'); pg.style.animationDelay = ''; }); }
  }
  window.addEventListener('blur', function () { pageSwipeReset(false); pageSwipeClearMotion(); pageSwipeArrival = null; });
  window.addEventListener('resize', function () { pageSwipeReset(false); pageSwipeClearMotion(); });
  document.addEventListener('visibilitychange', function () { pageSwipeReset(false); pageSwipeClearMotion(); pageSwipeArrival = null; });
  var SW_ICON = {
    pass: '<svg width="20" height="20" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="12" stroke-dasharray="4 5"/></svg>',
    tiles: '<svg width="20" height="20" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="20" height="20" rx="3"/><rect x="36" y="8" width="20" height="20" rx="3"/><rect x="8" y="36" width="20" height="20" rx="3"/><rect x="36" y="36" width="20" height="20" rx="3"/></svg>'
  };
  function viewSwitch() {
    var n = parseRoute().name;
    if (n !== 'home' && n !== 'recipe') return '';
    return '<div class="vsw" role="group" aria-label="How the recipes are shown">' + VIEWS.map(function (v) {
      return '<button type="button" data-act="topview" data-val="' + v.id + '" data-k="topview:' + v.id + '" aria-pressed="' + (settings.view === v.id) + '" aria-label="' + esc(v.name) + '">' + SW_ICON[v.id] + '<span>' + (v.id === 'pass' ? 'Pass' : 'Tiles') + '</span></button>';
    }).join('') + '</div>';
  }
  /* Admin lives in the chef hat's menu (21 Oct 2026, moved from its own key button in the top bar), on every page.
     It only shows on a phone or computer where the head chef is signed in with Google and has passed the owner check
     (lk.admin, set by js/prep.js), or, as "Sign in with Google", while the Head chef is signed in with their PIN on a
     phone that has not signed in with Google yet: a tap opens the admin page, one tap from the Google sign-in. */
  // the head chef's Google sign-in on this device, and the head chef is the one using it (not staff on a shared tablet)
  function isAdminDevice() { try { return !!LS && LS.getItem('lk.admin') === '1' && !(window.LK_PREP && window.LK_PREP.ownerHere && !window.LK_PREP.ownerHere()); } catch (e) { return false; } }
  // the number of open kitchen mail (js/prep.js reads it on the head chef's device and says when it changes: lk-mail)
  function mailOpen() { return isAdminDevice() && window.LK_PREP && window.LK_PREP.mailInfo ? window.LK_PREP.mailInfo().n || 0 : 0; }
  function mailBadge(n) { return n ? '<span class="adm-n" aria-hidden="true">' + (n > 99 ? '99+' : n) + '</span>' : ''; }
  function adminItem() {
    var on = parseRoute().name === 'admin' ? ' aria-current="page"' : '';
    if (!isAdminDevice()) {
      if (!(window.LK_PREP && window.LK_PREP.headPin && window.LK_PREP.headPin())) return '';
      return '<a class="wm-a wm-tile wm-adm" href="#/admin" data-who="go"' + on + '>' + ICON.key + '<span><b>Admin panel</b><small>Sign in with Google</small></span></a>';
    }
    var n = mailOpen(), P = window.LK_PREP;
    // the open mail shows once in the menu, as the same orange count as on the hat (22 Oct 2026). While some of it is new
    // and the head chef is the one here (their PIN, or nobody signed in), the item opens the Mail tab (23 Oct 2026). A sous
    // chef on that tablet still lands on the last page, so the mail is not marked seen for Chef by someone else.
    var toMail = n && P.mailInfo().fresh && (!P.whoName() || (P.headPin && P.headPin()));
    return '<a class="wm-a wm-tile wm-adm is-signed" href="#/admin" data-who="' + (toMail ? 'admmail' : 'go') + '"' + on + (n ? ' aria-label="Admin panel, ' + n + ' open kitchen mail"' : '') + '>' + ICON.key + '<span><b>Admin panel</b></span>' + mailBadge(n) + '</a>';
  }
  /* The chalk KB logo (letters drawn as paths, so it needs no font). The same mark is the app icon and the browser tab icon. */
  var LOGO_MARK = '<svg class="rb-mark" viewBox="40 60 432 380" width="56" height="49" aria-hidden="true" focusable="false"><path d="M113.44999999999999 365.98Q109.03 363.26 105.28999999999999 359.35Q101.54999999999998 355.44 103.58999999999999 348.3Q103.25 344.22 104.1 340.48Q104.94999999999999 336.74 105.28999999999999 335.38Q106.99 335.38 107.32999999999998 333.51Q107.66999999999999 331.64 107.66999999999999 330.28Q107.66999999999999 327.56 109.71 321.1Q111.75 314.64 113.78999999999999 307.5Q116.50999999999999 301.72 119.05999999999999 295.26Q121.60999999999999 288.8 121.60999999999999 287.44Q121.60999999999999 284.72 122.96999999999998 281.83000000000004Q124.32999999999998 278.94 126.03 276.22Q127.72999999999999 272.14 128.57999999999998 267.21Q129.43 262.28 129.43 259.56Q131.47 255.14 133.85 250.04Q136.23 244.94 137.59 239.5Q139.63 233.71999999999997 143.70999999999998 222.32999999999998Q147.79 210.94 152.20999999999998 199.38Q155.26999999999998 192.92 158.16 185.95Q161.05 178.98 163.43 174.04999999999998Q165.81 169.11999999999998 166.82999999999998 169.11999999999998Q166.82999999999998 169.11999999999998 166.82999999999998 167.92999999999998Q166.82999999999998 166.73999999999998 166.82999999999998 165.38Q166.82999999999998 163.67999999999998 169.54999999999998 158.75Q172.26999999999998 153.82 174.64999999999998 148.38Q178.05 143.27999999999997 179.41 138.69Q180.76999999999998 134.1 180.76999999999998 134.1Q180.76999999999998 134.1 182.13 131.89Q183.49 129.67999999999998 184.85 128.32Q193.69 123.55999999999997 199.98000000000002 123.55999999999997Q206.27 123.55999999999997 208.65 131.71999999999997Q211.37 139.2 211.03 142.08999999999997Q210.69 144.98 208.65 149.05999999999997Q205.93 155.17999999999998 201.51 164.52999999999997Q197.09 173.88 192.32999999999998 184.42Q187.57 194.95999999999998 183.32 204.64999999999998Q179.07 214.34 176.51999999999998 221.14Q173.97 227.94 173.97 229.64L159.69 264.65999999999997Q158.32999999999998 267.03999999999996 155.26999999999998 276.73Q152.20999999999998 286.42 148.13 299.85Q144.05 313.28 139.8 327.04999999999995Q135.55 340.82 131.47 352.04Q129.43 357.82 127.73 361.73Q126.03 365.64 124.33 367.68Q122.63 369.72 120.25 369.72Q118.88999999999999 369.72 117.19 368.70000000000005Q115.49 367.68 113.44999999999999 365.98ZM233.81 365.3Q230.75 365.64 225.48000000000002 362.40999999999997Q220.21 359.18 214.26 354.42Q208.31 349.66 203.04 344.56Q197.76999999999998 339.46 194.70999999999998 335.72Q189.26999999999998 327.9 180.94 314.64Q172.61 301.38 168.53 286.76Q166.14999999999998 275.88 163.6 269.25Q161.05 262.62 161.05 257.52L161.39 236.44L186.20999999999998 234.74Q187.91 253.1 191.64999999999998 265.17Q195.39 277.24 200.49 286.76Q204.57 295.6 209.5 304.1Q214.43 312.6 220.55 318.38Q228.37 326.88 234.49 330.96000000000004Q240.61 335.04 243.67000000000002 335.04Q250.13 338.1 253.19 340.82000000000005Q256.25 343.54 257.27 345.58000000000004Q258.28999999999996 347.62 257.95 349.32Q258.28999999999996 350.34 257.61 353.90999999999997Q256.93 357.48 255.57 361.05Q254.21 364.62 251.83 365.64Q249.45 368.02 245.70999999999998 368.53Q241.97 369.04 233.81 365.3ZM154.93 235.42 179.75 217.06Q180.76999999999998 216.04 185.7 211.45Q190.63 206.85999999999999 204.91 195.98L249.79 159.6Q258.28999999999996 155.17999999999998 265.42999999999995 149.73999999999998Q272.57 144.29999999999998 277.33000000000004 141.23999999999998Q283.11 137.16 289.23 132.74Q295.35 128.32 296.71000000000004 128.66Q299.43 127.29999999999998 303.16999999999996 131.20999999999998Q306.90999999999997 135.11999999999998 309.46 140.39Q312.01 145.66 311.67 148.38Q312.35 151.77999999999997 310.65000000000003 154.15999999999997Q308.95000000000005 156.54 301.81 160.61999999999998Q293.31 164.35999999999999 288.38 167.76Q283.45000000000005 171.16 282.77 172.85999999999999Q282.77 172.85999999999999 275.63 178.29999999999998Q268.49 183.73999999999998 258.63 190.54Q245.03 199.72 236.36 206.69Q227.69 213.66 224.97 217.73999999999998Q223.61 217.73999999999998 222.42000000000002 218.76Q221.23 219.78 219.87 219.44Q219.87 219.44 217.15 221.31Q214.43 223.18 213.07 225.21999999999997Q212.39 226.92 210.18 229.64Q207.97 232.35999999999999 204.91 232.01999999999998Q202.53 233.38 196.41 237.63Q190.29 241.88 183.66 246.98Q177.03 252.07999999999998 172.26999999999998 256.15999999999997Q167.51 260.24 167.17000000000002 260.91999999999996ZM318.47 374.48Q303.85 364.96 301.3 355.44Q298.75 345.92 307.93 340.14Q309.96999999999997 338.78 315.91999999999996 339.79999999999995Q321.87 340.82 324.93 343.88Q331.73 350.0 340.4 351.53Q349.07 353.06 361.65 349.66Q375.93 345.24 383.58000000000004 338.61Q391.23 331.98 400.75 320.42Q407.89 311.24 410.78 302.4Q413.66999999999996 293.56 413.5 286.25Q413.33000000000004 278.94 409.93 275.2Q401.43 263.3 388.85 258.71000000000004Q376.27 254.12 355.87 259.56Q353.49 259.9 348.73 260.91999999999996Q343.97 261.94 340.23 262.78999999999996Q336.49 263.64 336.15 263.64Q333.77 264.32 332.40999999999997 264.32Q331.05 264.32 329.18 267.54999999999995Q327.31 270.78 323.57 280.80999999999995Q319.83 290.84 312.35 311.58Q305.21 332.32 300.28 340.99Q295.35 349.66 291.61 348.81Q287.87 347.96 283.11 341.5Q280.39 336.74 277.15999999999997 330.96000000000004Q273.93 325.18 277.33 319.06Q279.03 316.0 280.04999999999995 313.45Q281.07 310.9 282.77 304.44Q284.46999999999997 299.34 289.4 286.59Q294.33 273.84 301.13 256.66999999999996Q307.93 239.5 315.40999999999997 221.14Q322.89 202.78 329.86 186.45999999999998Q336.83 170.14 341.59 158.92Q346.35 148.38 347.37 143.62Q348.39 138.85999999999999 346.69 138.51999999999998Q346.69 136.82 345.66999999999996 135.29Q344.65 133.76 344.99 132.39999999999998Q344.99 131.04 350.94 128.65999999999997Q356.89 126.27999999999997 363.69 124.23999999999998Q370.49 122.19999999999999 373.55 122.88Q375.25 122.88 377.63 122.71Q380.01 122.53999999999999 380.01 121.17999999999998Q381.03 121.17999999999998 386.46999999999997 120.49999999999999Q391.90999999999997 119.82 398.37 120.49999999999997Q421.15 122.53999999999999 435.77 133.58999999999997Q450.39 144.64 450.05 168.78Q449.71000000000004 174.55999999999997 445.29 183.73999999999998Q440.87 192.92 434.24 202.1Q427.61 211.28 420.13 218.07999999999998Q415.71000000000004 221.82 410.78000000000003 225.73Q405.85 229.64 402.28000000000003 232.19Q398.71000000000004 234.74 398.71000000000004 234.74Q398.71000000000004 234.74 401.43 235.76Q404.15 236.77999999999997 407.21000000000004 237.8Q422.85 243.57999999999998 431.86 252.42Q440.87 261.26 444.61 276.9Q445.97 282.0 444.78000000000003 289.48Q443.59000000000003 296.96 441.55 304.27Q439.51 311.58 437.13 316.68Q434.75 319.06 433.39 321.61Q432.03 324.15999999999997 432.03 324.15999999999997Q432.03 324.84 429.31 329.42999999999995Q426.59000000000003 334.02 422.85 339.46Q419.11 344.9 415.71000000000004 348.98Q412.31 351.7 406.02 356.63Q399.73 361.56 392.42 366.32Q385.11 371.08 378.65 373.46Q369.13 377.54 357.4 379.07000000000005Q345.67 380.6 335.13 379.41Q324.59 378.22 318.47 374.48ZM342.95 233.38Q342.95 233.38 348.56 232.19Q354.17 231.0 360.97 229.47Q367.77 227.94 371.17 226.57999999999998Q372.87 225.56 376.1 223.86Q379.33 222.16 382.73 218.76Q387.49 214.34 392.93 208.73Q398.37 203.11999999999998 403.64 196.65999999999997Q408.90999999999997 190.2 412.65 182.72Q420.47 170.48 421.15000000000003 165.04Q421.83000000000004 159.6 417.40999999999997 155.17999999999998Q414.35 151.44 408.91 149.57Q403.47 147.7 397.18 147.52999999999997Q390.89 147.35999999999999 385.11 149.05999999999997Q380.69 150.42 378.31 152.29Q375.93 154.16 375.93 157.89999999999998Q375.93 160.95999999999998 374.06 164.19Q372.19 167.42 370.49 169.11999999999998Q370.15 171.5 368.28 173.70999999999998Q366.40999999999997 175.92 366.40999999999997 175.92Q366.40999999999997 177.28 362.15999999999997 184.25Q357.90999999999997 191.22 353.15 204.14Q347.03 218.76 344.99 225.22Q342.95 231.68 342.95 233.38Z" fill="#FBF8F1" transform="rotate(-6 256 256)"/><path d="M90 400 C190 378 300 374 430 388" fill="none" stroke="#E2602A" stroke-width="28" stroke-linecap="round"/></svg>';
  /* The bell opens today's shift pings (written by the head chef or a sous chef). It stays hidden until there is a ping for today, and shows a dot while the pings are unread on this phone. The prep book fills it in once it has read them. */
  var BELL = '<svg width="22" height="22" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M32 8c-9 0-16 7-16 16v10c0 5-3 8-6 12h44c-3-4-6-7-6-12V24c0-9-7-16-16-16z"/><path d="M26 52c1 4 3 6 6 6s5-2 6-6"/></svg>';
  /* A chef hat in a ring at the right of the top bar, on every phone, framed like Admin: it holds Settings for everyone.
     While a person is signed in the ring is solid, their name is in the title everywhere and next to the hat from 1400
     px, where there is room (at 1280 px it pushed "Kitchen Book" onto two lines). On the head chef's device it carries the
     count of open kitchen mail. A tap opens a small menu: Kitchen mail
     (write to the head chef; not for the head chef, who reads it in the admin panel), the drinks run, Meeting minutes
     (chefs open the register from its top bar), Functions in one place for everyone (22 Oct 2026: function managers
     book them, everyone else reads today's and the next days'), My section (staff and leads,
     once the head chef has set up kitchen sections: today's section, a tap changes it), a Chef group (Admin panel where
     adminItem() allows, Manage Recipes & Drawings, then for the head chef and sous chefs Shift pings, Chef to-do and
     Manage staff; not Manage staff on the head chef's own Google device, where it is People in the admin panel), Settings
     and Sign out,
     which hands the phone to the next person. With nobody signed in the ring is dashed and the menu has Sign in ("Who
     are you?", then back to the same page), Admin panel on the head chef's personal device, and Settings. Not with no
     signal before what this phone may open is known (LK_PREP.offline(): the settings not in, or the head chef's owner
     check waiting): then the no-signal sentence in place of Sign in, which would forget the person or the head chef mark.
     Each item is one line (shortened 22 Oct 2026); a second line shows only when it changes: today's section, Sign in
     with Google, and Sign out's "Not saved yet" (or "Not sent yet"). js/prep.js says when the person changes (lk-who). */
  // One initial policy for the hat, menu and Settings, including names outside the Latin alphabet.
  var initialSegmenter = window.Intl && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function initial(n) {
    var text = String(n || '').trim(), m;
    if (initialSegmenter) {
      var part = Array.from(initialSegmenter.segment(text)).find(function (x) { return /[\p{L}\p{N}]/u.test(x.segment); });
      return part ? part.segment.toUpperCase() : '?';
    }
    m = text.match(/[\p{L}\p{N}]\p{M}*/u); return m ? m[0].toUpperCase() : '?';
  }
  // The welcome flip runs 1.1 s from a sign-in. A top bar redrawn in that time (the first PIN of the day moves to Home and
  // redraws it, 10 Nov 2026) carries the flip on from where it was, so it is neither cut nor started again.
  // Date.now(): time passing on this phone only.
  var whoFlipEnd = 0;
  function updateState() {
    return window.LK_UPDATE && window.LK_UPDATE.state ? window.LK_UPDATE.state() : '';
  }
  var currentVersionDescription = 'This device is up to date.';
  function whoMark(flip) {
    if (flip) whoFlipEnd = Date.now() + 1100;
    var left = whoFlipEnd - Date.now();
    var n = window.LK_PREP && window.LK_PREP.whoName ? window.LK_PREP.whoName() : '';
    var rn = parseRoute().name, here = rn === 'settings' || rn === 'admin' ? ' aria-current="page"' : '';
    // open kitchen mail shows as a count on the hat, as it did on the Admin key
    var ml = mailOpen(), mt = ml ? ', ' + ml + ' open kitchen mail' : '';
    // who is signed in shows on the hat itself (3 Nov 2026, the Writing as row went): their initial in a small disc, and on
    // a shared screen their display name next to it, with the complete name in the menu and accessible label
    var sh = n && window.LK_DEVICE && window.LK_DEVICE.mode() === 'shared' ? ' is-shared' : '';
    return '<button type="button" class="wtop-btn wtop-who' + (n ? ' on' : '') + sh + (n && left > 0 ? ' flip' : '') + '"' + (n && left > 0 && left < 1100 ? ' style="animation-delay:-' + (1100 - left) + 'ms"' : '') + ' data-who="menu" aria-haspopup="dialog" aria-expanded="' + !!wmenu + '"' + here + (updateState() === 'current' ? ' aria-description="' + currentVersionDescription + '"' : '') + (n ? ' title="Signed in as ' + esc(n) + mt + '" aria-label="Signed in as ' + esc(n) + ', menu and Settings' + mt + '"' : ' title="Menu and Settings' + mt + '" aria-label="Menu and Settings' + mt + '"') + '>' + chefIcon() + (n ? '<span class="wtop-av" aria-hidden="true">' + esc(initial(n)) + '</span>' : '') + '<span class="wtop-lbl wtop-who-n">' + esc(n) + '</span>' + mailBadge(ml) + '</button>';
  }
  // A roster rename patches current identity in place. Keep the open menu, focused control and draft warnings.
  // Reuses the existing config event and held roster: no reads, listeners or separate profile cache.
  function whoNamePaint() {
    var P = window.LK_PREP, n = P && P.whoName ? P.whoName() : '', el = app.querySelector('.wtop-who');
    if (el) {
      var ml = mailOpen(), mt = ml ? ', ' + ml + ' open kitchen mail' : '';
      el.setAttribute('title', (n ? 'Signed in as ' + n : 'Menu and Settings') + mt);
      el.setAttribute('aria-label', (n ? 'Signed in as ' + n + ', menu and Settings' : 'Menu and Settings') + mt);
      el.classList.toggle('on', !!n);
      el.classList.toggle('is-shared', !!(n && window.LK_DEVICE && window.LK_DEVICE.mode() === 'shared'));
      var label = el.querySelector('.wtop-who-n'), avatar = el.querySelector('.wtop-av');
      if (label) label.textContent = n;
      if (avatar) { if (n) avatar.textContent = initial(n); else avatar.remove(); }
    }
    if (!wmenu) return;
    if (!n) { whoMenuClose(false, true); return; }
    var name = wmenu.querySelector('.wm-me-n b'), mark = wmenu.querySelector('.wm-av'), out = wmenu.querySelector('.wm-out b'), nav = wmenu.querySelector('.wm');
    if (name) name.textContent = n;
    if (mark) mark.textContent = initial(n);
    if (out) out.textContent = 'Not ' + n + '? Sign out';
    if (nav) nav.setAttribute('aria-label', n);
  }
  /* Manage Recipes & Drawings (21 Oct 2026): the head chef only (js/prep.js bookEdit: their PIN as Head chef, or their
     Google device with nobody else signed in). Everyone else reads the recipes as before. */
  function bookEdit() { return !!(window.LK_PREP && window.LK_PREP.bookEdit && window.LK_PREP.bookEdit()); }
  // Functions in the chef hat's menu: only for someone the head chef ticked for Functions (or the head chef's Google device)
  function fnOK() { return !!(window.LK_PREP && window.LK_PREP.fnOK && window.LK_PREP.fnOK()); }
  /* Small lines on the chef hat's tiles (4 Nov 2026, a piece of B in the agreed work pages design): only what the book
     already knows, "1 to sign" on Meeting minutes, "Today 18:00" on Functions, "PFD 14:00" on Supplier order */
  function tileLine(s) { return s ? '<small class="wm-due">' + esc(s) + '</small>' : ''; }
  function fnLine() { return window.LK_FN && window.LK_FN.hatLine ? window.LK_FN.hatLine() : ''; }
  /* One way in for everyone signed in (owner, 13 Dec 2026): Functions and events (#/fn), the confirmed functions and
     what is on at the hotel. Someone who may book finds Manage functions at the top of that page; the hat had a second
     Functions tile for them that opened the booking list, with the events one tap further behind "Kitchen view". */
  function fnViewItem() {
    var on = /^(fn|functions)$/.test(parseRoute().name) ? ' aria-current="page"' : '';
    return '<a class="wm-a wm-tile wm-fv" href="#/fn" data-who="go"' + on + '>' + ICON.cal + '<span><b>Functions and events</b>' + tileLine(fnLine()) + '</span></a>';
  }
  /* Chef to-do (#/todo, 23 Oct 2026): the head chef and the sous chefs with their PIN, or the head chef's Google device
     with nobody signed in (js/prep.js todoOK). Staff never get the row, and the rules keep the list from them. */
  function todoOK() { return !!(window.LK_PREP && window.LK_PREP.todoOK && window.LK_PREP.todoOK()); }
  /* Today's team (#/team, 7 Nov 2026): the head chef and the sous chefs with their PIN, or the head chef's Google device;
     "Not set yet" under it until today's team is saved. The Team and clock icon comes from js/prep.js. */
  function teamItem(unset) {
    var on = parseRoute().name === 'team' ? ' aria-current="page"' : '', icon = window.LK_PREP && window.LK_PREP.teamIcon ? window.LK_PREP.teamIcon(22) : ICON.team;
    return '<a class="wm-a wm-tile wm-team" href="#/team" data-who="go"' + on + '>' + icon + '<span><b>Today\'s team</b>' + (unset ? '<small class="wm-due">Not set yet</small>' : '') + '</span></a>';
  }
  function todoItem() {
    var on = parseRoute().name === 'todo' ? ' aria-current="page"' : '';
    return '<a class="wm-a wm-tile wm-todo" href="#/todo" data-who="go"' + on + '>' + ICON.todo + '<span><b>Chef to-do</b></span></a>';
  }
  function deliveryItem() {
    if (!window.LK_PREP || !window.LK_PREP.privateAccess()) return '';
    return '<a class="wm-a wm-tile wm-delivery" href="#/deliveries" data-who="go"' + (parseRoute().name === 'deliveries' ? ' aria-current="page"' : '') + '>' + ICON.temp + '<span><b>Delivery received</b></span></a>';
  }
  function guidesItem() {
    return guidesOK() ? '<a class="wm-a wm-tile" href="#/guides" data-who="go"' + (parseRoute().name === 'guides' ? ' aria-current="page"' : '') + '>' + NAV_ICON.guides + '<span><b>Guides</b></span></a>' : '';
  }
  function supplierOK() { return !!(window.LK_PREP && window.LK_PREP.supplier && window.LK_PREP.supplier().read()); }
  // the no-signal sentence while the kitchen's settings are not loaded and there is no signal (js/prep.js), otherwise ''
  function offline() { return window.LK_PREP && window.LK_PREP.offline ? window.LK_PREP.offline() : ''; }
  function supplierItem() {
    return '<a class="wm-a wm-tile wm-supplier" href="#/suppliers" data-who="go"' + (parseRoute().name === 'suppliers' ? ' aria-current="page"' : '') + '>' + ICON.truck + '<span><b>Supplier order</b>' + tileLine(window.LK_PREP && window.LK_PREP.cutHat ? window.LK_PREP.cutHat() : '') + '</span></a>';
  }
  function manageItem() {
    var on = parseRoute().name === 'manage' ? ' aria-current="page"' : '';
    return '<a class="wm-a wm-tile wm-mg" href="#/manage" data-who="go"' + on + '>' + ICON.pen + '<span><b>Recipes &amp; drawings</b></span></a>';
  }
  /* The chef mark's menu, appended to document.body (a top bar redraw does not remove it). Clicks use data-who. */
  var wmenu = null, wmenuHistory = null;
  function whoMenuClose(back, fromHistory) {
    if (!wmenu) return;
    wmenu.remove(); wmenu = null;
    var finish = wmenuHistory; wmenuHistory = null; if (finish) finish(!!fromHistory);
    var b = app.querySelector('.wtop-who');
    if (b) { b.setAttribute('aria-expanded', 'false'); if (back) b.focus({ preventScroll: true }); }
  }
  /* The chef hat's menu (3 Nov 2026, the head chef's 24 Oct pick, built out in the work pages redesign): on a phone it
     comes up from the bottom as a sheet, in thumb reach; from 720 px it is a panel under the hat. A person card on top
     (name, role, and Sign out, which hands the phone over the way "Not you?" on the page did), then since 8 Nov 2026
     (redesign step 7) a list in two groups, Every day and More, one row each with its small line on the right, and
     Settings last. The sheet scrolls within the screen when a person's links need more room. A
     row's small line only says what the book already knows (minutes to sign, today's section, Sign in with Google);
     nothing is read to fill it. Every tappable item is still a .wm-a (the Tab trap and L.chefItems() read them). */
  function whoMenuOpen(btn) {
    var n = window.LK_PREP && window.LK_PREP.whoName ? window.LK_PREP.whoName() : '';
    if (wmenu) return;
    var m = n && window.LK_PREP.chefMenu ? window.LK_PREP.chefMenu() : {}, adm = adminItem(), fnOnly = window.LK_PREP && window.LK_PREP.functionOnly();
    var closeLabel = window.LK_NIGHT && window.LK_NIGHT.menuLabel();
    var r = btn.getBoundingClientRect(), el = document.createElement('dialog');
    el.className = 'wm-wrap';
    el.setAttribute('aria-label', 'Chef hat menu');
    var set = '<a class="wm-a wm-set" href="#/settings" data-who="go"' + (parseRoute().name === 'settings' ? ' aria-current="page"' : '') + '>' + ICON.gear + '<span><b>Settings</b></span></a>';
    var tile = function (attrs, icon, label, small) { return '<' + (/^href/.test(attrs) ? 'a' : 'button type="button"') + ' class="wm-a wm-tile" ' + attrs + '>' + icon + '<span><b>' + label + '</b>' + (small || '') + '</span></' + (/^href/.test(attrs) ? 'a' : 'button') + '>'; };
    var grid = function (h, xs) { xs = xs.filter(Boolean).join(''); return xs ? (h ? '<p class="wm-h wm-sh">' + h + '</p>' : '') + '<div class="wm-grid">' + xs + '</div>' : ''; };
    var body;
    if (n) {
      body = '<div class="wm-me"><span class="wm-av" aria-hidden="true">' + esc(initial(n)) + '</span><span class="wm-me-n"><span class="visually-hidden">Signed in as </span><b>' + esc(n) + '</b>' + (m.role ? '<small>' + esc(m.role) + '</small>' : '') +
          // Today's team (7 Nov 2026): their day under the name, from the plan already read ("Lunch: Grill · Break 14:30, 30 min")
          (m.day || []).map(function (l) { return '<small class="wm-day">' + esc(l) + '</small>'; }).join('') + '</span></div>' +
        // the empty line is where the first tap says "Not saved yet", or "Not sent yet" when only a change waits to send
        // (the click handler below)
        '<button type="button" class="wm-a wm-out" data-who="out">' + ICON.exit + '<span><b>Not ' + esc(n) + '? Sign out</b><small aria-live="polite"></small></span></button>' +
        // a list since 8 Nov 2026 (redesign step 7): the jobs of every day first, then the rest. The same items for the same
        // people as the tiles had; only the order and the look changed.
        // no Cleaning row: its main tab is the way in, and the hat does not repeat a tab (head chef, 20 Nov 2026, the
        // consistency sweep, step 3)
        grid('Every day', [
          m.sec ? tile('data-who="sec" data-v="section"', ICON.spot, 'My section', '<small>' + esc(m.sec) + '</small>') : '',
          fnViewItem(), deliveryItem(), supplierOK() ? supplierItem() : '',
          m.team ? teamItem(m.teamUnset) : '',
          m.head || fnOnly ? '' : tile('href="#/mail" data-who="go"', ICON.mail, 'Kitchen mail'),
          m.chef ? tile('data-who="open" data-v="pings"', ICON.bell, 'Shift pings') : ''
        ]) +
        grid('More', [
          seasonHas() ? tile('data-who="season" data-v="season"', ICON.doc, 'Your season', seasonKeepWords() ? '<small>until ' + esc(seasonKeepWords()) + '</small>' : '') : '',
          m.panel ? tile('href="#/chef" data-who="go"', ICON.chef, m.head ? 'Head chef panel' : 'Sous chef panel') : '',
          adm, guidesItem(),
          closeLabel ? tile('data-night-action="start" data-v="night-close"', ICON.doc, closeLabel) : '',
          // a small line only while minutes wait to be signed (23 Oct 2026)
          m.minutes ? tile('href="#/minutes" data-who="go"', ICON.doc, 'Meeting minutes', m.toSign ? '<small class="wm-due">' + m.toSign + ' to sign</small>' : '') : '',
          fnOnly ? '' : tile('href="#/drinks" data-who="go"', ICON.cup, 'Drinks run'),
          m.todo ? todoItem() : '', m.book ? manageItem() : '',
          m.chef && !m.tab ? tile('data-who="open" data-v="staff"', ICON.team, 'Manage staff') : ''
        ]) + set;
    } else {
      // with no signal before the kitchen's settings are in, who is on this phone is not known yet, not "nobody": no
      // Sign in, which would forget them (28 Oct 2026)
      body = (offline() ? '<p class="wm-h">' + esc(offline()) + '</p>' : '<p class="wm-h">Nobody signed in on this phone</p>' +
        '<a class="wm-a wm-in" href="#/prep" data-who="signin">' + ICON.chef + '<span><b>Sign in</b></span></a>') +
        grid('Every day', [deliveryItem(), window.LK_PREP && window.LK_PREP.teamOK && window.LK_PREP.teamOK() ? teamItem(false) : '', supplierOK() ? supplierItem() : '', fnOK() ? fnViewItem() : '']) +
        grid('More', [adm, guidesItem(), bookEdit() ? manageItem() : '', todoOK() ? todoItem() : '']) + set;
    }
    el.innerHTML = '<div class="wm-bg" data-who="close" aria-hidden="true"></div><nav class="wm" aria-label="' + (n ? esc(n) : 'Menu') + '" style="--wm-top:' + Math.round(r.bottom + 8) + 'px;top:var(--wm-top);right:' + Math.max(8, Math.round(window.innerWidth - r.right)) + 'px"><span class="wm-grip" aria-hidden="true"></span>' + body + '</nav>';
    // Give the dialog a safe initial focus before it opens, so a stray Enter never hands the phone over.
    var first = el.querySelector('.wm-tile') || el.querySelector('.wm-a');
    if (first) first.setAttribute('autofocus', '');
    el.addEventListener('cancel', function (e) { e.preventDefault(); whoMenuClose(true); });
    document.body.appendChild(el); wmenu = el;
    if (window.LK_PREP && window.LK_PREP.pickerOverlay) wmenuHistory = window.LK_PREP.pickerOverlay(function () { whoMenuClose(true, true); });
    btn.setAttribute('aria-expanded', 'true');
    el.showModal();
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-who]');
    if (!el) return;
    var a = el.getAttribute('data-who');
    if (a === 'menu') { if (wmenu) whoMenuClose(true); else whoMenuOpen(el); return; }
    if (a === 'close') { whoMenuClose(true); return; }
    if (a === 'go') { whoMenuClose(false, true); return; }
    if (a === 'admmail') { e.preventDefault(); whoMenuClose(false, true); window.LK_PREP.mailTab(); return; }
    if (a === 'signin') { e.preventDefault(); whoMenuClose(false, true); if (window.LK_PREP && window.LK_PREP.signIn) window.LK_PREP.signIn(location.hash || '#/'); else location.hash = '#/prep'; return; }
    if (a === 'open') { whoMenuClose(false, true); window.LK_PREP.chefOpen(el.getAttribute('data-v')); return; }
    if (a === 'sec') { whoMenuClose(false, true); window.LK_PREP.secOpen(); return; }
    if (a === 'season') { whoMenuClose(false, true); seasonOpen(); return; }
    if (a === 'out') {
      // something not saved yet: the first tap says so, the second signs out anyway. "Not sent yet." when the only thing
      // waiting is a change on its way to the server (28 Oct 2026: it said Not saved yet for that too). On the head chef's
      // own Google device that change holds Sign out: "Not sent yet." and no second tap gets past it (29 Oct 2026,
      // sendFirst() in js/prep.js, whose toast says Sign out once it is sent); once it is sent, the line goes (lk-sent
      // below) and the next tap signs out as usual
      var wait = !!(window.LK_PREP.sendFirst && window.LK_PREP.sendFirst());
      if (!window.LK_PREP.signOut(!wait && el.classList.contains('is-armed'))) {
        el.classList.toggle('is-wait', wait); el.classList.toggle('is-armed', !wait); el.classList.toggle('lk-del', !wait);
        el.querySelector('small').textContent = wait ? 'Not sent yet.' : window.LK_PREP.notSaved() + ' yet. Tap again to sign out'; return;
      }
      // "Signed out" is the prep toast, which shows by itself off the prep pages too (toast() in js/prep.js)
      whoMenuClose(false, true);
    }
  });
  // the change Sign out waited for is sent (js/prep.js, 29 Oct 2026): "Not sent yet." goes from an open menu, so it never
  // says so after it is sent. The next tap signs out, or asks "Not saved yet" for something half typed.
  window.addEventListener('lk-sent', function () {
    var o = wmenu && wmenu.querySelector('.wm-out.is-wait');
    if (o) { o.classList.remove('is-wait'); o.querySelector('small').textContent = ''; }
  });
  document.addEventListener('keydown', function (e) {
    if (!wmenu) return;
    if (e.key === 'Escape') { e.preventDefault(); whoMenuClose(true); return; }
    if (e.key === 'Tab') {
      var f = Array.prototype.filter.call(wmenu.querySelectorAll('.wm-a, .ux-modal-close'), function (el) { return !el.disabled && el.getClientRects().length; }), first = f[0], last = f[f.length - 1];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('hashchange', function () { whoMenuClose(false, true); });
  /* the Pings bell: there every day while pings or minutes are on for this phone, with a dot for an unread ping or minutes
     to sign (js/prep.js noteBell() keeps it right after the page is drawn) */
  function noteBellHTML() {
    var P = window.LK_PREP, i = P && P.noteInfo ? P.noteInfo() : { on: false, n: 0, unread: false, sign: 0 };
    return '<button type="button" class="wtop-btn nbell' + (i.error || i.unread || i.sign ? ' has-new' : '') + '" data-note="open"' + (i.on ? '' : ' hidden') + ' aria-label="' + esc(P && P.noteBellLabel ? P.noteBellLabel(i) : '') + '">' + BELL + '<span class="wtop-lbl">Pings</span></button>';
  }
  /* The same top bar on every page as on the landing page: brand (goes home), the menu, Pings and the chef hat
     (its menu holds Admin and Settings). */
  function topIcons() {
    // Today's team (7 Nov 2026): the round chip left of the bell, filled in by js/prep.js (empty for anyone it is not for)
    return '<span class="wtop-icons"><span class="cooling-slot">' + (window.LK_PREP && window.LK_PREP.coolingChip ? window.LK_PREP.coolingChip() : '') + '</span><span class="tm-slot">' + (window.LK_PREP && window.LK_PREP.teamChip ? window.LK_PREP.teamChip() : '') + '</span>' + noteBellHTML() + whoMark() + '</span>';
  }
  function topBar() {
    var returning = parseRoute().name !== 'landing';
    return '<header class="wtop' + (returning ? ' has-back' : '') + '"><div class="wtop-start">' + (returning ? pageBack() : '') + '<a class="wtop-brand" href="#/" aria-label="Kitchen Book, Leichhardt, home">' + logoMark() + '<span class="rb-venue" aria-hidden="true">Leichhardt</span><span class="rb-text"><span class="rb-eb">Leichhardt Hotel Kitchen</span><b>Kitchen Book</b></span></a></div>' + pillNav() + topIcons() + '</header>';
  }
  /* Functions (js/functions.js): the band of today's functions right under the top bar, on every page. This is the empty
     slot; js/functions.js fills it and keeps it right as times pass and bookings change, without redrawing the page. */
  function fnBand() { if (!window.LK_PREP || !window.LK_PREP.privateAccess()) return ''; return (window.LK_FN ? window.LK_FN.bandSlot() : '') + cutBand(); }
  /* Order cut-offs (js/prep.js): a bar for the head chef and sous chefs when a supplier's order closes within 3 hours.
     The empty slot; js/prep.js fills it from the kitchen settings and keeps it right as time passes. */
  function cutBand() { return window.LK_PREP && window.LK_PREP.cutSlot ? window.LK_PREP.cutSlot() : ''; }
  /* Meeting minutes to sign show as a card on the landing page, above the dockets, not in the top bar.
     The prep book fills it in once it has read the minutes, and empties it once the person has signed. */
  function minCard() {
    return '<div class="wall-mn">' + (window.LK_PREP && window.LK_PREP.minNudge ? window.LK_PREP.minNudge() : '') + '</div>';
  }
  /* Under the top bar, the recipe pages get their own tools row: how many recipes, and the Pass / Tiles switch. */
  var DOCKETS = [['01', 'Recipes', '#/recipes', 'recipes'], ['02', 'Prep list', '#/prep', 'prep'], ['03', 'Orders', '#/orders', 'orders'], ['04', 'Wastage', '#/waste', 'waste'], ['05', 'Transfers', '#/transfers', 'transfers', 'What other venues took from us, and what we took from them'], ['06', 'Cleaning', '#/cleaning', 'cleaning', 'The cleaning jobs for today and the week']];
  // Chosen welcome A (10 Nov 2026): the complete authenticated staff name, with the kitchen date below.
  // Only presentation of the held identity; public and locked visitors retain their neutral heading.
  var HOME_WELCOMES = ['Welcome', 'Hello', 'Hi there', 'G’day'];
  // Time of day in Queensland joins the ordinary words (owner, 10 Nov 2026). 04:00 starts the kitchen day.
  var HOME_TIME_WELCOMES = { morning: ['Morning', 'Good morning'], afternoon: ['Afternoon', 'Good afternoon'], evening: ['Evening', 'Good evening'], late: ['Late one', 'Good evening'] };
  function homeWelcomePeriod() {
    var h = window.LK_TIME.hour(window.LK_TIME.now());
    return h >= 4 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 22 ? 'evening' : 'late';
  }
  // The person's own shift from the saved plan Home already holds (LK_PREP.homeGreet(), no read). Wins over time of day.
  var HOME_SHIFT_WELCOMES = { before: ['Good to see you', 'Welcome in'], 'break': ['Enjoy your break', 'Have a good break'],
    back: ['Welcome back', 'Back at it'], last: ['Last stretch', 'Nearly there'], done: ['Thanks for today', 'Good work today'] };
  // Short, authored wishes use the same occasion as the existing calendar decoration. No staff background is inferred.
  var HOME_OCCASION_WELCOMES = {
    'au-new-years-eve': ['New Year wishes', 'Warm wishes'], 'au-new-years-day': ['Happy New Year', 'New Year wishes'],
    'au-easter-sunday': ['Happy Easter', 'Easter wishes'], 'au-mothers-day': ['Warm wishes', 'Hello'],
    'au-fathers-day': ['Warm wishes', 'Hello'], 'au-melbourne-cup': ['Happy Cup Day', 'Hello'],
    'au-christmas-eve': ['Christmas wishes', 'Warm wishes'], 'au-christmas-day': ['Merry Christmas', 'Christmas wishes'],
    'au-boxing-day': ['Happy Boxing Day', 'Warm wishes'], 'fun-star-wars-day': ['May the fourth be with you', 'Hello'],
    'fun-chefs-day': ['Happy Chefs Day', 'Hello'], 'fun-world-food-day': ['Happy Food Day', 'Hello'],
    'fun-coffee-day': ['Happy Coffee Day', 'Hello'], 'fun-halloween': ['Happy Halloween', 'Halloween wishes'],
    'fun-valentines-day': ['Warm wishes', 'Hello'], 'fun-st-patricks-day': ['Happy St Patrick’s Day', 'Warm wishes'],
    'in-diwali': ['Happy Diwali', 'Diwali wishes'], 'in-holi': ['Happy Holi', 'Holi wishes'],
    'in-pongal': ['Happy Pongal', 'Pongal wishes'], 'in-onam': ['Happy Onam', 'Onam wishes'],
    'in-ganesh-chaturthi': ['Happy Ganesh Chaturthi', 'Warm wishes'], 'in-navaratri': ['Happy Navaratri', 'Navaratri wishes'],
    'in-durga-puja': ['Happy Durga Puja', 'Durga Puja wishes'], 'in-dussehra': ['Happy Dussehra', 'Dussehra wishes'],
    'np-dashain': ['Happy Dashain', 'Dashain wishes'], 'np-tihar': ['Happy Tihar', 'Tihar wishes'],
    'np-nepali-new-year': ['Happy Nepali New Year', 'New Year wishes'],
    'bali-galungan': ['Happy Galungan', 'Galungan wishes'], 'bali-kuningan': ['Happy Kuningan', 'Kuningan wishes'],
    'ph-pahiyas': ['Happy Pahiyas', 'Pahiyas wishes'], 'ph-panagbenga': ['Happy Panagbenga', 'Panagbenga wishes'],
    'ph-kadayawan': ['Happy Kadayawan', 'Kadayawan wishes'], 'ph-sinulog': ['Sinulog wishes', 'Warm wishes'],
    'ph-lunar-new-year': ['Happy Lunar New Year', 'New Year wishes'],
    'ph-eid-al-fitr': ['Eid Mubarak', 'Eid wishes'], 'ph-eid-al-adha': ['Eid Mubarak', 'Eid wishes']
  };
  // Memory only: one choice per Home visit, identity, kitchen day and occasion. Repaints and renames keep it.
  // Keep only the previous public phrase between visits to avoid consecutive repeats; reload starts fresh.
  var homeWelcomeKey = '', homeWelcomePrefix = '';
  function homeWelcomeWords(n) {
    if (!n) { homeWelcomeKey = ''; return ''; }
    var cheer = cheerLine(n);
    if (cheer) return cheer;
    var P = window.LK_PREP, bridge = window.KB_THEME_BRIDGE && window.KB_THEME_BRIDGE.status();
    var themeId = window.LK_TIME.ready() && bridge && !bridge.gated ? bridge.themeId : '';
    var theme = (window.KB_COMPLETE_ART || []).find(function (item) { return item.id === themeId; });
    // Celebration first, then the person's shift, then the ordinary words with the time of day.
    var party = theme && theme.classification === 'celebratory' && HOME_OCCASION_WELCOMES[themeId];
    var shift = !party && P && P.homeGreet ? P.homeGreet() : '', period = party || HOME_SHIFT_WELCOMES[shift] ? '' : homeWelcomePeriod();
    var prefixes = party || HOME_SHIFT_WELCOMES[shift] || HOME_WELCOMES.concat(HOME_TIME_WELCOMES[period]);
    var key = (P && P.identity ? P.identity() : n) + '|' + window.LK_TIME.day() + '|' + (themeId || 'off') + '|' + (shift || period);
    if (key !== homeWelcomeKey) {
      var choices = prefixes.filter(function (prefix) { return prefix !== homeWelcomePrefix; });
      if (!choices.length) choices = prefixes;
      homeWelcomePrefix = choices[Math.floor(Math.random() * choices.length)];
      homeWelcomeKey = key;
    }
    return homeWelcomePrefix + ', ' + n;
  }
  /* The words over Home, one helper for the first draw and every repaint (homeWelcomePaint() runs again on lk-cfg, lk-who
     and the celebrations' state, so two copies would paint each other's words back). With a name: the welcome over the
     weekday and date. Without one, signed out included: the day over the date (15 Nov 2026, it said "Pick a docket" over a
     single docket; docs/signed-out-home-options/brief.md). Never a person's name when nobody is signed in. */
  function homeWords(dt, n) {
    return { words: homeWelcomeWords(n) || dt.toLocaleDateString('en-AU', { weekday: 'long' }),
      date: dt.toLocaleDateString('en-AU', { weekday: n ? 'long' : undefined, day: 'numeric', month: 'long' }) };
  }
  function homeHeading(dt, board) {
    var P = window.LK_PREP, n = P && P.whoName ? P.whoName() : '';
    var hw = homeWords(dt, n), words = hw.words, date = hw.date;
    var size = Math.max(Array.from(words).length, cheerLine(n) ? 30 : Array.from(n).length + 9);
    return '<h2 class="wall-h' + (board ? ' hm-day' : '') + (n ? ' hm-welcome' : '') + (n && size > 21 ? ' hm-welcome-long' : '') + (n && size > 37 ? ' hm-welcome-compact' : '') + (n && homeSays() ? ' hm-say' : '') + '" id="rtitle" tabindex="-1" data-home-heading="' + (board ? 'board' : 'dockets') + '">' + esc(words) + '</h2><p class="wall-date"><span data-home-date>' + esc(date) + '</span>' + (board ? ' · <span id="hm-time">' + esc(window.LK_TIME.clock(window.LK_TIME.now())) + '</span>' : '') + '</p>';
  }
  /* The mascot says the welcome (owner, 17 Nov 2026; docs/kitchen-mascot.md): the named heading is drawn as his speech
     bubble (.hm-say) with his room on its left, from the first draw, so nothing moves when he arrives. It stays the
     page's heading, words and randomiser unchanged. When he cannot stand there (his file failed to load, an older
     saved copy of it that cannot place him there, or his art failed on this page) the heading is today's plain welcome. */
  var homeSayOff = false;
  function homeSays() { var M = window.LK_MASCOT; return !homeSayOff && !(M && (!M.say || (M.artOff && M.artOff()))); }
  function homeSayStop() { homeSayOff = true; var h = app.querySelector('#rtitle.hm-say'); if (h) h.classList.remove('hm-say'); }
  function homeWelcomePaint() {
    if (parseRoute().name !== 'landing') return;
    var h = app.querySelector('[data-home-heading]'), date = app.querySelector('[data-home-date]');
    if (!h || !date) return;
    var P = window.LK_PREP, n = P && P.whoName ? P.whoName() : '';
    var parts = window.LK_TIME.day().split('-'), dt = new Date(+parts[0], +parts[1] - 1, +parts[2], 12);
    var hw = homeWords(dt, n), words = foolsWords(n) || hw.words;
    var size = Math.max(Array.from(words).length, !foolsWords(n) && cheerLine(n) ? 30 : Array.from(n).length + 9);
    // The seasonal bridge observes child changes. Leave settled text alone so its state event cannot repaint forever.
    if (h.textContent !== words) h.textContent = words;
    h.classList.toggle('hm-welcome', !!n); h.classList.toggle('hm-welcome-long', !!n && size > 21);
    h.classList.toggle('hm-welcome-compact', !!n && size > 37);
    if (date.textContent !== hw.date) date.textContent = hw.date;
  }
  /* Home (redesign step 2, 8 Nov 2026, head chef; docs/whole-app-redesign-options/brief.md): on the kraft board, the day as
     the heading, then personal section/shift and break/return, scheduled coworkers, work and Prep by section
     (js/prep.js fills and repaints them), then Coming up (celebrations and the next functions). The six dockets went: the tab bar on
     a phone and the page tabs on a laptop carry the pages. The function band and the cut-off bar stay on every other page;
     here the board shows what they hold. Signed out and Functions only keep the dockets as before. The day is the
     kitchen's (LK_TIME), never the phone's own date. */
  function homeBoard(dt) {
    var P = window.LK_PREP;
    return '<div class="wall is-home">' + topBar() +
      '<main id="main" class="wall-main">' + homeHeading(dt, true) + '<div id="hm-covline" hidden></div><div id="hm-season"></div>' + (P.missedHTML ? '<div class="hm-missed" id="hm-missed">' + P.missedHTML() + '</div>' : '') +
      minCard() + (window.LK_FN && window.LK_FN.checkSlot ? window.LK_FN.checkSlot() : '') +
      // kb-home: where the celebrations hang their note (before it) and their Coming up line (in its slot)
      '<div class="hm kb-home">' + P.homeSlot() + '<section class="hm-paper hm-up" aria-labelledby="hm-up-h"><div class="hm-ph"><h3 class="hm-pt" id="hm-up-h">Coming up</h3></div><div class="hm-kb" data-kb-coming-slot></div>' + (P.homeCutSlot ? P.homeCutSlot() : '') + (window.LK_FN ? window.LK_FN.landSlot(true) : '') + '</section></div>' +
      installCard() + '<p class="wall-foot">Cook as written. Check with the head chef or sous chef before changing anything.</p></main>' + tabBar() + '</div>';
  }
  /* Signed out (chosen mix, 15 Nov 2026, docs/signed-out-home-options/brief.md): Kitchen sign in is the page's one main
     button, with one line on what it opens. A device without the kitchen PIN says that comes first. No read: the kitchen
     PIN is already on the device or not (LK_PREP.kitchenPin()). */
  function signInBlock() {
    var P = window.LK_PREP, fresh = P && P.kitchenPin && !P.kitchenPin();
    return '<div class="wall-sign"><a class="btn dark" href="#/prep">Kitchen sign in</a><p class="hint wall-hint">' +
      (fresh ? 'New device? The kitchen PIN comes first, then your name and PIN.' : 'Your name and PIN open the kitchen pages.') + ' Recipes need no sign in.</p></div>' +
      (P && P.lockPingsHTML ? P.lockPingsHTML() : '');
  }
  function viewLanding() {
    var d = window.LK_TIME.day().split('-'), dt = new Date(+d[0], d[1] - 1, +d[2], 12);
    if (window.LK_PREP && window.LK_PREP.homeOn && window.LK_PREP.homeOn()) return homeBoard(dt);
    // Signed out, the one Recipes docket is a long one across the wall from 720 px, so it lines up under a full-width
    // celebration note instead of standing alone on the left (head chef, 15 Nov 2026). Phones keep the short docket.
    // Functions-only Home is unchanged.
    var solo = !!(window.LK_PREP && !window.LK_PREP.privateAccess() && !window.LK_PREP.functionOnly());
    return '<div class="wall">' + topBar() + fnBand() +
      '<main id="main" class="wall-main">' + homeHeading(dt, false) + minCard() + (window.LK_FN && window.LK_FN.checkSlot ? window.LK_FN.checkSlot() : '') + (window.LK_FN ? window.LK_FN.landSlot() : '') + installCard() +
      // with no signal before the kitchen's settings are in: the no-signal sentence, not Kitchen sign in (28 Oct 2026)
      (window.LK_PREP && window.LK_PREP.functionOnly() ? '<p><a class="btn dark" href="#/fn">Functions and events</a></p>' : offline() ? '<p class="hint wall-hint" role="status">' + esc(offline()) + '</p>' : window.LK_PREP && !window.LK_PREP.privateAccess() ? signInBlock() : '') + '<div class="dockets kb-home">' + DOCKETS.filter(function (d) { if (window.LK_PREP && (!window.LK_PREP.privateAccess() || window.LK_PREP.functionOnly())) return d[3] === 'recipes'; return d[3] !== 'cleaning' || cleaningOK(); }).map(function (d) {
        // Transfers and Cleaning are the long ones under the other four (a docket with a line under its name)
        var sub = d[4] || (solo && d[3] === 'recipes' ? 'Every dish, its allergens and the method.' : '');
        return '<a class="docket' + (sub ? ' dk-wide' : '') + '" href="' + d[2] + '"><span class="dk-pin" aria-hidden="true"></span><span class="dk-top"><span class="dk-name">' + d[1] + '</span><span class="dk-no">No. ' + d[0] + '</span></span>' +
          (sub ? '<span class="dk-sub">' + esc(sub) + '</span>' : '') +
          '<span class="dk-icon">' + NAV_ICON[d[3]].replace(/width="26" height="26"/, 'width="72" height="72"') + '</span><span class="dk-go">Open</span></a>';
      }).join('') + '</div>' +
      '<p class="wall-foot">Cook as written. Check with the head chef or sous chef before changing anything.</p></main>' + tabBar() + '</div>';
  }
  function footer() {
    return '<footer class="foot"><div>Cook as written. Check with the head chef or sous chef before changing anything.</div>' +
      '<div>Allergens are worked out from the ingredients. Always check the supplier labels before answering a guest.</div></footer>';
  }
  function countText() {
    var shown = D.recipes.filter(function (r) { return matches(r.id) && freeOk(r.id) && (inKind(r) || settings.view !== 'tiles'); }).length;
    return shown === D.recipes.length ? plural(D.recipes.length, 'recipe', 'recipes') : shown + ' of ' + D.recipes.length + ' recipes';
  }
  /* Search, with the recipe count above it and the Pass / Tiles switch right next to it. Since the redesign's step 6
     (8 Nov 2026) it is one search pill with its magnifier inside, and the word Search is for screen readers only: on a
     phone the count line shows only while a search or filter is on, so the list starts one line higher. */
  var FIND_ICON = ICON.find;
  function searchField(placeholder, count) {
    var on = count != null && / of /.test(count);
    return '<div class="field find-bar"><div class="field-head' + (on ? ' is-on' : '') + '"><label class="visually-hidden" for="find">Search</label>' + (count != null ? '<span class="count' + (on ? ' is-on' : '') + '" id="count">' + esc(count) + '</span>' : '') + '</div>' +
      // autocorrect off: iOS would turn "parmy" into "party" before the book's own typo fix sees it
      '<div class="search-row"><span class="find-wrap' + (ui.query ? ' has-q' : '') + '">' + FIND_ICON + '<input id="find" class="search" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" data-k="find" placeholder="' + esc(placeholder) + '" value="' + esc(ui.query) + '">' +
      '<button type="button" class="find-x" data-act="clearfind" aria-label="Clear the search">&times;</button></span>' + viewSwitch() + '</div></div>';
  }
  /* Every search is the Recipes pill (the consistency sweep, step 3, head chef 20 Nov 2026): a search box drawn anywhere
     goes inside .find-wrap with the magnifier at its left end; its label stays, for screen readers only. Lazy pages and
     js/prep.js reach it through LK_APP.findWrap. */
  function findWrap(input) { return '<span class="find-wrap">' + ICON.find + input + '</span>'; }
  function freeChips(scroll) {
    return '<div class="field"><span class="label" id="free-label">Free from</span><div class="chips' + (scroll ? ' scroll' : '') + '" role="group" aria-labelledby="free-label">' +
      D.allergens.map(function (a) {
        var on = ui.free.indexOf(a) >= 0;
        // round like every filter (22 Oct 2026 look rule) and like the same Free from row on the Pass
        return '<button type="button" class="chip" data-act="free" data-val="' + esc(a) + '" data-k="free:' + esc(a) + '" aria-pressed="' + on + '">' + esc(a) + '</button>';
      }).join('') + '</div></div>';
  }
  /* On a recipe the lens folds into one line (open while a lens is on), so the name and allergens come sooner on a phone */
  function lensFold() {
    return '<details class="lens-fold"' + (ui.lens ? ' open' : '') + '><summary><span class="label">Allergen lens</span>' + (ui.lens ? '<span class="lens-on">' + esc(ui.lens) + '</span>' : '<span class="hint">Show where an allergen is</span>') + '</summary>' + lensChips() + '</details>';
  }
  /* The Pass list: one row of allergen chips with a switch, Show where (the lens, as before) or Free from */
  function allergenRow() {
    var free = ui.amode === 'free' || (!ui.amode && ui.free.length && !ui.lens);
    if (!free) return lensChips(true);
    return '<div class="field"><div class="row-label"><span class="label" id="free-label">Allergens</span>' + amodeSwitch(true) + '</div><div class="chips scroll" role="group" aria-labelledby="free-label">' +
      D.allergens.map(function (a) { var on = ui.free.indexOf(a) >= 0; return '<button type="button" class="chip" data-act="free" data-val="' + esc(a) + '" data-k="free:' + esc(a) + '" aria-pressed="' + on + '">' + esc(a) + '</button>'; }).join('') + '</div></div>';
  }
  /* Contains or Free from (redesign step 6, 8 Nov 2026: it said Show where, which did not say which way the filter
     works). Contains marks the dishes that have the allergen, at every level; Free from shows only the dishes without it. */
  function amodeSwitch(free) {
    return '<span class="amode" role="group" aria-label="What the allergen chips do"><button type="button" class="chip sq" data-act="amode" data-val="lens" aria-pressed="' + !free + '">Contains</button><button type="button" class="chip sq" data-act="amode" data-val="free" aria-pressed="' + free + '">Free from</button></span>';
  }
  function lensChips(withSwitch) {
    var hint = ui.lens ? 'Marked = has ' + ui.lens + '. ? = may have it.' : withSwitch ? 'Pick one to mark the dishes that contain it, at every level.' : 'Pick one to see where it is, at every level.';
    return '<div class="field"><div class="row-label"><span class="label" id="lens-label">' + (withSwitch ? 'Allergens' : 'Allergen lens') + '</span>' + (withSwitch ? amodeSwitch(false) : '') + '<span class="hint">' + esc(hint) + '</span></div>' +
      '<div class="chips scroll" role="group" aria-labelledby="lens-label">' + D.allergens.map(function (a) {
        return '<button type="button" class="chip" data-act="lens" data-val="' + esc(a) + '" data-k="lens:' + esc(a) + '" aria-pressed="' + (ui.lens === a) + '">' + esc(a) + '</button>';
      }).join('') + '</div></div>';
  }

  /* ---------- recipe parts ---------- */
  /* The name with its card number beside it, then the plating line across the whole card (redesign step 6, 8 Nov 2026).
     The number used to stand beside every line, so on a phone the plating line wrapped to seven narrow lines. The
     words are the recipe's own, as written: nothing is split or reworded. */
  function cardHead(r) {
    return '<div class="card-head ch-grid"><div class="ch-name"><span class="eyebrow">' + esc(KIND[r.kind] + ' · ' + r.forLine) + '</span>' + (r.done ? DONE_TAG : '') +
      '<h2 id="rtitle" tabindex="-1">' + esc(r.name) + '</h2></div>' +
      '<span class="num"><span class="visually-hidden">Card </span>' + esc(r.no) + '</span>' +
      '<div class="ch-line"><span class="yield">' + esc(r.yield) + '</span>' +
      (r.menu ? '<span class="menu-line"><b>On the menu:</b> ' + esc(r.menu) + '</span>' : '') + '</div></div>';
  }
  function allergenBox(r) {
    var list = rows[r.id], miss = missing[r.id], unk = unchecked[r.id];
    var h = '<section class="box outline" id="r-allergens" aria-label="Allergens"><div class="row-label" style="justify-content: space-between"><span class="label">Allergens</span>' +
      (list.some(function (a) { return a.maybe; }) ? '<span class="hint">? = may be in it, check the supplier label</span>' : '') + '</div>';
    if (list.length) {
      h += '<div class="allergen-grid">' + list.map(function (a) {
        return '<div class="allergen-row"><span class="tag' + (a.maybe ? ' maybe' : '') + '">' + esc(a.label) + '</span><span class="from">' + esc(a.from) + '</span></div>';
      }).join('') + '</div>';
    } else if (!unk.length) {
      // never "None" while a part is not checked: that is the line a guest would be told
      h += '<div>' + (miss.length ? 'None in the listed ingredients so far.' : 'None in the ingredients.') + '</div>';
    }
    if (miss.length) {
      h += '<div class="warn" role="note"><span class="label">Not complete yet</span><span>These parts have no recipe card in the book yet, so their allergens are not listed. Treat the dish as possibly containing any allergen and check with the head chef or sous chef before answering a guest.</span>' +
        '<span class="chips">' + miss.map(function (m) { return '<span class="tag">' + esc(m) + '</span>'; }).join('') + '</span></div>';
    }
    if (unk.length) {
      h += '<div class="warn" role="note"><span class="label">Allergens not checked yet</span><span>Nobody has checked these parts for allergens yet. Do not tell a guest the dish is free from anything. ' + (bookEdit() ? '' : 'Ask the head chef or sous chef.') + '</span>' +
        '<span class="chips">' + unk.map(function (m) { return '<span class="tag">' + esc(m) + '</span>'; }).join('') + '</span>' +
        // Chef first (2 Dec 2026): a chef who can change recipes checks them from here, not "ask the head chef"
        (bookEdit() ? '<a class="p-link al-change" href="#/manage/r/' + encodeURIComponent(r.id) + '">Check allergens</a>' : '') + '</div>';
    }
    if (r.labelNote) h += '<div style="font-size: 0.875rem">' + esc(r.labelNote) + '</div>';
    if (list.length > r.contains.length + r.check.length) h += '<div class="hint">Includes allergens from the recipes it uses.</div>';
    return h + '</section>';
  }
  function ingTable(r, stack, useLens) {
    return '<div class="ing">' + r.ingredients.map(function (i) {
      var linked = i.link && byId[i.link], soon = i.link && !linked;
      var h = useLens ? (linked ? hitId(i.link) : (hit(i.tags || []) || ((soon || notChecked(r, i)) && ui.lens ? 'may' : null))) : null;
      var name = linked
        ? '<a class="ilink" href="' + href(stackTo(stack, i.link)) + '"><span>' + esc(i.name) + '</span><span class="rtag">Recipe ' + esc(linked.no) + '</span></a>'
        : '<span>' + esc(i.name) + '</span>' + (soon ? '<span class="rtag soon">Card to come</span>' : '');
      var qty = i.q === '[Qty]' ? '<span class="soonq">To come</span>' : esc(i.q);
      return '<div class="ing-row' + (h ? ' hit' : '') + '"><div class="q">' + qty + '</div><div class="n">' + name +
        (i.note ? '<span class="note">' + esc(i.note) + '</span>' : '') +
        (h ? '<span class="tag dark">' + esc(lensWord(h)) + '</span>' : '') + '</div></div>';
    }).join('') + '</div>' +
      (r.ingredients.some(function (i) { return i.link && byId[i.link]; }) ? '<div class="hint">Tap an underlined ingredient to open its recipe.</div>' : '');
  }
  function usedBox(r, stack, title) {
    var u = usedIn[r.id] || [];
    if (!u.length) return '';
    return '<div class="box beige"><span class="label">' + esc(title || 'Used in') + '</span><div class="used">' + u.map(function (id) {
      return '<a class="ilink" href="' + href(stackTo(stack, id)) + '"><span>' + esc(byId[id].name) + '</span><span class="rtag">Recipe ' + esc(byId[id].no) + '</span></a>';
    }).join('') + '</div></div>';
  }
  function tipBox(r) {
    return r.tip ? '<div class="box beige"><span class="label">' + esc(r.tip.title) + '</span><div>' + esc(r.tip.text) + '</div></div>' : '';
  }
  /* How-to guides that belong on this card: they name it, or it mentions one of their search words ("iCombi").
     The list is the one js/prep.js keeps on this phone, so this needs no reads. The wrapper is always there so it can be refreshed. */
  function guideBox(r) {
    var l = window.LK_PREP && window.LK_PREP.guidesFor ? window.LK_PREP.guidesFor(r.id) : [];
    return '<div id="r-guides" class="r-guides">' + (l.length ? '<div class="box beige"><span class="label">How-to ' + (l.length === 1 ? 'guide' : 'guides') + '</span><div class="used">' + l.map(function (g) {
      return '<a class="ilink" href="#/guides/' + encodeURIComponent(g.id) + '"><span>' + esc(g.title) + '</span><span class="rtag">' + esc(g.cat) + '</span></a>';
    }).join('') + '</div></div>' : '') + '</div>';
  }
  function safetyBox(r) {
    return r.safety ? '<div class="box safety" role="note"><span class="label">' + esc(r.safety.title) + '</span><div>' + esc(r.safety.text) + '</div></div>' : '';
  }
  function diagram(r) {
    var d = r.diagram && ART.diagrams[r.diagram];
    if (!d) return '';
    return '<div class="sec"><h3 class="h3">' + esc(d.title || 'How to cut') + '</h3><svg class="diagram" viewBox="' + esc(d.viewBox) + '"' + (d.maxWidth ? ' style="max-width: ' + esc(d.maxWidth) + '"' : '') + ' role="img" aria-label="' + esc(d.label) + '">' + d.body + '</svg></div>';
  }
  function sideArt(r) { return ART.sides && (r.side && r.side.charAt(0) === '@' ? ART.sides[r.side] : ART.sides[r.id]); }
  function sideView(r) {
    var v = sideArt(r);
    if (!v) return '';
    return '<div class="sec" id="r-side"><h3 class="h3">From the side</h3><div class="side-art"><svg viewBox="' + esc(v.viewBox) + '" role="img" aria-label="' + esc(v.label || 'Side view of ' + r.name + ' with each part labelled') + '">' + v.body + '</svg></div></div>';
  }
  function steps(r) {
    if (!r.sections.length) return '<div class="box beige"><span class="label">Method</span><div>Not written up yet. ' + (bookEdit() ? '<a class="p-link" href="#/manage/r/' + encodeURIComponent(r.id) + '">Write the method</a>' : 'Ask the head chef or sous chef.') + '</div></div>';
    return '<div class="hint">Tap a step to tick it off.</div><div class="sections">' + r.sections.map(function (sec, si) {
      return '<div class="sec"><h3 class="h3">' + esc(sec.title) + '</h3><ol class="steps">' + sec.steps.map(function (t, n) {
        var key = r.id + ':' + si + ':' + n, done = !!ticks[key];
        return '<li><button type="button" class="step" data-act="tick" data-val="' + esc(key) + '" data-n="' + (n + 1) + '" aria-pressed="' + done + '">' +
          '<span class="dot" aria-hidden="true">' + (done ? ICON.check : (n + 1)) + '</span><span class="txt">' + esc(t) + '</span></button></li>';
      }).join('') + '</ol></div>';
    }).join('') + '</div>';
  }
  function crumbs(stack, withHome) {
    if (!withHome && stack.length < 2) return '';
    var parts = [];
    if (withHome) parts.push('<a href="#/recipes">All recipes</a>');
    stack.forEach(function (id, i) {
      var last = i === stack.length - 1;
      parts.push(last ? '<span aria-current="page">' + esc(byId[id].name) + '</span>' : '<a href="' + href(stack.slice(0, i + 1)) + '">' + esc(byId[id].name) + '</a>');
    });
    // the / before the card's own name is .ko-sep: beside Keep screen on, a phone shows only the links (koRow())
    return '<nav class="crumbs" aria-label="Breadcrumb">' + parts.map(function (p, i) {
      return (i ? '<span class="sep' + (i === parts.length - 1 ? ' ko-sep' : '') + '" aria-hidden="true">/</span>' : '') + p;
    }).join('') + '</nav>';
  }

  /* ---------- Keep the screen on with a recipe open (head chef, 14 Nov 2026, docs/keep-screen-on-options/brief.md) ----------
     A chip at the right of every recipe's trail line, on a touch screen whose browser can hold the screen on, and the
     same switch in Settings, This phone. Off until a cook taps it. The choice is remembered on this phone
     (settings.keepOn in lk.settings.v1: a choice, not a copy of anything, so nothing makes it out of date).
     The chip says "Screen on" only while the browser really holds the screen on (the lock's release event), and a tap
     does what its words said when the finger went down. One lock at a time, asked for once. It lets go on any other
     page, when the book is hidden (the browser does that), while this device is locked (a shared screen's idle lock,
     the 04:00 lock: LK_PREP.workLock()), and after 15 minutes without a touch, so a phone left in a pocket goes dark.
     Waking the phone or the next touch asks again. After the phone says no, only a tap on the chip or the book coming
     back on screen asks again, never every touch. No reads, no writes. */
  var KO_IDLE = 15 * 60000;
  var KO_SAY = 'This phone will not keep the screen on. Battery saver may be on.';
  var ko = { lock: null, asking: false, paused: false, refused: false, said: false, tap: false, down: null, timer: null, at: '' };
  // an iPhone or iPad home-screen app said yes before iOS 18.4 and still let the screen sleep: not offered there, nor
  // where its version cannot be read (an iPad home-screen app can name a Mac and no version)
  function koAppleApp() {
    var n = navigator, ua = n.userAgent || '';
    var home = n.standalone === true || !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    return home && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1));
  }
  function koAppleOld() {
    var ua = navigator.userAgent || '', m = / OS (\d+)_(\d+)/.exec(ua) || /Version\/(\d+)\.(\d+)/.exec(ua);
    return !m || +m[1] < 18 || (+m[1] === 18 && +m[2] < 4);
  }
  function koCan() {
    var w = navigator.wakeLock;
    if (!w || typeof w.request !== 'function') return false;
    if (!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) return false;
    return !(koAppleApp() && koAppleOld());
  }
  function koLocked() { return !!(window.LK_PREP && window.LK_PREP.workLock && window.LK_PREP.workLock()); }
  function koWant() {
    return !!settings.keepOn && !ko.paused && !ko.refused && document.visibilityState === 'visible' && parseRoute().name === 'recipe' && !koLocked() && koCan();
  }
  function koChip() {
    if (!koCan()) return '';
    // both words share one cell, so the chip keeps one width; the hidden one is out of the accessible name too
    return '<button type="button" class="ko-chip' + (ko.asking ? ' is-asking' : '') + '" data-act="keepon" aria-label="Keep screen on" aria-pressed="' + !!ko.lock + '">' +
      '<span class="ko-w"><span class="ko-off">Keep screen on</span><span class="ko-on">' + ICON.check + '<span>Screen on</span></span></span></button>';
  }
  function koSayHTML() { return '<p class="ko-say" role="alert">' + KO_SAY + '</p>'; }
  // the trail with the chip at its right; where the chip is not offered, the trail as it was
  function koRow(trail) {
    var c = koChip();
    return c ? '<div class="ko-row">' + trail + c + '</div>' + (ko.said ? koSayHTML() : '') : trail;
  }
  function koPaint() {
    Array.prototype.forEach.call(app.querySelectorAll('.ko-chip'), function (b) { b.setAttribute('aria-pressed', String(!!ko.lock)); b.classList.toggle('is-asking', ko.asking); });
    var row = app.querySelector('.ko-row'), say = app.querySelector('.ko-say');
    if (ko.said && row && !say) row.insertAdjacentHTML('afterend', koSayHTML());
    else if (!ko.said && say) say.remove();
  }
  function koIdle() {
    clearTimeout(ko.timer);
    ko.timer = settings.keepOn ? setTimeout(function () { ko.paused = true; koSync(); }, KO_IDLE) : null;
  }
  function koLetGo() {
    var s = ko.lock; ko.lock = null;
    if (s) s.release().catch(function () {});
    koPaint();
  }
  function koAsk() {
    if (ko.lock || ko.asking) return;
    var asked;
    ko.asking = true; koPaint();
    try { asked = navigator.wakeLock.request('screen'); } catch (e) { asked = Promise.reject(e); }
    asked.then(function (s) {
      ko.asking = false; ko.tap = false;
      // left the recipe, tapped it off or locked while the phone answered
      if (!koWant()) { s.release().catch(function () {}); koPaint(); return; }
      ko.lock = s; ko.said = false;
      s.addEventListener('release', function () { if (ko.lock === s) { ko.lock = null; koPaint(); } });
      koIdle(); koPaint();
    }, function () {
      // said in words only when the cook asked by tapping; a refusal on its own leaves the chip off, quietly
      ko.asking = false; ko.refused = true; if (ko.tap) ko.said = true; ko.tap = false; koPaint();
    });
  }
  function koSync() {
    if (location.hash !== ko.at) { ko.at = location.hash; ko.said = false; }
    if (koWant()) koAsk(); else if (ko.lock) koLetGo(); else koPaint();
  }
  function koTouch(e) {
    var c = e.target && e.target.closest && e.target.closest('.ko-chip');
    if (c) { ko.down = c.getAttribute('aria-pressed') === 'true'; return; }
    ko.down = null;
    if (!settings.keepOn || parseRoute().name !== 'recipe') return;
    koIdle();
    if (ko.paused) { ko.paused = false; koSync(); }
  }
  document.addEventListener('pointerdown', koTouch, true);
  document.addEventListener('keydown', koTouch, true);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { ko.paused = false; ko.refused = false; ko.said = false; koIdle(); }
    koSync();
  });
  /* Phones and tablets (the columns stack): jump straight to each part of the card. Since the redesign's step 6
     (8 Nov 2026, one scrolling card, Airbnb's section row) the row stays under the top bar while the card scrolls, so
     the allergens are one tap from the method, and after Allergens, Ingredients and Method (first, as before, so all
     three show on a 390 px phone) it names the drawings the card has: the plate or the pan, and the side view. */
  function jumps(r, pass) {
    var dish = isDish(r), draw = dish ? (pass || (r.art && ART.plates[r.art])) : (r.art && ART.pans[r.art]);
    var side = (dish || !pass) && sideArt(r);
    var chip = function (id, word) { return '<button type="button" class="chip" data-act="jump" data-val="' + id + '">' + word + '</button>'; };
    return '<nav class="jumps" aria-label="Jump to">' + chip('r-allergens', 'Allergens') + chip('r-ing', 'Ingredients') + chip('r-steps', 'Method') +
      (draw ? chip('r-plate', dish ? 'Plate' : 'Pan') : '') + (side ? chip('r-side', 'Side view') : '') + '</nav>';
  }
  /* "Change this recipe" for the head chef, in its own slot so a sign-in or sign-out can redraw it (lk-who, lk-admin, lk-cfg) */
  function editSlot(r) {
    // Print this card (head chef 19 Nov 2026, docs/print-cards-options/brief.md): the same chefs only, beside Change
    // this recipe, so cooks see no change; it opens Print cards with only this card ticked
    return '<div class="mg-slot" id="r-edit">' + (bookEdit() ? '<a class="p-x mg-slot-a" href="#/manage/r/' + encodeURIComponent(r.id) + '">' + ICON.pen + '<span>Change this recipe</span></a>' +
      '<a class="p-x mg-slot-a" href="#/manage/print/' + encodeURIComponent(r.id) + '">' + PRINT_ICON + '<span>Print this card</span></a>' : '') + '</div>';
  }
  function editSlotRedraw() {
    var el = document.getElementById('r-edit'), route = parseRoute();
    if (el && route.name === 'recipe') el.outerHTML = editSlot(byId[route.stack[route.stack.length - 1]]);
  }
  function recipeCard(r, stack, withHome) {
    return '<article class="card' + (r.done ? ' done' : '') + '">' + koRow(crumbs(stack, withHome)) + cardHead(r) + editSlot(r) + jumps(r, false) + allergenBox(r) +
      '<div class="cols"><div class="col"><h3 class="h3" id="r-ing">Ingredients</h3>' + ingTable(r, stack, false) + tipBox(r) + guideBox(r) + usedBox(r, stack) +
      (isDish(r) && r.art && ART.plates[r.art] ? '<div class="sec" id="r-plate"><h3 class="h3">On the plate</h3>' + art(r, 'card-art') + '</div>' : '') + sideView(r) +
      (!isDish(r) && r.art && ART.pans[r.art] ? '<div class="sec" id="r-plate"><h3 class="h3">In the pan</h3>' + art(r, 'card-art') + '</div>' : '') + '</div>' +
      '<div class="col wide"><div id="r-steps" class="jump-at"></div>' + safetyBox(r) + diagram(r) + steps(r) + '</div></div></article>';
  }

  /* Answer the tap first (4 Nov 2026, docs/loading-feedback-options/brief.md, design A). Opening Recipes draws the top
     bar, the search, the chips and the groups on the first screen in the tap's own frame; the other shelves or tile
     groups are read in short turns once that frame is drawn and go in together (restDraw). Once they are in, the page
     is the same as one full draw. A redraw of the results (a search, a chip, a recipe or drawing change) stops the rest
     and draws every group itself, and coming back from a recipe draws them all at once, so backHome() finds the plate. */
  var homeFew = false, homeRest = null, restCancel = null;
  // the groups drawn now: all of them, or only the first when Recipes is opening (render() asks, restDraw() adds the rest)
  function groupsNow(list) {
    if (!homeFew || list.length < 2) return list.join('');
    homeRest = list.slice(1);
    return list[0];
  }
  function restStop() { if (restCancel) restCancel(); restCancel = null; homeRest = null; }
  // The first turn waits until the phone is idle after drawing the first screen (requestIdleCallback, at most 100 ms;
  // a 16 ms timer where the phone has none, like Safari). The next turns follow straight on, one timer each, so a tap
  // in between is answered. An idle callback alone can wait 100 ms a turn on a busy phone.
  function restLater(fn, first) {
    if (first && window.requestIdleCallback) { var id = window.requestIdleCallback(fn, { timeout: 100 }); return function () { window.cancelIdleCallback(id); }; }
    var t = setTimeout(fn, first ? 16 : 0);
    return function () { clearTimeout(t); };
  }
  function restDraw() {
    var rest = homeRest, box = document.getElementById('shelves') || app.querySelector('#results .tile-groups');
    homeRest = null;
    if (!rest || !box || !box.lastElementChild) return;
    // the first screen in this frame: each group is laid out as it goes in (cv-all, as in backHome()) until one
    // reaches the bottom of the screen; a group off screen would otherwise count as 600 px (contain-intrinsic-size)
    app.classList.add('cv-all');
    while (rest.length && box.lastElementChild.getBoundingClientRect().bottom + window.pageYOffset < window.innerHeight) box.insertAdjacentHTML('beforeend', rest.shift());
    app.classList.remove('cv-all');
    if (!rest.length) return;
    // The rest is read into a box off the page, at least one group a turn (more while a turn is under 12 ms). Nothing
    // on screen changes meanwhile, so no frame is drawn for it; then every group goes in at once. No reads, no polling.
    var held = document.createElement('div');
    function step() {
      restCancel = null;
      if (!box.isConnected) return;
      var end = Date.now() + 12;
      do held.insertAdjacentHTML('beforeend', rest.shift()); while (rest.length && Date.now() < end);
      if (rest.length) { restCancel = restLater(step); return; }
      var all = document.createDocumentFragment();
      while (held.firstChild) all.appendChild(held.firstChild);
      box.appendChild(all);
    }
    restCancel = restLater(step, true);
  }

  /* ---------- view A: tiles ---------- */
  function tilesHTML() {
    if (!D.recipes.length) return searchNote();
    var any = 0;
    var html = groupsNow(GROUPS.filter(function (g) { return ui.kind === 'all' || g.key === ui.kind; }).map(function (g) {
      var list = g.list.filter(function (r) { return freeOk(r.id) && matches(r.id); });
      if (!list.length) return '';
      any += list.length;
      return '<section class="tile-group" aria-label="' + esc(g.title) + '"><div class="group-head"><span>' + esc(g.title) + '</span><span>' + list.length + '</span></div><div class="tiles">' + list.map(function (r) {
        return '<a class="tile' + (r.done ? ' done' : '') + '" href="#/r/' + esc(r.id) + '"><span class="t-top"><span class="t-kind">' + esc((r.sec || KIND[r.kind]) + (r.forLine === 'Template' ? ' · Template' : '')) + '</span>' +
          '<span class="t-no">' + esc(r.no) + '</span></span><span class="t-mid"><span class="t-txt"><span class="t-name">' + esc(r.name) + '</span><span class="t-yield">' + esc(r.yield) + '</span></span>' + art(r, 't-art') + '</span>' +
          '<span class="chips">' + (r.done ? DONE_TAG : '') + rows[r.id].map(function (a) { return '<span class="tag' + (a.maybe ? ' maybe' : '') + '">' + esc(a.label) + '</span>'; }).join('') +
          (missing[r.id].length ? '<span class="tag maybe">Allergens incomplete</span>' : '') +
          (unchecked[r.id].length ? '<span class="tag maybe">Allergens not checked</span>' : '') + '</span></a>';
      }).join('') + '</div></section>';
    }).filter(Boolean));
    return searchNote() + (any ? '<div class="tile-groups">' + html + '</div>' : '<div class="empty">No recipes match. <button type="button" class="btn" data-act="clearall">Clear search and filters</button></div>');
  }
  // Specials, then Functions, sit first after All so they are always on view; every other chip follows the menu order.
  // The Specials chip shows only the specials (the Specials shelf is already first on the page).
  function kindChips() {
    var first = function (g) { return g.key === 'sp' || g.title === 'Functions'; };
    var all = [{ key: 'all', title: 'All', list: D.recipes }].concat(GROUPS.filter(function (g) { return g.key === 'sp'; }), GROUPS.filter(function (g) { return g.key !== 'sp' && g.title === 'Functions'; }), GROUPS.filter(function (g) { return !first(g); }));
    return '<div class="chips scroll" role="group" aria-label="Recipe type">' + all.map(function (g) {
      return '<button type="button" class="chip' + (g.key === 'sp' ? ' sq sp' : g.title === 'Functions' ? ' sq' : '') + '" data-act="kind" data-val="' + g.key + '" data-k="kind:' + g.key + '" aria-pressed="' + (ui.kind === g.key) + '">' + esc(g.title) + ' (' + g.list.length + ')</button>';
    }).join('') + '</div>';
  }
  // Reflect the existing bounded recipe check without redrawing results, resetting search or adding reads.
  var recipeStatusTimer = null, recipeStatusAt = 0, recipeStatusState = '';
  function recipeStatusHTML() { return '<div id="recipe-sync-status" role="status" aria-live="polite" aria-atomic="true" hidden></div>'; }
  function paintRecipeStatus() {
    clearTimeout(recipeStatusTimer); recipeStatusTimer = null;
    var P = window.LK_PREP, state = P && P.rxState ? P.rxState() : 'idle', slot = document.getElementById('recipe-sync-status');
    if (state !== recipeStatusState) { recipeStatusState = state; recipeStatusAt = Date.now(); }
    if (!slot) return;
    if (state === 'loading' && Date.now() - recipeStatusAt < 180) {
      recipeStatusTimer = setTimeout(paintRecipeStatus, 180 - (Date.now() - recipeStatusAt)); return;
    }
    if (state === 'ok' && !D.recipes.length) {
      slot.hidden = false;
      slot.innerHTML = '<div class="empty">No recipes yet.</div>';
      return;
    }
    var text = state === 'loading' ? 'Checking for recipe updates...' : state === 'offline' ? 'No signal. Showing the loaded book.' : state === 'error' ? 'Could not check for recipe updates. Showing the loaded book.' : '';
    slot.hidden = !text;
    slot.innerHTML = text && window.LK_MOTION ? window.LK_MOTION.label(text, 'recipes', state === 'loading' ? 'busy' : 'still') : esc(text);
  }
  window.addEventListener('lk-rx-status', paintRecipeStatus);
  function viewTiles(route) {
    if (route.stack.length) {
      var r = byId[route.stack[route.stack.length - 1]];
      return '<div class="page">' + '<main id="main">' + recipeCard(r, route.stack, true) + '</main>' + footer() + '</div>';
    }
    return '<div class="page"><main id="main" class="rx-browse rx-browse--tiles">' +
      searchField('Dish, ingredient or allergen', countText()) +
      '<div class="rx-filters">' + kindChips() + freeChips(true) + '</div>' + recipeStatusHTML() +
      '<div id="results">' + tilesHTML() + '</div><div class="hint">Allergen tags with a ? may be in it: check the supplier label.</div></main>' + footer() + '</div>';
  }

  /* ---------- view C: the pass ---------- */
  // Batch recipes and Components share the Bains and prep shelf: either chip shows only its own kind on it
  function passShelves() {
    var prepKind = ui.kind === 'batch' || ui.kind === 'component';
    return SHELVES.filter(function (sh) { return ui.kind === 'all' || sh.key === ui.kind || (sh.key === 'prep' && prepKind); })
      .map(function (sh) { return sh.key === 'prep' && prepKind ? { key: sh.key, title: sh.title, list: sh.list.filter(inKind) } : sh; });
  }
  function passOk(r) { return matches(r.id) && freeOk(r.id); }
  function shelvesHTML() {
    if (!D.recipes.length) return searchNote();
    var s = q() || ui.free.length, n = 0;
    var html = groupsNow(passShelves().map(function (sh) {
      var shown = s ? sh.list.filter(passOk) : sh.list;
      if (!shown.length) return '';
      var items = shown.map(function (r) {
        var h = hitId(r.id), m = passOk(r), dish = isDish(r);
        if (s && m) n++;
        // each card named once: four lines of one dish can link the same card (Barramundi's Asian greens, audit 15 Nov 2026)
        var once = function (v, k, a) { return a.indexOf(v) === k; };
        var links = r.ingredients.filter(function (i) { return i.link && byId[i.link]; }).map(function (i) { return byId[i.link].short || byId[i.link].name; }).filter(once);
        var used = (usedIn[r.id] || []).map(function (id) { return byId[id].name; });
        var sub = dish ? (r.forLine === 'Template' ? 'Template' : (links.length ? 'With ' + links.join(', ') : 'Card ' + r.no)) : (used.length ? 'Goes on ' + used.join(', ') : KIND[r.kind]);
        var faded = (ui.lens && !h) || (s && !m);
        return '<a class="dish' + (r.done ? ' done' : '') + (dish ? '' : ' pan') + (h ? ' lit' : '') + (faded ? ' faded' : '') + '" href="#/r/' + esc(r.id) + '" aria-label="' +
          esc(r.name + (h ? (h === 'may' ? ', may have ' : ', has ') + ui.lens : '')) + '">' + art(r, 'art') +
          '<span class="d-name">' + esc(r.name) + '</span><span class="d-sub">' + esc(sub) + '</span>' +
          (h ? '<span class="tag dark">' + esc((h === 'may' ? 'May have ' : 'Has ') + ui.lens) + '</span>' : '') + '</a>';
      }).join('');
      return '<section class="shelf" aria-label="' + esc(sh.title) + '"><div class="group-head"><span>' + esc(sh.title) + '</span></div><div class="shelf-items">' + items + '</div><div class="rail" aria-hidden="true"></div></section>';
    }).filter(Boolean));
    return searchNote() + html + (s && !n ? '<div class="empty">Nothing on the pass matches. <button type="button" class="btn" data-act="clearall">Clear search and filters</button></div>' : '');
  }
  function passCount() {
    var all = [], seen = {};
    passShelves().forEach(function (sh) { sh.list.forEach(function (r) { if (!seen[r.id]) { seen[r.id] = 1; all.push(r); } }); });
    if (!q() && !ui.free.length) return plural(all.length, 'recipe', 'recipes') + ' on the pass';
    return all.filter(passOk).length + ' of ' + all.length + ' match';
  }
  var PIN_PARTS = /\s*\|\s*|\s+(?:and|&|with|\+)\s+/;
  function pinPartName(text) { return text.trim().replace(/\s+/g, ' ').toLowerCase(); }
  function pinIngredientRows(r) {
    return r.ingredients.map(function (i) {
      // The drawing studio strips parenthetical notes and sometimes labels each half of a joined ingredient.
      var name = pinPartName(i.name), short = pinPartName(i.name.replace(/\s*\([^)]*\)/g, ''));
      return { ingredient: i, name: name, short: short, parts: short.split(PIN_PARTS) };
    });
  }
  function pinIngredientMatches(ingredients, name, studioName) {
    // Studio names can be stripped already, even when another ingredient has the shorter name exactly.
    var exact = ingredients.filter(function (i) { return i.name === name || (studioName && i.short === name); });
    if (exact.length) return exact;
    var short = ingredients.filter(function (i) { return i.short === name; });
    return short.length ? short : ingredients.filter(function (i) { return i.parts.indexOf(name) >= 0; });
  }
  function pinTagsBeyond(given, checked) {
    return given.some(function (tag) {
      return checked.indexOf(tag) < 0 && !(tag.endsWith('?') && checked.indexOf(tag.slice(0, -1)) >= 0);
    });
  }
  function pinAddsAllergensToLink(link, localTags) {
    return link && byId[link] && pinTagsBeyond(localTags, tags[link]);
  }
  function pinRecipeLink(p, ingredients) {
    if (!p.link) return p.link;
    if (!p.ing || p.own) return pinAddsAllergensToLink(p.link, p.tags || []) ? null : p.link;
    // A retained Studio drawing can have the old link from before the ingredient was edited.
    var matches = pinIngredientMatches(ingredients, pinPartName(p.ing), true);
    if (matches.length !== 1) return null;
    var ingredient = matches[0].ingredient;
    // Show details here when the linked recipe would hide an allergen from the label or the ingredient.
    return pinAddsAllergensToLink(ingredient.link, (p.tags || []).concat(ingredient.tags || [])) ? null : ingredient.link;
  }
  function pinAllergens(r, p, link, ingredients) {
    var info = { tags: (p.tags || []).slice(), unchecked: false, incomplete: false, unverified: false, cardOnly: false, tagConflict: false };
    function addLink(id) {
      if (!byId[id]) { info.incomplete = true; return; }
      info.tags = info.tags.concat(tags[id]);
      if (unchecked[id].length) info.unchecked = true;
      if (missing[id].length) info.incomplete = true;
    }
    if (link || p.link && (!p.ing || p.own)) {
      addLink(link || p.link);
      if (!link) info.tagConflict = true;
    }
    else {
      var ref = pinPartName(p.ing || p.label), studioName = p.ing && !p.own;
      var exact = pinIngredientMatches(ingredients, ref, studioName), parts = ref.split(PIN_PARTS);
      var candidates = exact.length ? [exact] : parts.map(function (name) { return pinIngredientMatches(ingredients, name, studioName); });
      if (studioName && exact.length === 1) {
        var ingredient = exact[0].ingredient, ingredientTags = ingredient.tags || [];
        var ingredientRecipe = ingredient.link && byId[ingredient.link];
        var currentTags = ingredientTags.concat(ingredientRecipe ? tags[ingredient.link] : []);
        if (ingredient.none === true && info.tags.length) {
          // Old pin tags can be a Studio copy or tags a chef assigned. Keep the warning without calling it definite.
          info.tags = info.tags.map(function (t) { return t.endsWith('?') ? t : t + '?'; });
          info.tagConflict = true;
        } else if (ingredientTags.length && pinTagsBeyond(info.tags, currentTags)) {
          info.tagConflict = true;
        }
        if ((p.link || '') !== (ingredient.link || '')) {
          var labelRecipe = p.link && byId[p.link];
          var labelKnown = !p.link || labelRecipe && !unsure(p.link);
          var ingredientKnown = ingredient.link ? ingredientRecipe && !unsure(ingredient.link) : ingredient.none || ingredientTags.length;
          var labelTags = (p.tags || []).concat(labelRecipe ? tags[p.link] : []);
          // A stronger confirmation of an allergen already on the label does not add a different allergen.
          var currentPossible = currentTags.map(function (t) { return t.endsWith('?') ? t : t + '?'; });
          if (!labelKnown || !ingredientKnown || pinTagsBeyond(labelTags, currentTags) || pinTagsBeyond(currentPossible, labelTags)) info.tagConflict = true;
          if (labelRecipe) info.tags = info.tags.concat(tags[p.link]);
        }
        if (pinAddsAllergensToLink(ingredient.link, (p.tags || []).concat(ingredientTags))) info.tagConflict = true;
      }
      candidates.forEach(function (matches) {
        if (matches.length !== 1) {
          // A legacy label can have its own authored tags. An ambiguous or declared part still needs checking.
          if (matches.length || p.ing || parts.length > 1 || !p.tags || !p.tags.length) info.unverified = true;
          return;
        }
        var i = matches[0].ingredient;
        info.tags = info.tags.concat(i.tags || []);
        if (i.link) addLink(i.link);
        else if (notChecked(r, i)) info.unchecked = true;
        else if (!i.none && !(i.tags && i.tags.length)) info.cardOnly = true;
      });
    }
    info.tags = info.tags.filter(function (t, i, all) { return all.indexOf(t) === i && !(t.endsWith('?') && all.indexOf(t.slice(0, -1)) >= 0); });
    return info;
  }
  function pinHTML(r, p, link, k, stack, info) {
    var h = null;
    if (ui.lens) {
      h = link ? (byId[link] ? hitId(link) : 'may') : hit(info.tags) ||
        (info.unchecked || info.incomplete || info.unverified || (info.cardOnly && hitId(r.id)) ? 'may' : null);
    }
    var left = p.side ? p.side === 'left' : p.x > 65;
    var cls = 'pin' + (left ? ' left' : '') + (h ? ' lit' : '') + (ui.pick === k ? ' on' : '');
    var label = esc(p.label) + (h ? ' · ' + esc(lensWord(h)) : '');
    var pos = 'left: ' + p.x + '%; top: ' + p.y + '%';
    var inner = '<span class="ring">' + (link ? ICON.out : '<i></i>') + '</span><span class="plabel">' + label + '</span>';
    if (link && byId[link]) return '<a class="' + cls + '" style="' + pos + '" href="' + href(stackTo(stack, link)) + '" aria-label="Open recipe: ' + esc(p.label + (h ? (h === 'may' ? ', may have ' : ', has ') + ui.lens : '')) + '">' + inner + '</a>';
    return '<button type="button" class="' + cls + '" style="' + pos + '" data-act="pick" data-val="' + k + '" data-k="pick:' + k + '" aria-pressed="' + (ui.pick === k) + '">' + inner + '</button>';
  }
  function pinDetail(p, info) {
    var warning = info.unchecked ? 'Allergens not checked yet.' : info.incomplete ? 'Allergens incomplete.' :
      info.unverified ? 'Allergens not confirmed for this label.' : info.tagConflict ? 'Allergen details differ.' : '';
    var listed = info.tags.length ? '<div class="chips">' + info.tags.map(function (t) {
      return '<span class="tag' + (t.endsWith('?') ? ' maybe' : '') + '">' + esc(t) + '</span>';
    }).join('') + '</div>' : '';
    var note = warning ? '<div class="hint"><strong>' + esc(warning) + '</strong> Check the supplier label or ask the head chef or sous chef.</div>' :
      info.cardOnly ? '<div class="hint">See the recipe’s allergen list.</div>' : listed ? '' : '<div class="chips"><span class="hint">No listed allergens</span></div>';
    return '<div class="box outline" style="background: #fff"><span class="h3">' + esc(p.label) + '</span>' + (p.note ? '<div>' + esc(p.note) + '</div>' : '') + listed + note + '</div>';
  }
  function viewPass(route) {
    var stack = route.stack;
    if (!stack.length) {
      return '<div class="page"><main id="main" class="rx-browse rx-browse--pass">' +
        searchField('Dish, ingredient or allergen', passCount()) +
        '<div class="rx-filters">' + kindChips() + allergenRow() + '</div>' + recipeStatusHTML() +
        '<div id="shelves" class="shelves">' + shelvesHTML() + '</div></main>' + footer() + '</div>';
    }
    var r = byId[stack[stack.length - 1]], dish = isDish(r);
    var trail = koRow('<nav class="trail crumbs" aria-label="Breadcrumb"><a href="#/recipes">The pass</a>' + stack.map(function (id, i) {
      var last = i === stack.length - 1;
      return '<span class="sep' + (last ? ' ko-sep' : '') + '" aria-hidden="true">/</span>' + (last ? '<span aria-current="page">' + esc(byId[id].name) + '</span>' : '<a href="' + href(stack.slice(0, i + 1)) + '">' + esc(byId[id].name) + '</a>');
    }).join('') + '</nav>');
    var left;
    if (dish) {
      var pick = r.pins[ui.pick], needsIngredients = ui.lens || pick || r.pins.some(function (p) { return p.link && p.ing && !p.own; });
      var ingredients = needsIngredients ? pinIngredientRows(r) : [], pickedInfo;
      left = '<div id="r-plate" class="stage' + (ui.lens ? ' lensed' : '') + (r.done ? ' done' : '') + '" data-rid="' + esc(r.id) + '">' + art(r, 'art') + r.pins.map(function (p, k) {
        var link = pinRecipeLink(p, ingredients), selected = p === pick && (!link || !byId[link]);
        var info = selected || (ui.lens && !link) ? pinAllergens(r, p, link, ingredients) : null;
        if (selected) pickedInfo = info;
        return pinHTML(r, p, link, k, stack, info);
      }).join('') + '</div>' +
        (pickedInfo ? pinDetail(pick, pickedInfo)
          : '<div class="hint" style="text-align: center">' + (r.pins.length ? 'Tap anything on the plate. A pin with an arrow opens its own recipe.' : 'No pins on this plate yet.') + '</div>') + sideView(r) +
        // a dish used on another (Side Salad on the Grill Maiden's Board) and a dish's tip box, as on Tiles
        usedBox(r, stack, 'Goes on') + tipBox(r);
    } else {
      left = '<div class="pan-art' + (r.done ? ' done' : '') + '"' + (r.art && ART.pans[r.art] ? ' id="r-plate"' : '') + '>' + art(r, 'art') + '</div>' + usedBox(r, stack, 'Goes on') + tipBox(r) + guideBox(r);
    }
    // phones: the name, yield and allergens come first, then the drawing, then the rest (order in app.css, .cols under 900px)
    // .rx-top: from 900 px the jump row sits on the trail row (the drawing takes the left column, so Method is under the
    // ingredients, below the first screen; head chef 26 Nov 2026); on phones it has no box, so the row sticks as before
    return '<div class="page"><div class="rx-top">' + trail + jumps(r, true) + '</div>' + lensFold() +
      '<main id="main" class="cols"><div class="col">' + left + '</div><div class="col wide">' + cardHead(r) + editSlot(r) + allergenBox(r) +
      '<div class="sec"><h3 class="h3" id="r-ing">' + (dish ? 'Everything on it' : 'Into the pan') + '</h3>' + ingTable(r, stack, true) + '</div>' +
      '<div id="r-steps" class="jump-at"></div>' + safetyBox(r) + diagram(r) + (dish ? guideBox(r) : '') + steps(r) +
      '</div></main>' + footer() + '</div>';
  }

  /* ---------- welcome and settings ---------- */
  /* Opens with: each view drawn small on a computer and on a phone, so staff see what they pick (20 Oct 2026).
     Drawn from the real pages: dark top bar, search and the Pass / Tiles switch, then plates or cards, the tab bar on a phone. */
  var MINI_FOOD = ['#7A391D', '#8E3A66', '#C98A45', '#B8742F', '#EFA444', '#6E8B3D', '#B97A36'];
  function miniPlate(cx, cy, r, i) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fff" stroke="#D3CEC4" stroke-width="1"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.55).toFixed(1) + '" fill="' + MINI_FOOD[i % MINI_FOOD.length] + '"/>' +
      '<rect x="' + (cx - r * 0.75).toFixed(1) + '" y="' + (cy + r + 2.5).toFixed(1) + '" width="' + (r * 1.5).toFixed(1) + '" height="2.4" rx="1" fill="#1C1D1F"/>';
  }
  function miniCard(x, y, w, h, i) {
    var r = Math.min(h * 0.2, w * 0.13);
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="2.5" fill="#fff" stroke="#D9D4C8" stroke-width="0.8"/>' +
      '<rect x="' + (x + 3) + '" y="' + (y + 3.5) + '" width="' + (w * 0.3).toFixed(1) + '" height="1.6" rx="0.8" fill="#E2602A"/><rect x="' + (x + w - 8) + '" y="' + (y + 3) + '" width="5" height="4" rx="1" fill="#E2602A"/>' +
      '<rect x="' + (x + 3) + '" y="' + (y + 9.5) + '" width="' + (w * 0.5).toFixed(1) + '" height="3.2" rx="1" fill="#1C1D1F"/>' +
      [0, 1, 2].map(function (k) { return '<rect x="' + (x + 3) + '" y="' + (y + 15.5 + k * 3.2) + '" width="' + (w * 0.52).toFixed(1) + '" height="1.5" rx="0.7" fill="#B9B4AA"/>'; }).join('') +
      '<rect x="' + (x + 3) + '" y="' + (y + h - 6) + '" width="8" height="3.4" rx="1" fill="none" stroke="#1C1D1F" stroke-width="0.6"/>' +
      miniPlateOnly(x + w - r - 4, y + h * 0.58, r, i);
  }
  function miniPlateOnly(cx, cy, r, i) {
    return '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#fff" stroke="#D3CEC4" stroke-width="0.8"/><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (r * 0.55).toFixed(1) + '" fill="' + MINI_FOOD[i % MINI_FOOD.length] + '"/>';
  }
  function miniShot(view, phone) {
    var W = phone ? 64 : 200, H = 128, id = 'mc-' + view + (phone ? 'p' : 'd'), g = '', i;
    var top = phone ? 15 : 13, pad = phone ? 4 : 8;
    // top bar: the name on the left, the menu pills in the middle on a computer, the round buttons on the right
    g += '<rect width="' + W + '" height="' + top + '" fill="#2b2a27"/><rect x="' + pad + '" y="' + (top / 2 - 2.5) + '" width="' + (phone ? 22 : 34) + '" height="5" rx="1.5" fill="#FBFAF7"/>';
    if (!phone) for (i = 0; i < 5; i++) g += '<rect x="' + (78 + i * 12) + '" y="4.5" width="10" height="4" rx="2" fill="' + (i ? 'none' : '#FBFAF7') + '" stroke="#FBFAF7" stroke-width="0.6"/>';
    for (i = 0; i < 2; i++) g += '<circle cx="' + (W - pad - 2.5 - i * 7) + '" cy="' + (top / 2) + '" r="2.5" fill="none" stroke="#FBFAF7" stroke-width="0.6"/>';
    // search box and the Pass / Tiles switch, with the side that is on filled in
    var sy = top + 5, sw = phone ? 16 : 30;
    g += '<rect x="' + pad + '" y="' + sy + '" width="' + (W - pad * 2 - sw - 2) + '" height="7" rx="2" fill="#fff" stroke="#1C1D1F" stroke-width="0.6"/>' +
      '<rect x="' + (W - pad - sw) + '" y="' + sy + '" width="' + sw + '" height="7" rx="3.5" fill="#fff" stroke="#1C1D1F" stroke-width="0.6"/>' +
      '<rect x="' + (W - pad - sw + (view === 'pass' ? 0 : sw / 2)) + '" y="' + sy + '" width="' + (sw / 2) + '" height="7" rx="3.5" fill="#1C1D1F"/>';
    // filter chips and the orange section heading
    var cy = sy + 11;
    for (i = 0; i < (phone ? 3 : 8); i++) g += '<rect x="' + (pad + i * (phone ? 19 : 23)) + '" y="' + cy + '" width="' + (phone ? 16 : 20) + '" height="5" rx="2.5" fill="' + (i ? 'none' : '#1C1D1F') + '" stroke="#1C1D1F" stroke-width="0.5"/>';
    var hy = cy + 10;
    g += '<rect x="' + pad + '" y="' + hy + '" width="' + (phone ? 20 : 26) + '" height="2.2" rx="1" fill="#E2602A"/>';
    var y0 = hy + 6, n = 0;
    if (view === 'pass') {
      var cols = phone ? 2 : 7, r = phone ? 12 : 10.5, step = (W - pad * 2) / cols;
      for (var row = 0; row < 3; row++) for (i = 0; i < cols; i++) g += miniPlate(+(pad + step * (i + 0.5)).toFixed(1), +(y0 + r + 1 + row * (r * 2 + 10)).toFixed(1), r, n++);
    } else {
      var cc = phone ? 1 : 4, gap = 3, cw = (W - pad * 2 - gap * (cc - 1)) / cc, ch = phone ? 32 : 36;
      for (var rw = 0; rw < 3; rw++) for (i = 0; i < cc; i++) g += miniCard(+(pad + i * (cw + gap)).toFixed(1), y0 + rw * (ch + gap), +cw.toFixed(1), ch, n++);
    }
    // the phone's dark tab bar with Recipes lit in orange
    if (phone) {
      g += '<rect y="' + (H - 11) + '" width="' + W + '" height="11" fill="#2b2a27"/><rect y="' + (H - 11) + '" width="' + W + '" height="0.8" fill="#E2602A"/>';
      for (i = 0; i < 5; i++) g += '<rect x="' + (5 + i * 12) + '" y="' + (H - 7.5) + '" width="6" height="4.5" rx="1" fill="' + (i ? '#8B8780' : '#E2602A') + '"/>';
    }
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" focusable="false"><defs><clipPath id="' + id + '"><rect width="' + W + '" height="' + H + '" rx="' + (phone ? 7 : 3) + '"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')"><rect width="' + W + '" height="' + H + '" fill="#FBFAF7"/>' + g + '</g>' +
      '<rect x="0.5" y="0.5" width="' + (W - 1) + '" height="' + (H - 1) + '" rx="' + (phone ? 7 : 3) + '" fill="none" stroke="#1C1D1F" stroke-width="1"/></svg>';
  }
  function viewOptions(act) {
    return '<div class="views" role="radiogroup" aria-label="How the recipe book opens">' + VIEWS.map(function (v) {
      var on = settings.view === v.id;
      return '<button type="button" class="view-opt" role="radio" data-act="' + act + '" data-val="' + v.id + '" data-k="' + act + ':' + v.id + '" aria-checked="' + on + '">' +
        '<span class="vo-shots"><span class="vo-shot vo-desk">' + miniShot(v.id, false) + '<span class="vo-cap">Computer</span></span>' +
        '<span class="vo-shot vo-phone">' + miniShot(v.id, true) + '<span class="vo-cap">Phone</span></span></span>' +
        '<span class="vo-name">' + esc(v.name) + (on ? '<span class="vo-on">Opens with this</span>' : '') + '</span><span class="vo-desc">' + esc(v.desc) + '</span></button>';
    }).join('') + '</div>';
  }
  /* ---------- Manage Recipes & Drawings (#/manage, the head chef only) ----------
     The page is drawn by js/manage.js, loaded the first time it opens (staff phones never download it): fetched with
     X-LK-Fresh, so the service worker goes to the network first and keeps a copy for no signal under its plain address
     (sw.js, 28 Oct 2026), then run.
     Without a chef or admin session, the page says so and nothing is loaded. The rules are the real lock. */
  /* Functions: #/fn (everyone: today, the next days, a function's sheet) is drawn by js/functions.js; #/functions (the
     function managers' list and form) by js/fnedit.js, loaded only when it opens, like js/manage.js.
     The page versions (FE_API, MG_API, SUP_API here, LK_DRAW.api in js/manage.js, the delivery page's api) go up with
     the file's own API only when an older copy of one side cannot run with the other. A phone keeps each page's file
     for no signal (sw.js, 28 Oct 2026), so a new number shuts that page with no signal until it has opened once with
     signal, and Reload cannot help. A change that only adds keeps the numbers: the file checks for what is new (say
     B.arm in js/draw.js) and the book checks for what the file added (LK_MG.drop in js/prep.js). The ?v= address may go
     up with a change: a browser with no worker in charge then fetches the file fresh instead of running its own copy
     for up to 10 minutes, and it never shuts a page (29 Oct 2026). */
  function viewFn(route) { return '<div class="page fn-pg"><main id="main" class="fn-main">' + (window.LK_FN ? window.LK_FN.page(route.fid) : '') + '</main>' + footer() + '</div>'; }
  function viewFunctions() { return '<div class="page fe-page"><main id="main" class="fe"><div id="fe-root"></div></main></div>'; }
  var FE_API = 12, feLoad = null;   // 12: the form and the book agree whose a kept draft is (23 Dec 2026)
  function mountFunctions(route) {
    var root = document.getElementById('fe-root');
    if (!root) return;
    var st = window.LK_PREP && window.LK_PREP.fnState ? window.LK_PREP.fnState() : 'no';
    function note(t, x, link) { root.innerHTML = mgNote(t, x, link || '<div class="btn-row"><a class="btn" href="#/fn">See the functions</a></div>'); }
    // the kitchen's settings started again with no signal (28 Oct 2026): what a draft holds stays on the device
    if (st === 'offline') { root.innerHTML = mgNote('Functions', offline()); return; }
    if (st === 'wait') { root.innerHTML = mgNote('Functions', 'Checking who is signed in on this device...', ' ', 'chef'); return; }
    if (st === 'nopin') { note('Functions', 'This device has no kitchen PIN yet. Open the Prep list and enter it, then sign in with your own PIN.', '<div class="btn-row"><a class="btn dark" href="#/prep">Open the Prep list</a></div>'); return; }
    if (st !== 'yes') {
      var keep = window.LK_FE && window.LK_FE.hasDraft();
      if (window.LK_FE) window.LK_FE.unmount();
      var signed = window.LK_PREP && window.LK_PREP.whoName && window.LK_PREP.whoName();
      note('Only function managers change functions', 'Everyone can read the confirmed functions under Functions. To book or change one, the head chef ticks you for Functions in the admin panel, then you sign in with your own PIN.' +
        (signed ? ' You are signed in as ' + signed + ', who is not ticked for Functions.' : '') + (keep ? ' Changes not saved yet are kept on this device.' : ''));
      return;
    }
    if (window.LK_FE) { if (window.LK_FE.api === FE_API && window.LK_FN && typeof window.LK_FN.M.effects === 'function' && typeof window.LK_FN.M.dietText === 'function') window.LK_FE.mount(root, route); else root.innerHTML = mgNote('Reload the book', 'The functions page on this device is a different version from the book. Reload the page to update it. Changes not saved yet are kept on this device.', '<div class="btn-row"><button type="button" class="btn dark" data-act="reload">Reload</button></div>'); return; }
    root.innerHTML = mgNote('Functions', 'Opening functions...', ' ', 'chef');
    if (!feLoad) feLoad = mgScript('js/fnedit.js?v=20').catch(function (e) { feLoad = null; throw e; });
    feLoad.then(function () { if (parseRoute().name === 'functions') mountFunctions(parseRoute()); }, function () {
      var el = document.getElementById('fe-root');
      if (el) el.innerHTML = mgNote('Could not open functions', 'It needs the signal the first time it opens on a device. Check the signal and try again.', '<div class="btn-row"><button type="button" class="btn dark" data-act="feretry">Try again</button></div>');
    });
  }
  var MG_API = 5, mgLoad = null;
  function viewManage() { return '<div class="page mg-page"><main id="main" class="mg"><div id="mg-root"></div></main>' + footer() + '</div>'; }
  function mgScript(f) {
    return fetch(f, { headers: { 'X-LK-Fresh': '1' } }).catch(function () {}).then(function () {
      return new Promise(function (ok, no) { var el = document.createElement('script'); el.src = f; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
    });
  }
  function loadManage() {
    if (!mgLoad) mgLoad = mgScript('js/manage.js?v=24').catch(function (e) { mgLoad = null; throw e; });
    return mgLoad;
  }
  function mgNote(title, text, link, waitingIcon) {
    var message = waitingIcon && window.LK_MOTION ? window.LK_MOTION.status(text, { icon: waitingIcon, state: 'busy', rows: 3 }) : '<p>' + esc(text) + '</p>';
    return '<section class="set-block mg-note"><h2 id="rtitle" tabindex="-1">' + esc(title) + '</h2>' + message + (link || '<div class="btn-row"><a class="btn" href="#/recipes">Back to the recipes</a></div>') + '</section>';
  }
  function mountManage(route) {
    var root = document.getElementById('mg-root');
    if (!root) return;
    var st = window.LK_PREP && window.LK_PREP.bookState ? window.LK_PREP.bookState() : 'no';
    if (st === 'offline') { root.innerHTML = mgNote('Recipes & drawings', offline()); return; }
    if (st === 'wait') { root.innerHTML = mgNote('Recipes & drawings', 'Checking who is signed in on this device...', ' ', 'chef'); return; }
    if (st === 'nopin') { root.innerHTML = mgNote('Recipes & drawings', 'This device has no kitchen PIN yet. Open the Prep list, enter the kitchen PIN, then sign in with your own chef PIN.', '<div class="btn-row"><a class="btn dark" href="#/prep">Open the Prep list</a></div>'); return; }
    if (st !== 'yes') {
      if (window.LK_MG) window.LK_MG.unmount();
      root.innerHTML = mgNote('Head chefs, sous chefs and admins can change recipes', 'Everyone can read the recipes and drawings. Head chefs and sous chefs sign in with their own PIN. Admins also need their verified Google sign-in.' +
        (window.LK_MG && window.LK_MG.hasDraft() ? ' Changes not saved yet are kept on this device.' : ''));
      return;
    }
    if (window.LK_MG) { if (window.LK_MG.api === MG_API) window.LK_MG.mount(root, route); else root.innerHTML = mgNote('Reload the book', 'The recipe editor on this device is a different version from the book. Reload the page to update it.', '<div class="btn-row"><button type="button" class="btn dark" data-act="reload">Reload</button></div>'); return; }
    root.innerHTML = mgNote('Recipes & drawings', 'Opening the recipe editor...', ' ', 'recipes');
    var opening = root.firstElementChild;
    loadManage().then(function () {
      if (parseRoute().name === 'manage') mountManage(parseRoute());
    }, function () {
      // Only the current loading card reports a failure, even if a sign-in event redrew the route while it waited.
      if (!root.isConnected || root.firstElementChild !== opening) return;
      var title = 'Could not open the recipe editor';
      var message = 'It needs the signal the first time it opens on a device. Check the signal and try again.';
      root.innerHTML = mgNote(title, message, '<div class="btn-row"><button type="button" class="btn dark" data-act="mgretry">Try again</button></div>');
      window.LK_PREP.book().say(title + '. ' + message);
    });
  }
  function redrawManage() { if (parseRoute().name === 'manage') mountManage(parseRoute()); }
  /* The kitchen mascot (owner, 9 Nov 2026; docs/kitchen-mascot.md): Home only, for a named person. js/mascot.js loads
     on the first such Home view (about 11 KB, once); its art loads per day and is never kept in the saved shell.
     No reads. A failed download leaves Home as it is and tries again on the next Home view. */
  var mascotLoad = null;
  /* Festive hats on Home (head chef, 17 Nov 2026; docs/kitchen-mascot.md): the day comes from the welcome's own rule
     (clock ready, celebrations On on this device, today's occasion), so the hat and the wish always agree. A hat for
     the last 12 days of the Christmas countdown (13 to 23 December), the Christmas days and the New Year days only, for now. Under a finished prep list he keeps his work clothes. */
  var MASCOT_HATS = { 'au-christmas-eve': 'santa', 'au-christmas-day': 'santa', 'au-boxing-day': 'santa', 'au-new-years-eve': 'party', 'au-new-years-day': 'party' };
  function mascotHat() {
    var bridge = window.KB_THEME_BRIDGE && window.KB_THEME_BRIDGE.status();
    var themeId = window.LK_TIME.ready() && bridge && !bridge.gated ? bridge.themeId : '';
    if (MASCOT_HATS[themeId]) return MASCOT_HATS[themeId];
    // The last 12 days of the Christmas countdown (owner, 1 Dec 2026): 13 to 23 December, before Christmas Eve takes over. Not on the PIN screens
    // and not with celebrations Off on this device (the bridge reports a theme only when On, so ask the setting itself).
    var st = window.KB_SEASONAL && window.KB_SEASONAL.status ? window.KB_SEASONAL.status() : null;
    var on = !(st && st.preferences && st.preferences.selection === 'off');
    return on && window.LK_TIME.ready() && bridge && !bridge.gated && /^\d{4}-12-(1[3-9]|2[0-3])$/.test(window.LK_TIME.day()) ? 'santa' : '';
  }
  /* Santa hats on the logo and the chef hat (head chef, 1 Dec 2026): on the days the mascot wears his Santa hat, the KB
     mark in the top bar wears one too and the chef hat button is a Santa hat. The same rule as his (clock ready, celebrations
     On, Christmas Eve, Day or Boxing Day), so all three always agree. Drawn here: no file, no read, no new button. The
     button keeps its name, its place and its menu. The PIN, name and device screens keep the plain mark. */
  var SANTA_MARK = '<g class="kb-santa-mark" transform="translate(185 140) rotate(-14)"><path class="sh" d="M-56-10C-52-62-8-100 52-76C74-66 90-60 96-46C64-50 52-30 58-10Z" fill="#C8372D" stroke-width="7" stroke-linejoin="round"/><circle class="sh" cx="98" cy="-44" r="19" fill="#FBF8F1" stroke-width="7"/><rect class="sh" x="-66" y="-14" width="132" height="32" rx="16" fill="#FBF8F1" stroke-width="7"/></g>';
  var SANTA_CHEF = '<svg class="kb-santa-chef" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 15.5C5.8 9 9.8 5 15 6C17.6 6.5 19 8.2 19.6 10.4C17.8 10.3 17.6 13 18.5 15.5Z" fill="#C8372D" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="20" cy="9.2" r="2.3" fill="#FBF8F1" stroke="currentColor" stroke-width="1.6"/><path d="M4 15.5h16v3.6H4Z" fill="#FBF8F1" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>';
  function santaOn() { return !!(MASCOT_HATS && SANTA_MARK && SANTA_CHEF && mascotHat() === 'santa'); }
  function logoMark() { return santaOn() ? LOGO_MARK.replace('</svg>', SANTA_MARK + '</svg>') : LOGO_MARK; }
  function chefIcon() { return santaOn() ? SANTA_CHEF : ICON.chef; }
  // Put the hats on or take them off a top bar already drawn (midnight, the On/Off choice, the clock arriving).
  function santaPaint() {
    var on = santaOn();
    Array.prototype.forEach.call(app.querySelectorAll('.wtop .rb-mark'), function (m) {
      var g = m.querySelector('.kb-santa-mark');
      if (on && !g) m.insertAdjacentHTML('beforeend', SANTA_MARK); else if (!on && g) g.remove();
    });
    var who = app.querySelector('.wtop-who > svg');
    if (who && on !== who.classList.contains('kb-santa-chef')) who.outerHTML = on ? SANTA_CHEF : ICON.chef;
  }
  function mascotSync() {
    var P = window.LK_PREP, id = P && P.whoId ? P.whoId() : '';
    if (parseRoute().name !== 'landing' || !id) { if (window.LK_MASCOT) window.LK_MASCOT.unmount(); return; }
    if (window.LK_MASCOT) {
      if (window.LK_MASCOT.api !== 1) return;
      // an older copy of his file cannot stand beside the words: the heading stays plain and he takes his old place
      if (!window.LK_MASCOT.say) homeSayStop();
      window.LK_MASCOT.mount(app, { id: id, hat: mascotHat() });
      return;
    }
    if (!mascotLoad) mascotLoad = mgScript('js/mascot.js?v=4').then(function () { homeSayOff = false; mascotSync(); }, function () { mascotLoad = null; homeSayStop(); });
  }
  // New words or a seasonal change move a mascot already on Home to its new place. Never a new one: a failed
  // download waits for the next Home view (docs/kitchen-mascot.md).
  function mascotPlace() {
    var M = window.LK_MASCOT, s = M && M.api === 1 && M.state();
    if (s && s.mounted && parseRoute().name === 'landing') mascotSync();
  }
  /* April Fools (head chef, 17 Nov 2026; docs/april-fools.md). On 1 April (the kitchen's day, from 04:00 like the PIN
     day, all day), each named person's first Home view of the day on this device plays their joke from js/fools.js:
     own phones and the shared display alike. js/fools.js (lazy, about 77 KB, 20 KB compressed) loads only that day or
     for the admin panel's preview. No reads and no writes; the deal comes from the staff list the book already holds.
     lk.fools.<staff id> keeps { d: the kitchen day, st: 'play' (it started), 'seen' (the reveal showed) or 'quiet'
     (reduced motion or celebrations Still: the words only) }. Celebrations Off: nothing at all. Out of date on any other kitchen day. A screen hint
     only: it grants nothing and is never sent. When it cannot be kept (storage refused), nothing plays, so a reload can
     never scare them twice. */
  var foolsLoad = null, foolsAsk = null, foolsAsking = '';
  // 1 April from 04:00 (the PIN day turns then), so a closer still signed in after midnight packs down in peace
  function foolsDay() { var T = window.LK_TIME; return !!(T && T.ready() && T.day().slice(5) === '04-01' && T.hour() >= 4); }
  function foolsRec(id) { try { var r = JSON.parse(localStorage.getItem('lk.fools.' + id) || 'null'); return r && r.d === window.LK_TIME.day() ? r : null; } catch (e) { return null; } }
  function foolsKeep(id, st) {
    try { localStorage.setItem('lk.fools.' + id, JSON.stringify({ d: window.LK_TIME.day(), st: st })); return true; } catch (e) { return false; }
  }
  // Seasonal celebrations Off on this device (the book's own branding only) means no joke at all. lk.fools.off = '1' turns
  // it off on one device; no screen sets it: the click tests do, so a run on 1 April is not covered by a joke.
  function foolsOff() {
    try { if (localStorage.getItem('lk.fools.off') === '1') return true; } catch (e) { /* storage refused: foolsCan() says no */ }
    var st = window.KB_SEASONAL && window.KB_SEASONAL.status ? window.KB_SEASONAL.status() : null;
    return !!(st && st.preferences && st.preferences.selection === 'off');
  }
  function foolsCan() { try { localStorage.setItem('lk.fools.t', '1'); localStorage.removeItem('lk.fools.t'); return true; } catch (e) { return false; } }
  // his speech bubble after the joke, all that day: "Got you, Ann." (or the words only, for a quiet device)
  function foolsWords(name) {
    var P = window.LK_PREP, id = P && P.whoId ? P.whoId() : '', r = id && name && foolsDay() ? foolsRec(id) : null, n = String(name || '').trim().split(/\s+/)[0];
    return !r ? '' : r.st === 'seen' ? 'Got you, ' + n + '.' : r.st === 'quiet' ? 'April Fools, ' + n + '. Nothing is broken today.' : '';
  }
  function foolsSync() {
    var F = window.LK_FOOLS, P = window.LK_PREP, id = P && P.whoId ? P.whoId() : '', home = parseRoute().name === 'landing';
    if (!home || !id) { if (F && F.api === 1) F.end(home ? 'lock' : 'route'); return; }
    var ask = foolsAsk, rec = foolsRec(id);
    if (!ask && (!foolsDay() || foolsOff() || (rec && rec.st !== 'play'))) return;
    if (!F) { if (!foolsLoad) foolsLoad = mgScript('js/fools.js?v=1').then(function () { foolsSync(); }, function () { foolsLoad = null; }); return; }
    if (F.api !== 1 || F.busy() || foolsAsking) return;
    var name = P.whoName(), day = window.LK_TIME.day();
    var done = function (st, joke) { foolsKeep(id, st); homeWelcomePaint(); if (st === 'play' && P.foolsMark) P.foolsMark(id, day, joke); };
    if (ask) { foolsAsk = null; F.start({ name: ask.name || name, preview: ask }); return; }
    if (!foolsCan()) return;
    if (rec && rec.st === 'play') { F.start({ name: name, recover: true, done: done }); return; }
    var go = function () { F.start({ id: id, name: name, ids: P.foolsIds ? P.foolsIds() : [id], year: +day.slice(0, 4), length: window.__lkFoolsLength, done: done }); };
    if (!P.foolsSeen) { go(); return; }
    // once a year on any device: the server says whether it played elsewhere (one read); then only his words
    foolsAsking = id;
    P.foolsSeen(id, day).then(function (seen) {
      foolsAsking = '';
      var P2 = window.LK_PREP, here = parseRoute().name === 'landing' && P2 && P2.whoId && P2.whoId() === id && window.LK_TIME.day() === day;
      if (seen === true) { foolsKeep(id, 'seen'); homeWelcomePaint(); return; }
      if (here && !F.busy() && !foolsRec(id)) go();
    });
  }
  /* Your season (head chef, 1 and 2 Dec 2026; docs/staff-recap-options/brief.md). From 25 December to 7 January a quiet
     paper offer at the top of Home, Your season is ready, opens the story (js/season.js and css/season.css, lazy: about
     the size of the April Fools page, loaded only when it opens). It never starts by itself. From 25 December to 7 May
     the chef hat menu has Your season, until 7 May. One read of the person's own record on their first Home view of the
     kitchen day on this device (LK_PREP.seasonRead()); one more of the kitchen's when the story opens.
     lk.season.<staff id> keeps { d: the kitchen day, has: a record exists, seen: the story was opened } and nothing
     else: the numbers and the head chef's line are never kept on the device (a shared screen). Out of date on the next
     kitchen day. "None" is never kept on the device (25 Dec 2026): the recaps can be saved after a phone first looked,
     so it is asked again on the next page load, one read, and a "none" kept by an older book is not used. An answer that
     could not tell (no signal, refused) keeps nothing and is asked again (seasonMiss). lk.season.off = '1'
     turns it off on one device; no screen sets it: the click tests do, so a run in the season is not changed by it. */
  // seasonNone: a read that found none is not asked again that day on this page load. seasonMiss: a read that could not tell
  // (weak signal as the phone wakes) is asked again, 26 Dec 2026: it gave up until the page loaded again, and most cooks
  // never saw theirs. After 5 s, 30 s and 2 minutes, then only when the phone comes back or Home opens, at most once in
  // 10 minutes: one read each, and none once it is answered. seasonKept: the same small record in memory, for a phone
  // whose storage is full;
  // seasonRoute: the page the story was opened on, so it closes when the person leaves that page, not on other pages
  var seasonAsking = '', seasonLoad = null, seasonMem = {}, seasonNone = {}, seasonMiss = {}, seasonKept = {}, seasonRoute = '', seasonTimer = 0;
  var SEASON_AGAIN = [5000, 30000, 120000], SEASON_LATER = 600000;
  function seasonOff() { try { return localStorage.getItem('lk.season.off') === '1'; } catch (e) { return false; } }
  function seasonDays() {
    var P = window.LK_PREP, T = window.LK_TIME, S = P && P.season;
    if (!S || !T || !T.ready()) return { offer: false, keep: false };
    var d = T.day();
    return { offer: d >= S.from && d <= S.to, keep: d >= S.from && d <= S.keep };
  }
  function seasonRec(id) {
    var r = null, ok = function (x) { return x && x.has === true && x.d === window.LK_TIME.day() ? x : null; };
    try { r = JSON.parse(localStorage.getItem('lk.season.' + id) || 'null'); } catch (e) { /* not readable: the copy in memory */ }
    return ok(r) || ok(seasonKept[id]);
  }
  function seasonKeep(id, has, seen) {
    var r = { d: window.LK_TIME.day(), has: !!has, seen: !!seen }; seasonKept[id] = r;
    try { localStorage.setItem('lk.season.' + id, JSON.stringify(r)); } catch (e) { /* storage full: kept in memory for this page load */ }
  }
  // '2027-05-07' as '7 May', from the one place the dates live (LK_PREP.season)
  function seasonKeepWords() { var k = ((window.LK_PREP || {}).season || {}).keep || '', m = /^\d{4}-(\d{2})-(\d{2})$/.exec(k); return m ? +m[2] + ' ' + MONTHS[+m[1] - 1] : ''; }
  function seasonId() { var P = window.LK_PREP; return P && P.whoId && P.whoName && P.whoName() ? P.whoId() : ''; }
  // the chef hat row, no read: there from 25 December to 7 May unless the server said today that this person has none, so a
  // read that did not come through never hides it (26 Dec 2026). Tapping it asks. Functions only people have no recap.
  function seasonHas() {
    var id = seasonId(), P = window.LK_PREP;
    return !!id && !seasonOff() && seasonDays().keep && seasonNone[id] !== window.LK_TIME.day() && !(P.functionOnly && P.functionOnly());
  }
  function seasonFailed(id) {
    var m = seasonMiss[id], n = m ? m.n + 1 : 1; seasonMiss[id] = { n: n, at: Date.now() };
    clearTimeout(seasonTimer);
    if (n <= SEASON_AGAIN.length) seasonTimer = setTimeout(seasonSync, SEASON_AGAIN[n - 1]);
  }
  function seasonWaits(id) { var m = seasonMiss[id]; return !!m && Date.now() - m.at < (SEASON_AGAIN[m.n - 1] || SEASON_LATER); }
  function seasonOfferHTML() {
    return '<section class="ys-offer" aria-labelledby="ys-offer-h"><img src="art/mascot/idle-still.png" alt="" width="48" height="48">' +
      '<div class="ys-offer-t"><b id="ys-offer-h">Your season is ready</b><span>A thank you from the kitchen. About a minute.</span></div>' +
      '<button type="button" class="btn ys-offer-b" data-ys="open">Open</button></section>';
  }
  function seasonSync() {
    var slot = document.getElementById('hm-season'), id = seasonId(), days = seasonDays();
    if (window.LK_SEASON && window.LK_SEASON.api === 1 && window.LK_SEASON.busy() && (!id || window.LK_SEASON.who() !== id || parseRoute().name !== seasonRoute)) window.LK_SEASON.end(true);
    if (!id || seasonOff() || !days.keep) { if (slot) slot.innerHTML = ''; return; }
    var r = seasonRec(id);
    if (!r) {
      if (slot) slot.innerHTML = '';
      if (seasonAsking === id || seasonNone[id] === window.LK_TIME.day() || seasonWaits(id) || parseRoute().name !== 'landing') return;
      seasonAsking = id;
      window.LK_PREP.seasonRead(id).then(function (rec) {
        if (seasonAsking === id) seasonAsking = '';
        if (rec === null) { seasonFailed(id); return; }   // could not tell: asked again
        delete seasonMiss[id];
        if (!rec) { seasonNone[id] = window.LK_TIME.day(); return; }   // none: nothing kept, nothing shown, not asked again on this page load
        if (seasonId() !== id) return;
        seasonMem = {}; seasonMem[id] = rec;
        seasonKeep(id, true, !!rec.seenAt);
        seasonSync();
      });
      return;
    }
    if (slot) slot.innerHTML = days.offer && r.has && !r.seen ? seasonOfferHTML() : '';
  }
  /* Each cook's line from the covers (step 3, owner 13 Dec 2026; docs/kbsnap.md, docs/cover-stats-options/brief.md,
     Chosen). On a morning the 03:00 job wrote the person a line, the mascot says it in the welcome bubble instead of the
     welcome: "You and 6 others sent out 341 meals last night." Their own record only (LK_PREP.cheerRead(), one read on
     their first Home view of the kitchen day on this device; again at most once an hour while the night's record is not
     in yet). The words are kept in this page's memory only, never on the device (a shared screen), and shown only to the
     person signed in: a lock, Not me or another name shows that person's own words, and their line comes back with them.
     lk.cheer.<staff id> keeps { d: the kitchen day } when there is no line that day, so a reload does not ask again; with
     a line, the first Home view after each page load reads it again (the page reloads about once a day, at 04:00). A line about working today shows only when this
     device holds today's saved plan with the person on it (LK_PREP.cheerOnToday()); otherwise the next line, or the
     welcome. Never a line from another day. The head chef also gets "Not right? Change" under it, to the covers card. */
  var cheerMem = {}, cheerAsking = '', cheerTried = {}, CHEER_AGAIN = 3600000;
  function cheerLines(rec) {
    var T = window.LK_TIME;
    if (!rec || typeof rec !== 'object' || rec.day !== T.day() || !Array.isArray(rec.lines)) return [];
    return rec.lines.slice(0, 3).filter(function (x) { return x && typeof x.t === 'string' && x.t.trim() && x.t.length <= 200; })
      .map(function (x) { return { t: x.t.trim(), today: x.onToday === true }; });
  }
  // today's line for the person signed in, or ''
  function cheerLine(n) {
    var P = window.LK_PREP, id = n && P && P.whoId ? P.whoId() : '', m = id && cheerMem[id];
    if (!m || m.day !== window.LK_TIME.day() || !m.lines.length) return '';
    var on = P.cheerOnToday ? P.cheerOnToday(id) : null;
    var pick = m.lines.filter(function (x) { return !x.today || on === true; })[0];
    return pick ? pick.t : '';
  }
  function cheerFixPaint() {
    var P = window.LK_PREP, date = app.querySelector('.wall-date'), had = app.querySelector('.hm-cheer-fix');
    var want = parseRoute().name === 'landing' && P && P.cheerHead && P.cheerHead() && !!cheerLine(P.whoName ? P.whoName() : '');
    if (!want) { if (had) had.remove(); return; }
    if (had || !date) return;
    date.insertAdjacentHTML('afterend', '<p class="hm-cheer-fix">Not right? <a class="p-link" href="#/chef">Change</a></p>');
  }
  function cheerNone(id) { try { var r = JSON.parse(localStorage.getItem('lk.cheer.' + id) || 'null'); return !!(r && r.d === window.LK_TIME.day()); } catch (e) { return false; } }
  function cheerNoneKeep(id) { try { localStorage.setItem('lk.cheer.' + id, JSON.stringify({ d: window.LK_TIME.day() })); } catch (e) { /* not kept: read again next load */ } }
  function cheerSync() {
    var P = window.LK_PREP, T = window.LK_TIME, id = P && P.whoId ? P.whoId() : '';
    if (!id || !P.cheerRead || !T || !T.ready()) { cheerFixPaint(); return; }
    var d = T.day(), m = cheerMem[id];
    // another day's words leave this page's memory
    Object.keys(cheerMem).forEach(function (k) { if (cheerMem[k].day !== d) delete cheerMem[k]; });
    if ((m && m.day === d) || cheerNone(id)) { cheerFixPaint(); return; }
    var tried = cheerTried[id];
    if (cheerAsking === id || parseRoute().name !== 'landing' || (tried && tried.day === d && (tried.final || T.now() - tried.at < CHEER_AGAIN))) { cheerFixPaint(); return; }
    cheerAsking = id;
    P.cheerRead(id).then(function (rec) {
      cheerAsking = '';
      var day = window.LK_TIME.day();
      // could not tell: nothing shown, asked again in an hour. No record or no line: nothing more today. An older day
      // (the night job not run yet): asked again in an hour.
      if (rec === null || (rec && rec.day !== day)) { cheerTried[id] = { day: day, at: window.LK_TIME.now() }; return; }
      // kept for this person for the day, whoever is signed in now: shown only when they are
      cheerMem[id] = { day: day, lines: cheerLines(rec) };
      cheerTried[id] = { day: day, at: window.LK_TIME.now(), final: true };
      if (!cheerMem[id].lines.length) cheerNoneKeep(id);
      if (P.whoId() !== id) return;
      homeWelcomePaint(); mascotPlace(); cheerFixPaint();
    });
    cheerFixPaint();
  }
  // Open the story (the offer's Open, or the chef hat row): the person's record from this page's memory or one read,
  // the kitchen's (one read), then js/season.js. Seen is stamped when the story starts (Skip counts).
  function seasonOpen() {
    var P = window.LK_PREP, id = seasonId(), name = P && P.whoName ? P.whoName() : '';
    if (!id || (window.LK_SEASON && window.LK_SEASON.busy && window.LK_SEASON.busy())) return;
    var from = parseRoute().name;
    var b = document.querySelector('[data-ys="open"]'); if (b) { b.disabled = true; b.textContent = 'Opening...'; }
    // the same person, still signed in: what loads late is not opened, or said, to anybody else (24 Dec 2026)
    var here = function () { return seasonId() === id && P.privateAccess(); }, still = function () { return here() && parseRoute().name === from; };
    // a failed open says so where the person is looking: under the offer's Open, or in its place on Home
    var fail = function () {
      if (!here()) return;
      var x = document.querySelector('[data-ys="open"]'), box = x && x.closest('.ys-offer'), slot = document.getElementById('hm-season');
      var msg = '<p class="ys-offer-err" role="alert">Your season did not open. Check the signal and try again.</p>';
      if (x) { x.disabled = false; x.textContent = 'Open'; var old = box.querySelector('.ys-offer-err'); if (old) old.remove(); box.insertAdjacentHTML('beforeend', msg); }
      else if (slot) slot.innerHTML = msg;
      else if (P && P.toast) P.toast('Your season did not open. Check the signal and try again.', null, 0, 'bad');
    };
    if (!seasonLoad) seasonLoad = mgScript('js/season.js?v=3').catch(function (e) { seasonLoad = null; throw e; });
    var mine = seasonMem[id] ? Promise.resolve(seasonMem[id]) : P.seasonRead(id);
    Promise.all([seasonLoad, mine, P.seasonKitchen()]).then(function (got) {
      var rec = got[1], kit = got[2];
      if (rec === false && here()) {   // the server said there is none: say so, and the row goes
        seasonNone[id] = window.LK_TIME.day();
        if (P.toast) P.toast('No season is saved under your name this year.');
        return;
      }
      if (!rec || seasonId() !== id || !window.LK_SEASON || window.LK_SEASON.api !== 1) { fail(); return; }
      if (parseRoute().name !== from) return;   // they moved on while it loaded: do not open it over another page
      seasonRoute = from; delete seasonMiss[id];
      seasonMem[id] = rec;
      return window.LK_SEASON.open({ who: id, name: name, mine: rec, kitchen: kit || null, keep: seasonKeepWords(), still: still,
        started: function () { var was = seasonRec(id); if (!(was && was.seen)) P.seasonSeen(id); seasonKeep(id, true, true); var sl = document.getElementById('hm-season'); if (sl) sl.innerHTML = ''; },
        closed: function () { var h = document.getElementById('rtitle'); if (h) h.focus({ preventScroll: true }); } }).then(function (shown) { if (!shown && still()) fail(); });
    }).catch(fail);
  }
  document.addEventListener('click', function (e) { var el = e.target.closest && e.target.closest('[data-ys="open"]'); if (el) { e.preventDefault(); seasonOpen(); } });
  // the kitchen's day is known once the clock check answers: a Home drawn before it gets the offer then
  window.addEventListener('lk-clock', function () { seasonSync(); cheerSync(); });
  // the phone or the signal came back: a recap that could not be read is asked for again (seasonWaits() spaces it)
  window.addEventListener('online', function () { seasonMiss = {}; seasonSync(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) seasonSync(); });
  /* Private tools load only on their page. A failed download leaves a Retry action.
     Protected data is fetched only after the current sign-in has been checked. */
  var deliveryLoad = null;
  function viewDeliveries() { return '<div class="page"><main id="main"><div id="delivery-root"></div></main>' + footer() + '</div>'; }
  function mountDeliveries() {
    var root = document.getElementById('delivery-root'); if (!root || !window.LK_PREP.privateAccess()) return;
    if (window.LK_DELIVERY) {
      if (window.LK_DELIVERY.api === 2) window.LK_DELIVERY.mount(root);
      else root.innerHTML = mgNote('Reload the book', 'Delivery records need the current book.', '<button type="button" class="btn dark" data-act="reload">Reload</button>');
      return;
    }
    root.innerHTML = mgNote('Delivery received', 'Opening delivery records...', ' ', 'orders');
    if (!deliveryLoad) deliveryLoad = mgScript('js/deliveries.js?v=18').catch(function (e) { deliveryLoad = null; throw e; });
    deliveryLoad.then(function () { if (parseRoute().name === 'deliveries') mountDeliveries(); }, function () {
      if (parseRoute().name === 'deliveries' && root.isConnected) root.innerHTML = mgNote('Could not open delivery records', 'Check the connection and try again.', '<button type="button" class="btn dark" data-delivery-retry>Try again</button>');
    });
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-delivery-retry]')) mountDeliveries(); });
  // Names staff see (30 Dec 2026, docs/order-names.md): the head chef's page of clean order names, from Orders. Lazy
  var orderNamesLoad = null;
  function viewOrderNames() { return '<div class="page"><main id="main"><div id="order-names-root"></div></main>' + footer() + '</div>'; }
  function mountOrderNames() {
    var root = document.getElementById('order-names-root'), P = window.LK_PREP; if (!root || !P) return;
    var st = P.orderNames().state();
    if (st !== 'yes' || !P.orderNames().edit()) {
      if (window.LK_ORDER_NAMES) window.LK_ORDER_NAMES.unmount();
      root.innerHTML = st === 'wait' ? mgNote('Names staff see', 'Checking your sign-in...', ' ', 'orders') : st === 'offline' ? mgNote('Names staff see', P.offline(), ' ', 'orders') :
        mgNote('Head chef only', 'Only the head chef names the order buttons.', '<a class="btn" href="#/orders">Order list</a>');
      return;
    }
    if (window.LK_ORDER_NAMES) {
      if (window.LK_ORDER_NAMES.api === 1) window.LK_ORDER_NAMES.mount(root);
      else root.innerHTML = mgNote('Reload the book', 'This page needs the current book.', '<button type="button" class="btn dark" data-act="reload">Reload</button>');
      return;
    }
    root.innerHTML = mgNote('Names staff see', 'Opening the names...', ' ', 'orders');
    if (!orderNamesLoad) orderNamesLoad = mgScript('js/order-names.js?v=1').catch(function (e) { orderNamesLoad = null; throw e; });
    orderNamesLoad.then(function () { if (parseRoute().name === 'order-names') mountOrderNames(); }, function () {
      if (parseRoute().name === 'order-names' && root.isConnected) root.innerHTML = mgNote('Could not open the names', 'Check the connection and try again.', '<button type="button" class="btn dark" data-order-names-retry>Try again</button>');
    });
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-order-names-retry]')) mountOrderNames(); });
  ['lk-who', 'lk-admin', 'lk-cfg'].forEach(function (name) { window.addEventListener(name, function () { if (parseRoute().name === 'order-names') mountOrderNames(); }); });
  var cleaningLoad = null;
  function loadCleaning() {
    // the schedule and the shared reading of a day (js/cleaning-core.js) first, side by side, then the page, which needs both
    if (!cleaningLoad) cleaningLoad = Promise.all([window.LK_CLEANING_SCHEDULE ? null : mgScript('js/cleaning-schedule.js?v=2'), window.LK_CLEANING_CORE ? null : mgScript('js/cleaning-core.js?v=1')]).then(function () { return mgScript('js/cleaning.js?v=19'); }).then(function () {
      if (!window.LK_CLEANING) throw new Error('Cleaning did not load');
    }).catch(function (e) { cleaningLoad = null; throw e; });
    return cleaningLoad;
  }
  function viewCleaning() { return '<div class="page"><main id="main"><div id="cleaning-root"></div></main>' + footer() + '</div>'; }
  function mountCleaning() {
    var root = document.getElementById('cleaning-root'); if (!root) return;
    if (!window.LK_PREP || !window.LK_PREP.cleaningOK) {
      root.innerHTML = mgNote('Reload the book', 'Cleaning needs the current book.', '<button type="button" class="btn dark" data-act="reload">Reload</button>'); return;
    }
    if (!cleaningOK()) {
      if (window.LK_CLEANING) window.LK_CLEANING.unmount();
      root.innerHTML = mgNote('Cleaning', 'Cleaning is not open to the team yet. The head chef will turn it on when setup is ready.', '<a class="btn dark" href="#/">Back to the start</a>'); return;
    }
    if (window.LK_CLEANING) {
      if (window.LK_CLEANING.api === 2) window.LK_CLEANING.mount(root);
      else root.innerHTML = mgNote('Reload the book', 'Cleaning needs the current book.', '<button type="button" class="btn dark" data-act="reload">Reload</button>');
      return;
    }
    root.innerHTML = mgNote('Cleaning', 'Opening Cleaning...', ' ', 'prep');
    loadCleaning();
    cleaningLoad.then(function () { if (parseRoute().name === 'cleaning') mountCleaning(); }, function () {
      if (parseRoute().name === 'cleaning' && root.isConnected) root.innerHTML = mgNote('Could not open Cleaning', 'Check the connection and try again.', '<button type="button" class="btn dark" data-cleaning-retry>Try again</button>');
    });
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-cleaning-retry]')) mountCleaning(); });
  var SUP_API = 14, supLoad = null;
  function viewSuppliers() { return '<div class="page sup-page"><main id="main"><div id="supplier-root"></div></main>' + footer() + '</div>'; }
  function mountSuppliers(route) {
    var root = document.getElementById('supplier-root'), P = window.LK_PREP, B = P && P.supplier ? P.supplier() : null;
    if (!root) return;
    var st = B ? B.state() : 'no';
    // module memory (a draft) is kept; the sheet comes back once the settings are in again
    if (st === 'offline') { root.innerHTML = mgNote('Supplier order', offline()); return; }
    if (st === 'wait') { root.innerHTML = mgNote('Supplier order', 'Checking your kitchen sign-in...', ' ', 'chef'); if (P && P.warm) P.warm(); return; }
    if (st !== 'yes' || (route.mode === 'manage' && !B.edit())) {
      if (window.LK_SUP) window.LK_SUP.reset();
      root.innerHTML = mgNote(st === 'nopin' ? 'Sign in to the kitchen' : route.mode === 'manage' ? 'Head chef access needed' : 'Chef access needed', st === 'nopin' ? 'Open the Prep list, enter the kitchen PIN and sign in.' : route.mode === 'manage' ? 'Only the head chef or admin can change suppliers and pars.' : 'The head chef and sous chefs can open supplier orders with their own PIN.', '<div class="btn-row"><a class="btn dark" href="#/prep">Open the Prep list</a></div>'); return;
    }
    if (route.upload === 'sales' && window.LK_SUPPLIER_SALES_ENABLED !== true) {
      if (window.LK_SUP) window.LK_SUP.unmount();
      root.innerHTML = mgNote('Weekly sales', 'Sales imports are off for this kitchen.', '<a class="btn" href="#/suppliers">Supplier order</a>'); return;
    }
    if (window.LK_SUP) {
      if (window.LK_SUP.api === SUP_API) window.LK_SUP.mount(root, route);
      else root.innerHTML = mgNote('Reload the book', 'The supplier tools on this device need the current book.', '<button type="button" class="btn dark" data-act="reload">Reload</button>');
      return;
    }
    root.innerHTML = mgNote('Supplier order', 'Opening supplier tools...', ' ', 'orders');
    if (!supLoad) supLoad = mgScript('js/suppliers.js?v=40').catch(function (e) { supLoad = null; throw e; });
    supLoad.then(function () { if (parseRoute().name === 'suppliers') mountSuppliers(parseRoute()); }, function () {
      if (parseRoute().name === 'suppliers') root.innerHTML = mgNote('Could not open supplier tools', 'Check the connection and try again. The other kitchen pages still work.', '<div class="btn-row"><button type="button" class="btn dark" data-sup-retry>Try again</button><a class="btn" href="#/orders">Order list</a></div>');
    });
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-sup-retry]')) { supLoad = null; mountSuppliers(parseRoute()); } });
  function redrawSuppliers() { if (parseRoute().name === 'suppliers') mountSuppliers(parseRoute()); }
  ['lk-who', 'lk-admin', 'lk-cfg'].forEach(function (name) { window.addEventListener(name, redrawSuppliers); });
  /* What js/manage.js reads from the recipe book: the same index and drawings, so its previews match the cards. */
  function rollFor(draft) {
    var r = JSON.parse(JSON.stringify(draft));
    r.ingredients = r.ingredients || [];
    if (!r.contains && !r.check) fromTags(r);
    r.contains = r.contains || []; r.check = r.check || [];
    var keepR = rolled, had = byId[r.id], ro;
    rolled = {}; byId[r.id] = r;
    try { ro = roll(r.id, {}); } finally { if (had) byId[r.id] = had; else delete byId[r.id]; rolled = keepR; }
    return { contains: Object.keys(ro.contains), check: Object.keys(ro.check).filter(function (a) { return !ro.contains[a]; }), missing: ro.missing, unchecked: ro.unchecked };
  }
  window.LK_APP = {
    mgApi: MG_API, KIND: KIND, isDish: isDish, esc: esc, art: art, rollFor: rollFor, load: mgScript,
    // April Fools, the admin panel's Preview (docs/april-fools.md): Home plays that joke now; nothing is kept
    fools: function (pick) { foolsAsk = pick; if (parseRoute().name === 'landing') foolsSync(); else location.hash = '#/'; },
    menuAway: function () { whoMenuClose(); },   // a lock or a hand-over (js/prep.js sheetsAway())
    returnTo: function (hash) { parentReturn(hash); },
    noteRoute: function (replaced) {
      if (replaced && navPages[navHere]) navPages[navHere].hash = location.hash || '#/';
      else navVisit();
    },
    icon: function (k) { return ICON[k] || ''; },   // the book's icons, for the pings sheet's rows and Change this guide
    findWrap: findWrap,   // a search box as the Recipes pill (the consistency sweep, step 3, 20 Nov 2026)
    byId: function (id) { return byId[id] || null; },
    recipes: function () { return D.recipes; },
    tags: function (id) { return tags[id] || []; },
    missing: function (id) { return (missing[id] || []).slice(); },   // allergens incomplete: the ingredients with no allergen info yet
    unchecked: function (id) { return (unchecked[id] || []).slice(); },   // allergens not checked yet: the parts nobody checked
    usedIn: function (id) { return (usedIn[id] || []).slice(); },
    // Specials is always offered first, even before any dish is in it
    menuTitles: function () { return [SPECIALS].concat((D.menuOrder || []).map(function (s) { return s.title; }).filter(function (t) { return t !== SPECIALS; })); },
    specials: SPECIALS,
    sectionOf: function (id) { var s = (D.menuOrder || []).filter(function (x) { return x.ids.indexOf(id) >= 0; })[0]; return s ? s.title : ''; },
    // links to cards not in the book yet: { id, by: [recipe names] }
    toCome: function () {
      var out = {};
      D.recipes.forEach(function (r) { r.ingredients.forEach(function (i) { if (i.link && !byId[i.link]) (out[i.link] = out[i.link] || []).push(r.name); }); });
      return Object.keys(out).sort().map(function (id) { return { id: id, by: out[id] }; });
    },
    artKeys: function () { return { plates: Object.keys(ART.plates).filter(function (k) { return k.charAt(0) !== '@'; }), pans: Object.keys(ART.pans).filter(function (k) { return k.charAt(0) !== '@'; }), diagrams: Object.keys(ART.diagrams).filter(function (k) { return k.charAt(0) !== '@'; }) }; }
  };
  function viewPrep() {
    return '<div class="page">' + '<main id="main" class="prep"><div id="prep-root"></div></main></div>';
  }
  /* Installing the book as an app. Chrome, Edge and Samsung Internet offer a real Install button;
     iPhone and iPad use Share, then Add to Home Screen. */
  var installEvt = window.lkInstall || null, installedNow = false, installFailed = false;
  function redrawInstall() { var n = parseRoute().name; if (n === 'settings' || n === 'landing') render(); }
  // index.html catches the browser's install offer early (and calls preventDefault, which Chrome needs before prompt()).
  window.addEventListener('lk-install', function () { installEvt = window.lkInstall; redrawInstall(); });
  window.addEventListener('appinstalled', function () { installEvt = null; installedNow = true; redrawInstall(); });
  function isStandalone() { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; }
  function deviceKind() {
    var ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    return { ios: ios, mac: /Macintosh/.test(ua) && !ios, win: /Windows/.test(ua), firefox: /Firefox|FxiOS/.test(ua), safari: /Safari/.test(ua) && !/Chrome|CriOS|Edg|FxiOS|Firefox/.test(ua), touch: ios || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) };
  }
  /* What to do by hand on a Windows or Mac computer when the browser has not offered its own Install button (20 Oct 2026). */
  function computerSteps(k) {
    if (k.mac && k.safari) return 'In Safari, choose <strong>File, Add to Dock</strong>. Kitchen Book then opens in its own window from the Dock.';
    if (k.firefox) return 'Firefox on a computer cannot install apps. Open Kitchen Book in <strong>Edge</strong> or <strong>Chrome</strong> to install it.';
    return 'Click the install icon at the right of the address bar, or open the browser menu (the three dots) and choose <strong>Install</strong>. In Edge it is under <strong>Apps, Install this site as an app</strong>. Kitchen Book then opens in its own window with its own icon.';
  }
  /* A card on the landing page for every phone, tablet and computer that has not installed the book yet. "Not now" is remembered on that device. */
  function installCard() {
    if (isStandalone() || installedNow || settings.installNo) return '';
    var k = deviceKind();
    var msg, btn = '';
    if (installEvt && !installFailed) {
      msg = k.touch ? 'Put Kitchen Book on your home screen. It opens full screen, like any other app.' : 'Install Kitchen Book on this computer. It opens in its own window with an icon on the taskbar or Dock, and it still updates by itself.';
      btn = '<button type="button" class="btn dark" data-act="install">Install the app</button>';
    }
    else if (!k.touch) msg = computerSteps(k);
    else if (k.ios) msg = 'Tap the Share button' + (k.safari ? '' : ' in Safari') + ', then <strong>Add to Home Screen</strong>. Kitchen Book then opens full screen from its own icon.';
    else msg = 'Open the browser menu (the three dots), then choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.';
    return '<section class="wall-install" aria-label="Install the app"><p class="wi-t">Install the app</p><p class="wi-m">' + msg + '</p><div class="btn-row">' + btn + '<button type="button" class="btn" data-act="installno">Not now</button></div></section>';
  }
  // what goes in Settings' Install the app row
  function installHTML() {
    var k = deviceKind(), ios = k.ios, mac = k.mac, safari = k.safari;
    var body;
    if (isStandalone() || installedNow) body = '<span class="saved">' + (installedNow ? 'Installed. Open it from your home screen or apps.' : 'You are using the installed app.') + '</span>';
    else if (installEvt && !installFailed) body = '<span class="hint">' + (k.touch ? 'Puts Kitchen Book on the home screen like any other app, full screen, without the browser bar.' : 'Installs Kitchen Book on this computer. It opens in its own window with an icon on the taskbar or Dock, without the browser bar.') + ' It still updates by itself.</span><div class="btn-row"><button type="button" class="btn dark" data-act="install">Install the app</button></div>';
    else if (ios) body = '<span class="hint">On iPhone and iPad: tap the Share button' + (safari ? '' : ' in Safari') + ', then <strong>Add to Home Screen</strong>. Kitchen Book then opens full screen from its own icon.</span>';
    else if (!k.touch) body = '<span class="hint">' + computerSteps(k) + '</span>';
    else body = '<span class="hint">Open the browser menu and choose <strong>Install</strong> or <strong>Add to Home screen</strong>. In Chrome or Edge it is also the install icon at the right of the address bar.</span>';
    return body;
  }
  /* ---------- Settings, sorted by who a setting is for (3 Nov 2026, head chef chose A: docs/settings-options/brief.md) ----------
     One page: your card, then You, This phone, Notifications and About and help. Each row says what it is set to and opens
     in place. The control inside a row is the one the page always had (the same data-act names and saves), drawn even
     while the row is folded (hidden), so nothing else has to know about the rows. Which rows are open is kept in memory
     for this visit only. Nothing on this page reads Firestore, every value is already on the phone, except the Backup
     row's last real copy for the owner (stBackupRow(), 14 Dec 2026): at most 1 read a visit. */
  var stOpen = {}, stSigWas = '';
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // a time as "3 Nov 2026, 14:02", kitchen time (Queensland)
  function stStamp(t) { var T = window.LK_TIME, d = T.day(t).split('-'); return +d[2] + ' ' + MONTHS[+d[1] - 1] + ' ' + d[0] + ', ' + T.clock(t); }
  /* one row: the button that opens it (label and value) and its body. o.aria names the body for the tests and screen
     readers when it differs from the label; o.cls marks a row (st-qr: computers only); o.href makes the row a link and
     o.act a button that does something straight away (data-act o.act, data-val o.val), with o.sub as a second line. */
  function stRow(id, label, value, body, o) {
    o = o || {};
    var open = !!stOpen[id], v = '<span class="st-v"><span>' + esc(value || '') + '</span></span>', sub = o.sub ? '<span class="st-sub">' + esc(o.sub) + '</span>' : '';
    if (o.href) return '<div class="st-row' + (o.cls ? ' ' + o.cls : '') + '" data-row="' + id + '"><a class="st-btn st-go" href="' + o.href + '"><span class="st-l">' + esc(label) + '</span>' + v + sub + '</a></div>';
    if (o.act) return '<div class="st-row' + (o.cls ? ' ' + o.cls : '') + '" data-row="' + id + '"><button type="button" class="st-btn st-go" data-act="' + o.act + '" data-val="' + esc(o.val || '') + '"><span class="st-l">' + esc(label) + '</span>' + v + sub + '</button></div>';
    return '<div class="st-row' + (o.cls ? ' ' + o.cls : '') + '" data-row="' + id + '">' +
      '<button type="button" class="st-btn" id="st-h-' + id + '" data-act="strow" data-val="' + id + '" data-k="strow:' + id + '" aria-expanded="' + open + '" aria-controls="st-b-' + id + '"><span class="st-l">' + esc(label) + '</span>' + v + '</button>' +
      '<div class="st-body set-block" id="st-b-' + id + '" role="region" aria-label="' + esc(o.aria || label) + '"' + (open ? '' : ' hidden') + '>' + body + '</div></div>';
  }
  function stGroup(id, title, note, rows) {
    return rows ? '<section class="st-grp" aria-labelledby="st-g-' + id + '"><div class="st-gh"><h3 class="label" id="st-g-' + id + '">' + esc(title) + '</h3><p class="hint">' + esc(note) + '</p></div><div class="st-rows">' + rows + '</div></section>' : '';
  }
  /* This screen's section (26 Nov 2026, docs/cleaning-schedule.md): on a shared kitchen screen, once someone is signed in
     and the kitchen has sections. The head chef picks one with the chips, as Text size is picked; everyone else reads it.
     Saved on this screen only (the device record), so it costs no read and changes nobody's access. */
  // why the last tap could not set it ('' when it could): shown in the row, and forgotten when Settings is left
  var screenSecFail = '';
  var SCREEN_SEC_SAY = { locked: 'Sign in as head chef on this screen to change its section.', gone: 'That section is no longer on the kitchen\'s list.', storage: 'This screen could not remember the section. Allow site storage, then try again.' };
  window.addEventListener('hashchange', function () { screenSecFail = ''; });
  function screenSecRow(mode, who, canChange) {
    var P = window.LK_PREP, list = P && P.kitSections ? P.kitSections() : [];
    if (mode !== 'shared' || !who || !list.length || !P.screenSectionId) return '';
    var id = P.screenSectionId(), cur = list.filter(function (x) { return x.id === id; })[0];
    return stRow('screensec', 'This screen\'s section', cur ? cur.name : id ? 'Section removed' : 'None',
      '<p class="hint">Cooks who sign in on this screen see this section first on Cleaning, with the rest of the kitchen below. A head or sous chef\'s own view does not change. Prep and wastage lines still go under each person\'s own section.</p>' +
      (id && !cur ? '<p class="hint">The section this screen was set to is no longer on the kitchen\'s list, so no section leads.</p>' : '') +
      (canChange ? '<div class="chips" role="group" aria-label="This screen\'s section"><button type="button" class="chip" data-act="setscreensec" data-val="" data-k="setscreensec:" aria-pressed="' + !id + '">No section</button>' +
        list.map(function (x) { return '<button type="button" class="chip" data-act="setscreensec" data-val="' + esc(x.id) + '" data-k="setscreensec:' + esc(x.id) + '" aria-pressed="' + (x.id === id) + '">' + esc(x.name) + '</button>'; }).join('') + '</div>' +
        (screenSecFail ? '<p class="p-err" role="alert">' + esc(SCREEN_SEC_SAY[screenSecFail] || SCREEN_SEC_SAY.storage) + '</p>' : '')
        : '<p class="hint">The head chef can change this after signing in.</p>'), { aria: 'This screen\'s section' });
  }
  /* Pings when locked (head chef, 1 Dec 2026, docs/locked-pings.md): the head chef turns this shared screen on, so it
     shows pings for everyone beside the sign-in while nobody is signed in, and sees every screen that has it, with Turn
     off. On a shared screen it is a row under This phone; on the head chef's own device the list is under Notifications.
     The list is read when the row opens (LK_PREP.lockPings.load()). */
  function lockPingsList(i) {
    var rows = i.list ? i.list.map(function (x) {
      return '<div class="lp-scr"><span class="lp-scr-n"><b>' + esc(x.name) + '</b>' + (x.id === i.here ? ' (this screen)' : '') + (x.since ? '<small>On since ' + esc(x.since) + '</small>' : '') + '</span>' +
        '<button type="button" class="btn" data-act="lockpingsoff" data-val="' + esc(x.id) + '"' + (i.busy ? ' disabled' : '') + ' aria-label="' + esc('Turn off ' + x.name) + '">Turn off</button></div>';
    }).join('') : '';
    var state = i.listState === 'loading' ? '<p class="hint" role="status">Loading the screens...</p>' :
      i.listState === 'error' ? '<p class="p-err" role="alert">Could not load the screens. Check the connection.</p><div class="btn-row"><button type="button" class="btn" data-act="lockpingsload">Try again</button></div>' :
      i.list && !i.list.length ? '<p class="hint">No screen has it on yet.</p>' : '';
    return '<span class="label lp-scr-h">Screens with it on</span>' + (rows ? '<div class="lp-scrs">' + rows + '</div>' : '') + state;
  }
  function lockPingsRow(where) {
    var P = window.LK_PREP, i = P && P.lockPings ? P.lockPings.info() : { show: false };
    if (!i.show || (where === 'phone') !== !!i.shared) return '';
    if (stOpen.lockpings && !i.list && !i.listState) setTimeout(function () { P.lockPings.load(); }, 0);
    var msg = i.msg ? '<p class="hint" role="status">' + esc(i.msg) + '</p>' : '';
    if (where === 'phone') return stRow('lockpings', 'Pings when locked', i.on ? 'On' : 'Off',
      '<p class="hint">While this screen is locked, pings for everyone show beside the sign-in, with the kitchen\'s ping sound. Pings for one person never show. Only the head chef changes this.</p>' +
      '<p class="hint">Also shows a cooling check that is due. Updates wait while a cooling check is running or due.</p>' +
      '<div class="chips" role="group" aria-label="Pings when locked"><button type="button" class="chip" data-act="lockpings" data-val="0" data-k="lockpings:0" aria-pressed="' + !i.on + '"' + (i.busy ? ' disabled' : '') + '>Off</button>' +
      '<button type="button" class="chip" data-act="lockpings" data-val="1" data-k="lockpings:1" aria-pressed="' + !!i.on + '"' + (i.busy ? ' disabled' : '') + '>On</button></div>' + msg + lockPingsList(i), { aria: 'Pings when locked' });
    return stRow('lockpings', 'Kitchen screens with pings', i.list ? (i.list.length ? i.list.length + ' on' : 'None') : '',
      '<p class="hint">Shared screens that show pings for everyone, and a cooling check that is due, while they are locked. Turn one on in Settings on that screen, signed in as head chef.</p>' + msg + lockPingsList(i), { aria: 'Kitchen screens with pings' });
  }
  var DEVICE_SAY = {
    personal: ['My own device', 'No idle lock. Unlock with your PIN after 04:00 each day. Your Google sign-in stays remembered.'],
    shared: ['Shared kitchen screen', 'Locks after 10 minutes. Google and PIN sign out at 04:00 on this device.']
  };
  /* your card: who is signed in on this phone, their role and section today, the device and its lock, and Sign out (the
     chef hat's own Sign out, data-who="out", with its Not saved yet and Not sent yet second tap) */
  function stCard() {
    var P = window.LK_PREP, n = P && P.whoName ? P.whoName() : '', mode = window.LK_DEVICE ? window.LK_DEVICE.mode() : '';
    var dev = DEVICE_SAY[mode] ? '<p class="st-dev"><b>' + DEVICE_SAY[mode][0] + '.</b> ' + DEVICE_SAY[mode][1] + '</p>' : '';
    if (!n) {
      // with no signal before the kitchen's settings are in, who is on this phone is not known yet: no Sign in (28 Oct 2026)
      var off = P && P.offline ? P.offline() : '';
      return '<section class="st-you is-out" aria-label="Nobody signed in"><div class="st-you-top"><span class="st-ring" aria-hidden="true">' + ICON.chef + '</span><div><p class="st-name">Nobody signed in</p><p class="st-role">' + esc(off || 'Recipes are open to everyone. Sign in for the prep book.') + '</p></div></div>' +
        dev + (off ? '' : '<div class="btn-row"><button type="button" class="btn dark" data-who="signin">Sign in</button></div>') + '</section>';
    }
    var m = P.chefMenu ? P.chefMenu() : {}, role = P.whoRole ? P.whoRole() : '', sec = m.sec && m.sec !== 'Pick one for today' ? m.sec : '';
    return '<section class="st-you" aria-label="You"><div class="st-you-top"><span class="st-ring" aria-hidden="true">' + esc(initial(n)) + '</span><div><p class="st-name">' + esc(n) + '</p><p class="st-role">' + esc([role, sec ? sec + ' today' : ''].filter(Boolean).join(' · ')) + '</p></div></div>' +
      dev + '<div class="btn-row"><button type="button" class="btn st-out" data-who="out"><span><b>Sign out</b></span><small aria-live="polite"></small></button></div></section>';
  }
  // what the Settings page shows that other phones or the kitchen settings can change: it is drawn again only when this changes
  function stSig() {
    var P = window.LK_PREP;
    if (!P || !P.whoName) return '';
    var m = P.chefMenu ? P.chefMenu() : {}, pu = P.push ? P.push() : {};
    return JSON.stringify([P.whoName(), P.whoRole && P.whoRole(), P.myCan && P.myCan(), m.sec, m.chef, m.tab, pu.show, pu.on, pu.busy, pu.msg, P.offline && P.offline(), isAdminDevice(), P.kitchenInfo && P.kitchenInfo(), P.lockPings && P.lockPings.info()]);
  }
  // Nobody picks a celebration (head chef, 4 Nov 2026): the row says On or Off, as js/seasonal/seasonal.js reads it.
  function stSeason() {
    var s = readJSON(LS, 'lk.seasonal.v1') || {};
    return s.selection === 'off' ? 'Off' : 'On';
  }
  function stSound(id) { return id === 'off' ? 'Off' : ((window.LK_CHIME && window.LK_CHIME.list.filter(function (x) { return x.id === id; })[0]) || {}).name || 'Pass bell'; }
  function stList(a) { return a.length ? a.join(', ') : 'None'; }
  /* The kitchen (the verified admin): each kitchen-wide setting with its value, opening the admin page that saves it
     (LK_PREP.adminOpen()). Nothing moved out of the admin panel (head chef, 3 Nov 2026). Sections, pages staff see and
     top tickers open Kitchen's Overview with their row open ('kitchen-home:secs', 5 Nov 2026). */
  // the room and page names come from the admin panel's own list (LK_PREP.adminWhere), so a moved page is named where it is
  function stWhere(tab) { return window.LK_PREP.adminWhere(String(tab).split(':')[0]); }
  function stKitchen(k) {
    var row = function (id, label, value, tab) { return stRow(id, label, value, '', { cls: 'st-venue-result', act: 'stadmin', val: tab, sub: 'Changed in ' + stWhere(tab) }); };
    return stRow('venue', 'Open kitchen settings', '', '', { act: 'stadmin', val: 'kitchen-home' }) +
      row('k-people', 'People and roles', k ? plural(k.people, 'person', 'people') + ', ' + plural(k.sous, 'sous chef', 'sous chefs') : '', 'people') +
      row('k-shifts', 'Roster shift times', k ? stList(k.shifts) : '', 'kitchen-home:shifts') +
      (window.LK_PREP.ownerHere() ? row('k-night', 'Start pack down after dinner', k ? k.close : '', 'kitchen-home:night') : '') +
      row('k-secs', 'Kitchen sections', k ? stList(k.secs) : '', 'kitchen-home:secs') +
      row('k-pages', 'Pages staff see', k ? (k.hidden.length ? stList(k.shown) + '. Held back: ' + k.hidden.join(', ') : 'All three') : '', 'kitchen-home:see') +
      row('k-badges', 'Weekly top tickers on the prep book', k ? (k.badges ? 'Shown' : 'Hidden') : '', 'kitchen-home:badges') +
      row('k-sound', 'Ping sound for every phone', k ? stSound(k.sound) : '', 'notes') +
      row('k-mail', 'Sous chefs read Kitchen mail', k ? (k.sousMail ? 'On' : 'Off') : '', 'mail') +
      row('k-fn', 'Who books functions', k ? plural(k.fns, 'person', 'people') : '', 'people') +
      row('k-days', 'Days to place orders', k ? k.orderDays : '', 'cutoffs:order-days') +
      row('k-cuts', 'Supplier order deadlines', k ? plural(k.cuts, 'supplier', 'suppliers') : '', 'cutoffs') +
      row('k-pin', 'Change the kitchen PIN', '', 'tools');
  }
  /* Backup (owner, 14 Dec 2026: "show the last real backup time in Settings", always shown; docs/overnight-checks.md):
     one row in About and help, for the owner only (LK_PREP.backupCan(), the reader the Inbox is for), never search-only.
     It says the last real copy from the overnight check's record (LK_PREP.backupWords(): Failed and Late first), else the
     schedule, never a word that it is fine, and opens the admin Tools page. The record is read by js/prep.js (jobsRead(),
     shared with the Inbox): asked once a visit, 1 read, 0 when a copy under an hour old is held. Not in stSig(): the
     answer paints this one row (lk-jobs), so a redraw never asks again. stJobsAsked is forgotten when Settings is left. */
  var stJobsAsked = false;
  function stBackupWords() { var P = window.LK_PREP; return (P.backupWords && P.backupWords()) || 'Every night at 03:30'; }
  function stBackupRow() {
    var P = window.LK_PREP;
    if (!P || !P.backupCan || !P.backupCan()) return '';
    if (!stJobsAsked) stJobsAsked = P.backupCheck();
    return stRow('backup', 'Backup', stBackupWords(), '', { act: 'stadmin', val: 'tools', sub: 'Changed in ' + stWhere('tools') });
  }
  window.addEventListener('hashchange', function () { if (parseRoute().name !== 'settings') stJobsAsked = false; });
  window.addEventListener('lk-jobs', function () {
    var v = parseRoute().name === 'settings' && app.querySelector('[data-row="backup"] .st-v span');
    if (!v) return;
    v.textContent = stBackupWords();
    if (app.querySelector('#st-find')) stFilter();
  });
  /* Find a setting (the head chef, who sees more than 20 rows): hides the rows and groups that do not match, from the
     words each row shows. What is typed is kept for the visit (stFind) and put back after a redraw. */
  var stFind = '';
  var stSearchNames = {
    'k-shifts': 'shifts and service times',
    'k-night': 'night close time and end of dinner service',
    'k-days': 'order days and reminders',
    'k-cuts': 'order cut-offs',
    'backup': 'nightly backup last copy'
  };
  function stFilter() {
    var q = stFind.trim().toLowerCase(), shown = 0;
    Array.prototype.forEach.call(app.querySelectorAll('.st-grp'), function (g) {
      var any = false, title = (g.querySelector('.st-gh .label') || {}).textContent || '';
      Array.prototype.forEach.call(g.querySelectorAll('.st-row'), function (r) {
        var hit = !q ? !r.classList.contains('st-venue-result') : (title + ' ' + r.querySelector('.st-btn').textContent + ' ' + (stSearchNames[r.dataset.row] || '')).toLowerCase().indexOf(q) >= 0;
        r.hidden = !hit; if (hit) any = true;
      });
      g.hidden = !any; if (any) shown++;
    });
    var none = app.querySelector('.st-none');
    if (none) { none.hidden = !q || shown > 0; none.textContent = q && !shown ? 'No setting matches \u2018' + stFind.trim() + '\u2019. Try sound, PIN or sections.' : ''; }
  }
  function stVersionNote() { var U = window.LK_UPDATE, t = U && U.copied ? U.copied() : 0; return (t ? 'This copy of the book is from ' + stStamp(t) + '. ' : '') + 'The book updates by itself when nothing is waiting to send.'; }
  /* Bookings on your computer (owner, 1 Jan 2027, docs/bookings-addon.md): the browser extension that floats SevenRooms'
     covers. For everyone, signed in or not: it holds nothing of the kitchen's, and each person uses their own SevenRooms
     login. ?v= is the add-on's version, so the service worker never hands out an older zip (scripts/bookings-addon-zip.mjs). */
  var ADDON_V = '1.0.0';
  function bookingsHTML() {
    return '<p class="hint">Covers for today and the next 7 days from SevenRooms, in a small window that stays on top of your other programs. For Edge or Chrome on a computer. You need your own SevenRooms login.</p>' +
      '<div class="btn-row"><a class="btn dark" href="downloads/bookings-numbers.zip?v=' + ADDON_V + '" download="Bookings Numbers.zip" data-k="bookings-download">Download</a></div>' +
      '<ol class="st-steps"><li>Right-click the download and choose <strong>Extract All</strong>. Keep the folder in Documents.</li>' +
      '<li>In Edge type <strong>edge://extensions</strong> in the address bar. In Chrome type <strong>chrome://extensions</strong>.</li>' +
      '<li>Turn on <strong>Developer mode</strong>, tap <strong>Load unpacked</strong> and choose the folder.</li>' +
      '<li>Sign in to SevenRooms and open your venue. The icon by the address bar shows today\'s covers.</li>' +
      '<li>Tap the icon, then <strong>Float</strong>.</li></ol>' +
      '<p class="hint">It shows guest names, so use it on your own computer, not a shared kitchen screen. Check today\'s number against SevenRooms the first time.</p>';
  }
  function viewSettings() {
    var nTicks = Object.keys(ticks).filter(function (k) { return ticks[k]; }).length;
    var device = window.LK_DEVICE, mode = device ? device.mode() : '', P = window.LK_PREP;
    var changeDevice = !!(P && P.canChangeDevice && P.canChangeDevice()), who = P && P.whoName ? P.whoName() : '';
    stSigWas = stSig();
    // Clear all ticks and practice are for the head chef setting up a device.
    var adm = isAdminDevice();
    // You: follows the person to any phone they sign in on
    var m = who && P.chefMenu ? P.chefMenu() : {}, caps = who && P.myCan ? P.myCan() : [], head = !!(who && m.head);
    var you = who ? (m.sec ? stRow('section', 'My section today', m.sec, '<p class="hint">Your prep lines, Quick add and wastage go under this section unless you type another. It clears at midnight.</p><div class="btn-row"><button type="button" class="btn" data-act="stsec">Change section</button></div>') : '') +
      stRow('can', 'What you can do', P.whoRole ? P.whoRole() : '', (caps.length ? '<ul class="st-caps">' + caps.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' : '<p class="hint">Nothing in the prep book yet.</p>') +
        '<p class="hint">' + (head ? 'You set what everyone else can do in Staff and roles, in the admin panel.' : 'Ask the head chef to change what you can do.') + '</p>') +
      (P.functionOnly && P.functionOnly() ? '' : stRow('drink', 'Usual drink', 'Drinks run', '', { href: '#/drinks' })) +
      stRow('pin', 'Your PIN', '', '<p class="hint">' + (head ? 'Your own PIN is reset in Staff and roles, like everyone else\'s.' : 'Forgot it? Ask the head chef. They reset it in Staff and roles, and you choose a new one at your next sign in.') + '</p>') : '';
    // This phone: saved on this phone or tablet only (lk.settings.v1, lk.device.v2, lk.seasonal.v1)
    var deviceBody = '<p class="hint">' + (mode === 'personal' || mode === 'shared' ? DEVICE_SAY[mode][1] : 'Choose once for this browser or installed app.') + '</p>' +
      (!mode || changeDevice ? '<div class="btn-row"><button type="button" class="btn" data-act="device-choice">' + (mode ? 'Change device type' : 'Choose device type') + '</button>' +
      (mode ? '<button type="button" class="btn lk-del" data-act="device-forget">Forget this device</button>' : '') + '</div>' : '<p class="hint">' + (mode === 'shared' ? 'The head chef can change this after signing in.' : 'Sign in with your PIN to change this.') + '</p>');
    var phone = stRow('text', 'Text size', (TEXT.filter(function (t) { return t[0] === settings.text; })[0] || TEXT[0])[1], '<div class="chips" role="group" aria-label="Text size">' + TEXT.map(function (t) {
        return '<button type="button" class="chip" data-act="settext" data-val="' + t[0] + '" data-k="settext:' + t[0] + '" aria-pressed="' + (settings.text === t[0]) + '">' + esc(t[1]) + '</button>';
      }).join('') + '</div>') +
      stRow('opens', 'Recipes open with', (VIEWS.filter(function (v) { return v.id === settings.view; })[0] || VIEWS[0]).name, '<p class="hint">How the recipes look when you arrive, on a computer and on a phone.</p>' + viewOptions('setview'), { aria: 'Opens with' }) +
      // the same choice as Keep screen on at the top of every recipe (koChip()), only where this phone can do it
      (koCan() ? stRow('keepon', 'Keep the screen on with a recipe open', settings.keepOn ? 'On' : 'Off', '<p class="hint">The same switch as Keep screen on at the top of every recipe. While a recipe is open, this phone or tablet keeps its screen on. It sleeps as normal on every other page, when you press the side button, and after 15 minutes without a touch.</p>' +
        '<div class="chips" role="group" aria-label="Keep the screen on with a recipe open"><button type="button" class="chip" data-act="setkeepon" data-val="0" data-k="setkeepon:0" aria-pressed="' + !settings.keepOn + '">Off</button><button type="button" class="chip" data-act="setkeepon" data-val="1" data-k="setkeepon:1" aria-pressed="' + !!settings.keepOn + '">On</button></div>', { aria: 'Keep the screen on' }) : '') +
      stRow('season', 'Seasonal celebrations', stSeason(), '<div id="kb-seasonal-settings"></div>') +
      stRow('device', 'How this device is used', DEVICE_SAY[mode] ? DEVICE_SAY[mode][0] : 'Not chosen yet', deviceBody, { aria: 'This device' }) +
      screenSecRow(mode, who, changeDevice) + lockPingsRow('phone') +
      stRow('install', 'Install the app', isStandalone() || installedNow ? 'Installed' : 'Not installed', installHTML(), { aria: 'Install the app' }) +
      (adm ? stRow('practice', 'Practice mode', settings.practice ? 'On' : 'Off', '<p class="hint">For trying the book out or showing someone how it works. Lines written here while it is on are marked as practice: the book does not learn from them and the wastage summary leaves them out. A strip on the prep pages says it is on.</p>' +
        '<div class="chips" role="group" aria-label="Practice on this device"><button type="button" class="chip" data-act="setpractice" data-val="0" data-k="setpractice:0" aria-pressed="' + !settings.practice + '">Off</button><button type="button" class="chip" data-act="setpractice" data-val="1" data-k="setpractice:1" aria-pressed="' + !!settings.practice + '">On</button></div>', { aria: 'Practice on this device' }) +
        stRow('ticks', 'Ticked recipe steps', nTicks ? plural(nTicks, 'step', 'steps') + ' ticked' : 'None ticked', '<p class="hint">' + esc(plural(nTicks, 'step is', 'steps are')) + ' ticked. Ticks clear when you close the page.</p>' +
        '<div class="btn-row"><button type="button" class="btn" data-act="clearticks" data-k="clearticks">Clear all ticks</button></div>', { aria: 'Ticked steps' }) : '') +
      // moved from the admin Tools tab (3 Nov 2026): the verified admin only, with the same second tap
      (m.tab ? stRow('kpin', 'Kitchen PIN on this device', 'Saved', '<p class="hint">Signs you out, forgets the kitchen PIN on this device only and asks for one again. Staff phones pick up a new PIN by themselves once the owner switches the old one off.</p>' +
        '<div class="btn-row"><button type="button" class="btn" data-act="stkpin">Use a different kitchen PIN on this device</button></div>') : '');
    /* Notifications: for chefs, the cut-off pushes on this phone. No ping sound here: one sound for the whole kitchen,
       set only by the head chef in the admin panel, and no sound in Settings (head chef, 3 Nov 2026, docs/ping-sound.md). */
    var pu = who && P.push ? P.push() : {};
    var alerts = lockPingsRow('alerts') + (pu.show ? stRow('push', 'Cut-off pushes on this phone', pu.on ? 'On' : 'Off', '<p class="hint">A push on this phone when a supplier\'s reminder starts and an hour before its cut-off, even with the book closed. Only for suppliers nobody has ticked off yet. Also on the order list.</p>' +
        '<div class="btn-row"><button type="button" class="btn' + (pu.on ? '' : ' dark') + '" data-act="stpush" data-val="' + (pu.on ? '0' : '1') + '"' + (pu.busy ? ' disabled' : '') + '>' + (pu.on ? 'Turn pushes off' : 'Turn pushes on') + '</button></div>' +
        (pu.msg ? '<p class="hint" role="status">' + esc(pu.msg) + '</p>' : '')) : '');
    // Team (sous chefs, not on the head chef's own device): Manage staff, and what the head chef set, read only
    var k = who && P.kitchenInfo ? P.kitchenInfo() : null;
    var team = m.chef && !m.tab ? stRow('staff', 'Manage staff', k ? plural(k.people, 'person', 'people') : '', '', { act: 'ststaff' }) +
      stRow('setby', 'Set by the head chef', '', k ? '<dl class="st-kv">' + [['Pages staff see', stList(k.shown)], ['Kitchen sections', stList(k.secs)], ['Sous chefs read Kitchen mail', k.sousMail ? 'On' : 'Off'], ['Order deadlines', plural(k.cuts, 'supplier', 'suppliers')]].map(function (x) {
        return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl><p class="hint">Only the head chef changes these.</p>' : '<p class="hint">The kitchen\'s settings are not in yet.</p>') : '';
    var kitchen = m.tab ? stKitchen(k) : '';
    // About and help
    var about = stRow('version', 'Version', 'Not checked yet', '<p class="hint st-vnote"></p><div class="btn-row"><button type="button" class="btn" data-act="updcheck" data-k="updcheck">Check for an update</button></div><p class="hint st-umsg" role="status"></p>') +
      stBackupRow() +
      stRow('qr', 'Open on another phone', 'QR code', '<div class="qr-row"><img class="qr-img" src="qr.svg" width="180" height="180" alt="QR code that opens the Kitchen Book">' +
        '<div><p class="hint">Scan with a phone camera to open the Kitchen Book on that phone, then add it to the home screen so it is one tap away.</p><p class="qr-url">kuschikuschbert.github.io/leichhardt-kitchen</p>' +
        '<div class="btn-row"><a class="btn" href="qr-sign.pdf" target="_blank" rel="noopener">Print the A4 sign</a><a class="btn" href="qr.png" download="Leichhardt Kitchen Book QR.png">Download the QR code</a></div></div></div>', { cls: 'st-qr', aria: 'Open on a phone' }) +
      stRow('bookings', 'Bookings on your computer', 'For Edge or Chrome', bookingsHTML()) +
      stRow('book', 'The recipe book', plural(D.recipes.length, 'recipe', 'recipes'), '<p class="saved">' + esc(plural(D.recipes.length, 'recipe', 'recipes')) + ', updated ' + esc(D.updated) + '.</p>', { aria: 'About' }) +
      stRow('where', 'Where settings are saved', '', '<dl class="st-kv"><div><dt>This phone</dt><dd>Saved here only</dd></div><div><dt>You</dt><dd>Any phone you sign in on</dd></div><div><dt>The kitchen</dt><dd>Every phone, set by the head chef</dd></div></dl>');
    return '<div class="page">' + '<main id="main" class="settings st"><div class="st-head">' +
      '<h2 tabindex="-1" id="rtitle">Settings</h2><a class="btn dark" href="#/" data-act="done">Done</a></div>' + stCard() +
      (m.tab ? '<div class="st-find"><label class="visually-hidden" for="st-find">Find a setting</label>' + findWrap('<input id="st-find" type="search" class="search" autocomplete="off" placeholder="Sound, PIN, sections..." value="' + esc(stFind) + '">') + '<p class="hint st-none" role="status" hidden></p></div>' : '') +
      stGroup('you', 'You', 'Follows you to any phone you sign in on.', you) +
      stGroup('phone', 'This phone', 'Saved on this phone or tablet only.', phone) +
      stGroup('alerts', 'Notifications', 'What this phone does when something needs you.', alerts) +
      stGroup('team', 'Team', 'What a sous chef looks after.', team) +
      stGroup('kitchen', 'Kitchen setup', 'Settings shared across this kitchen.', kitchen) +
      stGroup('about', 'About and help', 'The book itself.', about) + '</main>' + footer() + '</div>';
  }

  /* ---------- routing and drawing ---------- */
  // a part with a stray % cannot be decoded: it stays as typed, so it matches nothing and the page is not found
  function routePart(v) { try { return decodeURIComponent(v); } catch (e) { return v; } }
  function parseRoute(hash) {
    var parts = (hash == null ? location.hash : hash).replace(/^#\/?/, '').split('/').filter(Boolean).map(routePart);
    if (parts[0] === 'suppliers') {
      var valid = function (v) { return /^[a-zA-Z0-9_-]{1,80}$/.test(v || '') ? v : ''; };
      if (parts[1] === 'upload' && (parts[2] === 'sales' || parts[2] === 'catalogue' || parts[2] === 'portion')) {
        var start = parts[3] || '', end = parts[4] || '', clock = window.LK_TIME;
        var period = /^\d{4}-\d{2}-\d{2}$/.test(start) && /^\d{4}-\d{2}-\d{2}$/.test(end) &&
          clock.day(clock.at(start)) === start && clock.day(clock.at(start) + 6 * 86400000) === end;
        return { name: 'suppliers', stack: [], sid: '', mode: parts[2] === 'catalogue' ? 'manage' : 'order',
          upload: parts[2], start: period ? start : '', end: period ? end : '' };
      }
      if (parts[1] === 'cutoff') return { name: 'suppliers', stack: [], sid: '', mode: 'order', cutoffId: valid(parts[2]), cutoffDay: /^\d{4}-\d{2}-\d{2}$/.test(parts[3] || '') ? parts[3] : '' };
      return { name: 'suppliers', stack: [], sid: parts[1] === 'manage' ? '' : valid(parts[1]), mode: parts[1] === 'manage' || parts[2] === 'manage' ? 'manage' : 'order', cutoffId: '', cutoffDay: '' };
    }
    if (parts[0] === 'deliveries') return { name: 'deliveries', stack: [] };
    if (parts[0] === 'covers') return { name: 'covers', stack: [] };
    if (parts[0] === 'order-names') return { name: 'order-names', stack: [] };
    if (parts[0] === 'cooling') return { name: 'prep', stack: [], cooling: true };
    if (parts[0] === 'night-close') return {name:'night-close', stack:[]};
    if (parts[0] === 'cleaning') return { name: 'cleaning', stack: [] };
    if (parts[0] === 'settings') return { name: 'settings', stack: [] };
    if (parts[0] === 'prep' || parts[0] === 'admin' || parts[0] === 'chef' || parts[0] === 'orders' || parts[0] === 'waste' || parts[0] === 'transfers' || parts[0] === 'minutes' || parts[0] === 'mail' || parts[0] === 'drinks' || parts[0] === 'todo' || parts[0] === 'team') return { name: parts[0], stack: [] };
    if (parts[0] === 'guides') return { name: 'guides', stack: [], gid: parts[1] || '' };
    if (parts[0] === 'manage') return { name: 'manage', stack: [], sub: parts.slice(1) };
    if (parts[0] === 'fn') return { name: 'fn', stack: [], fid: parts[1] || '' };
    if (parts[0] === 'functions') return { name: 'functions', stack: [], sub: parts.slice(1) };
    if (parts[0] === 'r') {
      var stack = parts.slice(1).filter(function (id) { return byId[id]; });
      if (stack.length) return { name: 'recipe', stack: stack };
    }
    if (parts[0] === 'recipes') return { name: 'home', stack: [] };
    return { name: 'landing', stack: [] };
  }
  // the page an address opens, by its first word, for the error log: '' is Home, 'other' an address that is no page
  function pageWord(hash) {
    var first = routePart(hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean)[0] || '');
    return !first || first === 'r' || parseRoute('#/' + first).name !== 'landing' ? first : 'other';
  }
  if (window.LK_ERR && window.LK_ERR.setPages) window.LK_ERR.setPages(pageWord);
  /* Recipe cards opened, counted on this phone (no names). The prep book sends the counts once someone is signed in. */
  function noteView(id) {
    if (!id) return;
    var v = readJSON(LS, 'lk.views') || {};
    v[id] = (v[id] || 0) + 1;
    writeJSON(LS, 'lk.views', v);
  }
  // the pages drawn by js/prep.js (Firebase): prep book, orders, wastage, minutes, guides, kitchen mail and the admin panel
  var PREP_PAGES = { prep: 1, admin: 1, chef: 1, orders: 1, waste: 1, transfers: 1, minutes: 1, guides: 1, mail: 1, drinks: 1, todo: 1, team: 1 };
  /* Return only through pages opened in this run of the book. The browser keeps an opaque entry key; destinations
     and scroll positions stay in memory. A direct link or a reload starts a new trail with a fixed local fallback.
     Sheets own their same-address history entries (lkOv), so this never stamps or consumes one of those. */
  var navPages = {}, navHere = '', navSeq = 0, navRun = Math.random().toString(36).slice(2), navBack = '', navBackTimer = null, navBackTarget = '', navBackPath = null;
  function navVisit() {
    var hash = location.hash || '#/', state = history.state || {}, known = navPages[state.lkPage];
    if (known && known.hash === hash) {
      var returning = navHere !== state.lkPage;
      if (returning && navPages[navHere]) navPages[navHere].y = window.scrollY;
      navHere = state.lkPage; return returning ? known : null;
    }
    if (navHere && navPages[navHere].hash === hash) return null;
    if (navHere) navPages[navHere].y = window.scrollY;
    var key = navRun + ':' + (++navSeq), next = {};
    Object.keys(state).forEach(function (k) { next[k] = state[k]; }); next.lkPage = key;
    navPages[key] = { hash: hash, prev: navHere, y: 0 }; navHere = key;
    try { history.replaceState(next, '', location.href); } catch (e) {}
    return null;
  }
  function backFallback(route) {
    if (route.name === 'recipe') return route.stack.length > 1 ? '#/r/' + route.stack.slice(0, -1).map(encodeURIComponent).join('/') : '#/recipes';
    if (route.name === 'manage' && route.sub.length) return '#/manage';
    if (route.name === 'functions') return '#/fn';
    if (route.name === 'guides' && route.gid) return '#/guides';
    if (route.name === 'order-names') return '#/orders';
    if (route.name === 'fn' && route.fid) return '#/fn';
    if (route.name === 'suppliers') {
      if (route.cutoffId) return '#/orders';
      if (route.mode === 'manage') return '#/suppliers' + (route.sid ? '/' + encodeURIComponent(route.sid) : '');
      if (route.sid) return '#/suppliers';
    }
    return '#/';
  }
  function backTitle(hash) {
    var r = parseRoute(hash), names = { landing: 'Kitchen Book', covers: 'booked covers', home: 'recipes', prep: 'prep list', orders: 'order list', waste: 'wastage', transfers: 'transfers', minutes: 'meeting minutes', mail: 'kitchen mail', drinks: 'drinks run', todo: 'Chef to-do', admin: 'admin panel', chef: 'chef panel', settings: 'Settings', guides: 'guides', fn: 'Functions and events', functions: 'Drafts and past functions', manage: 'Recipes & drawings', suppliers: 'Supplier order', deliveries: 'Delivery received', cleaning: 'cleaning', 'order-names': 'Names staff see' };
    if (r.name === 'recipe') return 'recipe';
    return names[r.name] || 'Kitchen Book';
  }
  function localBack() {
    var r = parseRoute();
    return r.name === 'suppliers' ? window.LK_SUP : r.name === 'manage' ? window.LK_MG : r.name === 'functions' ? window.LK_FE : r.name === 'cleaning' ? window.LK_CLEANING : PREP_PAGES[r.name] ? window.LK_PREP : null;
  }
  function backInfo() {
    var local = localBack(), label = local && local.backLabel && local.backLabel(), here = navPages[navHere], prev = here && navPages[here.prev], to = prev ? prev.hash : backFallback(parseRoute());
    return { label: label || 'Back to ' + backTitle(to), disabled: !!navBack || !!(local && local.backDisabled && local.backDisabled()), to: to, prev: !!prev };
  }
  function pageBack() {
    var info = backInfo();
    return '<button type="button" class="wtop-back" data-act="back" aria-label="' + esc(info.label) + '" title="' + esc(info.label) + '"' + (info.disabled ? ' disabled' : '') + '>' + ICON.left + '</button>';
  }
  function backSync() {
    var el = app.querySelector('.wtop-back'); if (!el) return;
    var info = backInfo(), local = localBack(), desc = local && local.backDescription && local.backDescription();
    el.setAttribute('aria-label', info.label); el.title = info.label;
    el.disabled = info.disabled;
    if (desc && document.getElementById(desc)) el.setAttribute('aria-describedby', desc); else el.removeAttribute('aria-describedby');
  }
  function goBack() {
    if (navBack) return;
    var local = localBack();
    if (local && local.back && local.back()) { backSync(); return; }
    var info = backInfo();
    if (info.disabled) return;
    if (info.prev) historyReturn(); else replaceReturn(info.to);
  }
  function historyReturn(target, path) {
    navBackTarget = target || ''; navBackPath = path || null;
    navBack = navHere; backSync(); history.back();
    clearTimeout(navBackTimer); navBackTimer = setTimeout(function () { navBack = ''; navBackTarget = ''; navBackPath = null; render(); }, 1200);
  }
  // Reuse the nearest parent entry, including before a duplicated editor. Only known keys on that path may be
  // skipped. A parent not yet visited replaces the child entry, so the next Back cannot reopen that child.
  function parentReturn(hash) {
    if (navBack || typeof hash !== 'string' || hash.indexOf('#/') !== 0) return;
    var key = navHere, path = {};
    while (key && navPages[key] && !path[key]) {
      path[key] = true;
      var prev = navPages[key].prev;
      if (prev && navPages[prev] && navPages[prev].hash === hash) { path[prev] = true; historyReturn(prev, path); return; }
      key = prev;
    }
    replaceReturn(hash);
  }
  function replaceReturn(hash) {
    var here = navPages[navHere];
    if (here) { here.hash = hash; here.y = 0; }
    try { history.replaceState(history.state || {}, '', hash); }
    catch (e) { location.replace(hash); return; }
    render();
  }
  window.addEventListener('popstate', function () {
    if (!navBack) return;
    if (navBackTarget) {
      var entry = history.state && history.state.lkPage, target = navBackTarget;
      if (entry !== target && navBackPath && navBackPath[entry] && navPages[entry] && navPages[entry].hash === location.hash) {
        setTimeout(function () { if (navBackTarget === target && history.state && history.state.lkPage === entry) history.back(); }, 0);
      } else { navBack = ''; navBackTarget = ''; navBackPath = null; clearTimeout(navBackTimer); backSync(); }
      return;
    }
    // A link from a sheet can leave its duplicate same-address entry behind. It is the same page, so keep going
    // to the named destination. Only this explicit page Back does that; the phone's Back still closes one sheet.
    var key = navBack;
    if (history.state && history.state.lkPage === key && navPages[key] && location.hash === navPages[key].hash) {
      setTimeout(function () { if (navBack === key && history.state && history.state.lkPage === key) history.back(); }, 0);
    } else { navBack = ''; clearTimeout(navBackTimer); backSync(); }
  });
  window.addEventListener('lk-nav', backSync);
  window.addEventListener('lk-back', backSync);
  var warmed = false;
  var lastHash = null, lastRoute = '', homeY = 0, docketArrived = false;
  window.addEventListener('scroll', function () { if (lastRoute === 'home') homeY = window.scrollY; }, { passive: true });
  // The shelves and tile groups off screen are not drawn until they scroll near (content-visibility in app.css), so
  // their height is a guess and an old scroll position can land on the wrong shelf. Coming back, the recipe that was
  // opened is put back at the same height on the screen instead (homeAt), and homeY is only the fallback.
  var homeAt = null;
  document.addEventListener('click', function (e) {
    var a = lastRoute === 'home' && e.target.closest && e.target.closest('a[href^="#/r/"]');
    // a recipe can sit on more than one shelf: keep which one was tapped
    if (a) homeAt = { href: a.getAttribute('href'), n: Array.prototype.indexOf.call(app.querySelectorAll('a[href="' + a.getAttribute('href') + '"]'), a), top: a.getBoundingClientRect().top };
  }, true);
  function backHome() {
    var a = homeAt && app.querySelectorAll('a[href="' + homeAt.href + '"]')[homeAt.n];
    if (!a) { window.scrollTo(0, homeY); return; }
    // The compact filters take their final height once the shared controls replace the source chips.
    var browse = app.querySelector('.rx-browse');
    if (browse && window.LK_UX) window.LK_UX.enhance(browse);
    // a plate in a group not drawn yet has no true position: draw every group once (as before this change), place the
    // plate, then go back to drawing only what is near; each group keeps the height it was drawn at, so nothing jumps
    app.classList.add('cv-all');
    window.scrollTo(0, a.getBoundingClientRect().top + window.scrollY - homeAt.top);
    a.focus({ preventScroll: true });
    requestAnimationFrame(function () { requestAnimationFrame(function () { app.classList.remove('cv-all'); }); });
  }
  window.addEventListener('lk-night-render', render);
  window.addEventListener('lk-access', function () { tabReturns = null; whoMenuClose(false, true); render(); });
  function render() {
    if (navBackTarget && (!history.state || history.state.lkPage !== navBackTarget)) return;
    var returning = navVisit();
    var route = parseRoute();
    var night = window.LK_NIGHT;
    // Night close or a form that throws never leaves a blank page behind a lock or after a hand-over: the lock card or
    // the names still come (24 Dec 2026). The lock itself is asked, not the page: Admin and Settings are never "locked" below
    var atLock = !!(window.LK_PREP && window.LK_PREP.workLock()), noOne = !!(window.LK_PREP && !window.LK_PREP.state.who);
    // A form that throws as its page closes does not stop the next page either (always), and its own words stay out of the log
    var guarded = function (form, step, always) {
      try { return step(); } catch (e) {
        if (!atLock && !noOne && !always) throw e;
        if (window.LK_ERR) window.LK_ERR.event(atLock ? 'Open form not closed at a lock' : 'Open form not put away', form);
      }
    };
    if (night && guarded('Night close', function () { return night.guard(route.name); })) return;
    if (route.name !== 'landing') homeWelcomeKey = '';
    var changed = location.hash !== lastHash;
    if (changed) {
      ui.pick = null;
      if (location.hash === '#/settings/screen-section') { stFind = ''; stOpen.screensec = true; }
    }
    var keepHeading = document.activeElement && document.activeElement.id === 'rtitle';
    var keep = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-k');
    var view = settings.view || 'pass';
    var locked = route.name !== 'landing' && route.name !== 'home' && route.name !== 'recipe' && route.name !== 'settings' && route.name !== 'admin' && window.LK_PREP && !window.LK_PREP.routeAccess(route.name);
    atLock = atLock || locked;
    var html;
    // opening Recipes (not coming back from a recipe, which needs every plate for backHome()): the first screen now
    restStop();
    homeFew = changed && route.name === 'home' && lastRoute !== 'recipe';
    if (locked) html = viewPrep();
    else if (route.name === 'night-close') html = '<div class="page"><main id="main"><section id="night-guide"></section></main></div>';
    else if (route.name === 'landing') html = viewLanding();
    else if (route.name === 'settings') html = viewSettings();
    else if (PREP_PAGES[route.name]) html = viewPrep();
    else if (route.name === 'manage') html = viewManage();
    else if (route.name === 'suppliers') html = viewSuppliers();
    else if (route.name === 'deliveries') html = viewDeliveries();
    else if (route.name === 'covers') html = window.LK_BOOKED ? window.LK_BOOKED.page() : viewLanding();
    else if (route.name === 'order-names') html = viewOrderNames();
    else if (route.name === 'cleaning') html = viewCleaning();
    else if (route.name === 'fn') html = viewFn(route);
    else if (route.name === 'functions') html = viewFunctions();
    else if (view === 'pass') html = viewPass(route);
    else html = viewTiles(route);
    // Swipeable chip rows keep their place when the page redraws (for example after tapping a chip at the far end).
    var rowsAt = Array.prototype.map.call(app.querySelectorAll('.chips.scroll'), function (el) { return el.scrollLeft; });
    if (!locked && night && night.restricted()) {
      html = '<header class="wtop"><div class="wtop-start"><span class="wtop-brand">' + LOGO_MARK + ' Kitchen Book</span></div><button class="btn" data-night-action="lock">' + esc(window.LK_PREP.whoName()) + ' · Change cook</button></header>' + night.tripBar() + html;
    } else if (route.name !== 'landing') {
      html = topBar() + (night ? night.tripBar() : '') + fnBand() + html + tabBar();
    }
    homeFew = false;
    pageSwipeReset(false); pageSwipeClearMotion();
    app.innerHTML = html;
    if (pageSwipeArrival) {
      var arrival = pageSwipeArrival; pageSwipeArrival = null;
      if (arrival.hash === location.hash) pageSwipeSettle(app.querySelector('.page'), arrival.direction * (arrival.px || 36));
    }
    pageFadePaint();
    paintCooling();
    if (homeRest) restDraw();
    if (route.name === 'landing' && !docketArrived) {
      docketArrived = true;
      var dockets = app.querySelector('.dockets, .hm'); if (dockets) dockets.classList.add('ink-docket-arrive');
    }
    paintRecipeStatus();
    if (route.name === 'settings') stVersionPaint();
    if (route.cooling && window.LK_PREP && window.LK_PREP.coolingRoute) window.LK_PREP.coolingRoute();
    if (!changed) Array.prototype.forEach.call(app.querySelectorAll('.chips.scroll'), function (el, i) { if (rowsAt[i]) el.scrollLeft = rowsAt[i]; });
    fitPins();
    var close = function (form, editor) { guarded(form, function () { editor.unmount(); }, true); };
    if (!locked && route.name === 'manage') mountManage(route); else if (window.LK_MG) close('Recipes', window.LK_MG);
    if (!locked && route.name === 'deliveries') mountDeliveries(); else if (window.LK_DELIVERY) close('Delivery', window.LK_DELIVERY);
    if (!locked && (route.name === 'landing' || route.name === 'covers') && window.LK_BOOKED) window.LK_BOOKED.open();
    if (!locked && route.name === 'order-names') mountOrderNames(); else if (window.LK_ORDER_NAMES) close('Order names', window.LK_ORDER_NAMES);
    if (!locked && route.name === 'cleaning') mountCleaning(); else if (window.LK_CLEANING && (locked || route.name !== 'night-close')) close('Cleaning', window.LK_CLEANING);
    if (!locked && route.name === 'suppliers') mountSuppliers(route); else if (window.LK_SUP) close('Suppliers', window.LK_SUP);
    if (!locked && route.name === 'functions') mountFunctions(route); else if (window.LK_FE) close('Functions', window.LK_FE);
    if ((locked || PREP_PAGES[route.name]) && window.LK_PREP) window.LK_PREP.mount(route.name, document.getElementById('prep-root'), route.gid);
    // On any other page, connect to the prep book in the background so Prep, Orders and Wastage open straight away.
    else if (window.LK_PREP && window.LK_PREP.warm && !warmed) { warmed = true; setTimeout(function () { window.LK_PREP.warm(); }, 900); }
    if (night) guarded('Night close', function () { night.mount(route.name, loadCleaning); });
    backSync();
    mascotSync();
    foolsSync(); seasonSync(); cheerSync();
    koSync();   // Keep screen on: holds on a recipe page when chosen, lets go everywhere else and while this device is locked
    var r = route.stack.length ? byId[route.stack[route.stack.length - 1]] : null;
    document.title = (r ? r.name + ' · ' : (route.name === 'night-close' ? 'Night close · ' : route.name === 'settings' ? 'Settings · ' : route.name === 'prep' ? 'Prep list · ' : route.name === 'orders' ? 'Order list · ' : route.name === 'waste' ? 'Wastage · ' : route.name === 'transfers' ? 'Transfers · ' : route.name === 'minutes' ? 'Meeting minutes · ' : route.name === 'mail' ? 'Kitchen mail · ' : route.name === 'drinks' ? 'Drinks run · ' : route.name === 'todo' ? 'Chef to-do · ' : route.name === 'team' ? 'Today\'s team · ' : route.name === 'covers' ? 'Booked covers · ' : route.name === 'order-names' ? 'Names staff see · ' : route.name === 'suppliers' ? 'Supplier order · ' : route.name === 'manage' ? 'Recipes & drawings · ' : route.name === 'fn' ? 'Functions and events · ' : route.name === 'functions' ? 'Functions · ' : route.name === 'cleaning' ? 'Cleaning · ' : route.name === 'guides' ? 'Guides · ' : route.name === 'landing' ? '' : route.name === 'home' ? 'Recipes · ' : route.name === 'admin' ? 'Admin panel · ' : route.name === 'chef' ? 'Chef panel · ' : '')) + 'Leichhardt Kitchen Book';
    var prevRoute = lastRoute; lastRoute = route.name;
    if (changed && route.name === 'recipe') noteView(route.stack[route.stack.length - 1]);
    // opening the recipes checks for the head chef's recipe changes when the last check is 30 minutes old (one read)
    if (changed && (route.name === 'home' || route.name === 'recipe') && window.LK_PREP && window.LK_PREP.rxCheck) window.LK_PREP.rxCheck();
    if (changed) {
      lastHash = location.hash;
      // Coming back to the recipe list from a recipe puts you where you were.
      if (route.name === 'home' && prevRoute === 'recipe') backHome(); else { if (route.name !== 'recipe') homeAt = null; window.scrollTo(0, 0); }
      // the heading takes focus on a new page, unless a PIN box took it (the PIN screens open the keyboard by themselves)
      var title = document.getElementById('rtitle'), ae = document.activeElement;
      if (title && route.name !== 'home' && !(ae && ae.classList && ae.classList.contains('pin-auto'))) title.focus({ preventScroll: true });
      if (returning && route.name !== 'home') window.scrollTo(0, returning.y);
      else if (location.hash === '#/settings/screen-section') {
        var screenHeading = document.getElementById('st-h-screensec');
        if (screenHeading) { screenHeading.focus(); screenHeading.scrollIntoView({ block: 'center' }); }
      }
    } else if (keep) {
      var el = app.querySelector('[data-k="' + keep + '"]');
      if (el) {
        el.focus({ preventScroll: true });
        if (keep === 'find') { var v = el.value; el.setSelectionRange(v.length, v.length); }
      }
    } else if (keepHeading) { var nextTitle = document.getElementById('rtitle'); if (nextTitle) nextTitle.focus({ preventScroll: true }); }
  }

  // Pin labels stay off the food. Each plate drawing is painted to a small canvas to find where the food is,
  // then every label goes to the nearest free spot (not over food, other labels or other pins) with a thin
  // leader line back to its pin. Until the drawing has been read, the middle of the plate counts as food.
  var maskCache = {};
  function foodMask(stage, cb) {
    var svg = stage.querySelector('svg.art');
    if (!svg) return cb(null);
    var box = svg.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height);
    var key = (stage.getAttribute('data-rid') || '') + ':' + w;
    if (maskCache[key]) return cb(maskCache[key]);
    try {
      var c = svg.cloneNode(true);
      // a drawing made in the book marks its servingware (data-surf): that part is left out and every drawn pixel left is food
      var surf = c.querySelector('[data-surf]'), any = !!surf;
      if (surf) surf.parentNode.removeChild(surf);
      c.setAttribute('width', w); c.setAttribute('height', h); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      var img = new Image();
      img.onload = function () {
        try {
          var sc = 3, cw = Math.max(1, Math.round(w / sc)), ch = Math.max(1, Math.round(h / sc));
          var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
          var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, cw, ch);
          var d = cx.getImageData(0, 0, cw, ch).data, W1 = cw + 1, integ = new Int32Array(W1 * (ch + 1));
          for (var y = 0; y < ch; y++) {
            var row = 0;
            for (var x = 0; x < cw; x++) {
              var i = (y * cw + x) * 4, f = 0;
              if (d[i + 3] > 128) {
                var r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
                var sat = mx ? (mx - mn) / mx : 0, lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
                f = any || sat >= 0.14 || lum < 0.7 ? 1 : 0;   // plate, rim and shadow are pale greys; food is not
              }
              row += f;
              integ[(y + 1) * W1 + x + 1] = integ[y * W1 + x + 1] + row;
            }
          }
          var m = { s: sc, cw: cw, ch: ch, integ: integ };
          maskCache[key] = m; cb(m);
        } catch (e) { cb(null); }
      };
      img.onerror = function () { cb(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
    } catch (e) { cb(null); }
  }
  function maskFrac(m, x0, y0, x1, y1) {
    var s = m.s, a = Math.max(0, Math.floor(x0 / s)), b = Math.max(0, Math.floor(y0 / s)), c = Math.min(m.cw, Math.ceil(x1 / s)), d = Math.min(m.ch, Math.ceil(y1 / s));
    if (c <= a || d <= b) return 0;
    var W1 = m.cw + 1, n = m.integ[d * W1 + c] - m.integ[b * W1 + c] - m.integ[d * W1 + a] + m.integ[b * W1 + a];
    return n / ((c - a) * (d - b));
  }
  function overlapArea(a, b) {
    var w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function layoutStage(stage, m) {
    var pins = Array.prototype.slice.call(stage.querySelectorAll('.pin'));
    if (!pins.length) return;
    var hints = pins.map(function (p) { return p.classList.contains('left'); });
    stage.classList.add('laid');
    stage.classList.toggle('dense', pins.length > 8);   // boards and platters: smaller labels
    var sr = stage.getBoundingClientRect(), svg = stage.querySelector('svg.art'), ar = svg ? svg.getBoundingClientRect() : sr;
    var ox = ar.left - sr.left, oy = ar.top - sr.top, W = sr.width, H = sr.height;
    var items = pins.map(function (p, k) {
      p.classList.remove('left', 'wrap');
      var rr = p.querySelector('.ring').getBoundingClientRect();
      return { p: p, lab: p.querySelector('.plabel'), wasLeft: hints[k], cx: rr.left + rr.width / 2 - sr.left, cy: rr.top + rr.height / 2 - sr.top, w: 0, h: 0 };
    });
    function food(x0, y0, x1, y1) {
      if (m) return maskFrac(m, x0 - ox, y0 - oy, x1 - ox, y1 - oy);
      return overlapArea([x0, y0, x1, y1], [W * 0.25, H * 0.25, W * 0.75, H * 0.75]) / ((x1 - x0) * (y1 - y0));
    }
    function arrange(wrapped) {
      items.forEach(function (it) { it.lab.classList.toggle('wrapl', wrapped); it.w = it.lab.offsetWidth; it.h = it.lab.offsetHeight; it.box = null; });
      var order = items.slice().sort(function (a, b) { return b.w * b.h - a.w * a.h; }), total = 0, step = 6;
      order.forEach(function (it) {
        var cands = [];
        for (var y = 2; y <= H - it.h - 2; y += step) {
          for (var x = 2; x <= W - it.w - 2; x += step) {
            var box = [x, y, x + it.w, y + it.h], pen = 0;
            items.forEach(function (o) {
              var rad = o === it ? 25 : 22, ring = [o.cx - rad, o.cy - rad, o.cx + rad, o.cy + rad];
              if (overlapArea(box, ring) > 0) pen += 40;
              if (o !== it && o.box && overlapArea([box[0] - 3, box[1] - 3, box[2] + 3, box[3] + 3], o.box) > 0) pen += 30;
            });
            var dx = Math.max(box[0] - it.cx, 0, it.cx - box[2]), dy = Math.max(box[1] - it.cy, 0, it.cy - box[3]);
            var sc = pen + food(box[0], box[1], box[2], box[3]) * 6 + Math.sqrt(dx * dx + dy * dy) / W * 4 + (((x + it.w / 2 < it.cx) !== it.wasLeft) ? 0.3 : 0);
            cands.push({ box: box, sc: sc, pen: pen });
          }
        }
        cands.sort(function (a, b) { return a.sc - b.sc; });
        // among the best spots, prefer one whose leader line does not cross another label or pin
        var best = null, bs = 1e9, bp = 0;
        cands.slice(0, 30).forEach(function (cd) {
          var bx = cd.box, px = Math.min(Math.max(it.cx, bx[0]), bx[2]), py = Math.min(Math.max(it.cy, bx[1]), bx[3]), cross = 0;
          for (var t = 0.2; t < 1; t += 0.2) {
            var qx = it.cx + (px - it.cx) * t, qy = it.cy + (py - it.cy) * t;
            items.forEach(function (o) {
              if (o === it) return;
              if (o.box && qx > o.box[0] - 2 && qx < o.box[2] + 2 && qy > o.box[1] - 2 && qy < o.box[3] + 2) cross += 1;
              if (Math.abs(qx - o.cx) < 22 && Math.abs(qy - o.cy) < 22) cross += 0.5;
            });
          }
          var tot = cd.sc + cross * 0.6;
          if (tot < bs) { bs = tot; best = cd.box; bp = cd.pen; }
        });
        if (!best) best = [2, 2, 2 + it.w, 2 + it.h];
        it.box = best; total += bp;
      });
      return total;
    }
    var t1 = arrange(false);
    if (t1 > 0) {
      var keep = items.map(function (it) { return it.box; });
      var t2 = arrange(true);
      if (t2 >= t1) { items.forEach(function (it, i) { it.lab.classList.remove('wrapl'); it.box = keep[i]; }); }
    }
    items.forEach(function (it) {
      var bx = it.box[0], by = it.box[1];
      it.lab.style.left = (bx - (it.cx - 22)) + 'px';
      it.lab.style.top = (by - (it.cy - 22)) + 'px';
      var lead = it.p.querySelector('.lead');
      if (!lead) { lead = document.createElement('span'); lead.className = 'lead'; lead.setAttribute('aria-hidden', 'true'); it.p.insertBefore(lead, it.p.firstChild); }
      var px = Math.min(Math.max(it.cx, bx), it.box[2]), py = Math.min(Math.max(it.cy, by), it.box[3]);
      var dist = Math.sqrt((px - it.cx) * (px - it.cx) + (py - it.cy) * (py - it.cy));
      if (dist > 26) {
        lead.style.display = 'block'; lead.style.width = dist + 'px';
        lead.style.transform = 'rotate(' + Math.atan2(py - it.cy, px - it.cx) + 'rad)';
      } else lead.style.display = 'none';
    });
  }
  function fitPins() {
    Array.prototype.forEach.call(app.querySelectorAll('.stage'), function (stage) {
      layoutStage(stage, null);
      foodMask(stage, function (m) { if (m && document.body.contains(stage)) layoutStage(stage, m); });
    });
  }
  // once per frame at most: a tablet turned on a recipe fires many resizes, and each fit redraws the food masks (22 Oct 2026)
  var pinFrame = 0;
  window.addEventListener('resize', function () { if (pinFrame) return; pinFrame = requestAnimationFrame(function () { pinFrame = 0; fitPins(); }); });

  // Search redraws only the results, so typing stays fast and the keyboard stays open.
  var timer = null;
  function updateResults() {
    restStop();   // every group is drawn again here, with the search and chips as they are now
    var route = parseRoute(), view = settings.view || 'pass';
    var box, count = document.getElementById('count');
    if (view === 'tiles' && (box = document.getElementById('results'))) { box.innerHTML = tilesHTML(); if (count) count.textContent = countText(); }
    else if (view === 'pass' && (box = document.getElementById('shelves'))) { box.innerHTML = shelvesHTML(); if (count) count.textContent = passCount(); }
    if (count) { count.classList.toggle('is-on', / of /.test(count.textContent)); if (count.parentNode) count.parentNode.classList.toggle('is-on', / of /.test(count.textContent)); }
  }

  /* A search that finds no recipe at all is queued on this phone (prefixes typed on the way are dropped).
     The prep book sends the queue once someone is signed in, so the admin panel can show which cards people look for. */
  var missTimer = null;
  function kitchenNow() { try { return LS.getItem('lk.prep.pin') || ''; } catch (e) { return ''; } }
  function noteMiss(kitchen) {   // the kitchen it was typed in: a search is never kept for the next one
    var s = q();
    if (kitchen !== kitchenNow() || s.length < 3 || D.recipes.some(function (r) { return matches(r.id); }) || guideHits().length) return;
    var l = readJSON(LS, 'lk.miss') || [];
    var t = window.LK_TIME.now();
    l = l.filter(function (m) { return !(t - m.at < 120000 && (s.indexOf(m.q) === 0 || m.q.indexOf(s) === 0)); });
    l.push({ q: s.slice(0, 60), at: t });
    writeJSON(LS, 'lk.miss', l.slice(-40));
  }
  // Enter (the Search key) drops the phone keyboard so the results can be seen
  app.addEventListener('keydown', function (e) { if (e.target.id === 'find' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
  app.addEventListener('input', function (e) {
    tabReturns = null;
    if (e.target.id === 'st-find') { stFind = e.target.value; stFilter(); return; }
    if (e.target.id !== 'find') return;
    ui.query = e.target.value;
    var fw = e.target.closest('.find-wrap'); if (fw && fw.classList) fw.classList.toggle('has-q', !!ui.query);
    clearTimeout(timer);
    timer = setTimeout(updateResults, 60);
    clearTimeout(missTimer);
    missTimer = setTimeout(noteMiss, 2500, kitchenNow());
  });

  app.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act'), val = el.getAttribute('data-val');
    if (act === 'tick') {
      // Tick in place: no redraw needed.
      ticks[val] = !ticks[val];
      if (!ticks[val]) delete ticks[val];
      saveTicks();
      var on = !!ticks[val];
      el.setAttribute('aria-pressed', String(on));
      var dot = el.querySelector('.dot');
      dot.innerHTML = on ? ICON.check : el.getAttribute('data-n');
      // a tick made here draws itself in (1 Dec 2026); a card opened with ticks shows them still
      dot.classList.toggle('is-just', on);
      return;
    }
    // Settings and the visible Back use the same bounded trail, including safe direct-link fallbacks.
    if (act === 'done' || act === 'back') { e.preventDefault(); goBack(); return; }
    if (act === 'amode') { ui.amode = val; if (val === 'free') ui.lens = null; else ui.free = []; render(); return; }
    if (act === 'clearfind' || act === 'clearall') {
      var resetFind = document.getElementById('find'); if (resetFind && window.LK_UX) window.LK_UX.resetSearch(resetFind);
      ui.query = ''; if (act === 'clearall') { ui.free = []; ui.kind = 'all'; ui.lens = null; }
      render(); var fi = document.getElementById('find'); if (fi) fi.focus(); return;
    }
    if (act === 'jump') { var jt = document.getElementById(val); if (jt) jt.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    // Keep screen on: the tap does what the chip said when the finger went down (koTouch()), so a hold that lands
    // between finger down and up cannot turn a "keep it on" into "let it sleep". The words change once the phone answers.
    if (act === 'keepon') {
      var wasOn = ko.down === null ? el.getAttribute('aria-pressed') === 'true' : ko.down;
      ko.down = null; ko.said = false;
      if (wasOn) { settings.keepOn = false; saveSettings(); clearTimeout(ko.timer); koLetGo(); return; }
      settings.keepOn = true; saveSettings(); ko.refused = false; ko.paused = false; ko.tap = true; koIdle(); koSync();
      return;
    }
    // a page loaded on its own that is a different version from the book (Reload the book): Update now's own path in
    // js/upkeep.js, so it waits for a change to send, asks before half a line goes and never reloads with no signal
    if (act === 'reload') { if (window.LK_UPDATE) window.LK_UPDATE.now(); else location.reload(); return; }
    // Settings rows open in place, with no redraw, so a row's control (and the celebrations block in it) stays as it is
    if (act === 'strow') {
      var stb = document.getElementById('st-b-' + val); if (!stb) return;
      stOpen[val] = stb.hidden; stb.hidden = !stOpen[val]; el.setAttribute('aria-expanded', String(stOpen[val]));
      if (val === 'lockpings' && stOpen[val] && window.LK_PREP && window.LK_PREP.lockPings) window.LK_PREP.lockPings.load();
      return;
    }
    if (act === 'stsec') { if (window.LK_PREP && window.LK_PREP.secOpen) window.LK_PREP.secOpen(); return; }
    if (act === 'lockpings') { if (window.LK_PREP && window.LK_PREP.lockPings) window.LK_PREP.lockPings.set(val === '1'); return; }
    if (act === 'lockpingsoff') { if (window.LK_PREP && window.LK_PREP.lockPings) window.LK_PREP.lockPings.off(val || ''); return; }
    if (act === 'lockpingsload') { if (window.LK_PREP && window.LK_PREP.lockPings) window.LK_PREP.lockPings.load(); return; }
    if (act === 'ststaff') { if (window.LK_PREP && window.LK_PREP.chefOpen) window.LK_PREP.chefOpen('staff'); return; }
    if (act === 'stadmin') { if (window.LK_PREP && window.LK_PREP.adminOpen) window.LK_PREP.adminOpen(val); return; }
    // the kitchen PIN on this device: a second tap within 4 seconds, like the admin Tools button it replaces
    if (act === 'stkpin') {
      var KP = window.LK_PREP, kpAgain = el.classList.contains('is-armed');
      if (!KP || !KP.forgetPin || kpAgain && KP.forgetPin(el.hasAttribute('data-told')) !== 'waits') return;
      // a change not sent yet: a slip says so, and only a tap after it lets it go
      if (kpAgain || KP.forgetWaits && KP.forgetWaits()) el.setAttribute('data-told', '');
      el.classList.add('is-armed', 'lk-del'); el.textContent = 'Tap again: this device forgets the kitchen PIN';
      clearTimeout(kpinT);
      kpinT = setTimeout(function () { if (el.isConnected) { el.classList.remove('is-armed', 'lk-del'); el.removeAttribute('data-told'); el.textContent = 'Use a different kitchen PIN on this device'; } }, 4000);
      return;
    }
    if (act === 'stpush') { if (window.LK_PREP && window.LK_PREP.pushSet) window.LK_PREP.pushSet(val === '1'); return; }
    // Check for an update: the same header-only look as the automatic one (js/upkeep.js), no Firestore read
    if (act === 'updcheck') {
      var U = window.LK_UPDATE;
      if (!U || !U.check || el.disabled) return;
      // updates are silent (13 Nov 2026), so a new version found here is the update asked for: Update now's own path,
      // which waits for anything not sent, asks before discarding a draft and says what it does in the band
      if (U.state && U.state() === 'ready' && U.now) { stSay('Updating to the new version...'); U.now(); return; }
      // locked already at the tap: Update now may say whose work waits. A lock that comes meanwhile says nothing
      var shut = !!(window.LK_PREP && window.LK_PREP.workLock && window.LK_PREP.workLock());
      el.disabled = true; stSay('Checking...');
      U.check().then(function (r) {
        el.disabled = false; stVersionPaint();
        if (r === 'ready' && U.now) { stSay('Updating to the new version...'); U.now(!shut); return; }
        stSay(r === 'current' ? 'This is the newest copy.' : 'No signal. Try again later.');
      });
      return;
    }
    if (act === 'mgretry') { redrawManage(); return; }
    if (act === 'feretry') { feRedraw(); return; }
    if (act === 'kind') { ui.kind = val; }
    else if (act === 'free') { ui.free = ui.free.indexOf(val) >= 0 ? ui.free.filter(function (x) { return x !== val; }) : ui.free.concat([val]); }
    else if (act === 'lens') { ui.lens = ui.lens === val ? null : val; }
    else if (act === 'pick') { var k = Number(val); ui.pick = ui.pick === k ? null : k; }
    else if (act === 'setview' || act === 'topview') { var was = settings.view; settings.view = val; saveSettings(); if (act === 'topview' && was !== val) { render(); window.scrollTo(0, 0); return; } }
    else if (act === 'settext') { settings.text = val; saveSettings(); document.documentElement.setAttribute('data-text', val); }
    else if (act === 'clearticks') { ticks = {}; saveTicks(); }
    else if (act === 'device-choice') { if (window.LK_DEVICE) window.LK_DEVICE.settings(); return; }
    else if (act === 'device-forget') { if (window.LK_DEVICE) window.LK_DEVICE.forget(); return; }
    else if (act === 'setpractice') { settings.practice = val === '1'; saveSettings(); }
    else if (act === 'setscreensec') { var prep = window.LK_PREP; screenSecFail = prep && prep.setScreenSection ? prep.setScreenSection(val || '') : 'locked'; }
    else if (act === 'setkeepon') { settings.keepOn = val === '1'; saveSettings(); ko.refused = false; ko.paused = false; }
    else if (act === 'installno') { settings.installNo = true; saveSettings(); }
    else if (act === 'install') {
      if (installEvt) {
        var ev = installEvt; installEvt = null; window.lkInstall = null;
        var failed = function () { installFailed = true; render(); };
        try {
          var shown = ev.prompt();
          if (shown && shown.catch) shown.catch(failed);
          (ev.userChoice || Promise.resolve({})).then(function (c) { if (c && c.outcome === 'accepted') installedNow = true; render(); }, failed);
        } catch (err) { failed(); }
      }
      return;
    }
    render();
  });

  /* Settings: the version row follows the update check (js/upkeep.js lk-upd), with no redraw. What else the page shows
     that this phone or the kitchen settings can change (a sign in or out, a section picked, pushes turned on, a role or
     the ping sound changed) draws it again, only when it did change (stSig()), so a busy config listener never redraws
     it for nothing. Celebrations On or Off shows in its row straight away (js/seasonal/seasonal.js keeps it). */
  var kpinT = 0;   // Use a different kitchen PIN: its second tap
  function stSay(t) { var m = app.querySelector('.st-umsg'); if (m) m.textContent = t; }
  function stVersionPaint() {
    var state = updateState(), ready = state === 'ready', hat = app.querySelector('.wtop-who');
    if (hat) {
      if (state === 'current') hat.setAttribute('aria-description', currentVersionDescription);
      else hat.removeAttribute('aria-description');
    }
    var row = app.querySelector('[data-row="version"]');
    if (!row) return;
    if (row.dataset.update !== state) {
      row.dataset.update = state;
      var value = row.querySelector('.st-v span');
      value.setAttribute('aria-live', 'polite');
      value.textContent = ready ? 'Update ready' : state === 'current' ? 'Up to date' : 'Not checked yet';
      if (ready) stSay('');
      if (app.querySelector('#st-find')) stFilter();
    }
    row.querySelector('.st-vnote').textContent = stVersionNote();
    var button = row.querySelector('[data-act="updcheck"]');
    if (!button.disabled) button.textContent = ready ? 'Update now' : 'Check for an update';
  }
  window.addEventListener('lk-upd', stVersionPaint);
  function stRedraw() { if (parseRoute().name === 'settings' && stSig() !== stSigWas) render(); }
  ['lk-who', 'lk-cfg', 'lk-me', 'lk-feat'].forEach(function (n) { window.addEventListener(n, stRedraw); });
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('#kb-seasonal-settings button'))) return;
    setTimeout(function () { var v = document.querySelector('#st-h-season .st-v span'); if (v) v.textContent = stSeason(); }, 0);
  });
  // js/prep.js read a changed guides list: refresh the guides box on a recipe card and any search
  window.addEventListener('lk-guides', function () {
    var route = parseRoute(), box = document.getElementById('r-guides');
    if (route.name === 'recipe' && box) box.outerHTML = guideBox(byId[route.stack[route.stack.length - 1]]);
    else if (route.name === 'home' && q()) updateResults();
  });
  // js/prep.js worked out that a page was switched on or off for this phone: redraw the menus, the dockets and the guides box
  function featureNavPaint() {
    var pn = app.querySelector('.pnav'), tb = app.querySelector('.tabbar');
    if (pn) pn.outerHTML = pillNav();
    if (tb) tb.outerHTML = tabBar();
  }
  window.addEventListener('lk-feat', function () {
    whoMenuClose(false, true);
    if (parseRoute().name === 'landing' || parseRoute().name === 'cleaning') { render(); return; }
    featureNavPaint();
    try { window.dispatchEvent(new Event('lk-guides')); } catch (e) {}
  });
  // js/prep.js signed the head chef in or out on this phone (lk.admin changed): show or drop Admin in the chef hat's menu, and the head chef's Settings blocks
  window.addEventListener('lk-admin', function () {
    whoMenuClose(false, true); editSlotRedraw(); redrawManage();
    if (parseRoute().name === 'settings') { render(); return; }
    var ic = app.querySelector('.wtop-icons');
    if (ic) { ic.outerHTML = topIcons(); paintCooling(); }
  });
  window.addEventListener('lk-device', function () {
    if (window.LK_DEVICE) settings.shared = window.LK_DEVICE.mode() === 'shared';
    whoNamePaint();
    if (parseRoute().name === 'settings') render();
  });
  // js/prep.js signed a person in or out: redraw the chef mark in the top bar. On a sign-in just made (not a phone that
  // was already signed in) the mark flips in like a coin and settles, so the person sees it is now them.
  // js/prep.js read the head chef's open kitchen mail: redraw the count on the chef hat
  function paintCooling() {
    var slot = app.querySelector('.cooling-slot'), P = window.LK_PREP;
    if (!slot || !P || !P.coolingChip) return;
    var html = P.coolingChip();
    // The timer patches its own state. Keep its button mounted through arming, pending and confirmation.
    if (!html) slot.replaceChildren();
    else if (!slot.querySelector('.cooling-clock')) slot.innerHTML = html;
    if (P.coolingPaint) P.coolingPaint();
  }
  window.addEventListener('lk-cooling', paintCooling);
  window.addEventListener('lk-mail', function () { var ic = app.querySelector('.wtop-icons'); if (ic) { ic.outerHTML = topIcons(); paintCooling(); } });
  // The Head chef's PIN also shows or drops Admin in the menu, so the whole icon group is redrawn.
  window.addEventListener('lk-who', function (e) {
    whoMenuClose(false, true); editSlotRedraw(); redrawManage();
    var ic = app.querySelector('.wtop-icons'); if (ic) { ic.outerHTML = topIcons(); paintCooling(); }
    var el = app.querySelector('.wtop-who'); if (el) el.outerHTML = whoMark(!!(e.detail && e.detail.signedIn));
    homeWelcomePaint(); mascotSync(); foolsSync(); seasonSync(); cheerSync();
  });
  // Reuse the calendar's settled state for clock corrections, midnight and the device's On/Off choice.
  /* The seasonal bridge publishes on every page change, many a second while snow falls. Only a new occasion, its
     On/Off gate, the kitchen day, clock readiness or page changes the welcome (Christmas at rest: 25 ms of main
     thread a second when it repainted on each one, 13 ms on main before the varied welcome). */
  var seasonalSeen = '';
  document.addEventListener('kb-seasonal-state', function (e) {
    var d = e.detail || {}, k = [d.themeId || '', santaOn(), !!d.gated, window.LK_TIME.day(), window.LK_TIME.ready(), location.hash].join('|');
    if (k === seasonalSeen) return;
    seasonalSeen = k; homeWelcomePaint(); mascotPlace(); santaPaint();
  });
  // js/prep.js says when the person's shift moment or the hour changes (homePaint(), on its 30 second tick).
  // New words can reach the mascot's corner: let it check its place again (it steps aside when it would touch them).
  window.addEventListener('lk-greet', function () { homeWelcomePaint(); mascotPlace(); });
  // "Skip to content" must not change the address: #main is not a page, so the router would open the landing page
  document.addEventListener('click', function (e) {
    var sk = e.target.closest && e.target.closest('a.skip');
    if (!sk) return;
    e.preventDefault();
    var m = document.getElementById('main');
    if (m) { if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1'); m.focus(); }
  });
  // the kitchen settings were read (who is Head chef): the head chef's link on a card and the manage page follow
  window.addEventListener('lk-cfg', function () {
    whoNamePaint(); homeWelcomePaint(); mascotSync(); foolsSync(); seasonSync(); cheerSync();
    editSlotRedraw(); if (parseRoute().name === 'manage' && !(window.LK_MG && window.LK_MG.open())) redrawManage(); feRedraw();
    // Private settings can arrive after the sign-in roster without changing lk.feat's remembered values.
    // Recheck Cleaning then as well; a missing setting never publishes it from the saved flag.
    featureNavPaint(); if (parseRoute().name === 'cleaning') mountCleaning();
  });
  /* Functions: who may change them follows the kitchen settings and who is signed in, straight away (a tick taken away
     closes the form on an open page; what was typed stays on the device). #/fn redraws when the functions change. */
  function feRedraw() { if (parseRoute().name === 'functions') mountFunctions(parseRoute()); }
  window.addEventListener('lk-who', feRedraw);
  window.addEventListener('lk-admin', feRedraw);
  window.addEventListener('lk-fn', function () {
    var r = parseRoute();
    if (r.name === 'fn' && window.LK_PREP && window.LK_PREP.privateAccess()) {
      // drawn again only when something shows differently, and the button in use keeps the focus
      var m = document.getElementById('main'), y = window.scrollY, h = window.LK_FN.page(r.fid), a = document.activeElement, k = a && a.getAttribute && a.getAttribute('data-fn');
      if (!m || m.lkFn === h) return;
      // a count being typed on the service view (a big platter kind, 14 Nov 2026) is not replaced under the finger:
      // the next redraw after it comes
      if (a && a.tagName === 'INPUT' && m.contains(a)) return;
      k = k ? '[data-fn="' + k + '"][data-id="' + a.getAttribute('data-id') + '"]' + (a.hasAttribute('data-r') ? '[data-r="' + a.getAttribute('data-r') + '"]' : '') : '';
      var had = k && m.contains(a);
      m.innerHTML = h; m.lkFn = h; window.scrollTo(0, y);
      var b = had && m.querySelector(k); if (b) b.focus({ preventScroll: true });
    }
    else if (r.name === 'functions' && window.LK_FE) window.LK_FE.changed();
  });
  /* The head chef's recipe changes came in (js/prep.js read them, lk-rx): work the index out again and redraw.
     On the recipe list only the results are redrawn, so the page does not jump while someone is scrolling. */
  window.addEventListener('lk-rx', function () {
    reindex();
    var n = parseRoute().name;
    if (n === 'home' && document.getElementById(settings.view === 'tiles' ? 'results' : 'shelves')) {
      // The menu can arrive after the recipe page opens. Refresh its choices as well as the recipe shelves.
      var kinds = app.querySelector('[aria-label="Recipe type"]'); if (kinds) kinds.outerHTML = kindChips();
      updateResults();
    }
    else if (n === 'manage') { if (window.LK_MG) window.LK_MG.changed(); }
    else if (!PREP_PAGES[n]) render();
  });
  /* The head chef's drawings came in or were saved (js/overlay.js, lk-art): the pages that show them draw again. */
  window.addEventListener('lk-art', function () {
    maskCache = {};
    var n = parseRoute().name;
    if (n === 'home' && document.getElementById(settings.view === 'tiles' ? 'results' : 'shelves')) updateResults();
    else if (n === 'manage') { if (window.LK_MG) window.LK_MG.changed(); }
    else if (!PREP_PAGES[n]) render();
  });
  // Open native calendars and clocks from the whole field. Older browsers keep their normal input behaviour.
  document.addEventListener('click', function (ev) {
    var el = ev.target;
    if (!el.matches || !el.matches('input[type="date"], input[type="time"]') || el.disabled || el.readOnly || !el.showPicker) return;
    try { el.showPicker(); } catch (e) { /* The browser's own input remains usable if a picker is unavailable. */ }
  });
  // These pages use buttons rather than form submission. Check native date/time validity before their save handlers.
  function checkPickers(ev) {
    var action = ev.target.closest && ev.target.closest('[data-p], [data-fe], [data-su]');
    var key = action && (action.getAttribute('data-p') || action.getAttribute('data-fe') || action.getAttribute('data-su'));
    if (ev.type !== 'submit' && !/^(n-save|mn-pub|mn-draft|todo-save|cut-save|wh-apply|save|review|confirm|record)$/.test(key || '')) return;
    var root = ev.type === 'submit' ? ev.target : action.closest('main') || action.closest('section');
    if (!root) return;
    var fields = root.querySelectorAll('input[type="date"], input[type="time"]');
    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];
      if (!field.willValidate || field.validity.valid) continue;
      ev.preventDefault(); ev.stopImmediatePropagation();
      var details = field.closest('details'); if (details) details.open = true;
      field.reportValidity(); field.focus(); return;
    }
  }
  document.addEventListener('click', checkPickers, true);
  document.addEventListener('submit', checkPickers, true);
  window.addEventListener('hashchange', render);
  render();
  // The installed app opened again with an address (the kitchen tablet's Home button, a shared link): the manifest's
  // launch_handler keeps the open book instead of loading it again (no reload, no sign-in check, no fresh reads), and
  // the book moves to that page itself. The tablet's kiosk sends #/kiosk-home, which means the book's Home (#/).
  // A plain launch of the start page (#/) leaves the book where it is. Another page of the site loads in full.
  if (window.launchQueue && typeof window.launchQueue.setConsumer === 'function') window.launchQueue.setConsumer(function (p) {
    var u; try { u = new URL(p && p.targetURL); } catch (e) { return; }
    if (u.origin !== location.origin) return;
    if (u.pathname !== location.pathname) { location.href = u.href; return; }
    var to = u.hash === '#/kiosk-home' ? '#/' : u.hash;
    if (location.hash === '#/kiosk-home') { location.replace(to); return; }
    if (!to || (to === '#/' && u.hash !== '#/kiosk-home') || to === location.hash) return;
    location.hash = to;
  });
  // the book drew with the recipe changes laid over it, so they are safe to use at the next start too
  if (window.LK_RX) window.LK_RX.drawn();
})();
