/* Design B, "Safety first" (rethinks the flow): the dietary line leads wherever a function shows, once, above its
   name: the board, the card on #/fn, Home and the sheet. On the board it is said once on the function's first round,
   with each platter's allergens under its platters; later rounds of the same function say "Dietary needs: as 18:30".
   The counts are typed in a fold on the booking form (like Booking contact), with steppers. The run sheet opens with
   a Dietary needs box and puts each platter's allergens under it in the totals. */
(function () {
  window.FX_DRAW = function (view) {
    var FX = window.FX;
    FX.style(FX.BASE + '.fx-b-lead{margin:0 0 .4rem;padding:.45rem .6rem;border-left:4px solid currentColor;font-size:1.05rem;line-height:1.35}' +
      '.fn-svc-board .fx-b-lead{color:#fff;background:rgba(255,255,255,.08)}.fx-b-lead .fx-k{display:block;margin:0 0 .1rem}' +
      '.fx-b-same{font-size:.9rem;opacity:.85;margin:.3rem 0}.fx-b-algs{margin:.4rem 0 .2rem;padding:.4rem .6rem;border-top:1px solid #5b5850}' +
      '.fx-b-algs .fx-k{color:#e9e4da}.fn-svc-board .fx-b-algs .fx-alg{font-size:.9rem}' +
      '.fx-fold{border:2px solid #2b2a27;border-radius:12px;padding:.5rem .75rem;margin:0 0 .9rem}.fx-fold summary{min-height:44px;display:flex;align-items:center;justify-content:space-between;font-weight:700;cursor:pointer}' +
      '.fx-fold summary small{font-weight:400}.fx-pbox{border:3px solid #000;padding:.5rem .75rem;margin:.6rem 0}.fx-pbox h2{margin:0 0 .2rem}');
    var firstAt = {};
    FX.rows().forEach(function (r) {
      if (r.dataset.fx) return; r.dataset.fx = '1';
      var id = FX.idOf(r), box = r.querySelector('.fn-svc-diet'), notes = box ? box.querySelector('.fn-svc-dt').innerHTML : '', time = (r.querySelector('.fn-due') || {}).textContent;
      if (box) box.parentNode.removeChild(box);
      if (!firstAt[id]) {
        firstAt[id] = time;
        var lead = document.createElement('p'); lead.className = 'fx-b-lead';
        lead.innerHTML = '<span class="fx-k">Dietary needs</span>' + FX.dietOr(id, true) + (notes ? '. ' + notes : '');
        r.insertBefore(lead, r.firstChild);
        var al = document.createElement('div'); al.className = 'fx-b-algs';
        al.innerHTML = '<span class="fx-k">Allergens</span>' + FX.algList(id);
        var kinds = r.querySelector('.fn-svc-kinds, .fn-svc-what'); kinds.parentNode.insertBefore(al, kinds.nextSibling);
      } else {
        var s = document.createElement('p'); s.className = 'fx-b-same'; s.textContent = 'Dietary needs and allergens: as ' + firstAt[id] + '.';
        var k2 = r.querySelector('.fn-svc-kinds, .fn-svc-what'); k2.parentNode.insertBefore(s, k2.nextSibling);
      }
    });
    // the function's sheet: the dietary line first, then each platter's allergens after the rounds
    var sh = FX.sheet();
    if (sh && !sh.querySelector('.fx-b-lead')) {
      var id = FX.sheetId(), h = Array.prototype.find.call(sh.querySelectorAll('h3.fn-h'), function (x) { return /dietary/i.test(x.textContent); });
      var notes = h ? h.nextElementSibling.innerHTML : '';
      if (h) { h.parentNode.removeChild(h.nextElementSibling); h.parentNode.removeChild(h); }
      var lead = document.createElement('p'); lead.className = 'fx-b-lead';
      lead.innerHTML = '<span class="fx-k">Dietary needs</span>' + FX.dietOr(id, true) + (notes ? '. ' + notes : '');
      sh.insertBefore(lead, sh.firstChild);
      var al = document.createElement('section'); al.innerHTML = '<h3 class="fn-h">Allergens by platter</h3>' + FX.algList(id) + '<p class="fx-lab">' + FX.LABEL + '</p>';
      var whole = Array.prototype.find.call(sh.querySelectorAll('h3, h2'), function (x) { return /Whole function/.test(x.textContent); });
      if (whole) whole.parentNode.insertBefore(al, whole); else sh.appendChild(al);
    }
    // #/fn: the dietary line first on the card, above the name
    Array.prototype.forEach.call(document.querySelectorAll('.fn-card > a'), function (a) {
      if (a.querySelector('.fx-b-lead')) return;
      var id = (a.getAttribute('href') || '').split('/').pop(), n = a.querySelector('.fn-cnote'); if (n) n.parentNode.removeChild(n);
      var lead = document.createElement('span'); lead.className = 'fx-b-lead'; lead.style.display = 'block';
      lead.innerHTML = '<span class="fx-k">Dietary needs</span>' + FX.dietOr(id, true) + (id === 'jones' ? '. Two coeliac guests at table 4: keep their platter apart. One nut allergy, table 9.' : '');
      a.insertBefore(lead, a.querySelector('.fn-c1'));
    });
    // Home: the dietary line first under the heading
    var hu = document.querySelector('#fn-hm .fn-hu');
    if (hu && !hu.querySelector('.fx-b-lead')) {
      var lead2 = document.createElement('p'); lead2.className = 'fx-b-lead'; lead2.innerHTML = '<span class="fx-k">Dietary needs</span>' + FX.dietOr('smith', true);
      hu.insertBefore(lead2, hu.querySelector('.fn-hu-when'));
      var nrow = Array.prototype.find.call(hu.querySelectorAll('.fn-hu-facts dt'), function (x) { return x.textContent === 'Notes'; }); if (nrow) nrow.textContent = 'Notes';
    }
    // the booking form: a fold with steppers, its closed line says what was entered
    var ta = document.getElementById('fe-notes');
    if (ta && !document.querySelector('.fx-fold')) {
      var sec = ta.closest('section'), d = FX.DIET.jones || {}, f = document.createElement('details'); f.className = 'fx-fold'; f.open = true;
      f.innerHTML = '<summary><span>Dietary needs</span><small>' + FX.dietWords('jones', false) + '</small></summary>' + FX.NEEDS.map(function (n) {
        return '<div class="fx-step"><span>' + FX.esc(n[1].charAt(0).toUpperCase() + n[1].slice(1)) + '</span><span class="fx-sb"><button type="button" aria-label="One less">−</button><b>' + (d[n[0]] || '–') + '</b><button type="button" aria-label="One more">+</button></span></div>';
      }).join('') + '<p class="hint">A need nobody asked about stays "–": the kitchen sees "not entered".</p>';
      sec.parentNode.insertBefore(f, sec);
    }
    // the run sheet: a Dietary needs box at the top; allergens under each platter in the totals
    ['jones', 'club'].forEach(function (id) {
      var a = FX.paper(id); if (!a || a.querySelector('.fx-pbox')) return;
      var box = document.createElement('section'); box.className = 'fx-pbox';
      var n = a.querySelector('.fn-paper-notes .fn-paper-text');
      box.innerHTML = '<h2>Dietary needs</h2><p class="fn-paper-text">' + FX.dietOr(id, true) + '. ' + n.innerHTML + '</p>';
      n.closest('section').style.display = 'none';
      var first = a.querySelector('section'); first.parentNode.insertBefore(box, first);
      var tot = a.querySelector('.fn-paper-totals'), s = document.createElement('div');
      s.innerHTML = FX.algList(id) + '<p class="fx-lab">' + FX.LABEL + '</p>'; tot.appendChild(s);
      tot.querySelector('h2').textContent += ', and their allergens';
    });
  };
})();
