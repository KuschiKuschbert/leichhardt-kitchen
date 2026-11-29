// Design C. Apply only to the Prep notebook in the council preview.
(() => {
  const perPage = 3;
  let page = 0;
  let expanded = false;
  let visit = '';
  let trackedFocus = null;

  const style = document.createElement('style');
  style.id = 'prep-design-c-style';
  style.textContent = `
    .c-pager { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: .35rem; margin: .25rem 0 .15rem; }
    .c-pager button, .c-history-toggle { min-height: 44px; font: inherit; color: var(--ink); cursor: pointer; }
    .c-pager button { min-width: 44px; padding: .3rem .55rem; border: 1px solid var(--muted); border-radius: var(--r-act); background: transparent; font-size: .88rem; font-weight: 600; }
    .c-pager button[aria-disabled="true"] { color: var(--muted); border-style: dashed; border-color: var(--line); cursor: default; }
    .c-position { color: var(--muted); text-align: center; font-size: .875rem; font-variant-numeric: tabular-nums; }
    .nb-side .nb-quick.c-quick .nb-usual, .nb-qadd.c-quick .nb-usual {
      display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: repeat(3, minmax(44px, auto));
      gap: 0; margin: 0; padding: 0; max-height: none; overflow: visible; scrollbar-gutter: auto;
      mask-image: none; -webkit-mask-image: none;
    }
    .c-quick .nb-usual [data-p="quick"] {
      display: flex; flex-direction: column; position: relative; justify-content: center; align-items: flex-start;
      width: 100%; min-width: 0; min-height: 44px; gap: .1rem; padding: .35rem 1.55rem .35rem .3rem;
      border: 0; border-top: 1px solid var(--line); border-radius: 0; background: transparent;
      color: var(--ink); text-align: start; white-space: normal; overflow-wrap: anywhere; line-height: 1.2;
    }
    .c-quick .nb-usual [data-p="quick"]::after {
      content: '+' / ''; position: absolute; inset-inline-end: .3rem; top: 50%; transform: translateY(-50%);
      color: var(--muted); font-weight: 600; font-size: 1.15em;
    }
    .c-quick .nb-usual [hidden], .c-history [hidden] { display: none !important; }
    .nb-history.c-history .nb-history-head, .nb-history.c-history .nb-sh { width: 100%; }
    .c-history-toggle { display: flex; align-items: center; justify-content: space-between; gap: .65rem; width: 100%; padding: .15rem .2rem; border: 0; background: transparent; text-align: start; }
    .c-history-toggle .c-disclosure { font: 600 .85rem var(--body); color: var(--ink); }
    .c-history-toggle .c-disclosure::after { content: '⌄' / ''; display: inline-block; margin-inline-start: .45rem; }
    .c-history-toggle[aria-expanded="true"] .c-disclosure::after { transform: rotate(180deg); }
    .nb-history.c-history.is-today .nb-done { max-height: min(20rem, 45vh); margin-top: 0; }
    .nb-history.c-history.c-compact .nb-done { max-height: none; }
    .nb-history.c-history .nb-dw { display: inline; overflow-wrap: anywhere; }
    .c-history-toggle:focus-visible, .c-pager button:focus-visible, .c-quick [data-p="quick"]:focus-visible,
    .c-history .nb-done li:focus-visible { outline: 2px solid var(--ink); outline-offset: -2px; }
  `;
  document.head.append(style);

  function paging(group) {
    const list = group.querySelector('.nb-usual');
    if (!list) return;
    const offers = Array.from(list.querySelectorAll('[data-p="quick"]'));
    if (!offers.length) return;
    group.classList.add('c-quick');
    let nav = group.querySelector('.c-pager');
    if (!nav) {
      const field = group.querySelector('[data-k="p-quick-find"]');
      if (field) (field.closest('.ux-search') || field).remove();
      group.querySelector('.nb-quick-empty')?.remove();
      group.querySelector('.nb-quick-head .nb-sd')?.remove();
      nav = document.createElement('div');
      nav.className = 'c-pager';
      nav.innerHTML = '<button type="button" data-c-pager="previous">Previous</button>' +
        '<span class="c-position" aria-live="polite" aria-atomic="true"></span>' +
        '<button type="button" data-c-pager="next">Next</button>';
      list.before(nav);
    }
    page = Math.max(0, Math.min(page, Math.ceil(offers.length / perPage) - 1));
    const start = page * perPage;
    const end = Math.min(start + perPage, offers.length);
    offers.forEach((offer, i) => { offer.hidden = i < start || i >= end; });
    const position = nav.querySelector('.c-position');
    const range = (end === start + 1 ? end : (start + 1) + '–' + end) + ' of ' + offers.length;
    if (position.textContent !== range) position.textContent = range;
    nav.querySelector('[data-c-pager="previous"]').setAttribute('aria-disabled', String(!start));
    nav.querySelector('[data-c-pager="next"]').setAttribute('aria-disabled', String(end === offers.length));
    nav.hidden = offers.length <= perPage;
    if (nav.hidden) {
      nav.style.display = 'none';
      list.style.gridTemplateRows = 'none';
    }
  }

  function history(section) {
    if (!section.classList.contains('is-today')) return;
    const side = section.closest('.nb-side');
    if (side && section !== side.lastElementChild) side.append(section);
    const list = section.querySelector('#nb-history-list');
    if (!list) return;
    const rows = Array.from(list.children);
    section.classList.add('c-history');
    section.classList.toggle('c-compact', !expanded);
    let toggle = section.querySelector('[data-c-history]');
    if (!toggle) {
      const heading = section.querySelector('#nb-donebox');
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.dataset.cHistory = '';
      toggle.className = 'c-history-toggle';
      toggle.setAttribute('aria-controls', list.id);
      const title = document.createElement('span');
      title.textContent = heading.textContent;
      const action = document.createElement('span');
      action.className = 'c-disclosure';
      toggle.append(title, action);
      heading.replaceChildren(toggle);
      section.querySelector('.nb-history-hint')?.remove();
    }
    toggle.setAttribute('aria-expanded', String(expanded));
    const action = toggle.querySelector('.c-disclosure');
    const label = expanded ? 'Show latest' : 'Show all';
    if (action.textContent !== label) action.textContent = label;
    const isUnsent = row => !!row.querySelector('.nb-unsent, [role="alert"]');
    const latest = rows.find(row => !isUnsent(row));
    rows.forEach(row => { row.hidden = !expanded && row !== latest && !isUnsent(row); });
    // In the closed view only the heading and any available Undo need keyboard stops.
    list.tabIndex = expanded ? 0 : -1;
  }

  function sync() {
    const section = document.querySelector('.nb-side .nb-history');
    const session = section && location.hash + '|' + (window.LK_PREP?.identity?.() || '') + '|' +
      (section.classList.contains('is-today') ? window.LK_TIME?.day?.() : section.querySelector('#nb-donebox')?.textContent);
    if (session !== visit) {
      page = 0;
      expanded = false;
      trackedFocus = null;
      visit = session;
    }
    if (section) history(section);
    document.querySelectorAll('.nb-quick,.nb-qadd').forEach(paging);
    if (trackedFocus && !trackedFocus.node.isConnected) {
      const group = document.querySelector(trackedFocus.group);
      let next;
      if (trackedFocus.node.matches('[data-c-history]')) next = section?.querySelector('[data-c-history]');
      if (trackedFocus.node.matches('[data-c-pager]')) {
        next = group?.querySelector('[data-c-pager="' + trackedFocus.node.dataset.cPager + '"]');
      }
      if (trackedFocus.slot >= 0 && group) {
        const choices = Array.from(group.querySelectorAll('[data-p="quick"]:not([hidden])'));
        next = choices.find(button => button.firstElementChild?.textContent === trackedFocus.item) ||
          choices[Math.min(choices.length - 1, trackedFocus.slot)];
      }
      if (next?.getClientRects().length && (document.activeElement === document.body || group?.contains(document.activeElement))) {
        next.focus({preventScroll: true});
      }
      else trackedFocus = null;
    }
  }

  document.addEventListener('focusin', event => {
    const node = event.target;
    const group = node.closest('.nb-qadd,.nb-quick');
    // A notebook redraw can focus the ordinary find box or the first unpaged offer
    // before this preview has reapplied the current page. Finish that move in sync.
    if (trackedFocus && !trackedFocus.node.isConnected && group && !group.classList.contains('c-quick')) return;
    if (node.matches('[data-c-history],[data-c-pager],[data-p="quick"]')) {
      const visible = group ? Array.from(group.querySelectorAll('[data-p="quick"]:not([hidden])')) : [];
      trackedFocus = {node, group: group?.matches('.nb-qadd') ? '.nb-qadd' : '.nb-quick',
        slot: visible.indexOf(node), item: node.firstElementChild?.textContent};
    } else trackedFocus = null;
  });
  document.addEventListener('click', event => {
    const pager = event.target.closest('[data-c-pager]');
    if (pager) {
      if (pager.getAttribute('aria-disabled') !== 'true') {
        page += pager.dataset.cPager === 'next' ? 1 : -1;
        document.querySelectorAll('.c-quick').forEach(paging);
      }
      return;
    }
    const section = document.querySelector('.nb-side .nb-history.is-today');
    if (!section) return;
    if (event.target.closest('[data-c-history]')) {
      expanded = !expanded;
      history(section);
      section.querySelector('.nb-done').scrollTop = 0;
    } else if (event.target.closest('[data-p="donejump"]') && section.querySelector('.nb-done li')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      expanded = true;
      history(section);
      const list = section.querySelector('.nb-done');
      list.scrollTop = 0;
      const row = list.firstElementChild;
      row.tabIndex = -1;
      row.focus({preventScroll: true});
      section.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }, true);

  const observer = new MutationObserver(sync);
  observer.observe(document.body, {childList: true, subtree: true});
  window.prepDesignSync = sync;
  sync();
})();
