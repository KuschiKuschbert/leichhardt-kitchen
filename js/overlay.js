/*
  Leichhardt Kitchen Book: the head chef's recipe changes, laid over js/data.js (21 Oct 2026)
  ==========================================================================================
  The head chef can change and add recipes in the book itself (#/manage). Those changes live in Firestore:
    book/index        { r: { recipeId: version }, d: { drawingId: version }, menu: [...] }  one small record that says what changed
    recipes/<id>      { r: the recipe, shaped like js/data.js, v, upd, by, src, base, removed, off }
    drawings/<id>     the head chef's drawings (see the drawings part below)
  js/prep.js reads them (rxSync, one read of book/index, then only the recipes that changed) and hands them to
  LK_RX.take, which keeps a copy on this phone (localStorage lk.rx, tied to the kitchen PIN).

  This file runs after js/data.js and before js/prep.js and js/app.js (index.html), so the book's first draw already
  shows the changed recipes. It keeps a clean copy of js/data.js first, because js/app.js adds worked-out fields to
  the recipe objects (contains, check, sec). Every apply() builds fresh recipe objects from that clean copy, so a
  changed recipe never carries a field js/app.js worked out from the old one.

  Safety: a changed recipe that does not look like a recipe is left out (the book's own copy stays). If the book
  fails to draw after the changes were laid over it, the next start shows js/data.js alone (lk.rx.bad) until the
  next set of changes comes in.
  Phones without the kitchen PIN never read the changes: they show js/data.js, as before.
*/
(function () {
  'use strict';

  var D = window.LK_DATA;
  if (!D || !D.recipes) return;
  var LS = (function () { try { localStorage.getItem('x'); return localStorage; } catch (e) { return null; } })();
  function lsGet(k) { try { return LS ? LS.getItem(k) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { if (LS) { if (v == null || v === '') LS.removeItem(k); else LS.setItem(k, v); } } catch (e) {} }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  // the clean copy of js/data.js, taken before js/app.js adds anything; parsed only when it is needed
  var BASE_JSON = JSON.stringify({ recipes: D.recipes, menu: D.menuOrder || [] });
  var base = null;
  function baseData() {
    if (!base) {
      base = JSON.parse(BASE_JSON);
      base.byId = {};
      base.recipes.forEach(function (r) { base.byId[r.id] = r; });
    }
    return base;
  }
  /* The newer cards (14 Dec 2026, docs/recipe-newer-card-options/brief.md). The nightly fold writes two lists into
     js/data.js, each { id: [v, upd, at] } for one saved copy of the head chef's (at: when the owner changed the card
     after that copy, 0 when not known):
       taken    the file already holds this copy, and the owner changed the card after it: every phone shows the
                file's card, with no tap. His copy stays in Firestore as it is.
       waiting  the file never held this copy, and the owner changed the card after it: his card still shows, and the
                manage page asks him to choose (Show the newer card, or Keep mine).
     An entry counts only while the copy in Firestore is still that version (v and upd the same): a later save, a
     hidden copy or one sent back (off) is none of the two, with no wait for the next fold. */
  var LISTS = (function (v) {
    var out = { taken: {}, waiting: {} };
    ['taken', 'waiting'].forEach(function (k) {
      var m = v && typeof v === 'object' && v[k] && typeof v[k] === 'object' ? v[k] : {};
      Object.keys(m).forEach(function (id) {
        var e = m[id];
        if (!Array.isArray(e)) return;
        var n = [Number(e[0]) || 0, Number(e[1]) || 0, Number(e[2]) || 0];
        if (n[0] > 0) out[k][id] = n;
      });
    });
    return out;
  })(D.bookCards);
  // the list entry for this saved copy (the one kept on this phone, or the record given), or null
  function listed(k, id, o) {
    o = o === undefined ? cache.recipes[id] : o;
    var e = LISTS[k][id];
    if (!e || !o || o.off || o.removed) return null;
    return e[0] === (Number(o.v) || 0) && e[1] === (Number(o.upd) || 0) ? e : null;
  }
  // a short fingerprint of a recipe as js/data.js has it, so the manage page can tell when the file changed later.
  // An ingredient's check (none, 19 Nov 2026) is left out: stamping the checks into js/data.js is not a change to the
  // recipe, so it does not mark the head chef's own copies "Book file changed".
  function fingerprint(x) {
    var s = JSON.stringify(x, function (k, v) { return k === 'none' ? undefined : v; }), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }

  // The head chef's copy of a recipe already says what js/data.js says (3 Dec 2026, docs/recipe-fold.md): true once the
  // nightly fold has put it into the file, so the manage page stops marking it Book file changed. Compared as the book
  // draws it (tidy, then the file's checks carried), and a drawing made in the book counts as the file's own, as the
  // fold keeps the file's drawing and Pass labels for it. A hidden, sent back or broken copy is never the same.
  function sameAsFile(id) {
    var o = cache.recipes[id], b = baseData().byId[id];
    if (!o || !b || o.removed || o.off) return false;
    var mine = tidy(clone(o.r), id), file = tidy(clone(b), id);
    if (!mine || !file) return false;
    carry(mine, b);
    ['art', 'side', 'diagram'].forEach(function (k) {
      if (typeof mine[k] !== 'string' || mine[k].charAt(0) !== '@') return;
      if (file[k] !== undefined) mine[k] = file[k]; else delete mine[k];
      if (k === 'art') mine.pins = clone(file.pins || []);
    });
    return canon(mine) === canon(file);
  }
  // the same JSON whatever order the keys were saved in
  function canon(v) {
    return JSON.stringify(v, function (k, x) {
      return x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce(function (o, n) { o[n] = x[n]; return o; }, {}) : x;
    });
  }

  /* ---------- the shape of a recipe (the field guide at the top of js/data.js) ---------- */
  var KINDS = ['main', 'snack', 'side', 'dessert', 'batch', 'component'];
  var TEXT = { no: 8, forLine: 80, name: 80, short: 40, avc: 120, menu: 400, yield: 300, art: 60, side: 60, diagram: 60, labelNote: 300, aka: 200 };
  function s(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }
  function tagList(v) { return Array.isArray(v) ? v.filter(function (t) { return typeof t === 'string' && t.length <= 20; }).slice(0, 12) : []; }
  function box(v) { return v && typeof v === 'object' && typeof v.text === 'string' ? { title: s(v.title, 80), text: s(v.text, 1000) } : null; }
  function allergenList(v) {
    return v.filter(function (a) { return a && typeof a.allergen === 'string'; }).slice(0, 20).map(function (a) { return { allergen: s(a.allergen, 20), from: s(a.from, 200) }; });
  }
  function num(v) { var n = Number(v); return isFinite(n) ? Math.max(0, Math.min(100, n)) : 50; }
  /* A recipe from Firestore, tidied to the shape the book draws. Anything that is not a recipe comes back as null. */
  function tidy(r, id) {
    if (!r || typeof r !== 'object' || r.id !== id || typeof r.name !== 'string' || !r.name.trim() || KINDS.indexOf(r.kind) < 0) return null;
    var out = { id: id, kind: r.kind };
    Object.keys(TEXT).forEach(function (k) { if (typeof r[k] === 'string' && r[k] !== '') out[k] = s(r[k], TEXT[k]); });
    out.no = out.no || '';
    out.forLine = out.forLine || '';
    out.yield = out.yield || '';
    out.ingredients = (Array.isArray(r.ingredients) ? r.ingredients : []).filter(function (i) { return i && typeof i.name === 'string' && i.name.trim(); }).slice(0, 100).map(function (i) {
      var o = { q: s(i.q, 40), name: s(i.name, 120) };
      if (i.link) o.link = s(i.link, 48);
      if (i.note) o.note = s(i.note, 200);
      var t = tagList(i.tags); if (t.length) o.tags = t;
      // none (19 Nov 2026, docs/allergen-check-options/brief.md): true checked, no allergens; false saved by the form as
      // not checked yet. Only on a plain ingredient with no allergens: a link or a tag says it instead.
      else if (typeof i.none === 'boolean' && !o.link) o.none = i.none;
      return o;
    });
    out.pins = (Array.isArray(r.pins) ? r.pins : []).filter(function (p) { return p && typeof p.label === 'string'; }).slice(0, 60).map(function (p) {
      var o = { label: s(p.label, 60), x: num(p.x), y: num(p.y) };
      if (p.side === 'left' || p.side === 'right') o.side = p.side;
      if (p.link) o.link = s(p.link, 48);
      var t = tagList(p.tags); if (t.length || Array.isArray(p.tags)) o.tags = t;
      if (p.note) o.note = s(p.note, 400);
      // ing: the ingredient a label made from a book drawing follows; own: written by hand, kept as it is
      if (typeof p.ing === 'string' && p.ing) o.ing = s(p.ing, 120);
      if (p.own === true) o.own = true;
      return o;
    });
    var secs = (Array.isArray(r.sections) ? r.sections : []).filter(function (x) { return x && typeof x.title === 'string' && Array.isArray(x.steps); }).slice(0, 30).map(function (x) {
      return { title: s(x.title, 80), steps: x.steps.filter(function (t) { return typeof t === 'string'; }).slice(0, 60).map(function (t) { return t.slice(0, 600); }) };
    });
    if (secs.length) out.sections = secs;
    // contains and check stay out unless the recipe sets them by hand: then the book works them out from the tags
    if (Array.isArray(r.contains)) out.contains = allergenList(r.contains);
    if (Array.isArray(r.check)) out.check = allergenList(r.check);
    var tip = box(r.tip), safety = box(r.safety);
    if (tip) out.tip = tip;
    if (safety) out.safety = safety;
    if (r.done === true) out.done = true;
    return out;
  }
  // the guest menu order the head chef set in the book; none (or an empty list) means the order in js/data.js.
  // seen (13 Nov 2026, on the first section of a menu saved by the book): every dish js/data.js had on the guest menu
  // when the head chef saved it. A dish in it that the saved menu does not have was taken off by the head chef.
  function idList(v, max) { return v.filter(function (id) { return typeof id === 'string'; }).slice(0, max); }
  function tidyMenu(m) {
    if (!Array.isArray(m)) return null;
    var out = m.filter(function (sec) { return sec && typeof sec.title === 'string' && Array.isArray(sec.ids); }).slice(0, 40).map(function (sec) {
      var o = { title: s(sec.title, 60), ids: idList(sec.ids, 200) };
      if (Array.isArray(sec.seen)) o.seen = idList(sec.seen, 600);
      return o;
    });
    return out.length ? out : null;
  }

  /* ---------- the copy kept on this phone ---------- */
  var KEY = 'lk.rx', BAD = 'lk.rx.bad';
  function emptyCache(pin) { return { pin: pin || '', at: 0, idx: { r: {}, menu: null }, recipes: {} }; }
  function readCache() {
    var pin = lsGet('lk.prep.pin') || '';
    try {
      var c = JSON.parse(lsGet(KEY) || 'null');
      if (c && c.pin === pin && c.idx && c.recipes) return c;
    } catch (e) {}
    return emptyCache(pin);
  }
  var cache = readCache();
  function keep() {
    var t = JSON.stringify(cache);
    lsSet(KEY, t);
  }

  /* The checks in js/data.js carry over to the head chef's own copy of that recipe, by the ingredient's exact name
     (19 Nov 2026). A copy saved before then had no way to say No allergens, so its plain lines have no none at all; the
     form now saves none true or false on every plain line, so a newer copy never takes one. Only a plain line with no
     allergens gets it, and only from the same recipe in the file. r: a recipe (changed in place), base: the file's. */
  function carry(r, base) {
    if (!r || !base || !Array.isArray(r.ingredients)) return r;
    var ok = Object.create(null), nm = function (n) { return String(n || '').trim().toLowerCase(); };
    (base.ingredients || []).forEach(function (i) { if (i && i.none === true && !i.link && !(i.tags && i.tags.length)) ok[nm(i.name)] = 1; });
    r.ingredients.forEach(function (i) { if (i && !i.link && !(i.tags && i.tags.length) && i.none === undefined && ok[nm(i.name)]) i.none = true; });
    return r;
  }

  /* ---------- laying the changes over js/data.js ---------- */
  var skipped = false;
  // Builds LK_DATA.recipes and menuOrder again from the clean copy and the changes kept on this phone.
  // Both lists are changed in place: js/prep.js and js/app.js hold on to them.
  function apply(plain) {
    var b = baseData(), over = plain ? {} : cache.recipes, list = [], dropped = [];
    var fresh = JSON.parse(BASE_JSON).recipes;
    fresh.forEach(function (r) {
      var o = over[r.id];
      // off: the head chef went back to the js/data.js copy of this recipe; taken: the file holds his copy, and a newer card
      if (!o || o.off || listed('taken', r.id, o)) { list.push(r); return; }
      if (o.removed) return;
      var t = tidy(o.r, r.id);
      if (t) list.push(carry(t, r)); else { list.push(r); dropped.push(r.id); }
    });
    Object.keys(over).sort().forEach(function (id) {
      if (b.byId[id]) return;
      var o = over[id];
      if (o.removed) return;
      var t = tidy(o.r, id);
      if (t) list.push(t); else dropped.push(id);
    });
    if (dropped.length && window.console) console.warn('Kitchen Book: left out recipe changes that do not look like a recipe: ' + dropped.join(', '));
    D.recipes.length = 0;
    Array.prototype.push.apply(D.recipes, list);
    var menu = (!plain && tidyMenu(cache.idx.menu)) || clone(b.menu);
    // a dish js/data.js puts on the menu that the changed menu does not have yet still shows, in its own section;
    // a dish the head chef took off (seen when the menu was saved) stays off. A menu saved before seen re-adds them all.
    if (!plain && cache.idx.menu) {
      var placed = Object.create(null), seen = Object.create(null);
      menu.forEach(function (sec) {
        sec.ids.forEach(function (id) { placed[id] = 1; });
        if (sec.seen) { sec.seen.forEach(function (id) { seen[id] = 1; }); delete sec.seen; }
      });
      b.menu.forEach(function (bs) {
        bs.ids.forEach(function (id) {
          if (placed[id] || seen[id]) return;
          var to = menu.filter(function (sec) { return sec.title === bs.title; })[0];
          if (!to) { to = { title: bs.title, ids: [] }; menu.push(to); }
          to.ids.push(id); placed[id] = 1;
        });
      });
    }
    if (!D.menuOrder) D.menuOrder = [];
    D.menuOrder.length = 0;
    Array.prototype.push.apply(D.menuOrder, menu);
    return dropped;
  }
  function hasChanges() { return Object.keys(cache.recipes).length > 0 || !!cache.idx.menu; }

  // At start: lay the changes over, unless the last start with them failed to draw.
  if (hasChanges()) {
    if (lsGet(BAD) === String(cache.at)) { skipped = true; if (window.console) console.warn('Kitchen Book: showing js/data.js only; the recipe changes on this phone failed to draw last time.'); }
    else { lsSet(BAD, String(cache.at)); apply(false); }
  }

  /* ---------- the changes js/prep.js read from Firestore ---------- */
  function keepRec(d) { return { r: d.r, v: d.v, removed: !!d.removed, off: !!d.off, src: d.src || '', base: d.base || '', upd: d.upd || 0, by: d.by || '' }; }
  // idx: book/index; got: [[id, record or null], ...] for the recipes whose version changed. Returns true when the book changed.
  function take(pin, idx, got) {
    if (cache.pin !== pin) cache = emptyCache(pin);
    var before = JSON.stringify({ r: cache.recipes, m: cache.idx.menu });
    var ir = idx && idx.r && typeof idx.r === 'object' ? idx.r : {};
    (got || []).forEach(function (g) {
      var id = g[0], d = g[1];
      if (d && d.r) cache.recipes[id] = keepRec(d);
    });
    // a recipe the index no longer lists is not a change any more
    Object.keys(cache.recipes).forEach(function (id) { if (!(id in ir)) delete cache.recipes[id]; });
    cache.idx = { r: ir, menu: tidyMenu(idx && idx.menu) };
    cache.at = Date.now();
    var changed = JSON.stringify({ r: cache.recipes, m: cache.idx.menu }) !== before;
    keep();
    if (changed) { skipped = false; lsSet(BAD, ''); }
    return changed;
  }
  // the versions this phone has, so js/prep.js reads only what changed
  function versions() {
    var v = {};
    Object.keys(cache.recipes).forEach(function (id) { v[id] = cache.recipes[id].v; });
    return v;
  }
  // a save on the head chef's own phone: the change shows at once, without waiting for the next read
  function put(pin, id, rec, idx) {
    if (cache.pin !== pin) cache = emptyCache(pin);
    cache.recipes[id] = keepRec(rec);
    if (idx) cache.idx = { r: Object.assign({}, cache.idx.r, idx.r || {}), menu: idx.menu !== undefined ? tidyMenu(idx.menu) : cache.idx.menu };
    else cache.idx.r[id] = rec.v;
    keep();
    skipped = false; lsSet(BAD, '');
  }
  // the change kept on this phone as the book shows it: a taken copy is the file's card, with taken true
  function shown(id) {
    var o = cache.recipes[id];
    if (!o) return null;
    var c = clone(o), b = baseData().byId[id];
    if (b && listed('taken', id, o)) { c.r = clone(b); c.base = fingerprint(b); c.taken = true; }
    return c;
  }
  function forget() { cache = emptyCache(lsGet('lk.prep.pin') || ''); lsSet(KEY, ''); lsSet(BAD, ''); artForget(); }

  /* ---------- the head chef's drawings (drawings/<id>, 21 Oct 2026) ----------
     A recipe points to one with art, side or diagram set to '@<drawing id>'. book/index lists them with their
     version (d: { id: v }); js/prep.js reads the ones that changed and hands them to takeArt. This phone keeps what
     it needs to show them (the flat SVG, never the editor's elements) in IndexedDB (lk-book, store art), because they
     are too big for localStorage. They are laid into LK_ART like the book's own drawings: plates and pans by their
     '@' key (with their own viewBox in LK_ART.vb), side views in LK_ART.sides and build drawings in LK_ART.diagrams.
     Everything read from Firestore goes through clean() first: plain shapes and text only, no ids, links or scripts. */
  var ART = window.LK_ART || (window.LK_ART = {});
  ['plates', 'pans', 'sides', 'diagrams', 'vb'].forEach(function (k) { ART[k] = ART[k] || {}; });
  var TAGS = { g: 1, path: 1, circle: 1, ellipse: 1, rect: 1, line: 1, polyline: 1, polygon: 1, text: 1, tspan: 1 };
  var ATTRS = ['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'dx', 'dy', 'width', 'height', 'points', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-opacity', 'fill-opacity', 'fill-rule', 'opacity', 'transform', 'font-family', 'font-weight', 'font-size', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'data-surf'];
  // plain SVG only: unknown tags go (with what is inside them), unknown attributes go, and no value may load anything
  function clean(svg) {
    if (typeof svg !== 'string' || !svg) return '';
    if (svg.length > 500000) return '';
    try {
      var doc = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + svg + '</svg>', 'image/svg+xml');
      var root = doc.documentElement;
      if (!root || root.nodeName !== 'svg' || doc.getElementsByTagName('parsererror').length) return '';
      (function walk(el) {
        Array.prototype.slice.call(el.childNodes).forEach(function (c) {
          if (c.nodeType === 3) return;
          if (c.nodeType !== 1 || !TAGS[c.localName]) { el.removeChild(c); return; }
          Array.prototype.slice.call(c.attributes).forEach(function (a) {
            var v = a.value;
            if (ATTRS.indexOf(a.name) < 0 || /url\s*\(|javascript:|expression|[<>]/i.test(v)) c.removeAttribute(a.name);
          });
          walk(c);
        });
      })(root);
      var out = '';
      Array.prototype.forEach.call(root.childNodes, function (c) { out += new XMLSerializer().serializeToString(c); });
      return out.replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '');
    } catch (e) { return ''; }
  }
  function vbOk(v) { return typeof v === 'string' && /^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/.test(v) ? v : ''; }
  var SLOTS = { plate: 'plates', pan: 'pans', side: 'sides', build: 'diagrams' };
  var art = { v: {}, recs: {} };
  function artUnshow(id) { var k = '@' + id; ['plates', 'pans', 'sides', 'diagrams', 'vb'].forEach(function (m) { delete ART[m][k]; }); }
  function artShow(rec) {
    artUnshow(rec.id);
    if (rec.removed || !SLOTS[rec.slot] || !rec.vb) return;
    var k = '@' + rec.id, body = '<g data-surf="1">' + rec.svgS + '</g>' + rec.svgF;
    if (rec.slot === 'plate' || rec.slot === 'pan') { ART[SLOTS[rec.slot]][k] = body; ART.vb[k] = rec.vb; }
    else if (rec.slot === 'side') ART.sides[k] = { viewBox: rec.vb, body: body, label: rec.alt };
    else ART.diagrams[k] = { viewBox: rec.vb, body: body, label: rec.alt || 'How it is built', title: rec.title || 'How it is built' };
  }
  // the part of a drawing this phone keeps: what it needs to show it, cleaned
  function artRec(pin, id, d) {
    return { pin: pin, id: id, v: d.v || 0, slot: d.slot, rid: typeof d.rid === 'string' ? d.rid.slice(0, 48) : '', name: typeof d.name === 'string' ? d.name.slice(0, 80) : '', vb: vbOk(d.vb), svgS: clean(d.svgS), svgF: clean(d.svgF), alt: typeof d.alt === 'string' ? d.alt.slice(0, 600) : '', title: typeof d.title === 'string' ? d.title.slice(0, 60) : '', removed: !!d.removed };
  }
  var db = null;
  function idb() {
    if (db) return db;
    db = new Promise(function (ok, no) {
      try {
        var q = indexedDB.open('lk-book', 1);
        q.onupgradeneeded = function () { q.result.createObjectStore('art', { keyPath: 'id' }); };
        q.onsuccess = function () { ok(q.result); };
        q.onerror = function () { no(q.error); };
      } catch (e) { no(e); }
    });
    db.catch(function () {});
    return db;
  }
  function idbDo(mode, fn) {
    return idb().then(function (d) {
      return new Promise(function (ok, no) { var t = d.transaction('art', mode), s = t.objectStore('art'), r = fn(s); t.oncomplete = function () { ok(r && r.result); }; t.onerror = function () { no(t.error); }; });
    });
  }
  function artEvent() { try { window.dispatchEvent(new Event('lk-art')); } catch (e) {} }
  // at start: the drawings kept on this phone for this kitchen PIN
  var artReady = (cache.pin ? idbDo('readonly', function (s) { return s.getAll(); }) : Promise.resolve([])).then(function (list) {
    var n = 0;
    // the copy on this phone is cleaned again as it is shown (coding rules, 22 Oct 2026): IndexedDB can be changed outside the book
    (list || []).forEach(function (rec) { if (!rec || rec.pin !== cache.pin) return; rec = artRec(rec.pin, rec.id, rec); art.v[rec.id] = rec.v; art.recs[rec.id] = rec; artShow(rec); n++; });
    if (n) artEvent();
  }, function () {});
  function artStore(recs, gone) {
    return idbDo('readwrite', function (s) { recs.forEach(function (r) { s.put(r); }); (gone || []).forEach(function (id) { s.delete(id); }); }).catch(function () {});
  }
  // d: book/index d ({ id: v }); got: [[id, drawing or null], ...] for the drawings whose version changed
  function takeArt(pin, d, got) {
    if (cache.pin !== pin) return false;
    var ir = d && typeof d === 'object' ? d : {}, recs = [], gone = [];
    (got || []).forEach(function (g) {
      if (!g[1]) return;
      var rec = artRec(pin, g[0], g[1]);
      art.v[rec.id] = rec.v; art.recs[rec.id] = rec; artShow(rec); recs.push(rec);
    });
    Object.keys(art.v).forEach(function (id) { if (!(id in ir)) { delete art.v[id]; delete art.recs[id]; artUnshow(id); gone.push(id); } });
    if (recs.length || gone.length) { artStore(recs, gone); artEvent(); return true; }
    return false;
  }
  // a save on the head chef's own device shows at once
  function putArt(pin, id, d) {
    if (cache.pin !== pin) cache = emptyCache(pin);
    var rec = artRec(pin, id, d);
    art.v[id] = rec.v; art.recs[id] = rec; artShow(rec); artStore([rec]); artEvent();
  }
  function artForget() {
    Object.keys(art.v).forEach(artUnshow);
    art = { v: {}, recs: {} };
    idbDo('readwrite', function (s) { s.clear(); }).catch(function () {});
  }

  window.LK_RX = {
    // lays the changes over js/data.js again (after take or put); plain: js/data.js alone
    apply: function (plain) { return apply(!!plain || skipped); },
    // js/app.js drew the book with the changes: they are safe to use at the next start too
    drawn: function () { if (lsGet(BAD) === String(cache.at)) lsSet(BAD, ''); },
    take: take,
    put: put,
    forget: forget,
    versions: versions,
    syncedAt: function () { return cache.at || 0; },
    pin: function () { return cache.pin; },
    // the recipe as js/data.js has it (a copy), or null for a recipe made in the book
    pristine: function (id) { var r = baseData().byId[id]; return r ? clone(r) : null; },
    // a recipe from a saved copy, with the file's checks carried over (carry() above), so the form matches the card
    carry: function (r) { return r ? carry(r, baseData().byId[r.id]) : r; },
    baseMenu: function () { return clone(baseData().menu); },
    // the change kept on this phone for a recipe ({ r, v, removed, off, src, base, upd, by }), or null. A taken copy
    // (the newer cards, above) comes back as the card the book shows: r is the file's, with taken true and the same v
    // and upd, so the editor, a quick change and the save's version check all start from the newer card.
    change: function (id) { return shown(id); },
    changes: function () { var out = {}; Object.keys(cache.recipes).forEach(function (id) { out[id] = shown(id); }); return out; },
    // the newer cards: the list entry ([v, upd, at]) when this saved copy (or the record given, as read from the server)
    // is taken or waiting, else null; waitingIds: the recipes on this phone whose head chef copy waits for his choice
    taken: function (id, rec) { var e = listed('taken', id, rec); return e ? e.slice() : null; },
    waiting: function (id, rec) { var e = listed('waiting', id, rec); return e ? e.slice() : null; },
    waitingIds: function () { return Object.keys(cache.recipes).filter(function (id) { return !!listed('waiting', id) && !!baseData().byId[id]; }).sort(); },
    // the head chef's own copy as saved, never the newer card (Use my version again, the changed lines)
    mine: function (id) { var o = cache.recipes[id]; return o ? clone(o) : null; },
    menu: function () { return cache.idx.menu ? clone(cache.idx.menu) : null; },
    fingerprint: function (id) { var r = baseData().byId[id]; return r ? fingerprint(r) : ''; },
    // the head chef's copy already says what js/data.js says (folded into the file)
    sameAsFile: sameAsFile,
    tidy: tidy,
    skipped: function () { return skipped; },
    // drawings: the versions on this phone (once they are read from IndexedDB), and the hand-overs from js/prep.js
    artReady: function () { return artReady; },
    artVersions: function () { return Object.assign({}, art.v); },
    // the drawings on this phone: { id, slot, rid, name, v, removed } (the manage page lists them)
    arts: function () { return Object.keys(art.recs).map(function (id) { var r = art.recs[id]; return { id: id, slot: r.slot, rid: r.rid, name: r.name, v: r.v, removed: r.removed }; }); },
    takeArt: takeArt,
    putArt: putArt,
    clean: clean
  };
})();
