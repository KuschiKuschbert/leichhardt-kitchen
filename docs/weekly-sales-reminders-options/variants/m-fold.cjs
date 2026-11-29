// Injected into the signed-in synthetic app by m-render.cjs. Nothing in the app loads this file.
module.exports = function installMix(role) {
  const admin = role === 'admin';
  const sous = role === 'sous';
  const kind = admin ? 'a' : 'c';
  const canImport = admin || role === 'head';
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const state = {open: false, day: 'Sunday', time: '09:00', enabled: true, period: 'due', focus: '', returning: null, destination: '', handoffActive:false};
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
      '<p>Only you see this reminder when you open the book. Queensland time (UTC+10).</p>' +
      '<div class="cu-fields"><label>Day<select class="search" name="day"' + (state.enabled ? '' : ' disabled') + '>' + days.map(d => '<option' + (state.day === d ? ' selected' : '') + '>' + d + '</option>').join('') +
      '</select></label><label>Time (24-hour)<input class="search" name="time" inputmode="text" placeholder="09:00" pattern="([01][0-9]|2[0-3]):[0-5][0-9]" maxlength="5" required' + (state.enabled ? '' : ' disabled') + ' value="' + state.time + '"></label></div>' +
      '<button class="btn dark" type="submit" disabled>Save reminder</button><output aria-live="polite"></output></form></details>';
  }
  function catalogue() {
    const tasks = [];
    if (pilot()) tasks.push({id:'sales', name:sous ? 'Weekly sales handoff' : 'Weekly sales report', words:'import upload pos csv xlsx report weekly sales handoff', where:'Supplier order'});
    if (admin) tasks.push({id:'roster', name:'Weekly roster', words:'import upload humanforce csv team roster', where:'Today’s team'});
    if (canImport) tasks.push({id:'catalogue', name:'Supplier catalogue', words:'import upload supplier catalogue catalog json template', where:'Manage catalogue'});
    if (pilot()) tasks.push({id:'reminder', name:'My sales reminder', words:'upload schedule personal time settings weekly sales reminder', where:'Kitchen · File uploads'});
    return tasks;
  }
  function attach(heading) {
    const head = document.createElement('div');
    head.className = 'm-heading';
    heading.before(head);
    head.append(heading);
    head.insertAdjacentHTML('beforeend', '<button type="button" class="m-toggle" id="m-toggle" aria-controls="m-jobs" aria-expanded="' + state.open + '">File uploads <i aria-hidden="true"></i></button>');
    const group = document.createElement('section');
    group.id = 'm-jobs';
    group.className = 'cu-fold';
    group.setAttribute('aria-labelledby','m-toggle');
    group.hidden = !state.open;
    const status = {due:'Due',received:'Received',unknown:'Status unavailable'}[state.period];
    const badge = ' <b class="cu-state">' + status + '</b>';
    const details = {
      sales: '22–28 Nov · ' + (sous ? 'Give the POS export to the head chef or admin.' : 'Import the POS export (CSV or XLSX).'),
      roster: 'Fill Today’s team from a Humanforce CSV.',
      catalogue: 'Review a catalogue or template sequence (JSON).'
    };
    group.innerHTML = '<div class="cu-jobs">' + catalogue().map(task => task.id === 'reminder' ? form() : job(task.id,task.name,details[task.id],{sales:'#/suppliers',catalogue:'#/suppliers/manage'}[task.id],task.id === 'sales' ? badge : '')).join('') +
      '<details class="cu-help"><summary>Other file types ' + arrow + '</summary>' +
      (admin ? '<p><b>Guide pages</b> · Admin › Kitchen › Guides › Add a guide</p>' : '') +
      '<p><b>Drawings</b> · Recipes &amp; drawings › Drawing studio › Add food</p></details></div>';
    head.after(group);
  }
  function setOpen(open) {
    state.open = open;
    const group = find('#m-jobs');
    if (!group) return;
    group.hidden = !open;
    find('.m-toggle').setAttribute('aria-expanded', String(open));
  }
  function openKitchen(target) {
    state.open = true;
    state.focus = target;
    if (!find('.a-pane .c-tools, .a-pane .k-home')) {
      if (!find('[data-g="kitchen"][aria-current="page"]')) find('[data-p="' + kind + '-group"][data-g="kitchen"]')?.click();
      if (admin && !find('.a-pane .k-home')) find('[data-p="a-tab"][data-t="kitchen-home"]')?.click();
    }
    sync();
  }
  function todayCue() {
    const cue = document.createElement('a');
    cue.href = '#/suppliers';
    cue.className = 'cu-cue';
    cue.dataset.cu = 'sales';
    cue.innerHTML = '<span><strong>Weekly sales due</strong><small>22–28 Nov · ' + (sous ? 'View handoff' : 'Open the report task') + '</small></span>' + arrow;
    return cue;
  }
  function isDue() {
    return pilot() && state.enabled && state.period === 'due' && state.day === 'Sunday' && state.time <= '14:00';
  }
  function focusElement(el) {
    el.scrollIntoView({block:'center',behavior:'instant'});
    el.focus({preventScroll:true});
  }
  function syncFind() {
    const list = find('#fd-list'), query = find('#fd-q')?.value.trim().toLowerCase();
    if (!list || !query || list.querySelector('[data-m-find]')) return;
    const entries = catalogue();
    if (entries.length) entries.unshift({id:'fold',name:'File uploads',words:'file upload uploads import imports',where:admin ? 'Kitchen · Overview' : 'Kitchen'});
    const matches = entries.filter(task => query.split(/\s+/).every(word => (task.name.toLowerCase() + ' ' + task.words).includes(word)));
    if (!matches.length) return;
    list.querySelector('.fd-none')?.remove();
    list.insertAdjacentHTML('afterbegin', matches.map(task => '<button type="button" class="sheet-o" data-m-find="' + task.id + '"><strong>' + task.name + '</strong><span>' + task.where + '</span></button>').join(''));
  }
  function destination() {
    let target;
    if (state.destination === 'roster') target = find('[data-p="tm-roster-choose"]');
    else if (state.destination === 'catalogue') target = find('[data-su="import"]');
    else if (state.destination === 'sales') {
      if (sous) target = find('#m-handoff'); else target = find('[data-su="sales-import"]:enabled');
    }
    if (target) {
      state.destination = '';
      focusElement(target);
    }
  }
  function ensureHandoff() {
    if (!state.handoffActive || location.hash !== '#/suppliers') return;
    const context = find('.su-order-context');
    if (!context || find('#m-handoff')) return;
    context.insertAdjacentHTML('beforebegin', '<section class="m-handoff" id="m-handoff" tabindex="-1"><strong>Weekly sales handoff</strong><p>22–28 Nov · ' + ({due:'Due. Give the export to the head chef or admin to import.',received:'Received.',unknown:'Status unavailable.'}[state.period]) + '</p></section>');
    if (document.activeElement === document.body) focusElement(find('#m-handoff'));
  }
  function go(id,from) {
    if (id === 'fold' || id === 'reminder') { openKitchen(id); return; }
    state.returning = {id,from};
    state.destination = id;
    state.handoffActive = sous && id === 'sales';
    if (id === 'roster') {
      history.pushState({mRoster:true},'',location.href);
      find('[data-p="a-group"][data-g="team"]')?.click();
      find('[data-p="a-tab"][data-t="plan"]')?.click();
    } else location.hash = id === 'catalogue' ? '#/suppliers/manage' : '#/suppliers';
    destination();
  }
  function restore() {
    if (!panel() || !state.returning || !find('.a-groups')) return;
    const {id,from} = state.returning;
    state.returning = null;
    state.handoffActive = false;
    state.destination = '';
    if (from === 'due') {
      find('[data-p="' + kind + '-group"][data-g="today"]')?.click();
      if (admin) find('[data-p="a-tab"][data-t="inbox"]')?.click();
      sync();
      if (find('.cu-cue')) focusElement(find('.cu-cue'));
    } else if (from.query) {
      const trigger = [...document.querySelectorAll('.a-find')].find(el=>el.getClientRects().length);
      trigger?.click();
      const q = find('#fd-q');
      if (q) {
        q.value = from.query;
        q.dispatchEvent(new Event('input',{bubbles:true}));
        syncFind();
        find('[data-m-find="' + id + '"]')?.focus();
      }
    } else openKitchen(id);
  }
  function sync() {
    ensureHandoff();
    if (state.destination) destination();
    if (!panel()) return;
    const pane = find('.a-pane');
    if (!pane) return;
    const heading = pane.querySelector('.c-tools > h3, .k-home > h3');
    if (heading && !pane.querySelector('.m-heading') && (pilot() || canImport)) attach(heading);
    if (state.focus && pane.querySelector('#m-jobs')) {
      setOpen(true);
      const id = state.focus;
      state.focus = '';
      if (id === 'reminder') find('.cu-reminder').open = true;
      focusElement(id === 'reminder' ? find('.cu-subhead') : find('[data-cu="' + id + '"]') || find('.m-toggle'));
    }
    if (find('#rtitle')?.textContent === (admin ? 'Inbox' : 'Dashboard')) {
      if (isDue() && !pane.querySelector('.cu-cue')) pane.prepend(todayCue());
      if (!isDue()) pane.querySelector('.cu-cue')?.remove();
    }
    syncFind();
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.id === 'fd-q' && find('[data-m-find]')) {
      event.preventDefault(); event.stopImmediatePropagation(); find('[data-m-find]').click();
    }
  }, true);
  document.addEventListener('click', event => {
    const target = event.target.closest('[data-cu],[data-m-find],.m-toggle');
    if (!target) return;
    event.preventDefault();
    if (target.matches('.m-toggle')) { setOpen(!state.open); return; }
    if (target.matches('[data-m-find]')) {
      const query = find('#fd-q').value;
      find('#fd-sheet .sheet-x').click();
      setTimeout(() => go(target.dataset.mFind,{query}),240);
    } else go(target.dataset.cu, target.matches('.cu-cue') ? 'due' : 'group');
  });
  window.addEventListener('popstate',() => {
    if (panel() && state.returning) setTimeout(restore,220);
  });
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
  const observer = new MutationObserver(sync);
  observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter:['disabled']});
  // Synthetic state transitions allow due-only checks without writing a real record.
  window.mPreview = {
    setPeriod(period) {
      if (!['due', 'unknown', 'received'].includes(period)) throw Error('Unrecognised fixture status');
      state.period = period;
      const h = find('.m-heading');
      if (h) h.replaceWith(h.firstElementChild);
      find('#m-jobs')?.remove();
      sync();
    }
  };
  sync();
};
