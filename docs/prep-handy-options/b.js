// Council preview on the loaded Prep notebook. Adds and undos use the book's original buttons.
(() => {
  if (window.prepDesignSync) { window.prepDesignSync(); return; }
  const root = document.querySelector('#prep-root');
  if (!root) return;
  const style = document.createElement('style');
  style.textContent = `
    [data-study-earlier-hidden], [data-study-quick] [hidden] { display: none !important; }
    .nb-history[data-study-ticks] .nb-done { max-height: none; overflow: visible; }
    .nb-history[data-study-ticks="open"] .nb-done { max-height: min(18rem, 40vh); overflow-y: auto; }
    [data-study-history-toggle], [data-study-more] {
      display: inline-flex; align-items: center; min-height: 44px; padding: 0 .35rem;
      border: 0; background: transparent; color: var(--small-ink); text-align: left;
      font: 600 .9rem/1.2 var(--body); cursor: pointer;
    }
    [data-study-history-toggle]::after, [data-study-more]::after {
      content: ''; height: .4em; width: .4em; margin: -.2em .18em 0 .6em;
      border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg);
    }
    [data-study-history-toggle][aria-expanded="true"]::after,
    [data-study-more][aria-expanded="true"]::after { transform: rotate(225deg); margin-top: .22em; }
    .nb-quick[data-study-quick] .nb-usual, .nb-qadd[data-study-quick] .nb-usual {
      display: block; overflow: visible; max-height: none; padding: 0; scrollbar-gutter: auto;
      mask-image: none; -webkit-mask-image: none; scrollbar-width: auto;
    }
    [data-study-quick] .nb-usual::-webkit-scrollbar { display: initial; }
    .nb-quick[data-study-quick="open"] .nb-usual, .nb-qadd[data-study-quick="open"] .nb-usual {
      max-height: min(16rem, 35vh); overflow-y: auto; overscroll-behavior-y: auto; scrollbar-gutter: stable;
    }
    .nb-quick[data-study-quick] .nb-quick-item, .nb-qadd[data-study-quick] .nb-quick-item {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; align-content: center;
      gap: .05rem .5rem; width: 100%; min-height: 44px; padding: .25rem .2rem; margin: 0;
      border: 0; border-top: 1px solid var(--line); border-radius: 0; background: transparent; color: var(--ink);
      font: 600 1rem/1.15 var(--body); text-align: start; white-space: normal; overflow-wrap: anywhere;
    }
    [data-study-quick] .nb-quick-item > span { grid-column: 1; }
    [data-study-quick] .nb-quick-item .nb-us { font: 400 .84rem/1.2 var(--body); color: var(--muted); }
    .nb-quick[data-study-quick] .nb-quick-item::after, .nb-qadd[data-study-quick] .nb-quick-item::after {
      content: 'Add'; position: static; grid-column: 2; grid-row: 1 / span 2; justify-self: end;
      border: 1px solid var(--edge); border-radius: var(--r-act); padding: .25rem .48rem;
      color: var(--small-ink); font: 600 .875rem/1.15 var(--body);
    }
    [data-study-quick] .nb-quick-item:focus-visible { outline-offset: -2px; }
    [data-study-search-area] { display: block; margin: .25rem 0 .5rem; }
    [data-study-search-area] input { min-height: 44px; width: 100%; }
    [data-study-quick] > .nb-ql { display: block; margin-bottom: .4rem; }
    @media (max-width: 899px) {
      .p-sheet [data-study-sheet-head] {
        position: sticky; top: 0; z-index: 2; display: flex; align-items: center;
        justify-content: space-between; gap: .5rem; padding: .45rem 1rem;
      }
      .p-sheet [data-study-sheet-head] .ux-modal-close { display: none; }
      .p-sheet [data-study-sheet-head] .sheet-x { width: auto; margin: 0; min-height: 44px; }
      .p-sheet [data-study-sheet-head] h3 { margin: 0; }
    }
  `;
  document.head.append(style);

  let historyOpen = false;
  let findSerial = 0;
  const wide = { open: false, query: '' };
  const narrow = { open: false, query: '' };
  const offers = '[data-p="quick"]';

  function button(attribute) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute(attribute, '');
    return el;
  }

  function history() {
    const section = root.querySelector('.nb-history.is-today');
    // The combined preview uses C's wide-screen reading order with B's controls.
    if (window.prepCouncilMix && section && matchMedia('(min-width: 900px)').matches) {
      const side = section.closest('.nb-side');
      if (side && side.lastElementChild !== section) side.append(section);
    }
    const list = section?.querySelector('#nb-history-list');
    if (!list) return;
    const rows = Array.from(list.children);
    const earlier = rows.slice(1).filter(row => !row.querySelector('.nb-unsent, [role="alert"]'));
    let toggle = section.querySelector('[data-study-history-toggle]');
    if (!toggle && earlier.length) {
      toggle = button('data-study-history-toggle');
      toggle.setAttribute('aria-controls', list.id);
      section.querySelector('.nb-history-hint')?.remove();
      section.querySelector('.nb-history-head').append(toggle);
    }
    if (toggle) {
      toggle.hidden = !earlier.length;
      toggle.style.display = toggle.hidden ? 'none' : '';
      toggle.setAttribute('aria-expanded', String(historyOpen));
      toggle.textContent = historyOpen ? 'Hide earlier' : 'Show earlier (' + earlier.length + ')';
    }
    section.dataset.studyTicks = historyOpen ? 'open' : 'closed';
    rows.forEach(row => row.toggleAttribute('data-study-earlier-hidden', !historyOpen && earlier.includes(row)));
  }

  function localFilter(card, query) {
    const term = query.trim().toLowerCase();
    const buttons = Array.from(card.querySelectorAll(offers));
    buttons.forEach(el => { el.hidden = !!term && !el.textContent.toLowerCase().includes(term); });
    card.querySelector('.nb-quick-empty').hidden = buttons.some(el => !el.hidden);
    card.querySelector('.nb-usual').scrollTop = 0;
  }

  function expand(card, state) {
    const buttons = Array.from(card.querySelectorAll(offers));
    const toggle = card.querySelector('[data-study-more]');
    const searchArea = card.querySelector('[data-study-search-area]');
    const canExpand = buttons.length > 3 || state.open;
    card.dataset.studyQuick = state.open ? 'open' : 'closed';
    toggle.hidden = !canExpand;
    toggle.setAttribute('aria-expanded', String(state.open));
    toggle.textContent = state.open ? 'Show fewer suggestions' : 'More suggestions (' + Math.max(0, buttons.length - 3) + ')';
    searchArea.hidden = !state.open;
    if (state.open) localFilter(card, state.query);
    else {
      buttons.forEach((el, i) => { el.hidden = i >= 3; });
      card.querySelector('.nb-quick-empty').hidden = true;
    }
  }

  function quick(card, state) {
    if (card.hasAttribute('data-study-quick')) return;
    const list = card.querySelector('.nb-usual');
    const buttons = Array.from(list.querySelectorAll(offers));
    if (!buttons.length) return;
    const isSheet = card.classList.contains('nb-qadd');
    list.id = 'study-b-offers-' + (isSheet ? 'sheet' : 'handy');
    buttons.forEach(el => el.setAttribute('aria-label', 'Add ' + el.textContent.trim()));
    const toggle = button('data-study-more');
    toggle.setAttribute('aria-controls', list.id);
    list.after(toggle);
    const searchArea = document.createElement('div');
    searchArea.setAttribute('data-study-search-area', '');
    list.before(searchArea);
    let field = card.querySelector('[data-k="p-quick-find"]');
    if (field) {
      searchArea.append(field.closest('.ux-search') || field);
      state.query = field.dataset.committedQuery ?? field.value;
      field.addEventListener('input', () => { state.query = field.value; });
    } else {
      field = document.createElement('input');
      field.type = 'search';
      field.className = 'search';
      field.id = 'study-b-find-' + (isSheet ? 'sheet' : 'handy') + findSerial;
      field.placeholder = 'Find item or section';
      field.setAttribute('aria-label', 'Find a Quick add item or section');
      field.value = state.query;
      searchArea.append(field);
      const onQuery = query => { state.query = query; localFilter(card, query); };
      if (window.LK_UX) window.LK_UX.SmartSearchBar(field, { onQuery });
      else field.addEventListener('input', () => onQuery(field.value));
    }
    field.setAttribute('data-study-find', '');
    card.querySelector('.nb-quick-head .nb-sd')?.remove();
    if (!card.querySelector('.nb-quick-empty')) {
      const empty = document.createElement('p');
      empty.className = 'nb-sd nb-quick-empty';
      empty.setAttribute('role', 'status');
      empty.textContent = 'No matching suggestions.';
      list.append(empty);
    }
    expand(card, state);
    // A redraw replaces the notebook before this preview can rebuild its shorter lists.
    // Keep the same result under the keyboard. When it was added, return to the open find box.
    const prior = state.focus;
    if (prior && !prior.isConnected && card.getClientRects().length) {
      const name = prior.matches(offers) && prior.firstElementChild.firstChild.textContent;
      const same = name && buttons.find(el => !el.hidden && el.firstElementChild.firstChild.textContent === name);
      const target = same || (state.open ? field : buttons[0]);
      if (target === field && window.LK_UX) window.LK_UX.restoreFocus(field);
      else target.focus({ preventScroll: true });
      if (prior.matches('[data-study-find]') && target === field && prior.selectionStart !== null) {
        field.setSelectionRange(prior.selectionStart, prior.selectionEnd);
      }
    }
  }

  function sheetHeader(sheet) {
    if (sheet.querySelector('[data-study-sheet-head]') || matchMedia('(min-width: 900px)').matches) return;
    const title = sheet.querySelector('#p-log-h');
    const close = sheet.querySelector('button[data-p="p-log-close"]');
    if (!title || !close) return;
    let header = title.closest('.ux-modal-head');
    if (!header) {
      header = document.createElement('header');
      title.before(header);
      header.append(title);
    }
    header.setAttribute('data-study-sheet-head', '');
    header.append(close);
  }

  function sync() {
    // All layout edits are synchronous. Listen only to the book's subsequent changes.
    observer.disconnect();
    try {
      history();
      const handy = root.querySelector('.nb-quick');
      const sheet = root.querySelector('.p-sheet');
      if (handy) quick(handy, wide);
      if (sheet) {
        sheetHeader(sheet);
        const sheetQuick = sheet.querySelector('.nb-qadd');
        if (sheetQuick) quick(sheetQuick, narrow);
      }
    } finally {
      observer.observe(root, { subtree: true, childList: true });
    }
  }

  const observer = new MutationObserver(sync);
  root.addEventListener('focusin', e => {
    const card = e.target.closest('[data-study-quick]');
    if (!card) return;
    const state = card.classList.contains('nb-qadd') ? narrow : wide;
    state.focus = e.target.matches(offers + ', [data-study-find]') ? e.target : null;
  });
  root.addEventListener('focusout', e => {
    const card = e.target.closest('[data-study-quick]');
    if (!card) return;
    const state = card.classList.contains('nb-qadd') ? narrow : wide;
    queueMicrotask(() => {
      if (state.focus === e.target && e.target.isConnected && document.activeElement !== e.target) state.focus = null;
    });
  });
  root.addEventListener('click', e => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.matches('[data-p="donejump"], [data-study-history-toggle]')) {
      historyOpen = el.matches('[data-p="donejump"]') || !historyOpen;
      sync();
    }
    if (el.matches('[data-study-more]')) {
      const card = el.closest('[data-study-quick]');
      const state = card.classList.contains('nb-qadd') ? narrow : wide;
      state.open = !state.open;
      if (!state.open) {
        const field = card.querySelector('[data-study-find]');
        if (window.LK_UX) window.LK_UX.resetSearch(field);
        field.value = '';
        state.query = '';
      }
      expand(card, state);
      if (state.open) card.querySelector('[data-study-find]').focus();
    }
  }, true);
  root.addEventListener('click', e => {
    if (e.target.closest('[data-p="p-log-close"]')) {
      narrow.open = false;
      narrow.query = '';
      findSerial++;
    }
  }, true);
  window.prepDesignSync = sync;
  sync();
})();
