// The service day ends at the existing 04:00 PIN boundary. The guide holds navigation only.
// Jobs, entries, attribution, drafts and confirmed saves belong to their respective books.
(function () {
  'use strict';
  var P = window.LK_PREP,
    T = window.LK_TIME;
  var keys = ['pack', 'clean', 'waste', 'prep', 'orders'];
  var names = ['Pack down', 'Cleaning', 'Wastage', 'Tomorrow’s prep', 'Order requests'];
  var paths = ['cleaning', 'prep', 'waste', 'orders'];
  var context,
    scope = '',
    actor = '',
    step = 0,
    active = false,
    released = false,
    trip = '',
    previous = '';
  var loadCleaning,
    reviews,
    clean,
    problem = '',
    pending = false,
    picker = false,
    saving = false;
  var savedTrip = null,
    pendingHash = '',
    checkTimer,
    checkAgain = false;
  var generation = 0,
    reading = null,
    readingFull = false,
    mountedGuide = false,
    timer,
    tripTimer,
    tripAt = 0,
    syncTimer;
  function esc(x) {
    return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function button(key, label, extra) {
    return (
      '<button type="button" class="btn" data-night-action="' +
      key +
      '" ' +
      (extra || '') +
      '>' +
      esc(label) +
      '</button>'
    );
  }
  function read(key) {
    try {
      return sessionStorage.getItem('lk.close.' + key) || '';
    } catch (_) {
      return '';
    }
  }
  function save(key, value) {
    try {
      sessionStorage.setItem('lk.close.' + key, value);
    } catch (_) {}
  }
  function busy() {
    return (
      P.nightBusy() ||
      [window.LK_FE, window.LK_MG, window.LK_SUP, window.LK_CLEANING, window.LK_DELIVERY].some(function (m) {
        return (
          m &&
          ['unsaved', 'dirty', 'busy'].some(function (key) {
            return typeof m[key] === 'function' && m[key]();
          })
        );
      }) ||
      (document.activeElement &&
        document.activeElement.matches('textarea,input:not([type=button]),[contenteditable=true]'))
    );
  }
  function derive() {
    var c = P && P.nightContext && P.nightContext();
    if (!c) return null;
    var ms = T.now();
    c.day = T.day(ms - 4 * 3600000);
    c.calendar = T.day(ms);
    var d = c.time.split(':').map(Number),
      minutes = d[0] * 60 + d[1];
    c.boundary = T.at(c.day, 1680);
    c.end = c.time ? T.at(c.day, minutes + (minutes < 240 ? 1440 : 0)) : 0;
    c.due = !!c.end && ms >= c.end;
    if (!c.section) c.section = read(c.venue + '|' + c.day + '|' + c.person + '|section');
    if (
      !c.sections.some(function (sec) {
        return sec.id === c.section;
      })
    )
      c.section = '';
    return c;
  }
  function same(epoch) {
    var c = derive();
    return (
      generation === epoch &&
      c &&
      context &&
      c.day === context.day &&
      c.calendar === context.calendar &&
      c.person === context.person &&
      c.section === context.section &&
      c.venue === context.venue
    );
  }
  function updateContext() {
    var c = derive(),
      next = c ? [c.venue, c.day, c.section, c.shared ? 'station' : c.person].join('|') : '';
    if (next !== scope || (c ? c.person : '') !== actor) {
      if (P.nightCloseOff()) {
        if (active) save(scope, '');
        if (trip) P.nightBooks.leave(true);
        P.nightBooks.watch(false);
      }
      clearTimeout(checkTimer);
      checkAgain = false;
      generation++;
      reading = null;
      saving = false;
      reviews = clean = null;
      problem = '';
      picker = false;
      trip = '';
      clearTimeout(tripTimer);
      savedTrip = null;
      scope = next;
      actor = c ? c.person : '';
      step = Number(read(scope + '|' + actor + '|step')) || 0;
      if (step < 0 || step > 4) step = 0;
      active = !!c && read(scope) === 'active';
      released = !!c && read(scope) === 'finished';
      previous = '';
      pending = false;
      if (released) setTimeout(changed, 0);
    }
    if (c && context && c.calendar !== context.calendar) {
      generation++;
      reading = null;
      reviews = clean = null;
      saving = false;
    }
    context = c;
    clearTimeout(timer);
    if (c) {
      var nextCheck = c.calendar === c.day ? T.at(c.day, 1440) : c.boundary;
      if (c.end && !c.due) nextCheck = Math.min(nextCheck, c.end);
      timer = setTimeout(sync, Math.max(1, nextCheck - T.now() + 10));
    }
  }
  function guide() {
    return location.hash === '#/night-close';
  }
  function go() {
    if (!guide()) location.replace('#/night-close');
    else repaint();
  }
  function start() {
    if (!context) return;
    previous = location.hash || '#/';
    save('open-day', context.day);
    active = true;
    released = false;
    pending = false;
    save(scope, 'active');
    go();
  }
  function menuLabel() {
    if (!context || guide() || trip || pending) return '';
    if (released) return 'View section close';
    return active ? 'Resume pack down' : 'Night close';
  }
  function cue() {
    var el = document.querySelector('#night-cue');
    var invited = context && context.due && !active && !released && !read(scope + '|later');
    if (!context || guide() || trip || (!pending && !invited)) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('aside');
      el.id = 'night-cue';
      el.className = 'nc-cue';
      var main = document.querySelector('#main') || document.querySelector('#app');
      if (main) main.prepend(el);
    }
    var html = pending
      ? 'Pack down is ready when this entry is finished. ' + button('hold', 'Keep draft and start')
      : button('start', 'Start pack down') + (context.shared ? '' : button('later', 'Still serving'));
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  function guard(route) {
    var back = previous;
    updateContext();
    if (!context) {
      if (route === 'night-close' && P.nightCloseOff()) {
        var cleaning = window.LK_CLEANING;
        location.replace(cleaning && cleaning.dirty() ? '#/cleaning' : back && back !== '#/night-close' ? back : '#/');
        return true;
      }
      return false;
    }
    if (route === 'night-close' && read('open-day') && read('open-day') !== context.day) {
      save('open-day', '');
      location.replace('#/');
      return true;
    }
    if (trip && route !== trip) {
      trip = '';
      clearTimeout(tripTimer);
      P.nightBooks.leave();
      reviews = clean = null;
    }
    if (context.shared && !released && !active && context.due && route !== 'night-close') {
      if (busy() && (!pending || pendingHash === location.hash)) {
        pending = true;
        pendingHash = location.hash;
        return false;
      }
      start();
      return true;
    }
    if (active && context.shared && route !== 'night-close' && route !== trip) {
      go();
      return true;
    }
    return false;
  }
  function sync() {
    var prior = generation,
      wasStation = restricted() || !!trip;
    if (guard(location.hash.slice(2).split('/')[0])) return;
    if ((guide() || wasStation) && generation !== prior) {
      window.dispatchEvent(new Event('lk-night-render'));
      return;
    }
    cue();
  }
  // Current-book listeners already receive accepted changes. Recheck only a released
  // station or an open guide, on those changes and when a cook wakes the book.
  var changedBooks = new Set();
  function changed(book) {
    if (!context || !context.section || !loadCleaning || !((released && context.shared) || (active && guide())))
      return;
    if (typeof book === 'string') changedBooks.add(book);
    else if (book !== null) changedBooks.add('all');
    clearTimeout(checkTimer);
    checkTimer = setTimeout(function () {
      if (reading) {
        if (!checkAgain) {
          checkAgain = true;
          reading.finally(function () {
            checkAgain = false;
            changed(null);
          });
        }
        return;
      }
      var epoch = generation;
      var affected = Array.from(changedBooks);
      changedBooks.clear();
      refresh(!reviews || !clean || affected.includes('all') ? null : affected).then(function (ok) {
        if (!same(epoch) || !released || !context.shared) return;
        if (!ok || context.calendar !== context.day) return;
        var reopenedJob =
          clean &&
          ['pack', 'clean'].some(function (k) {
            return clean[k].total > 0 && !clean[k].checked;
          });
        var reopenedList =
          reviews &&
          keys.slice(2).some(function (k) {
            return reviews[k] && reviews[k].revision && !reviews[k].reviewed;
          });
        if (reopenedJob || reopenedList) {
          released = false;
          save(scope, '');
          sync();
        }
      });
    }, 250);
  }
  function soon() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(sync, 0);
  }
  function restricted() {
    return !!(context && context.shared && active);
  }
  function tripBar() {
    return trip ? '<aside class="nc-return">' + button('return', 'Return to pack down') + '</aside>' : '';
  }
  function returnTrip() {
    if (P.unsent()) {
      P.toast('Waiting for your entry to be sent.');
      return;
    }
    trip = '';
    savedTrip = null;
    clearTimeout(tripTimer);
    P.nightBooks.leave();
    reviews = clean = null;
    go();
  }
  function armTrip() {
    clearTimeout(tripTimer);
    if (!trip) return;
    tripAt = T.now();
    tripTimer = setTimeout(function () {
      if (trip && !busy() && T.now() - tripAt >= 120000) returnTrip();
    }, 120010);
  }
  function openBook(book, add) {
    if (!paths.includes(book) || !context || !context.section) return;
    var epoch = generation;
    savedTrip = null;
    trip = book;
    picker = false;
    armTrip();
    if (add)
      P.nightBooks
        .open(book, context.day, context.section)
        .then(function (message) {
          if (same(epoch) && message) {
            trip = '';
            problem = message;
            go();
          }
        })
        .catch(function () {
          if (same(epoch)) {
            trip = '';
            problem = 'Could not open this entry. Check the connection and retry.';
            go();
          }
        });
    else location.hash = '#/' + book;
  }
  function refresh(affected) {
    if (reading) {
      if (affected || readingFull) return reading;
      var waitingEpoch = generation;
      return reading.then(function () {
        return same(waitingEpoch) && refresh();
      });
    }
    readingFull = !affected;
    var epoch = generation,
      c = context;
    if (!c || !c.section || !loadCleaning) return Promise.resolve(false);
    problem = '';
    // One bounded read of the three lists, their review marks and Cleaning on entry or explicit recheck.
    reading = Promise.all([
      P.nightReviews.load(c.day, c.section, affected),
      affected
        ? clean
        : loadCleaning().then(function () {
            return window.LK_CLEANING.readCloseProgress(c.day, c.section);
          })
    ])
      .then(function (results) {
        if (!same(epoch)) return false;
        reviews = affected ? Object.assign({}, reviews, results[0]) : results[0];
        clean = results[1];
        if (!affected && guide() && !read(scope + '|' + actor + '|step') && !busy()) {
          var first = keys.findIndex(function (_, i) {
            return !done(i);
          });
          if (first >= 0 && first !== step) {
            step = first;
            repaint();
          }
          save(scope + '|' + actor + '|step', String(step));
        }
        return true;
      })
      .catch(function () {
        if (same(epoch)) {
          reviews = clean = null;
          problem = 'Could not confirm the books. Check the connection and try again.';
        }
        return false;
      })
      .finally(function () {
        if (same(epoch)) {
          reading = null;
          paintFacts();
        }
      });
    return reading;
  }
  function done(i) {
    return i < 2
      ? !!(clean && clean[keys[i]] && clean[keys[i]].checked)
      : !!(reviews && reviews[keys[i]] && reviews[keys[i]].reviewed);
  }
  function count() {
    return keys.filter(function (_, i) {
      return done(i);
    }).length;
  }
  function paintFacts() {
    var box = document.querySelector('#night-guide');
    if (!box || !context) return;
    var n = count(),
      status = box.querySelector('[data-night-status]');
    if (!status) return;
    status.textContent = problem || (reading ? 'Checking the books…' : n + ' of 5 checked');
    box.querySelectorAll('[data-night-step]').forEach(function (b, i) {
      b.setAttribute('aria-current', step === i ? 'step' : 'false');
      b.querySelector('small').textContent = done(i) ? 'Checked' : 'Open';
      b.setAttribute('aria-label', names[i] + ', ' + b.querySelector('small').textContent);
    });
    var footer = box.querySelector('[data-night-finish]');
    footer.hidden = n !== 5 || !!reading || saving;
    var pane = box.querySelector('[data-night-book]');
    if (!pane || step < 2) return;
    var book = reviews && reviews[keys[step]];
    pane.innerHTML =
      (book
        ? '<p>' +
          esc(book.message || (book.lines.length ? 'Entries in this section' : 'No entries for this section')) +
          '</p><ul>' +
          book.lines
            .map(function (x) {
              return '<li>' + esc(x.text) + (x.qty ? ' · ' + esc(x.qty) : '') + '</li>';
            })
            .join('') +
          '</ul>'
        : '') +
      '<div class="nc-actions">' +
      button(
        'add',
        ['Log wastage', 'Add tomorrow’s prep', 'Add order request'][step - 2],
        !book || !book.canAdd ? 'disabled' : ''
      ) +
      ' ' +
      button(
        'review',
        done(step) ? 'Reviewed' : 'Mark reviewed',
        !book || !book.canReview || !book.revision || done(step) || saving ? 'disabled' : ''
      ) +
      '</div>';
  }
  function repaint() {
    var root = document.getElementById('night-guide');
    if (!root || !context) return;
    if (!context.section) {
      root.innerHTML =
        '<h1>Choose your section</h1>' +
        context.sections
          .map(function (x) {
            return button('section', x.name, 'data-section="' + esc(x.id) + '"');
          })
          .join(' ');
      return;
    }
    if (step >= 2 && window.LK_CLEANING) window.LK_CLEANING.unmount();
    var sec = context.sections.find(function (x) {
      return x.id === context.section;
    });
    root.innerHTML =
      '<div class="nc-head"><div><small>' +
      esc(
        new Intl.DateTimeFormat('en-AU', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          timeZone: 'Australia/Brisbane'
        }).format(T.at(context.day, 720))
      ) +
      ' · ' +
      esc(sec.name) +
      '</small><h1 id="rtitle" tabindex="-1">Night close</h1></div><span role="status" data-night-status></span></div>' +
      '<nav class="nc-tabs" aria-label="Close steps">' +
      names
        .map(function (name, i) {
          var compact = ['Pack down', 'Clean', 'Waste', 'Prep', 'Orders'][i];
          return (
            '<button data-night-step="' +
            i +
            '"><span class="nc-long">' +
            esc(name) +
            '</span><span class="nc-short">' +
            compact +
            '</span><small></small></button>'
          );
        })
        .join('') +
      '</nav>' +
      '<div class="nc-tools">' +
      button('books', picker ? 'Close books' : 'Open a book') +
      ' ' +
      button('refresh', 'Recheck') +
      (context.shared ? '' : ' ' + button('exit', 'Back to service')) +
      '</div>' +
      (picker
        ? '<div class="nc-tools">' +
          paths
            .map(function (x, i) {
              return button('book', ['Cleaning', 'Prep', 'Wastage', 'Orders'][i], 'data-book="' + x + '"');
            })
            .join(' ') +
          '</div>'
        : '') +
      '<section class="nc-work"><small>Step ' +
      (step + 1) +
      ' of 5</small><h2>' +
      names[step] +
      '</h2><div data-night-book></div></section>' +
      '<nav class="nc-tools">' +
      (step ? button('prev', 'Previous') : '') +
      ' ' +
      (step < 4 ? button('next', 'Next · ' + names[step + 1]) : '') +
      '</nav>' +
      '<div data-night-finish hidden>' +
      button('finish', 'Finish section close') +
      '</div>';
    paintFacts();
    var inner = root.querySelector('[data-night-book]'),
      epoch = generation,
      k = step;
    if (k < 2)
      loadCleaning()
        .then(function () {
          if (inner.isConnected && same(epoch))
            window.LK_CLEANING.mountClose(inner, {
              day: context.day,
              sectionId: context.section,
              step: keys[k],
              onProgress: function (p) {
                if (inner.isConnected && same(epoch)) {
                  clean = p;
                  paintFacts();
                }
              }
            });
        })
        .catch(function () {
          if (inner.isConnected) inner.textContent = 'Could not open Cleaning. Tap Recheck.';
        });
  }
  function mount(route, loader) {
    var entering = !mountedGuide && route === 'night-close';
    mountedGuide = route === 'night-close';
    loadCleaning = loader;
    P.nightBooks.watch(!!context && context.shared && (active || released || route === 'night-close'));
    if (route === 'night-close' && context) {
      save('open-day', context.day);
      if (!active) {
        active = true;
        released = false;
        save(scope, 'active');
      }
      trip = '';
      repaint();
      if (entering || (!reviews && !reading)) refresh();
    } else if (
      route === 'night-close' &&
      P.kitchenAccess() &&
      P.state.configFull &&
      P.state.configState === 'ok'
    ) {
      var root = document.getElementById('night-guide');
      if (root)
        root.innerHTML =
          '<p>Night close needs a configured kitchen section, released Cleaning and Add and Tick access.</p><a href="#/">Back to Home</a>';
    }
    cue();
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-night-action],[data-night-step]');
    if (!el) return;
    updateContext();
    if (!context) return;
    var a = el.dataset.nightAction;
    if (a === 'start' || a === 'hold') {
      if (a === 'start' && (guide() || trip || pending)) return;
      if (P.unsent()) {
        P.toast('Waiting for your entry to be sent.');
        return;
      }
      start();
      return;
    }
    if (a === 'later') {
      save(scope + '|later', '1');
      cue();
      return;
    }
    if (a === 'lock') {
      P.nightLock();
      return;
    }
    if (a === 'return') {
      returnTrip();
      return;
    }
    if (!guide()) return;
    if (a === 'section') {
      if (
        !context.sections.some(function (x) {
          return x.id === el.dataset.section;
        })
      )
        return;
      save(context.venue + '|' + context.day + '|' + actor + '|section', el.dataset.section);
      updateContext();
      mount('night-close', loadCleaning);
      return;
    }
    if (a === 'exit' && !context.shared) {
      location.hash = previous && previous !== '#/night-close' ? previous : '#/';
      return;
    }
    if (a === 'book') {
      openBook(el.dataset.book, false);
      return;
    }
    if (a === 'add') {
      openBook(keys[step], true);
      return;
    }
    var epoch = generation;
    if (a === 'review') {
      if (saving || !reviews || !reviews[keys[step]]) return;
      saving = true;
      paintFacts();
      P.nightReviews
        .mark(context.day, context.section, keys[step], reviews[keys[step]].revision)
        .then(function () {
          if (same(epoch)) return refresh();
        })
        .catch(function () {
          if (same(epoch)) problem = 'Review was not saved. Recheck the latest entries and try again.';
        })
        .finally(function () {
          if (same(epoch)) {
            saving = false;
            paintFacts();
          }
        });
      return;
    }
    if (a === 'finish') {
      refresh().then(function (ok) {
        if (ok && same(epoch) && count() === 5) {
          released = true;
          active = false;
          save(scope, 'finished');
          location.hash = '#/';
        }
      });
      return;
    }
    if (a === 'books') picker = !picker;
    else if (a === 'refresh') {
      refresh();
      repaint();
      return;
    } else {
      var idx = a === 'next' ? step + 1 : a === 'prev' ? step - 1 : Number(el.dataset.nightStep);
      if (!Number.isInteger(idx) || idx < 0 || idx > 4) return;
      step = idx;
      save(scope + '|' + actor + '|step', String(step));
      picker = false;
    }
    repaint();
  });
  ['pointerdown', 'keydown', 'input', 'wheel'].forEach(function (name) {
    document.addEventListener(
      name,
      function (e) {
        if (e.isTrusted && trip) armTrip();
      },
      { passive: true }
    );
  });
  ['lk-cfg', 'lk-access', 'lk-who', 'lk-me', 'lk-clock', 'lk-feat', 'lk-sent', 'focus', 'pageshow'].forEach(
    function (name) {
      window.addEventListener(name, soon);
    }
  );
  window.addEventListener('focus', changed);
  document.addEventListener('visibilitychange', function () {
    soon();
    if (!document.hidden) changed();
  });
  ['click', 'focusout'].forEach(function (name) {
    document.addEventListener(name, function () {
      if (pending) soon();
    });
  });
  function afterAcceptedSave() {
    if (!savedTrip || !same(savedTrip.epoch) || P.unsent()) return;
    if (!P.nightBooks.returnReady(savedTrip.book)) return;
    if (pending && !trip) {
      savedTrip = null;
      start();
    } else if (savedTrip.book === trip) returnTrip();
  }
  window.addEventListener('lk:night-book-saved', function (e) {
    if (
      !context ||
      !same(generation) ||
      !(trip === e.detail.book || (pending && location.hash === '#/' + e.detail.book))
    )
      return;
    savedTrip = { book: e.detail.book, epoch: generation };
    setTimeout(afterAcceptedSave, 0);
  });
  window.addEventListener('lk-sent', function () {
    if (savedTrip) setTimeout(afterAcceptedSave, 0);
  });
  window.LK_NIGHT = { guard: guard, menuLabel: menuLabel, restricted: restricted, mount: mount, tripBar: tripBar, changed: changed };
})();
