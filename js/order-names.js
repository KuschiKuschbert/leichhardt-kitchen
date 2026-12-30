/* Names staff see (30 Dec 2026, docs/order-names.md): the head chef gives an ordered item one clean name, and it shows on
   the order buttons in place of the words staff wrote. Loaded only on #/order-names, for the head chef or the admin.
   Reads: when the page opens, the names (one) and the supplier lists (one per supplier); Try again reads them again. No
   listener. What was ordered most is already on the phone.
   A name is saved in two places, in this order, so a save that stops half way can simply be tapped again: the name and
   the other words staff write become matching names on the one supplier item (the same versioned save as "is on this list
   as..." in Supplier order), then the name goes in summary/ordnames, which holds names and staff's words only. */
(function () {
  'use strict';
  var P = window.LK_PREP, esc = window.LK_APP.esc, A = P.orderNames(), PAGE = 40, WORDS = 12;
  var generation = 0, person = '', context = '', store = null, M = blank();
  function blank() { return { root: null, state: 'idle', base: [], names: [], v: 0, sups: [], unread: [], typed: Object.create(null), bad: null, find: null, off: '', busy: '', n: PAGE, want: '', focus: false }; }
  function norm(t) { return String(t == null ? '' : t).trim().toLowerCase().replace(/\s+/g, ' '); }   // as js/supplier-core.js normaliseName()
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function clean(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function cap(t) { t = clean(t); return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 40).trim(); }

  /* Who is here. A lock keeps what the same person typed and drops what was read; anyone else starts empty. */
  function access() {
    if (!A.edit()) {
      if (person && A.workLock() && A.person() === person) { if (context) { generation++; context = ''; M.state = 'idle'; M.busy = ''; M.sups = []; M.names = []; M.find = null; } }
      else reset();
      return false;
    }
    if (person && person !== A.person()) reset();
    person = A.person();
    if (context !== A.context()) { generation++; context = A.context(); M.state = 'idle'; M.busy = ''; }
    return true;
  }
  function reset() { var root = M.root; generation++; person = context = ''; store = null; M = blank(); M.root = root; }
  function unmount() { M.root = null; M.want = ''; M.bad = null; M.find = null; M.off = ''; }
  function mount(root) {
    if (!access()) { root.innerHTML = ''; return; }
    var first = M.root !== root; M.root = root;
    var want = A.want(); if (want) { M.want = want; M.focus = true; }
    draw();
    if (first || M.state === 'idle') load();
  }
  function load() {
    if (M.state === 'load' || !access()) return;
    var g = generation; M.state = 'load'; M.bad = null; draw();
    Promise.all([A.tools().then(function (s) { store = s; return s.loadSuppliers(); }), A.read(), A.learned()]).then(function (r) {
      if (g !== generation || !access()) return;
      M.sups = r[0].slice(); M.unread = r[0].bad || []; M.v = r[1].v; M.names = r[1].items;
      // the order of the rows is set when the page opens, so nothing moves under a finger while names are given
      M.base = r[2].slice().sort(function (a, b) { return b.uses - a.uses; });
      M.state = 'ok'; tidy(); draw(); if (M.focus) { M.focus = false; focusBox(rows()[0]); }
    }, function () { if (g === generation) { M.state = 'error'; draw(); } });
  }

  // words typed in a box that is not on the page any more (its row has another name now) are not unsaved work
  function tidy() { Object.keys(M.typed).forEach(function (k) { if (!rowAt(k)) delete M.typed[k]; }); }

  // ---------- the rows: what staff order, joined under its name ----------
  function nameOf(t) { var k = A.key(t); return M.names.filter(function (x) { return [x.name].concat(x.also).some(function (w) { return A.key(w) === k; }); })[0] || null; }
  function rows() {
    var by = Object.create(null), out = [];
    function add(t, uses) {
      var x = nameOf(t), k = A.key(x ? x.name : t); if (!k) return;
      var r = by[k]; if (!r) { r = by[k] = { key: k, name: x ? x.name : '', words: x ? x.also.slice() : [], uses: 0 }; out.push(r); }
      r.uses += uses; if (!x && r.words.indexOf(t) < 0) r.words.push(t);
    }
    if (M.want) add(M.want, 0);
    M.base.forEach(function (b) { add(b.text, b.uses); });
    M.names.forEach(function (x) { add(x.name, 0); });
    return out;
  }
  function rowAt(key) { return rows().filter(function (r) { return r.key === key; })[0] || null; }
  function wordsOf(r) { return (r.name ? [r.name] : []).concat(r.words); }
  // the supplier items these words are: an item's own name, or a matching name on it. The same test as Supplier order
  function hits(words) {
    var want = words.map(norm), out = [];
    M.sups.forEach(function (s) { s.items.forEach(function (i) {
      if (i.archived) return;
      var own = want.indexOf(norm(i.name)) >= 0;
      if (own || (i.aliases || []).some(function (a) { return want.indexOf(norm(a)) >= 0; })) out.push({ s: s, i: i, own: own });
    }); });
    return out;
  }

  // ---------- saving ----------
  // sets: { supplier id: { item id: its matching names } }. names: the whole list, or null when only a supplier item changes
  // o.typed: the words in the box are what is being saved. o.undo: this is an Undo
  function commit(key, sets, names, say, o) {
    o = o || {};
    if (M.busy || !access()) return;
    if (M.state !== 'ok') { load(); return; }   // signed in again since: read first
    var g = generation, v = M.v, saved = {}, undo = o.undo, back = { sets: {}, names: names ? copy(M.names) : null };
    M.busy = key; M.bad = null; draw();
    var run = Object.keys(sets).reduce(function (p, sid) {
      return p.then(function () {
        if (g !== generation) throw { code: 'context' };
        var s = M.sups.filter(function (x) { return x.id === sid; })[0], ids = Object.keys(sets[sid]);
        if (!s) throw { code: 'stale' };
        var items = s.items.map(function (i) {
          if (!sets[sid][i.id]) return i;
          (back.sets[sid] = back.sets[sid] || {})[i.id] = (i.aliases || []).slice();
          return Object.assign({}, i, { aliases: sets[sid][i.id] });
        });
        return store.saveCatalogue(sid, s.v, { items: items }, { itemId: ids.length === 1 ? ids[0] : '', action: undo ? 'alias-undo' : 'alias' }).then(function (now) {
          saved[sid] = now.v;
          if (g === generation) M.sups = M.sups.map(function (x) { return x.id === sid ? now : x; });
        });
      });
    }, Promise.resolve());
    run.then(function () { if (g !== generation) throw { code: 'context' }; return names ? A.save(names, v) : null; }).then(function (r) {
      if (g !== generation) return;
      if (r) { M.v = r.v; M.names = r.items; }
      M.busy = ''; M.find = null; M.off = ''; if (o.typed) delete M.typed[key];
      tidy(); draw();
      // Undo puts the whole record back, so it is refused once anything in it was saved again, here or elsewhere
      var after = M.v, still = function () { return M.state === 'ok' && !M.busy && M.v === after && M.sups.every(function (s) { return !saved[s.id] || saved[s.id] === s.v; }); };
      if (P.toast) P.toast(say, undo ? null : { label: 'Undo', fn: function () { if (g === generation && M.root && still()) commit(key, back.sets, back.names, 'Put back as it was.', { undo: true }); else if (P.toast) P.toast('Not undone: something changed since. Change it on Names staff see.'); } });
    }, function (e) {
      if (g !== generation) return;
      var code = e && e.code || '';
      M.busy = '';
      M.bad = { key: key, msg: code === 'stale' ? 'The names or the supplier list changed on another device. They are being read again: check this one, then save it again.' :
        code === 'permission-denied' || code === 'permission' ? 'Not saved. Only the head chef names items. Sign in again with your PIN.' : 'Not saved. Check the signal and try again.' };
      if (code === 'stale') { var bad = M.bad; M.state = 'idle'; load(); M.bad = bad; }
      draw();
    });
  }
  // adds words to one supplier item. null: no room. {}: nothing to add, or it is not one clear item
  function withWords(hit, words) {
    var have = [norm(hit.i.name)].concat((hit.i.aliases || []).map(norm)), al = (hit.i.aliases || []).slice(), sets = {};
    words.forEach(function (w) { if (norm(w) && have.indexOf(norm(w)) < 0) { have.push(norm(w)); al.push(w); } });
    if (al.length > WORDS) return null;
    if (al.length !== (hit.i.aliases || []).length) (sets[hit.s.id] = {})[hit.i.id] = al;
    return sets;
  }
  function full(key, i) { M.bad = { key: key, msg: i.name + ' already has 12 other names on the supplier list. Take one off in Manage catalogue first.' }; draw(); }
  function entry(name, words) {
    var seen = [norm(name)], also = [];
    words.forEach(function (w) { if (norm(w) && seen.indexOf(norm(w)) < 0) { seen.push(norm(w)); also.push(clean(w)); } });
    return { name: name, also: also };
  }
  function give(r, name, join) {
    name = clean(name);
    if (!name || M.busy) return;
    var clash = nameOf(name), mine = r.name ? nameOf(r.name) : null, other = clash && clash !== mine ? clash : null;
    if (other && !join) {
      M.bad = { key: r.key, join: other.name, msg: A.key(other.name) === A.key(name) ? 'Another item is already called ' + other.name + '. Choose a different name.' : 'Staff already write "' + name + '" for ' + other.name + '. Choose a different name.' };
      draw(); focusBox(r); return;
    }
    // words staff also write: this row's, its last name, and those of a row that already goes by the new name
    var twin = rowAt(A.key(name)), words = wordsOf(r).concat(twin && twin.key !== r.key ? wordsOf(twin) : []), x = other ? entry(other.name, other.also.concat(words)) : entry(name, words);
    if (x.also.length > WORDS) { M.bad = { key: r.key, msg: 'That is more than 12 other words for one item. Take one off first.' }; draw(); return; }
    var all = [x.name].concat(x.also), hit = hits(all), sets = hit.length === 1 ? withWords(hit[0], all) : {};
    if (!sets) { full(r.key, hit[0].i); return; }
    var at = M.names.indexOf(other || mine), next = M.names.filter(function (y) { return y !== mine && y !== other; });
    if (at < 0) next.push(x); else next.splice(Math.min(at, next.length), 0, x);
    if (next.length > window.LK_LEARN.NAMES) { M.bad = { key: r.key, msg: 'That is 200 names, as many as the book keeps. Take one off first.' }; draw(); return; }
    commit(r.key, sets, next, (join ? 'Joined to ' : 'Named ') + x.name + '. Staff see it on this device now, on the others from tomorrow morning.', { typed: true });
  }
  // which supplier item it is: its words go on that one and come off every other
  function choose(r, sid, iid) {
    var words = wordsOf(r), keys = words.map(norm), s = M.sups.filter(function (x) { return x.id === sid; })[0], i = s && s.items.filter(function (x) { return x.id === iid; })[0];
    if (!i || M.busy) return;
    var sets = withWords({ s: s, i: i }, words); if (!sets) { full(r.key, i); return; }
    hits(words).forEach(function (h) {
      if (h.i.id === iid && h.s.id === sid) return;
      var al = (h.i.aliases || []).filter(function (a) { return keys.indexOf(norm(a)) < 0; });
      if (al.length !== (h.i.aliases || []).length) (sets[h.s.id] = sets[h.s.id] || {})[h.i.id] = al;
    });
    if (!Object.keys(sets).length) { M.find = null; draw(); return; }
    commit(r.key, sets, null, (r.name || cap(words[0])) + ' is ' + i.name + ' at ' + s.name + '.');
  }
  // a word that is not this item after all: off the name and off the supplier item
  function takeOff(r, word) {
    var x = nameOf(r.name), sets = {}; if (!x) return;
    hits([word]).forEach(function (h) { var al = (h.i.aliases || []).filter(function (a) { return norm(a) !== norm(word); }); if (al.length !== (h.i.aliases || []).length) (sets[h.s.id] = sets[h.s.id] || {})[h.i.id] = al; });
    commit(r.key, sets, M.names.map(function (y) { return y === x ? { name: x.name, also: x.also.filter(function (w) { return norm(w) !== norm(word); }) } : y; }), word + ' is no longer ' + x.name + '.');
  }
  // the name comes off the supplier item too, unless staff write that word themselves
  function unname(r) {
    var n = norm(r.name), sets = {};
    if (!M.base.some(function (b) { return norm(b.text) === n; })) hits([r.name]).forEach(function (h) { var al = (h.i.aliases || []).filter(function (a) { return norm(a) !== n; }); if (al.length !== (h.i.aliases || []).length) (sets[h.s.id] = sets[h.s.id] || {})[h.i.id] = al; });
    commit(r.key, sets, M.names.filter(function (x) { return x.name !== r.name; }), r.name + ' has no set name now. Staff go back to their own words.', { typed: true });
  }

  // ---------- drawing ----------
  function btn(act, r, text, more, cls) { return '<button type="button" class="' + (cls || 'p-x') + '" data-on="' + act + '" data-r="' + esc(r.key) + '"' + (more || '') + (M.busy ? ' disabled' : '') + '>' + text + '</button>'; }
  function typedOf(r) { return M.typed[r.key] != null ? M.typed[r.key] : r.name; }
  function changed(r) { return clean(typedOf(r)) !== r.name; }
  function actHTML(r) {
    if (M.busy === r.key) return '<span class="hint" role="status">Saving...</span>';
    var t = clean(typedOf(r));
    if (changed(r)) return M.bad && M.bad.key === r.key && M.bad.join ? '' : t ? btn('save', r, 'Save', '', 'btn dark') : btn('unname', r, 'Take the name off');
    return r.name ? '<span class="on-done">Named</span>' : btn('use', r, 'Use ' + esc(cap(r.words[0])), '', 'btn');
  }
  function itemWords(h) { return '<span class="on-sup-i">' + esc(h.i.name) + '</span> <span class="hint">' + esc(h.s.name) + '</span>'; }
  function supHTML(r) {
    if (M.find && M.find.key === r.key) return '<label class="visually-hidden" for="on-find">Find it on the supplier lists</label><input id="on-find" class="nb-in" type="search" data-on-find autocomplete="off" maxlength="80" placeholder="Type part of the item name" value="' + esc(M.find.q) + '"><div class="on-found" id="on-found">' + foundHTML(r) + '</div>' + btn('find-no', r, 'Cancel');
    var h = hits(wordsOf(r));
    if (!h.length) return '<span class="hint">Not found on a supplier list</span> ' + btn('find', r, 'Find it');
    if (h.length === 1) return itemWords(h[0]) + ' ' + btn('find', r, 'Change', ' aria-label="' + esc('Change the supplier item for ' + (r.name || r.words[0])) + '"');
    // an item whose own name is staff's word keeps matching whatever is chosen, so it cannot be the one left out
    var can = h.filter(function (a) { return h.every(function (b) { return a === b || !b.own; }); });
    return '<span class="on-many">On ' + h.length + ' supplier items.' + (can.length ? ' Which one do you order?' : ' They all go by this word, so a request shows on each.') + '</span>' +
      (can.length ? can.map(function (x) { return btn('choose', r, itemWords(x), ' data-s="' + esc(x.s.id) + '" data-i="' + esc(x.i.id) + '"', 'p-x on-pick'); }).join('') : h.map(itemWords).join('<br>'));
  }
  function foundHTML(r) {
    var q = norm(M.find.q).split(' ').filter(Boolean), list = [];
    if (!q.length) return '';
    M.sups.forEach(function (s) { s.items.forEach(function (i) { var hay = norm(i.name + ' ' + i.pack + ' ' + (i.aliases || []).join(' ')); if (!i.archived && q.every(function (w) { return hay.indexOf(w) >= 0; })) list.push({ s: s, i: i }); }); });
    return list.length ? list.slice(0, 8).map(function (x) { return btn('choose', r, itemWords(x) + (x.i.pack ? ' <span class="hint">' + esc(x.i.pack) + '</span>' : ''), ' data-s="' + esc(x.s.id) + '" data-i="' + esc(x.i.id) + '"', 'p-x on-pick'); }).join('') + (list.length > 8 ? '<p class="hint">' + (list.length - 8) + ' more. Type more of the name.</p>' : '') : '<p class="hint">No item matches. Try fewer letters.</p>';
  }
  function wordsHTML(r) {
    if (!r.words.length) return '<span class="hint">Nothing else</span>';
    if (r.name && M.off === r.key) return r.words.map(function (w) { return btn('off', r, 'Take off ' + esc(w), ' data-w="' + esc(w) + '"'); }).join(' ') + ' ' + btn('off-no', r, 'Done');
    return '<span>' + esc(r.words.join(', ')) + '</span>' + (r.name ? ' ' + btn('off-open', r, 'Take one off', ' aria-label="' + esc('Take a word off ' + r.name) + '"') : '');
  }
  function errHTML(r) {
    var b = M.bad && M.bad.key === r.key ? M.bad : null; if (!b) return '';
    return '<p class="p-err on-err" id="on-err" role="alert">' + esc(b.msg) + '</p>' + (b.join ? btn('join', r, 'It is the same item as ' + esc(b.join)) : '');
  }
  function rowHTML(r, i) {
    var id = 'on-n-' + i, bad = M.bad && M.bad.key === r.key;
    return '<li class="on-row' + (r.name ? ' is-named' : '') + '" data-row="' + esc(r.key) + '"><div class="on-name"><label class="on-l" for="' + id + '">Name staff see</label>' +
      '<input id="' + id + '" class="nb-in" data-on-name data-r="' + esc(r.key) + '" autocomplete="off" enterkeyhint="done" maxlength="40" placeholder="' + esc(cap(r.words[0] || '')) + '" value="' + esc(typedOf(r)) + '"' + (bad ? ' aria-invalid="true" aria-describedby="on-err"' : '') + (M.busy ? ' readonly' : '') + '>' + errHTML(r) + '</div>' +
      '<div class="on-words"><span class="on-l">Staff also write</span>' + wordsHTML(r) + '</div>' +
      '<div class="on-sup"><span class="on-l">On the supplier list as</span>' + supHTML(r) + '</div>' +
      '<div class="on-uses"><span class="on-l">Times ordered</span>' + (r.uses || '0') + '</div><div class="on-act">' + actHTML(r) + '</div></li>';
  }
  function draw() {
    if (!M.root || !document.body.contains(M.root) || !A.edit()) return;
    var ae = document.activeElement, on = ae && M.root.contains(ae) ? { r: ae.getAttribute('data-r'), name: ae.hasAttribute('data-on-name'), act: ae.getAttribute('data-on'), find: ae.hasAttribute('data-on-find'), s: ae.selectionStart, e: ae.selectionEnd } : null;
    var list = M.state === 'ok' ? rows() : [], shown = list.slice(0, M.n), named = shown.filter(function (r) { return r.name; }).length;
    M.root.innerHTML = '<section class="nb-page on-page"><header class="nb-ph"><div><h2 class="nb-title" id="rtitle" tabindex="-1">Names staff see</h2></div></header>' +
      (M.state === 'error' ? P.readErr('Could not read the names and the supplier lists.', null, 'data-on="again"') :
        M.state !== 'ok' ? '<p class="hint" role="status">Reading the names...</p>' :
          '<p class="hint on-lead">Most ordered first. ' + named + ' of ' + shown.length + ' named. Staff keep seeing their own words until you name an item. A name shows on this device at once, and on the others from tomorrow morning.</p>' +
          (M.unread.length ? '<p class="p-err" role="status">' + esc(M.unread.map(function (x) { return x.name; }).join(', ')) + ' could not be read, so its items are missing here.</p>' : '') +
          (list.length ? '<div class="on-head" aria-hidden="true"><span>Name staff see</span><span>Staff also write</span><span>On the supplier list as</span><span>Times ordered</span><span></span></div><ul class="on-rows">' + shown.map(rowHTML).join('') + '</ul>' : '<p class="nb-empty">Nothing here yet. Items show up the morning after staff order them.</p>') +
          (list.length > M.n ? '<button type="button" class="nb-link" data-on="more">Show ' + Math.min(PAGE, list.length - M.n) + ' more</button>' : '')) + '</section>';
    if (!on) return;
    var back = on.find ? M.root.querySelector('[data-on-find]') : Array.prototype.filter.call(M.root.querySelectorAll('[data-r]'), function (e) { return e.getAttribute('data-r') === on.r && (on.name ? e.hasAttribute('data-on-name') : e.getAttribute('data-on') === on.act); })[0];
    // the button that was tapped is gone (Use, Save): the row's own box, or the heading, so a keyboard keeps its place
    if (!back && on.r) back = Array.prototype.filter.call(M.root.querySelectorAll('[data-on-name]'), function (e) { return e.getAttribute('data-r') === on.r; })[0];
    if (!back) back = M.root.querySelector('#rtitle');
    back.focus({ preventScroll: true });
    if ((on.name || on.find) && typeof on.s === 'number') try { back.setSelectionRange(on.s, on.e); } catch (e) {}
  }
  function focusBox(r) { var el = r && M.root && Array.prototype.filter.call(M.root.querySelectorAll('[data-on-name]'), function (e) { return e.getAttribute('data-r') === r.key; })[0]; if (el) { el.focus(); el.select(); } }
  function here(e) { return M.root && M.root.contains(e.target) && A.edit(); }

  document.addEventListener('input', function (e) {
    if (!here(e)) return;
    if (e.target.hasAttribute('data-on-find') && M.find) {
      M.find.q = e.target.value; var f = rowAt(M.find.key), box = M.root.querySelector('#on-found'); if (f && box) box.innerHTML = foundHTML(f); return;
    }
    if (!e.target.hasAttribute('data-on-name')) return;
    var key = e.target.getAttribute('data-r'), r = rowAt(key); if (!r) return;
    M.typed[key] = e.target.value; if (!changed(r)) delete M.typed[key];
    if (M.bad && M.bad.key === key) { M.bad = null; draw(); return; }
    // only this row's button changes, so typing keeps the phone keyboard and the caret
    var act = e.target.closest('.on-row').querySelector('.on-act'); if (act) act.innerHTML = actHTML(r);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !here(e) || !e.target.hasAttribute('data-on-name')) return;
    e.preventDefault(); var r = rowAt(e.target.getAttribute('data-r')); if (r && changed(r)) give(r, typedOf(r));
  });
  document.addEventListener('click', function (e) {
    if (!here(e)) return;
    var el = e.target.closest('[data-on]'); if (!el) return;
    var act = el.getAttribute('data-on'), r = rowAt(el.getAttribute('data-r'));
    if (act === 'again') { M.state = 'idle'; load(); return; }
    if (act === 'more') { M.n += PAGE; draw(); return; }
    if (!r || M.busy) return;
    if (act === 'use') give(r, cap(r.words[0]));
    if (act === 'save') give(r, typedOf(r));
    if (act === 'join') give(r, M.bad ? M.bad.join : '', true);
    if (act === 'unname') unname(r);
    if (act === 'find') { M.find = { key: r.key, q: '' }; draw(); var q = M.root.querySelector('#on-find'); if (q) q.focus(); }
    if (act === 'find-no') { M.find = null; draw(); }
    if (act === 'choose') choose(r, el.getAttribute('data-s'), el.getAttribute('data-i'));
    if (act === 'off-open') { M.off = r.key; draw(); }
    if (act === 'off-no') { M.off = ''; draw(); }
    if (act === 'off') takeOff(r, el.getAttribute('data-w'));
  });
  // only ever this person's: what somebody else left never counts, even if putting it away failed
  function dirty() { return !!person && person === A.person() && (!!M.busy || Object.keys(M.typed).length > 0); }
  window.LK_ORDER_NAMES = { api: 1, mount: mount, unmount: unmount, reset: reset, dirty: dirty };
})();
