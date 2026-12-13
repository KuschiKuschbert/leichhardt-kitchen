/* Front of house pilot, council round 2 (13 Dec 2026, docs/foh-side-options/brief.md). Shared synthetic day for the
   three designs: a preview laid over the book's own frame on the click-test stand-in, never the live book. Sunday
   13 December 2026. Every job here is a made-up example, not the venue's procedure. */
window.FOH = {
  TICK: '<svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true"><path d="M5 14 L11 20 L22 5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  BOX: '<svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true"><rect x="2.5" y="2.5" width="21" height="21" rx="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  day: 'Sun 13 Dec',
  open: [
    ['Turn on the glass washer', 'Glasses and ice'], ['Unstack the bar stools', 'Bar floor'], ['Count the till float', 'Till'],
    ['Restock the glass washer chemical and check the rinse aid level', 'Glasses and ice'], ['Cut lemons and limes', 'Glasses and ice'],
    ['Fill the ice well', 'Glasses and ice'], ['Check the beer lines and pour off the first glass of each tap', 'Fridges and taps'],
    ['Stock the bar fridges from the cool room', 'Fridges and taps'], ['Wipe down the bar top', 'Bar floor'], ['Put out the drip mats', 'Bar floor'],
    ['Turn on the TVs and the music', 'Till'], ['Check the toilets are stocked', 'Bar floor'], ['Stock straws, napkins and coasters', 'Till'],
    ['Unlock the front doors', 'Till']],
  close: [
    ['Pull the beer taps and soak the nozzles', 'Fridges and taps'], ['Empty and clean the ice well', 'Glasses and ice'], ['Run the last glass washer load', 'Glasses and ice'],
    ['Drain and clean the glass washer', 'Glasses and ice'], ['Restock the bar fridges for tomorrow', 'Fridges and taps'], ['Wipe and cover the fruit', 'Glasses and ice'],
    ['Clean the drip trays', 'Fridges and taps'], ['Wipe down the bar top and the back bar', 'Bar floor'], ['Stack the bar stools', 'Bar floor'],
    ['Sweep and mop behind the bar', 'Bar floor'], ['Empty the bins and take out the glass recycling', 'Bar floor'], ['Count and bag the till', 'Till'],
    ['Print the end of day report', 'Till'], ['Turn off the TVs and the music', 'Till'], ['Check the toilets', 'Bar floor'],
    ['Lock the cool room', 'Fridges and taps'], ['Turn off the lights behind the bar', 'Bar floor'], ['Lock the front doors', 'Till']],
  doneOpen: 6,
  others: [['Floor', 9, 6, 12], ['Beer garden', 7, 2, 10], ['Gaming', 5, 0, 6]],
  todo: [
    ['Order new bar stools', 'Late, was due Fri 11 Dec', 'late'], ['Book the glass washer service', 'Due today', 'today'], ['Call the band about Saturday\'s start time', 'Due today', 'today'],
    ['Check next week\'s roster', '', ''], ['Get a quote for the beer garden umbrellas', '', ''], ['Reprint the drinks list', '', ''],
    ['Ask the owner about the Christmas hours sign', '', ''], ['Train the new starter on the till', '', ''], ['Replace the gaming room light', '', '']],
  el: function (html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
  css: function (s) { var st = document.createElement('style'); st.textContent = s; document.head.appendChild(st); },
  esc: function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
  row: function (text, meta, done, extra) {
    var F = window.FOH;
    return '<li class="nb-row' + (done ? ' is-done' : '') + '"><button type="button" class="nb-box" aria-pressed="' + !!done + '" aria-label="' + (done ? 'Done: ' : 'Mark done: ') + F.esc(text) + '">' + (done ? F.TICK : F.BOX) + '</button>' +
      '<span class="nb-main"><span class="nb-t">' + F.esc(text) + '</span><span class="nb-meta">' + F.esc(meta || '') + '</span></span>' + (extra || '') + '</li>';
  },
  /* The Manager to-do as its own page (the Chef to-do in front of house words), used by A and B */
  todoPage: function (root) {
    var F = window.FOH;
    root.appendChild(F.el('<section class="todo-page"><div class="nb-page"><div class="nb-ph"><div><h2 class="nb-title" id="rtitle">Manager to-do</h2><span class="nb-date">Shared by the venue manager and the assistant managers</span></div><span class="nb-prog">9 open</span></div>' +
      '<div class="foh-add"><input placeholder="Add a job for the managers" aria-label="Add a job"><button class="btn dark" type="button">Add</button></div>' +
      '<div class="foh-chips"><button class="foh-chip" aria-pressed="true">Open</button><button class="foh-chip" aria-pressed="false">Mine</button><button class="foh-chip" aria-pressed="false">Done</button></div>' +
      '<ul class="nb-rows">' + F.todo.map(function (t) { return F.row(t[0], t[1] ? t[1] + ' · added by Jo' : 'Added by Jo, Thu', false).replace('<span class="nb-meta">' + F.esc(t[1]), '<span class="nb-meta' + (t[2] === 'late' ? ' foh-late' : '') + '">' + F.esc(t[1])); }).join('') + '</ul></div></section>'));
  },
  /* The FOH copy's frame: its own name in the top bar, no kitchen bands or chips, and three tabs. */
  frame: function (section, tabs, active) {
    var v = document.querySelector('.rb-venue'), t = document.querySelector('.rb-text');
    if (v) v.textContent = 'Front of house'; if (t) t.textContent = section ? 'Front of house · ' + section : 'Front of house';
    ['#fn-band', '#cut-band', '.cooling-slot', '.tm-slot', '.nbell', '.pnav'].forEach(function (s) { var e = document.querySelector(s); if (e) e.remove(); });
    var bar = document.querySelector('.tabbar');
    if (bar) {
      var icons = [].slice.call(bar.querySelectorAll('a svg')).map(function (s) { return s.outerHTML; });
      bar.innerHTML = tabs.map(function (n, i) { return '<a href="#/"' + (i === active ? ' aria-current="page"' : '') + '>' + (icons[[5, 1, 4][i]] || icons[0]) + '<span>' + n + '</span></a>'; }).join('');
    }
    var root = document.getElementById('prep-root'); root.innerHTML = ''; window.scrollTo(0, 0); return root;
  }
};
window.FOH.css(
  '.foh-chips{display:flex;gap:.5rem;flex-wrap:wrap;margin:.6rem 0 .2rem}' +
  '.foh-chip{min-height:44px;padding:0 1rem;border-radius:999px;border:1.5px solid var(--surface-work-edge);background:var(--surface-paper);font:700 .95rem var(--body);color:var(--ink)}' +
  '.foh-chip[aria-pressed="true"]{background:var(--ink);color:#fff;border-color:var(--ink)}' +
  '.foh-who{margin:.35rem 0 .2rem;font:400 .875rem/1.4 var(--body);color:var(--muted)}' +
  '.foh-who b{color:var(--ink)}' +
  '.foh-ex{display:inline-block;margin-left:.35rem;padding:0 .4rem;border:1px dashed var(--muted);border-radius:999px;font:600 .72rem/1.5 var(--body);color:var(--muted);vertical-align:.3em}' +
  '.foh-x{flex:0 0 auto;min-height:44px;padding:0 .4rem;border:0;background:none;font:600 .8125rem var(--body);color:var(--accent-ink);text-decoration:underline}' +
  '.foh-other{list-style:none;margin:.4rem 0 0;padding:0}' +
  '.foh-other li{display:flex;justify-content:space-between;align-items:center;min-height:48px;border-bottom:1px solid var(--rule);font:600 1rem var(--body)}' +
  '.foh-other li span{font-weight:400;color:var(--muted)}' +
  '.foh-add{display:flex;gap:.5rem;align-items:center;margin:.6rem 0}' +
  '.foh-add input{flex:1 1 auto;min-width:0;min-height:44px;padding:0 .7rem;border:1.5px solid var(--edge);border-radius:8px;font:400 1rem var(--body)}' +
  '.foh-tag{font:700 .72rem/1.5 var(--body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}' +
  '.foh-late{color:var(--bad-ink);font-weight:700}' +
  '.foh-card{margin:.75rem 0;padding:.8rem 1rem;border:1.5px solid var(--surface-work-edge);border-radius:10px;background:var(--surface-paper);box-shadow:var(--lift-raised)}' +
  '.foh-card h3{margin:0 0 .3rem;font:700 1.05rem var(--body)}' +
  '.foh-card p{margin:.2rem 0;font:400 .95rem/1.4 var(--body)}' +
  '@media(min-width:1000px){.foh-two{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:1.2rem;align-items:start}}');
