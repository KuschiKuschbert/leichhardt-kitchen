// Injected into the signed-in synthetic app by c-render.cjs. Nothing in the app loads this file.
module.exports = function installFold(role) {
  const admin = role === 'admin';
  const sous = role === 'sous';
  const kind = admin ? 'a' : 'c';
  const canImport = admin || role === 'head';
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const state = {open: false, day: 'Sunday', time: '09:00', enabled: true, period: 'due', focus: '', returning: '', destination: ''};
  const find = (selector) => document.querySelector(selector);
  const pilot = () => window.LK_SUPPLIER_SALES_ENABLED === true;
  const panel = () => location.hash === (admin ? '#/admin' : '#/chef') && (sous || canImport);
  const arrow = '<i class="cu-arrow" aria-hidden="true"></i>';
  function job(name, title, detail, href, badge = '') {
    const body = '<span><strong>' + title + badge + '</strong><small>' + detail + '</small></span>' + arrow;
    const attrs = ' class="cu-row" data-cu="' + name + '"';
    return href ? '<a' + attrs + ' href="' + href + '">' + body + '</a>' : '<button type="button"' + attrs + '>' + body + '</button>';
  }
  function reminderSummary() {
    return state.enabled ? state.day + ' at ' + state.time + ' · Queensland time' : 'Off';
  }
  function form() {
    return '<details class="cu-reminder"><summary class="cu-subhead"><span><strong>My sales reminder</strong><small>' + reminderSummary() + '</small></span>' + arrow + '</summary>' +
      '<form class="cu-form"><label class="cu-check"><input name="enabled" type="checkbox"' + (state.enabled ? ' checked' : '') + '>Remind me each week</label>' +
      '<p>In the book, for you only. Times are in Queensland (UTC+10).</p>' +
      '<div class="cu-fields"><label>Day<select class="search" name="day"' + (state.enabled ? '' : ' disabled') + '>' + days.map(d => '<option' + (state.day === d ? ' selected' : '') + '>' + d + '</option>').join('') +
      '</select></label><label>Time (24-hour)<input class="search" name="time" inputmode="text" placeholder="09:00" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxlength="5" required' + (state.enabled ? '' : ' disabled') + ' value="' + state.time + '"></label></div>' +
      '<button class="btn dark" type="submit" disabled>Save reminder</button><output aria-live="polite"></output></form></details>';
  }
  function fold() {
    const enabled = pilot();
    const heading = enabled ? (admin ? 'Weekly sales, roster and catalogue' : sous ? 'Weekly sales status and your reminder' : 'Weekly sales and supplier catalogue') : (admin ? 'Roster and supplier catalogue' : 'Supplier catalogue');
    const status = {due: 'Due', received: 'Received', unknown: 'Status unavailable'}[state.period];
    const badge = state.period === 'due' ? '<b class="cu-state">' + status + '</b>' : '';
    const salesDetails = (state.period === 'due' ? '22–28 Nov · ' : status + ' · 22–28 Nov · ') + (sous ? 'Ask the head chef or admin to import. View the last report.' : 'Import a POS report (CSV or XLSX).');
    const group = document.createElement('details');
    group.className = 'cu-fold';
    group.open = state.open;
    group.innerHTML = '<summary class="cu-cover"><span><strong>File uploads</strong><small>' + heading + '</small></span>' + arrow + '</summary><div class="cu-jobs">' +
      (enabled ? job('sales', sous ? 'Check weekly sales' : 'Weekly sales report', salesDetails, '#/suppliers', badge) : '') +
      (admin ? job('roster', 'Weekly roster', 'Fill Today’s team from a Humanforce CSV.', '') : '') +
      (canImport ? job('catalogue', 'Supplier catalogue', 'Review a catalogue or template sequence (JSON).', '#/suppliers/manage') : '') +
      (enabled ? form() : '') +
      '<details class="cu-help"><summary>Other file types ' + arrow + '</summary>' +
      (admin ? '<p><b>Guide pages</b> · Admin › Kitchen › Guides › Add a guide</p>' : '') +
      '<p><b>Drawings</b> · Recipes &amp; drawings › Drawing studio › Add food</p></details></div>';
    group.addEventListener('toggle', () => { state.open = group.open; });
    return group;
  }
  function todayCue() {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'cu-cue';
    el.innerHTML = '<span><strong>Weekly sales due</strong><small>22–28 Nov · ' + (sous ? 'Check with the head chef or admin' : 'Open the report task') + '</small></span>' + arrow;
    el.addEventListener('click', () => openKitchen('sales'));
    return el;
  }
  function isDue() {
    return pilot() && state.enabled && state.period === 'due' && state.day === 'Sunday' && state.time <= '14:00';
  }
  function openKitchen(target) {
    state.open = true;
    state.focus = target;
    if (!find('.a-pane .c-tools, .a-pane .k-home')) {
      find('[data-p="' + kind + '-group"][data-g="kitchen"]')?.click();
      if (admin && !find('.a-pane .k-home')) find('[data-p="a-tab"][data-t="kitchen-home"]')?.click();
    }
    sync();
  }
  function sync() {
    if (state.destination && location.hash.startsWith('#/suppliers')) {
      const route = state.destination;
      const selector = route === 'catalogue' ? '[data-su="import"]' : sous ? '[data-su="sales-links"]' : '[data-su="sales-import"]:enabled';
      const task = find(selector);
      if (task) {
        state.destination = '';
        if (sous && route === 'sales' && task.getAttribute('aria-expanded') === 'false') task.click();
        const target = sous && route === 'sales' ? find('#su-sales-links') : task;
        target?.scrollIntoView({block:'nearest', behavior:'instant'});
        target?.focus({preventScroll:true});
      }
    }
    if (!panel()) return;
    const pane = find('.a-pane');
    if (!pane) return;
    if (pane.querySelector('.c-tools, .k-home') && (pilot() || canImport)) {
      let group = pane.querySelector('.cu-fold');
      if (!group) { group = fold(); pane.prepend(group); }
      if (state.returning && !state.focus) { state.focus = state.returning; state.returning = ''; }
      if (state.focus) {
        group.open = true;
        const target = state.focus === 'reminder' ? group.querySelector('.cu-subhead') : group.querySelector('[data-cu="' + state.focus + '"]') || group.querySelector('.cu-cover');
        if (state.focus === 'reminder') group.querySelector('.cu-reminder').open = true;
        state.focus = '';
        if (target) {
          target.scrollIntoView({block:'center', behavior:'instant'});
          target.focus({preventScroll:true});
        }
      }
    }
    const todayName = admin ? 'Inbox' : 'Dashboard';
    if (find('#rtitle')?.textContent === todayName) {
      if (isDue() && !pane.querySelector('.cu-cue')) pane.prepend(todayCue());
      if (!isDue()) pane.querySelector('.cu-cue')?.remove();
    }
    const list = find('#fd-list');
    const query = find('#fd-q')?.value.trim().toLowerCase();
    if (list && query && !list.querySelector('[data-cu-find]') && (pilot() || canImport)) {
      const search = ['file uploads', 'file imports', 'kitchen', canImport ? 'supplier catalogue json' : '', admin ? 'roster humanforce csv' : '', pilot() ? 'weekly sales reminder pos report' : ''].join(' ');
      if (query.split(/\s+/).every(word => search.includes(word))) {
        list.querySelector('.fd-none')?.remove();
        const result = document.createElement('button');
        result.type = 'button';
        result.className = 'sheet-o';
        result.dataset.cuFind = '';
        result.innerHTML = '<strong>File uploads</strong><span>Kitchen</span>';
        list.prepend(result);
        result.addEventListener('click', () => {
          find('#fd-sheet .sheet-x').click();
          requestAnimationFrame(() => openKitchen(query.includes('remind') ? 'reminder' : 'cover'));
        });
      }
    }
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.id === 'fd-q' && find('[data-cu-find]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      find('[data-cu-find]').click();
    }
  }, true);
  document.addEventListener('input', (event) => {
    const form = event.target.closest('.cu-form');
    if (form) {
      form.elements.day.disabled = form.elements.time.disabled = !form.elements.enabled.checked;
      form.querySelector('[type=submit]').disabled = form.elements.day.value === state.day && form.elements.time.value === state.time && form.elements.enabled.checked === state.enabled;
      form.querySelector('output').textContent = '';
    }
  });
  document.addEventListener('submit', (event) => {
    const f = event.target;
    if (!f.matches('.cu-form')) return;
    event.preventDefault();
    state.enabled = f.elements.enabled.checked;
    state.day = f.elements.day.value;
    state.time = f.elements.time.value;
    f.closest('.cu-reminder').querySelector('small').textContent = reminderSummary();
    f.querySelector('[type=submit]').disabled = true;
    f.querySelector('output').textContent = 'Updated for this preview.';
    sync();
  });
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-cu]');
    if (!link) return;
    if (link.dataset.cu === 'roster') {
      find('[data-p="a-group"][data-g="team"]')?.click();
      find('[data-p="a-tab"][data-t="plan"]')?.click();
      const chooser = find('[data-p="tm-roster-choose"]');
      chooser?.scrollIntoView({block:'center', behavior:'instant'});
      chooser?.focus({preventScroll:true});
    } else {
      state.returning = state.destination = link.dataset.cu;
      state.open = true;
    }
  });
  const observer = new MutationObserver(sync);
  observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter:['disabled']});
  // Synthetic state transitions allow due-only checks without writing a real record.
  window.cPreview = {
    setPeriod(period) {
      if (!['due', 'unknown', 'received'].includes(period)) throw Error('Unrecognised fixture status');
      state.period = period;
      find('.cu-fold')?.remove();
      sync();
    }
  };
  sync();
};
