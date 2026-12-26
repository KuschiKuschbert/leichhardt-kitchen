/* Supplier order: a private, lazy-loaded chef workspace. Catalogue data, history and drafts stay in memory.
   Catalogue reads run on entry and Refresh. A supplier opens with 20 recent orders (at most 21 reads including
   lookahead); older history and audit load on a tap. No polling, per-item reads or persistent private cache. */
(function () {
  'use strict';
  var API = 14, A = window.LK_APP, P = window.LK_PREP, T = window.LK_TIME, esc = A.esc;
  var C, store, loadingCode = null, contextKey = '', identityKey = '', lockedIdentity = '', generation = 0;
  var orderWide = window.matchMedia('(min-width: 900px)');
  var M = blank();
  // Optional in lazy files: an older saved shell keeps its existing text feedback.
  function inkLabel(text, icon, state) { return window.LK_MOTION ? window.LK_MOTION.label(text, icon || 'save', state || 'busy') : esc(text); }
  function loading(text, icon, rows) { return window.LK_MOTION ? window.LK_MOTION.status(text, { icon: icon, state: 'busy', rows: rows || 0 }) : '<p class="hint" role="status">' + esc(text) + '</p>'; }
  function blank() {
    var collapsed = false; try { collapsed = localStorage.getItem('lk.sup.sidebar') === 'hide'; } catch (e) {}
    // readFail: what a failed catalogue read says (readText()); err stays for saves and checks
    return { root: null, route: {}, routeKey: '', focusUpload: false, openItems: Object.create(null), suppliers: null, unread: [], sid: '', mode: 'order', busy: false, readFail: '', err: '', msg: '', validation: null,
      sidebar: !collapsed, q: '', group: '', filter: '', infoOpen: null, page: 0, drafts: Object.create(null), history: Object.create(null),
      audit: Object.create(null), historyOpen: false, historyReturnY: null, historyId: '', historyQ: '', smart: false, requests: null, askedAfter: null, sameAs: null, sameDone: null,
      requestsBusy: false, requestsError: '', requestsDay: '', cutQ: '', ed: null, supplierEd: null, review: null, additional: '',
      archive: '', reuse: '', importing: null, importPlan: null, importReuses: [], importMap: Object.create(null), importQ: '',
      includeArchived: false, auditOpen: false, armedLeave: '', saving: false, sales: blankSales(), portion: null, portionWanted: false };
  }
  function B() { return P.supplier(); }
  function canRead() { try { return !!B().read(); } catch (e) { return false; } }
  function canEdit() { try { return !!B().edit(); } catch (e) { return false; } }
  function ctx() { try { return String(B().context()); } catch (e) { return ''; } }
  function identity() { try { var book = P.book(); return String(book.person ? book.person() : book.identity()); } catch (e) { return ''; } }
  function epoch() { return B().now(); }
  function day(ms) { return B().day(ms); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  // A copy of a link part for another dish name: that dish has its own card, so the card line goes (open item 21)
  function noLine(p) { delete p.line; delete p.lineQ; return p; }
  function uuid(prefix) {
    if (window.crypto && window.crypto.randomUUID) return prefix + '-' + window.crypto.randomUUID();
    var bytes = new Uint8Array(16); window.crypto.getRandomValues(bytes);
    return prefix + '-' + Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function supplier() { return (M.suppliers || []).filter(function (x) { return x.id === M.sid; })[0] || null; }
  function draft(sid) {
    sid = sid || M.sid;
    if (!M.drafts[sid]) M.drafts[sid] = { id: uuid('o'), qty: Object.create(null), stock: Object.create(null), units: { qty: Object.create(null), stock: Object.create(null) }, suggestions: Object.create(null), dismissed: Object.create(null) };
    return M.drafts[sid];
  }
  function draftHas(d) { return !!d && [d.qty, d.stock].some(function (o) { return Object.keys(o).some(function (k) { return String(o[k]).trim(); }); }); }
  function hasDraft(sid) { return sid ? draftHas(M.drafts[sid]) : Object.keys(M.drafts).some(function (k) { return draftHas(M.drafts[k]); }); }
  function edDirty(e) { return !!(e && JSON.stringify(e.value) !== e.start); }
  function formDirty() { return edDirty(M.ed) || edDirty(M.supplierEd); }
  // Save on an item or supplier that is already in the catalogue is off until something changed (a save would make a
  // new catalogue revision and an audit entry for nothing); a new one keeps Save on and says what it needs
  function itemSame() { return !!(M.ed && M.ed.original && !edDirty(M.ed)); }
  function supplierSame() { return !!(M.supplierEd && M.supplierEd.existing && !edDirty(M.supplierEd)); }
  function saveSync() {
    var b = M.root && M.root.querySelector('[data-su="save-item"]'); if (b && !M.saving) b.disabled = itemSame();
    b = M.root && M.root.querySelector('[data-su="save-supplier"]'); if (b && !M.saving) b.disabled = supplierSame();
  }
  function editorHere() { return !!(M.ed && M.ed.sid === M.sid); }
  function supplierEditorHere() { return !!(M.supplierEd && M.supplierEd.originSid === M.sid); }
  // Retained tasks belong to their supplier and mode. Hidden work never controls the current page's Back action.
  function activeTask() {
    if (!canRead()) return '';
    if (M.mode === 'manage') return canEdit() ? editorHere() ? 'editor' : supplierEditorHere() ? 'supplier' : M.importing ? 'import' : 'catalogue' : '';
    if (M.mode !== 'order' || cutCard()) return '';
    if (M.portion && M.portion.isOpen()) return 'portion';
    if (M.review && M.review.sid === M.sid) return 'review';
    return M.historyOpen ? M.reuse ? 'reuse' : 'history' : '';
  }
  function dirty() { return sheetDirty() || formDirty() || hasDraft() || !!M.importing || !!M.sales.preview || !!M.sales.link || !!(M.portion && M.portion.dirty()) || M.saving; }
  function items(all) { var s = supplier(); return s ? s.items.filter(function (i) { return all || !i.archived; }) : []; }
  function item(id) { return items(true).filter(function (i) { return i.id === id; })[0] || null; }
  function hist(sid) { sid = sid || M.sid; return M.history[sid] || (M.history[sid] = { rows: null, byItem: Object.create(null), busy: false, err: '', more: false, cursor: null, full: false }); }
  function latest() { var h = hist(); return h.rows && h.rows[0] || null; }
  // Stable item IDs keep pack variants apart. Build once per history change, never scan orders for every row or key.
  function indexHistory(h) {
    h.rows = (h.rows || []).sort(function (a, b) { return b.at - a.at; });
    h.byItem = Object.create(null);
    (h.rows || []).forEach(function (order) { order.lines.forEach(function (line) {
      var prior = h.byItem[line.itemId];
      if (!prior || order.at > prior.order.at) h.byItem[line.itemId] = { order: order, line: line };
    }); });
  }
  function dateText(ms) {
    if (typeof ms !== 'number' || !isFinite(ms)) return 'Time unavailable';
    return new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'long', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms)) + ' AEST';
  }
  function occurrences() { try { return B().occurrences(); } catch (e) { return []; } }
  function occurrence() {
    var s = supplier(); if (!s || !s.cutoffId) return null;
    var list = occurrences().filter(function (o) { return o.cutoffId === s.cutoffId; });
    // An order recorded after a cut-off has closed counts for the next order cycle (head chef, 13 Nov 2026): the next
    // open cut-off for this supplier, also when the sheet was opened from a reminder for the closed one.
    var next = list.filter(function (o) { return !o.past; })[0] || null;
    if (M.route.cutoffId && M.route.cutoffDay) {
      var linked = list.filter(function (o) { return o.cutoffId === M.route.cutoffId && o.day === M.route.cutoffDay; })[0];
      // a link to an earlier day's cut-off (no longer in the list) has closed too
      if (next && (linked ? linked.past : M.route.cutoffDay < day())) return next;
      return linked || { cutoffId: M.route.cutoffId, day: M.route.cutoffDay, label: 'Selected order cut-off', done: false, deliveryDay: '' };
    }
    return next;
  }
  /* A reminder link (the bar, the tick list, a push) names a cut-off. Only a cut-off with exactly one catalogue supplier
     opens a sheet. None (a supported state) or more than one gets a short card instead, never another supplier's sheet:
     that sheet made up its cut-off and could not record (27 Oct 2026). Retained drafts and reviews stay in memory. */
  function routeLinks() { return M.route.cutoffId && M.suppliers ? M.suppliers.filter(function (s) { return s.cutoffId === M.route.cutoffId; }) : []; }
  function cutCard() { return M.mode === 'order' && !!M.route.cutoffId && !!M.suppliers && routeLinks().length !== 1; }
  function cutCardHTML() {
    var many = routeLinks().length > 1, cut = B().cuts().filter(function (c) { return c.id === M.route.cutoffId; })[0];
    var o = occurrences().filter(function (x) { return x.cutoffId === M.route.cutoffId && x.day === M.route.cutoffDay; })[0];
    // Whether the order is done, for today's and tomorrow's cut-offs (the two days the shared ticks cover). It is ticked
    // on the order list only (head chef, 5 Nov 2026); this card says so and links there. No read.
    var tick = !!o && (o.day === day() || o.day === day(epoch() + 86400000));
    var head = cut ? esc(cut.name) + (many ? ' is linked to more than one supplier' : ' is not in the supplier catalogue') : 'This order cut-off is not set up';
    return '<section class="empty su-cut-card" aria-labelledby="su-cut-h"><h3 class="h3" id="su-cut-h" tabindex="-1">' + head + '</h3>' +
      (o ? '<p>' + (o.past ? 'Closed: ' : 'Order by ') + esc(occurrenceLabel(o)) + '.</p>' : '') +
      (tick ? '<p>' + (o.done ? '<b>Order done.</b> The order list shows who ticked it.' : 'Place the order as usual, then tick it on the order list. No quantities are saved.') + '</p>' : '') +
      (cut && canEdit() ? '<p class="hint">' + (many ? 'Keep one supplier per cut-off in Supplier settings.' : 'To order it here, link its supplier to this cut-off in Supplier settings.') + '</p>' : '') +
      '<div class="btn-row"><a class="btn' + (tick && !o.done ? ' dark' : '') + '" href="#/orders">Order list</a></div></section>';
  }
  function occurrenceKey(o) { return o ? o.day + '_' + o.cutoffId : ''; }
  function occurrenceLabel(o) { return o && (o.label || (typeof o.at === 'number' ? dateText(o.at) : o.day)) || ''; }
  function message(msg) { M.msg = msg; draw(); }
  /* An order already recorded for this cut-off (its supplierlinks record). Try again only reads the catalogue again, so
     this refusal offers Additional order instead (5 Nov 2026). */
  var LINKED_ERR = 'Another order is recorded for this cut-off. Check history and choose Additional order if needed.';
  function errorText(e) {
    var code = e && e.code || '';
    // refused while the screen was locked, told after the PIN (tellNo() in js/prep.js): never its code or a lost right
    if (e && e.told && !e.unsure) return 'Not saved. Check the signal and try again. Your draft is kept.';
    if (code === 'recorded') return 'This order is already recorded. Its saved quantities are unchanged. Your current quantities are kept. Check history, or start a new draft for an additional order.';
    if (code === 'uncertain') return e.message || 'The save could not be confirmed. Keep this draft and retry the same recording to check it safely.';
    if (code === 'stale') return 'The catalogue changed on another device. Refresh it, check your changes and try again. Your draft is kept.';
    if (code === 'concurrent') return 'Another chef recorded an order for this cut-off. Refresh, check its history, then choose Additional order if one is still needed.';
    if (code === 'permission' || code === 'permission-denied' || code === 'context') return 'Not saved: this sign-in cannot change supplier orders. Unlock with a head chef or sous chef PIN. If that does not help, tell the owner. Your draft is kept.';
    // today's free reads used up (5 Nov 2026): no connection fixes it, so say what does, and when (LK_TIME.quotaBack())
    if (code === 'resource-exhausted') { var back = T.quotaBack ? T.quotaBack() : 0; return 'The book has used up today\'s free reads, so supplier orders cannot load. They come back ' + (back ? 'at ' + T.clock(back) : 'later today') + '. Nothing saved is lost. Until then, place orders the usual way and record them after.'; }
    if (code === 'unavailable' || code === 'offline' || navigator.onLine === false) return 'No signal. Supplier data needs a connection. Your current draft is kept while this page stays open.';
    if (code === 'version') return 'The supplier tools on this device need an update. Connect, reload the book and open Supplier order again.';
    if (code === 'invalid') return e.message || 'Check the item names, quantities and units before saving.';
    if (/^template/.test(code)) return e.message || 'Check the template matches before changing the item order.';
    // the catalogue check (js/supplier-core.js) refused a saved record: a connection is not the problem, so say what is
    if (e && typeof e.field === 'string') return 'A saved supplier item has something the book cannot read. Nothing was changed. Tell the owner (code: ' + (e.field || code) + ').';
    // anything else: the reason it gave, so a screenshot says what went wrong (5 Nov 2026)
    var why = e && e.told ? '' : code ? String(code) : e && (e.name || e.message) ? String((e.name || 'Error') + (e.message ? ': ' + e.message : '')) : '';
    return 'Could not finish. Check the signal and try again. Your draft is kept.' + (why ? ' (Code for the owner: ' + why.slice(0, 120) + ')' : '');
  }
  /* A failed read, one look on every page (the consistency sweep, step 2, 20 Nov 2026, docs/design-patterns.md, A
     page): one red line with role status that says what could not load, never "nothing", and Try again as a link in
     the line, which runs that read's own action (data-su="retry" for the catalogue, history-retry, audit-retry,
     requests-retry). LK_PREP.readErr() draws it; an older js/prep.js without it gets the same markup here. With no
     signal the neutral note at the top says so, so the line does not say it twice. */
  function readLine(words, at) {
    if (navigator.onLine === false) words = String(words).replace(/^No signal\. /, '');
    return P.readErr ? P.readErr(words, null, at) : '<p class="p-err p-readerr" role="status">' + esc(words) + ' <button type="button" class="p-link" ' + at + '>Try again</button></p>';
  }
  // No signal only when the signal is the cause: the phone says it is offline, or the server did not answer
  function noSignal(e) { var code = e && e.code || ''; return navigator.onLine === false || code === 'unavailable' || code === 'deadline-exceeded' || code === 'offline'; }
  // what: what could not load. The reads used up, an old copy of the supplier tools or a record the catalogue check
  // refused keep their own words (errorText()), which say what to do.
  function readText(e, what) {
    var code = e && e.code || '';
    if (code === 'resource-exhausted' || code === 'version' || code === 'invalid' || e && typeof e.field === 'string') return errorText(e);
    return (noSignal(e) ? 'No signal. ' : '') + 'Could not load ' + what + '.' + (code === 'permission' || code === 'permission-denied' ? ' This sign-in cannot see it.' : '');
  }
  /* A failed read also tries once more by itself (the consistency sweep, step 2, 20 Nov 2026): after 5 minutes or a
     moment after the phone is back online, whichever comes first, like retrySoon() in js/prep.js. One timer per read
     (k: 'cat' the catalogue, 'hist' a supplier's order history), armed only by a failure, so nothing is read when
     nothing failed. Each try costs what its Try again costs and arms again only if it fails too. A new read of the
     same kind, leaving the page or another sign-in clears it. Never while a save or a form is open (a catalogue read
     there could change what the form was checked against): Try again stays in the line. Time passing on the phone. */
  var AGAIN_MS = 5 * 60000, readAgain = Object.create(null);
  // e: the failure. A saved record the check refused, or supplier tools that need the book reloaded, fail the same way
  // again, so they wait for Try again and arm nothing (a history try costs up to 21 reads).
  function againArm(k, fn, e) {
    againStop(k); var code = e && e.code || '';
    if (code === 'invalid' || code === 'version' || e && typeof e.field === 'string') return;
    var t = setTimeout(function () { againRun(k); }, AGAIN_MS); readAgain[k] = { g: generation, fn: fn, t: t };
  }
  function againStop(k) { var a = readAgain[k]; if (a) clearTimeout(a.t); delete readAgain[k]; }
  function againAll() { Object.keys(readAgain).forEach(againStop); }
  function againRun(k) {
    var a = readAgain[k], task = activeTask(); againStop(k);
    if (!a || a.g !== generation || !M.root || !document.body.contains(M.root) || M.saving || !canRead()) return;
    if (task === 'editor' || task === 'supplier' || task === 'import' || task === 'review' || task === 'portion') return;
    a.fn();
  }
  function fieldUnit(field, i, d) {
    return Object.prototype.hasOwnProperty.call(d.units[field], i.id) ? d.units[field][i.id] : field === 'qty' ? i.orderUnit : i.parUnit;
  }
  function entryUnit(field, i, d) {
    var unit = fieldUnit(field, i, d), q = field === 'qty' ? C.parseQuantity(d[field][i.id], unit) : C.parseStock(d[field][i.id], unit);
    return q ? q.unit : unit;
  }
  function rememberSupplier(s) {
    var at = (M.suppliers || []).findIndex(function (x) { return x.id === s.id; });
    if (at < 0) M.suppliers.push(s); else M.suppliers[at] = s;
    M.suppliers.sort(function (a, b) { return a.name.localeCompare(b.name); }); M.sales.calc = null;
    if (M.drafts[s.id]) M.drafts[s.id].suggestions = Object.create(null);
  }
  function splitDraftConflict(suppliers) {
    var conflict = '';
    (suppliers || []).some(function (s) {
      var from = s.splitFrom || s.historyFrom, source = from && M.drafts[from], target = M.drafts[s.id];
      if (!source || !target) return false;
      return splitDraftItems(s).some(function (i) {
        var sourceHas = String(source.qty[i.from] || '').trim() || String(source.stock[i.from] || '').trim();
        var targetHas = String(target.qty[i.to] || '').trim() || String(target.stock[i.to] || '').trim();
        if (!sourceHas || !targetHas) return false;
        conflict = 'Both supplier drafts have amounts for ' + i.name + '. Check ' + s.name + ' before continuing. Clear its amounts to keep the original draft amounts.'; return true;
      });
    });
    return conflict;
  }
  // Replacement must not hide quantities or stock counts which this tab has not recorded yet.
  function replacementDraftConflict(suppliers, split) {
    var active = Object.create(null), conflict = '';
    suppliers.forEach(function (s) {
      if (!s.replaceItems) return;
      active[s.id] = new Set(s.items.filter(function (i) { return !i.archived; }).map(function (i) {
        return split && s.id === split.targetId && Object.prototype.hasOwnProperty.call(split.historyItems, i.id) ? split.historyItems[i.id] : i.id;
      }));
    });
    suppliers.some(function (s) {
      var replacementChild = split && s.id === split.sourceId && active[split.targetId];
      var d = M.drafts[s.id]; if ((!active[s.id] && !replacementChild) || !d) return false;
      return Array.from(new Set(Object.keys(d.qty).concat(Object.keys(d.stock)))).some(function (id) {
        if (!String(d.qty[id] || '').trim() && !String(d.stock[id] || '').trim()) return false;
        if (replacementChild && Object.prototype.hasOwnProperty.call(split.historyItems, id)) {
          if (replacementChild.has(split.historyItems[id])) return false;
        } else if (!active[s.id] || active[s.id].has(id)) return false;
        var current = (M.suppliers || []).filter(function (x) { return x.id === s.id; })[0];
        var entry = current && current.items.filter(function (i) { return i.id === id; })[0];
        conflict = 'Record or clear the draft amounts for ' + (entry ? entry.name : 'this item') + ' in ' + (current ? current.name : s.name) + ' before replacing this list. The template archives that item. Your draft is kept.';
        return true;
      });
    });
    return conflict;
  }
  function splitDraftItems(s) {
    if (!s.historyItems) return s.items.map(function (i) { return { from: i.id, to: i.id, name: i.name }; });
    var existing = (M.suppliers || []).filter(function (current) { return current.id === s.id; })[0];
    return Object.keys(s.historyItems).map(function (id) {
      var to = s.historyItems[id], i = s.items.concat(existing ? existing.items : []).filter(function (entry) { return entry.id === to || entry.id === id; })[0];
      return { from: id, to: to, name: i ? i.name : id };
    });
  }
  // A confirmed split moves this tab's fields through the saved item map. Other supplier drafts keep their IDs.
  function moveSplitDrafts(suppliers) {
    var conflict = splitDraftConflict(suppliers); if (conflict) return conflict;
    (suppliers || []).forEach(function (s) {
      var source = s.historyFrom && M.drafts[s.historyFrom]; if (!source) return;
      splitDraftItems(s).forEach(function (i) {
        var target = draft(s.id), pairs = [[source.qty, target.qty], [source.stock, target.stock], [source.units.qty, target.units.qty], [source.units.stock, target.units.stock], [source.suggestions, target.suggestions], [source.dismissed, target.dismissed]];
        var sourceHas = String(source.qty[i.from] || '').trim() || String(source.stock[i.from] || '').trim(), targetHas = String(target.qty[i.to] || '').trim() || String(target.stock[i.to] || '').trim();
        pairs.forEach(function (pair) { if (Object.prototype.hasOwnProperty.call(pair[0], i.from)) { if (sourceHas || !targetHas) pair[1][i.to] = pair[0][i.from]; delete pair[0][i.from]; } });
      });
    });
    return '';
  }
  function deps() {
    function coreReady() { return window.LK_SUP_CORE && window.LK_SUP_CORE.API === 7 && typeof window.LK_SUP_CORE.planTemplateOrder === 'function' && typeof window.LK_SUP_CORE.resolveCatalogueDestinations === 'function'; }
    function storeReady() { return window.LK_SUP_STORE && window.LK_SUP_STORE.API === 5 && window.LK_SUP_STORE.sales === 1 && window.LK_SUP_STORE.templateOrder === 1 && window.LK_SUP_STORE.catalogueOrder === 1 && window.LK_SUP_STORE.splitCatalogue === 1; }
    function storeCurrent() { return storeReady() && window.LK_SUP_STORE.salesHistory === 1; }
    if (coreReady() && storeCurrent()) return Promise.resolve();
    if (!loadingCode) loadingCode = Promise.all([
      coreReady() ? null : A.load('js/supplier-core.js?v=8'),
      storeCurrent() ? null : A.load('js/supplier-store.js?v=10').catch(function (e) { if (!storeReady()) throw e; })
    ]).then(function () {
      if (!coreReady() || !storeReady()) throw { code: 'version' };
    }).catch(function (e) { loadingCode = null; throw e; });
    return loadingCode;
  }
  // auto: the try by itself after a failed read (againRun()); it leaves a save's message where it is
  function load(force, auto) {
    if (M.busy || (!force && M.suppliers)) return Promise.resolve();
    if (!canRead()) { draw(); return Promise.resolve(); }
    var g = generation, key = ctx(); againStop('cat'); M.busy = true; M.readFail = ''; if (!auto) { M.err = ''; M.validation = null; } draw();
    return deps().then(function () { return B().ready(); }).then(function () {
      if (g !== generation || key !== ctx() || !canRead()) throw { code: 'context' };
      C = window.LK_SUP_CORE; if (!store) store = window.LK_SUP_STORE.create(B());
      return store.loadSuppliers().then(function (list) { var out = list.map(function (s) { return C.cleanSupplier(s); }); out.bad = Array.isArray(list.bad) ? list.bad : []; return out; });
    }).then(function (list) {
      if (g !== generation || key !== ctx()) return;
      M.unread = list.bad; M.suppliers = list.sort(function (a, b) { return a.name.localeCompare(b.name); }); M.busy = false; var draftConflict = moveSplitDrafts(list); if (draftConflict) M.err = draftConflict; if (force) { M.reuse = ''; M.history = Object.create(null); M.audit = Object.create(null); M.requests = null; if (M.review && !M.review.uncertain && !M.review.recorded) M.review = null; }
      if (M.route.cutoffId) { var linked = list.filter(function (s) { return s.cutoffId === M.route.cutoffId; }); if (linked.length === 1) M.sid = linked[0].id; }
      if (!supplier()) M.sid = M.suppliers.length ? M.suppliers[0].id : '';
      // the card reads no supplier's history: none of them is this cut-off's
      draw(); if (M.sid && !cutCard()) { loadHistory(M.historyOpen, false); loadRequests(); } else if (M.smart) loadRequests(); loadSales(force && !auto);
    }, function (e) {
      // a failed read (20 Nov 2026): its own line with Try again, never the save box, and one try by itself later
      if (g === generation && key === ctx()) { M.busy = false; M.readFail = readText(e, 'the supplier catalogue'); againArm('cat', function () { if (M.readFail) load(true, true); }, e); draw(); }
    });
  }
  function loadHistory(full, more) {
    if (!M.sid || !store || !canRead()) return Promise.resolve();
    var sid = M.sid, h = hist(sid), g = generation, before = h.rows;
    if (h.busy || (!more && h.rows && (!full || h.full))) return Promise.resolve();
    h.busy = true; h.err = ''; draw();
    // One bounded query on supplier selection or Refresh, reused when History opens. Older orders load only on tap.
    // Costs at most 21 order reads, including the extra record used to detect another page; no per-item reads.
    return store.history(sid, 20, more ? h.cursor : null).then(function (r) {
      if (g !== generation || !canRead()) return;
      // A record acknowledged while this query was in flight must survive its older response.
      h.rows = more || h.rows !== before ? (h.rows || []).concat(r.rows).filter(function (o, i, a) { return a.findIndex(function (v) { return v.id === o.id; }) === i; }) : r.rows;
      h.cursor = r.cursor; h.more = r.more; h.full = true; h.busy = false; indexHistory(h); draw();
    }, function (e) {
      // the failed-read line with Try again (history-retry), and one try by itself later while this supplier is open
      if (g === generation) { h.busy = false; h.err = readText(e, 'the order history for this supplier'); againArm('hist', function () { if (M.sid === sid && hist(sid).err) historyAgain(); }, e); draw(); }
    });
  }
  // Try again on a failed history read: page one again, so a completeness claim from the lost page goes too. One read
  // per tap: a tap while the read is out reads nothing more (20 Nov 2026).
  function historyAgain() {
    var h = hist(); if (h.busy) return;
    againStop('hist'); M.reuse = ''; h.rows = null; h.byItem = Object.create(null); h.full = false; h.more = false; h.cursor = null; loadHistory(M.historyOpen, false);
  }
  function loadRequests() {
    if ((M.requests !== null && M.requestsDay === day()) || M.requestsBusy) return;
    var g = generation; M.requestsBusy = true; M.requestsError = ''; draw();
    Promise.resolve().then(function () { return B().requests(); }).then(function (r) {
      if (g !== generation) return; M.requests = Array.isArray(r) ? r : r && r.lines || []; M.requestsDay = day(); M.requestsBusy = false;
      draw();
    }, function (e) { if (g === generation) { M.requestsBusy = false; M.requestsError = readText(e, 'today\'s staff requests'); draw(); } });
  }
  function loadAudit() {
    var sid = M.sid, a = M.audit[sid]; if (a && (a.busy || a.rows)) return;
    a = M.audit[sid] = { rows: null, busy: true, err: '' }; var g = generation; draw();
    store.audit(sid, 20).then(function (r) { if (g === generation) { a.rows = r.rows; a.busy = false; draw(); } }, function (e) { if (g === generation) { a.busy = false; a.err = readText(e, 'the catalogue changes'); draw(); } });
  }
  function button(cmd, text, extra, primary) { return '<button type="button" class="btn' + (primary ? ' dark ink-busy-button' : '') + '" data-su="' + cmd + '"' + (extra || '') + '>' + text + '</button>'; }
  function smallButton(cmd, text, extra) { return '<button type="button" class="p-x" data-su="' + cmd + '"' + (extra || '') + '>' + text + '</button>'; }
  function field(name, label, value, options) {
    options = options || {}; var iid = 'su-' + name;
    return '<label class="field" for="' + iid + '"><span class="label">' + label + '</span><input class="search" id="' + iid + '" data-sf="' + name + '" value="' + esc(value == null ? '' : value) + '"' + (options.readonly ? ' readonly' : '') + (options.type ? ' type="' + options.type + '"' : '') + (options.placeholder ? ' placeholder="' + esc(options.placeholder) + '"' : '') + (options.max ? ' maxlength="' + options.max + '"' : '') + (options.decimal ? ' inputmode="decimal"' : '') + '></label>';
  }
  /* The cut-off beside each supplier (design A, step 3, 3 Nov 2026), from the cut-off occurrences already on the phone:
     no read. Which delivery is ordered (head chef, 17 Nov 2026): "✓ Ordered for Thu 19 Nov" in green once the window an
     order placed now counts for is ticked (after a cut-off that is the next window), and for the rest of a cut-off day
     whose order is in; otherwise the next cut-off, "by 15:00" today or "by Wed 15:00". { text, done } or null. */
  function cutMark(s) {
    if (!s || !s.cutoffId) return null;
    var list = occurrences().filter(function (x) { return x.cutoffId === s.cutoffId; });
    var next = list.filter(function (x) { return !x.past; })[0] || null;
    var kept = list.filter(function (x) { return x.past && x.done && x.day === day(); }).pop() || null;
    var o = next && next.done ? next : kept;
    if (o) return { done: true, text: orderedText(o) };
    if (!next || typeof next.at !== 'number') return null;
    return { done: false, text: 'by ' + (next.day === day() ? '' : weekday(next.at) + ' ') + T.clock(next.at) };
  }
  // "for Thu 19 Nov": the delivery a cut-off is for (js/prep.js gives the words; an older copy only the first date)
  function forWords(o) { return o && (o.forText || (o.deliveryDay && window.LK_CUT ? 'for ' + window.LK_CUT.dateText(o.deliveryDay) : '')) || ''; }
  function orderedText(o) { var w = forWords(o); return '✓ Ordered' + (w ? ' ' + w : ''); }
  function weekday(ms) { return new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'short' }).format(new Date(ms)); }
  function supplierSelect() { return '<label class="field su-mobile-pick"><span class="label">Supplier</span><select class="search" data-sf="supplier">' + (M.suppliers || []).map(function (s) { var m = cutMark(s); return '<option value="' + esc(s.id) + '"' + (s.id === M.sid ? ' selected' : '') + '>' + esc(s.name + (m ? ' · ' + m.text : '')) + '</option>'; }).join('') + '</select></label>'; }
  function statusHTML() {
    var task = activeTask(), note = M.armedLeave && (task === 'editor' || task === 'supplier' || task === 'import'), msg = M.armedLeave && !note ? '' : (M.msgAt === 'history' && M.historyOpen || M.msgAt === 'import' && task === 'catalogue') ? '' : M.msg;
    var pending = M.review && task !== 'review' && (M.saving || M.review.uncertain) ? '<p id="su-recording-status" class="su-status" role="status">Recording for ' + esc(M.review.supplierName) + (M.saving ? ' is still in progress. ' : ' needs confirmation. ') + '<a href="#/suppliers/' + encodeURIComponent(M.review.sid) + '" data-su-recovery>Return to review</a>' + (M.saving ? ' to check its outcome.' : ' to retry safely.') + '</p>' : '';
    // No signal is not a failure (the consistency sweep, step 2, 20 Nov 2026, docs/colour-coding.md: waiting stays
    // neutral): a neutral note that says what still works. A failed catalogue read is its own line with Try again;
    // the red box below is for a save or a check that failed.
    var off = navigator.onLine === false ? '<p class="su-offline" role="status">No signal. Reading and saving supplier orders wait for the connection. Drafts on this page are kept while it stays open.</p>' : '';
    return off + (M.readFail ? readLine(M.readFail, 'data-su="retry"') : '') + (M.err ? '<div id="su-order-error" class="su-error" role="alert" tabindex="-1">' + esc(M.err) + (M.validation || pending ? '' : '<div class="btn-row">' + (M.err === LINKED_ERR ? button('additional', 'Additional order') : button('retry', 'Try again')) + '</div>') + '</div>' : '') + pending + (msg ? '<p class="su-status' + (note ? ' su-leave-note' : '') + '"' + (note ? ' id="su-leave-note"' : '') + ' role="status">' + esc(msg) + '</p>' + (M.askedAfter && M.askedAfter.msg === msg && M.askedAfter.sid === M.sid ? M.askedAfter.html : '') : '');
  }
  function headerHTML() {
    return '<div class="su-head"><div><span class="eyebrow">Chef tools</span><h2 id="rtitle" tabindex="-1">' + (M.mode === 'manage' ? 'Suppliers &amp; pars' : 'Supplier order') + '</h2><p class="hint">' + (M.mode === 'manage' ? 'Current pars and manual items. Original PDF records and past orders stay unchanged.' : 'Choose a supplier, check its last order and build the next one.') + '</p></div><div class="btn-row">' + button('refresh', M.busy ? inkLabel('Refreshing...', 'orders') : 'Refresh', M.busy ? ' disabled' : '') + salesImportHTML() + '</div></div>' +
      (canEdit() ? '<nav class="chips su-tools" aria-label="Supplier tools"><button type="button" class="chip" data-su="order-mode" aria-pressed="' + (M.mode === 'order') + '">Supplier order</button><button type="button" class="chip" data-su="manage" aria-pressed="' + (M.mode === 'manage') + '">Manage catalogue</button></nav>' : '');
  }
  function sidebarHTML() {
    return '<aside class="su-side"><span class="label">Suppliers</span><nav aria-label="Suppliers">' + (M.suppliers || []).map(function (s) { var m = cutMark(s); return '<button type="button" class="chip su-pick" data-su="pick" data-sid="' + esc(s.id) + '" aria-pressed="' + (s.id === M.sid) + '"><span>' + esc(s.name) + (m ? '<em class="su-pick-cut' + (m.done ? ' done' : '') + '">' + esc(m.text) + '</em>' : '') + '</span><small>' + s.items.filter(function (i) { return !i.archived; }).length + '</small></button>'; }).join('') + '</nav>' + (canEdit() ? '<div class="su-side-bottom">' + smallButton('add-supplier', 'Add supplier') + '</div>' : '') + '</aside>';
  }
  function emptyHTML() { return '<div class="empty"><h3 class="h3">No supplier catalogue yet</h3><p>Supplier goods and pars are private. The head chef can import the checked catalogue or add a supplier here.</p>' + (canEdit() ? '<div class="btn-row">' + button('import', 'Import catalogue', '', true) + button('add-supplier', 'Add supplier') + '</div>' : '<p class="hint">Ask the head chef to import the supplier sheets.</p>') + '</div>'; }
  function currentPar(i) { return i.par === '' ? 'Not set' : i.par; }
  // the last order (already read) was recorded for this cut-off; a tick on the order list alone has no quantities
  function recordedFor(o) { var l = latest(); return !!(o && l && l.cutoffId === o.cutoffId && l.cutoffDay === o.day); }
  // The delivery day in kitchen words ("Wed 16 Dec"), and only when the cut-off's own line does not say it already
  function deliveryHTML(o) {
    if (!o.deliveryDay) return '';
    var words = window.LK_CUT && /^\d{4}-\d{2}-\d{2}$/.test(o.deliveryDay) ? window.LK_CUT.dateText(o.deliveryDay) : o.deliveryDay;
    return occurrenceLabel(o).indexOf(words) >= 0 ? '' : '<small>Delivery: ' + esc(words) + '</small>';
  }
  function cutoffHTML() {
    var o = occurrence(); if (!o) return '<p class="hint">No order cut-off linked to this draft.</p>';
    var already = !!o.done, key = occurrenceKey(o), ticked = already && !recordedFor(o);
    return '<section class="su-cutoff"><div><b>' + (ticked ? 'Ticked as ordered' : already ? 'An order is marked as placed' : 'Order cut-off') + '</b><span>' + esc(occurrenceLabel(o)) + '</span>' + (deliveryHTML(o)) + (ticked ? '<small>Ticked on the order list. Review records its quantities.</small>' : '') + '</div>' + (already ? smallButton('additional', M.additional === key ? 'Additional order selected' : 'Additional order') : '') + '</section>';
  }
  function latestHTML() {
    var h = hist(), o = latest();
    if (h.busy && !h.rows) return loading('Reading the latest supplier order...', 'orders');
    if (h.err) return readLine(h.err, 'data-su="history-retry"');
    return '<div class="su-latest"><b>' + (o ? 'Last order: ' + esc(dateText(o.at)) : 'No order recorded for this supplier yet') + '</b><span class="hint">' + (o ? o.lines.length + ' items. Each row shows when that item was last ordered in the loaded history.' : 'Last order quantities appear after an order is recorded here.') + '</span></div>';
  }
  function matchInfo() { try { return C.matchRequests(items(), M.requests || []); } catch (e) { return { matches: [], unmatched: [] }; } }
  function validationAttrs(field, id) {
    return M.validation && M.validation.field === field && M.validation.id === id ? ' aria-invalid="true" aria-describedby="su-order-error"' : '';
  }
  function entryError(field, i) {
    if (!validationAttrs(field, i.id)) return '';
    var unit = (field === 'qty' ? i.orderUnit : i.parUnit) || 'kg';
    return '<small class="su-entry-error" data-su-entry-error>' + esc(field === 'qty' ? (i.orderUnit ? 'Use a quantity above 0, e.g. 2 ' + unit + '.' : 'Enter a positive quantity, e.g. 2 or 2 kg.') : (i.parUnit ? 'Use zero or more, e.g. 0 ' + unit + '.' : 'Enter zero or more, e.g. 0 or 2 kg.')) + '</small>';
  }
  function entryInput(field, id) {
    return M.root && Array.prototype.filter.call(M.root.querySelectorAll('[data-sf="' + field + '"]'), function (el) { return el.getAttribute('data-i') === id; })[0];
  }
  function clearEntryError(field, id, value) {
    if (M.validation) {
      if (M.validation.field !== field || M.validation.id !== id) return;
      var i = item(id), valid = !String(value).trim() || (i && (field === 'qty' ? C.parseQuantity(value, i.orderUnit) : C.parseStock(value, i.parUnit)));
      if (!valid) return;
    }
    M.err = ''; M.validation = null;
    var alert = M.root.querySelector('#su-order-error'); if (alert) alert.remove();
    Array.prototype.forEach.call(M.root.querySelectorAll('[data-su-entry-error]'), function (el) { el.remove(); });
    Array.prototype.forEach.call(M.root.querySelectorAll('[data-sf][aria-invalid="true"]'), function (el) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); });
  }
  function reviewError(e) {
    M.err = e.message || 'Check each order quantity and unit.';
    var all = items(), index = all.findIndex(function (i) { return i.id === e.field; });
    if ((e.code === 'quantity' || e.code === 'stock') && index >= 0) {
      var search = M.root.querySelector('[data-sf="q"]');
      if (search && window.LK_UX && window.LK_UX.resetSearch) window.LK_UX.resetSearch(search);
      M.validation = { id: e.field, field: e.code === 'stock' ? 'stock' : 'qty' };
      M.q = ''; M.group = ''; M.filter = ''; M.page = Math.floor(index / 20);
    }
    draw();
    if (M.validation) { var el = entryInput(M.validation.field, M.validation.id); if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); } }
  }
  function itemCount(n) { return n + (n === 1 ? ' item' : ' items'); }
  function quantityText(q) { return !q.unit ? q.amount + ' (unit not set)' : q.qty; }
  function lastOrderHTML(found, h) {
    // A reference can come from an older batch, including a different order on the same kitchen day.
    // Compare the loaded immutable IDs. No history reads or draft changes are needed for the label.
    // An exact-ID replay after a failed history read proves that purchase, not which batch is newest.
    var kind = found && h.full ? found.order.id === h.rows[0].id ? 'latest' : 'earlier' : '';
    var meaning = kind === 'latest' ? 'In the latest recorded supplier order' : 'Not in the latest recorded supplier order';
    var out = '<div class="su-last"' + (kind ? ' data-order-kind="' + kind + '"' : '') + '><span class="su-mobile-label su-last-kind"' + (kind ? ' title="' + meaning + '"' : '') + '>' + (kind === 'latest' ? 'Latest order' : kind === 'earlier' ? 'Earlier order' : 'Last bought') + '</span>';
    if (!found) return out + esc(!h.rows ? h.busy ? 'Loading' : 'Not read' : !h.full ? 'Not read' : h.more ? 'Earlier orders not checked' : 'No order yet') + '</div>';
    var at = found.order.at, label = shortDate(at) + (T.day(at).slice(0, 4) !== day().slice(0, 4) ? ' ' + T.day(at).slice(0, 4) : '');
    var split = label.indexOf(' '), dow = label.slice(0, split + 1), date = label.slice(split + 1);
    return out + '<b>' + esc(quantityText(found.line)) + '</b><time datetime="' + esc(new Date(at).toISOString()) + '" title="' + esc(dateText(at) + (kind ? '. ' + meaning : '')) + '">' + (kind ? '<span class="su-last-wide">' + (kind === 'latest' ? 'Latest' : 'Earlier') + ' · </span>' : '') + '<span class="su-last-dow">' + esc(dow) + '</span>' + esc(date) + '</time></div>';
  }
  function orderUnitHint(i, d) { var unit = entryUnit('qty', i, d); return unit ? 'Order unit: ' + unit : String(d.qty[i.id] || '').trim() ? 'Unit not set' : 'Unit optional'; }
  /* Design A, step 2 (head chef, 3 Nov 2026): On hand sits on the row next to To order, and a counted top-up to par
     shows as a Use chip on its own row (the same Apply as the Suggestions panel; nothing fills by itself). */
  function topUp(i, d) {
    if (String(d.qty[i.id] || '').trim() || d.dismissed[i.id] || !String(d.stock[i.id] || '').trim()) return null;
    var p = null; try { p = C.suggestQuantity(i, latest(), d.stock[i.id] || '', fieldUnit('stock', i, d)); } catch (e) { p = null; }
    return p && p.kind === 'topup' ? p : null;
  }
  function stepper(i, d, input) {
    // − and + only where the order unit is confirmed, so a number always means that unit; typing still works
    if (!i.orderUnit) return input;
    return '<span class="su-step">' + '<button type="button" class="su-step-b" data-su="step" data-i="' + esc(i.id) + '" data-d="-1" aria-label="One less: ' + esc(i.name) + '">−</button>' + input +
      '<button type="button" class="su-step-b" data-su="step" data-i="' + esc(i.id) + '" data-d="1" aria-label="One more: ' + esc(i.name) + '">+</button></span>';
  }
  /* The To order box starts empty, with the last order's amount for the item as its grey hint (redesign step 3, 8 Nov
     2026, head chef: "the usual amount as a hint"; every-page.html e-supplier). A hint is never a value: nothing is
     ordered until a number is typed, + is tapped or Use is taken. With no last order it says e.g. 2, as before. */
  function rowHTML(i) {
    var d = draft(), h = hist(), found = h.rows && h.byItem[i.id], l = found && found.line, source = i.source || {}, match = matchInfo().matches.filter(function (m) { return m.itemId === i.id; })[0], top = M.sales.planner && (M.sales.planner.isOpen(i.id) || M.sales.planner.owns(i.id)) ? null : topUp(i, d);
    var stockUnit = entryUnit('stock', i, d), qtyInput = '<input class="search" data-sf="qty" data-i="' + esc(i.id) + '" aria-label="To order: ' + esc(i.name) + '" placeholder="' + esc(l ? quantityText(l) : 'e.g. 2') + '" value="' + esc(d.qty[i.id] || '') + '" maxlength="40"' + validationAttrs('qty', i.id) + '>';
    return '<div class="su-row" data-item="' + esc(i.id) + '"><details class="su-item"' + (M.openItems[i.id] ? ' open' : '') + '><summary><b>' + esc(i.name) + '</b><span class="hint">Pack: ' + esc(i.pack || 'Not set') + ' · Details</span></summary><div class="su-item-more"><dl><dt>Source</dt><dd>' + (i.manual ? 'Added manually' : esc(source.file) + ' · page ' + esc(source.page)) + '</dd><dt>Original PDF par</dt><dd>' + esc(i.manual ? 'Not applicable' : source.par === '' ? 'Not set' : source.par) + '</dd><dt>Par unit</dt><dd>' + esc(i.parUnit || 'Unconfirmed') + '</dd><dt>Order unit</dt><dd>' + esc(i.orderUnit || 'Unconfirmed') + '</dd></dl>' +
      '<p class="hint">Only compatible confirmed units or a verified pack conversion can produce a top-up.</p>' + (match ? '<p class="hint">Matched by the exact item name or an explicit alias. Check the staff order list before deciding the quantity.</p>' : '') + '</div></details>' +
      '<div class="su-par"><span class="su-mobile-label">Par</span><b>' + esc(currentPar(i)) + '</b><small>' + esc(i.parUnit || 'To confirm') + '</small></div>' + lastOrderHTML(found, h) +
      '<label class="su-qty"><span class="su-mobile-label">To order</span>' + stepper(i, d, qtyInput) + '<small class="hint">' + esc(orderUnitHint(i, d)) + '</small>' + entryError('qty', i) + '</label>' +
      '<div class="su-count">' + askedHTML(i, match, d, found) + '<label class="su-onhand"><span>On hand' + (stockUnit ? ' (' + esc(stockUnit) + ')' : String(d.stock[i.id] || '').trim() ? ' (unit not set)' : '') + '</span><input class="search" data-sf="stock" data-i="' + esc(i.id) + '" aria-label="Stock count: ' + esc(i.name) + '" placeholder="e.g. 4" value="' + esc(d.stock[i.id] || '') + '" maxlength="40"' + validationAttrs('stock', i.id) + '></label>' +
      (top ? '<button type="button" class="su-use" data-su="apply" data-i="' + esc(i.id) + '" title="' + esc(top.reason) + '" aria-label="Use top-up ' + esc(quantityText(top)) + ' for ' + esc(i.name) + '">Top up ' + esc(quantityText(top)) + ' · Use</button>' : '') + entryError('stock', i) + '</div>' + salesPlanHTML(i) + '</div>';
  }
  function suggestionsHTML() {
    var d = draft(), suggestions = items().map(function (i) { var p = C.suggestQuantity(i, latest(), d.stock[i.id] || '', fieldUnit('stock', i, d)); return p ? { item: i, pick: p } : null; }).filter(function (s) { return s && !d.dismissed[s.item.id] && !String(d.qty[s.item.id] || '').trim(); });
    var body = '<p class="hint">Suggestions need Apply. Previous quantities are a reference, not a demand forecast.</p>';
    if (!suggestions.length) body += '<p class="hint">' + (latest() ? 'No further suggestions. Review the quantities you need.' : 'Learning, no recommendation yet. Record an order or enter a stock count with compatible confirmed units.') + '</p>';
    body += suggestions.slice(0, 12).map(function (s) { return '<div class="su-suggestion"><div><b>' + esc(quantityText(s.pick)) + ' · ' + esc(s.item.name) + '</b><p class="hint">' + esc(s.pick.reason) + '</p></div><div class="btn-row">' + button('apply', 'Apply', ' data-i="' + esc(s.item.id) + '"') + smallButton('dismiss', 'Dismiss', ' data-i="' + esc(s.item.id) + '"') + '</div></div>'; }).join('');
    if (hist().full) { var same = (hist().rows || []).filter(function (o) { return T.dow(o.at) === T.dow(epoch()); }); body += '<p class="hint">Loaded history includes ' + same.length + ' previous orders on this weekday. Open their dated sheets to compare quantities.</p>'; }
    return '<section class="su-disclosure"><button type="button" class="su-disclosure-button" data-su="smart" aria-expanded="' + M.smart + '">Suggestions <span class="hint">' + (M.smart ? 'Hide' : 'Show') + '</span></button>' + (M.smart ? '<div class="su-disclosure-body">' + body + '</div>' : '') + '</section>';
  }
  function filterItems(manage) {
    var words = M.q.toLowerCase().trim().split(/\s+/), list = items(manage && M.includeArchived).filter(function (i) { return (!M.group || i.group === M.group) && words.every(function (w) { return (i.name + ' ' + i.pack + ' ' + (i.aliases || []).join(' ')).toLowerCase().indexOf(w) >= 0; }); });
    if (manage && M.tableSort && M.tableSort.direction) list = list.slice().sort(function (a, b) {
      function value(item) { return M.tableSort.column === 'name' ? item.name : window.LK_UX.cellValue(esc(M.tableSort.column === 'par' ? currentPar(item) : item.source && item.source.par || '')); }
      return window.LK_UX.compare(value(a), value(b)) * M.tableSort.direction;
    });
    return list;
  }
  function catalogueHeading(column, label) { return '<button type="button" class="ux-sort" data-su="sort" data-column="' + column + '">' + label + (M.tableSort && M.tableSort.column === column && M.tableSort.direction ? M.tableSort.direction === 1 ? ' ↑' : ' ↓' : ' ↕') + '</button>'; }
  function pager(list) {
    var pages = Math.ceil(list.length / 20); if (pages <= 1) return '';
    return '<div class="su-pager"><span class="hint">' + (M.page * 20 + 1) + ' to ' + Math.min(list.length, (M.page + 1) * 20) + ' of ' + list.length + ' items</span><div class="btn-row">' + button('previous', 'Previous', M.page ? '' : ' disabled') + button('next', 'Next', M.page + 1 < pages ? '' : ' disabled') + '</div></div>';
  }
  function toolbarHTML() {
    var groups = []; items(M.mode === 'manage').forEach(function (i) { if (i.group && groups.indexOf(i.group) < 0) groups.push(i.group); });
    var links = salesLinksButtonHTML();
    return '<div class="su-toolbar' + (links ? ' su-toolbar-sales' : '') + '">' + supplierSelect() + field('q', 'Find an item', M.q, { type: 'search', placeholder: 'Item name or alias', max: 180 }) + (M.mode === 'manage' ? button('add', 'Add item', '', true) : links) + '</div>' + (groups.length > 1 ? '<div class="chips su-groups"><button type="button" class="chip" data-su="group" data-group="" aria-pressed="' + !M.group + '">All items</button>' + groups.map(function (g) { return '<button type="button" class="chip" data-su="group" data-group="' + esc(g) + '" aria-pressed="' + (M.group === g) + '">' + esc(g) + '</button>'; }).join('') + '</div>' : '');
  }
  function linesHTML(lines) { return '<div class="su-lines">' + lines.map(function (l) { return '<div><span><b>' + esc(l.name) + '</b><small class="hint">Pack: ' + esc(l.pack || 'Not set') + '</small></span><strong>' + esc(quantityText(l)) + '</strong></div>'; }).join('') + '</div>'; }
  function reviewHTML() {
    var r = M.review;
    return '<section class="su-review"><h2 id="rtitle" tabindex="-1">Review order</h2>' + statusHTML() + '<p>' + esc(r.supplierName) + ' · ' + r.lines.length + ' items</p>' + linesHTML(r.lines) + '<p>Record this only after you have placed the supplier order. This page sends nothing to the supplier.</p>' + (r.occurrence ? '<p class="hint">' + (r.additional ? 'Additional order for ' : r.occurrence.done ? 'Records the quantities of the order ticked for ' : 'Completes only ') + esc(r.occurrence.label || r.occurrence.day) + '.</p>' : '<p class="hint">No reminder linked. This records the supplier history only.</p>') + '<div class="su-send"><b>1. Send it your usual way</b><div class="btn-row">' + (navigator.share ? button('share-review', 'Share order text', M.saving ? ' disabled' : '') : '') + button('copy-review', 'Copy order text', M.saving ? ' disabled' : '') + '</div><span class="hint">' + (navigator.share ? 'Share opens your phone\'s text, email or chat apps. ' : '') + 'The book sends nothing itself.</span></div>' +
      '<b class="su-then">2. Then record it here</b><div class="btn-row">' + button('record', M.saving ? inkLabel('Recording...') : r.checking ? inkLabel('Checking cut-off...', 'orders') : r.uncertain ? 'Confirm recording again' : 'Record order placed', M.saving || r.checking ? ' disabled aria-busy="true"' : r.recorded ? ' disabled' : '', true) + (r.recorded ? button('new-draft', 'Start new draft', M.saving ? ' disabled' : '') : '') + '</div></section>';
  }
  function historyView(rows) {
    var query = M.historyQ.trim().toLowerCase();
    var chosen = rows.find(function (o) { return o.id === M.historyId; }) || rows[0];
    var matches = query ? rows.filter(function (o) {
      var text = dateText(o.at) + ' ' + o.lines.map(function (l) { return l.name; }).join(' ');
      return text.toLowerCase().indexOf(query) >= 0;
    }) : rows;
    return { matches: matches, selected: matches.indexOf(chosen) >= 0 ? chosen : null };
  }
  function historyActionOrder(id) {
    var input = M.root.querySelector('[data-sf="historyQ"]');
    // The shared search may still be waiting to apply the words already typed in the box.
    if (!M.historyOpen || !input || input.value.trim() !== M.historyQ.trim()) return null;
    var selected = historyView(hist().rows || []).selected;
    return selected && selected.id === id ? selected : null;
  }
  function historyHTML() {
    if (!M.historyOpen) return '<section id="su-order-history" hidden></section>';
    var h = hist(), rows = h.rows || [], view = historyView(rows), selected = view.selected;
    var body = '<p class="hint">Last order on each item shows its latest recorded quantity and date in the loaded history.' + (h.more ? ' Choose Older orders to check items marked Earlier orders not checked.' : '') + '</p>'; if (h.busy) body += loading('Reading order history...', 'orders', h.rows ? 0 : 3);
    if (h.err) body += readLine(h.err, 'data-su="history-retry"');
    if (rows.length) {
      body += field('historyQ', 'Find an order', M.historyQ, { type: 'search', placeholder: 'Date or item name' });
      if (view.matches.length) {
        body += '<div class="su-history-dates">' + view.matches.map(function (o) {
          return '<button type="button" class="chip" data-su="history-order" data-id="' + esc(o.id) + '" aria-pressed="' + (o === selected) + '">' + esc(dateText(o.at)) + '</button>';
        }).join('') + '</div>';
        if (!selected) body += '<p class="hint" role="status">Choose an order to see its quantities.</p>';
      } else if (!h.busy) body += '<p class="empty" role="status">No loaded orders match your search.</p>';
    } else if (!h.busy && !h.err) body += '<p class="hint">No orders recorded for this supplier.</p>';
    if (selected) {
      var actionAttrs = ' data-id="' + esc(selected.id) + '"' + (selected.lines.length ? '' : ' disabled');
      body += '<h4>' + esc(dateText(selected.at)) + '</h4><p class="hint">' + selected.lines.length + ' items · Recorded by ' + esc(B().name(selected.by) || 'Chef') + '</p>' +
        (selected.inheritedFrom ? '<p class="hint">From the original ' + esc(selected.supplierName) + ' order, before these suppliers were separated. Only this supplier\'s items are shown.</p>' : '') +
        (selected.lines.length ? linesHTML(selected.lines) : '<p class="hint">No items for this supplier in that order.</p>') +
        '<div class="btn-row">' + button('reuse', 'Use quantities again', actionAttrs) + button('copy-history', 'Copy this order', actionAttrs) + '</div>';
      if (M.reuse === selected.id) body += '<div class="su-confirm"><p>Replace the quantities in this supplier draft with the order from ' + esc(dateText(selected.at)) + '? Other supplier drafts stay as they are.</p><div class="btn-row">' + button('reuse-confirm', 'Replace draft quantities', actionAttrs, true) + button('reuse-cancel', 'Cancel') + '</div></div>';
    }
    // what Copy order text or Use quantities again did, said here beside them, not at the top of a long page
    if (M.msg && M.msgAt === 'history') body = '<p class="su-status su-status-here" role="status">' + esc(M.msg) + '</p>' + body;
    if (h.more) body += '<div class="btn-row">' + button('history-more', 'Older orders', h.busy ? ' disabled' : '') + '</div>';
    return '<section id="su-order-history" class="su-disclosure" aria-labelledby="su-history-title"><div class="su-history-head"><h3 id="su-history-title" class="h3" tabindex="-1">Order history</h3>' + button('history-close', 'Back to draft') + '</div><div class="su-disclosure-body">' + body + '</div></section>';
  }
  // Counted below par: the same top-up maths as the Use chip, whether or not a quantity is typed yet
  function low(i, d) { if (!String(d.stock[i.id] || '').trim()) return false; try { var p = C.suggestQuantity(i, latest(), d.stock[i.id], fieldUnit('stock', i, d)); return !!(p && p.kind === 'topup'); } catch (e) { return false; } }
  function askedIds() { return M.requests ? matchInfo().matches.map(function (m) { return m.itemId; }) : null; }
  function shown(i, d) {
    if (M.filter === 'low') return low(i, d);
    if (M.filter === 'asked') { var a = askedIds(); return !a || a.indexOf(i.id) >= 0; }
    if (M.filter === 'inorder') return !!String(d.qty[i.id] || '').trim();
    return true;
  }
  function filterChips(d) {
    var all = items(), asked = askedIds(), count = function (f) { return all.filter(f).length; };
    /* No With sales chip (head chef, 1 Dec 2026: "too loud"). Sales planning sits on the linked rows instead. */
    var chips = [['', 'All', all.length], ['low', 'Below par', count(function (i) { return low(i, d); })]]
      .concat(asked ? [['asked', 'Asked for', count(function (i) { return asked.indexOf(i.id) >= 0; })]] : [])
      .concat([['inorder', 'In this order', count(function (i) { return !!String(d.qty[i.id] || '').trim(); })]]);
    if (M.filter === 'asked' && !asked) M.filter = '';
    // Asked for once today's staff requests are read (on opening a supplier, 3 Dec 2026); no Staff requests chip
    return '<div class="chips su-filters" role="group" aria-label="Show items">' + chips.map(function (c) { return '<button type="button" class="chip" data-su="filter" data-f="' + c[0] + '" aria-pressed="' + (M.filter === c[0]) + '">' + c[1] + ' <span class="su-n">' + c[2] + '</span></button>'; }).join('') + '</div>';
  }
  /* What staff asked for (staff requests council, R, owner 3 Dec 2026, docs/supplier-requests-options/brief.md): today's
     unfilled staff order lines are read once when a supplier opens (B().requests(), one query, kept for the day in
     M.requests and shared by every supplier) and shown on each matched item's own row (askedHTML()). A failed read is
     one line above the rows and never looks like no requests. Requests that match nothing here are named below the
     list. Nothing on this page ticks a request: that stays on the Order list (9 Nov 2026). */
  function requestsFailHTML() { return M.requestsError && !M.requestsBusy ? readLine(M.requestsError, 'data-su="requests-retry"') : ''; }
  function unmatchedHTML() {
    if (!M.requests || M.requestsBusy) return sameDoneHTML();
    var un = matchInfo().unmatched.filter(function (r) { return String(r.text || '').trim(); });
    if (!un.length) return sameDoneHTML();
    // Same as... (chef first, 3 Dec 2026, docs/chef-first.md): a chef who may change the catalogue links a request's
    // name to an item here, instead of Manage catalogue, the item, More item details. Offered only for a name no item
    // of this supplier has yet; one button per name, however many people asked for it.
    var offer = [];
    un.forEach(function (r) { var t = String(r.text).trim(); if (sameAsOffered(t) && offer.indexOf(t) < 0) offer.push(t); });
    return '<div class="su-unmatched-box"><p class="su-unmatched"><b>Staff requests not on this list:</b> ' + un.map(function (r) { return esc(String(r.text).trim() + (r.qty ? ' ' + String(r.qty).trim() : '')); }).join(', ') + '. They stay on the <a href="#/orders">Order list</a>.</p>' +
      (offer.length ? '<div class="su-same-row">' + offer.map(function (t) { return '<button type="button" class="p-x su-same" data-su="same-as" data-t="' + esc(t) + '"' + (M.saving ? ' disabled' : '') + ' aria-expanded="' + (M.sameAs && M.sameAs.text === t ? 'true' : 'false') + '">' + esc(t) + ' is on this list as...</button>'; }).join('') + '</div>' : '') +
      samePickHTML() + sameDoneHTML() + '</div>';
  }
  function sameKey(t) { try { return C.normaliseName(String(t || '')); } catch (e) { return ''; } }
  function sameAsOffered(t) {
    var key = sameKey(t);
    return !!key && canEdit() && !items().some(function (i) { return [i.name].concat(i.aliases || []).some(function (n) { return sameKey(n) === key; }); });
  }
  function samePickHTML() {
    var a = M.sameAs; if (!a || !sameAsOffered(a.text)) return '';
    var words = String(a.q || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    var list = items().filter(function (i) { var hay = (i.name + ' ' + i.pack + ' ' + (i.aliases || []).join(' ')).toLowerCase(); return words.every(function (w) { return hay.indexOf(w) >= 0; }); });
    var shown = list.slice(0, 8);
    return '<div class="su-same-pick" role="group" aria-labelledby="su-same-label"><label id="su-same-label" for="su-same-q">' + esc(a.text) + ' is the same as</label>' +
      '<input id="su-same-q" class="nb-in" type="search" data-sf="sameQ" autocomplete="off" maxlength="80" placeholder="Type part of the item name" value="' + esc(a.q || '') + '">' +
      '<div class="su-same-list">' + (shown.length ? shown.map(function (i) { return '<button type="button" class="p-x su-same-item" data-su="same-pick" data-i="' + esc(i.id) + '"' + (M.saving ? ' disabled' : '') + '>' + esc(i.name) + (i.pack ? ' <span class="hint">' + esc(i.pack) + '</span>' : '') + '</button>'; }).join('') : '<p class="hint">No item on this list matches. Try fewer letters.</p>') +
      (list.length > shown.length ? '<p class="hint">' + (list.length - shown.length) + ' more. Type more of the name.</p>' : '') + '</div>' +
      '<button type="button" class="p-x" data-su="same-cancel">Not on this list</button></div>';
  }
  function sameDoneHTML() {
    var d = M.sameDone; if (!d || d.sid !== M.sid) return '';
    return '<p class="su-same-done" role="status" tabindex="-1">' + (d.undone ? esc(d.text) + ' is no longer linked to ' + esc(d.name) + '.' : esc(d.text) + ' now matches ' + esc(d.name) + '. Its request shows on that row.' + (canEdit() ? ' <button type="button" class="p-x" data-su="same-undo"' + (M.saving ? ' disabled' : '') + '>Undo</button>' : '')) + '</p>';
  }
  // Adds or takes back one other name on one item, through the same versioned catalogue save as an item edit (one
  // transaction; its audit keeps who and when). No read before it: the catalogue in hand carries its version.
  function sameLink(id, text, undo) {
    if (!canEdit() || M.saving) return;
    var s = supplier(), i = item(id); if (!s || !i) return;
    var key = sameKey(text), al = (i.aliases || []).slice();
    if (undo) al = al.filter(function (n) { return sameKey(n) !== key; });
    else {
      if (!sameAsOffered(text)) { M.sameAs = null; draw(); return; }
      if (al.length >= 12) { M.err = i.name + ' already has 12 other names. Take one off in Manage catalogue first.'; draw(); return; }
      al.push(String(text).trim());
    }
    var next = s.items.map(function (x) { return x.id === id ? Object.assign({}, x, { aliases: al }) : x; });
    M.saving = true; M.err = ''; M.msg = ''; draw(); var g = generation, sid = s.id;
    store.saveCatalogue(s.id, s.v, { items: next }, { itemId: id, action: undo ? 'alias-undo' : 'alias' }).then(function (saved) {
      if (g !== generation) return; rememberSupplier(saved); M.saving = false; M.sameAs = null;
      M.sameDone = { sid: sid, id: id, text: String(text).trim(), name: i.name, undone: !!undo };
      draw(); var done = M.root && M.root.querySelector('.su-same-done'); if (done) done.focus({ preventScroll: false });
    }, function (e) { if (g === generation) { M.saving = false; M.err = errorText(e); draw(); } });
  }
  function askedQty(r, i) { var q = null; try { q = r.qty ? C.parseQuantity(String(r.qty), '') : null; } catch (e) { q = null; } return q && q.unit && i.orderUnit && C.normaliseUnit(q.unit) === C.normaliseUnit(i.orderUnit) ? q : null; }
  // Use is offered for one request in the item's order unit, with nothing typed yet, and only while the item has no
  // order newer than the request (so a request that rolled over is not ordered twice). Two requests, another unit or
  // no amount show the words only.
  function askedUse(i, match, d, found) {
    if (!match || match.requests.length !== 1 || String(d.qty[i.id] || '').trim()) return null;
    var r = match.requests[0];
    if (found && found.order && (typeof r.addedAt !== 'number' || found.order.at > r.addedAt)) return null;
    return askedQty(r, i);
  }
  function askedHTML(i, match, d, found) {
    if (!match) return '';
    var rs = match.requests.slice().sort(function (x, y) { return (x.addedAt || 0) - (y.addedAt || 0); }), qs = rs.map(function (r) { return String(r.qty || '').trim(); }), given = qs.filter(Boolean);
    var same = given.length === rs.length && given.every(function (q) { return q === given[0]; });
    var what = !given.length ? ', no amount given' : same && rs.length > 1 ? ' <b>' + esc(given[0]) + '</b> ' + (rs.length === 2 ? 'twice' : rs.length + ' times') : ' ' + given.map(function (q) { return '<b>' + esc(q) + '</b>'; }).join(' and ');
    var names = rs.map(function (r) { return String(r.addedBy || 'Staff'); }), one = names.every(function (n) { return n === names[0]; });
    var at = function (r) { return typeof r.addedAt === 'number' ? T.clock(r.addedAt) : ''; };
    var who = one ? esc(names[0]) + ' ' + rs.map(at).filter(Boolean).map(esc).join(' and ') : rs.map(function (r, k) { return esc(names[k]) + (at(r) ? ' ' + esc(at(r)) : ''); }).join(' and ');
    var other = i.orderUnit && given.length && rs.some(function (r) { return r.qty && !askedQty(r, i); }) ? ' · ordered by the ' + esc(i.orderUnit) : '';
    var use = askedUse(i, match, d, found);
    return '<span class="su-asked-line">Asked' + what + ' · ' + who.trim() + other + (use ? '<button type="button" class="su-use su-ask-use" data-su="ask-use" data-i="' + esc(i.id) + '" aria-label="Use ' + esc(use.qty) + ' for ' + esc(i.name) + ', as staff asked">Use ' + esc(use.qty) + '</button>' : '') + '</span>';
  }
  function askUse(id) {
    var d = draft(), i = item(id), h = hist(), found = h.rows && h.byItem[id], match = i && matchInfo().matches.filter(function (m) { return m.itemId === id; })[0], q = i && askedUse(i, match, d, found);
    if (!q) { redrawRow(id); return; }
    d.qty[id] = q.qty; d.units.qty[id] = q.unit; delete d.suggestions[id]; salesCancelReplacement(id); M.review = null; clearEntryError('qty', id, q.qty); M.msg = ''; redrawRow(id);
    try { P.book().say(i.name + ': ' + q.qty + ' added, as staff asked. Tick the request on the Order list once it is ordered.'); } catch (e) {}
  }
  /* After Record: one line from the requests already held, with no second read and no open count (that stays on the
     Order list): how many recorded items staff asked for, and any ordered for less than asked in the same unit. */
  function recordedAskedHTML(s, lines) {
    if (!M.requests || !s) return '';
    var m; try { m = C.matchRequests(s.items, M.requests).matches; } catch (e) { return ''; }
    var by = Object.create(null); m.forEach(function (x) { by[x.itemId] = x; });
    var hit = (lines || []).filter(function (l) { return by[l.itemId]; });
    if (!hit.length) return '';
    var less = hit.map(function (l) {
      var it = (s.items || []).filter(function (x) { return x.id === l.itemId; })[0] || { name: l.name || '' }, sum = 0, ok = l.unit && by[l.itemId].requests.every(function (r) { var q = null; try { q = r.qty ? C.parseQuantity(String(r.qty), '') : null; } catch (e) { q = null; } if (!q || !q.unit || C.normaliseUnit(q.unit) !== C.normaliseUnit(l.unit)) return false; sum += q.amount; return true; });
      if (!ok || !(l.amount < sum)) return '';
      var asked = by[l.itemId].requests.length === 1 ? String(by[l.itemId].requests[0].qty).trim() : String(Math.round(sum * 1000) / 1000) + ' ' + l.unit;
      return ' ' + esc(it.name) + ': ' + esc(l.qty || l.amount + ' ' + l.unit) + ' ordered, ' + esc(asked) + ' asked.';
    }).join('');
    return '<p class="su-asked-after">' + (hit.length === 1 ? 'Staff asked for one of these items' : 'Staff asked for ' + hit.length + ' of these items') + '. Tick ' + (hit.length === 1 ? 'it' : 'them') + ' on the <a href="#/orders">Order list</a> once ' + (hit.length === 1 ? 'it is' : 'they are') + ' ordered.' + less + '</p>';
  }
  /* One list (design A, 4 Nov 2026), measured with 300 example items on a phone-speed CPU (Chrome at 4x slower):
     redrawing the whole sheet for a keystroke in On hand took about 700 ms; changing only that row takes about 45 ms,
     and skipping rows that are off screen (content-visibility on .su-row in css/app.css) keeps a full redraw near
     345 ms. So On hand, Use, − and + change only their row and the counts. Filters, search, supplier changes and an
     open Suggestions panel still draw the whole sheet. */
  function rowEl(id) { return M.root ? Array.prototype.filter.call(M.root.querySelectorAll('.su-row'), function (r) { return r.getAttribute('data-item') === id; })[0] : null; }
  function swap(el, html) { var t = document.createElement('div'); t.innerHTML = html; var n = t.firstElementChild; if (el && n) el.parentNode.replaceChild(n, el); return n; }
  /* On a phone the filter chips scroll sideways. A pressed chip further along (With sales) is scrolled into view after
     each redraw, so the list is never filtered without a readable sign. Sideways only: the page does not move. */
  function keepChipInView() {
    var row = M.root && M.root.querySelector('.su-filters'), chip = row && row.querySelector('[data-su="filter"][aria-pressed="true"]');
    if (!chip || row.scrollWidth <= row.clientWidth) return;
    var r = row.getBoundingClientRect(), c = chip.getBoundingClientRect(), edge = r.left + r.width * 0.86;   // the row fades from 86 %
    if (c.right > edge) row.scrollLeft += c.right - edge;
    else if (c.left < r.left) row.scrollLeft -= r.left - c.left;
  }
  function refreshCounts() {
    var d = draft(), n = Object.keys(d.qty).filter(function (k) { return String(d.qty[k]).trim(); }).length, f = M.filter;
    var chips = M.root.querySelector('.su-filters'); if (chips) swap(chips, filterChips(d));
    // A chip that dropped its own filter (the sales report reading again, or gone) shows every item again, list included
    if (M.filter !== f) { draw(); return; }
    keepChipInView();
    var count = M.root.querySelector('.su-order-actions:not(.su-dock-linking) > .hint'); if (count) count.textContent = itemCount(n) + ' in this supplier draft';
    var rb = M.root.querySelector('[data-su="review"]'); if (rb) rb.disabled = !n;
  }
  function redrawRow(id) {
    var row = rowEl(id), i = item(id);
    if (!row || !i || M.smart || M.mode !== 'order' || activeTask()) { draw(); return; }
    // the focus and caret come back to the same box or button in the new row; after Use, to its To order box
    var a = document.activeElement, inRow = !!a && row.contains(a), sf = inRow && a.getAttribute('data-sf'), su = inRow && a.getAttribute('data-su'), dd = inRow && a.getAttribute('data-d');
    var pos = sf && typeof a.selectionStart === 'number' ? [a.selectionStart, a.selectionEnd] : null;
    var next = swap(row, rowHTML(i));
    var target = sf ? next.querySelector('[data-sf="' + sf + '"]') : su ? (next.querySelector('[data-su="' + su + '"]' + (dd ? '[data-d="' + dd + '"]' : '')) || next.querySelector('[data-sf="qty"]')) : null;
    if (target) { target.focus({ preventScroll: true }); if (pos) try { target.setSelectionRange(pos[0], pos[1]); } catch (e) {} }
    refreshCounts();
  }
  // Category jumps on one list: a chip per category, likely few first (in catalogue order), the counts beside them
  function jumpsHTML(list) {
    var cats = []; list.forEach(function (i) { var c = i.category || 'Other items'; var x = cats.filter(function (y) { return y[0] === c; })[0]; if (x) x[1]++; else cats.push([c, 1]); });
    if (cats.length < 2) return '';
    return '<nav class="chips scroll su-jumps" aria-label="Jump to a category">' + cats.map(function (c) { return '<button type="button" class="chip" data-su="jump" data-cat="' + esc(c[0]) + '">' + esc(c[0]) + ' <span class="su-n">' + c[1] + '</span></button>'; }).join('') + '</nav>';
  }
  /* The Prep list's phone rule (work pages design A, Clean notebook, #464): the list first, extras folded to one line.
     Under 900 px the cut-off card and the last order fold into this line; from 900 px both show open (css/app.css). */
  // "Mon 2 Nov" in kitchen time, no comma, so the line stays short
  function shortDate(ms) {
    if (typeof ms !== 'number' || !isFinite(ms)) return '';
    var f = function (o) { return new Intl.DateTimeFormat('en-AU', Object.assign({ timeZone: 'Australia/Brisbane' }, o)).format(new Date(ms)); };
    return f({ weekday: 'short' }) + ' ' + f({ day: 'numeric' }) + ' ' + f({ month: 'short' });
  }
  function infoHTML() {
    // it opens by itself when something needs a look: an order already marked as placed (Additional order lives
    // in the card) or a last order that could not be read; a tap on the line decides after that
    var o = occurrence(), h = hist(), l = latest(), parts = [], attn = !!h.err || !!(o && o.done), open = M.infoOpen === null ? attn : M.infoOpen;
    // which delivery is ordered, in green, the same words as the supplier chip (cutMark(), 17 Nov 2026)
    var mark = o && o.done ? { done: true, text: orderedText(o) } : cutMark(supplier()), green = !!(mark && mark.done);
    // short enough for one line on a phone: "Order by 15:00 today", or the weekday when it closes on another day
    if (green) parts.push(mark.text);
    else if (o) parts.push('Order by ' + (typeof o.at === 'number' ? T.clock(o.at) + (T.day(o.at) === day() ? ' today' : ' ' + new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'short' }).format(new Date(o.at))) : occurrenceLabel(o)));
    // "last" alone beside the longer green words, so the line stays one line on a 390 px phone
    parts.push(h.busy && !h.rows ? 'reading the last order' : h.err ? 'last order not read' : l ? (green ? 'last ' : 'last order ') + shortDate(l.at) : 'no order recorded yet');
    var line = parts.join(' · ');
    return '<div class="su-info' + (open ? ' open' : '') + '"><button type="button" class="su-info-line' + (attn ? ' attn' : '') + (green ? ' done' : '') + '" data-su="info" aria-expanded="' + open + '" aria-controls="su-info-body"><span>' + esc(line.charAt(0).toUpperCase() + line.slice(1)) + '</span><span class="su-info-more" aria-hidden="true">' + (open ? 'Less' : 'More') + '</span></button>' +
      '<div id="su-info-body" class="su-info-body">' + cutoffHTML() + latestHTML() + '</div></div>';
  }
  var SALES_VENUE = 'Leichhardt Hotel', SALES_PAGE = 20;
  var salesCoreLoad = null, salesReportLoad = null;
  function blankSales() {
    return { ready: false, reading: false, readingFile: false, data: null, calc: null, problem: '', note: '',
      planner: null, plannerLoading: false, planProblem: '', preview: null, link: null, opened: false, all: false, q: '', page: 0, replace: null, stale: false,
      file: null, portionHint: null, ticked: new Set(), undo: null, alike: null, cards: '' };
  }
  function salesEnabled() { return window.LK_SUPPLIER_SALES_ENABLED === true; }
  function salesCore() { return window.LK_SUP_SALES_CORE; }
  function salesWithAssets() {
    if (!salesCoreLoad) salesCoreLoad = (salesCore() && salesCore().prepareHistory && salesCore().planPortionMap && salesCore().coverDays && salesCore().cardPlan && salesCore().cardShort && salesCore().lineUpdate && salesCore().sameLink && salesCore().cutEach ? Promise.resolve() : A.load('js/supplier-sales-core.js?v=13')).then(function () {
      if (!salesCore() || salesCore().API !== 1) throw { code: 'version' };
    }).catch(function (e) { salesCoreLoad = null; throw e; });
    return salesCoreLoad;
  }
  function loadSales(force) {
    var sale = M.sales;
    if (!salesEnabled() || !store || !canRead() || M.mode !== 'order' || (!supplier() && M.route.upload !== 'sales') || cutCard() || sale.reading || (!force && (sale.ready || sale.problem))) return;
    var g = generation, key = ctx();
    var prior = sale.data, hadProblem = !!sale.problem;
    sale.reading = true; sale.problem = '';
    syncSalesImport();
    // One private document on entering Supplier order or on Refresh. All supplier rows and links reuse this read.
    return salesWithAssets().then(function () {
      if (g !== generation || key !== ctx() || !store) throw { code: 'context' };
      return store.loadSales();
    }).then(function (saved) {
      if (g !== generation || key !== ctx()) return;
      sale.data = saved; sale.calc = null; sale.ready = true; sale.reading = false; sale.replace = null;
      // a dish linked to a supplier item is what a card can change: with none, no look and no read
      if (saved && saved.links.some(function (l) { return l.parts.length; })) checkCards(sale); else { cardsToken++; sale.cards = ''; }
      if (sale.stale) {
        sale.stale = false;
        if (sale.preview) sale.preview.baseV = saved ? saved.v : 0;
        if (sale.link) { sale.link.baseV = saved ? saved.v : 0; sale.link.problem = ''; sale.link.note = 'Latest links loaded. Check this dish, then save again.'; }
        else sale.note = 'Latest sales links loaded. Check your changes, then save again.';
      }
      if (sale.planner && force) sale.planner.refresh();
      ensurePlanner(false);   // loads the planner script once a report is in; no read until a chef asks
      // An empty snapshot only enables the import button. Keep an existing order field or history control in place.
      if (!saved && !prior && !hadProblem && M.route.upload !== 'sales') syncSalesImport();
      else draw();
    }, function (e) {
      if (g !== generation || key !== ctx()) return;
      sale.reading = false; sale.ready = false;
      sale.problem = readText(e, 'the sales report and links'); draw();
    });
  }
  function salesResults() {
    var sale = M.sales;
    if (!sale.ready || sale.reading || !sale.data || !sale.data.report || !salesCore()) return null;
    if (!sale.calc || sale.calc.catalogue !== M.suppliers) {
      var data = sale.data, core = salesCore();
      sale.calc = {
        catalogue: M.suppliers,
        result: core.suggest(data.report, data.links, M.suppliers || []),
        links: new Map(data.links.map(function (l) { return [core.nameKey(l.name), l]; }))
      };
    }
    return sale.calc;
  }
  /* A recipe card changed after its dish was linked (head chef 14 Dec 2026, docs/sales-links-recipe-options/brief.md).
     The cards are compared only once this phone has looked for the head chef's recipe changes after the sales links
     came in: a look that started after them and ended well. Otherwise a card changed again on another phone could be
     read as it was, and a line said that is no longer on the card. The look is js/prep.js rxSync(): book/index, 1 read,
     and the recipes whose version changed. It runs once per sales read (when a dish is linked to an item), never in a
     loop. A look that failed leaves the cards unsaid until the book's next look ends well
     (the lk-rx-status listener at the foot of this file): no read of its own.
     The answer: 'ok', 'later' (it could not start: within a minute of a failed look), 'fail' (it ended badly, or had
     not ended after 20 seconds) or 'wait' (a look that started before was still running after 20 seconds: it read the
     changes before the sales links came in, so it never says the cards; when it ends this phone looks once more, or when
     the page opens again if it ended while the page was closed. Also when the page closed before this phone's own look
     could start: nothing is read with the page closed). */
  var cardsToken = 0, CARDS_WAIT = 20000;
  function freshCards() {
    if (!P || typeof P.rxSync !== 'function' || typeof P.rxState !== 'function' || !window.LK_RX) return Promise.resolve('later');
    return B().ready().then(function () {
      return new Promise(function (resolve) {
        var started = false, done = false, limit = setTimeout(function () { finish(started ? 'fail' : 'wait'); }, CARDS_WAIT);
        function finish(how) { if (done) return; done = true; clearTimeout(limit); window.removeEventListener('lk-rx-status', hear); resolve(how); }
        function go() {
          if (started || done || P.rxState() === 'loading') return;   // a look already running: ours starts when it ends
          if (!M.root) { finish('wait'); return; }   // the page closed while it waited: it looks when the page opens again
          P.rxSync(true);
          if (!started) finish('later');   // it could not start: a minute after a failed look, or not signed in
        }
        function hear() {
          var st = P.rxState();
          if (st === 'loading') { started = true; return; }
          if (started) finish(st === 'ok' ? 'ok' : 'fail'); else setTimeout(go, 0);
        }
        window.addEventListener('lk-rx-status', hear);
        go();
      });
    }).catch(function () { return 'fail'; });
  }
  function checkCards(sale) {
    var mine = ++cardsToken;
    sale.cards = 'checking';
    freshCards().then(function (how) {
      if (mine !== cardsToken || sale !== M.sales || sale.cards !== 'checking') return;
      sale.cards = how === 'ok' ? 'ok' : how === 'wait' ? 'wait' : 'no';
      if (sale.calc) { sale.calc.short = null; sale.calc.trims = null; }
      if (how === 'ok' && M.root) draw();
      else if (how === 'wait') cardsWaitOver(sale);   // the earlier look ended as the limit came: look now
    });
  }
  // 'wait' and the earlier look has ended, perhaps while this page was closed: look once more (1 read). Only with the
  // page open; checkCards() sets 'checking' at once, so one read for each wait
  function cardsWaitOver(sale) {
    if (!sale.ready || sale.cards !== 'wait' || !M.root || !canRead() || !P || typeof P.rxState !== 'function' || P.rxState() === 'loading') return false;
    checkCards(sale);
    return true;
  }
  // The same lines, as a card is drawn: amount, name, note and house recipe
  function salesSameLines(a, b) {
    var x = a && a.ingredients || [], y = b && b.ingredients || [], t = function (v) { return String(v || ''); };
    return x.length === y.length && x.every(function (i, n) { var j = y[n]; return !!j && t(i.q) === t(j.q) && t(i.name) === t(j.name) && t(i.note) === t(j.note) && t(i.link) === t(j.link); });
  }
  // The head chef's changes the book shows on this phone, by card: none until the look above ended well, none when the
  // phone shows js/data.js alone after a failed draw
  function salesCardChanges() {
    var X = window.LK_RX, out = new Map();
    if (M.sales.cards !== 'ok' || !X || typeof X.changes !== 'function' || typeof X.pristine !== 'function' || X.skipped()) return out;
    var shown = new Map(salesRecipes().filter(function (r) { return r && r.id; }).map(function (r) { return [r.id, r]; })), all = X.changes() || {};
    Object.keys(all).forEach(function (id) {
      var c = all[id], card = shown.get(id), mine = c && c.r && !c.off && !c.removed && card ? X.tidy(clone(c.r), id) : null;
      if (!mine || !salesSameLines(mine, card)) return;
      // folded into js/data.js by the nightly fold: the card before is gone, so the line goes by its supplier item
      var before = X.sameAsFile(id) ? null : X.pristine(id);
      var same = !!c.base && c.base === X.fingerprint(id);
      // moved: the file's card is surely the card before only for the first change on this file. The owner's newer card
      // may wait for the head chef's choice, and a later save (Keep mine) stamps the newer file as its base
      out.set(id, { before: before, exact: !!before && c.v === 1 && c.src === 'book' && same, moved: !(same && c.v === 1), v: c.v, upd: c.upd, by: c.by });
    });
    return out;
  }
  function salesShort() {
    var calc = salesResults(), core = salesCore();
    if (!calc || typeof core.cardShort !== 'function' || M.sales.cards !== 'ok') return new Map();
    if (!calc.short) calc.short = core.cardShort(M.sales.data.links, salesRecipes(), salesCardChanges());
    return calc.short;
  }
  // The trims saved links show, worked out with the dishes whose card changed under their link (salesShort()): those
  // give only the trims saved with their card line. Worked out again when the cards are looked at again.
  function salesTrims() { return salesCore().trimMemory(M.sales.data.links, salesRecipes(), M.suppliers || [], salesShort()); }
  function salesDate(date) { return window.LK_CUT ? window.LK_CUT.dateText(date) : date; }
  // Above Link from the recipe cards: how many dishes still to link a card can answer, worked out once per sales save
  function salesCardsLine() {
    var calc = salesResults(), core = salesCore();
    if (!calc || typeof core.cardWeek !== 'function') return '';
    if (!calc.cards) calc.cards = core.cardWeek(M.sales.data.report, M.sales.data.links, salesRecipes());
    var w = calc.cards, likely = w.ask.reduce(function (n, g) { return n + g.names.length; }, 0), named = w.byName.length, again = (w.again || []).length;
    var dishes = function (n) { return n + ' dish' + (n === 1 ? '' : 'es'); };
    // linked before the book kept the card line (head chef, 15 Dec 2026): filled again there, a raised card offers Update
    var old = again ? ' ' + dishes(again) + ' linked before can be brought up to date from ' + (again === 1 ? 'its card' : 'their cards') + '.' : '';
    if (!likely && !named) return old ? '<p class="hint su-cards-line">' + esc(old.slice(1)) + '</p>' : '';
    var words = likely && named ? dishes(likely) + ' look' + (likely === 1 ? 's' : '') + ' like a recipe card and ' + named + ' match' + (named === 1 ? 'es' : '') + ' one by name.' :
      likely ? dishes(likely) + ' look' + (likely === 1 ? 's' : '') + ' like a recipe card.' : dishes(named) + ' match' + (named === 1 ? 'es' : '') + ' a recipe card by name.';
    return '<p class="hint su-cards-line">' + esc(words + ' Link them in one go.' + old) + '</p>';
  }
  function salesPeriod(report) {
    return salesDate(report.start) + ' to ' + salesDate(report.end) + ' ' + report.end.slice(0, 4);
  }
  function salesVenueKey(name) { return C.normaliseName(name).replace(/ hotel$/, ''); }
  function salesError(e, fallback) {
    return e && (e.field || /^sales[-_]/.test(e.code || '') || e.code === 'invalid') && e.message ? e.message : fallback;
  }
  function showSalesFile(file) {
    if (!file || !salesEnabled() || !canEdit() || !M.sales.ready || M.sales.reading || M.sales.readingFile || M.saving) return;
    var sale = M.sales, g = generation, key = ctx();
    sale.readingFile = true; sale.problem = ''; sale.note = ''; sale.preview = null; sale.link = null; sale.portionHint = null;
    sale.file = /\.xlsx$/i.test(file.name) ? file : null; draw();
    if (!salesReportLoad) salesReportLoad = (window.LK_SUP_SALES_REPORT && window.LK_SUP_SALES_REPORT.planning === 1 && window.LK_SUP_SALES_REPORT.portion === 1 ? Promise.resolve() : A.load('js/supplier-sales-report.js?v=3')).then(function () {
      if (!window.LK_SUP_SALES_REPORT || window.LK_SUP_SALES_REPORT.api !== 1) throw { code: 'version' };
      return window.LK_SUP_SALES_REPORT;
    }).catch(function (e) { salesReportLoad = null; throw e; });
    salesReportLoad.then(function (reader) {
      // Trading dates are always read, so each published week joins the planning history (head chef, 1 Dec 2026).
      return reader.parse(file, reader.planning === 1 ? { planning: true } : undefined);
    }).then(function (parsed) {
      if (g !== generation || key !== ctx() || !canEdit()) return;
      sale.readingFile = false;
      if (parsed.venue && salesVenueKey(parsed.venue) !== salesVenueKey(SALES_VENUE)) {
        sale.problem = 'This sales report is for ' + parsed.venue + '. Choose the report for ' + SALES_VENUE + '.';
      } else {
        sale.preview = { days: parsed.days || [], daysNotice: parsed.daysNotice, name: file.name, rows: parsed.rows, adjustments: parsed.adjustments || [], exclude: false,
          venue: parsed.venue, venueOK: !!parsed.venue, start: parsed.start, end: parsed.end,
          startKnown: !!parsed.start, endKnown: !!parsed.end,
          baseV: sale.data ? sale.data.v : 0 };
      }
      if (sale.preview) needPlanning();
      draw(); focusBack(sale.preview ? '#su-sales-preview' : '#su-sales-status');
    }, function (e) {
      if (g !== generation || key !== ctx()) return;
      sale.readingFile = false;
      sale.problem = e && typeof e.message === 'string' ? e.message : 'Could not read this sales report. Choose a CSV or XLSX file and try again.';
      draw(); focusBack('#su-sales-status');
    });
  }
  /* Sales planning is the book's sales view (head chef, 1 Dec 2026: "Send it live. Everything else is just too loud").
     The planner opens with the supplier sheet once a report is in. It reads nothing until a chef opens Sales links,
     an import or Plan order or prep: then one query for up to eight weeks. */
  function dropPlanner() {
    var sale = M.sales;
    sale.plannerLoading = false; sale.planProblem = '';
    if (sale.planner) sale.planner.reset();
    sale.planner = null;
    if (sale.replace) sale.replace = null;
  }
  function needPlanning() {
    var sale = M.sales;
    if (sale.planner) sale.planner.need(); else ensurePlanner(true);
  }
  function ensurePlanner(want) {
    var sale = M.sales;
    if (!salesEnabled() || !canRead() || !sale.ready || sale.planner || sale.plannerLoading) return;
    if (!want && !(sale.data && sale.data.report)) return;
    var g = generation, key = ctx();
    function active() { return generation === g && key === ctx() && M.sales === sale && canRead(); }
    sale.plannerLoading = true; sale.planProblem = '';
    (async function () {
      // api 3: each linked row answers from sales (17 Dec 2026). An older copy in memory cannot draw it, so the new one is loaded.
      if (!window.LK_SUP_PLANNING || window.LK_SUP_PLANNING.api !== 3) await A.load('js/supplier-planning.js?v=4');
      if (!active()) return;
      if (!window.LK_SUP_PLANNING || window.LK_SUP_PLANNING.api !== 3 || typeof salesCore().coverDays !== 'function' || typeof store.loadSalesWeeks !== 'function') throw Error('Reload the book for sales planning.');
      sale.planner = window.LK_SUP_PLANNING.create({
        esc: esc, button: button, field: field, active: active, draw: draw, focus: focusBack, edit: canEdit,
        core: salesCore(), units: C, bridge: B, app: A, day: day, date: salesDate,
        available: function () { return sale.ready && !sale.reading && !sale.stale && !M.busy && !M.readFail; },
        sales: function () { return sale.data; }, items: function () { return M.suppliers || []; },
        sid: function () { return M.sid; }, supplierName: function () { var s = supplier(); return s ? s.name : ''; }, item: item, swap: function () { return sale.replace; },
        clearSwap: function () { if (sale.replace) sale.replace = null; },
        draftText: function (id) { return String(draft().qty[id] || '').trim(); },
        history: function () { return store.loadSalesWeeks(sale.data); },
        // Order from sales: the days from this supplier's cut-offs already on the phone (no read), the row's On hand
        // count as typed, and the core's reasons in kitchen words
        cover: function () { var s = supplier(); return s && s.cutoffId ? salesCore().coverDays(occurrences(), s.cutoffId, T.now(), day()) : null; },
        onHand: function (id) {
          var i = item(id), d = draft(), text = String(d.stock[id] || '').trim(), q = i && text ? C.parseStock(text, fieldUnit('stock', i, d)) : null;
          return !text ? null : q ? { amount: q.amount, unit: q.unit, text: text } : { amount: NaN, unit: '', text: text };
        },
        stockUnit: function (id) { var i = item(id); return i ? entryUnit('stock', i, draft()) : ''; },
        words: salesReasonWords,
        archive: function () {
          var data = sale.data;
          if (data && canEdit()) saveSalesChange(data.v, data.report, data.links, 'Week added to sales planning.', 'archive', []);
        }
      });
      sale.plannerLoading = false;
      if (want || sale.opened || sale.preview) sale.planner.need();
      draw();
    })().catch(function (e) {
      if (active()) { sale.plannerLoading = false; sale.planProblem = e.message || 'Could not open sales planning. Refresh and try again.'; draw(); }
    });
  }
  function planningHTML(preview) {
    var sale = M.sales;
    if (!salesEnabled() || !canRead()) return '';
    var detail = sale.planProblem ? '<p class="su-error" role="alert">' + esc(sale.planProblem) + '</p>' :
      !sale.planner ? (sale.plannerLoading ? '<p class="hint" role="status">Opening sales planning...</p>' : '') : sale.planner.panel(preview);
    if (preview && sale.preview) {
      var p = sale.preview;
      detail += '<p class="hint">' + esc(p.daysNotice || (p.days.length ? 'Dated sales will be kept with this week.' :
        'Weekly totals only. You can allocate demand to services.')) + '</p>';
      if (p.days.length) detail += smallButton('sales-week-only', 'Use weekly totals only');
    }
    return detail ? '<div class="su-sales-form">' + detail + '</div>' : '';
  }
  function salesPreviewHTML(p) {
    var report = M.sales.data && M.sales.data.report;
    var periodWarning = report ? '<p class="hint">The current report covers ' + esc(salesPeriod(report)) + '. Saving a new or corrected report keeps your current order quantities.</p>' : '';
    return '<section class="su-sales-form" aria-labelledby="su-sales-preview"><h3 id="su-sales-preview" tabindex="-1">Review sales report</h3>' +
      '<p>' + esc(p.name) + ' · ' + itemCount(p.rows.length) + '</p><p class="hint">Check the dates cover seven completed trading days.</p>' +
      (p.venue ? '<p>Venue · <b>' + esc(SALES_VENUE) + '</b></p>' : '<label class="su-sales-check"><input type="checkbox" data-sf="sales-venue"' + (p.venueOK ? ' checked' : '') + '><span>This report is for ' + esc(SALES_VENUE) + '</span></label>') +
      '<div class="su-form-grid">' + field('sales-start', 'First trading day', p.start, { type: 'date', readonly: p.startKnown }) +
      field('sales-end', 'Last trading day', p.end, { type: 'date', readonly: p.endKnown }) + '</div>' +
      (p.adjustments.length ? '<div class="su-confirm"><p><b>Check negative quantities</b></p><ul>' + p.adjustments.map(function (a) {
        return '<li>' + esc(a.name) + ' · ' + esc(a.qty) + ' (row ' + esc(a.row) + ')</li>';
      }).join('') + '</ul><label class="su-sales-check"><input type="checkbox" data-sf="sales-adjustments"' + (p.exclude ? ' checked' : '') +
      '><span>Exclude these rows. They are adjustments outside this supplier order.</span></label></div>' : '') +
      planningHTML(true) + periodWarning + '<div class="btn-row">' + button('sales-save', M.saving ? inkLabel('Saving...') : 'Save sales report', M.saving || M.sales.readingFile || M.sales.stale ? ' disabled' : '', true) +
      button('sales-close-preview', 'Cancel') + '</div></section>';
  }
  /* The sales core's reasons in kitchen words, one name each (council, 13 Dec 2026). A reason this does not know is
     shown as the core says it. */
  function salesReasonWords(reason) {
    var r = String(reason || '');
    if (/^Confirm a portion and supplier item/.test(r)) return 'Not linked yet';
    if (/^More than one sales link/.test(r)) return 'Linked twice. Open it and save one link.';
    if (/missing or archived/.test(r)) return 'Its supplier item is gone from the list. Link it again.';
    if (/pack or conversion changed/.test(r)) return 'The supplier item’s pack changed. Check the link.';
    if (/order unit differs/.test(r)) return 'The supplier item is ordered by another unit now. Check the link.';
    if (/conversion differs/.test(r)) return 'The pack size in the link is not the supplier list’s. Check the link.';
    if (/disagree on a supplier item/.test(r)) return 'Another dish uses the same supplier item with a different pack size. Check both.';
    if (/^Confirm a sales link for this supplier item/.test(r)) return 'Link a dish to this supplier item first.';
    if (/^Confirm a common portion unit/.test(r)) return 'The dishes using this item count it in units that do not add up. Check their links.';
    if (/^Weekly demand is available/.test(r)) return 'The weeks saved have no daily sales, so type the sales need.';
    return r;
  }
  // Where each dish of the sales week stands. The groups add up to every dish in the report. card: linked, and its
  // recipe card now puts more on a sale than the link counts (a card changed after the link was made)
  function salesStanding(summary) {
    var core = salesCore(), review = new Map(summary.result.review.map(function (row) { return [core.nameKey(row.name), row]; }));
    var out = { review: review, rows: new Map(), toLink: 0, card: 0, linked: 0, left: 0, unsold: 0, short: salesShort() };
    M.sales.data.report.rows.forEach(function (row) {
      var key = core.nameKey(row.name), link = summary.links.get(key);
      var kind = review.has(key) ? 'toLink' : link && !link.parts.length ? 'left' : link && out.short.has(key) ? 'card' : link ? 'linked' : 'unsold';
      out.rows.set(key, kind); out[kind]++;
    });
    return out;
  }
  /* Most sold first (head chef, 13 Dec 2026): the list runs from the most sold dish down, and one line says how much of
     the dishes sold the links count, left out dishes set aside, and how many of the most sold still to link reach 80 %.
     Linked or left out, as a drink is: the line works out again after every save.
     The second sentence only where the list shows exactly those dishes first: To link, nothing searched, no dish with
     a changed card among them. */
  function salesCoverHTML(at, report, toLinkTop) {
    var core = salesCore();
    if (!at.toLink) return '';
    var c = core.salesCover(report.rows.map(function (r) {
      var kind = at.rows.get(core.nameKey(r.name));
      return kind === 'linked' || kind === 'card' || kind === 'toLink' ? { qty: r.qty, linked: kind !== 'toLink' } : null;
    }).filter(Boolean));
    if (!c.total) return '';
    var pct = Math.floor(c.share * 100);
    return '<p class="hint su-sales-cover">Most sold first. Linked so far: ' + (c.linked && !pct ? 'under 1' : pct) + ' % of dishes sold.' +
      (canEdit() && toLinkTop && c.top ? ' Link or leave out the top ' + c.top + ' to reach 80 %.' : '') + '</p>';
  }
  // "250 g of RUMP STEAK", what a saved link counts
  function salesLinkWords(link) {
    return link.parts.map(function (p) {
      var i = salesCatalogueItem(p.sid, p.iid);
      return salesAmount(p.amount, p.unit) + ' of ' + (i ? i.name : 'a supplier item');
    }).join(', ');
  }
  /* Under a dish whose card changed (head chef 14 Dec 2026): who changed it and when, and each raised line now and
     before, so the chef checks the link with Change. Never which supplier item is the line's, and no amount to save: a
     saved link does not keep the card line each part was linked for. Nothing is worked out on the screen:
     js/supplier-sales-core.js cardShort() says which lines. The words follow the Card changed mark: "by Bo on Sat 12
     Dec." first, then one sentence each, each starting with a capital. */
  function salesShortWords(e, edit) {
    var by = e.by ? B().name(e.by) : '', on = typeof e.upd === 'number' && e.upd > 0 ? salesDate(T.day(e.upd)) : '';
    // Update (open item 21): every said line has its own saved part, so the new amounts keep the same trim
    var up = salesShortUpdate(e), amounts = up ? e.lines.map(function (l) {
      return (e.lines.length > 1 ? l.name + ' ' : '') + salesAmount(l.update.amount, l.update.unit);
    }) : [];
    var said = e.lines.map(function (l) {
      var line = l.name + (l.note ? ' (' + l.note + ')' : '');
      return (l.was ? line + ' is now ' + l.now.q + ', was ' + l.was.q + '.' : 'The card says ' + line + ', ' + l.now.q + '.') +
        (l.till ? ' The till name still says ' + salesAmount(l.till.amount, l.till.unit) + '.' : '');
    });
    // after the mark: " by Bo on Sat 12 Dec. Topside steak is now 180 g, ..." or, with neither, ". Topside steak ..."
    return (by ? ' by ' + by : '') + (on ? ' on ' + on : '') + '. ' + (e.card.was ? ['The card is now called ' + e.card.name + '.'] : []).concat(said,
      [!edit ? 'Ask the head chef to update it.' : up ? 'Update keeps the same trim: ' + salesNames(amounts) + ' as bought for one sale.' : 'Check this link with Change.']).join(' ');
  }
  // the new amounts the core worked out (cardShort()), only when every said line has one
  function salesShortUpdate(e) { return !!e && e.lines.length > 0 && e.lines.every(function (l) { return !!l.update; }); }
  function salesUpdateLabel(e) { return e.lines.length === 1 ? 'Update to ' + salesAmount(e.lines[0].update.amount, e.lines[0].update.unit) : 'Update ' + e.lines.length + ' amounts'; }
  function salesLinksHTML(summary) {
    var sale = M.sales, core = salesCore(), report = sale.data.report, query = C.normaliseName(sale.q), at = salesStanding(summary);
    var review = at.review, edit = canEdit(), ticking = edit && !sale.link && !sale.preview;
    var visible = report.rows.filter(function (row) {
      var key = core.nameKey(row.name);
      return (sale.all || review.has(key) || at.rows.get(key) === 'card') && (!query || C.normaliseName(row.name).includes(query));
    }).sort(function (a, b) { return b.qty - a.qty || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
    sale.page = Math.max(0, Math.min(sale.page, Math.ceil(visible.length / SALES_PAGE) - 1));
    var counts = [at.toLink ? '<span class="su-attn">' + at.toLink + ' to link</span>' : 'Nothing to link']
      .concat(at.card ? ['<span class="su-attn">' + at.card + ' with a changed card</span>'] : [])
      .concat([at.linked + ' linked', at.left + ' left out']).concat(at.unsold ? [at.unsold + ' not sold'] : []).join(' · ');
    var needs = at.toLink + at.card;
    return '<div id="su-sales-links" tabindex="-1" class="su-disclosure-body su-sales-links"><p><b>Sales week</b> · ' + esc(salesPeriod(report)) + ' · ' + report.rows.length + ' dish' + (report.rows.length === 1 ? '' : 'es') + '</p>' +
      '<p class="su-sales-count">' + counts + '</p>' + salesCoverHTML(at, report, !sale.all && !query && !at.card) + '<p class="hint">' + (edit ? 'Link each dish to what one sale uses from a supplier. Leave out dishes that use nothing ordered here, like drinks.' :
        'The head chef links each dish. A linked supplier item shows Order from sales on the order.') + '</p>' +
      (edit && !sale.preview ? salesCardsLine() + '<div class="btn-row">' + button('portion-open', 'Link from the recipe cards') + '</div>' : '') +
      (sale.preview ? '' : planningHTML(false)) + '<div class="chips" aria-label="Which dishes">' + button('sales-needs', 'To link <small>' + needs + '</small>', ' aria-pressed="' + !sale.all + '" aria-label="To link, ' + needs + '"') +
      button('sales-all', 'All dishes <small>' + report.rows.length + '</small>', ' aria-pressed="' + sale.all + '" aria-label="All dishes, ' + report.rows.length + '"') + '</div>' +
      field('sales-q', 'Find a dish', sale.q, { type: 'search', max: 180 }) +
      (sale.link ? salesLinkHTML(sale.link) : '') +
      (ticking && visible.length ? '<p class="hint">Tick dishes to leave several out at once.</p>' : '') +
      '<div class="su-sales-link-list">' + (visible.length ? visible.slice(sale.page * SALES_PAGE, (sale.page + 1) * SALES_PAGE).map(function (row) {
        var key = core.nameKey(row.name), issue = review.get(key), link = summary.links.get(key), kind = at.rows.get(key);
        var words = issue ? salesReasonWords(issue.reason) : kind === 'left' ? 'Left out' : kind === 'linked' || kind === 'card' ? 'Linked: ' + salesLinkWords(link) : 'Not sold this week';
        var short = kind === 'card' ? salesShortWords(at.short.get(key), edit) : null;
        var update = kind === 'card' && edit && salesShortUpdate(at.short.get(key)) ? button('sales-update', salesUpdateLabel(at.short.get(key)), ' data-name="' + esc(row.name) + '" aria-label="' +
          esc(salesUpdateLabel(at.short.get(key)) + ' for ' + row.name) + '"' + (M.saving || sale.stale ? ' disabled' : ''), true) : '';
        var tick = ticking ? '<label class="su-sales-check su-sales-tick"><input type="checkbox" data-sf="sales-tick" data-name="' + esc(row.name) + '"' + (sale.ticked.has(key) ? ' checked' : '') +
          ' aria-label="Tick ' + esc(row.name) + '"></label>' : '';
        // a dish still to link says what its recipe card says (step 2, 13 Dec 2026); nothing when no card has its name
        var card = !link && issue ? salesCardHint(row.name) : '';
        return '<div class="su-sales-link-row">' + tick + '<div><b>' + esc(row.name) + '</b><p class="hint">' + esc(row.qty) + ' sold · ' + esc(words) +
          '</p>' + (card ? '<p class="hint su-card-hint">' + esc(card) + '</p>' : '') +
          (short ? '<p class="hint su-card-hint su-card-changed"><span class="su-attn">Card changed</span>' + esc(short) + '</p>' : '') + '</div>' +
          (update ? '<div class="btn-row">' + update : '') +
          (edit ? button('sales-link', link ? 'Change' : 'Link', ' data-name="' + esc(row.name) + '" aria-label="' + esc((link ? 'Change link for ' : 'Link ') + row.name) + '"') : '') + (update ? '</div>' : '') + '</div>';
      }).join('') : '<p class="hint">' + (query ? 'No dishes match this search.' : 'Nothing to link. Every dish sold is linked or left out.') + '</p>') + '</div>' +
      (visible.length > SALES_PAGE ? '<div class="su-pager"><span class="hint">' + (sale.page * SALES_PAGE + 1) + ' to ' + Math.min((sale.page + 1) * SALES_PAGE, visible.length) + ' of ' + visible.length + '</span><div class="btn-row">' +
        button('sales-prev', 'Previous', sale.page ? '' : ' disabled') +
        button('sales-next', 'Next', (sale.page + 1) * SALES_PAGE < visible.length ? '' : ' disabled') + '</div></div>' : '') + '</div>';
  }
  function salesCatalogueItem(sid, iid) {
    var s = (M.suppliers || []).find(function (candidate) { return candidate.id === sid; });
    return s && s.items.find(function (i) { return i.id === iid && !i.archived; }) || null;
  }
  function blankSalesPart() { return { sid: M.sid, iid: '', amount: '', unit: '', perOrder: '', orderUnit: '', q: '' }; }
  /* Recipe cards fill the one-dish link (step 2 of the sales links mix, chosen 13 Dec 2026,
     docs/sales-links-recipe-options/brief.md). The cards are the book's own list as it is now: js/data.js with the head
     chef's in-book changes laid over it (js/overlay.js). No read. The card is a starting point: a weighed amount waits for
     the trim answer, a bare "1" waits for its unit, and a till name with another size waits for the chef's amount. Only
     the usual link fields are saved; where a part came from (card, trim) stays on this screen. */
  function salesRecipes() { return window.LK_DATA && Array.isArray(window.LK_DATA.recipes) ? window.LK_DATA.recipes : []; }
  function salesDishes() {
    return salesRecipes().filter(function (r) { return r && r.id && r.name && r.kind !== 'batch' && r.kind !== 'component'; })
      .slice().sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
  }
  function salesWeighed(unit) { return !!unit && (C.convert(1, unit, 'g') !== null || C.convert(1, unit, 'ml') !== null); }
  // A card line as the chef reads it: "Rump (grain-fed), 250 g"
  function salesCardText(l) { return l.name + (l.note ? ' (' + l.note + ')' : '') + (l.q ? ', ' + l.q : ''); }
  // Under a dish still to link: "Recipe card: 250 g Rump and 1 more". Nothing when no card has its name.
  function salesCardHint(name) {
    var core = salesCore(), found = core.dishCard(name, salesRecipes()), card = found.recipe;
    if (!card) {
      // the till's own name for a dish: a likely card, offered in Link and filled only on Yes
      var guess = found.reason === 'none' ? core.dishGuess(name, salesRecipes()).recipe : null;
      return guess ? 'Looks like the ' + guess.name + ' card' : '';
    }
    var lines = core.cardLines(card).filter(function (l) { return l.kind === 'amount'; });
    return 'Recipe card: ' + (lines.length ? lines[0].q + ' ' + lines[0].name + (lines.length > 1 ? ' and ' + (lines.length - 1) + ' more' : '') : 'amounts to come');
  }
  function salesCardPart(l) {
    var i = l.item && salesCatalogueItem(l.item.sid, l.item.iid);
    var p = Object.assign(blankSalesPart(), { sid: i ? l.item.sid : M.sid, iid: i ? i.id : '', unit: l.unit, orderUnit: i ? i.orderUnit : '' });
    p.card = { n: l.n, key: l.key, name: l.name, text: salesCardText(l), amount: l.amount, unit: l.unit, from: i ? l.from : '', till: l.till || null };
    p.pct = '';
    p.card.portion = l.portion || '';
    // a pre-cut item (steak sizes, 15 Dec 2026): counted in pieces, one a sale when its weight is the card's, no trim
    if (i && salesWeighed(l.unit) && salesCore().precut(i)) {
      var each = !l.till && !l.portion ? salesCore().cutEach(i, l) : null;
      p.card.cut = each ? 'one' : 'ask'; p.unit = 'pieces'; p.trim = 'na'; p.amount = each ? String(each) : '';
      return p;
    }
    // A weighed amount asks trim or cooking loss first; a count (1 schnitzel) is bought as it is, and a bare 1 asks its unit;
    // a Small or Kids serve leaves the amount to the chef
    if (!l.till && !l.portion && salesWeighed(l.unit)) p.trim = '';
    else { p.trim = 'na'; if (!l.till && !l.portion) p.amount = String(l.amount); }
    return p;
  }
  // Fill the form from a card: every line with one clear supplier item becomes a part; what the chef already chose stays
  function salesCardFill(form, recipe) {
    var fill = salesCore().cardFill(form.name, recipe, M.sales.data.links, salesRecipes(), M.suppliers || [], salesShort());
    form.card = { id: recipe.id, name: recipe.name, lines: fill.lines };
    var keep = form.parts.filter(function (p) { return p.iid || String(p.amount).trim(); });
    form.parts = keep.concat(fill.lines.filter(function (l) { return l.kind === 'amount' && l.item; }).map(salesCardPart)).slice(0, 8);
    if (!form.parts.length) form.parts = [blankSalesPart()];
  }
  // The amount as bought from the trim answer: 250 g and No trim is 250 g; with 10 % on top, 275 g
  function salesTrimAmount(p) {
    if (!p.card || p.trim === 'na' || p.trim === '') return;
    var v = p.trim === 'none' ? p.card.amount : salesCore().withTrim(p.card.amount, p.card.unit, String(p.pct).trim() === '' ? NaN : Number(String(p.pct).replace(',', '.')));
    p.amount = v === null ? '' : String(v); p.unit = p.card.unit;
  }
  function salesTrimWords(p) {
    if (!p.card || (p.trim !== 'none' && p.trim !== 'add') || String(p.amount).trim() === '') return '';
    var card = salesAmount(p.card.amount, p.card.unit), bought = salesAmount(Number(p.amount), p.unit);
    return p.trim === 'none' ? card + ' on the card, no trim: ' + bought + ' as bought for one sale.' :
      card + ' on the card + ' + String(p.pct).trim() + ' % trim or cooking loss = ' + bought + ' as bought for one sale.';
  }
  function salesCardPartHTML(p, n) {
    if (!p.card) return '';
    var from = p.card.from === 'links' ? 'The supplier item linked for it before. Check it is still right.' : p.card.from === 'name' ? 'Supplier item found by its name. Check it is the right one.' : p.card.from === 'chef' ? 'The supplier item you chose.' : 'No supplier item found for it. Choose one.';
    var serve = p.card.portion ? p.card.portion.toLowerCase() + ' serve' : '';
    var ask = serve ? 'The till name says ' + p.card.portion + '. The card is the usual serve: type what one ' + serve + ' uses, as you buy it.' :
      p.card.till ? 'The till name says ' + salesAmount(p.card.till.amount, p.card.till.unit) + '; the card says ' + salesAmount(p.card.amount, p.card.unit) + '. Type what one sale uses.' :
      !p.card.unit ? 'The card says ' + p.card.amount + ' with no unit. Type the unit, like pieces.' : '';
    if (p.card.cut === 'one') ask = 'Pre-cut at the card’s weight: 1 piece a sale, no trim.';
    else if (p.card.cut === 'ask') ask = 'Pre-cut: type how many pieces one sale uses.';
    return '<p class="su-card-line">Recipe card: <b>' + esc(p.card.text) + '</b></p><p class="hint">' + esc(from) + (ask ? ' ' + esc(ask) : '') + '</p>';
  }
  function salesTrimHTML(p, n) {
    if (!p.card || p.trim === 'na') return '';
    // Nothing chosen at first: the chef answers, and the chosen chip fills in ink
    var chip = function (cmd, on, words, more) { return '<button type="button" class="chip" data-su="' + cmd + '" data-part="' + n + '"' + (more || '') + ' aria-pressed="' + on + '">' + words + '</button>'; };
    // the trim another dish's link shows for this supplier item, one tap (head chef, 13 Dec 2026): never chosen for the chef
    var said = salesTrimsFor(p), same = function (m) { return p.trim === 'add' && String(p.pct).trim() !== '' && Number(String(p.pct).replace(',', '.')) === m.pct; };
    return '<div class="su-trim" role="group" aria-labelledby="su-trim-' + n + '"><p class="su-q" id="su-trim-' + n + '">Trim or cooking loss?</p><div class="chips">' +
      chip('sales-trim-none', p.trim === 'none', 'No trim') + said.map(function (m) {
        return chip('sales-trim-same', same(m), esc(m.pct + ' %, same as ' + m.name), ' data-pct="' + esc(m.pct) + '"');
      }).join('') + chip('sales-trim-add', p.trim === 'add' && !said.some(same), 'Add trim, in %') + '</div>' +
      (p.trim === 'add' ? '<div class="su-form-grid">' + salesPartField('sales-trim', 'Trim or cooking loss, in %', p.pct, n, { decimal: true }) + '</div>' : '') +
      '<p class="hint su-trim-sum" aria-live="polite">' + esc(salesTrimWords(p)) + '</p></div>';
  }
  // The trims other dishes' links show for this part's supplier item, worked out once per sales save (salesResults())
  function salesTrimsFor(p) {
    var calc = salesResults(), core = salesCore();
    if (!calc || !p.iid) return [];
    if (!calc.trims) calc.trims = salesTrims();
    // the dish being linked is never its own memory: Fill again from the recipe card fills a dish that has a link, and
    // its old amount against a raised card is no trim
    var mine = M.sales.link ? core.nameKey(M.sales.link.name) : '';
    return (calc.trims.get(core.itemKey(p.sid, p.iid)) || []).filter(function (m) { return core.nameKey(m.name) !== mine; });
  }
  // Under the parts: what the card counts and what it does not, and a way to count another line of it
  function salesCardRestHTML(form) {
    if (!form.card) return '';
    var used = new Set(form.parts.filter(function (p) { return p.card; }).map(function (p) { return p.card.n; }));
    var lines = form.card.lines, free = lines.filter(function (l) { return l.kind === 'amount' && !used.has(l.n); });
    var counted = lines.filter(function (l) { return used.has(l.n); }).map(function (l) { return l.name; });
    var names = function (list) { return list.map(function (l) { return l.name; }); };
    var house = names(lines.filter(function (l) { return l.kind === 'house'; })), soon = names(lines.filter(function (l) { return l.kind === 'toCome'; }));
    var not = [];
    if (free.length) not.push(salesNames(names(free)) + ' (no supplier item found)');
    if (house.length) not.push(salesNames(house) + (house.length === 1 ? ' (a house recipe)' : ' (house recipes)'));
    if (soon.length) not.push(salesNames(soon) + ' (amount to come)');
    return '<p class="hint su-card-rest">Filled from the recipe card ' + esc(form.card.name) + '. ' + (counted.length ? 'Counts ' + esc(salesNames(counted)) + '.' : 'Counts nothing from it yet.') +
      (not.length ? ' Not counted here: ' + esc(not.join('; ')) + '.' : '') + '</p>' +
      (free.length && form.parts.length < 8 ? '<label class="field"><span class="label">Count another line from the card</span><select class="search" data-sf="sales-card-line"><option value="">Choose a line</option>' +
        free.map(function (l) { return '<option value="' + l.n + '">' + esc(salesCardText(l)) + '</option>'; }).join('') + '</select></label>' : '');
  }
  // No card has the till's name, but one card is likely: asked, never filled until Yes (13 Dec 2026)
  function salesCardGuessHTML(form) {
    if (form.card || form.cardReason !== 'guess' || !form.guess) return '';
    return '<div class="su-card-ask" role="group" aria-labelledby="su-card-ask-q"><p class="su-q" id="su-card-ask-q">Is it the recipe card ' + esc(form.guess.name) + '?</p>' +
      '<p class="hint">No card has the till name ' + esc(form.name) + '. Nothing is filled until you say yes.</p><div class="btn-row">' +
      button('sales-card-yes', 'Yes, fill from it', ' data-id="' + esc(form.guess.id) + '"') + '</div></div>';
  }
  // No card has the dish's name, or more than one: the chef can choose the card to fill from
  function salesCardPickHTML(form) {
    if (form.card || !form.cardReason) return '';
    return '<label class="field"><span class="label">' + (form.cardReason === 'several' ? 'More than one recipe card has this name. Fill from one' :
      form.cardReason === 'guess' ? 'Or fill from another card' : 'No recipe card has this name. Fill from one') +
      '</span><select class="search" data-sf="sales-card"><option value="">Choose a recipe card</option>' +
      salesDishes().map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.name) + '</option>'; }).join('') + '</select></label>';
  }
  /* A link saved before is not filled over by itself: its card shows, with Fill again from the recipe card (head chef,
     15 Dec 2026). Filled again, the link keeps its card lines, so Update can follow the card when it goes up. */
  function salesCardRefHTML(form) {
    if (form.card || form.cardReason) return '';
    var core = salesCore(), card = core.dishCard(form.name, salesRecipes()).recipe;
    if (!card) return '';
    var lines = core.cardLines(card).filter(function (l) { return l.kind === 'amount'; });
    return '<p class="hint su-card-rest">Recipe card ' + esc(card.name) + ': ' + (lines.length ? esc(lines.map(salesCardText).join('; ')) : 'amounts to come') + '.</p>' +
      (lines.length ? '<div class="btn-row">' + button('sales-card-again', 'Fill again from the recipe card', ' aria-label="Fill again from the recipe card ' + esc(card.name) + '"') + '</div>' : '');
  }
  // The card fills the form again: the supplier items it finds take the card's amounts, asking trim again; an item the
  // card does not name stays as it was. Nothing is saved until Save.
  function salesCardAgain(form) {
    var recipe = salesCore().dishCard(form.name, salesRecipes()).recipe;
    if (!recipe || form.card) return;
    var old = form.parts;
    form.parts = [blankSalesPart()];
    salesCardFill(form, recipe);
    var filled = form.parts.filter(function (p) { return p.card; });
    var mine = function (p) { return filled.some(function (f) { return f.sid === p.sid && f.iid === p.iid; }); };
    form.parts = filled.concat(old.filter(function (p) { return p.iid && !mine(p); })).slice(0, 8);
    if (!form.parts.length) form.parts = [blankSalesPart()];
  }
  function salesWaiting(form) {
    return form.parts.filter(function (p) { return p.card && p.trim === '' && salesCatalogueItem(p.sid, p.iid); });
  }
  /* One dish's link in plain words (council, 13 Dec 2026, docs/sales-links-recipe-options/brief.md, step 1). The book
     works out how much of the portion unit one order unit holds: from the two units (1 kg is 1000 g), or from the
     catalogue's confirmed pack conversion in the unit the chef chose. Only when neither can tell does the form ask.
     The old form kept the catalogue's number when the chef changed the unit, and Save refused "The conversion does
     not match those units." null: the chef types it. */
  function salesConversion(p, i) {
    var orderUnit = i && i.orderUnit || p.orderUnit;
    if (!C.normaliseUnit(orderUnit) || !C.normaliseUnit(p.unit)) return null;
    var known = C.convert(1, orderUnit, p.unit);
    if (known !== null) return known;
    return i && i.factor > 0 ? C.convert(i.factor, i.parUnit, p.unit) : null;
  }
  // An amount for the sums: 9750 g reads 9.75 kg, at most three decimals
  function salesAmount(n, unit) {
    var u = C.normaliseUnit(unit) || unit;
    if (u === 'g' && n >= 1000) { n /= 1000; u = 'kg'; }
    if (u === 'ml' && n >= 1000) { n /= 1000; u = 'L'; }
    var v = Math.round(n * 1000) / 1000;
    // one of a counted unit in the singular: "1 piece", not "1 pieces" (owner, 6 Dec 2026, js/amounts.js)
    return v === 1 && window.LK_AMT && window.LK_AMT.say ? window.LK_AMT.say(1, u) : String(v) + ' ' + u;
  }
  function salesSold(name) {
    var core = salesCore(), key = core.nameKey(name), data = M.sales.data;
    var row = data && data.report && data.report.rows.find(function (r) { return core.nameKey(r.name) === key; });
    return row ? row.qty : null;
  }
  function salesSupplierName(sid) {
    var s = (M.suppliers || []).find(function (x) { return x.id === sid; });
    return s ? s.name : 'the supplier';
  }
  /* The worked sum under each supplier item, before Save: "39 sold x 250 g = 9.75 kg in the sales week". The last
     order comes only from this supplier's history already on the screen (no read); not read yet says nothing. */
  function salesSumText(name, p) {
    var i = salesCatalogueItem(p.sid, p.iid), sold = salesSold(name), amount = Number(p.amount);
    if (!i || sold === null || !(amount > 0) || !C.normaliseUnit(p.unit)) return '';
    var total = sold * amount, orderUnit = i.orderUnit || p.orderUnit, per = salesConversion(p, i);
    if (per === null && Number(p.perOrder) > 0) per = Number(p.perOrder);
    var out = sold + ' sold x ' + salesAmount(amount, p.unit) + ' = ' + salesAmount(total, p.unit) + ' in the sales week.';
    // The item's whole week: the other dishes already linked to it, with this one (step 2, the item total)
    var core = salesCore(), data = M.sales.data, mine = core.nameKey(name);
    var week = data && data.report ? core.itemWeek(data.report, data.links.filter(function (l) { return core.nameKey(l.name) !== mine; }), p.sid, p.iid, p.unit) : null;
    if (week && week.names.length) out += ' With ' + salesNames(week.names) + ', ' + i.name + ' comes to ' + salesAmount(week.total + total, p.unit) + ' in the sales week.';
    if (per > 0 && C.normaliseUnit(orderUnit) && C.convert(1, orderUnit, p.unit) === null) {
      var cases = Math.round(total / per * 10) / 10, word = C.normaliseUnit(orderUnit);
      if (cases !== 1 && !/s$/.test(word)) word += /(x|ch|sh)$/.test(word) ? 'es' : 's';
      out += ' That is about ' + cases + ' ' + word + ' from ' + salesSupplierName(p.sid) + '.';
    }
    if (p.sid === M.sid) {
      var h = hist(), found = h.rows && h.byItem[p.iid];
      if (found) out += ' Last order: ' + quantityText(found.line) + ', ' + shortDate(found.order.at) + '.';
      else if (h.rows && h.full && !h.more) out += ' No recent order of it to compare.';
    }
    return out;
  }
  function salesPartField(f, label, value, index, opts) {
    opts = opts || {};
    return '<label class="field"><span class="label">' + label + '</span><input class="search" data-sf="' + f + '" data-part="' + index +
      '" value="' + esc(value || '') + '"' + (opts.decimal ? ' inputmode="decimal"' : '') +
      (opts.readonly ? ' readonly' : '') + (opts.list ? ' list="su-sales-units"' : '') +
      (opts.search ? ' type="search"' : '') + ' maxlength="' + (opts.search ? 180 : 40) + '"></label>';
  }
  function salesPartOptions(p) {
    var s = (M.suppliers || []).find(function (candidate) { return candidate.id === p.sid; });
    var q = C.normaliseName(p.q || '');
    return '<option value="">Choose an item</option>' + (s ? s.items.filter(function (i) {
      return !i.archived && (i.id === p.iid || !q || C.normaliseName(i.name + ' ' + i.pack + ' ' + (i.aliases || []).join(' ')).includes(q));
    }).map(function (i) {
      return '<option value="' + esc(i.id) + '"' + (i.id === p.iid ? ' selected' : '') + '>' + esc(i.name + (i.pack ? ' · ' + i.pack : '')) + '</option>';
    }).join('') : '');
  }
  function salesPartHTML(form, p, n) {
    var i = salesCatalogueItem(p.sid, p.iid), multiple = form.parts.length > 1, orderUnit = i && i.orderUnit || p.orderUnit;
    var ask = i && C.normaliseUnit(p.unit) && C.normaliseUnit(orderUnit) && salesConversion(p, i) === null, sum = salesSumText(form.name, p);
    // A card amount still waiting for the trim answer shows no amount yet: the card's plate amount is never the bought one
    var waiting = p.card && p.trim === '';
    return '<fieldset class="su-sales-part"><legend>Supplier item' + (multiple ? ' ' + (n + 1) : '') + '</legend>' + salesCardPartHTML(p, n) +
      '<div class="su-form-grid"><label class="field"><span class="label">Supplier</span><select class="search" data-sf="sales-supplier" data-part="' + n + '">' +
      (M.suppliers || []).map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === p.sid ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') +
      '</select></label>' + salesPartField('sales-item-q', 'Find a supplier item', p.q, n, { search: true }) +
      '<label class="field"><span class="label">Supplier item</span><select class="search" data-sf="sales-item" data-part="' + n + '">' +
      salesPartOptions(p) + '</select></label></div>' +
      (i ? '<p class="hint">Pack: ' + esc(i.pack || 'not set') + (i.orderUnit ? ' · ordered by the ' + esc(i.orderUnit) : '') + '</p>' + salesTrimHTML(p, n) +
        (waiting ? '' : '<div class="su-form-grid">' + salesPartField('sales-amount', 'Used in one sale', p.amount, n, { decimal: true }) +
        salesPartField('sales-unit', 'Unit', p.unit, n, { list: true }) +
        (i.orderUnit ? '' : salesPartField('sales-order-unit', 'How it is ordered, like case or kg', p.orderUnit, n, { list: true })) +
        (ask ? salesPartField('sales-per-order', 'How many ' + esc(C.normaliseUnit(p.unit)) + ' in one ' + esc(C.normaliseUnit(orderUnit)), p.perOrder, n, { decimal: true }) : '') + '</div>') : '') +
      '<p class="su-sales-sum" aria-live="polite">' + esc(sum) + '</p>' +
      (multiple ? button('sales-drop-part', 'Remove item', ' data-part="' + n + '"') : '') + '</fieldset>';
  }
  function salesLinkHTML(form) {
    var sold = salesSold(form.name), busy = M.saving || M.sales.stale, wait = salesWaiting(form);
    var note = form.problem ? '<p class="su-error" id="su-sales-link-problem" tabindex="-1" role="alert">' + esc(form.problem) +
      (M.sales.stale ? ' ' + smallButton('sales-refresh', 'Load the latest') : '') + '</p>' :
      form.note ? '<p class="su-status" id="su-sales-link-problem" tabindex="-1" role="status">' + esc(form.note) + '</p>' : '';
    return '<section class="su-sales-form" aria-labelledby="su-sales-link-title"><h3 id="su-sales-link-title" tabindex="-1">' + esc(form.name) + '</h3>' +
      '<p class="hint">' + (sold === null ? '' : esc(sold) + ' sold in the sales week. ') + 'What one sale uses, as you buy it. Count any trim or cooking loss in the amount.</p>' +
      salesCardGuessHTML(form) + salesCardPickHTML(form) + salesCardRefHTML(form) + form.parts.map(function (p, n) { return salesPartHTML(form, p, n); }).join('') + salesCardRestHTML(form) +
      '<datalist id="su-sales-units">' + ['kg', 'g', 'L', 'ml', 'pieces', 'packs', 'cases', 'cartons', 'bags', 'trays'].map(function (u) { return '<option value="' + u + '"></option>'; }).join('') + '</datalist>' +
      note + (form.ignore ? '<div class="su-confirm"><p>Leave out ' + esc(form.name) + '? It stays out of the sales sums until someone links it.</p>' +
      '<div class="btn-row">' + button('sales-confirm-ignore', M.saving ? inkLabel('Saving...') : 'Leave out', busy ? ' disabled' : '', true) + button('sales-cancel-ignore', 'Keep linking') + '</div></div>' :
      (wait.length ? '<p class="hint su-sales-wait">Answer trim or cooking loss to save.</p>' : '') +
      '<div class="btn-row">' + button('sales-save-link', M.saving ? inkLabel('Saving...') : 'Save link', busy || wait.length ? ' disabled' : '', true) +
      button('sales-add-part', 'Add another supplier item', form.parts.length >= 8 ? ' disabled' : '') +
      button('sales-ignore', 'Leave out') + button('sales-close-link', 'Cancel') + '</div>') + '</section>';
  }
  function salesImportBlocked() {
    return !M.sales.ready || M.sales.reading || M.sales.readingFile || !!M.sales.link;
  }
  function syncSalesImport() {
    var control = M.root && M.root.querySelector('[data-su="sales-import"]');
    if (control) control.disabled = salesImportBlocked() || M.saving;
  }
  function salesImportHTML() {
    if (!salesEnabled() || !canEdit() || M.mode !== 'order' || (!supplier() && M.route.upload !== 'sales') || cutCard()) return '';
    var sale = M.sales;
    return button('sales-import', sale.readingFile ? 'Reading report...' : '<span class="su-sales-wide">Import sales report</span><span class="su-sales-compact" aria-hidden="true">Import sales</span>',
      (salesImportBlocked() ? ' disabled' : '') + ' aria-label="' + (sale.readingFile ? 'Reading report...' : 'Import sales report') + '"') +
      '<input class="visually-hidden" type="file" tabindex="-1" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" data-sf="sales-file" aria-label="Sales report file">';
  }
  function salesUploadSummary() {
    if (M.route.upload !== 'sales' || M.mode !== 'order' || !salesEnabled() || !M.suppliers) return '';
    var sale = M.sales, report = sale.data && sale.data.report, expected = M.route.start && M.route.end;
    var matches = expected && report && report.start === M.route.start && report.end === M.route.end;
    var status;
    if (!sale.ready || sale.reading) status = sale.problem ? 'Could not check the latest report.' : 'Checking the latest report...';
    else if (matches) status = 'Report received for this week.';
    else if (!report) status = 'No sales report has been published yet.';
    else status = 'Last approved report covers ' + salesPeriod(report) + '.';
    return '<section class="su-status" id="su-upload-report" tabindex="-1"><strong>' + (canEdit() ? 'Weekly sales report' : 'Weekly sales handoff') + '</strong><p>' +
      (expected ? esc(salesPeriod(M.route)) + '. ' : '') + esc(status) +
      (!canEdit() && sale.ready && !sale.reading && !matches ? ' Give the export to the head chef or admin to import.' : '') + '</p></section>';
  }
  function uploadFocusTarget() {
    if (M.route.upload === 'catalogue' && M.mode === 'manage') {
      return activeTask() === 'catalogue' ? '[data-su="import"]:not(:disabled)' : '#rtitle';
    }
    if (M.route.upload !== 'sales' || M.mode !== 'order') return '';
    if (M.sales.problem) return '#su-sales-status';
    if (!M.sales.ready || M.sales.reading) return '';
    if (!canEdit()) return '#su-upload-report';
    if (M.sales.preview) return '#su-sales-preview';
    if (M.sales.link) return '#su-sales-link-title';
    return '[data-su="sales-import"]:not(:disabled)';
  }
  function salesLinksButtonHTML() {
    if (!salesEnabled() || M.mode !== 'order' || cutCard()) return '';
    var summary = salesResults(), sale = M.sales;
    if (!summary) return '';
    var at = salesStanding(summary), count = summary.result.review.length + at.card;
    var label = 'Sales links' + (count ? ' (' + count + ')' : '');
    // the count is its own span so a phone can put it on a second line and leave Find an item room to type (13 Dec 2026)
    return button('sales-links', 'Sales links' + (count ? ' <span class="su-sales-n">(' + esc(count) + ')</span>' : ''), ' aria-label="' + esc(label + (count ? ' · ' + count + ' to review' : '')) + '" aria-expanded="' + sale.opened +
      '" aria-controls="su-sales-links" title="' + esc(salesPeriod(sale.data.report)) + '"');
  }
  function salesPanelHTML() {
    var sale = M.sales, summary = salesResults();
    var status = sale.problem ? '<p class="su-error" id="su-sales-status" tabindex="-1" role="alert">' + esc(sale.problem) +
      (!sale.ready || sale.stale ? ' ' + smallButton('sales-refresh', 'Try again') : '') + '</p>' :
      sale.note ? '<p class="su-status" id="su-sales-status" tabindex="-1" role="status">' + esc(sale.note) +
      (sale.undo && sale.data && sale.undo.v === sale.data.v && canEdit() ? ' ' + smallButton('sales-undo', 'Undo', ' aria-label="Undo: ' + (sale.undo.kind === 'alike' ? 'unlink ' : sale.undo.kind === 'update' ? 'the update to ' : 'put back ') + esc(salesNames(sale.undo.names)) + '"') : '') + '</p>' + salesAlikeHTML() : '';
    status += portionHintHTML();
    var editor = sale.preview && canEdit() ? salesPreviewHTML(sale.preview) : '';
    var links = sale.opened && summary ? salesLinksHTML(summary) : summary ? '<div id="su-sales-links" hidden></div>' : '';
    return status || editor || sale.opened && summary ? '<section class="su-sales" aria-label="Weekly sales report">' + status + editor + links + '</section>' : links;
  }
  // Plan order or prep sits after On hand on each linked item.
  function salesPlanHTML(i) { return M.sales.planner ? M.sales.planner.row(i) : ''; }
  /* Import portion map (council B, head chef 1 Dec 2026): its own lazy file, loaded when a head chef opens it, with the
     sales core and the workbook reader that know the Portion Map. The import lives in memory only; a handover drops it. */
  var portionLoad = null;
  function portionAssets() {
    if (!portionLoad) portionLoad = salesWithAssets().then(function () {
      return Promise.all([
        window.LK_SUP_PORTION && window.LK_SUP_PORTION.api === 5 ? null : A.load('js/supplier-portion.js?v=6'),
        window.LK_SUP_SALES_REPORT && window.LK_SUP_SALES_REPORT.portion === 1 ? null : A.load('js/supplier-sales-report.js?v=3')
      ]);
    }).then(function () {
      if (!window.LK_SUP_PORTION || window.LK_SUP_PORTION.api !== 5 || !window.LK_SUP_SALES_REPORT || window.LK_SUP_SALES_REPORT.portion !== 1 || typeof salesCore().cardPlan !== 'function' || typeof salesCore().sameLink !== 'function' || typeof salesCore().cutEach !== 'function') throw { code: 'version' };
      salesReportLoad = Promise.resolve(window.LK_SUP_SALES_REPORT);
    }).catch(function (e) { portionLoad = null; throw e; });
    return portionLoad;
  }
  var portionOpening = false;
  function openPortion(file) {
    if (!salesEnabled() || !canRead() || M.saving || portionOpening) return;
    // The sales tools need the supplier catalogue's code first: wait for the catalogue to load, then open
    if (!store || !M.suppliers) { M.portionWanted = true; return; }
    var g = generation, key = ctx(); portionOpening = true;
    portionAssets().then(function () {
      portionOpening = false;
      // The sign-in can settle while the files load: an import asked for by its address opens on the next drawing
      if (g !== generation || key !== ctx() || !M.root) { if (M.route.upload === 'portion' && !file) { M.portionWanted = true; draw(); } return; }
      M.portionWanted = false;
      if (!M.portion) M.portion = window.LK_SUP_PORTION.create({
        esc: esc, button: button, field: field, small: smallButton, loading: function (t) { return loading(t, 'orders'); }, ink: inkLabel,
        draw: draw, focus: focusBack, edit: canEdit, core: salesCore(), units: C, root: function () { return M.root; },
        active: function () { return !!M.root && document.body.contains(M.root) && canRead(); },
        data: function () { return M.sales.data; }, catalogue: function () { return M.suppliers || []; }, item: salesCatalogueItem,
        ready: function () { return M.sales.ready && !M.sales.reading && !!M.suppliers; },
        reader: function () { return Promise.resolve(window.LK_SUP_SALES_REPORT); },
        save: saveSalesLinks, reload: function () { loadSales(true); }, clock: function () { return T.clock(T.now()); },
        // Link from the recipe cards (14 Dec 2026): the cards, the trims saved links show, the week's dates and the order
        // history already read for the open supplier. No reads.
        recipes: salesRecipes, period: function () { return M.sales.data && M.sales.data.report ? salesPeriod(M.sales.data.report) : ''; },
        trims: function () {
          var calc = salesResults(), core = salesCore();
          if (!calc) return new Map();
          if (!calc.trims) calc.trims = salesTrims();
          return calc.trims;
        },
        // the dishes whose card changed under their link: their old amounts fill no other dish's card
        short: salesShort,
        ordered: salesOrdered
      });
      // A dish form or ticks left open would hold the links as they were before this page saves (council, 13 Dec 2026)
      M.sales.opened = false; M.sales.portionHint = null; M.sales.link = null; M.sales.ticked.clear(); M.sales.undo = null; M.mode = 'order';
      M.portion.open(file || null, file || M.route.upload === 'portion' ? 'workbook' : 'cards');
      loadSales(false);
    }, function () {
      portionOpening = false; M.portionWanted = false;
      if (g !== generation || key !== ctx()) return;
      M.sales.problem = 'The portion map import could not load. Reload the book and try again.'; draw(); focusBack('#su-sales-status');
    });
  }
  /* What the open supplier's order history, already read for the order page, holds for an item in the sales week's
     days, in its order unit: no read. null when the book cannot tell: another supplier, the history not read yet or
     not back to the week's first day, nothing ordered, or lines in more than one unit. */
  function salesOrdered(sid, iid) {
    var report = M.sales.data && M.sales.data.report, h = sid === M.sid ? hist(sid) : null;
    if (!report || !h || !h.rows || !h.full) return null;
    if (h.more && !h.rows.some(function (o) { return T.day(o.at) < report.start; })) return null;
    var amount = 0, unit = '', mixed = false;
    h.rows.forEach(function (o) {
      var d = T.day(o.at);
      if (d < report.start || d > report.end) return;
      o.lines.forEach(function (line) {
        if (line.itemId !== iid) return;
        var u = C.normaliseUnit(line.unit), n = Number(line.amount);
        if (!u || !(n >= 0) || (unit && u !== unit)) { mixed = true; return; }
        unit = u; amount += n;
      });
    });
    return mixed || !unit ? null : { amount: amount, unit: unit };
  }
  function closePortion() {
    if (M.portion) M.portion.reset();
    if (M.route.upload === 'portion') { A.returnTo('#/suppliers' + (M.sid ? '/' + encodeURIComponent(M.sid) : '')); return; }
    M.sales.opened = true; draw(); focusBack('[data-su="portion-open"]');
  }
  function portionClick(cmd, el) {
    if (cmd === 'portion-open') { if (canEdit()) openPortion(null); return; }
    if (cmd === 'portion-from-report') { var hint = M.sales.portionHint; if (hint && canEdit()) openPortion(hint.file); return; }
    if (cmd === 'portion-close') { closePortion(); return; }
    if (M.portion) M.portion.click(cmd, el);
  }
  // The links only, in the one sales document: the same revision-checked transaction as one link
  function saveSalesLinks(baseV, links) {
    var sale = M.sales, g = generation, key = ctx(), data = sale.data;
    if (!store || !data || !canEdit()) return Promise.reject({ code: 'invalid', message: 'Load the sales report first, then link the dishes.' });
    M.saving = true;
    return store.saveSales(baseV, data.report, links).then(function (saved) {
      M.saving = false;
      if (g !== generation || key !== ctx()) throw { code: 'context' };
      sale.data = saved; sale.calc = null; sale.replace = null; sale.portionHint = null; sale.problem = '';
      // Links only: the planning weeks hold the report rows and days, never the links, so they are not read again.
      if (!sale.planner) ensurePlanner(false);
      return saved;
    }, function (e) {
      M.saving = false;
      if (e && e.code === 'stale') sale.stale = true;
      throw e;
    });
  }
  // After the weekly report saves from a workbook: one quiet line when its Portion Map would change the links
  function detectPortion(file) {
    var sale = M.sales, g = generation, key = ctx();
    if (!canEdit() || !salesEnabled()) return;
    portionAssets().then(function () {
      return window.LK_SUP_PORTION.detect(window.LK_SUP_SALES_REPORT, salesCore(), file, sale.data, M.suppliers || []);
    }).then(function (found) {
      if (g !== generation || key !== ctx() || !found || !(found.link + found.ignore + found.differ)) return;
      sale.portionHint = { file: file, link: found.link, ignore: found.ignore, differ: found.differ };
      draw();
    }, function () {});
  }
  function portionHintHTML() {
    var h = M.sales.portionHint;
    if (!h || !canEdit() || M.sales.preview) return '';
    var parts = [];
    if (h.link) parts.push(h.link + ' new link' + (h.link === 1 ? '' : 's'));
    if (h.ignore) parts.push(h.ignore + ' to leave out');
    if (h.differ) parts.push(h.differ + ' different from the book');
    return '<p class="su-portion-hint">This file also has a portion map: ' + esc(parts.join(', ')) + '. ' + smallButton('portion-from-report', 'Check the portion map') + '</p>';
  }
  function saveSalesChange(baseV, report, links, note, kind, days, done) {
    var sale = M.sales, g = generation, key = ctx(), prior = sale.data;
    M.saving = true; sale.problem = ''; sale.note = ''; sale.undo = null; sale.alike = null; draw();
    store.saveSales(baseV, report, links, days).then(function (saved) {
      if (g !== generation || key !== ctx()) return;
      M.saving = false; sale.data = saved; sale.calc = null; sale.replace = null;
      sale.note = kind === 'report' && prior && saved.v === prior.v ? 'This report is already loaded. Your draft quantities are kept.' : note;
      if (kind === 'report') {
        sale.preview = null; sale.opened = false; sale.q = ''; sale.page = 0; sale.ticked.clear();
        document.dispatchEvent(new CustomEvent('lk-weekly-sales-saved', { detail: { start: saved.report.start, end: saved.report.end } }));
        if (sale.file) detectPortion(sale.file);
      }
      else if (kind === 'link') sale.link = null;
      if (done) done(saved);
      // A new report or week changes the planning weeks: read them again. A links-only save (a link, Leave out, Undo)
      // does not: the weeks hold the report rows and days, never the links (prepareHistory()), so no read.
      if (sale.planner) { if (kind === 'report' || kind === 'archive') sale.planner.refresh(); }
      else ensurePlanner(false);
      draw(); focusBack('#su-sales-status');
    }, function (e) {
      if (g !== generation || key !== ctx()) return;
      M.saving = false; sale.stale = e.code === 'stale';
      var said = sale.stale ? 'The sales report or links changed on another device. Load the latest version before retrying. Your edits are kept.' :
        salesError(e, 'Could not confirm the sales save. Check the connection and retry. Your edits are kept.');
      if (kind === 'link' && sale.link) {
        sale.link.problem = sale.stale ? 'The sales links changed on another device. Load the latest, then save again. What you typed is kept.' : said;
        draw(); focusBack('#su-sales-link-problem'); return;
      }
      sale.problem = said;
      draw(); focusBack('#su-sales-status');
    });
  }
  function saveSalesReport() {
    var sale = M.sales, p = sale.preview, data = sale.data, report;
    if (!p || !canEdit() || !sale.ready || sale.reading || sale.readingFile || sale.stale) return;
    try {
      if (!p.venueOK) throw { code: 'invalid', message: 'Confirm the report is for ' + SALES_VENUE + '.' };
      if (p.adjustments.length && !p.exclude) throw { code: 'invalid', message: 'Check the negative rows and confirm they are outside this order, or choose a corrected sales report.' };
      report = salesCore().validateReport({ start: p.start, end: p.end, rows: p.rows }, day());
      // Every published week joins the planning history, with its trading dates when the export has them.
      salesCore().validateDays(report, Array.isArray(p.days) ? p.days : []);
      if (data && data.report && report.end < data.report.end) throw { code: 'invalid', message: 'Choose a report for the current or a later trading week.' };
    } catch (e) { sale.problem = salesError(e, 'Check the seven report dates and try again.'); draw(); focusBack('#su-sales-status'); return; }
    saveSalesChange(p.baseV, report, data ? data.links : [], 'Sales report saved. Link the new dishes, then use Order from sales on a linked item.', 'report', Array.isArray(p.days) ? p.days : []);
  }
  function showSalesLink(name) {
    var sale = M.sales, summary = salesResults();
    if (!summary || !canEdit() || sale.preview || sale.link) return;
    var core = salesCore(), key = core.nameKey(name);
    if (!sale.data.report.rows.some(function (r) { return core.nameKey(r.name) === key; })) return;
    var current = summary.links.get(key);
    sale.link = { name: name, baseV: sale.data.v, ignore: false, problem: '', note: '', card: null, cardReason: '',
      parts: current && current.parts.length ? clone(current.parts) : [blankSalesPart()] };
    // Not linked yet, or left out: the dish's recipe card fills the form, or the chef can choose the card
    if (!(current && current.parts.length)) {
      var found = core.dishCard(name, salesRecipes());
      var guess = !found.recipe && found.reason === 'none' ? core.dishGuess(name, salesRecipes()).recipe : null;
      if (found.recipe) salesCardFill(sale.link, found.recipe);
      else if (guess) { sale.link.cardReason = 'guess'; sale.link.guess = { id: guess.id, name: guess.name }; }
      else sale.link.cardReason = found.reason;
    }
    sale.problem = ''; sale.note = ''; sale.alike = null; draw(); focusBack('#su-sales-link-title');
  }
  function saveSalesLink(ignored) {
    var sale = M.sales, form = sale.link, data = sale.data, core = salesCore();
    if (!form || !data || !canEdit() || !sale.ready || sale.reading || sale.stale || (ignored && !form.ignore)) return;
    var link, links, key = core.nameKey(form.name);
    // The card line a saved item was linked for stays with it while the dish and the item stay the same (open item
    // 21), with the card's amount now, when the amount saved still counts that line (core cardLineFor()). A different
    // item, another dish's link, cards not looked at since the sales came in, or an amount short of the card drop it.
    var had = data.links.filter(function (l) { return core.nameKey(l.name) === key; })[0];
    var card = had && sale.cards === 'ok' ? core.dishCard(form.name, salesRecipes()).recipe : null;
    /* A part filled from the recipe card (step 2) is that card line, with the amount it was filled from: only when the
       card is the one with the dish's own name (never a guessed or chosen card), it is the usual serve (no till size or
       Small serve) and the amount saved counts the line (core cardLineIn()). */
    var named = form.card && core.dishCard(form.name, salesRecipes()).recipe;
    var fromCard = !!named && named.id === form.card.id;
    var lineOf = function (part, p) {
      if (p.card) {
        var line = fromCard && !p.card.till && !p.card.portion && p.card.key ? core.cardLineIn(part, form.card.lines, p.card.key) : null;
        return Object.assign(part, line || {});
      }
      var old = card && had.parts.filter(function (q) { return q.sid === part.sid && q.iid === part.iid && q.line; })[0];
      return Object.assign(part, (old && core.cardLineFor(part, card, old.line)) || {});
    };
    try {
      link = core.validateLink({ name: form.name, parts: ignored ? [] : form.parts.map(function (p) {
        var i = salesCatalogueItem(p.sid, p.iid);
        if (!i) throw { code: 'invalid', message: 'Choose the supplier item for each line.' };
        if (p.card && p.trim === '') throw { code: 'invalid', message: 'Answer trim or cooking loss for ' + p.card.name + '.' };
        if (p.card && p.trim === 'add' && String(p.amount).trim() === '') throw { code: 'invalid', message: 'Type the trim or cooking loss for ' + p.card.name + ' in %, like 10.' };
        if (String(p.amount).trim() === '' || !C.normaliseUnit(p.unit)) throw { code: 'invalid', message: 'Type what one sale uses and its unit, like 250 g.' };
        var orderUnit = i.orderUnit || p.orderUnit, per = salesConversion(p, i);
        if (!C.normaliseUnit(orderUnit)) throw { code: 'invalid', message: 'Type how ' + i.name + ' is ordered, like case or kg.' };
        if (per === null && !(Number(p.perOrder) > 0)) throw { code: 'invalid', message: 'Type how many ' + C.normaliseUnit(p.unit) + ' are in one ' + C.normaliseUnit(orderUnit) + '.' };
        return lineOf({ sid: p.sid, iid: p.iid, amount: Number(p.amount), unit: p.unit, perOrder: per !== null ? per : Number(p.perOrder),
          orderUnit: orderUnit, catalogueKey: core.catalogKey(i) }, p);
      }) });
      links = data.links.filter(function (l) { return core.nameKey(l.name) !== key; }).concat([link]);
      var issue = core.suggest(data.report, links, M.suppliers).review.find(function (row) { return core.nameKey(row.name) === key; });
      if (issue) throw { code: 'invalid', message: salesReasonWords(issue.reason) };
    } catch (e) {
      // The refusal sits beside Save, where the chef is looking, not at the top of the page
      form.problem = salesError(e, 'Check the supplier item, the amount and its unit.'); form.note = ''; draw(); focusBack('#su-sales-link-problem'); return;
    }
    form.problem = ''; form.note = '';
    saveSalesChange(form.baseV, data.report, links, form.name + (ignored ? ' is left out of the sales sums.' : ' is linked.'), 'link', undefined, ignored ? null : function (saved) {
      var names = salesAlikeNames(form.name, saved);
      if (names.length) sale.alike = { v: saved.v, from: form.name, names: names, ticked: new Set(names.map(core.nameKey)) };
    });
  }
  var salesUnitDraw = false;
  function updateSalesField(el, fieldName, changed) {
    var sale = M.sales, p = sale.preview, form = sale.link;
    if (fieldName.indexOf('sales-plan-') === 0 && sale.planner) {
      sale.planner.change(fieldName.slice('sales-plan-'.length), el, changed); return;
    }
    if (p && !p.startKnown && fieldName === 'sales-start') p.start = el.value;
    if (p && !p.endKnown && fieldName === 'sales-end') p.end = el.value;
    if (p && fieldName === 'sales-venue') p.venueOK = el.checked;
    if (p && fieldName === 'sales-adjustments') p.exclude = el.checked;
    if (fieldName === 'sales-q' && !changed) { sale.q = el.value; sale.page = 0; draw(); return; }
    if (fieldName === 'sales-tick') {
      if (!changed || !canEdit()) return;
      var tick = salesCore().nameKey(el.getAttribute('data-name') || '');
      if (el.checked) sale.ticked.add(tick); else sale.ticked.delete(tick);
      // Only the dock changes: the list keeps its place and the box its focus
      swap(M.root.querySelector('.su-order-actions'), dockHTML(draft())); return;
    }
    if (fieldName === 'sales-alike-tick') {
      var a = sale.alike;
      if (!changed || !a || !canEdit()) return;
      var ak = salesCore().nameKey(el.getAttribute('data-name') || '');
      if (el.checked) a.ticked.add(ak); else a.ticked.delete(ak);
      // only the button changes: the box keeps its focus
      var go = M.root.querySelector('[data-su="sales-alike"]');
      if (go) { go.textContent = salesAlikeLabel(a); go.disabled = M.saving || sale.stale || !a.ticked.size; }
      return;
    }
    if (!form) return;
    if (changed && fieldName === 'sales-card') {
      var recipe = salesDishes().find(function (r) { return r.id === el.value; });
      if (!recipe) return;
      salesCardFill(form, recipe); form.problem = ''; draw(); focusBack('#su-sales-link-title'); return;
    }
    if (changed && fieldName === 'sales-card-line') {
      var line = form.card && form.card.lines.find(function (l) { return String(l.n) === el.value && l.kind === 'amount'; });
      if (!line || form.parts.length >= 8) return;
      // the first part, still blank, is used for it; otherwise the line joins as one more supplier item
      var blank = form.parts.length === 1 && !form.parts[0].iid && !String(form.parts[0].amount).trim() && !form.parts[0].card;
      var added = salesCardPart(line);
      if (blank) form.parts[0] = added; else form.parts.push(added);
      draw(); focusBack('[data-sf="sales-item"][data-part="' + (blank ? 0 : form.parts.length - 1) + '"]'); return;
    }
    var n = Number(el.getAttribute('data-part')), part = form.parts[n], i;
    if (!part || !el.hasAttribute('data-part')) return;
    // where a part came from on the card, and its trim answer, stay when the chef changes the supplier or the item
    var fromCard = part.card ? { card: part.card, trim: part.trim, pct: part.pct, amount: part.amount, unit: part.unit } : {};
    if (changed && fieldName === 'sales-supplier') {
      form.parts[n] = Object.assign(blankSalesPart(), { sid: el.value }, fromCard);
      draw(); return;
    }
    if (changed && fieldName === 'sales-item') {
      // The catalogue's par unit is a starting unit only; the conversion is worked out at Save (salesConversion()).
      // A card part keeps the card's unit (or none yet, for a bare 1: the chef types it).
      i = salesCatalogueItem(part.sid, el.value);
      // to or from a pre-cut item, the card line is filled again for the new item: pieces with no trim, or weight with trim
      var line = part.card && form.card && (form.card.lines || []).find(function (l) { return l.n === part.card.n; });
      if (line && (part.card.cut || (i && salesWeighed(part.card.unit) && salesCore().precut(i)))) {
        form.parts[n] = Object.assign(salesCardPart(Object.assign({}, line, { item: i ? { sid: part.sid, iid: i.id } : null, from: part.card.from || 'chef' })), { sid: part.sid, q: part.q });
        if (!i) form.parts[n].iid = '';
        form.problem = ''; draw(); return;
      }
      form.parts[n] = Object.assign(blankSalesPart(), { sid: part.sid, iid: i ? i.id : '', q: part.q,
        amount: part.amount, unit: i ? i.parUnit : '', orderUnit: i ? i.orderUnit : '' }, fromCard, { iid: i ? i.id : '', orderUnit: i ? i.orderUnit : '' });
      form.problem = ''; draw(); return;
    }
    if (fieldName === 'sales-trim') {
      part.pct = el.value; salesTrimAmount(part);
      // While typing only the words and the sum change: nothing moves under the finger
      var trimBox = el.closest('fieldset'), amountBox = trimBox.querySelector('[data-sf="sales-amount"]');
      if (amountBox) amountBox.value = part.amount;
      var said = trimBox.querySelector('.su-trim-sum'), sumBox = trimBox.querySelector('.su-sales-sum');
      if (said) said.textContent = salesTrimWords(part);
      if (sumBox) sumBox.textContent = salesSumText(form.name, part);
      return;
    }
    if (fieldName === 'sales-item-q' && !changed) {
      part.q = el.value;
      var select = el.closest('fieldset').querySelector('[data-sf="sales-item"]');
      if (select) select.innerHTML = salesPartOptions(part);
    }
    if (fieldName === 'sales-amount') part.amount = el.value;
    if (fieldName === 'sales-unit') part.unit = el.value;
    if (fieldName === 'sales-order-unit') part.orderUnit = el.value;
    if (fieldName === 'sales-per-order') part.perOrder = el.value;
    if (['sales-amount', 'sales-unit', 'sales-order-unit', 'sales-per-order'].indexOf(fieldName) < 0) return;
    // A unit typed in full can add or remove the "How many" box: redraw only then, once. While typing, and when the
    // box stays as it is, only the sum changes, so nothing moves under the finger on the way to Save.
    var box = el.closest('fieldset'), i2 = salesCatalogueItem(part.sid, part.iid), orderUnit = i2 && i2.orderUnit || part.orderUnit;
    var ask = !!(i2 && C.normaliseUnit(part.unit) && C.normaliseUnit(orderUnit) && salesConversion(part, i2) === null);
    // The redraw takes the focus off this box, and the browser sends its change again: that one is not drawn twice.
    if (changed && !salesUnitDraw && (fieldName === 'sales-unit' || fieldName === 'sales-order-unit') && ask !== !!box.querySelector('[data-sf="sales-per-order"]')) {
      salesUnitDraw = true;
      try { draw(); } finally { salesUnitDraw = false; }
      focusBack('[data-sf="' + (ask ? 'sales-per-order' : fieldName) + '"][data-part="' + n + '"]'); return;
    }
    var sum = box.querySelector('.su-sales-sum');
    if (sum) sum.textContent = salesSumText(form.name, part);
  }
  function salesCancelReplacement(id) {
    var sale = M.sales;
    if (!sale.replace || sale.replace.id !== salesCore().itemKey(M.sid, id)) return;
    sale.replace = null;
    var row = rowEl(id), panel = row && row.querySelector('.su-sales-replace');
    if (panel) panel.remove();
  }
  function useSalesSuggestion(id, confirmed) {
    var sale = M.sales, i = item(id);
    var suggestion = i && sale.planner && sale.planner.orderSuggestion(i);
    if (!suggestion || !C.parseQuantity(suggestion.qty, suggestion.unit)) return;
    var key = salesCore().itemKey(M.sid, id), d = draft(), before = String(d.qty[id] || '').trim();
    var current = before && C.parseQuantity(before, fieldUnit('qty', i, d));
    if (confirmed) {
      if (!sale.replace || sale.replace.id !== key || sale.replace.saved !== before || sale.replace.qty !== suggestion.qty) return;
    } else if (before && !(current && current.amount === suggestion.amount && current.unit === suggestion.unit)) {
      sale.replace = { id: key, saved: before, qty: suggestion.qty }; draw();
      focusBack('[data-su="sales-plan-keep"][data-i="' + id + '"]'); return;
    }
    sale.replace = null; d.qty[id] = suggestion.qty; d.units.qty[id] = suggestion.unit; delete d.suggestions[id]; M.review = null;
    clearEntryError('qty', id, suggestion.qty); redrawRow(id);
    focusBack('[data-sf="qty"][data-i="' + id + '"]');
    P.book().say(i.name + ' added to the supplier draft. ' + suggestion.qty + '.');
  }
  function salesClick(cmd, el, id) {
    if (!salesEnabled()) return;
    var sale = M.sales;
    if (cmd === 'sales-week-only' && canEdit() && sale.preview) {
      sale.preview.days = []; sale.preview.daysNotice = ''; sale.problem = ''; draw(); return;
    }
    if (cmd.indexOf('sales-plan-') === 0 && sale.planner) {
      var action = cmd.slice('sales-plan-'.length);
      if (action === 'use' || action === 'replace') useSalesSuggestion(id, action === 'replace');
      else if (action === 'keep') { sale.replace = null; draw(); focusBack('[data-su="sales-plan-use"][data-i="' + id + '"]'); }
      else sale.planner.act(action, id, el);
      return;
    }
    if (cmd === 'sales-refresh') { loadSales(true); return; }
    if (cmd === 'sales-links') { sale.opened = !sale.opened; sale.note = ''; if (sale.opened) needPlanning(); draw(); focusBack(sale.opened ? '#su-sales-links' : '[data-su="sales-links"]'); return; }
    if (cmd === 'sales-all' || cmd === 'sales-needs') { sale.all = cmd === 'sales-all'; sale.page = 0; draw(); focusBack('[data-su="' + cmd + '"]'); return; }
    if (cmd === 'sales-prev' || cmd === 'sales-next') { sale.page += cmd === 'sales-prev' ? -1 : 1; draw(); focusBack('[data-sf="sales-q"]'); return; }
    if (!canEdit()) return;
    if (cmd === 'sales-import') { var file = M.root.querySelector('[data-sf="sales-file"]'); if (file) file.click(); return; }
    if (cmd === 'sales-close-preview') { sale.preview = null; sale.problem = ''; draw(); focusBack('[data-su="sales-import"]'); return; }
    if (cmd === 'sales-save') { saveSalesReport(); return; }
    if (cmd === 'sales-link') { showSalesLink(el.getAttribute('data-name')); return; }
    if (cmd === 'sales-leave') { leaveOutTicked(); return; }
    if (cmd === 'sales-untick') { sale.ticked.clear(); draw(); focusBack('[data-su="sales-needs"]'); return; }
    if (cmd === 'sales-undo') { undoLeaveOut(); return; }
    if (cmd === 'sales-update') { updateSalesCard(el.getAttribute('data-name')); return; }
    if (cmd === 'sales-alike') { linkSalesAlike(); return; }
    if (cmd === 'sales-alike-no') { sale.alike = null; draw(); focusBack('#su-sales-status'); return; }
    if (!sale.link) return;
    if (cmd === 'sales-save-link' || cmd === 'sales-confirm-ignore') { saveSalesLink(cmd === 'sales-confirm-ignore'); return; }
    if (cmd === 'sales-close-link' || cmd === 'sales-back') { sale.link = null; sale.problem = ''; draw(); focusBack('[data-su="sales-links"]'); return; }
    if (cmd === 'sales-card-yes') {
      var yes = sale.link.guess && salesDishes().find(function (r) { return r.id === sale.link.guess.id; });
      if (!yes || sale.link.card) return;
      salesCardFill(sale.link, yes); sale.link.problem = ''; draw(); focusBack('#su-sales-link-title'); return;
    }
    if (cmd === 'sales-card-again') { salesCardAgain(sale.link); sale.link.problem = ''; draw(); focusBack('#su-sales-link-title'); return; }
    if (cmd === 'sales-trim-none' || cmd === 'sales-trim-add') {
      var tn = Number(el.getAttribute('data-part')), tp = sale.link.parts[tn];
      if (!tp || !tp.card || tp.trim === 'na') return;
      tp.trim = cmd === 'sales-trim-none' ? 'none' : 'add'; salesTrimAmount(tp); sale.link.problem = '';
      draw(); focusBack(cmd === 'sales-trim-add' ? '[data-sf="sales-trim"][data-part="' + tn + '"]' : '[data-su="sales-trim-none"][data-part="' + tn + '"]'); return;
    }
    if (cmd === 'sales-trim-same') {
      var sn = Number(el.getAttribute('data-part')), sp = sale.link.parts[sn], pct = Number(el.getAttribute('data-pct'));
      if (!sp || !sp.card || sp.trim === 'na' || !(pct > 0)) return;
      sp.trim = 'add'; sp.pct = String(pct); salesTrimAmount(sp); sale.link.problem = '';
      draw(); focusBack('[data-su="sales-trim-same"][data-part="' + sn + '"][data-pct="' + pct + '"]'); return;
    }
    if (cmd === 'sales-add-part' && sale.link.parts.length < 8) sale.link.parts.push(blankSalesPart());
    if (cmd === 'sales-drop-part' && sale.link.parts.length > 1) sale.link.parts.splice(Number(el.getAttribute('data-part')), 1);
    if (cmd === 'sales-ignore' || cmd === 'sales-cancel-ignore') sale.link.ignore = cmd === 'sales-ignore';
    draw(); focusBack(cmd === 'sales-ignore' ? '[data-su="sales-cancel-ignore"]' : '#su-sales-link-title');
  }
  function orderHTML() {
    var s = supplier(), d = draft(), list = filterItems(false).filter(function (i) { return shown(i, d); }), last = ''; M.page = Math.max(0, Math.min(M.page, Math.ceil(list.length / 20) - 1));
    if (activeTask() === 'review') return reviewHTML();
    if (M.sales.planner) M.sales.planner.beginRows();
    var table = list.map(function (i) { var title = i.category !== last ? '<div class="su-category" data-cat="' + esc(i.category || 'Other items') + '" tabindex="-1">' + esc(i.category || 'Other items') + '</div>' : ''; last = i.category; return title + rowHTML(i); }).join('');
    var context = '<div class="su-order-context">' + infoHTML() + button('history', 'Order history', ' aria-controls="su-order-history" aria-expanded="' + M.historyOpen + '"') + '</div>';
    return toolbarHTML() + '<div class="su-supplier-title"><h3 class="h3">' + esc(s.name) + '</h3>' + '<span class="hint">' + items().length + ' items</span></div>' + salesPanelHTML() + context + filterChips(d) + jumpsHTML(list) + requestsFailHTML() + '<div class="su-table-head"><span>Item / pack</span><span>Par</span><span>Last bought</span><span>To order</span></div>' + (table || '<p class="empty">' + (M.filter ? 'No items match this filter.' : 'No items match.') + '</p>') + dockHTML(d) + unmatchedHTML() + suggestionsHTML() + '<p class="hint su-help">A number uses the order unit shown; type a unit for another, e.g. 2 kg. Par blank is Not set; 0 stays 0.</p>' + historyHTML();
  }
  // The ticked dishes still in this sales week, by their name in the report
  function salesTicked() {
    var sale = M.sales, core = salesCore();
    if (!sale.ticked.size || !sale.opened || sale.link || sale.preview || !canEdit() || !salesEnabled() || !core || !sale.data || !sale.data.report) return [];
    return sale.data.report.rows.filter(function (r) { return sale.ticked.has(core.nameKey(r.name)); }).map(function (r) { return r.name; });
  }
  function salesNames(names) {
    return names.length <= 2 ? names.join(' and ') : names.slice(0, 2).join(', ') + ' and ' + (names.length - 2) + ' more';
  }
  /* Leave out the ticked dishes in one save (council, 13 Dec 2026: "Leave out 5 dishes" 15 taps to 6). Their links as
     they were stay in memory for Undo, which puts them back in one more save while nobody else saved in between. */
  function leaveOutTicked() {
    var sale = M.sales, data = sale.data, core = salesCore(), names = salesTicked();
    if (!names.length || !data || !canEdit() || !sale.ready || sale.reading || sale.stale || M.saving) return;
    var keys = new Set(names.map(core.nameKey)), prior = data.links.filter(function (l) { return keys.has(core.nameKey(l.name)); });
    var links = data.links.filter(function (l) { return !keys.has(core.nameKey(l.name)); })
      .concat(names.map(function (n) { return { name: n, parts: [] }; }));
    saveSalesChange(data.v, data.report, links, 'Left out: ' + salesNames(names) + '.', 'leave', undefined, function (saved) {
      sale.ticked.clear(); sale.undo = { v: saved.v, names: names, prior: clone(prior) };
    });
  }
  /* Update (head chef, 15 Dec 2026, open item 21): a raised card line with its own saved part takes the new amount
     with the same trim, worked out by the core (cardShort(), lineUpdate()). One save, with Undo. Only when this phone
     has the head chef's latest card changes, and the link saves as any other: the same checks as Save. */
  function updateSalesCard(name) {
    var sale = M.sales, data = sale.data, core = salesCore(), summary = salesResults();
    if (!data || !summary || !canEdit() || !sale.ready || sale.reading || sale.stale || M.saving || sale.preview || sale.link || sale.cards !== 'ok') return;
    var key = core.nameKey(name || ''), e = salesStanding(summary).short.get(key);
    var had = data.links.filter(function (l) { return core.nameKey(l.name) === key; })[0];
    if (!had || !salesShortUpdate(e)) return;
    var link, links, parts = clone(had.parts);
    try {
      e.lines.forEach(function (l) {
        var u = l.update, mine = parts.filter(function (p) { return p.line === u.line && p.sid === u.sid && p.iid === u.iid && p.unit === u.unit; });
        if (mine.length !== 1) throw { code: 'invalid', message: 'Check this link with Change.' };
        mine[0].amount = u.amount; mine[0].lineQ = u.lineQ;
      });
      link = core.validateLink({ name: had.name, parts: parts });
      links = data.links.filter(function (l) { return core.nameKey(l.name) !== key; }).concat([link]);
      var issue = core.suggest(data.report, links, M.suppliers).review.find(function (row) { return core.nameKey(row.name) === key; });
      if (issue) throw { code: 'invalid', message: salesReasonWords(issue.reason) };
    } catch (err) {
      sale.problem = had.name + ': ' + salesError(err, 'Check this link with Change.'); draw(); focusBack('#su-sales-status'); return;
    }
    var amounts = salesNames(e.lines.map(function (l) { return (e.lines.length > 1 ? l.name + ' ' : '') + salesAmount(l.update.amount, l.update.unit); }));
    saveSalesChange(data.v, data.report, links, 'Updated ' + had.name + ' to ' + amounts + ', with the same trim.', 'update', undefined, function (saved) {
      sale.undo = { v: saved.v, names: [had.name], prior: [clone(had)], kind: 'update' };
    });
  }
  function undoLeaveOut() {
    var sale = M.sales, data = sale.data, core = salesCore(), u = sale.undo;
    if (!u || !data || data.v !== u.v || !canEdit() || !sale.ready || sale.reading || sale.stale || M.saving) return;
    var keys = new Set(u.names.map(core.nameKey));
    var links = data.links.filter(function (l) { return !keys.has(core.nameKey(l.name)); }).concat(u.prior);
    var said = u.kind === 'alike' ? 'Undone. Not linked: ' + salesNames(u.names) + '.' : u.kind === 'update' ? 'Undone. ' + salesNames(u.names) + ' has its amount from before.' : 'Put back: ' + salesNames(u.names) + '.';
    saveSalesChange(data.v, data.report, links, said, 'undo', undefined, function () { sale.undo = null; });
  }
  /* The same dish under another till name (head chef, 13 Dec 2026): after a link is saved, the dishes whose till name
     differs only in the words in brackets, never in a size or a serve, and that have no link yet (not left out, not
     linked) are offered the same link. Nothing is linked until the chef taps; one save, with Undo. */
  function salesAlikeNames(name, data) {
    var core = salesCore(), key = core.siblingKey(name), mine = core.nameKey(name);
    if (!key || !data || !data.report) return [];
    var have = new Set(data.links.map(function (l) { return core.nameKey(l.name); }));
    return data.report.rows.filter(function (r) {
      var k = core.nameKey(r.name);
      return k !== mine && r.qty > 0 && !have.has(k) && core.siblingKey(r.name) === key;
    }).sort(function (a, b) { return b.qty - a.qty || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }).map(function (r) { return r.name; });
  }
  function salesAlikeFrom() {
    var sale = M.sales, a = sale.alike, core = salesCore();
    if (!a || !sale.data || sale.data.v !== a.v || !core) return null;
    var from = sale.data.links.find(function (l) { return core.nameKey(l.name) === core.nameKey(a.from); });
    return from && from.parts.length ? from : null;
  }
  function salesAlikeLabel(a) {
    var n = a.names.filter(function (x) { return a.ticked.has(salesCore().nameKey(x)); }).length;
    return a.names.length === 1 ? 'Link it the same way' : 'Link ' + n + ' the same way';
  }
  function salesAlikeHTML() {
    var sale = M.sales, a = sale.alike, from = salesAlikeFrom(), core = salesCore();
    if (!from || !canEdit() || sale.link || sale.preview) return '';
    var one = a.names.length === 1, none = !a.names.some(function (x) { return a.ticked.has(core.nameKey(x)); });
    return '<div class="su-sales-alike" role="group" aria-labelledby="su-alike-q"><p class="su-q" id="su-alike-q">' +
      (one ? 'Link ' + esc(a.names[0]) + ' the same way?' : 'Link these the same way?') + '</p>' +
      '<p class="hint">Same till name as ' + esc(a.from) + ' but for the words in brackets. One sale uses ' + esc(salesLinkWords(from)) + '.</p>' +
      (one ? '' : '<div>' + a.names.map(function (x) {
        return '<label class="su-sales-check"><input type="checkbox" data-sf="sales-alike-tick" data-name="' + esc(x) + '"' + (a.ticked.has(core.nameKey(x)) ? ' checked' : '') + '><span>' + esc(x) + '</span></label>';
      }).join('') + '</div>') +
      '<div class="btn-row">' + button('sales-alike', M.saving ? inkLabel('Saving...') : salesAlikeLabel(a), M.saving || sale.stale || none ? ' disabled' : '', true) + button('sales-alike-no', 'No') + '</div></div>';
  }
  function linkSalesAlike() {
    var sale = M.sales, a = sale.alike, data = sale.data, core = salesCore(), from = salesAlikeFrom();
    if (!from || !canEdit() || !sale.ready || sale.reading || sale.stale || M.saving) return;
    var have = new Set(data.links.map(function (l) { return core.nameKey(l.name); }));
    var names = a.names.filter(function (n) { return a.ticked.has(core.nameKey(n)) && !have.has(core.nameKey(n)); }), links;
    try {
      var build = function () { return data.links.concat(names.map(function (n) { return core.validateLink({ name: n, parts: clone(from.parts).map(noLine) }); })); };
      links = build();
      // a dish the sums would hold for review is left for the chef to link on its own
      var keys = new Set(names.map(core.nameKey)), held = new Set(core.suggest(data.report, links, M.suppliers || []).review
        .map(function (r) { return core.nameKey(r.name); }).filter(function (k) { return keys.has(k); }));
      if (held.size) { names = names.filter(function (n) { return !held.has(core.nameKey(n)); }); links = build(); }
    } catch (e) { names = []; }
    if (!names.length) { sale.alike = null; sale.problem = 'These could not be linked the same way. Link each one with Link.'; draw(); focusBack('#su-sales-status'); return; }
    saveSalesChange(data.v, data.report, links, 'Linked the same way: ' + salesNames(names) + '.', 'alike', undefined, function (saved) {
      sale.undo = { v: saved.v, names: names, prior: [], kind: 'alike' };
    });
  }
  /* The dock at the foot of the order. While a dish is being linked it says so, with nothing saved yet, so Review
     order is not one tap away from a half-made link (council, 13 Dec 2026). */
  function dockHTML(d) {
    var link = M.sales.link && canEdit() && salesEnabled() ? M.sales.link : null;
    if (link) return '<div class="su-order-actions sv-dock su-dock-linking"><span class="hint">Linking ' + esc(link.name) + '. Nothing saved yet.</span>' + button('sales-back', 'Back to the order') + '</div>';
    // Dishes ticked in Sales links: the dock is the bar for them, wherever the chef has scrolled to
    var ticked = salesTicked();
    if (ticked.length) return '<div class="su-order-actions sv-dock su-dock-linking"><span class="hint">' + ticked.length + ' dish' + (ticked.length === 1 ? '' : 'es') + ' ticked. Nothing saved yet.</span>' +
      '<div class="btn-row">' + button('sales-untick', 'Clear') + button('sales-leave', M.saving ? inkLabel('Saving...') : 'Leave out ' + ticked.length, M.saving || M.sales.stale ? ' disabled' : '', true) + '</div></div>';
    return '<div class="su-order-actions sv-dock"><span class="hint">' + itemCount(Object.keys(d.qty).filter(function (k) { return String(d.qty[k]).trim(); }).length) + ' in this supplier draft</span>' + button('review', 'Review order', Object.keys(d.qty).some(function (k) { return String(d.qty[k]).trim(); }) ? '' : ' disabled', true) + '</div>';
  }
  function sourceHTML(i) { return '<details class="su-source"><summary>Original record</summary><dl><dt>Item name</dt><dd>' + esc(i.manual ? 'Added manually' : i.source.name) + '</dd><dt>PDF par</dt><dd>' + esc(i.manual ? 'Not applicable' : i.source.par === '' ? 'Not set' : i.source.par) + '</dd><dt>Source</dt><dd>' + esc(i.manual ? 'Manual item' : i.source.file + ', page ' + i.source.page) + '</dd></dl></details>'; }
  function unitField(k, label, value) { return '<label class="field"><span class="label">' + label + '</span><input class="search" data-sf="' + k + '" value="' + esc(value || '') + '" list="su-unit-list" maxlength="40" placeholder="Unconfirmed"></label>'; }
  function editorHTML() {
    var e = M.ed, i = e.value, old = e.original, manual = !old || old.manual;
    return '<div class="su-editor"><h2 id="rtitle" tabindex="-1">' + (old ? manual ? 'Edit item' : 'Edit par' : 'Add item') + '</h2><p class="hint">' + esc(supplier().name) + '</p>' + statusHTML() + '<p class="hint">' + (manual ? 'Item name is required. A par is optional.' : 'Imported names and original PDF records stay unchanged.') + '</p><div class="su-form-grid">' + field('name', 'Item name', i.name, { readonly: !manual, max: 180 }) + field('par', 'Current par', i.par, { placeholder: 'Not set', decimal: true, max: 40 }) + '</div><p class="hint">Leave par blank for Not set. Save 0 to keep an explicit zero.</p><details class="su-more"' + (e.more ? ' open' : '') + '><summary>More item details</summary><div class="su-form-grid">' + field('pack', 'Pack description', i.pack, { max: 120 }) + field('category', 'Category', i.category, { max: 80 }) + field('group', 'Source group', i.group, { max: 80 }) + unitField('parUnit', 'Par unit', i.parUnit) + unitField('orderUnit', 'Order unit', i.orderUnit) + field('factor', 'Par units in one order unit', i.factor || '', { placeholder: 'Unconfirmed', decimal: true, max: 30 }) + '</div><p class="hint">Only enter a conversion after verifying it. For example, 5 kg per carton means 5, with kg as the par unit and carton as the order unit. Blank leaves stock-based conversions off.</p>' + field('aliases', 'Other names used on staff requests', (i.aliases || []).join(', '), { placeholder: 'Separate exact aliases with commas', max: 1500 }) + '<p class="hint">Aliases help match staff requests. Matching never uses a spelling guess.</p></details>' + (old ? sourceHTML(old) : '') + (M.archive ? archiveHTML() : '') + '<div class="btn-row su-editor-actions">' + button('save-item', M.saving ? inkLabel('Saving...') : 'Save changes', M.saving ? ' disabled aria-busy="true"' : itemSame() ? ' disabled' : '', true) + (old ? old.archived ? smallButton('restore', 'Restore item', ' data-i="' + esc(old.id) + '"') : smallButton('archive', 'Archive item', ' data-i="' + esc(old.id) + '"') : '') + '</div>' + (e.stale ? '<div class="btn-row">' + button('reload-form', 'Load latest catalogue and keep these edits') + '</div>' : '') + '<datalist id="su-unit-list">' + ['kg', 'g', 'L', 'mL', 'each', 'pack', 'bag', 'carton', 'case', 'bunch', 'dozen', 'tray', 'tub'].map(function (u) { return '<option value="' + u + '"></option>'; }).join('') + '</datalist></div>';
  }
  function archiveHTML() { var i = item(M.archive); return i ? '<div class="su-confirm"><h4>Archive ' + esc(i.name) + '?</h4><p>It leaves new order sheets. Its original record and past orders stay.' + (String(draft().qty[i.id] || '').trim() ? ' This also removes its quantity from the current draft.' : '') + '</p><div class="btn-row">' + button('archive-confirm', 'Archive item', ' data-i="' + esc(i.id) + '"', true) + button('archive-cancel', 'Cancel') + '</div></div>' : ''; }
  function auditHTML() {
    var a = M.audit[M.sid] || {}, body = a.busy ? loading('Reading changes...', 'orders', 2) : a.err ? readLine(a.err, 'data-su="audit-retry"') : (a.rows || []).length ? a.rows.map(function (r) { return '<article class="su-audit-row"><b>' + esc(r.action) + '</b><span class="hint">' + esc(dateText(r.at)) + ' · ' + esc(B().name(r.by) || 'Chef') + '</span><p class="hint">Before: ' + esc(JSON.stringify(r.before)) + '</p><p class="hint">After: ' + esc(JSON.stringify(r.after)) + '</p></article>'; }).join('') : '<p class="hint">No changes recorded yet.</p>';
    return '<section class="su-disclosure"><button type="button" class="su-disclosure-button" data-su="audit" aria-expanded="' + M.auditOpen + '">Changes <span class="hint">' + (M.auditOpen ? 'Hide' : 'Show') + '</span></button>' + (M.auditOpen ? '<div class="su-disclosure-body">' + body + '</div>' : '') + '</section>';
  }
  /* Use a spreadsheet (owner, 2 Dec 2026, docs/chef-uploads-options/brief.md): one supplier's items and pars go out and
     come back. Only named columns are read (Item, Pack, Par, Par unit, Order unit, Other names, Book ref); price, code
     and every other column are left out by name, and the check says so (no prices or supplier codes in the book). Pars,
     par units and other names change ("was, now"); new items are added as manual items; nothing is archived. One save:
     the whole catalogue through store.saveCatalogue() with its version, as an item edit does. js/sheet.js is lazy. */
  function sheetReview() { return !!(M.sheet && M.sheet.result && M.sheet.sid === M.sid); }
  function sheetDirty() { return !!(M.sheet && M.sheet.result && M.sheet.result.rows.some(function (r) { return r.on; })); }
  function sheetHTML() {
    var sh = M.sheet, s = supplier(); if (!s) return '';
    var head = '<div class="su-sheet">' + button('sheet', 'Use a spreadsheet', ' aria-expanded="' + !!(sh && sh.open && sh.sid === s.id) + '"' + (M.saving ? ' disabled' : ''));
    if (!sh || !sh.open || sh.sid !== s.id) return head + '</div>';
    if (!(window.LK_SHEET && window.LK_SHEET.api === 1)) return head + '<p class="hint" role="status">' + esc(sh.loadError || 'Getting the spreadsheet ready...') + '</p></div>';
    if (!sh.result) return head + '<p class="hint">1. Download ' + esc(s.name) + '’s items. 2. Change pars or add items in any spreadsheet app. 3. Bring it back. Prices and supplier codes are never kept.</p>' +
      '<div class="btn-row">' + button('sheet-down', 'Download ' + esc(s.name) + '’s items') + '<label class="btn dark su-sheet-file"><input type="file" class="visually-hidden" accept=".csv,text/csv" data-sf="sheet-file">Bring it back</label></div>' +
      // every supplier in one file (owner, 3 Dec 2026): the same columns with Supplier first, each part read as above
      ((M.suppliers || []).length > 1 && window.LK_SHEET.split ? '<p class="hint su-sheet-all">Or every supplier in one file, with a Supplier column.</p><div class="btn-row">' + button('sheet-down-all', 'Download every supplier') + '<label class="btn su-sheet-file"><input type="file" class="visually-hidden" accept=".csv,text/csv" data-sf="sheet-file-all">Bring back every supplier</label></div>' : '') +
      (sh.error ? '<p class="su-error" role="alert">' + esc(sh.error) + '</p>' : '') + (sh.done ? '<p class="su-status" role="status">' + esc(sh.done) + '</p>' : '') + '</div>';
    var res = sh.result, rows = res.rows, ticked = rows.filter(function (r) { return r.on; }).length;
    var nChg = rows.filter(function (r) { return r.kind === 'changed'; }).length, nNew = rows.length - nChg;
    var count = [nChg ? nChg + ' changed' : '', nNew ? nNew + ' new' : '', res.same ? res.same + ' the same' : '', res.bad.length ? res.bad.length + ' not read' : ''].filter(Boolean).join(' · ') || 'Nothing to change';
    return head + '<section class="su-sheet-review" aria-labelledby="su-sheet-h"><h3 id="su-sheet-h" class="h3" tabindex="-1">' + (res.all ? 'Every supplier' : esc(s.name)) + ': check what the book read</h3><p class="su-sheet-count" role="status">' + esc(count) + '</p>' +
      '<div class="btn-row">' + button('sheet-save', M.saving ? 'Saving...' : ticked ? 'Save ' + ticked + (ticked === 1 ? ' change' : ' changes') : 'Nothing to save', (!ticked || M.saving ? ' disabled' : ''), true) + button('sheet-cancel', 'Cancel', M.saving ? ' disabled' : '') + '</div>' +
      (res.dropped.length ? '<p class="hint su-sheet-dropped">Left out, never kept: ' + esc(res.dropped.join(', ')) + '. Prices and supplier codes stay out of the book.</p>' : '<p class="hint">Changes and new items only; nothing is archived.</p>') +
      (sh.error ? '<p class="su-error" role="alert">' + esc(sh.error) + '</p>' : '') +
      (res.bad.length ? '<div class="cln-attention" role="note"><b>' + res.bad.length + (res.bad.length === 1 ? ' row not read:' : ' rows not read:') + '</b><ul>' + res.bad.map(function (b) { return '<li>Row ' + b.row + (b.text ? ' (' + esc(b.text) + ')' : '') + ': ' + esc(b.why) + '.</li>'; }).join('') + '</ul></div>' : '') +
      (res.all ? res.parts.map(function (pt) { return pt.rows.length ? '<h4 class="h4 su-sheet-sup">' + esc(pt.name) + '</h4><ul class="su-sheet-list">' + pt.rows.map(function (r) { return sheetRowHTML(r, rows.indexOf(r)); }).join('') + '</ul>' : ''; }).join('') + '</section></div>' :
      '<ul class="su-sheet-list">' + rows.map(sheetRowHTML).join('') + '</ul></section></div>');
  }
  function sheetRowHTML(r, i) {
        var it = r.item, line = r.kind === 'changed' ? r.diffs.map(function (d) { return d.what + ': was ' + (d.was || 'empty') + ', now ' + (d.now || 'empty'); }).join(' · ') : [it.pack, it.par ? 'Par ' + it.par + (it.parUnit ? ' ' + it.parUnit : '') : 'No par', it.orderUnit ? 'ordered by ' + it.orderUnit : ''].filter(Boolean).join(' · ') + (r.kind === 'check' ? '. Close to ' + r.near + ', already here. Tick only if this is another item.' : '');
        return '<li><label><input type="checkbox" data-sf="sheet-tick" data-i="' + i + '"' + (r.on ? ' checked' : '') + (M.saving ? ' disabled' : '') + '><span><b>' + esc(it.name) + '</b><small>' + esc(line) + '</small>' + (r.failed ? '<small class="su-error">' + esc(r.failed) + '</small>' : '') + '</span></label><span class="cln-sheet-tag">' + (r.failed ? 'Not saved' : r.kind === 'changed' ? 'Changed' : r.kind === 'new' ? 'New' : 'Check') + '</span></li>';
  }
  function sheetOpen() {
    var s = supplier(); if (!s || !canEdit()) return;
    if (M.sheet && M.sheet.open && M.sheet.sid === s.id && !M.sheet.result) { M.sheet = null; draw(); return; }
    M.sheet = { open: true, sid: s.id }; draw();
    if (window.LK_SHEET && window.LK_SHEET.api === 1) return;
    var mine = M.sheet;
    window.LK_APP.load('js/sheet.js?v=1').then(function () { if (M.sheet !== mine) return; if (!(window.LK_SHEET && window.LK_SHEET.api === 1)) mine.loadError = 'Reload the book to use a spreadsheet.'; draw(); },
      function () { if (M.sheet !== mine) return; mine.loadError = 'Could not get the spreadsheet ready. Check the signal.'; draw(); });
  }
  function sheetFile(input) {
    var file = input.files && input.files[0], mine = M.sheet, s = supplier(); input.value = '';
    if (!file || !mine || !s || mine.sid !== s.id || !window.LK_SHEET) return;
    if (file.size > 1024 * 1024) { mine.error = 'This file is too big for a supplier list. Nothing was read.'; draw(); return; }
    var reader = new FileReader();
    reader.onload = function () {
      if (M.sheet !== mine || !supplier() || supplier().id !== mine.sid) return;
      var res = window.LK_SHEET.parsRead(String(reader.result || ''), supplier().items);
      mine.done = ''; if (!res.ok) { mine.error = res.why + ' Nothing was saved.'; mine.result = null; } else { mine.error = ''; mine.result = res; mine.baseV = supplier().v; }
      draw(); var h = M.root && M.root.querySelector('#su-sheet-h'); if (h) h.focus();
    };
    reader.onerror = function () { if (M.sheet !== mine) return; mine.error = 'Could not open this file. Nothing was read.'; draw(); };
    reader.readAsText(file);
  }
  // the supplier's whole list with the ticked rows of one part applied; a row that cannot go in is marked failed
  function sheetApply(s, rows) {
    var list = s.items.slice(), ok = [];
    rows.forEach(function (r) {
      if (!r.on) return; r.failed = '';
      try {
        if (r.old) {
          var cur = list.filter(function (x) { return x.id === r.old.id; })[0]; if (!cur) throw { message: 'This item is no longer on the list. Download again.' };
          var changed = C.cleanItem(Object.assign({}, cur, { par: r.item.par, parUnit: r.item.parUnit, aliases: r.item.aliases }), cur);
          list = list.map(function (x) { return x.id === changed.id ? changed : x; });
        } else {
          var added = C.cleanItem({ id: uuid('i'), name: r.item.name, pack: r.item.pack, group: 'Manual items', category: 'Manual items', par: r.item.par, parUnit: r.item.parUnit, orderUnit: r.item.orderUnit, factor: 0, aliases: r.item.aliases, archived: false, manual: true, source: { file: '', page: 0, row: 0, name: '', par: '' } });
          if (C.duplicateItems(list, added).some(function (x) { return C.normaliseName(x.pack) === C.normaliseName(added.pack); })) throw { message: 'This item and pack are already on the list.' };
          list.push(added);
        }
        ok.push(r);
      } catch (e) { r.failed = e && e.message || 'Check this row.'; }
    });
    return { list: list, ok: ok };
  }
  /* Every supplier in one file (owner, 3 Dec 2026). The Supplier column splits it (LK_SHEET.split()); each part is read
     by parsRead() against that supplier's own items, as one supplier's file is, and its row numbers are the file's.
     No read: the catalogues are already on the page. Save: one catalogue write per supplier, each with its own version,
     one after another; a supplier changed meanwhile is not saved and says so, the others are. */
  function sheetFileAll(input) {
    var file = input.files && input.files[0], mine = M.sheet; input.value = '';
    if (!file || !mine || !window.LK_SHEET || !window.LK_SHEET.split) return;
    if (file.size > 4 * 1024 * 1024) { mine.error = 'This file is too big for the supplier lists. Nothing was read.'; draw(); return; }
    var reader = new FileReader();
    reader.onload = function () {
      if (M.sheet !== mine) return;
      var L = window.LK_SHEET, sups = M.suppliers || [], sp = L.split(String(reader.result || ''), 'Supplier', sups.map(function (x) { return x.name; }));
      mine.done = '';
      if (!sp.ok) { mine.error = sp.why + ' Nothing was saved.'; mine.result = null; draw(); return; }
      var parts = [], rows = [], bad = sp.bad.slice(), same = 0, dropped = [], why = '';
      sp.parts.forEach(function (pt) {
        var sup = sups.filter(function (x) { return x.name === pt.name; })[0]; if (!sup) return;
        var res = L.remap(L.parsRead(pt.text, sup.items), pt);
        if (!res.ok) { why = why || pt.name + ': ' + res.why; return; }
        res.rows.forEach(function (r) { rows.push(r); });
        bad = bad.concat(res.bad.map(function (b) { return Object.assign({}, b, { text: b.text ? pt.name + ', ' + b.text : pt.name }); }));
        same += res.same; res.dropped.forEach(function (d) { if (dropped.indexOf(d) < 0) dropped.push(d); });
        parts.push({ sid: sup.id, name: sup.name, baseV: sup.v, rows: res.rows });
      });
      if (why) { mine.error = why + ' Nothing was saved.'; mine.result = null; draw(); return; }
      bad.sort(function (a, b) { return a.row - b.row; });
      mine.error = ''; mine.result = { all: true, rows: rows, parts: parts, bad: bad, same: same, dropped: dropped };
      draw(); var h = M.root && M.root.querySelector('#su-sheet-h'); if (h) h.focus();
    };
    reader.onerror = function () { if (M.sheet !== mine) return; mine.error = 'Could not open this file. Nothing was read.'; draw(); };
    reader.readAsText(file);
  }
  function sheetSaveAll() {
    var mine = M.sheet, res = mine && mine.result; if (!res || !res.all || M.saving || !canEdit()) return;
    var plans = [];
    res.parts.forEach(function (pt) {
      var sup = (M.suppliers || []).filter(function (x) { return x.id === pt.sid; })[0], on = pt.rows.filter(function (r) { return r.on; });
      on.forEach(function (r) { r.failed = ''; });
      if (!on.length) return;
      if (!sup) { on.forEach(function (r) { r.failed = 'This supplier is no longer in the book.'; }); return; }
      var applied = sheetApply(sup, on); plans.push({ pt: pt, sup: sup, list: applied.list, ok: applied.ok });
    });
    if (res.rows.some(function (r) { return r.on && r.failed; })) { mine.error = 'Untick or fix the rows marked Not saved, then save again. Nothing was saved yet.'; draw(); return; }
    if (!plans.length) { draw(); return; }
    M.saving = true; mine.error = ''; draw(); var g = generation, saved = [], missed = [];
    function words(ok) { var c = ok.filter(function (r) { return r.old; }).length, a = ok.length - c; return [c ? c + (c === 1 ? ' change' : ' changes') : '', a ? a + (a === 1 ? ' new item' : ' new items') : ''].filter(Boolean).join(' and '); }
    function next(i) {
      if (g !== generation) return;
      if (i >= plans.length) {
        M.saving = false;
        var done = (saved.length ? 'Saved from the spreadsheet: ' + saved.join('; ') + '. Current pars are updated; past order sheets are unchanged.' : 'Nothing was saved.');
        M.sheet = { open: true, sid: mine.sid, done: done, error: missed.length ? 'Not saved: ' + missed.join('; ') + '.' : '' }; draw(); return;
      }
      var pl = plans[i];
      store.saveCatalogue(pl.sup.id, pl.pt.baseV, { items: pl.list }, { itemId: '', action: 'sheet' }).then(function (sv) {
        if (g !== generation) return; rememberSupplier(sv); saved.push(pl.sup.name + ', ' + words(pl.ok)); next(i + 1);
      }, function (e) {
        if (g !== generation) return; missed.push(pl.sup.name + (e && e.code === 'stale' ? ': someone changed it while you checked. Download it again' : ': ' + errorText(e))); next(i + 1);
      });
    }
    next(0);
  }
  function sheetSave() {
    var mine = M.sheet, s = supplier(); if (!mine || !mine.result || !s || mine.sid !== s.id || M.saving || !canEdit()) return;
    if (mine.result.all) { sheetSaveAll(); return; }
    var applied = sheetApply(s, mine.result.rows), list = applied.list, ok = applied.ok;
    if (!ok.length) { draw(); return; }
    if (mine.result.rows.some(function (r) { return r.on && r.failed; })) { mine.error = 'Untick or fix the rows marked Not saved, then save again. Nothing was saved yet.'; draw(); return; }
    M.saving = true; mine.error = ''; draw(); var g = generation, changed = ok.filter(function (r) { return r.old; }).length, added = ok.length - changed;
    store.saveCatalogue(s.id, mine.baseV, { items: list }, { itemId: '', action: 'sheet' }).then(function (saved) {
      if (g !== generation) return; rememberSupplier(saved); M.saving = false;
      var words = [changed ? changed + (changed === 1 ? ' change' : ' changes') : '', added ? added + (added === 1 ? ' new item' : ' new items') : ''].filter(Boolean).join(' and ');
      M.sheet = { open: true, sid: s.id, done: 'Saved ' + words + ' from the spreadsheet. Current pars are updated; past order sheets are unchanged.' }; draw();
    }, function (e) { if (g !== generation) return; M.saving = false; mine.error = e && e.code === 'stale' ? 'Someone changed this supplier while you checked. Download the items again. Nothing was saved.' : errorText(e); draw(); });
  }
  function manageHTML() {
    if (!canEdit()) return '<p class="empty">Only the head chef or verified owner manages the supplier catalogue. You can use Supplier order and history.</p>';
    var task = activeTask();
    if (task === 'editor') return editorHTML();
    if (task === 'supplier') return supplierEditorHTML();
    if (task === 'import') return importHTML();
    if (sheetReview()) return '<p class="hint su-breadcrumb">Content / Suppliers &amp; pars</p>' + sheetHTML();
    var list = filterItems(true); M.page = Math.max(0, Math.min(M.page, Math.ceil(list.length / 20) - 1));
    return '<p class="hint su-breadcrumb">Content / Suppliers &amp; pars</p><div class="su-manage-links"><div class="btn-row">' + button('import', 'Import catalogue') + smallButton('supplier-settings', 'Supplier settings') + '</div><button type="button" class="p-x" data-su="cutoff-settings">Order cut-offs in Admin settings</button></div>' + sheetHTML() + (M.msg && M.msgAt === 'import' ? '<p id="su-import-status" class="su-status" role="status">' + esc(M.msg) + '</p>' : '') + toolbarHTML() + '<div class="su-catalogue-options"><span class="hint">' + esc(supplier().name) + ' · revision ' + supplier().v + '</span><label><input type="checkbox" data-sf="includeArchived"' + (M.includeArchived ? ' checked' : '') + '> Include archived</label></div>' + (M.archive ? archiveHTML() : '') + '<div class="su-catalogue-head">' + catalogueHeading('name', 'Item / source') + catalogueHeading('par', 'Current par') + catalogueHeading('source', 'PDF par') + '<span></span></div>' + list.slice(M.page * 20, M.page * 20 + 20).map(function (i) { return '<div class="su-catalogue-row' + (i.archived ? ' is-archived' : '') + '"><div><b>' + esc(i.name) + '</b>' + (M.stamp && M.stamp.id === i.id ? '<span class="lk-stamp">' + esc(M.stamp.word) + ' ' + esc(M.stamp.at) + '</span>' : '') + '<span class="hint">Pack: ' + esc(i.pack || 'Not set') + ' · ' + (i.manual ? 'Manual item' : esc(i.source.file) + ' · page ' + esc(i.source.page)) + (i.archived ? ' · Archived' : '') + '</span></div><div><span class="su-mobile-label">Current par</span><b>' + esc(currentPar(i)) + '</b></div><div><span class="su-mobile-label">PDF par</span>' + esc(i.manual ? 'Manual' : i.source.par === '' ? 'Not set' : i.source.par) + '</div><div class="btn-row">' + button('edit', i.manual ? 'Edit item' : 'Edit par', ' data-i="' + esc(i.id) + '"') + (i.archived ? smallButton('restore', 'Restore', ' data-i="' + esc(i.id) + '"') : '') + '</div></div>'; }).join('') + (!list.length ? '<p class="empty">No items match.</p>' : '') + pager(list) + auditHTML();
  }
  function supplierEditorHTML() {
    var e = M.supplierEd, cuts = B().cuts();
    return '<section class="su-editor"><h2 id="rtitle" tabindex="-1">' + (e.existing ? 'Supplier settings' : 'Add supplier') + '</h2>' + statusHTML() + '<div class="su-form-grid">' + field('supplierName', 'Supplier name', e.value.name, { max: 80 }) + '<label class="field"><span class="label">Existing order reminder</span><select class="search" data-sf="supplierCutoff"><option value="">No reminder linked</option>' + cuts.map(function (c) { return '<option value="' + esc(c.id) + '"' + (e.value.cutoffId === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label></div><p class="hint">This links the existing reminder. Delivery days and cut-off times stay in Admin settings.</p><div class="btn-row">' + button('save-supplier', M.saving ? inkLabel('Saving...') : 'Save supplier', M.saving ? ' disabled aria-busy="true"' : supplierSame() ? ' disabled' : '', true) + '</div></section>';
  }
  function sequenceHTML(list, label) {
    return '<details class="su-more"><summary>' + esc(label) + '</summary><ol>' + list.map(function (i) { return '<li>' + esc(i.name) + (i.pack ? ' · ' + esc(i.pack) : '') + (i.archived ? ' (archived)' : '') + '</li>'; }).join('') + '</ol></details>';
  }
  function importHTML() {
    if (M.importing.kind === 'supplier-template-order') return templateImportHTML();
    var n = M.importing.suppliers.reduce(function (a, s) { return a + s.items.filter(function (i) { return !s.replaceItems || !i.archived; }).length; }, 0), cuts = B().cuts();
    var replacing = M.importing.suppliers.some(function (s) { return !!s.replaceItems; });
    var splitting = M.importing.suppliers.some(function (s) { return !!s.splitFrom; });
    var rows = M.importing.suppliers.map(function (s) {
      var shown = s.replaceItems ? s.items.filter(function (i) { return !i.archived; }) : s.items;
      var selected = M.importMap[s.id] || '', options = cuts.slice(), keep = cuts.filter(function (c) { return c.id === selected; })[0];
      if (keep && !options.some(function (c) { return c.id === selected; })) options.push(keep);
      var origin = s.splitFrom && (M.suppliers || []).filter(function (x) { return x.id === s.splitFrom; })[0];
      var split = s.splitFrom ? '<p class="hint">Separate from ' + esc(origin ? origin.name : s.splitFrom) + '. Saved item IDs and previous quantities are kept. Original entries are archived under the old supplier and its orders stay unchanged. Choose this supplier\'s own reminder below.</p>' : '';
      var reuse = (M.importReuses || []).filter(function (x) { return x.id === s.id; })[0], reused = reuse ? '<p class="hint">Use the existing ' + esc(reuse.name) + ' catalogue. Its saved item IDs, current pars and previous orders are kept.</p>' : '';
      return '<div class="su-import-row"><b>' + esc(reuse ? reuse.name : s.name) + '</b><span class="hint">' + shown.length + ' items</span>' + split + reused + (s.replaceItems ? '<p class="hint">Replace current list. Only active template items will appear on new order sheets. Other products will be archived, and listed active products will be restored if previously archived. Past orders and current pars are kept.</p>' : '') + sequenceHTML(shown, s.replaceItems ? 'View new template sequence' : 'View file sequence') + '<label class="field"><span class="label">Existing reminder</span><select class="search" data-sf="import-cutoff" data-sid="' + esc(s.id) + '"><option value="">No reminder linked</option>' + options.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label></div>';
    }).join('');
    return '<section class="su-editor"><h2 id="rtitle" tabindex="-1">Review catalogue import</h2>' + statusHTML() + '<p>' + M.importing.suppliers.length + ' suppliers · ' + n + ' items. Check each existing reminder link before importing.</p>' + (splitting ? '<p class="hint">The separated suppliers can use different delivery dates and order cut-offs. Delivery days stay in Order cut-offs.</p>' : '') + rows + (replacing ? '<p class="hint">Lists marked Replace follow their active template sequence. Products outside those templates are archived. Suppliers absent from this file stay unchanged. Previous quantities and delivery settings are kept.</p>' : '<p class="hint">Existing items follow this file\'s sequence. Current pars and previous quantities stay with their saved items. Any existing items absent from the file stay at the end.</p>') + '<div class="btn-row">' + button('import-apply', M.saving ? inkLabel('Importing...') : 'Import catalogue', M.saving ? ' disabled aria-busy="true"' : '', true) + '</div></section>';
  }
  function templateImportHTML() {
    var plan = M.importPlan, changed = plan && plan.plans.some(function (s) { return s.changed; });
    return '<section class="su-editor"><h2 id="rtitle" tabindex="-1">Review template order</h2>' + statusHTML() +
      (plan ? '<p>' + plan.matched + ' template items matched across ' + plan.plans.length + ' suppliers.</p><p class="hint">Only the item sequence changes. Previous quantities, typed quantities, pars and original records stay with their existing items.</p>' +
      plan.plans.map(function (s) { return '<div class="su-import-row"><b>' + esc(s.name) + '</b><span class="hint">' + s.matched + ' template items · ' + s.retained + ' other existing items kept at the end · ' + (s.changed ? 'sequence will change' : 'already in this sequence') + '</span>' + sequenceHTML(s.items, 'View item sequence') + '</div>'; }).join('') : '<p class="hint">Close this review and import the file again after refreshing the catalogue.</p>') +
      '<div class="btn-row">' + button('import-apply', M.saving ? inkLabel('Saving...') : changed ? 'Apply template order' : plan ? 'Already in template order' : 'Review unavailable', M.saving ? ' disabled aria-busy="true"' : !changed ? ' disabled' : '', true) + '</div></section>';
  }
  function mainHTML() {
    if (!canRead()) return '<section class="su-wrap"><h2 id="rtitle" tabindex="-1">Supplier order</h2><p class="empty">Sign in as the head chef, a sous chef or the verified owner to open supplier orders.</p></section>';
    // Focused tasks replace the workspace heading and tools. One header arrow returns to their parent.
    var task = activeTask();
    // Until a recording is confirmed, another route offers recovery only. Workspace edits must not replace its ID.
    if (M.review && (M.saving || M.review.uncertain) && task !== 'review') return '<section class="su-wrap"><h2 id="rtitle" tabindex="-1">Confirm order recording</h2>' + statusHTML() + '</section>';
    if (task === 'portion') return '<section class="su-wrap su-portion">' + M.portion.html() + '</section>';
    if (M.suppliers && (task === 'editor' || task === 'supplier' || task === 'import' || task === 'review')) return '<section class="su-wrap">' + (task === 'editor' ? editorHTML() : task === 'supplier' ? supplierEditorHTML() : task === 'import' ? importHTML() : reviewHTML()) + '</section>';
    var order = M.mode === 'order' && M.suppliers && M.suppliers.length && !cutCard();
    var tools = '<div class="su-workspace-tools">' + button('collapse', M.sidebar ? 'Hide suppliers' : 'Show suppliers', ' aria-expanded="' + M.sidebar + '"') + '</div>';
    var header = headerHTML();
    var html = (order ? '<div class="su-order-heading">' + header + tools + '</div>' : header) + statusHTML() + unreadHTML() + salesUploadSummary();
    if (M.busy && !M.suppliers) return '<section class="su-wrap">' + html + loading('Reading the supplier catalogue...', 'orders', 3) + '</section>';
    if (!M.suppliers) return '<section class="su-wrap">' + html + '</section>';
    if (cutCard()) return '<section class="su-wrap">' + html + cutCardHTML() + '</section>';
    if (!M.suppliers.length) return '<section class="su-wrap">' + html + (M.route.upload === 'sales' ? salesPanelHTML() : '') + ((M.unread || []).length ? '' : emptyHTML() + importInputHTML()) + '</section>';
    return '<section class="su-wrap' + (order ? ' su-order-workspace' : '') + '">' + html + (order ? '' : tools) + '<div class="su-layout' + (M.sidebar ? '' : ' is-collapsed') + '">' + sidebarHTML() + '<div class="su-content">' + (M.mode === 'manage' ? manageHTML() : orderHTML()) + '</div></div>' + importInputHTML() + '</section>';
  }
  // Move the same cut-off, Last order and History controls at the layout boundary. Keep any field or action in focus.
  function placeOrderContext() {
    var context = M.root && M.root.querySelector('.su-order-context'); if (!context) return;
    var wide = orderWide.matches && M.sidebar, parent = wide ? M.root.querySelector('.su-side') : context;
    var info = M.root.querySelector('.su-info'); if (info.parentNode === parent) return;
    var active = document.activeElement, history = M.root.querySelector('[data-su="history"]');
    parent.append(info); (wide ? M.root.querySelector('.su-toolbar') : context).append(history);
    if (active && (info.contains(active) || history === active) && active.getClientRects().length) active.focus({ preventScroll: true });
  }
  /* Saved suppliers the catalogue check refused (supplier-store.js loadSuppliers, 5 Nov 2026): named, so the head chef
     knows which one, while the others work. Read with the list, no extra reads. */
  function unreadHTML() {
    var u = M.unread || [];
    if (!u.length) return '';
    return '<section class="su-error su-unread" role="status"><b>' + (u.length === 1 ? 'One supplier could not be read' : u.length + ' suppliers could not be read') + '</b><ul>' + u.map(function (x) {
      return '<li>' + esc(x.name) + (x.item ? ': ' + esc(x.item) : '') + (x.field ? ' <small class="hint">(' + esc(x.field) + ')</small>' : '') + '</li>';
    }).join('') + '</ul><p>' + (M.suppliers && M.suppliers.length ? 'The other suppliers work as usual. ' : '') + 'Nothing was changed. Send a screenshot of this to whoever looks after the book.</p></section>';
  }
  function importInputHTML() { return canEdit() ? '<input class="visually-hidden" type="file" accept="application/json,.json" data-sf="import" aria-label="Import private supplier catalogue">' : ''; }
  function draw() {
    if (!M.root || !document.body.contains(M.root)) return;
    if (M.stampNext) { landOnItem(M.stampNext.id, M.stampNext.word); return; }
    if (M.stamp && activeTask() !== 'catalogue') M.stamp = null;   // the stamp goes with the catalogue view
    if (!M.msg) M.msgAt = '';
    var active = document.activeElement, keep = active && M.root.contains(active) ? { field: active.getAttribute('data-sf'), id: active.getAttribute('data-i'), part: active.getAttribute('data-part'), start: active.selectionStart, end: active.selectionEnd } : null;
    var historyFocus = active && active.id === 'su-history-title';
    var uploadTarget = uploadFocusTarget(), keepUpload = uploadTarget && active && M.root.contains(active) && active.matches(uploadTarget);
    var ux = window.LK_UX, keepSearch = keep && (keep.field === 'q' || keep.field === 'historyQ' || keep.field === 'sameQ') && ux && ux.restoreFocus;
    var y = window.scrollY;
    if (keepSearch) active._uxRedrawing = true;
    try { M.root.innerHTML = mainHTML(); } finally { if (keepSearch) delete active._uxRedrawing; }
    placeOrderContext(); if (M.saving) Array.prototype.forEach.call(M.root.querySelectorAll('input,select,textarea,button'), function (n) { n.disabled = true; }); window.scrollTo(0, y);
    if (keep && keep.field) {
      var candidates = M.root.querySelectorAll('[data-sf]'), found = Array.prototype.filter.call(candidates, function (n) { return n.getAttribute('data-sf') === keep.field && n.getAttribute('data-i') === keep.id && n.getAttribute('data-part') === keep.part; })[0];
      if (found) {
        // The shared search wraps the replacement before the caret goes back, as in Find a drawing.
        if (keepSearch) { ux.enhance(M.root); ux.restoreFocus(found); } else found.focus({ preventScroll: true });
        if (typeof keep.start === 'number') try { found.setSelectionRange(keep.start, keep.end); } catch (e) {}
      }
    }
    if (historyFocus) { var title = M.root.querySelector('#su-history-title'); if (title) title.focus({ preventScroll: true }); }
    keepChipInView();
    if (uploadTarget && (M.focusUpload || keepUpload) && M.root.querySelector(uploadTarget)) {
      M.focusUpload = false;
      var root = M.root;
      // The app focuses the page heading on entry. Once the target is ready, finish that navigation at the file action.
      requestAnimationFrame(function () {
        if (M.root !== root || !root.isConnected || !canRead()) return;
        var current = document.activeElement;
        if (current !== document.body && current.id !== 'rtitle' && !current.matches(uploadTarget)) return;
        focusBack(uploadTarget);
      });
    }
    window.dispatchEvent(new Event('lk-nav'));
    if (M.portionWanted && canRead() && salesEnabled() && store && M.suppliers && !portionOpening) openPortion(null);
  }
  function leaveForm(key) { if (!formDirty() || M.armedLeave === key) { M.ed = null; M.supplierEd = null; M.armedLeave = ''; return true; } M.armedLeave = key; message('These changes are not saved. Save them, or press Back again to discard them.'); return false; }
  function disarmLeave() {
    if (!M.armedLeave) return;
    M.armedLeave = ''; M.msg = '';
    var status = M.root.querySelector('.su-status'); if (status) status.remove();
    window.dispatchEvent(new Event('lk-nav'));
  }
  function focusTask() {
    window.scrollTo(0, 0);
    var el = M.root && M.root.querySelector('#rtitle'); if (el) el.focus({ preventScroll: true });
  }
  function focusBack(selector) {
    var el = M.root && M.root.querySelector(selector);
    if (el) { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); }
  }
  function jumpTo(heading) {
    if (!heading) return;
    heading.scrollIntoView({ block: 'start', behavior: 'instant' }); heading.focus({ preventScroll: true });
    // Product rows above the target can take their real height after the first scroll.
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (heading.isConnected) heading.scrollIntoView({ block: 'start', behavior: 'instant' }); }); });
  }
  /* After a catalogue save, archive or restore: the list on the page holding the item, its row in view (where Back lands
     too) and wearing "Saved 14:02" (or Archived, Restored) until the person leaves the catalogue view (5 Nov 2026,
     docs/action-feedback.md: the editor closed onto page 1 with the message at the top, often off screen). */
  function landOnItem(id, word) {
    M.stampNext = null;
    var list = filterItems(true), k = list.findIndex(function (i) { return i.id === id; });
    if (k < 0) { M.q = ''; M.group = ''; M.filter = ''; list = filterItems(true); k = list.findIndex(function (i) { return i.id === id; }); }
    M.page = k >= 0 ? Math.floor(k / 20) : 0;
    M.stamp = k >= 0 ? { id: id, word: word, at: T.clock(T.now()) } : null;
    draw();
    focusBack('[data-su="edit"][data-i="' + id + '"]');
  }
  function closeEditor(cmd) {
    var id = M.ed && M.ed.original && M.ed.original.id;
    if (!leaveForm(cmd)) return;
    M.archive = ''; M.err = ''; M.msg = ''; draw();
    focusBack(cmd === 'supplier-close' ? '[data-su="supplier-settings"]' : id ? '[data-su="edit"][data-i="' + id + '"]' : '[data-su="add"]');
  }
  function closeImport() {
    if (M.importing && M.armedLeave !== 'import-cancel') { M.armedLeave = 'import-cancel'; message('This import is not saved. ' + (M.importing.kind === 'supplier-template-order' ? 'Apply the template order' : 'Import the catalogue') + ', or press Back again to discard it.'); return; }
    M.importing = null; M.importPlan = null; M.armedLeave = ''; M.err = ''; M.msg = ''; draw(); focusBack('[data-su="import"]');
  }
  function closeReview() {
    if (M.saving || M.review && M.review.uncertain) return;
    M.review = null; M.err = ''; draw(); focusBack('[data-su="review"]');
  }
  function openHistory() {
    // Supplier entry already starts the recent-order read. Leave retry and older pages to their own actions.
    M.historyReturnY = window.scrollY; M.historyOpen = true; draw();
    jumpTo(M.root.querySelector('#su-history-title'));
  }
  function closeHistory() {
    var y = M.historyReturnY; M.historyOpen = false; M.historyReturnY = null; M.reuse = ''; draw();
    var history = M.root.querySelector('[data-su="history"]');
    if (!history) return;
    function restore() { window.scrollTo({ top: y || 0, behavior: 'instant' }); }
    restore(); history.focus({ preventScroll: true });
    // The browser can correct its scroll anchor when the long list replaces its placeholder row sizes.
    requestAnimationFrame(function () { if (document.activeElement === history) restore(); });
  }
  function resetHistoryView() { M.historyOpen = false; M.historyReturnY = null; M.historyId = ''; M.historyQ = ''; M.reuse = ''; }
  function backLabel() {
    if (!M.root) return '';
    var task = activeTask();
    if ((task === 'editor' || task === 'catalogue') && M.archive && item(M.archive)) return 'Back to item details';
    if (task === 'editor' || task === 'supplier' || task === 'import') return 'Back to catalogue';
    if (task === 'portion') return M.portion.backLabel();
    if (task === 'review' || task === 'history') return 'Back to draft';
    if (task === 'reuse') return 'Back to order history';
    if (task === 'catalogue' && M.auditOpen) return 'Back to catalogue';
    return M.mode === 'manage' && M.route.upload !== 'catalogue' ? 'Back to supplier order' : '';
  }
  // The shared Back control unwinds the visible task before changing its address. Draft quantities stay in memory.
  function back() {
    if (!M.root) return false;
    if (M.saving || M.review && M.review.uncertain) return true;
    if (!canRead()) return false;
    var task = activeTask();
    if ((task === 'editor' || task === 'catalogue') && M.archive && item(M.archive)) { M.archive = ''; draw(); return true; }
    if (task === 'editor' || task === 'supplier') { closeEditor(task === 'editor' ? 'editor-close' : 'supplier-close'); return true; }
    if (task === 'import') { closeImport(); return true; }
    if (task === 'portion') { if (!M.portion.back()) closePortion(); return true; }
    if (task === 'review') { closeReview(); return true; }
    if (task === 'reuse') { M.reuse = ''; draw(); return true; }
    if (task === 'history') { closeHistory(); return true; }
    if (task === 'catalogue' && M.auditOpen) { M.auditOpen = false; draw(); focusBack('[data-su="audit"]'); return true; }
    if (M.mode === 'manage' && M.route.upload !== 'catalogue') { orderMode(); return true; }
    return false;
  }
  function orderMode() {
    M.mode = 'order'; M.q = ''; M.group = ''; M.page = 0;
    if (M.route.mode === 'manage') A.returnTo('#/suppliers' + (M.route.sid && M.sid ? '/' + encodeURIComponent(M.sid) : ''));
    else { draw(); loadSales(false); }
  }
  function pick(sid) {
    if (!leaveForm('pick:' + sid)) return;
    M.sid = sid; M.sameAs = null; M.route.cutoffId = ''; M.route.cutoffDay = ''; M.q = ''; M.group = ''; M.filter = ''; M.infoOpen = null; M.page = 0; M.review = null; M.additional = ''; M.auditOpen = false; M.err = ''; M.msg = ''; M.validation = null; M.archive = ''; resetHistoryView(); draw(); loadHistory(false, false); loadRequests();
  }
  function beginReview() {
    if (!canRead() || M.saving) return;
    var draftConflict = moveSplitDrafts(M.suppliers || []); if (draftConflict) { message(draftConflict); return; }
    var s = supplier(), d = draft(), lines;
    M.validation = null;
    try { lines = C.snapshotLines(s.items, d.qty, d.stock, d.suggestions, d.units); } catch (e) { reviewError(e); return; }
    /* A tick on the order list says the order is in, with no quantities (5 Nov 2026), so it does not stop Review: this
       records its quantities. Before, a ticked cut-off stopped here and Try again only read the catalogue again, so a chef
       who ticked first could never record the order. An order already recorded for the cut-off (its supplierlinks record,
       read below) still needs Additional order. */
    var o = occurrence(), key = occurrenceKey(o);
    M.err = ''; M.review = { id: d.id, sid: s.id, supplierName: s.name, catalogueV: s.v, lines: lines, occurrence: o, linkV: 0, checking: !!o, additional: !!(o && M.additional === key) }; draw(); focusTask();
    if (o) {
      var r = M.review, g = generation;
      store.link({ day: o.day, cutoffId: o.cutoffId }).then(function (link) { if (g !== generation || M.review !== r) return; r.checking = false; r.linkV = link ? link.v : 0; if (link && !r.additional) { M.review = null; M.err = LINKED_ERR; } draw(); }, function (e) { if (g === generation && M.review === r) { M.review = null; M.err = errorText(e); draw(); } });
    }
  }
  function record() {
    if (!M.review || M.review.checking || M.review.recorded || M.saving || !canRead()) return;
    var r = M.review, g = generation; M.saving = true; M.err = ''; draw();
    store.record(r.sid, r.catalogueV, r.id, r.lines, r.occurrence ? { day: r.occurrence.day, cutoffId: r.occurrence.cutoffId } : null, r.linkV, r.additional, r.occurrence && r.occurrence.deliveryDay || '').then(function (result) {
      if (g !== generation) return;
      var h = hist(r.sid); h.rows = [result.order].concat((h.rows || []).filter(function (o) { return o.id !== result.order.id; })); indexHistory(h);
      delete M.drafts[r.sid]; M.review = null; M.saving = false; M.additional = ''; M.reuse = ''; M.historyId = result.order.id; var askedAfter = result.replayed ? '' : recordedAskedHTML((M.suppliers || []).filter(function (x) { return x.id === r.sid; })[0], r.lines); M.msg = result.replayed ? 'This order was already recorded. No duplicate was made.' : 'Order recorded' + (forWords(r.occurrence) ? ' ' + forWords(r.occurrence) : '') + '. Nothing was sent to the supplier.'; M.askedAfter = askedAfter ? { msg: M.msg, sid: r.sid, html: askedAfter } : null; draw();
      // a new view: start at its top, where the message says it was recorded (5 Nov 2026, docs/action-feedback.md)
      focusTask();
    }, function (e) { if (g === generation) { M.saving = false; if (e.code === 'uncertain') r.uncertain = true; if (e.code === 'stale' || e.code === 'concurrent') r.uncertain = false; if (e.code === 'recorded') { r.recorded = true; r.uncertain = false; if (e.prior) { var h = hist(r.sid); h.rows = [e.prior].concat((h.rows || []).filter(function (o) { return o.id !== e.prior.id; })); indexHistory(h); } } M.err = errorText(e); draw(); } });
  }
  function openEditor(id) {
    if (!canEdit() || !leaveForm('edit:' + id)) return;
    var i = id ? item(id) : null, s = supplier();
    var value = i ? clone(i) : { id: uuid('i'), name: '', pack: '', group: 'Manual items', category: 'Manual items', par: '', parUnit: '', orderUnit: '', factor: 0, aliases: [], archived: false, manual: true, source: { file: '', page: 0, row: 0, name: '', par: '' } };
    M.ed = { sid: s.id, routeKey: M.routeKey, original: i ? clone(i) : null, value: value, start: JSON.stringify(value), baseV: s.v, more: false, stale: false }; M.err = ''; M.msg = ''; M.archive = ''; draw(); focusTask();
  }
  function saveItem() {
    if (!editorHere() || M.saving || !canEdit()) return;
    // nothing changed: the button is off, and a button left on by an older page saves nothing either
    if (itemSame()) { draw(); return; }
    var ed = M.ed, s = supplier(), value;
    try {
      value = C.cleanItem(ed.value, ed.original || undefined);
      var dup = C.duplicateItems(s.items, value).filter(function (i) { return !value.pack.trim() || C.normaliseName(i.pack) === C.normaliseName(value.pack); });
      if (dup.length) throw { code: 'invalid', message: 'This item name and pack already exist for this supplier. Edit the existing item, or give a distinct pack variant its correct pack description.' };
    } catch (e) { M.err = e.message || 'Check the item details.'; draw(); return; }
    var list = s.items.filter(function (i) { return i.id !== value.id; }); if (ed.original) list = s.items.map(function (i) { return i.id === value.id ? value : i; }); else list.push(value);
    M.saving = true; M.err = ''; M.msg = ''; M.armedLeave = ''; draw(); var g = generation;
    store.saveCatalogue(s.id, ed.baseV, { items: list }, { itemId: value.id, action: ed.original ? 'edit' : 'add' }).then(function (saved) {
      if (g !== generation) return; rememberSupplier(saved); M.ed = null; M.saving = false; M.msg = 'Catalogue saved. Current pars are updated; past order sheets are unchanged.';
      landOnItem(value.id, 'Saved');
    }, function (e) { if (g === generation) { M.saving = false; if (e.code === 'stale') ed.stale = true; M.err = errorText(e); draw(); } });
  }
  function archiveItem(id, restore) {
    if (!canEdit() || M.saving) return;
    var s = supplier(), i = item(id); if (!i) return;
    var next = s.items.map(function (x) { return x.id === id ? Object.assign({}, x, { archived: !restore }) : x; });
    M.saving = true; M.err = ''; M.msg = ''; M.armedLeave = ''; draw(); var g = generation;
    store.saveCatalogue(s.id, s.v, { items: next }, { itemId: id, action: restore ? 'restore' : 'archive' }).then(function (saved) {
      if (g !== generation) return; rememberSupplier(saved); if (!restore) { var d = draft(); delete d.qty[id]; delete d.stock[id]; delete d.units.qty[id]; delete d.units.stock[id]; delete d.suggestions[id]; } M.ed = null; M.archive = ''; M.saving = false; M.msg = restore ? 'Item restored.' : 'Item archived. Past orders are unchanged.'; M.stampNext = { id: id, word: restore ? 'Restored' : 'Archived' }; draw();
    }, function (e) { if (g === generation) { M.saving = false; M.err = errorText(e); draw(); } });
  }
  function reuseOrder(id, confirmed) {
    var order = historyActionOrder(id); if (!order || confirmed && M.reuse !== id) return;
    if (!order.lines.length) { M.msgAt = 'history'; message('No quantities for this supplier in that order. Your draft is unchanged.'); return; }
    if (hasDraft(M.sid) && !confirmed) { M.historyId = id; M.reuse = id; draw(); return; }
    var d = draft(); d.qty = Object.create(null); d.stock = Object.create(null); d.units = { qty: Object.create(null), stock: Object.create(null) }; d.suggestions = Object.create(null);
    order.lines.forEach(function (l) { var i = item(l.itemId); if (i && !i.archived) { d.qty[i.id] = l.qty; d.units.qty[i.id] = l.unit; } }); M.reuse = ''; M.msg = 'Previous quantities copied into this draft. Review them before ordering.'; M.msgAt = 'history'; draw();
  }
  function orderText(lines, name) { return name + '\n' + lines.map(function (l) { return quantityText(l) + ' | ' + l.name; }).join('\n'); }
  // The phone's own share sheet; the person picks the app and sends. A cancelled share says nothing; a failed one copies.
  function shareOrder(lines, name) {
    var text = orderText(lines, name);
    if (!navigator.share) { copyOrder(lines, name); return; }
    navigator.share({ title: name, text: text }).then(function () { message('Order text shared. Record it here once the order is placed.'); }, function (e) { if (!e || e.name !== 'AbortError') copyOrder(lines, name); });
  }
  function copyOrder(lines, name) {
    var text = orderText(lines, name);
    var at = M.historyOpen ? 'history' : '';
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { M.msgAt = at; message('Order text copied. Nothing was sent.'); }, function () { copyFallback(text); }); else copyFallback(text);
  }
  function copyFallback(text) { M.msg = 'Copy is unavailable here. Select the order text below.'; draw(); var area = document.createElement('textarea'); area.className = 'search su-copy'; area.readOnly = true; area.value = text; area.setAttribute('aria-label', 'Order text to copy'); if (M.root) { M.root.appendChild(area); area.focus(); area.select(); } }
  function openSupplierEditor(existing) {
    if (!canEdit() || !leaveForm('supplier-settings')) return;
    var s = existing ? supplier() : null, value = { name: s ? s.name : '', cutoffId: s ? s.cutoffId : '' };
    M.mode = 'manage'; M.supplierEd = { id: s ? s.id : uuid('s'), originSid: M.sid, routeKey: M.routeKey, existing: !!s, v: s ? s.v : 0, value: value, start: JSON.stringify(value) }; M.err = ''; M.msg = ''; draw(); focusTask();
  }
  function saveSupplier() {
    if (!supplierEditorHere() || M.saving || !canEdit()) return;
    if (supplierSame()) { draw(); return; }
    var e = M.supplierEd; if (!e.value.name.trim()) { message('Enter the supplier name.'); return; }
    var duplicate = (M.suppliers || []).some(function (s) { return s.id !== e.id && C.normaliseName(s.name) === C.normaliseName(e.value.name); });
    if (duplicate) { message('That supplier already exists. Open its supplier settings.'); return; }
    if (e.value.cutoffId && (M.suppliers || []).some(function (s) { return s.id !== e.id && s.cutoffId === e.value.cutoffId; })) { message('That reminder is already linked to another supplier. Keep one catalogue supplier per reminder.'); return; }
    M.saving = true; M.err = ''; M.msg = ''; M.armedLeave = ''; draw(); var g = generation, patch = { name: e.value.name.trim(), cutoffId: e.value.cutoffId };
    if (!e.existing) patch.items = [];
    store.saveCatalogue(e.id, e.v, patch, { itemId: '', action: e.existing ? 'settings' : 'add-supplier' }).then(function (saved) { if (g === generation) { rememberSupplier(saved); M.sid = saved.id; M.supplierEd = null; M.saving = false; M.msg = 'Supplier saved.'; draw(); } }, function (x) { if (g === generation) { M.saving = false; M.err = errorText(x); draw(); } });
  }
  function importFile(file) {
    if (!canEdit() || !file) return;
    if (file.size > 3000000) { M.err = 'This catalogue file is too large. Use the catalogue file made for the book, under 3 MB.'; M.msg = ''; draw(); focusBack('#su-order-error'); return; }
    var g = generation;
    file.text().then(function (text) {
      if (g !== generation || !canEdit()) return;
      var value = JSON.parse(text), reorder = value && value.kind === 'supplier-template-order';
      if (reorder && M.unread.length) throw { message: 'Some supplier records could not be read. Resolve them before matching template items. No sequence was changed.' };
      var payload = reorder ? C.validateTemplateOrder(value) : C.validateCatalogue(value);
      var resolved = reorder ? null : C.resolveCatalogueDestinations(payload, M.suppliers || []);
      if (resolved) payload = resolved.payload;
      var plan = reorder ? C.planTemplateOrder(payload, M.suppliers || []) : null;
      M.importing = payload; M.importPlan = plan; M.importReuses = resolved ? resolved.reuses : []; M.importMap = Object.create(null);
      if (!reorder) payload.suppliers.forEach(function (s) {
        var current = (M.suppliers || []).filter(function (x) { return x.id === s.id; })[0], cut = current ? current.cutoffId : s.cutoffId, cuts = B().cuts();
        if (!current && !cuts.some(function (c) { return c.id === cut; })) {
          // A new supplier can reuse its uniquely named existing reminder. Keep the review explicit and leave
          // ambiguous or absent names unlinked; established supplier links always take precedence.
          var named = cuts.filter(function (c) { return C.normaliseName(c.name) === C.normaliseName(s.name); });
          cut = named.length === 1 ? named[0].id : '';
        }
        M.importMap[s.id] = cuts.some(function (c) { return c.id === cut; }) ? cut : '';
      });
      M.mode = 'manage'; M.err = ''; M.msg = ''; M.ed = null; draw(); focusTask();
    }).catch(function (e) { if (g === generation) { M.err = e.message || 'Could not read this catalogue. Use the catalogue file made for the book.'; draw(); focusBack('#su-order-error'); } });
  }
  function applyTemplateImport() {
    var plan = M.importPlan;
    if (!plan || !plan.plans.some(function (s) { return s.changed; })) return;
    var expected = Object.create(null); plan.plans.forEach(function (s) { expected[s.id] = s.v; });
    var g = generation, payload = M.importing;
    M.saving = true; M.err = ''; M.msg = ''; M.armedLeave = ''; draw();
    store.applyTemplateOrder(payload, expected).then(function (result) {
      if (g !== generation) return;
      result.saved.concat(result.unchanged).forEach(rememberSupplier);
      result.saved.forEach(function (s) { delete M.audit[s.id]; });
      M.importing = null; M.importPlan = null; M.saving = false;
      M.msg = 'Template order saved for ' + plan.plans.map(function (s) { return s.name; }).join(', ') + '. Previous quantities and pars are unchanged.';
      M.msgAt = 'import';
      draw(); focusBack('[data-su="import"]');
    }, function (e) {
      if (g !== generation) return;
      M.saving = false; M.err = errorText(e); M.importPlan = null;
      if (e.saved && e.saved.length) { e.saved.forEach(rememberSupplier); M.msg = e.saved.length + ' supplier sequences saved before the update stopped. Review the remaining changes before retrying.'; }
      draw(); focusBack('#su-order-error');
      // A failed or concurrent apply refreshes the review only. One catalogue query, no history reads or automatic writes.
      store.loadSuppliers().then(function (list) {
        if (g !== generation || M.importing !== payload) return;
        var keepErrorFocus = M.root && document.activeElement === M.root.querySelector('#su-order-error');
        M.suppliers = list; M.unread = list.bad || [];
        try { M.importPlan = C.planTemplateOrder(payload, list); } catch (x) { M.err = x.message; }
        draw(); if (keepErrorFocus) focusBack('#su-order-error');
      }, function () { if (g === generation && M.importing === payload) { var keepErrorFocus = M.root && document.activeElement === M.root.querySelector('#su-order-error'); draw(); if (keepErrorFocus) focusBack('#su-order-error'); } });
    });
  }
  function applyImport() {
    if (!M.importing || M.saving || !canEdit()) return;
    if (M.importing.kind === 'supplier-template-order') { applyTemplateImport(); return; }
    var draftSuppliers = M.importing.suppliers;
    try {
      var split = store.previewSplit(M.importing, M.suppliers || []);
      if (split) draftSuppliers = draftSuppliers.map(function (s) { return s.id === split.targetId ? Object.assign({}, s, { historyItems: split.historyItems }) : s; });
    } catch (e) { M.err = errorText(e); M.msg = ''; draw(); focusBack('#su-order-error'); return; }
    var archiveConflict = replacementDraftConflict(M.importing.suppliers, split);
    if (archiveConflict) { M.err = archiveConflict; M.msg = ''; draw(); focusBack('#su-order-error'); return; }
    var draftConflict = splitDraftConflict(draftSuppliers); if (draftConflict) { M.err = draftConflict; M.msg = ''; draw(); focusBack('#su-order-error'); return; }
    var used = Object.create(null), imported = M.importing.suppliers.map(function (s) { return s.id; }), conflict = false;
    (M.suppliers || []).filter(function (s) { return imported.indexOf(s.id) < 0; }).forEach(function (s) { if (s.cutoffId) used[s.cutoffId] = s.id; });
    M.importing.suppliers.forEach(function (s) { var cid = M.importMap[s.id]; if (cid && used[cid] && used[cid] !== s.id) conflict = true; if (cid) used[cid] = s.id; });
    if (conflict) { M.err = 'Each order reminder can link to only one catalogue supplier. Check the selected links before importing.'; M.msg = ''; draw(); focusBack('#su-order-error'); return; }
    var versions = Object.create(null); (M.suppliers || []).forEach(function (s) { versions[s.id] = s.v; });
    function changed(suppliers) { return suppliers.filter(function (s) { return versions[s.id] !== s.v; }); }
    function summary(suppliers) {
      var count = suppliers.reduce(function (n, s) { return n + s.items.filter(function (i) { return !i.archived; }).length; }, 0);
      var split = payload.suppliers.filter(function (s) { return !!s.splitFrom; })[0], named = suppliers;
      if (suppliers.length > 3) named = split ? suppliers.filter(function (s) { return s.id === split.id || s.id === split.splitFrom; }) : [];
      if (!named.length) return suppliers.length + ' suppliers (' + count + ' active items)';
      return named.map(function (s) { var n = s.items.filter(function (i) { return !i.archived; }).length; return s.name + ' (' + n + ' active ' + (n === 1 ? 'item' : 'items') + ')'; }).join(', ') + (named.length < suppliers.length ? ' and ' + (suppliers.length - named.length) + ' other suppliers' : '');
    }
    M.saving = true; M.err = ''; M.msg = ''; M.armedLeave = ''; draw(); var payload = M.importing, map = clone(M.importMap), g = generation;
    store.importCatalogue(payload, map, versions).then(function (saved) {
      if (g !== generation) return;
      var updated = changed(saved);
      saved.forEach(rememberSupplier); var movedConflict = moveSplitDrafts(saved);
      saved.forEach(function (s) { if (s.historyFrom) delete M.history[s.id]; });
      M.importing = null; M.saving = false; if (!supplier()) M.sid = saved.length ? saved[0].id : '';
      M.msg = updated.length ? (payload.suppliers.some(function (s) { return !!s.replaceItems; }) ? 'Template lists replaced for ' : 'Catalogue saved for ') + summary(updated) + '. Previous quantities and current pars are unchanged.' : 'Catalogue already up to date. No changes were needed. Previous quantities and current pars are unchanged.';
      M.msgAt = 'import';
      if (movedConflict) M.err = movedConflict;
      draw(); focusBack('[data-su="import"]'); if (M.sid) loadHistory(false, false);
    }, function (e) {
      if (g !== generation) return;
      M.saving = false; M.err = errorText(e);
      if (e.saved && e.saved.length) {
        var updated = changed(e.saved);
        e.saved.forEach(rememberSupplier); var movedConflict = moveSplitDrafts(e.saved); if (movedConflict) M.err = movedConflict;
        M.msg = (updated.length ? 'Saved ' + summary(updated) + ' before the import stopped. ' : '') + 'Your import file and reminder links are kept. Check the error, then retry.';
        M.msgAt = '';
        draw(); focusBack('#su-order-error'); store.loadSuppliers().then(function (list) {
          if (g !== generation || M.importing !== payload) return;
          var keepErrorFocus = M.root && document.activeElement === M.root.querySelector('#su-order-error');
          M.suppliers = list.sort(function (a, b) { return a.name.localeCompare(b.name); }); M.unread = list.bad || [];
          var refreshedConflict = moveSplitDrafts(list); if (refreshedConflict) M.err = refreshedConflict; draw(); if (keepErrorFocus) focusBack('#su-order-error');
        }, function () { if (g === generation && M.importing === payload) { var keepErrorFocus = M.root && document.activeElement === M.root.querySelector('#su-order-error'); draw(); if (keepErrorFocus) focusBack('#su-order-error'); } });
      } else { draw(); focusBack('#su-order-error'); }
    });
  }
  function invalidateContext() {
    generation++; if (store) store.reset(); store = null;
    // Only the person's form survives. New reads and transaction attempts must use the new PIN context.
    M.suppliers = null; M.reuse = ''; M.history = Object.create(null); M.audit = Object.create(null); M.requests = null;
    M.busy = false; M.requestsBusy = false; M.requestsError = ''; M.requestsDay = ''; M.validation = null;
    if (M.review) { M.review.checking = false; if (M.saving) M.review.uncertain = true; }
    if (M.saving) M.msg = 'Your supplier draft is kept. Check the latest records, then retry the save. Nothing will retry automatically.';
    M.saving = false; M.err = ''; M.readFail = ''; M.armedLeave = ''; againAll();
    M.sales.ready = false; M.sales.reading = false; M.sales.readingFile = false; M.sales.data = null; M.sales.calc = null; M.sales.cards = '';
    dropPlanner();
    M.sales.replace = null; M.sales.problem = ''; M.sales.note = '';
  }
  function retainLock() {
    var lock = P.workLock && P.workLock();
    // by the person (identity()), so a new device sign-in keeps their draft (25 Dec 2026)
    if (!lock || !identityKey || identity() !== identityKey) return false;
    if (lockedIdentity === identityKey) return true;
    lockedIdentity = identityKey; invalidateContext();
    return true;
  }
  function reset(force) {
    // App access checks may run between the daily PIN and its refreshed catalogue permissions. A deliberate
    // handover calls reset(true), so another person never inherits the retained form.
    if (!force && (retainLock() || lockedIdentity && identity() === lockedIdentity)) return;
    // the order goes first, so a step that throws never leaves it for the next person (24 Dec 2026)
    var root = M.root, planner = M.sales.planner, was = store;
    generation++; store = null; contextKey = ''; identityKey = ''; lockedIdentity = ''; M = blank(); M.root = root;
    againAll(); try { if (planner) planner.reset(); } finally { if (was) was.reset(); }
  }
  function syncContext() {
    if (retainLock()) return false;
    var current = identity();
    if (lockedIdentity) {
      if (current !== lockedIdentity) reset(true);
      else if (!canRead()) return false;
      else { lockedIdentity = ''; contextKey = ctx(); identityKey = current; }
    } else if (contextKey && contextKey !== ctx() || !canRead()) {
      // The head PIN can restore chef access before its Google grant finishes. That later grant is a new
      // transaction context for the same person, so it refreshes data without discarding the retained form.
      if (canRead() && current && current === identityKey) invalidateContext(); else reset(true);
    }
    if (!canRead()) return false;
    contextKey = ctx(); identityKey = current; return true;
  }
  function mount(root, route) {
    syncContext(); var entering = !M.root; M.root = root;
    var previous = M.sid, routeKey = [route && route.sid || '', route && route.mode || 'order', route && route.cutoffId || '', route && route.cutoffDay || '', route && route.upload || '', route && route.start || '', route && route.end || ''].join('|');
    var openUpload = route && route.upload && (entering || routeKey !== M.routeKey);
    if (openUpload) {
      M.focusUpload = true;
      // Returning from the panel asks for this file task again, even if the chef had switched workspace tabs.
      resetHistoryView(); M.auditOpen = false;
      if (M.review && !M.saving && !M.review.uncertain && !M.review.recorded) M.review = null; // quantities stay in the draft
    }
    if (routeKey !== M.routeKey || openUpload) { M.route = Object.assign({}, route || {}); M.routeKey = routeKey; M.mode = route && route.mode === 'manage' ? 'manage' : 'order'; if (route && route.sid) M.sid = route.sid; }
    if (M.route.upload !== 'sales' && (editorHere() && M.ed.routeKey === routeKey || supplierEditorHere() && M.supplierEd.routeKey === routeKey)) M.mode = 'manage';
    if (M.route.cutoffId && M.suppliers) { var linked = M.suppliers.filter(function (s) { return s.cutoffId === M.route.cutoffId; }); if (linked.length === 1) M.sid = linked[0].id; }
    if (M.sid !== previous) { M.infoOpen = null; resetHistoryView(); }
    // Opening a sales task can follow another person's upload. Check its single report document again on entry.
    if (openUpload && M.route.upload === 'sales' && !M.sales.reading) { M.sales.ready = false; M.sales.problem = ''; }
    if (openUpload && M.route.upload === 'portion' && !(M.portion && M.portion.isOpen())) M.portionWanted = true;
    draw(); load(false);
    if (M.suppliers && !cutCard()) {
      if (M.sid) { loadHistory(false, false); loadRequests(); }
      loadSales(openUpload && M.route.upload === 'sales');
      cardsWaitOver(M.sales);   // a look from before the sales read that ended while the page was closed
    }
  }
  // leaving the page drops a waiting try (againArm()): opening it again reads what never loaded, and a line that
  // stays keeps its Try again
  function unmount() { M.root = null; againAll(); }
  orderWide.addEventListener('change', placeOrderContext);
  document.addEventListener('click', function (ev) {
    if (!M.root || !M.root.contains(ev.target)) return;
    var el = ev.target.closest('[data-su]'); if (!el || el.disabled) return;
    var cmd = el.getAttribute('data-su'), id = el.getAttribute('data-i');
    if (M.saving) return;
    if (!canRead()) { reset(); draw(); return; }
    if (cmd === 'recipe-plan-action' && M.sales.planner) { M.sales.planner.recipeAction(el); return; }
    if (cmd.indexOf('sales-') === 0) { salesClick(cmd, el, id); return; }
    if (cmd.indexOf('portion-') === 0) { portionClick(cmd, el); return; }
    if (cmd === 'retry' || cmd === 'refresh') { load(true); return; }
    if (cmd === 'collapse') { M.sidebar = !M.sidebar; try { localStorage.setItem('lk.sup.sidebar', M.sidebar ? 'show' : 'hide'); } catch (e) {} draw(); var toggle = M.root.querySelector('[data-su="collapse"]'); if (toggle) toggle.focus({ preventScroll: true }); }
    if (cmd === 'pick') pick(el.getAttribute('data-sid'));
    if (cmd === 'group') { M.group = el.getAttribute('data-group'); M.page = 0; draw(); }
    if (cmd === 'sort') { var column = el.dataset.column, previous = M.tableSort; M.tableSort = { column: column, direction: previous && previous.column === column ? previous.direction === 1 ? -1 : previous.direction === -1 ? 0 : 1 : 1 }; M.page = 0; draw(); }
    if (cmd === 'reset-filter') {
      var field = el.dataset.field;
      if (field === 'all' || field === 'q') { M.q = ''; var search = M.root.querySelector('[data-sf="q"]'); if (search) window.LK_UX.resetSearch(search); }
      if (field === 'all' || field === 'group') M.group = '';
      if (field === 'all' || field === 'includeArchived') M.includeArchived = false;
      if (field === 'all' || field === 'sort') M.tableSort = null;
      M.page = 0; draw();
    }
    if (cmd === 'previous') { M.page--; draw(); } if (cmd === 'next') { M.page++; draw(); }
    if (cmd === 'manage' && canEdit() && leaveForm('manage')) { M.mode = 'manage'; M.review = null; M.q = ''; M.group = ''; M.page = 0; draw(); }
    if (cmd === 'order-mode' && leaveForm('order-mode')) orderMode();
    if (cmd === 'smart') { M.smart = !M.smart; draw(); if (M.smart) loadRequests(); }
    if (cmd === 'requests-retry') { M.requests = null; loadRequests(); }
    if (cmd === 'ask-use') askUse(id);
    if (cmd === 'same-as') { var st = el.getAttribute('data-t') || ''; M.sameAs = M.sameAs && M.sameAs.text === st ? null : { text: st, q: '' }; M.sameDone = null; draw(); var ux2 = window.LK_UX; if (ux2 && ux2.enhance) ux2.enhance(M.root); var sq = M.root.querySelector('#su-same-q'); if (sq) { if (ux2 && ux2.restoreFocus) ux2.restoreFocus(sq); else sq.focus({ preventScroll: true }); } }
    if (cmd === 'same-cancel') { var back = M.sameAs && M.sameAs.text; M.sameAs = null; draw(); var sb = back && Array.prototype.filter.call(M.root.querySelectorAll('[data-su="same-as"]'), function (b) { return b.getAttribute('data-t') === back; })[0]; if (sb) sb.focus({ preventScroll: true }); }
    if (cmd === 'same-pick' && M.sameAs) sameLink(id, M.sameAs.text, false);
    if (cmd === 'same-undo' && M.sameDone && !M.sameDone.undone) sameLink(M.sameDone.id, M.sameDone.text, true);
    if (cmd === 'info') { var box = el.closest('.su-info'); M.infoOpen = !(box && box.classList.contains('open')); draw(); M.root.querySelector('[data-su="info"]').focus({ preventScroll: true }); }
    if (cmd === 'jump') {
      var cat = el.getAttribute('data-cat'), head = Array.prototype.filter.call(M.root.querySelectorAll('.su-category'), function (h) { return h.getAttribute('data-cat') === cat; })[0];
      jumpTo(head);
    }
    if (cmd === 'filter') { M.filter = el.getAttribute('data-f') || ''; M.page = 0; draw(); }
    // − and + change the number in the box by one order unit; a typed unit after the number stays as it is
    if (cmd === 'step') {
      var sd = draft(), si = item(id), cur = String(sd.qty[id] || '').trim(), mm = /^(\d+(?:[.,]\d+)?)(\s*\S.*)?$/.exec(cur);
      if (si && si.orderUnit && (!cur || mm)) {
        var n = Math.max(0, Math.round(((mm ? Number(mm[1].replace(',', '.')) : 0) + Number(el.getAttribute('data-d'))) * 1000) / 1000);
        var next = n > 0 ? String(n) + (mm && mm[2] ? mm[2] : '') : '';
        sd.qty[id] = next; if (next) sd.units.qty[id] = si.orderUnit; else delete sd.units.qty[id];
        delete sd.suggestions[id]; salesCancelReplacement(id); M.review = null; clearEntryError('qty', id, next); redrawRow(id);
      }
    }
    if (cmd === 'apply') { var d = draft(), i = item(id), suggestion = i && C.suggestQuantity(i, latest(), d.stock[id] || '', fieldUnit('stock', i, d)); if (suggestion && !String(d.qty[id] || '').trim()) { d.qty[id] = suggestion.qty; d.units.qty[id] = suggestion.unit; d.suggestions[id] = suggestion; M.review = null; if (M.smart) message('Suggestion added. Check its quantity and unit before ordering.'); else { M.msg = ''; redrawRow(id); try { P.book().say('Suggestion added. Check its quantity and unit before ordering.'); } catch (e) {} } } }
    if (cmd === 'dismiss') { draft().dismissed[id] = true; if (M.smart) draw(); else redrawRow(id); }
    if (cmd === 'additional') { M.additional = occurrenceKey(occurrence()); M.review = null; M.err = ''; message('An additional order will keep the same cut-off link. Previous orders stay in history.'); }
    if (cmd === 'new-draft' && M.review && M.review.recorded) { draft().id = uuid('o'); M.additional = occurrenceKey(M.review.occurrence); M.review = null; M.err = ''; message('New draft started. The earlier order stays in history. Review this as an additional order.'); }
    if (cmd === 'cutoff-settings') { if (B().openCutoffs) B().openCutoffs(); else location.hash = '#/admin'; }
    if (cmd === 'review') beginReview(); if (cmd === 'record') record(); if (cmd === 'review-close') closeReview();
    if (cmd === 'copy-review' && M.review) copyOrder(M.review.lines, M.review.supplierName);
    if (cmd === 'share-review' && M.review) shareOrder(M.review.lines, M.review.supplierName);
    if (cmd === 'history') { if (M.historyOpen) closeHistory(); else openHistory(); }
    if (cmd === 'history-close') closeHistory();
    if (cmd === 'history-retry') historyAgain();
    if (cmd === 'history-more') loadHistory(true, true);
    if (cmd === 'history-order' && M.historyOpen) {
      var orderId = el.getAttribute('data-id');
      if (historyView(hist().rows || []).matches.some(function (o) { return o.id === orderId; })) {
        if (M.historyId !== orderId) M.reuse = '';
        M.historyId = orderId; draw();
      }
    }
    if (cmd === 'reuse') reuseOrder(el.getAttribute('data-id'), false); if (cmd === 'reuse-confirm') reuseOrder(el.getAttribute('data-id'), true); if (cmd === 'reuse-cancel') { M.reuse = ''; draw(); }
    if (cmd === 'copy-history') { var o = historyActionOrder(el.getAttribute('data-id')); if (o && o.lines.length) copyOrder(o.lines, o.supplierName); }
    if (cmd === 'edit') openEditor(id); if (cmd === 'add') openEditor(''); if (cmd === 'save-item') saveItem();
    if (cmd === 'editor-close') closeEditor('editor-close');
    if (cmd === 'archive' && canEdit()) { M.archive = id; draw(); } if (cmd === 'archive-cancel') { M.archive = ''; draw(); } if (cmd === 'archive-confirm') archiveItem(id, false); if (cmd === 'restore') archiveItem(id, true);
    if (cmd === 'reload-form' && M.ed) { var ed = M.ed, g = generation; store.load(M.sid).then(function (s) { if (g !== generation || M.ed !== ed) return; rememberSupplier(s); var current = s.items.filter(function (i) { return i.id === ed.value.id; })[0] || null, before = JSON.parse(ed.start), merged = current ? clone(current) : clone(ed.value); Object.keys(ed.value).forEach(function (f) { if (JSON.stringify(ed.value[f]) !== JSON.stringify(before[f])) merged[f] = clone(ed.value[f]); }); ed.baseV = s.v; ed.original = current ? clone(current) : null; ed.value = merged; ed.start = JSON.stringify(current || before); ed.stale = false; M.err = ''; message('Latest catalogue loaded. Your edits are still here. Check them before saving.'); }, function (e) { M.err = errorText(e); draw(); }); }
    if (cmd === 'audit') { M.auditOpen = !M.auditOpen; draw(); if (M.auditOpen) loadAudit(); }
    // Try again on a failed read of the changes: one read, none while one is out (loadAudit())
    if (cmd === 'audit-retry' && M.auditOpen) loadAudit();
    if (cmd === 'supplier-settings') openSupplierEditor(true); if (cmd === 'add-supplier') openSupplierEditor(false); if (cmd === 'save-supplier') saveSupplier(); if (cmd === 'supplier-close') closeEditor('supplier-close');
    if (cmd === 'import' && canEdit() && leaveForm('import')) { var file = M.root.querySelector('[data-sf="import"]'); if (file) file.click(); }
    if (cmd === 'import-cancel') closeImport(); if (cmd === 'import-apply') applyImport();
    if (cmd === 'sheet') sheetOpen();
    if (cmd === 'sheet-down') { var ds = supplier(); var bk = P.book && P.book(); if (ds && window.LK_SHEET && bk && bk.csv) bk.csv(ds.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-items.csv', window.LK_SHEET.parsRows(ds.items)); }
    if (cmd === 'sheet-down-all') { var bka = P.book && P.book(), LS = window.LK_SHEET; if (LS && bka && bka.csv) { var allRows = [['Supplier'].concat(LS.parsRows([])[0])]; (M.suppliers || []).forEach(function (x) { LS.parsRows(x.items).slice(1).forEach(function (r) { allRows.push([x.name].concat(r)); }); }); bka.csv('every-supplier-items.csv', allRows); } }
    if (cmd === 'sheet-save') sheetSave();
    if (cmd === 'sheet-cancel' && M.sheet && !M.saving) { M.sheet.result = null; M.sheet.error = ''; draw(); }
  });
  // Tab can focus an order field that is still in the viewport but covered by the sticky Review bar.
  document.addEventListener('focusin', function (ev) {
    var target = ev.target;
    if (!M.root || !M.root.contains(target) || !target.closest('.su-row')) return;
    requestAnimationFrame(function () {
      if (document.activeElement !== target || !M.root || !M.root.contains(target)) return;
      var dock = M.root.querySelector('.su-order-actions');
      if (!dock) return;
      var limit = Math.min(window.innerHeight, dock.getBoundingClientRect().top);
      if (target.getBoundingClientRect().bottom > limit) target.scrollIntoView({ block: 'center' });
    });
  });
  document.addEventListener('input', function (ev) {
    if (!M.root || !M.root.contains(ev.target) || !canRead() || M.saving) return;
    var el = ev.target, f = el.getAttribute('data-sf'), id = el.getAttribute('data-i'); if (el.hasAttribute('data-recipe-field') && M.sales.planner) { M.sales.planner.recipeChange(el, false); return; }
    if (!f) return;
    if (f.indexOf('sales-') === 0) { updateSalesField(el, f, false); return; }
    if (f.indexOf('portion-') === 0) { if (M.portion) M.portion.change(f, el, false); return; }
    if (f === 'q' || f === 'historyQ') {
      if (f === 'q') { M.q = el.value; M.page = 0; }
      else { if (M.historyQ !== el.value) M.reuse = ''; M.historyQ = el.value; }
      var ux = window.LK_UX;
      // Keyboard Clear still owns focus here. Hand it to the search before the old controls are removed.
      if (ux && ux.restoreFocus && document.activeElement === el.parentElement.querySelector('.ux-search-clear')) ux.restoreFocus(el);
      draw(); return;
    }
    if (f === 'cutQ') { M.cutQ = el.value; draw(); return; }
    if (f === 'sameQ') { if (M.sameAs) M.sameAs.q = el.value; draw(); return; }
    if (f === 'importQ') { M.importQ = el.value; draw(); return; }
    if (f === 'qty' || f === 'stock') { draft()[f][id] = el.value; var enteredItem = item(id); if (String(el.value).trim() && enteredItem) draft().units[f][id] = f === 'qty' ? enteredItem.orderUnit : enteredItem.parUnit; else delete draft().units[f][id]; if (f === 'qty') { delete draft().suggestions[id]; salesCancelReplacement(id); } M.review = null; clearEntryError(f, id, el.value); if (f === 'stock' && M.sales.planner) M.sales.planner.counted(id); if (M.smart) draw(); else if (f === 'stock') redrawRow(id); else { var hint = el.closest('.su-qty').querySelector('.hint'); if (hint) hint.textContent = orderUnitHint(item(id), draft()); var count = M.root.querySelector('.su-order-actions:not(.su-dock-linking) > .hint'); if (count) count.textContent = itemCount(Object.keys(draft().qty).filter(function (k) { return String(draft().qty[k]).trim(); }).length) + ' in this supplier draft'; var reviewButton = M.root.querySelector('[data-su="review"]'); if (reviewButton) reviewButton.disabled = !Object.keys(draft().qty).some(function (k) { return String(draft().qty[k]).trim(); });
      // the row's Use chips (the top-up and what staff asked for) step aside once a quantity is typed; In this order
      // keeps its count (no redraw, the caret stays)
      Array.prototype.forEach.call(M.root.querySelectorAll('.su-use'), function (b) { if (b.getAttribute('data-i') === id) b.hidden = !!String(el.value).trim(); });
      var inOrder = M.root.querySelector('[data-su="filter"][data-f="inorder"] .su-n'); if (inOrder) inOrder.textContent = Object.keys(draft().qty).filter(function (k) { return String(draft().qty[k]).trim(); }).length; } return; }
    if (M.ed && canEdit() && Object.prototype.hasOwnProperty.call(M.ed.value, f)) { disarmLeave(); M.ed.value[f] = f === 'aliases' ? el.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) : f === 'factor' ? (el.value.trim() === '' ? 0 : Number(el.value)) : el.value; M.ed.more = !!(M.root.querySelector('.su-more') && M.root.querySelector('.su-more').open); saveSync(); }
    if (M.supplierEd && canEdit() && f === 'supplierName') { disarmLeave(); M.supplierEd.value.name = el.value; saveSync(); }
  });
  document.addEventListener('toggle', function (ev) { if (!M.root || !M.root.contains(ev.target) || !ev.target.classList.contains('su-item')) return; var row = ev.target.closest('[data-item]'); if (row) M.openItems[row.getAttribute('data-item')] = ev.target.open; }, true);
  document.addEventListener('change', function (ev) {
    if (!M.root || !M.root.contains(ev.target) || !canRead() || M.saving) return;
    var el = ev.target, f = el.getAttribute('data-sf');
    if (el.hasAttribute('data-recipe-field') && M.sales.planner) { M.sales.planner.recipeChange(el, true); return; }
    if (f === 'sales-file') { showSalesFile(el.files && el.files[0]); return; }
    if (f && f.indexOf('sales-') === 0) { updateSalesField(el, f, true); return; }
    if (f && f.indexOf('portion-') === 0) { if (M.portion) M.portion.change(f, el, true); return; }
    if (f === 'supplier') pick(el.value); if (f === 'includeArchived') { M.includeArchived = el.checked; M.page = 0; draw(); }
    if (f === 'import') importFile(el.files && el.files[0]);
    if (f === 'sheet-file') sheetFile(el);
    if (f === 'sheet-file-all') sheetFileAll(el);
    if (f === 'sheet-tick' && sheetReview()) { var tr = M.sheet.result.rows[+el.getAttribute('data-i')]; if (tr) { tr.on = el.checked; tr.failed = ''; draw(); } }
    if (f === 'import-cutoff') { disarmLeave(); M.importMap[el.getAttribute('data-sid')] = el.value; }
    if (f === 'supplierCutoff' && M.supplierEd) { disarmLeave(); M.supplierEd.value.cutoffId = el.value; saveSync(); }
  });
  /* Daily and idle privacy locks retain only this person's forms. A handover or unrelated access change clears
     them. The old transaction context is always invalidated; signing in never replays a supplier transaction. */
  ['lk-who', 'lk-admin', 'lk-cfg'].forEach(function (event) { window.addEventListener(event, function () {
    if (!syncContext()) { draw(); return; }
    if (!canEdit() && !M.saving && (M.ed || M.supplierEd || M.importing)) { M.ed = null; M.supplierEd = null; M.importing = null; M.archive = ''; M.armedLeave = ''; }
    if (!canEdit() && !M.saving) { M.sales.preview = null; M.sales.link = null; }
    if (M.root) { draw(); load(false); loadSales(false); }
  }); });
  /* The head chef's recipe changes came in (js/prep.js, lk-rx): what the sales links read from the cards is worked out
     again from the cards as they are now. No read. */
  window.addEventListener('lk-rx', function () {
    var calc = M.sales.calc;
    if (calc) { calc.cards = null; calc.trims = null; calc.short = null; }
    if (M.root && canRead()) draw();
  });
  /* The cards after the sales read (freshCards() above). 'no': this phone's own look failed or could not start, so the
     book's next look that ends well started after the sales links came in, and the cards are said, with no read.
     'wait': a look from before the sales read ran past 20 seconds; once it ends this phone looks once more (1 read),
     never from the earlier one, or when the page opens again if it ended while the page was closed. */
  window.addEventListener('lk-rx-status', function () {
    var sale = M.sales, st = P && typeof P.rxState === 'function' ? P.rxState() : '';
    if (!sale.ready || !st) return;
    if (cardsWaitOver(sale)) return;
    if (sale.cards !== 'no' || st !== 'ok') return;
    sale.cards = 'ok';
    if (sale.calc) { sale.calc.short = null; sale.calc.trims = null; }
    if (M.root && canRead()) draw();
  });
  // back online: the note goes, and a failed read tries once more a moment later, so Firestore has its connection back
  window.addEventListener('online', function () { if (M.root) draw(); Object.keys(readAgain).forEach(function (k) { setTimeout(function () { againRun(k); }, 1500); }); }); window.addEventListener('offline', function () { if (M.root) draw(); });
  // Drafts live in this tab's memory only (docs/supplier-workspace.md): a reload or closing the tab asks first, like
  // the other editors. iPhone Safari never asks, and nothing is kept past the page.
  // Closing the tab asks from one place, the beforeunload in js/prep.js (24 Dec 2026). A page opened before that has a
  // js/prep.js that does not ask for this form, so the form asks itself there
  window.addEventListener('beforeunload', function (ev) { if (!(window.LK_PREP && window.LK_PREP.closeAsks) && dirty() && !(window.LK_UPDATE && window.LK_UPDATE.letGo && window.LK_UPDATE.letGo())) { ev.preventDefault(); ev.returnValue = ''; } });
  // The shared ticks changed (js/prep.js, lk-cut): the card follows a tick on the order list, its Undo or another chef's. No read.
  window.addEventListener('lk-cut', function () {
    if (!M.root || !canRead() || !cutCard()) return;
    var had = !!document.activeElement && M.root.contains(document.activeElement) && document.activeElement.hasAttribute('data-cut');
    draw();
    if (had) { var el = M.root.querySelector('[data-cut]') || M.root.querySelector('#su-cut-h'); if (el) el.focus({ preventScroll: true }); }
  });
  window.LK_SUP = { api: API, mount: mount, unmount: unmount, dirty: dirty, reset: reset, hasDraft: hasDraft, back: back, backLabel: backLabel, backDescription: function () { return M.root && M.root.querySelector('#su-leave-note') ? 'su-leave-note' : M.root && M.root.querySelector('#su-recording-status') ? 'su-recording-status' : ''; }, backDisabled: function () { return M.saving || !!(M.review && M.review.uncertain); }, open: function () { return !!M.root; } };
})();
