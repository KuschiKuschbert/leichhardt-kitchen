/* Design A, "Beside the notes" (changes the least): the counts go where the dietary notes already are, on every round
   and trip (head chef, 26 Nov 2026), on the card's Notes line, Home's Notes and the paper. The counts are typed in a
   grid beside the notes on the booking form. Allergens stay off the phone's board: they show on the front of house
   screen, beside each function's first round, and on the run sheet. */
(function () {
  window.FX_DRAW = function (view) {
    var FX = window.FX;
    FX.style(FX.BASE + '.fx-a-diet .fn-svc-dt b{font-weight:800}' +
      '.fn-svc-row{position:relative}@media(min-width:1100px){.fn-svc-row{padding-right:46%!important;min-height:9rem}}.fx-a-side{position:absolute;right:16px;top:12px;width:42%;padding:.5rem .75rem;border-left:2px solid #5b5850}' +
      '.fx-a-side .fx-k{color:#e9e4da}');
    // the board: the dietary box on every round, counts first; a function with none says so
    FX.rows().forEach(function (r) {
      if (r.dataset.fx) return; r.dataset.fx = '1';
      var id = FX.idOf(r), box = r.querySelector('.fn-svc-diet');
      var words = FX.dietOr(id, true), notes = box ? box.querySelector('.fn-svc-dt').innerHTML : '';
      if (!box) { box = document.createElement('p'); box.className = 'fn-svc-diet'; var at = r.querySelector('.fn-next-sent'); r.insertBefore(box, at); }
      box.classList.add('fx-a-diet');
      box.innerHTML = '<span class="fn-svc-dl">Dietary needs</span><span class="fn-svc-dt">' + words + (notes ? '. ' + notes : '') + '</span>';
    });
    // the front of house screen: each platter's allergens once, beside the function's first round
    if (FX.wide()) FX.firstRows().forEach(function (r) {
      if (r.querySelector('.fx-a-side')) return;
      var s = document.createElement('div'); s.className = 'fx-a-side';
      s.innerHTML = '<span class="fx-k">Allergens</span>' + FX.algList(FX.idOf(r)) + '<p class="fx-lab">' + FX.LABEL + '</p>'; r.appendChild(s);
    });
    // the function's sheet: the notes heading becomes Dietary needs and notes, counts first
    var sh = FX.sheet();
    if (sh) {
      var id = FX.sheetId(), h = Array.prototype.find.call(sh.querySelectorAll('h3.fn-h'), function (x) { return /dietary/i.test(x.textContent); });
      if (h && !/needs/.test(h.textContent)) { h.textContent = 'Dietary needs and notes'; var p = h.nextElementSibling; p.innerHTML = FX.dietOr(id, true) + '. ' + p.innerHTML; }
    }
    // #/fn: the card's Notes line leads with the counts
    Array.prototype.forEach.call(document.querySelectorAll('.fn-card > a'), function (a) {
      if (a.dataset.fx) return; a.dataset.fx = '1';
      var id = (a.getAttribute('href') || '').split('/').pop(), n = a.querySelector('.fn-cnote');
      if (!n) { n = document.createElement('span'); n.className = 'fn-cnote'; n.innerHTML = '<span class="fn-cnote-l">Notes</span> '; a.appendChild(n); }
      var l = n.querySelector('.fn-cnote-l'); l.textContent = 'Dietary';
      var rest = n.innerHTML.replace(/^<span class="fn-cnote-l">Dietary<\/span>\s*/, '');
      n.innerHTML = '<span class="fn-cnote-l">Dietary</span> ' + FX.dietOr(id, true) + (rest ? '. ' + rest : '');
    });
    // Home: a Dietary row above Notes
    var dl = document.querySelector('#fn-hm .fn-hu-facts');
    if (dl && !dl.querySelector('.fx-a-row')) { var dv = document.createElement('div'); dv.className = 'fx-a-row'; dv.innerHTML = '<dt>Dietary</dt><dd>' + FX.dietOr('smith', true) + '</dd>'; dl.insertBefore(dv, dl.lastElementChild); }
    // the booking form: a grid of counts beside the notes, empty until typed
    var ta = document.getElementById('fe-notes');
    if (ta && !document.querySelector('.fx-num')) {
      var sec = ta.closest('section'), g = document.createElement('div');
      var d = FX.DIET.jones || {};
      g.innerHTML = '<span class="label">Dietary needs: how many guests</span><div class="fx-num">' + FX.NEEDS.map(function (n) {
        return '<label>' + FX.esc(n[1].charAt(0).toUpperCase() + n[1].slice(1)) + '<input inputmode="numeric" value="' + (d[n[0]] || '') + '" aria-label="' + FX.esc(n[1]) + '"></label>';
      }).join('') + '</div><p class="hint">Leave a need empty when nobody asked. Empty is "not entered", never "none".</p>';
      sec.insertBefore(g, sec.firstChild);
    }
    // the run sheet: counts first in the notes, and the allergens by platter after the totals
    ['jones', 'club'].forEach(function (id) {
      var a = FX.paper(id); if (!a || a.querySelector('.fx-p')) return;
      var n = a.querySelector('.fn-paper-notes .fn-paper-text'); n.innerHTML = '<b>Dietary needs:</b> ' + FX.dietOr(id, true) + '. ' + n.innerHTML;
      var s = document.createElement('section'); s.className = 'fn-paper-notes fx-p';
      s.innerHTML = '<h2>Allergens by platter</h2>' + FX.algList(id) + '<p class="fx-lab">' + FX.LABEL + '</p>';
      var tot = a.querySelector('.fn-paper-totals'); tot.parentNode.insertBefore(s, tot.nextSibling);
    });
  };
})();
