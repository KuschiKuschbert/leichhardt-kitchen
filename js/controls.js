/* Shared progressive controls. Native fields keep values, validation and existing write handlers.
   UI state stays in memory; no new reads or persistent copies. */
(function () {
  'use strict';
  var serial = 0, activePicker = null, searches = new WeakMap(), searchMemory = new Map(), syncing = false, lastTrigger = null;
  var slice = function (nodes) { return Array.prototype.slice.call(nodes); };
  function node(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function labelText(label) { var copy = label.cloneNode(true); slice(copy.querySelectorAll('select,input,button,datalist')).forEach(function (x) { x.remove(); }); return copy.textContent.trim(); }
  function labelFor(el) {
    var id = el.getAttribute('aria-labelledby');
    if (id) return id.split(/\s+/).map(function (x) { return (document.getElementById(x) || {}).textContent || ''; }).join(' ').trim();
    return el.getAttribute('aria-label') || (el.labels && el.labels.length && labelText(el.labels[0])) ||
      ((el.closest('.field, .a-f, .w-pick, fieldset, .set-block') || el.parentNode).querySelector('.label, legend, .nb-ql') || {}).textContent || el.placeholder || 'Choose';
  }
  function identity(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    var attrs = slice(el.attributes).filter(function (a) { return /^data-(k|f|fl|sf|i|sid|col|dwf|ai-field)$/.test(a.name); });
    return el.tagName.toLowerCase() + attrs.map(function (a) { return '[' + a.name + '="' + CSS.escape(a.value) + '"]'; }).join('');
  }
  /* The box a picker was opened from, as the page is now (4 Nov 2026). A page that draws again while the picker is open
     (another phone saved, a list came in) puts a new box in its place, and a choice sent to the old one was lost. The
     choice goes to the new box, found by the same id or data- name that draw() uses to put the cursor back. Nothing when
     there is not exactly one such box, it is switched off, or it does not offer the choice: never guess. */
  function liveSource(el, trigger, values) {
    if (el.isConnected) return el;
    var sel = trigger && trigger._uxSelector;
    if (!sel || sel === el.tagName.toLowerCase()) return null;
    var found = document.querySelectorAll(sel), now = found.length === 1 ? found[0] : null;
    if (!now || now.tagName !== el.tagName || now.disabled || now.readOnly) return null;
    if (now.tagName === 'SELECT' && !values.every(function (v) { return slice(now.options).some(function (o) { return o.value === v; }); })) return null;
    return now;
  }
  function emit(el, type) { syncing = true; try { el.dispatchEvent(new Event(type, { bubbles: true })); } finally { syncing = false; } }
  function restoreFocus(input) {
    var s = searches.get(input), restoring = s && s.restoringFocus;
    if (s) s.restoringFocus = true;
    try { input.focus({ preventScroll: true }); } finally { if (s) s.restoringFocus = restoring; }
  }

  // Drag only existing headings and grips. The body keeps native scrolling and fields keep their own gestures.
  // Dismiss through Cancel/backdrop so drafts, unread pings, pending saves and overlay history keep their rules.
  var swipePanels = new WeakMap(), swipeDrag = null, swipeClickUntil = 0;
  /* A sheet enters once (1 Dec 2026). A page that redraws itself (an Add, a slip's timer) puts a new copy of an open
     sheet in place of the old one; the copy is the same sheet, so it keeps still instead of fading in from nothing
     again. A panel's own classes and its heading name it. When a new one is set up, the last panel of that name is
     looked at: off the page just now (in this redraw, before the removal is even reported, or under 300 ms ago) means a
     redraw, not a new open. A different popup opened as one closes has its own heading, so it always enters (the
     council: two popups back to back must each be seen to arrive). */
  var swipeLive = Object.create(null), swipeIn = Object.create(null);
  function swipeName(panel) {
    if (panel._uxName) return panel._uxName;
    var head = panel.querySelector('h1, h2, h3, .ux-modal-title, .ux-picker-head, .nt-head');
    return (panel._uxName = slice(panel.classList).filter(function (c) { return !/^ux-|^is-/.test(c); }).sort().join(' ') + '|' + (head ? head.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : ''));
  }
  function swipeLeft(n) {
    if (n.nodeType !== 1) return;
    (n.matches('.ux-swipe') ? [n] : slice(n.querySelectorAll('.ux-swipe'))).forEach(function (p) { if (!p._uxOut) p._uxOut = performance.now(); });
  }
  function SwipeDismiss(panel) {
    // once per panel: every pass over the page calls this again for sheets already on it
    if (!panel._uxIn) {
      panel._uxIn = true;
      var name = swipeName(panel), t = performance.now(), last = swipeLive[name];
      swipeLive[name] = panel;
      if (last && last !== panel && !last.isConnected && (!last._uxOut || t - last._uxOut < 300)) {
        // still entering (opening draws twice): carry the entrance on from where it was; entered already: keep still
        var since = t - (swipeIn[name] || 0);
        if (since < 180) panel.style.animationDelay = '-' + Math.round(since) + 'ms';
        else panel.classList.add('ux-modal-still');
      } else swipeIn[name] = t;
    }
    var dialog = panel.matches('dialog.ux-picker, dialog.kb-occasion-panel, dialog.px-sheet'), backdrop = panel.previousElementSibling;
    var viewer = panel.matches('.gz-wrap');
    if (!dialog && !viewer && (!backdrop || !backdrop.matches('.sheet-bg, .nt-bg, .wm-bg, .fn-pop-bg, .mlp-bg'))) return;
    panel.classList.add('ux-swipe', 'ux-modal');
    panel.addEventListener('touchmove', swipeTouchMove, { capture: true, passive: false });   // the same listener is added once
    swipePanels.set(panel, function () {
      if (dialog) panel.dispatchEvent(new Event('cancel', { cancelable: true }));
      else if (viewer) { var close = panel.querySelector('[data-gz="close"]'); if (close) close.click(); }
      else if (backdrop.isConnected) backdrop.click();
    });
    ModalFrame(panel, viewer);
    slice(panel.querySelectorAll('.sheet-grip, :scope > h3, .nt-grip, .nt-head, .wm-grip, .wm-me, :scope > .wm-h:first-of-type, .cooling-head, .fn-grip, .fn-sheet-top, .mlp-eb, .mlp-h, .ux-picker-grip, .ux-picker-head, .gz-bar, .kb-occasion-panel-heading, .ux-modal-head, .ux-modal-grip')).forEach(function (handle) {
      handle.classList.add('ux-swipe-handle');
    });
  }
  // Decorate the existing heading and route every close through the feature's cancellation path.
  // Keep fields in place: the live forms, selection, draft restoration and delegated handlers own them.
  function ModalFrame(panel, viewer) {
    var header = panel.querySelector('.ux-modal-head, .nt-head, .wm-me, .ux-picker-head, .cooling-head, .fn-sheet-top, .gz-bar, .kb-occasion-panel-heading, .mlp-h, :scope > h3, :scope > .wm-h');
    if (!header) return;
    if (header.matches('h2, h3, p')) {
      var title = header; header = node('header', 'ux-modal-head ux-modal-simple');
      title.before(header); header.appendChild(title); title.classList.add('ux-modal-title');
    }
    header.classList.add('ux-modal-head');
    var close = panel.querySelector('.ux-modal-close, .ux-picker-close, .fn-close, .cooling-close, .gz-x, .kb-occasion-close');
    if (!close) {
      close = node('button', 'ux-modal-close', '×'); close.type = 'button';
      close.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (panel.getAttribute('aria-busy') !== 'true' && !panel.inert) { var dismiss = swipePanels.get(panel); if (dismiss) dismiss(); }
      });
      header.appendChild(close);
    }
    close.classList.add('ux-modal-close');
    if (close.textContent !== '×') close.textContent = '×';
    if (!close.hasAttribute('aria-label')) close.setAttribute('aria-label', 'Close dialog');
    var busy = panel.getAttribute('aria-busy') === 'true'; if (close.disabled !== busy) close.disabled = busy;
    if (!panel.querySelector('.sheet-grip, .nt-grip, .wm-grip, .fn-grip, .ux-picker-grip, .ux-modal-grip')) {
      var grip = node('div', panel.matches('dialog.ux-picker') ? 'ux-picker-grip' : 'ux-modal-grip'); grip.setAttribute('aria-hidden', 'true');
      if (panel.matches('dialog.ux-picker')) header.insertBefore(grip, header.firstChild); else panel.insertBefore(grip, panel.firstChild);
    }
    if (viewer && !panel._uxShade) {
      var shade = node('div', 'ux-modal-shade'); shade._uxPanel = panel;
      shade.addEventListener('click', function () { var dismiss = swipePanels.get(panel); if (dismiss) dismiss(); });
      panel.before(shade); panel._uxShade = shade;
    }
  }
  // Native dialog backdrops have no sibling button. Hit-test outside the box, then use cancel.
  document.addEventListener('click', function (e) {
    var panel = e.target;
    if (!panel.matches || !panel.matches('dialog.ux-modal[open]')) return;
    if (e.isTrusted && e.detail && performance.now() < swipeClickUntil) return;
    var r = panel.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (panel.getAttribute('aria-busy') !== 'true') { var dismiss = swipePanels.get(panel); if (dismiss) dismiss(); }
  }, true);
  function swipeReset() {
    var drag = swipeDrag; swipeDrag = null; if (!drag) return;
    drag.panel.classList.remove('ux-swipe-dragging');
    drag.panel.style.removeProperty('--ux-swipe-y');
    if (drag.id != null && drag.panel.hasPointerCapture(drag.id)) drag.panel.releasePointerCapture(drag.id);
    if (drag.moved) swipeClickUntil = performance.now() + 400;
  }
  document.addEventListener('pointerdown', function (e) {
    swipeClickUntil = 0;
    if (swipeDrag) { swipeReset(); return; }
    if (!e.isPrimary || e.button !== 0 || !e.target.closest) return;
    var handle = e.target.closest('.ux-swipe-handle'), panel = handle && handle.closest('.ux-swipe');
    if (!panel || !swipePanels.has(panel) || panel.getAttribute('aria-busy') === 'true' || panel.inert ||
        e.target.closest('button, a, input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="slider"]')) return;
    swipeDrag = { panel: panel, id: e.pointerId, x: e.clientX, y: e.clientY, trail: [[e.timeStamp, e.clientY]], moved: false };
  }, true);
  document.addEventListener('pointermove', function (e) {
    var drag = swipeDrag; if (!drag || drag.id !== e.pointerId) return;
    if (!drag.panel.isConnected || drag.panel.getAttribute('aria-busy') === 'true') { swipeReset(); return; }
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (dy <= 0 || Math.abs(dx) > dy / 1.3) { swipeReset(); return; }
      drag.moved = true; drag.panel.classList.add('ux-swipe-dragging'); drag.panel.setPointerCapture(e.pointerId);
    }
    if (e.cancelable) e.preventDefault();
    drag.trail.push([e.timeStamp, e.clientY]); if (drag.trail.length > 16) drag.trail.shift();
    drag.panel.style.setProperty('--ux-swipe-y', Math.max(0, Math.min(innerHeight, dy)) + 'px');
  }, { capture: true, passive: false });
  function swipeEnd(drag, e, x, y) {
    var dy = y - drag.y, dx = Math.abs(x - drag.x);
    // A flick's speed is taken over its last 100 ms, not its last frame: a thumb slows just before it lifts, and one
    // slow last frame turned real flicks away (15 Nov 2026). A finger held still for 100 ms is not a flick.
    var from = drag.trail.filter(function (s) { return e.timeStamp - s[0] <= 100; })[0];
    var speed = from && e.timeStamp > from[0] ? (y - from[1]) / (e.timeStamp - from[0]) : 0;
    var dismiss = drag.moved && dy > dx * 1.3 && (dy >= 72 || dy >= 32 && speed >= 0.5);
    var close = swipePanels.get(drag.panel); swipeReset();
    if (dismiss && close && drag.panel.isConnected && drag.panel.getAttribute('aria-busy') !== 'true') {
      if (e.cancelable) e.preventDefault();
      close();
    }
  }
  document.addEventListener('pointerup', function (e) {
    var drag = swipeDrag; if (!drag || drag.id !== e.pointerId) return;
    swipeEnd(drag, e, e.clientX, e.clientY);
  }, true);
  document.addEventListener('pointercancel', swipeReset, true);
  document.addEventListener('lostpointercapture', function (e) {
    // Touch starts with implicit capture on the heading. Moving that capture to the panel is not a cancellation.
    if (swipeDrag && swipeDrag.id === e.pointerId && e.target === swipeDrag.panel) swipeReset();
  }, true);
  // A pull down on a sheet's body closes it too when everything under the finger is scrolled to its top, as phone sheets
  // do (owner, 15 Nov 2026). Touch only, so a mouse still selects words. The first move decides: down takes the touch
  // from the browser; sideways or up, or any box under the finger scrolled down, leaves it to scroll as before. Fields,
  // sliders and the guide page (pinch and page turning) keep their own gestures.
  function swipeTouch(e, drag) { return drag && drag.touch != null ? slice(e.changedTouches).filter(function (t) { return t.identifier === drag.touch; })[0] : null; }
  document.addEventListener('touchstart', function (e) {
    if (swipeDrag) { if (swipeDrag.touch != null) swipeReset(); return; }
    var t = e.touches.length === 1 && e.touches[0], el = e.target, panel = t && el.closest && el.closest('.ux-swipe');
    if (!panel || !swipePanels.has(panel) || panel.matches('.gz-wrap') || panel.getAttribute('aria-busy') === 'true' || panel.inert ||
        el.closest('.ux-swipe-handle, input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"]')) return;
    var r = panel.getBoundingClientRect();   // a native dialog's backdrop is the dialog too: only the sheet itself pulls
    if (t.clientX < r.left || t.clientX > r.right || t.clientY < r.top || t.clientY > r.bottom) return;
    for (var n = el; n && n !== panel.parentNode; n = n.parentNode) if (n.scrollTop > 0) return;
    swipeDrag = { panel: panel, id: null, touch: t.identifier, x: t.clientX, y: t.clientY, trail: [[e.timeStamp, t.clientY]], moved: false };
  }, { capture: true, passive: true });
  // On each sheet, not the document: a blocking touchmove listener on the document would make every page scroll wait.
  function swipeTouchMove(e) {
    var drag = swipeDrag, t = swipeTouch(e, drag); if (!t) return;
    if (e.touches.length > 1 || !drag.panel.isConnected || drag.panel.getAttribute('aria-busy') === 'true') { swipeReset(); return; }
    var dx = t.clientX - drag.x, dy = t.clientY - drag.y;
    if (!drag.moved) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;   // too small to tell the way; the browser waits too
      if (dy <= 0 || Math.abs(dx) > dy / 1.3 || !e.cancelable) { swipeDrag = null; return; }
      drag.moved = true; drag.panel.classList.add('ux-swipe-dragging');
    }
    e.preventDefault();
    drag.trail.push([e.timeStamp, t.clientY]); if (drag.trail.length > 16) drag.trail.shift();
    drag.panel.style.setProperty('--ux-swipe-y', Math.max(0, Math.min(innerHeight, dy)) + 'px');
  }
  document.addEventListener('touchend', function (e) {
    var drag = swipeDrag, t = swipeTouch(e, drag); if (t) swipeEnd(drag, e, t.clientX, t.clientY);
  }, true);
  document.addEventListener('touchcancel', function (e) { if (swipeTouch(e, swipeDrag)) swipeReset(); }, true);
  // A completed/cancelled drag must not tap an option or the page exposed underneath it.
  document.addEventListener('click', function (e) {
    if (e.isTrusted && e.detail && performance.now() < swipeClickUntil) { e.preventDefault(); e.stopImmediatePropagation(); swipeClickUntil = 0; }
  }, true);
  window.addEventListener('hashchange', swipeReset);
  window.addEventListener('resize', swipeReset);

  // Search keeps the visible draft separate from the query delivered to the page's existing filter.
  function SmartSearchBar(input, options) {
    if (searches.has(input)) return searches.get(input);
    options = options || {};
    var key = location.hash + '|' + identity(input), old = searchMemory.get(key);
    var s = old && old.query === input.value ? old : { query: input.value.trim(), raw: input.value, blurred: false, replacing: false, timer: null, pending: null };
    if (old) { clearTimeout(old.timer); old.timer = null; }
    searches.set(input, s); searchMemory.set(key, s);
    if (searchMemory.size > 150) searchMemory.delete(searchMemory.keys().next().value);
    var placeholder = input.placeholder || 'Search', wrap = node('span', 'ux-search'), clear = node('button', 'ux-search-clear', '×'), status = node('span', 'ux-search-status');
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input); wrap.appendChild(clear); wrap.appendChild(status);
    // the search pill's magnifier (.find-i) goes in with the box, so it stays centred on the box at any height while the
    // status line shows under it (the consistency sweep, step 3, 20 Nov 2026)
    var icon = wrap.previousElementSibling; if (icon && icon.classList && icon.classList.contains('find-i')) wrap.insertBefore(icon, input);
    clear.type = 'button'; clear.setAttribute('aria-label', 'Clear search'); input.dataset.smartSearch = 'true';
    status.id = 'ux-search-status-' + (++serial); status.setAttribute('role', 'status'); status.setAttribute('aria-atomic', 'true');
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), status.id].filter(Boolean).join(' '));
    // Old route-specific X controls have the same job; show only the shared reset.
    slice(wrap.parentNode.querySelectorAll(':scope > .find-x, :scope > .g-qx')).forEach(function (x) { x.remove(); });
    function paint() {
      input.value = s.raw;
      input.placeholder = s.replacing ? "Filtering by '" + s.query + "'. Type 2+ chars for new search" : placeholder;
      clear.hidden = !(s.query || s.raw); input.dataset.committedQuery = s.query;
      var explanation = s.query ? "Filtering by '" + s.query + "'." + (s.replacing || s.raw.trim() !== s.query ? ' Type 2 or more characters to replace it. Clear search to show all.' : '') : '';
      status.hidden = !explanation; if (status.textContent !== explanation) status.textContent = explanation;
    }
    function cancelPending() { clearTimeout(s.timer); s.timer = null; s.pending = null; }
    function defer(value, delay) {
      s.pending = { value: value, due: performance.now() + delay };
      s.timer = setTimeout(function () { s.timer = null; if (input.isConnected) commit(value); }, delay);
    }
    function commit(value) {
      cancelPending(); s.query = value.trim(); s.replacing = false; searchMemory.set(key, s);
      var raw = s.raw, restoring = s.restoringFocus; input.value = s.query;
      s.restoringFocus = restoring || document.activeElement === input;
      try {
        if (options.onQuery) options.onQuery(s.query);
        else {
          emit(input, 'input');
          // The review desk's searches submit local forms rather than filtering on input.
          if (input.isConnected && input.form && input.form.matches('[data-ai-search], [data-ai-reference-search]')) input.form.requestSubmit();
        }
      } finally {
        s.restoringFocus = restoring; s.raw = raw; if (input.isConnected) paint();
      }
    }
    s.reset = function () { s.raw = ''; s.blurred = false; s.replacing = false; commit(''); paint(); };
    input.addEventListener('focus', function () {
      if (!s.restoringFocus && s.blurred && s.query.length >= 2) { cancelPending(); s.raw = ''; s.replacing = true; }
      s.blurred = false; paint();
    });
    input.addEventListener('blur', function () {
      // The host is replacing this focused field and will restore its draft and cursor on the new input.
      if (input._uxRedrawing) return;
      if (s.replacing && s.raw.trim().length < 2) s.raw = s.query;
      s.replacing = false; s.blurred = true; paint();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); s.raw = input.value; commit(s.raw); }
    });
    input.addEventListener('compositionend', function () { input.dispatchEvent(new Event('input', { bubbles: true })); });
    clear.addEventListener('pointerdown', function (e) { e.preventDefault(); });
    clear.addEventListener('click', function () { s.reset(); input.focus(); });
    s.receive = function (e) {
      s.raw = input.value; cancelPending(); paint();
      if (e.isComposing) return;
      if (s.raw.trim().length >= 2) defer(s.raw, options.delay == null ? 150 : options.delay);
      // Empty or one-character drafts leave the old results on screen. X explicitly clears them.
    };
    // A redraw moves only a real pending query to the new input, keeping its original debounce deadline.
    if (s.pending) defer(s.pending.value, Math.max(0, s.pending.due - performance.now()));
    paint(); return s;
  }
  document.addEventListener('input', function (e) {
    if (syncing) return;
    var s = searches.get(e.target); if (!s) return;
    e.stopImmediatePropagation(); s.receive(e);
  }, true);
  document.addEventListener('change', function (e) { if (!syncing && searches.has(e.target)) e.stopImmediatePropagation(); }, true);

  function AdaptivePicker(config) {
    if (activePicker) activePicker.close();
    var dialog = node('dialog', 'ux-picker' + (config.className ? ' ' + config.className : '')), heading = node('h2', '', config.label || 'Choose');
    var header = node('header', 'ux-picker-head'), close = node('button', 'ux-picker-close', '×'), grip = node('div', 'ux-picker-grip');
    var list = node('div', 'ux-picker-options'), footer = node('footer', 'ux-picker-footer');
    var selected = (config.value || []).slice(), items = config.items || [], matching = items, cursor = -1;
    var compact = items.length <= (config.threshold == null ? 12 : config.threshold), rowHeights = new Map(), measuredWidth, measuredScale, resizeObserver, scrollFrame;
    dialog.id = 'ux-picker-' + (++serial); heading.id = dialog.id + '-title'; dialog.setAttribute('aria-labelledby', heading.id);
    dialog.setAttribute('aria-modal', 'true'); grip.setAttribute('aria-hidden', 'true'); close.type = 'button'; close.setAttribute('aria-label', 'Close picker');
    header.appendChild(grip); header.appendChild(heading); header.appendChild(close); dialog.appendChild(header);
    list.classList.add(compact ? 'ux-picker-chips' : 'ux-picker-list'); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', config.label || 'Choices'); list.tabIndex = -1;
    if (config.multiple) list.setAttribute('aria-multiselectable', 'true');
    var search, apply;
    cursor = items.findIndex(function (item) { return selected.indexOf(item.value) >= 0 && !item.disabled; });
    if (cursor < 0) cursor = items.findIndex(function (item) { return !item.disabled; });
    function visible() { return matching; }
    function offsetsFor(rows) {
      var offsets = [0]; rows.forEach(function (item, i) { offsets.push(offsets[i] + (rowHeights.get(item) || 56)); }); return offsets;
    }
    function indexAt(offsets, scroll) {
      var low = 0, high = offsets.length - 2;
      while (low < high) { var middle = Math.ceil((low + high) / 2); if (offsets[middle] <= scroll) low = middle; else high = middle - 1; }
      return low;
    }
    function choose(it) {
      if (it.disabled) return;
      if (config.multiple) {
        var at = selected.indexOf(it.value); if (at < 0) selected.push(it.value); else selected.splice(at, 1);
        render();
      } else { selected = [it.value]; finish(true); }
    }
    function render(targetIndex) {
      var width = list.clientWidth, scale = getComputedStyle(document.documentElement).fontSize;
      if (width !== measuredWidth || scale !== measuredScale) { rowHeights.clear(); measuredWidth = width; measuredScale = scale; }
      var focusIndex = document.activeElement && document.activeElement.closest('.ux-picker-options') === list ? document.activeElement.dataset.index : null;
      var rows = visible(), virtual = rows.length > 100, scroll = list.scrollTop;
      var offsets = offsetsFor(rows), targeting = typeof targetIndex === 'number' && targetIndex >= 0;
      var anchor = targeting ? Math.max(0, targetIndex - 3) : indexAt(offsets, scroll), within = targeting ? 0 : scroll - offsets[anchor];
      var from = virtual ? Math.max(0, anchor - 4) : 0, to = virtual ? Math.min(rows.length, from + 24) : rows.length;
      list.replaceChildren();
      function spacer(height) { var sp = node('div'); sp.style.height = height + 'px'; sp.setAttribute('aria-hidden', 'true'); list.appendChild(sp); return sp; }
      var before = virtual ? spacer(offsets[from]) : null, rendered = [];
      rows.slice(from, to).forEach(function (it, offset) {
        var index = from + offset, on = selected.indexOf(it.value) >= 0, b = node('button', 'ux-picker-option' + (config.optionClass && it.value ? ' ' + config.optionClass : ''), it.label);
        b.type = 'button'; b.disabled = !!it.disabled; b.dataset.index = index; b.dataset.v = it.value; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(on));
        b.setAttribute('aria-posinset', index + 1); b.setAttribute('aria-setsize', rows.length); b.tabIndex = index === cursor || (cursor < 0 && index === 0) ? 0 : -1;
        b.addEventListener('click', function () { cursor = index; choose(it); }); list.appendChild(b); rendered.push({ item: it, button: b });
      });
      var after = virtual ? spacer(offsets[rows.length] - offsets[to]) : null;
      if (!rows.length) list.appendChild(node('p', 'hint', 'Nothing matches this search. Clear it to see all choices.'));
      if (virtual) {
        // Only the visible window is measured. Item identity keeps heights valid when a query changes row indices.
        rendered.forEach(function (row) { var height = row.button.getBoundingClientRect().height; if (height) rowHeights.set(row.item, height); });
        offsets = offsetsFor(rows); before.style.height = offsets[from] + 'px'; after.style.height = (offsets[rows.length] - offsets[to]) + 'px';
        list.scrollTop = offsets[anchor] + within;
      } else list.scrollTop = scroll;
      if (targeting) {
        var target = list.querySelector('[data-index="' + targetIndex + '"]');
        if (target) {
          var targetBox = target.getBoundingClientRect(), listBox = list.getBoundingClientRect();
          if (targetBox.top < listBox.top || targetBox.height > listBox.height) list.scrollTop += targetBox.top - listBox.top;
          else if (targetBox.bottom > listBox.bottom) list.scrollTop += targetBox.bottom - listBox.bottom;
        }
      }
      // Pointer scrolling may evict the focused row. Keep the logical cursor and keyboard focus in this list.
      if (focusIndex != null) (list.querySelector('[data-index="' + focusIndex + '"]') || list).focus({ preventScroll: true });
      if (apply) apply.textContent = 'Apply (' + selected.length + ')';
    }
    if (!compact) {
      search = node('input', 'search'); search.type = 'search'; search.placeholder = 'Find a choice'; search.setAttribute('aria-label', 'Find a choice'); header.appendChild(search);
      SmartSearchBar(search, { onQuery: function (q) { matching = items.filter(function (it) { return !q || String(it.label).toLocaleLowerCase().indexOf(q.toLocaleLowerCase()) >= 0; }); cursor = -1; list.scrollTop = 0; render(); } });
    }
    dialog.appendChild(list);
    if (config.multiple) {
      var clear = node('button', 'btn', 'Clear'); clear.type = 'button'; clear.addEventListener('click', function () { selected = []; render(); });
      apply = node('button', 'btn dark'); apply.type = 'button'; apply.addEventListener('click', function () { finish(true); }); footer.appendChild(clear); footer.appendChild(apply);
    }
    if (config.custom) {
      var custom = node('input', 'search'), use = node('button', 'btn', 'Use typed value'); custom.value = config.customValue || ''; custom.setAttribute('aria-label', 'Custom ' + config.label); use.type = 'button';
      use.addEventListener('click', function () { selected = [custom.value]; finish(true); }); footer.appendChild(custom); footer.appendChild(use);
    }
    if (footer.children.length) dialog.appendChild(footer);
    var trigger = config.trigger, parentDialog = trigger && trigger.closest('dialog'), wasInert = parentDialog && parentDialog.inert;
    var closeHistory = null, fromHistory = false;
    function finish(save) {
      if (!dialog.isConnected) return;
      if (resizeObserver) resizeObserver.disconnect(); if (scrollFrame) cancelAnimationFrame(scrollFrame);
      dialog.close(); dialog.remove(); activePicker = null;
      if (closeHistory) closeHistory(fromHistory || location.hash !== openedHash);
      if (parentDialog) parentDialog.inert = wasInert;
      if (trigger && trigger.isConnected) { trigger.setAttribute('aria-expanded', 'false'); trigger.focus({ preventScroll: true }); }
      if (save && config.onChange) config.onChange(selected);
      if (!save && config.onDismiss) config.onDismiss();
      scheduleChoices();
    }
    close.addEventListener('click', function () { finish(false); });
    dialog.addEventListener('cancel', function (e) { e.preventDefault(); finish(false); });
    dialog.addEventListener('click', function (e) { if (e.target === dialog) { var r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) finish(false); } });
    list.addEventListener('scroll', function () { if (visible().length > 100 && !scrollFrame) scrollFrame = requestAnimationFrame(function () { scrollFrame = null; if (dialog.isConnected) render(); }); });
    dialog.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); return; }
      if (e.key === 'Tab') {
        var controls = slice(dialog.querySelectorAll('input,button')).filter(function (b) { return !b.disabled && !b.hidden && b.tabIndex >= 0; }), at = controls.indexOf(document.activeElement);
        if (e.shiftKey && at <= 0) { e.preventDefault(); controls[controls.length - 1].focus(); }
        else if (!e.shiftKey && at === controls.length - 1) { e.preventDefault(); controls[0].focus(); }
      }
      if (!/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key) || (e.target.tagName === 'INPUT' && !/^Arrow/.test(e.key))) return;
      e.preventDefault(); var rows = visible(); if (!rows.length) return;
      var direction = e.key === 'ArrowUp' || e.key === 'End' ? -1 : 1;
      var next = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, cursor + direction));
      while (rows[next] && rows[next].disabled) { next += direction; if (next < 0 || next >= rows.length) return; }
      cursor = next; render(cursor); var current = list.querySelector('[data-index="' + cursor + '"]'); if (current) current.focus({ preventScroll: false });
    });
    if (parentDialog) parentDialog.inert = true;
    var openedHash = location.hash;
    document.body.appendChild(dialog); dialog.showModal(); SwipeDismiss(dialog); render(cursor);
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(function () { if (list.clientWidth !== measuredWidth || getComputedStyle(document.documentElement).fontSize !== measuredScale) render(); });
      resizeObserver.observe(list); resizeObserver.observe(document.documentElement);
    }
    if (!config.managedOverlay && window.LK_PREP && window.LK_PREP.pickerOverlay) closeHistory = window.LK_PREP.pickerOverlay(function () { fromHistory = true; finish(false); });
    if (trigger) { trigger.setAttribute('aria-expanded', 'true'); trigger.setAttribute('aria-controls', dialog.id); }
    (search || list.querySelector('[data-index="' + cursor + '"]') || list.querySelector('button:not([disabled])') || close).focus();
    activePicker = { trigger: trigger, close: function () { finish(false); } }; return activePicker;
  }

  function triggerFor(source, label) {
    var b = node('button', 'ux-picker-trigger'); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', label);
    if (source.id) b.id = source.id + '-picker';
    b._uxSelector = identity(source); b._uxSource = source; source._uxTrigger = b;
    b.addEventListener('focus', function () { lastTrigger = b; });
    source.parentNode.insertBefore(b, source.nextSibling); source.classList.add('ux-choice-source'); source.dataset.adaptive = 'true';
    return b;
  }
  function triggerValue(button, label, value) {
    button.textContent = value + ' ▾'; button.setAttribute('aria-label', label + ': ' + value);
  }
  function selectPicker(select) {
    if (select.dataset.adaptive) return;
    var label = labelFor(select), b = triggerFor(select, label);
    function update() { triggerValue(b, label, slice(select.selectedOptions).map(function (o) { return o.textContent; }).join(', ') || 'Choose'); b.disabled = select.disabled; }
    if (select.labels) slice(select.labels).forEach(function (labelNode) { labelNode.addEventListener('click', function (e) { if (e.target === labelNode || e.target.tagName === 'SPAN') { e.preventDefault(); if (!b.disabled) b.click(); } }); });
    update(); select.addEventListener('change', update); select.addEventListener('invalid', function (e) {
      e.preventDefault(); b.focus(); b.setAttribute('aria-invalid', 'true');
      if (!select._uxError) { select._uxError = node('span', 'p-err'); select._uxError.id = 'ux-choice-error-' + (++serial); select._uxError.setAttribute('role', 'alert'); b.after(select._uxError); }
      select._uxError.textContent = select.validationMessage; b.setAttribute('aria-describedby', select._uxError.id);
    });
    b.addEventListener('click', function () {
      AdaptivePicker({ label: label, trigger: b, threshold: select.dataset.threshold == null ? 12 : +select.dataset.threshold, multiple: select.multiple,
        value: slice(select.selectedOptions).map(function (o) { return o.value; }),
        items: slice(select.options).map(function (o) { return { value: o.value, label: (o.parentNode.tagName === 'OPTGROUP' ? o.parentNode.label + ': ' : '') + o.textContent, disabled: o.disabled || (o.parentNode.tagName === 'OPTGROUP' && o.parentNode.disabled) }; }),
        onChange: function (values) {
          var el = liveSource(select, b, values), t = el && el._uxTrigger || b; if (!el) return;
          slice(el.options).forEach(function (o) { o.selected = values.indexOf(o.value) >= 0; }); if (el._uxUpdate) el._uxUpdate();
          t.removeAttribute('aria-invalid'); if (el._uxError) { el._uxError.remove(); el._uxError = null; t.removeAttribute('aria-describedby'); }
          emit(el, 'input'); emit(el, 'change');
        }
      });
    });
    select._uxUpdate = update;
  }
  function autocompletePicker(input) {
    if (input.dataset.adaptive) return;
    var label = labelFor(input), b = triggerFor(input, label), listId = input.getAttribute('list');
    input.removeAttribute('list');
    if (input.hasAttribute('data-fl')) input.type = 'text'; // Direct link entry; option search lives in the picker.
    input.classList.remove('ux-choice-source'); // Free-entry fields keep typing; suggestions open in the shared picker.
    function update() { b.textContent = 'Choose ' + label + ' ▾'; b.setAttribute('aria-label', 'Choose ' + label + (input.value ? ': ' + input.value : '')); b.disabled = input.disabled || input.readOnly; }
    update(); input.addEventListener('input', update); input.addEventListener('change', update); input._uxUpdate = update;
    b.addEventListener('click', function () {
      var dl = document.getElementById(listId), items = dl ? slice(dl.options).map(function (o) { return { value: o.value, label: o.label || o.value }; }) : [];
      AdaptivePicker({ label: label, trigger: b, items: items, value: [input.value], custom: true, customValue: input.value,
        onChange: function (values) { var el = liveSource(input, b, values); if (!el) return; el.value = values[0] || ''; if (el._uxUpdate) el._uxUpdate(); emit(el, 'input'); emit(el, 'change'); }
      });
    });
    input.addEventListener('invalid', function (e) { e.preventDefault(); b.focus(); });
  }
  // Explicit choice actions exclude command buttons such as tick, delete, add and page navigation.
  var choiceActions = {
    'data-act': 'view free lens amode kind setview settext setshared setpractice',
    'data-p': 'tr-vpick tr-ppick range heat calm hrm lv-f wunit punit ounit wreason tr-dir tr-unit n-tag n-dow n-mode mn-ast g-cat g-fcat g-fwho dk-pick cut-day ml-cat ml-pri todo-for',
    'data-mg': 'chip hand', 'data-fe': 'chip mode', 'data-dw': 'sm-st cat sub wfam ware tintc setIng', 'data-ai': 'range', 'data-su': 'group history-order'
  };
  function choiceAction(b) { var found; Object.keys(choiceActions).some(function (attr) { var v = b.getAttribute(attr); if (v && choiceActions[attr].split(' ').indexOf(v) >= 0) { found = attr + ':' + v; return true; } return false; }); return found; }
  function choiceLabel(button) { var name = button.querySelector('.vo-name'); return name ? name.firstChild.textContent.trim() : button.textContent.trim() || button.getAttribute('aria-label') || 'Choice'; }
  var pairedActions = ['data-p:tr-dir', 'data-p:heat', 'data-p:hrm', 'data-p:n-mode', 'data-act:amode', 'data-act:setpractice', 'data-fe:mode'];
  // the units under an amount (Wastage, Transfers, and since 4 Nov 2026 Prep and Orders, S3): one-tap chips in place
  var unitActions = ['data-p:tr-unit', 'data-p:wunit', 'data-p:punit', 'data-p:ounit'];
  function fixedThreeChoices(action, buttons) {
    var values = action === 'data-p:ml-pri' ? ['today', 'week', 'any'] : action === 'data-p:dk-pick' && buttons.every(function (b) { return b.getAttribute('data-f') === 'size'; }) ? ['small', 'reg', 'large'] : null;
    return !!values && buttons.length === 3 && buttons.every(function (b, i) { return b.getAttribute('data-v') === values[i]; });
  }
  var pairs = new Set(), choiceHosts = new Map(), choiceFrame = null;
  var choiceResize = window.ResizeObserver ? new ResizeObserver(scheduleChoices) : null;
  function choiceSelector(button) { return 'button' + slice(button.attributes).filter(function (a) { return /^data-/.test(a.name); }).map(function (a) { return '[' + a.name + '="' + CSS.escape(a.value) + '"]'; }).join(''); }
  function selectedChoice(button) { return button.getAttribute('aria-checked') === 'true' || button.getAttribute('aria-pressed') === 'true' || button.classList.contains('on'); }
  function visibleChoice(button) {
    var source = button._uxSource || button.closest('.ux-choice-source');
    if (source && source._uxTrigger && source.parentElement.classList.contains('ux-two-way')) {
      if (getComputedStyle(source).display === 'none') return source._uxTrigger;
      if (button === source._uxTrigger) return slice(source.querySelectorAll('button')).filter(function (b) { return !b.disabled && selectedChoice(b); })[0] || source.querySelector('button:not(:disabled)');
    }
    return button;
  }
  function inlineKeys(group, buttons) {
    buttons.forEach(function (button) { button._uxInlineChoice = true; button._uxSelector = choiceSelector(button); });
    group.addEventListener('click', function (event) { var b = event.target.closest('button'); if (buttons.indexOf(b) >= 0) lastTrigger = b; }, true);
    group.addEventListener('keydown', function (event) {
      var b = event.target.closest('button');
      if (buttons.indexOf(b) < 0 || !/^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(event.key)) return;
      var enabled = buttons.filter(function (x) { return !x.disabled && x.getClientRects().length; });
      if (!enabled.length) return;
      event.preventDefault();
      var at = enabled.indexOf(b), next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1 : (at + (/^(ArrowLeft|ArrowUp)$/.test(event.key) ? -1 : 1) + enabled.length) % enabled.length;
      lastTrigger = enabled[next]; enabled[next].focus({ preventScroll: true }); enabled[next].click();
    });
    return function () {
      var enabled = buttons.filter(function (b) { return !b.disabled; }), current = enabled.filter(selectedChoice)[0] || enabled[0];
      buttons.forEach(function (b) { if (b.getAttribute('role') === 'radio') b.tabIndex = b === current ? 0 : -1; });
    };
  }
  function pruneChoices() {
    pairs.forEach(function (pair) {
      if (pair.group.isConnected) return;
      pairs.delete(pair);
      if (!choiceResize) return;
      choiceResize.unobserve(pair.measure);
      var count = choiceHosts.get(pair.host) - 1;
      if (count) choiceHosts.set(pair.host, count);
      else { choiceHosts.delete(pair.host); choiceResize.unobserve(pair.host); }
    });
  }
  function scheduleChoices() {
    pruneChoices();
    if (choiceFrame || !pairs.size) return;
    choiceFrame = requestAnimationFrame(function () { choiceFrame = null; pairs.forEach(function (pair) { pair.update(); }); });
  }
  function pairedChoice(group, source, trigger, buttons, radio) {
    group.classList.add('ux-two-way');
    if (buttons.length === 3) group.style.setProperty('--ux-choice-count', '3');
    var measure = node('span', 'ux-choice-measure'); measure.setAttribute('aria-hidden', 'true'); measure.inert = true;
    buttons.forEach(function (button) { var copy = node('button', button.className, button.textContent); copy.type = 'button'; copy.tabIndex = -1; measure.appendChild(copy); });
    group.appendChild(measure);
    var tabs = inlineKeys(source, buttons), host = group.parentElement, update = source._uxUpdate;
    source._uxUpdate = function () { update(); if (group.classList.contains('ux-inline-pair')) tabs(); };
    var pair = { group: group, host: host, measure: measure, update: function () {
      if (!group.isConnected || activePicker && activePicker.trigger === trigger) return;
      // The host's remaining line width is independent of the current trigger's intrinsic width.
      // Measure inert copies in this same context, with the final font and full unwrapped labels.
      var style = getComputedStyle(host), edge = host.getBoundingClientRect().right - parseFloat(style.paddingRight || 0) - parseFloat(style.borderRightWidth || 0);
      var available = edge - group.getBoundingClientRect().left - parseFloat(getComputedStyle(group).marginRight || 0);
      // These existing three-choice rows keep their own max-width as well as the host's available width.
      if (buttons.length === 3) available = Math.min(available, group.getBoundingClientRect().width);
      var required = buttons.length * Math.max.apply(Math, slice(measure.children).map(function (b) { return b.getBoundingClientRect().width; })) + 3;
      var inline = required > 3 && available >= required, focused = document.activeElement;
      group.style.setProperty('--ux-pair-width', required + 'px');
      group.classList.toggle('ux-inline-pair', inline);
      if (radio) group.setAttribute('role', inline ? 'radiogroup' : 'group');
      if (inline) tabs();
      if ((source.contains(focused) || focused === trigger) && visibleChoice(focused)) visibleChoice(focused).focus({ preventScroll: true });
    } };
    pairs.add(pair);
    if (choiceResize) { choiceResize.observe(measure); if (!choiceHosts.has(host)) choiceResize.observe(host); choiceHosts.set(host, (choiceHosts.get(host) || 0) + 1); }
    pair.update();
  }
  function groupPicker(group) {
    if (group.dataset.adaptive || group.closest('.ux-choice-source, .ux-picker')) return;
    var buttons = slice(group.children).filter(function (n) { return n.tagName === 'BUTTON' && choiceAction(n); });
    if (!buttons.length) return;
    var actions = Array.from(new Set(buttons.map(choiceAction)));
    if (actions.length > 1) {
      actions.forEach(function (action) { var subset = node('span'), matching = buttons.filter(function (b) { return choiceAction(b) === action; }); subset.setAttribute('aria-label', labelFor(group)); group.insertBefore(subset, matching[0]); matching.forEach(function (b) { subset.appendChild(b); }); groupPicker(subset); }); return;
    }
    var action = choiceAction(buttons[0]), multi = /:(free|n-dow|cut-day)$/.test(action);
    if (unitActions.indexOf(action) >= 0) {
      group.dataset.adaptive = 'true'; group.classList.add('ux-unit-choices');
      var tabs = inlineKeys(group, buttons); buttons.forEach(function (button) { button._uxUpdate = tabs; }); tabs(); return;
    }
    var label = labelFor(group), source = node('span');
    group.insertBefore(source, buttons[0]); buttons.forEach(function (button) { source.appendChild(button); });
    var b = triggerFor(source, label);
    var radio = group.getAttribute('role') === 'radiogroup';
    if (radio) group.setAttribute('role', 'group');
    b._uxSelector = 'button' + slice(buttons[0].attributes).filter(function (a) { return /^data-/.test(a.name); }).map(function (a) { return '[' + a.name + '="' + CSS.escape(a.value) + '"]'; }).join('');
    b._uxGroup = true;
    function isOn(x) { return x.getAttribute('aria-pressed') === 'true' || x.getAttribute('aria-checked') === 'true' || x.classList.contains('on'); }
    function update() { triggerValue(b, label, buttons.filter(isOn).map(function (x) { return choiceLabel(x); }).join(', ') || 'Choose'); b.disabled = buttons.every(function (x) { return x.disabled; }); }
    update(); source._uxUpdate = update;
    b.addEventListener('click', function () {
      var values = buttons.filter(isOn).map(function (x) { return buttons.indexOf(x); });
      AdaptivePicker({ label: label, trigger: b, multiple: multi, value: values,
        items: buttons.map(function (x, i) { return { value: i, label: choiceLabel(x), disabled: x.disabled }; }),
        onChange: function (next) {
          var changed = multi ? buttons.filter(function (x, i) { return (values.indexOf(i) >= 0) !== (next.indexOf(i) >= 0); }) : next.map(function (i) { return buttons[i]; });
          changed.forEach(function (original) {
            var attrs = slice(original.attributes).filter(function (a) { return /^data-/.test(a.name); });
            var selector = 'button' + attrs.map(function (a) { return '[' + a.name + '="' + CSS.escape(a.value) + '"]'; }).join('');
            var current = original.isConnected ? original : document.querySelector(selector); if (current) current.click();
          }); update();
        }
      });
    });
    if (!multi && (buttons.length === 2 && pairedActions.indexOf(action) >= 0 || fixedThreeChoices(action, buttons))) pairedChoice(group, source, b, buttons, radio);
  }
  // Typed comparisons are shared by paginated lists and static report tables.
  function compare(a, b) {
    if (a == null || a === '') return b == null || b === '' ? 0 : 1;
    if (b == null || b === '') return -1;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
    return String(a).localeCompare(String(b), 'en-AU', { numeric: true, sensitivity: 'base' });
  }
  function cellValue(html) {
    var box = document.createElement('div'); box.innerHTML = html;
    var explicit = box.querySelector('[data-sort-value]'); if (explicit) return typed(explicit.dataset.sortValue);
    var field = box.querySelector('select,input');
    if (field) return field.type === 'checkbox' ? field.checked : field.tagName === 'SELECT' ? (field.selectedOptions[0] || {}).textContent || '' : typed(field.value);
    return typed(box.textContent.trim());
  }
  function typed(text) {
    var t = String(text).trim(), n = t.replace(/,/g, '');
    if (/^-?\d+(\.\d+)?\s*%?$/.test(n)) return parseFloat(n);
    if (/^\d{4}-\d{2}-\d{2}/.test(t) || /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}/.test(t)) { var date = Date.parse(t); if (isFinite(date)) return date; }
    if (/^(true|yes|on|active)$/i.test(t)) return true;
    if (/^(false|no|off|inactive)$/i.test(t)) return false;
    var duration = /^(?:(\d+)\s*h\s*)?(?:(\d+)\s*(?:min|m)\s*)?(?:(\d+)\s*s)?$/.exec(t);
    if (duration && t) return (+duration[1] || 0) * 3600 + (+duration[2] || 0) * 60 + (+duration[3] || 0);
    return t;
  }
  function reportTable(table) {
    if (table.dataset.uxTable || table.closest('.lv')) return;
    table.dataset.uxTable = 'true';
    var rows = slice(table.tBodies[0] ? table.tBodies[0].rows : []), heads = slice(table.querySelectorAll('thead tr:first-child > th'));
    if (!rows.length || !heads.length) return;
    var wrap = table.parentNode, tools = node('div', 'ux-table-tools'), bar = node('div', 'ux-active-filters'), q = node('input', 'search');
    q.type = 'search'; q.placeholder = 'Search this table'; q.setAttribute('aria-label', 'Search this table'); tools.appendChild(q);
    var count = node('p', 'ux-table-status'), empty = node('div', 'ux-table-empty'), recover = node('button', 'btn', 'Clear search and filters');
    count.setAttribute('role', 'status'); count.setAttribute('aria-atomic', 'true'); recover.type = 'button';
    empty.appendChild(node('p', '', 'No rows match this search or these filters.')); empty.appendChild(recover); empty.hidden = true;
    var state = { query: '', col: -1, direction: 0, filters: {} }, buttons = [], filters = [];
    function cell(row, i) { var c = row.cells[i]; return c ? c.dataset.sortValue != null ? typed(c.dataset.sortValue) : cellValue(c.innerHTML) : ''; }
    function searchText(row) {
      var copy = row.cloneNode(true), fields = slice(row.querySelectorAll('input,select,textarea'));
      slice(copy.querySelectorAll('input,select,textarea')).forEach(function (field, i) {
        var original = fields[i], value = original.tagName === 'SELECT' ? slice(original.selectedOptions).map(function (o) { return o.textContent; }).join(' ') : original.type === 'checkbox' ? original.checked ? 'Yes' : 'No' : original.value;
        field.replaceWith(document.createTextNode(value));
      });
      return copy.textContent.toLocaleLowerCase();
    }
    function reset() {
      state.direction = 0; state.filters = {}; filters.forEach(function (f) { f.select.value = ''; if (f.select._uxUpdate) f.select._uxUpdate(); }); searches.get(q).reset();
    }
    recover.addEventListener('click', function () { reset(); q.focus(); });
    function refresh() {
      var shown = rows.filter(function (r) { return (!state.query || searchText(r).indexOf(state.query.toLocaleLowerCase()) >= 0) && Object.keys(state.filters).every(function (i) { return !state.filters[i] || String(cell(r, +i)) === state.filters[i]; }); });
      if (state.direction) shown.sort(function (a, b) { return compare(cell(a, state.col), cell(b, state.col)) * state.direction; });
      rows.forEach(function (r) { r.hidden = true; }); shown.forEach(function (r) { r.hidden = false; table.tBodies[0].appendChild(r); });
      buttons.forEach(function (b, i) { if (!b) return; b.textContent = heads[i].dataset.label + (state.col === i && state.direction ? state.direction === 1 ? ' ↑' : ' ↓' : ' ↕'); heads[i].setAttribute('aria-sort', state.col === i && state.direction ? state.direction === 1 ? 'ascending' : 'descending' : 'none'); });
      bar.replaceChildren();
      function badge(text, reset) { var b = node('button', 'chip', text + ' ×'); b.type = 'button'; b.onclick = reset; bar.appendChild(b); }
      if (state.query) badge('Search: ' + state.query, function () { searches.get(q).reset(); });
      filters.forEach(function (f) { if (state.filters[f.index]) badge(f.label + ': ' + state.filters[f.index], function () { f.select.value = ''; state.filters[f.index] = ''; if (f.select._uxUpdate) f.select._uxUpdate(); refresh(); }); });
      if (state.direction) badge('Sort: ' + heads[state.col].dataset.label, function () { state.direction = 0; refresh(); });
      if (bar.children.length) badge('Reset All Filters', reset);
      count.textContent = shown.length + ' of ' + rows.length + ' rows'; empty.hidden = shown.length !== 0;
    }
    // The filter's first choice in plain words: "Everyone", "All sections", never "All person" or "All section".
    function allOf(label) {
      var w = label.toLowerCase(), many = { person: 'Everyone', who: 'Everyone', status: 'Every status', category: 'All categories' };
      if (many[w]) return many[w];
      return 'All ' + (/^(role|reason|section|feature|venue)$/.test(w) ? w + 's' : w);
    }
    // Calendar and hour-grid columns are coordinates, not sortable record attributes.
    var matrix = table.matches('.cal,.hr') || heads.every(function (h) { return /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/i.test(h.textContent.trim()); });
    heads.forEach(function (h, i) {
      var label = h.textContent.trim(); h.dataset.label = label;
      if (!matrix && label && !/^(Actions|Allow|Permissions)$/i.test(label)) {
        var b = node('button', 'ux-sort', label + ' ↕'); b.type = 'button'; h.replaceChildren(b); buttons[i] = b;
        b.addEventListener('click', function () { state.direction = state.col === i ? state.direction === 1 ? -1 : state.direction === -1 ? 0 : 1 : 1; state.col = i; refresh(); }); h.setAttribute('aria-sort', 'none');
        var values = Array.from(new Set(rows.map(function (r) { return String(cell(r, i)); }))).filter(Boolean);
        if (values.length > 1 && /status|role|category|reason|section|feature|venue|person|who/i.test(label)) {
          var select = node('select'); select.setAttribute('aria-label', 'Filter ' + label); select.appendChild(new Option(allOf(label), ''));
          values.sort().forEach(function (v) { select.appendChild(new Option(v, v)); }); tools.appendChild(select); filters.push({ index: i, select: select, label: label });
          select.addEventListener('change', function () { state.filters[i] = select.value; refresh(); });
        }
      }
    });
    wrap.parentNode.insertBefore(tools, wrap); tools.appendChild(bar); tools.appendChild(count); wrap.after(empty); SmartSearchBar(q, { onQuery: function (query) { state.query = query; refresh(); } }); refresh();
  }

  function cyclePicker(original) {
    if (original.dataset.adaptive) return;
    var attendance = original.matches('[data-p="mn-attc"]'), states = attendance ? ['present', 'apology', 'absent'] : ['', 'has', 'may'];
    var names = attendance ? ['Present', 'Apology', 'Absent'] : ['Not in it', 'Has it', 'May have it'];
    var label = original.textContent.replace(/\?$/, '').trim(), attrs = slice(original.attributes).filter(function (a) { return /^data-(mg|w|i|v|p|id)$/.test(a.name); });
    var selector = 'button' + attrs.map(function (a) { return '[' + a.name + '="' + CSS.escape(a.value) + '"]'; }).join('');
    var source = node('span'); original.parentNode.insertBefore(source, original); source.appendChild(original); original.dataset.adaptive = 'true';
    var trigger = triggerFor(source, label); trigger.disabled = original.disabled;
    function current() { var o = document.querySelector(selector); return !o ? '' : attendance ? o.dataset.st : o.classList.contains('is-may') ? 'may' : o.classList.contains('is-has') ? 'has' : ''; }
    triggerValue(trigger, label, names[states.indexOf(current())] || 'Not set'); trigger.textContent = label + ': ' + trigger.textContent;
    trigger.addEventListener('click', function () {
      AdaptivePicker({ label: label, trigger: trigger, value: [current()], items: states.map(function (v, i) { return { value: v, label: names[i] }; }), onChange: function (v) {
        for (var n = 0; n < 3 && current() !== v[0]; n++) { var button = document.querySelector(selector); if (button) button.click(); }
      } });
    });
  }

  function enhance(root) {
    slice(root.querySelectorAll('.sheet, .nt, .wm, .cooling-menu, .fn-sheet, .mlp, dialog.ux-picker, .gz-wrap, dialog.kb-occasion-panel, dialog.px-sheet')).forEach(SwipeDismiss);
    slice(root.querySelectorAll('.ux-modal-shade')).forEach(function (shade) { if (!shade._uxPanel.isConnected) shade.remove(); });
    slice(root.querySelectorAll('button[data-mg="tag"], button[data-p="mn-attc"]')).forEach(cyclePicker);
    slice(root.querySelectorAll('.p-admin table')).forEach(reportTable);
    slice(root.querySelectorAll('select')).forEach(selectPicker);
    slice(root.querySelectorAll('input[list]')).forEach(autocompletePicker);
    slice(root.querySelectorAll('#ai-search:not([data-smart-search]), #fe-pq:not([data-smart-search])')).forEach(function (input) { SmartSearchBar(input); });
    slice(root.querySelectorAll('input[type="search"]:not([data-fl]):not(.ux-choice-source):not([data-smart-search]), input[data-ux-search]:not([data-smart-search])')).forEach(function (input) { SmartSearchBar(input); });
    var groups = new Set(); Object.keys(choiceActions).forEach(function (attr) { slice(root.querySelectorAll('button[' + attr + ']')).forEach(function (b) { if (choiceAction(b)) groups.add(b.parentNode); }); });
    groups.forEach(groupPicker);
  }
  var scheduled = false;
  function schedule() {
    if (scheduled) return; scheduled = true;
    queueMicrotask(function () {
      scheduled = false; enhance(document);
      if (lastTrigger && !lastTrigger.isConnected && document.activeElement === document.body) {
        var source = document.querySelector(lastTrigger._uxSelector), group = source && (lastTrigger._uxGroup ? source.closest('.ux-choice-source') : source);
        var target = group && visibleChoice(group._uxTrigger || group);
        if (target) target.focus({ preventScroll: true });
        else lastTrigger = null;
      }
    });
  }
  new MutationObserver(function (records) {
    var added = false;
    records.forEach(function (r) {
      if (r.type === 'childList') slice(r.removedNodes).forEach(function (n) { if (n._uxShade) n._uxShade.remove(); swipeLeft(n); });
      if (r.type === 'childList' && slice(r.addedNodes).some(function (n) { return n.nodeType === 1 && !n.classList.contains('ux-picker-trigger') && (n.matches('dialog.ux-picker, .ux-picker-head, .ux-picker-head h2, .ux-picker-grip') || !n.closest('.ux-picker, .ux-choice-measure')); })) added = true;
      if (r.type === 'attributes') {
        var source = r.target._uxUpdate ? r.target : r.target.closest('.ux-choice-source'); if (source && source._uxUpdate) source._uxUpdate();
        if (r.attributeName === 'data-text') scheduleChoices();
        if (r.attributeName === 'aria-busy' && r.target.classList.contains('ux-swipe')) schedule();
      }
    });
    pruneChoices();
    if (added) schedule();
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-pressed', 'aria-checked', 'aria-busy', 'data-text'] });
  document.addEventListener('focusin', function (event) { if (event.target._uxInlineChoice) lastTrigger = event.target; else if (!event.target.closest('.ux-picker, .ux-picker-trigger')) lastTrigger = null; });
  window.addEventListener('resize', scheduleChoices);
  if (document.fonts) { document.fonts.ready.then(scheduleChoices); document.fonts.addEventListener('loadingdone', scheduleChoices); }
  window.addEventListener('hashchange', function () { if (activePicker) activePicker.close(); lastTrigger = null; searchMemory.forEach(function (s) { clearTimeout(s.timer); }); searchMemory.clear(); });
  /* One print job at a time, shared by the function run sheets (js/functions.js) and the recipe cards
     (js/recipe-print.js; head chef 19 Nov 2026, docs/print-cards-options/brief.md). A job is a print-only snapshot:
     root goes on document.body, body takes the job's class (its CSS hides everything else), and the browser's own
     dialog opens. It ends on afterprint, or when the person comes back to the book (some phones never send
     afterprint). A second job never runs over a first that is still open; one whose dialog already came back is
     replaced, so a missing browser event never locks a Print button. pageCss is an @page rule kept only while the
     job lasts, so one paper size never leaks into another print. */
  var printJob = null;
  function printEnd() {
    if (!printJob) return;
    var job = printJob; printJob = null;
    if (job.root.parentNode) job.root.parentNode.removeChild(job.root);
    if (job.style && job.style.parentNode) job.style.parentNode.removeChild(job.style);
    document.body.classList.remove(job.cls); document.title = job.title;
    if (job.button && document.body.contains(job.button)) { job.button.disabled = false; job.button.focus({ preventScroll: true }); }
    if (job.done) { try { job.done(); } catch (e) {} }
  }
  function printRun(root, o) {
    o = o || {};
    if (printJob) { if (!printJob.returned) return false; printEnd(); }
    var fail = function (m) { if (o.onError) o.onError(m); };
    if (typeof window.print !== 'function') { fail('Printing is not available here. Open the book in your browser to print.'); return false; }
    var style = null;
    if (o.pageCss) { style = document.createElement('style'); style.textContent = o.pageCss; document.head.appendChild(style); }
    printJob = { root: root, title: document.title, button: o.button || null, cls: o.cls || 'lk-printing', style: style, done: o.done || null };
    if (o.button) o.button.disabled = true;
    if (root.parentNode !== document.body) document.body.appendChild(root);
    document.body.classList.add(printJob.cls); if (o.title) document.title = o.title;
    // Wait for fonts, but a failed font load still prints with the fallback.
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([ready.catch(function () {}), new Promise(function (resolve) { setTimeout(resolve, 1000); })]).then(function () {
      if (!printJob || printJob.root !== root) return;
      printJob.started = true;
      try {
        window.print();
        if (printJob && printJob.root === root) { printJob.returned = true; if (o.button) o.button.disabled = false; }
      } catch (e) { printEnd(); fail('Could not open printing. Open the book in your browser and try again.'); }
    });
    return true;
  }
  window.addEventListener('afterprint', printEnd);
  window.addEventListener('focus', function () { if (printJob && printJob.started) printEnd(); });
  window.LK_PRINT = { run: printRun, end: printEnd, root: function () { return printJob ? printJob.root : null; } };

  window.LK_UX = { close: function () { if (activePicker) activePicker.close(); }, enhance: enhance, compare: compare, cellValue: cellValue, AdaptivePicker: AdaptivePicker, SmartSearchBar: SmartSearchBar, restoreFocus: restoreFocus, resetSearch: function (input) { var s = searches.get(input); if (s) s.reset(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule); else schedule();
})();
