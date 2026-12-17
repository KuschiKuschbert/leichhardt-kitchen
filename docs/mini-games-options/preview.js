// Standalone design study. The date is pinned to the synthetic Home fixture.
// All four trials use the same entry and exit, with separate scores.
'use strict';
const root = document.querySelector('#game');
const day = '17 Dec';
const daySeed = 20261217;
const games = {
  A: { title: 'Pantry Pairs', kind: 'Memory', pose: 'recipe-reading', icons: [2, 4],
    pitch: 'Find six pairs in 12 turns.',
    rule: 'Tap two cards. Each pair earns 100 points. Find all six for 25 extra per turn left.',
    rivals: [700, 625, 500, 300] },
  B: { title: 'Burger Drop', kind: 'Timing', pose: 'burger', icons: [0, 1],
    pitch: 'Stack eight layers on target.',
    rule: 'Drop each layer on the centre line. The closer you get, the more you score. Up to 100 per drop.',
    rivals: [694, 605, 519, 410] },
  C: { title: 'Fridge Raid', kind: 'Strategy', pose: 'ready-to-cook', icons: [3, 5],
    pitch: 'Clear groups in seven moves.',
    rule: 'Tap matching foods that share an edge. Three together score 3 × 3 = 9.',
    rivals: [145, 102, 76, 48] },
  D: { title: 'Chef’s Code', kind: 'Logic · Hard', pose: 'build', icons: [4, 2],
    pitch: 'Solve five clues. One order fits.',
    rule: 'Put the foods in order from left to right. Wrong guesses cost 25. Hints cost 50. Penalties stay on replay. Undo is free.',
    rivals: [475, 450, 400, 300] }
};
const best = {}, posted = {};
const wrongOrders = new Set(), usedHints = [];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const byId = id => document.getElementById(id);
const mascot = pose => '<img alt="" src="../../art/mascot/' + pose + '-still.png">';
let current, cleanUp = () => {}, fromHome = false;
function show(html, focus) {
  cleanUp();
  cleanUp = () => {};
  root.innerHTML = html;
  window.scrollTo(0, 0);
  const target = root.querySelector(focus || 'h1');
  if (target) {
    if (!focus) target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
}
function gameBar(label, exit = 'Exit game') {
  return '<header class="top"><button id="back">← ' + exit + '</button><span class="stamp">' + label + '</span></header>';
}
function menu(secret = false) {
  current = null;
  fromHome = secret;
  const header = secret ? gameBar('Daily games', 'Back to Home') :
    '<header class="top"><span class="brand"><i>KB</i> Kitchen Book</span><span class="stamp">Playtest</span></header>';
  show(header +
    '<section class="intro"><h1>The secret menu</h1><p>Four daily games. Beat your best or take on the kitchen.</p>' +
    '<div class="choices">' + Object.entries(games).map(([id, g]) =>
      '<article class="choice paper"><figure class="poster"><span>' + id + '</span>' + mascot(g.pose) + g.icons.map(food).join('') + '</figure>' +
      '<div><span class="eyebrow">' + g.kind + '</span><h2>' + g.title + '</h2><p>' + g.pitch + '</p>' +
      '<button class="primary" data-game="' + id + '">Play ' + g.title + '</button></div></article>').join('') +
    '</div><button class="try" id="secret">Try the hidden entrance on Home →</button>' +
    '<p class="note">Each game has its own practice ladder. The rivals are made up. Reload to reset.</p></section>');
  root.querySelectorAll('[data-game]').forEach(btn => btn.onclick = () => secret ? play(btn.dataset.game) : enter(btn.dataset.game));
  if (secret) {
    byId('back').onclick = home;
    byId('secret').remove();
  } else byId('secret').onclick = () => enter('home');
}
function enter(id) {
  history.pushState({ trial:true }, '', '#' + id);
  if (id === 'home') home();
  else play(id);
}
function exitGame() {
  if (fromHome && (current || !byId('mascot'))) home();
  else if (history.state?.trial) history.back();
  else menu();
}
window.addEventListener('popstate', () => {
  const id = location.hash.slice(1);
  if (id === 'home') home();
  else if (Object.hasOwn(games, id)) play(id);
  else menu();
});
window.addEventListener('keydown', e => {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  if (e.key === 'Escape' && !e.repeat && byId('back')) exitGame();
});
function home() {
  current = null;
  fromHome = true;
  show(gameBar('Home preview', 'All games') +
    '<section class="secret"><h1>Find the golden egg</h1><p>Tap the little chef five times, then tap Play.<br>Only the chef works in this Home picture.</p>' +
    '<div class="phone"><img alt="Example Kitchen Book Home" src="home-390.png">' +
    '<button aria-label="Kitchen mascot, play again" id="mascot"></button>' +
    '<button hidden id="hatch" aria-label="Play the daily games">Play</button></div></section>', '#mascot');
  byId('back').onclick = exitGame;
  const btn = byId('mascot'), hatch = byId('hatch');
  let taps = 0, timer;
  function reset() {
    clearTimeout(timer);
    taps = 0;
    btn.className = '';
    btn.replaceChildren();
    hatch.hidden = true;
    btn.setAttribute('aria-label','Kitchen mascot, play again');
  }
  btn.onclick = () => {
    if (!hatch.hidden) return;
    btn.className = 'changed';
    if (++taps === 1) btn.innerHTML = mascot('flip');
    clearTimeout(timer);
    if (taps === 5) {
      btn.innerHTML = goldenEgg;
      btn.setAttribute('aria-label','Golden egg found. Play is next.');
      hatch.hidden = false;
    } else timer = setTimeout(reset, 2000);
  };
  hatch.onclick = () => menu(true);
  function elsewhere(e) { if (!btn.contains(e.target) && !hatch.contains(e.target)) reset(); }
  document.addEventListener('pointerdown', elsewhere);
  document.addEventListener('visibilitychange', reset);
  cleanUp = () => {
    clearTimeout(timer);
    document.removeEventListener('pointerdown', elsewhere);
    document.removeEventListener('visibilitychange', reset);
  };
}
// A reproducible sequence for every cook on this playtest day.
function generator(seed) {
  let state = seed;
  return n => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * n);
  };
}
function play(id) {
  current = id;
  const g = games[id];
  show(gameBar('Daily challenge · ' + day) + '<section class="sheet paper">' +
    '<div class="head"><div><span class="eyebrow">' + g.kind + '</span><h1>' + g.title + '</h1></div>' + mascot(g.pose) + '</div>' +
    '<p>' + g.rule + '</p><div class="score"><span id="turn"></span><strong id="points"></strong>' +
    '<span class="count">' + (best[id] === undefined ? 'First go' : 'Best ' + best[id]) + '</span></div>' +
    '<div id="board"></div><p role="status" id="reply"></p><div id="action"></div></section>');
  byId('back').onclick = exitGame;
  const random = generator(daySeed + id.charCodeAt(0));
  const board = byId('board');
  const reply = byId('reply');
  let score = 0;
  function update(progress, text) {
    byId('turn').textContent = progress;
    byId('points').textContent = score + ' pts';
    reply.textContent = text;
  }
  function action(label, fn) {
    byId('action').innerHTML = '<button class="primary" id="go">' + label + '</button>';
    byId('go').onclick = fn;
  }
  function finish() {
    const isBest = best[id] === undefined || score > best[id];
    best[id] = Math.max(score, best[id] ?? 0);
    results(id, score, isBest);
  }
  if (id === 'A') {
    const deck = [...foodNames.keys(), ...foodNames.keys()];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = random(i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    board.className = 'grid';
    let turns = 0, pairs = 0, first = -1, miss = [];
    function cover(i) {
      const btn = board.children[i];
      btn.className = 'card';
      btn.textContent = '?';
      btn.setAttribute('aria-label', 'Card ' + (i+1) + ', face down');
    }
    deck.forEach((piece, i) => {
      const btn = document.createElement('button');
      board.append(btn);
      cover(i);
      btn.onclick = () => {
        if (first === i || btn.disabled) return;
        miss.forEach(cover);
        miss = [];
        btn.className = 'card open';
        btn.innerHTML = food(piece);
        const name = foodNames[piece];
        btn.setAttribute('aria-label', 'Card ' + (i+1) + ', ' + name);
        if (first === -1) {
          first = i;
          update('Turn ' + (turns+1) + ' of 12', name + '. Pick another card.');
          return;
        }
        turns++;
        const match = deck[first] === piece;
        if (match) {
          pairs++;
          score += 100;
          for (const j of [first, i]) {
            board.children[j].className = 'card paired';
            board.children[j].disabled = true;
          }
        } else miss = [first, i];
        first = -1;
        const done = pairs === 6 || turns === 12;
        if (pairs === 6) score += (12-turns)*25;
        update('Turn ' + (done ? turns : turns+1) + ' of 12', done ? pairs + ' of 6 pairs found.' :
          match ? name + ' pair! +100' : 'Different foods. Pick a card to try again.');
        if (done) {
          [...board.children].forEach(b => b.disabled = true);
          action('See results', finish);
          byId('go').focus();
        }
      };
    });
    update('Turn 1 of 12', 'Pick a card.');
  } else if (id === 'B') {
    const sequence = ['patty','cheese','lettuce','tomato','patty','cheese','lettuce','bun'];
    const offsets = sequence.map(() => random(2) ? 1 : -1);
    board.className = 'grill';
    function add(type, pos) {
      const el = document.createElement('div');
      el.className = 'layer';
      el.innerHTML = layer(type);
      el.style.bottom = pos + 'px';
      board.append(el);
      return el;
    }
    add('base', 19);
    const step = () => Math.min(18, board.clientWidth * .045, (board.clientHeight - 75) / 8);
    let i = 0, frame, began, active, last = -Infinity, shift = 0;
    function fly(t) {
      if (began === undefined) began = t;
      const period = 2400 - i*165;
      const phase = (Math.max(0, t - began) % period) / period;
      shift = (Math.abs(phase*4 - 2) - 1) * offsets[i];
      // Reduced motion keeps the ingredient still. Light one fixed slot at a time.
      if (reduced.matches) {
        active.style.left = '50%';
        [...byId('slots').children].forEach((el, n) => el.classList.toggle('lit', n === Math.round(5 + shift*5)));
      } else active.style.left = (50 + 29*shift) + '%';
      byId('slots').hidden = !reduced.matches;
      frame = requestAnimationFrame(fly);
    }
    function next() {
      active = add(sequence[i], 0);
      active.style.bottom = 'auto';
      active.classList.add('active');
      began = undefined;
      fly(performance.now());
    }
    function drop() {
      const t = performance.now();
      if (t - last < 250) return;
      last = t;
      cancelAnimationFrame(frame);
      const gained = Math.round(100 * (1-Math.abs(shift)));
      const startY = active.getBoundingClientRect().top;
      score += gained;
      active.classList.remove('active');
      active.style.left = (50 + 15*shift) + '%';
      active.style.bottom = 19 + (++i)*step() + 'px';
      if (!reduced.matches) {
        const rise = startY - active.getBoundingClientRect().top;
        const drift = board.clientWidth * .14 * shift;
        active.animate([{translate:drift + 'px ' + rise + 'px'}, {translate:'0 0'}],
          {duration:190, easing:'cubic-bezier(.45,0,.8,.65)'});
      }
      const message = gained >= 95 ? 'Bullseye!' : gained >= 75 ? 'Nice drop!' : 'Landed.';
      update(i === 8 ? '8 layers' : 'Layer ' + (i+1) + ' of 8', message + ' +' + gained + ' points');
      if (i < 8) next();
      else {
        byId('slots').hidden = true;
        action('See results', finish);
        byId('go').focus();
      }
    }
    board.insertAdjacentHTML('beforeend','<div hidden id="slots">' + '<i></i>'.repeat(11) + '</div>');
    update('Layer 1 of 8', reduced.matches ? 'Drop when the centre slot lights up.' : 'Tap Drop when the layer lines up.');
    function start() {
      last = performance.now();
      next();
      action('Drop', drop);
      byId('go').focus({preventScroll:true});
    }
    action('Start stacking', start);
    function pause() {
      if (!document.hidden || !active || i === 8) return;
      cancelAnimationFrame(frame);
      action('Resume stacking', () => {
        began = undefined;
        fly(performance.now());
        action('Drop', drop);
        byId('go').focus();
      });
    }
    document.addEventListener('visibilitychange', pause);
    cleanUp = () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', pause); };
  } else if (id === 'D') {
    // Each template uses all five clues to pin down one order. Relabel the five foods together.
    const patterns = [
      [[0,2,'apart'], [0,1,'next'], [2,3,'gap'], [2,0,'before'], [3,4,'before']],
      [[0,1,'apart'], [1,3,'next'], [0,4,'gap'], [2,4,'before'], [1,0,'before']],
      [[1,4,'before'], [0,1,'before'], [1,2,'gap'], [0,2,'next'], [1,4,'apart']]
    ];
    const foods = [0,1,2,3,4];
    const labels = foods.slice();
    for (let i=4; i>0; i--) {
      const j = random(i+1);
      [labels[i],labels[j]] = [labels[j],labels[i]];
    }
    const relation = {
      before: ['comes before', (a,b) => a < b],
      next: ['sits next to', (a,b) => Math.abs(a-b) === 1],
      gap: ['has one food between it and', (a,b) => Math.abs(a-b) === 2],
      apart: ['doesn’t sit next to', (a,b) => Math.abs(a-b) > 1]
    };
    const clues = patterns[random(patterns.length)].map(([a,b,type]) => [labels[a],labels[b],type]);
    const name = i => foodNames[i].toLowerCase();
    const words = ([a,b,type]) => type === 'gap' ?
      'One food sits between the ' + name(a) + ' and the ' + name(b) + '.' :
      'The ' + name(a) + ' ' + relation[type][0] + ' the ' + name(b) + '.';
    const fits = order => clues.map(([a,b,type]) => relation[type][1](order.indexOf(a), order.indexOf(b)));
    let solution;
    function solve(order) {
      if (order.length === 5) {
        if (fits(order).every(Boolean)) solution = order;
      } else for (const f of foods) if (!order.includes(f)) solve([...order, f]);
    }
    solve([]);
    const picks = [];
    board.innerHTML = '<ol class="clues">' + clues.map(c => '<li>' + words(c) + '</li>').join('') + '</ol>' +
      '<div class="code-row" id="order" aria-label="Your order"></div><div class="code-row" id="foods"></div>' +
      '<div class="edits"><button id="undo">Undo</button><button id="hint">Hint (−50)</button></div><div id="hints"></div>';
    foods.forEach(f => {
      const b = document.createElement('button');
      b.innerHTML = food(f) + '<span>' + foodNames[f] + '</span>';
      b.onclick = () => {
        picks.push(f);
        refresh(picks.length === 5 ? 'Check all five clues before you lock it in.' : foodNames[f] + ' in spot ' + picks.length + '.');
        if (picks.length === 5) byId('go').focus({preventScroll:true});
      };
      byId('foods').append(b);
    });
    function refresh(text, solved = false) {
      byId('order').innerHTML = foods.map(i => '<span>' + (picks[i] === undefined ? (i+1) : food(picks[i]) +
        '<b class="sr">' + foodNames[picks[i]] + '</b>') + '</span>').join('');
      [...byId('foods').children].forEach((btn,i) => btn.disabled = picks.includes(i));
      byId('undo').disabled = solved || !picks.length;
      byId('hint').disabled = solved || usedHints.length === 3;
      score = Math.max(0, 500 - wrongOrders.size * 25 - usedHints.length * 50);
      byId('hints').textContent = usedHints.join(' ');
      update(solved ? 'Code cracked' : 'Worth up to', text);
      if (solved) action('See results',finish);
      else {
        action('Check order', check);
        byId('go').disabled = picks.length !== 5;
      }
    }
    function check() {
      const right = fits(picks).filter(Boolean).length;
      if (right < 5) {
        const key = picks.join();
        if (wrongOrders.has(key)) {
          refresh('Same guess. No extra penalty. Try Undo.');
        } else {
          wrongOrders.add(key);
          refresh(right + ' of 5 clues fit. −25 points. Try Undo.');
        }
        byId('undo').focus({preventScroll:true});
      } else {
        refresh('All five clues fit!',true);
        byId('go').focus({preventScroll:true});
      }
    }
    byId('undo').onclick = () => {
      const f = picks.pop();
      refresh(foodNames[f] + ' removed. Pick again.');
      byId('foods').children[f].focus({preventScroll:true});
    };
    byId('hint').onclick = () => {
      const slot = [2,0,4][usedHints.length];
      const text = foodNames[solution[slot]] + ' goes in spot ' + (slot+1) + '.';
      usedHints.push(text);
      refresh('Hint used. −50 points.');
    };
    refresh('Tap a food to fill the next spot.');
  } else {
    board.className = 'grid pop';
    const pieces = Array.from({length:25}, () => random(4));
    let selection = [], moves = 0;
    // Tab goes straight to the point preview after a pick. Arrows can still change the pick.
    board.onkeydown = e => {
      const i = [...board.children].indexOf(e.target);
      if (i < 0 || moves === 7) return;
      if (e.key === 'Tab' && !e.shiftKey && selection.includes(i)) {
        e.preventDefault();
        byId('go').focus();
        return;
      }
      const delta = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-5, ArrowDown:5 }[e.key];
      if (!delta) return;
      e.preventDefault();
      if (Math.abs(delta) === 1 && Math.floor((i+delta)/5) !== Math.floor(i/5)) return;
      board.children[i + delta]?.focus();
    };
    byId('action').onkeydown = e => {
      if (e.key === 'Tab' && e.shiftKey && selection.length) {
        e.preventDefault();
        board.children[selection[0]].focus();
      }
    };
    function group(index) {
      const found = new Set([index]);
      for (const n of found) {
        for (const j of [n-5,n+5,n-1,n+1]) {
          if (Math.abs(j-n)===1 && Math.floor(n/5)!==Math.floor(j/5)) continue;
          if (pieces[j] === pieces[index]) found.add(j);
        }
      }
      return [...found];
    }
    function paint() {
      for (const [i, el] of [...board.children].entries()) {
        const chosen = selection.includes(i);
        el.className = 'tile' + (chosen ? ' chosen' : '');
        el.setAttribute('aria-pressed', String(chosen));
        el.setAttribute('aria-label', foodNames[pieces[i]] + ', row ' + (Math.floor(i/5)+1) + ', column ' + (i%5+1));
        el.innerHTML = food(pieces[i]);
      }
    }
    function prepare() {
      selection = [];
      if (!pieces.some((_,i) => group(i).length > 1)) pieces[1] = pieces[0];
      paint();
      byId('action').replaceChildren();
    }
    function clearGroup() {
      if (selection.length < 2) return;
      const gained = selection.length ** 2;
      score += gained;
      moves++;
      for (let x=0; x<5; x++) {
        const kept = [];
        for (let i=x+20; i>=0; i-=5) if (!selection.includes(i)) kept.push(pieces[i]);
        for (let i=x+20; i>=0; i-=5) pieces[i] = kept.shift() ?? random(4);
      }
      const focus = selection[0];
      prepare();
      update(moves===7 ? '7 moves' : 'Move ' + (moves+1) + ' of 7', '+' + gained + ' points. ' + (moves===7 ? 'Fridge raided!' : 'Pick another group.'));
      if (moves === 7) {
        [...board.children].forEach(btn => btn.disabled = true);
        action('See results', finish);
        byId('go').focus();
      } else board.children[focus].focus({preventScroll:true});
    }
    pieces.forEach((_, i) => {
      const btn = document.createElement('button');
      board.append(btn);
      btn.onclick = () => {
        selection = group(i);
        if (selection.length < 2) {
          selection = [];
          byId('action').replaceChildren();
          reply.textContent = 'That one stands alone. Pick a group.';
        } else {
          reply.textContent = foodNames[pieces[i]] + ' group, ' + selection.length + ' together.';
          action('Clear for ' + selection.length**2 + ' points', clearGroup);
        }
        paint();
      };
    });
    prepare();
    update('Move 1 of 7', 'The bigger the group, the better.');
  }
}
function results(id, score, isBest) {
  const g = games[id];
  show(gameBar('Today · ' + day) +
    '<section class="sheet paper results"><span class="eyebrow">' + g.title + '</span>' + mascot('burger') +
    '<h1>' + (isBest && score > 0 ? 'New personal best!' : 'Round complete') + '</h1><div class="total">' + score + ' points</div>' +
    (best[id] > score ? '<b>Your best today · ' + best[id] + '</b>' : '') +
    '<details open><summary>Kitchen ladder</summary><p class="note">Made-up rivals. Post as Hash Brown to join them. Ties share a place.</p>' +
    '<ol class="ladder"></ol><div id="post"></div><div id="postAnswer" role="status"></div></details>' +
    '<button class="primary" id="again">Play again</button>' +
    (fromHome ? '<button class="try" id="choose">Choose another game</button>' : '') +
    '<p class="note">A new game at midnight Queensland time.<br>This preview stays on 17 Dec. Reload to reset.</p></section>');
  byId('back').onclick = exitGame;
  byId('again').onclick = () => play(id);
  if (fromHome) byId('choose').onclick = () => menu(true);
  function standings() {
    const rivals = ['Hot Chip', 'Sauce Boss', 'Spud', 'Pickle'];
    const rows = g.rivals.map((value, i) => ({name:rivals[i], value}));
    if (posted[id] !== undefined) rows.push({name:'You · Hash Brown', value:posted[id], you:true});
    rows.sort((a,b) => b.value - a.value);
    let rank;
    root.querySelector('.ladder').innerHTML = rows.map((row,i) => {
      if (!i || row.value !== rows[i-1].value) rank = i+1;
      return '<li' + (row.you ? ' class="you"' : '') + '><b>#' + rank + '</b><span>' + row.name + '</span><b>' + row.value + '</b></li>';
    }).join('');
    if (posted[id] === best[id]) {
      byId('post').replaceChildren();
      byId('postAnswer').textContent = 'Your best is on the practice ladder.';
    } else {
      byId('post').innerHTML = '<button class="second" id="share">' + (posted[id] === undefined ? 'Post ' : 'Update to ') + best[id] + ' as Hash Brown</button>';
      byId('share').onclick = () => {
        posted[id] = best[id];
        standings();
        byId('again').focus({preventScroll:true});
      };
    }
  }
  standings();
}
const initial = location.hash.slice(1);
if (Object.hasOwn(games, initial)) play(initial);
else if (initial === 'home') home();
else menu();
