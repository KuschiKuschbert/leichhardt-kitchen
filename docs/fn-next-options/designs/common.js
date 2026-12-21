/* Functions further, round 2 (21 Dec 2026): what every design shares. A preview over the click-test stand-in, never the
   book. The dietary counts below are made up and stand in for the new `diet` field on a function (item 6): Club lunch
   has none entered. Allergens come from the book's own helpers (LK_APP.tags, missing, unchecked), as item 1 would. */
(function () {
  var DIET = {
    jones: { coeliac: 2, nut: 1, veg: 3 },
    smith: { gf: 4, veg: 6 },
    club: null
  };
  // the order they are said in: the ones that make a guest ill first
  var NEEDS = [['coeliac', 'coeliac', 1], ['nut', 'nut allergy', 1], ['gf', 'gluten free', 1], ['dairy', 'dairy free', 1], ['other', 'other allergy', 1], ['vegan', 'vegan', 0], ['veg', 'vegetarian', 0]];
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function idOf(el) { var b = el && el.querySelector('[data-id]'); return b ? b.getAttribute('data-id') : ''; }
  // "2 coeliac, 1 nut allergy, 3 vegetarian", the allergies in bold when loud; '' when none entered
  function dietWords(id, loud) {
    var d = DIET[id]; if (!d) return '';
    return NEEDS.filter(function (n) { return d[n[0]]; }).map(function (n) {
      var w = d[n[0]] + ' ' + n[1]; return loud && n[2] ? '<b>' + esc(w) + '</b>' : esc(w);
    }).join(', ');
  }
  function shortName(n) { return String(n).replace(/ Platter$/, ''); }
  // one platter's allergens in the book's four states, in words: contains; check the label (X?); incomplete; not checked yet
  function alg(rid, name, ingr) {
    var A = window.LK_APP, t = A ? A.tags(rid) : [], miss = A ? A.missing(rid) : [], unk = A ? A.unchecked(rid) : [];
    var has = t.filter(function (x) { return !/\?$/.test(x); }).map(function (x) { return x.toLowerCase(); });
    var may = t.filter(function (x) { return /\?$/.test(x); }).map(function (x) { return x.slice(0, -1).toLowerCase(); });
    var out = [];
    // the mix (ingr): never "no allergens found", which reads as free of them (the skeptic, round 2)
    if (ingr) { if (has.length) out.push('contains ' + has.join(', ')); }
    else out.push(has.length ? 'contains ' + has.join(', ') : 'no allergens found');
    if (may.length) out.push('check the label: ' + may.join(', '));
    if (miss.length) out.push('incomplete: ' + miss.join(', '));
    if (unk.length) out.push((ingr ? 'ingredients not checked yet: ' : 'not checked yet: ') + unk.join(', ').toLowerCase());
    if (ingr && !out.length) out.push(A && A.tags && !t.length && !miss.length && !unk.length ? 'nothing marked in the book: check the label' : 'check the label');
    return '<b>' + esc(shortName(name)) + '</b>: ' + esc(out.map(function (x, i) { return i ? x.charAt(0).toUpperCase() + x.slice(1) : x; }).join('. ')) + '.';
  }
  var LINES = {
    club: [['antipasto-platter', 'Antipasto Platter']],
    jones: [['antipasto-platter', 'Antipasto Platter'], ['pizza-platter', 'Pizza Platter'], ['seafood-platter', 'Seafood Platter']],
    smith: [['pizza-platter', 'Pizza Platter'], ['vege-platter', 'Vege Platter']]
  };
  // ingr (the mix, after round 2): "Ingredients not checked yet", so a ham or salami is never read as an allergen
  function algList(id, cls, ingr) {
    return '<ul class="fx-alg ' + (cls || '') + '">' + (LINES[id] || []).map(function (l) { return '<li>' + alg(l[0], l[1], ingr) + '</li>'; }).join('') + '</ul>';
  }
  var LABEL = 'Worked out from the ingredients. Check the supplier labels before answering a guest.';
  function style(css) { var s = document.getElementById('fx-style'); if (!s) { s = document.createElement('style'); s.id = 'fx-style'; document.head.appendChild(s); } s.textContent = css; }
  var BASE = '.fx-alg{list-style:none;margin:.35rem 0 0;padding:0;font-size:.95rem;line-height:1.4}.fx-alg li{margin:.15rem 0}' +
    '.fx-lab{font-size:.85rem;opacity:.85;margin:.3rem 0 0}.fx-ne{font-style:italic;opacity:.85}' +
    '.fn-svc-board .fx-alg,.fn-svc-board .fx-lab{color:#e9e4da}' +
    '.fx-k{display:inline-block;font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;font-weight:700;margin-right:.4rem}' +
    '.fx-num{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem .75rem;margin:.4rem 0 .8rem}' +
    '.fx-num label{display:flex;align-items:center;justify-content:space-between;gap:.5rem;font-size:1rem}' +
    '.fx-num input{width:4.2rem;min-height:44px;font-size:1.05rem;text-align:center;border:2px solid #2b2a27;border-radius:10px;background:#fff}' +
    '.fx-step{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding:.25rem 0;border-bottom:1px solid #e3ddd1}' +
    '.fx-step span{font-size:1rem}.fx-step .fx-sb{display:flex;align-items:center;gap:.35rem}' +
    '.fx-step button{min-width:44px;min-height:44px;border:2px solid #2b2a27;border-radius:10px;background:#fff;font-size:1.2rem;font-weight:700}' +
    '.fx-step b{min-width:2.2rem;text-align:center;font-size:1.1rem}';
  window.FX = { DIET: DIET, LINES: LINES, LABEL: LABEL, esc: esc, idOf: idOf, dietWords: dietWords, alg: alg, algList: algList, style: style, BASE: BASE, NEEDS: NEEDS,
    // the dietary words for a function: the counts, or "not entered" (never 0, never "none")
    dietOr: function (id, loud) { var w = dietWords(id, loud); return w || '<span class="fx-ne">not entered</span>'; },
    rows: function () { return Array.prototype.slice.call(document.querySelectorAll('.fn-svc-rows > li.fn-svc-row')); },
    firstRows: function () { var seen = {}; return FX.rows().filter(function (r) { var id = idOf(r); if (seen[id]) return false; seen[id] = true; return true; }); },
    sheet: function () { return document.querySelector('.fn-sheet .fn-sheet-body'); },
    sheetId: function () { var h = document.getElementById('fn-sh-h'); var t = h ? h.textContent : ''; return /jones/i.test(t) ? 'jones' : /club/i.test(t) ? 'club' : /smith/i.test(t) ? 'smith' : ''; },
    paper: function (id) { var n = { jones: 'Jones wedding', club: 'Club lunch', smith: 'Smith 60th' }[id]; return Array.prototype.find.call(document.querySelectorAll('#fn-print article'), function (a) { var h = a.querySelector('h1'); return h && h.textContent.trim() === n; }); },
    wide: function () { return innerWidth >= 1100; }
  };
})();
