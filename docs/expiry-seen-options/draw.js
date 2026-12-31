/* The two expiry check drawings, laid over the real Prep page in the click tests' kitchen. Preview only: nothing here is
   loaded by the book, and the buttons do nothing. The words, dates and tubs are made up. */
(() => {
  const css = document.createElement('style');
  css.textContent = `
  .xs-sub { display: block; font: 400 .82rem/1.25 var(--body); color: var(--muted); }
  .px-expiry > summary > b { min-width: 0; }
  .px-expiry > summary > span { white-space: nowrap; }
  .xs-quiet > summary > span { background: none !important; color: var(--ink) !important; padding: 0 !important; }
  .xs-sec { display: flex; justify-content: space-between; align-items: center; gap: .5rem; min-height: 30px; padding: .3rem .55rem 0; border-top: 1px solid var(--line);
    font: 700 .9375rem/1.2 var(--display); letter-spacing: .1em; text-transform: uppercase; color: var(--ink); }
  .xs-go { display: flex; width: 100%; min-height: 44px; align-items: center; gap: .5rem; padding: .3rem .55rem; border: 0; border-top: 1px solid var(--line); background: transparent;
    color: var(--ink); font: 400 .95rem/1.25 var(--body); text-align: left; cursor: pointer; }
  .xs-go b { font-weight: 650; font-size: 1.02rem; } .xs-go small { display: block; color: var(--muted); font-size: .82rem; }
  .xs-go .xs-r { margin-left: auto; text-align: right; flex-shrink: 0; } .xs-go .xs-r strong { display: block; font-size: .92rem; }
  .xs-go::after { content: ''; flex: none; width: .45em; height: .45em; border: solid currentColor; border-width: 1.5px 1.5px 0 0; transform: rotate(45deg); }
  .xs-go > span:first-child { flex: 1; }
  .xs-go.xs-labels { color: var(--muted); }
  .xs-foot { padding: .45rem .55rem; border-top: 1px solid var(--line); font-size: .88rem; line-height: 1.35; color: var(--ink); }
  .xs-foot + .xs-foot { border-top: 0; padding-top: 0; }
  .xs-link { display: inline-flex; align-items: center; min-height: 44px; padding: 0; border: 0; background: none; color: var(--small-ink); font: 600 .9rem/1.2 var(--body); text-decoration: underline; text-underline-offset: .15em; cursor: pointer; }
  .xs-foot .xs-link { display: flex; }
  .xs-hd { display: flex; align-items: center; gap: .5rem; min-height: 44px; padding: 0 .55rem; border-top: 1px solid var(--line); background: var(--beige); font: 650 .95rem/1.2 var(--body); }
  .xs-hd span { margin-left: auto; font-weight: 400; font-size: .84rem; color: var(--muted); }
  .xs-lab { padding: .5rem .55rem .6rem; border-top: 1px solid var(--line); }
  .xs-lab > p { margin: 0 0 .35rem; line-height: 1.25; } .xs-lab > p b { font-size: 1.02rem; } .xs-lab > p small { display: block; font-size: .82rem; color: var(--muted); }
  .xs-store { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border: 1.5px solid var(--ink); border-radius: var(--r-act); overflow: hidden; background: var(--paper); }
  .xs-store button { min-height: 48px; padding: .15rem .2rem; border: 0; border-left: 1.5px solid var(--ink); background: none; color: var(--ink); font: 600 .92rem/1.15 var(--body); cursor: pointer; }
  .xs-store button:first-child { border-left: 0; } .xs-store small { display: block; font-weight: 400; font-size: .8rem; }
  .xs-store [aria-pressed="true"] { background: var(--ink); color: #fff; }
  .xs-date { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: .4rem; margin-top: .4rem; }
  .xs-date button { min-height: 48px; border-radius: var(--r-act); border: 1.5px solid var(--ink); background: var(--paper); color: var(--ink); font: 650 .92rem/1.2 var(--body); cursor: pointer; }
  .xs-date .xs-save { border-color: var(--accent-ink); background: var(--accent-ink); color: #fff; }
  .xs-date button:disabled { border-color: var(--edge); background: var(--beige); color: var(--muted); opacity: 1; cursor: default; }
  .xs-store button:disabled { background: var(--beige); color: var(--muted); font-weight: 400; cursor: default; opacity: 1; }
  .xs-will { margin: .4rem 0 0; font-size: .95rem; }
  .xs-done { display: flex; align-items: center; gap: .5rem; min-height: 60px; } .xs-done > span { flex: 1; font-size: .92rem; line-height: 1.3; }
  .xs-done b { color: var(--done-ink); }
  .xs-un { min-height: 44px; min-width: 64px; border: 1.5px solid var(--ink); border-radius: var(--r-act); background: var(--paper); color: var(--ink); font: 650 .9rem var(--body); }
  .xs-find { width: 100%; box-sizing: border-box; }
  .xs-food { display: grid; margin: .3rem 0; } .xs-food .sheet-o { width: 100%; }
  .xs-food .sheet-o small, .xs-now small { font-size: .875rem; color: var(--muted); font-weight: 400; } .xs-food .sheet-o[aria-checked="true"] small { color: var(--bar-text); }
  .xs-food .sheet-o[aria-checked="true"] { padding-inline: 12px; }
  .xs-or { margin: .6rem 0 0; font: 700 .9rem/1.2 var(--display); letter-spacing: .08em; text-transform: uppercase; color: var(--ink); }
  .xs-note { margin: .4rem 0; font-size: .92rem; line-height: 1.4; }
  .xs-off { background: var(--beige) !important; border-color: var(--edge) !important; color: var(--muted) !important; }
  .xs-names .ps-catalogue-row { gap: 1rem; } .xs-names .ps-catalogue-row p { margin: .15rem 0 0; font-size: .92rem; color: var(--muted); }
  .xs-names h4 { margin: 1.1rem 0 0; font: 700 1.05rem/1.2 var(--display); letter-spacing: .06em; text-transform: uppercase; }
  .xs-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 2rem; } .xs-cols ul { margin: 0; padding: 0; }
  .xs-names .btn { min-height: 44px; }
  .xs-names > summary { display: flex; align-items: center; min-height: 48px; gap: .75rem; cursor: pointer; } .xs-names > summary span { margin-left: auto; color: var(--muted); font-size: .92rem; }
  .xs-bad b { color: var(--bad-ink); }
  .px-side-card .xs-go b, .px-side-card .xs-lab > p b { font-size: 1.2rem; } .px-side-card .xs-go small, .px-side-card .xs-lab > p small, .px-side-card .xs-foot, .px-side-card .xs-will, .px-side-card .xs-store small { font-size: 1rem; }
  .px-side-card .xs-go .xs-r strong, .px-side-card .xs-done > span { font-size: 1.05rem; }
  `;
  document.head.appendChild(css);
  const T = window.LK_TIME, base = T.now(), d = n => new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Brisbane', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(base + n * 86400000)).replace(',', '');
  const tubs = {   // worst first, sections with a tub past its date first
    Larder: { due: [['Potato salad', 'Made ' + d(-4), 'Past its date', 'Due ' + d(-1)], ['Garden salad', 'Made ' + d(-2), 'Due today', '']], labels: 9 },
    Pans: { due: [['Pumpkin soup', 'Made ' + d(-3), 'Past its date', 'Due ' + d(-1)], ['Cooked rice', 'Made ' + d(-2), 'Due today', '']], labels: 4 },
    Grill: { due: [['Raw chicken pieces', 'Made ' + d(-1), 'Due today', '']], labels: 2 }, Fryer: { due: [], labels: 1 }
  };
  const tubRow = t => `<button type="button" class="xs-go"><span><b>${t[0]}</b><small>${t[1]}</small></span><span class="xs-r"><strong>${t[2]}</strong>${t[3] ? `<small>${t[3]}</small>` : ''}</span></button>`;
  const untold = '<p class="xs-foot">3 foods ticked today have no expiry check: Aioli, Risotto base, Crumb schnitzels.<button type="button" class="xs-link">Set their food</button></p>';
  const again = (t, w) => `<p class="xs-foot">${t}<button type="button" class="xs-link">${w || 'Check again'}</button></p>`;
  function fold(o) {
    return `<details class="px-expiry ${o.cls || ''}"${o.open ? ' open' : ''}><summary><b>Expiry check<small class="xs-sub">${o.sub}</small></b><span>${o.count}</span></summary>${o.body || ''}</details>`;
  }
  const busy = open => fold({ open, cls: 'px-attention', sub: 'All · read 14:00', count: '2 past date · 3 due today',
    body: Object.entries(tubs).map(([s, v]) => `<div class="xs-sec">${s}</div>${v.due.map(tubRow).join('')}<button type="button" class="xs-go xs-labels"><span>${v.labels} ${v.labels === 1 ? 'label' : 'labels'} to finish${s === 'Larder' ? ', 1 from ' + d(-1) : ''}</span></button>`).join('') + untold + again('This list does not change by itself.') });
  const states = {
    busy: () => busy(false), open: () => busy(true),
    none: () => fold({ open: true, cls: 'xs-quiet', sub: 'All · read 14:00', count: 'None due, 16 need labels', body: '<p class="xs-foot">The next one is Mushroom soup, Pans, ' + d(2) + '.</p>' + '<button type="button" class="xs-go xs-labels"><span>16 labels to finish, by section</span></button>' + untold + again('This list does not change by itself.') }),
    failed: () => fold({ open: true, cls: 'px-read-error', sub: 'All sections', count: 'Could not load', body: again('The tubs could not be read, so nothing here says what is due. Each section\'s own check may still open.', 'Try again') }),
    signal: () => fold({ open: true, cls: 'px-attention', sub: 'No signal · read 11:20', count: '2 past date · 3 due today', body: '<p class="xs-foot">This is from 11:20, before the signal went. Tubs finished since then still show.</p>' + ['Larder', 'Pans', 'Grill'].map(k => `<div class="xs-sec">${k}</div>${tubs[k].due.map(tubRow).join('')}`).join('') + again('No signal to check with now.') }),
    part: () => fold({ open: true, cls: 'px-attention', sub: 'All · read 14:00', count: 'At least 9 past date', body: '<p class="xs-foot">Only the oldest 100 tubs are read so far. Tubs due today may be further down.<button type="button" class="xs-link">Read the rest</button></p>' + `<button type="button" class="xs-go"><span><b>7 tubs over a week past their date</b><small>Nobody has said Used up or Discarded</small></span></button><div class="xs-sec">Larder</div>${tubRow(tubs.Larder.due[0])}<div class="xs-sec">Pans</div>${tubRow(tubs.Pans.due[0])}` })
  };
  const no = 'not allowed';
  // one label row. pick: the storage tapped; st: what the chart allows for fridge, vacuum pack and freezer
  function label(name, who, food, st, o) {
    o = o || {};
    if (o.saved) return `<div class="xs-lab xs-done"><span><b>Saved ✓</b> ${name}: ${o.saved}</span><button type="button" class="xs-un">Undo</button></div>`;
    const b = ['Fridge', 'Vacuum packed', 'Freezer'].map((n, i) => `<button type="button" aria-pressed="${o.pick === i}"${st[i] === no ? ' disabled' : ''}>${n}<small>${st[i]}</small></button>`).join('');
    return `<div class="xs-lab"><p><b>${name}</b><small>${who} · ${food}</small></p><div class="xs-store" role="group" aria-label="Where is ${name}?">${b}</div>` +
      (o.will ? `<p class="xs-will">${o.will}</p>` : '') + `<div class="xs-date"><button type="button" class="${o.pick != null ? 'xs-save' : ''}"${o.pick == null ? ' disabled' : ''}>${o.pack ? 'Write the packet date' : 'Made ' + (o.day || 'today') + ', save'}</button><button type="button"${o.pick == null ? ' disabled' : ''}>Another day</button></div></div>`;
  }
  // one form open at a time; the next one opens by itself after a save, so a tub stays two taps
  const shut = (n, who) => `<button type="button" class="xs-go"><span><b>${n}</b><small>${who}</small></span></button>`;
  const first = () => label('Side salad', '', '', [], { saved: 'fridge, made ' + d(-1) + '. Use by ' + d(1) + '.' });
  const rest = () => shut('Pasta salad', 'Ticked 11:46 by Ann') + shut('Cucumber batons', 'Ticked 11:52 by Ann') + shut('Bucket mayo', 'Ticked 12:05 by Ann') + again('4 more labels.', 'Show them');
  const onion = will => label('Diced onion', 'Ticked 11:41 by Bo', 'Cut fruit and vegetables', ['5 days', '10 days', no], { pick: 0, will: 'Fridge, made today: use by <b>' + d(4) + '</b>.' });
  const labels = () => first() + onion() + rest();
  const trouble = () => '<div class="xs-lab xs-done"><span><b style="color:var(--ink)">Saving</b> Side salad: fridge, made ' + d(-1) + '. Not on the record yet.</span></div>' +
    '<div class="xs-lab xs-done xs-bad"><span><b>Not saved</b> Diced onion: fridge, made today. No signal.</span><button type="button" class="xs-un" style="padding:0 .6rem">Try again</button></div>' + rest();
  // Only if the head chef says a food has a usual storage: one button states both facts. Not decided, so drawn apart
  const quick = (n, who, say, day) => `<div class="xs-lab"><p><b>${n}</b><small>${who}</small></p><div class="xs-date"><button type="button" class="xs-save">${say}</button><button type="button">Not right</button></div></div>`;
  const question = () => [first(), quick('Diced onion', 'Ticked 11:41 by Bo', 'Fridge, made today, save'), quick('Pasta salad', 'Ticked 11:46 by Ann', 'Fridge, made today, save'), quick('Cucumber batons', 'Ticked 11:52 by Ann', 'Fridge, made today, save')].join('') + again('5 more labels.', 'Show them');
  const section = (open, withLabels, tub) => fold({ open, cls: 'px-attention', sub: 'Larder', count: '1 past date · 1 due today',
    body: (tub ? '<button type="button" class="xs-link" style="margin-left:.55rem">‹ Back to every section</button>' : '') + (tub ? tub + tubRow(tubs.Larder.due[1]) : tubs.Larder.due.map(tubRow).join('')) +
      (withLabels ? `<div class="xs-hd">▾ Labels to finish (${withLabels === 7 ? 9 : 8})<span>oldest first, after the rush</span></div>${withLabels === 8 ? question() : withLabels === 7 ? trouble() : labels()}` : `<div class="xs-hd">▸ Labels to finish (9)<span>oldest first, after the rush</span></div>`) });
  function place(html) {
    document.querySelectorAll('.xs-put').forEach(e => e.remove());
    document.querySelectorAll('.px-line, .px-side-card').forEach(e => e.remove());
    const wide = innerWidth >= 900, el = document.createElement(wide ? 'section' : 'ul');
    el.className = 'xs-put ' + (wide ? 'px-side-card' : 'nb-rows');
    el.innerHTML = wide ? '<ul class="px-side-list"><li class="px-line">' + html + '</li></ul>' : '<li class="px-line">' + html + '</li>';
    const at = wide ? document.querySelector('.nb-side .nb-quick, .nb-side .nb-history') : document.querySelector('.nb-hd');
    at.parentNode.insertBefore(el, at);
  }
  // the line's own ⋯ sheet, opened by the real button; the drawing changes its inside, as Change amount does
  const chartFood = ['Prepared coleslaw, potato or pasta salad', 'Fridge 4 days. Do not vacuum pack. Do not freeze.'];
  const opt = (t, s, on) => `<button type="button" class="sheet-o" role="radio" aria-checked="${!!on}"><strong>${t}</strong><small>${s}</small></button>`;
  const others = on => '<p class="xs-or">Or</p>' + opt('Food, no chart date', 'The chart has no row for it, so the book keeps no date. Date the tub by hand.', on === 1) + opt('Not food', 'Set up, cleaning and other jobs. The book stops asking.', on === 2);
  const foot = (off, w) => `<div class="btn-row"><button type="button" class="btn dark${off ? ' xs-off' : ''}"${off ? ' disabled' : ''}>${w || 'Save for Larder'}</button><button type="button" class="btn sheet-x">Cancel</button></div>`;
  const sheets = {
    line: sh => { const f = sh.querySelector('[data-lm="label-batch"]') || sh.querySelector('.lm-fix:last-of-type');
      f.insertAdjacentHTML('afterend', '<button type="button" class="sheet-o"><strong>Set its food for the expiry check</strong><small>Not set. A tick on Slaw starts no check.</small></button>'); },
    choose: sh => { sh.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div><h3 id="lm-h">Which food is Slaw?</h3><p class="lm-who">Larder. From the next tick on, "Slaw" starts an expiry check.</p>' +
      '<label class="label" for="xs-f">Find it on the food chart</label><input id="xs-f" class="nb-in xs-find" value="slaw"><div class="xs-food" role="radiogroup" aria-label="Food">' + opt(...chartFood, true) + others() + '</div>' + foot(); },
    gravy: sh => { sh.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div><h3 id="lm-h">Which gravy is it?</h3><p class="lm-who">Pans. The food chart has two, with different dates. The book will not guess.</p><div class="xs-food" role="radiogroup" aria-label="Food">' +
      opt('Stock-based gravy and steak sauces', 'Fridge 3 days. Vacuum packed 6 days. Freezer 4 months.') + opt('Powdered gravy and steak sauces', 'Fridge or vacuum packed: go by the best-before on the packet. Do not freeze.') + others() + '</div><button type="button" class="xs-link">Neither. Look through the whole chart</button>' + foot(true, 'Choose one first'); },
    change: sh => { sh.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div><h3 id="lm-h">Slaw, Larder</h3><p class="lm-who">Set by Alex, ' + d(0) + ' 14:02</p><div class="xs-food"><div class="sheet-o xs-now"><strong>' + chartFood[0] + '</strong><small>' + chartFood[1] + '</small></div></div>' +
      '<p class="xs-note">A change counts from the next tick. Tubs already ticked keep the food and dates on their label.</p>' + '<button type="button" class="sheet-o"><strong>Choose another food</strong></button><button type="button" class="sheet-o"><strong>Stop checking Slaw</strong><small>A tick starts no check until its food is set again.</small></button><button type="button" class="btn sheet-x">Cancel</button>'; }
  };
  function names() {
    const row = (n, s, b, dark) => `<li class="ps-catalogue-row"><div><strong>${n}</strong><p>${s}</p></div><button type="button" class="btn${dark ? ' dark' : ''}">${b}</button></li>`;
    return '<details class="set-block xs-names" open><summary><h3 class="a-ch-h">Names for the expiry check</h3><span>5 to set</span></summary><p class="hint">Say once which food on the chart a prep name is. From then on a tick starts its check, in that section, for that exact wording.</p><div class="xs-cols"><div>' +
      '<h4>No food set (4)</h4><p class="hint">From today\'s prep list.</p><ul>' + row('Aioli', 'Larder · ticked 13:00', 'Set food') + row('Risotto base', 'Pans · ticked 13:00', 'Set food') + row('Crumb schnitzels', 'Fryer · ticked 13:00', 'Set food') + row('Set up bench', 'Fryer · open', 'Set food') + '</ul>' +
      '<h4>Two foods share the name (1)</h4><ul>' + row('Gravy', 'Pans · stock-based or powdered', 'Choose which') + '</ul></div><div>' +
      '<h4>Set (4)</h4><p class="hint">What the kitchen calls it, and its food on the chart.</p><ul>' + row('Slaw', 'Larder · Prepared coleslaw, potato or pasta salad<br>Alex, ' + d(0), 'Change') + row('Diced onion', 'Larder · Cut or processed fruit and vegetables<br>Alex, ' + d(0), 'Change') + row('Mushroom sauce', 'Pans · Cream-based sauces<br>Alex, ' + d(-1), 'Change') + row('Calamari dust', 'Fryer · Food, no chart date<br>Alex, ' + d(-1), 'Change') + '</ul></div></div></details>';
  }
  window.xs = { state: k => place(states[k]()), section: (open, n, tub) => place(section(open, n, tub)), sheet: k => sheets[k](document.querySelector('#lm-sheet .sheet')), names };
})();
