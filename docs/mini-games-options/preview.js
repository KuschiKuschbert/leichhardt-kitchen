// Standalone design study. The date is pinned to the synthetic Home fixture.
// All five trials use the same entry and exit, with separate scores.
'use strict';
const root = document.querySelector('#game');
const day = '17 Dec';
const daySeed = 20261217;
const catalogue = {
  E: { title: 'Pass Panic', kind: 'Kitchen rush', pose: 'flip', icons: [0,1],
    pitch: 'Three waves. One chef.',
    rule: 'Prep the food, then tap a ticket to plate.',
    rivals: [1475, 1020, 785, 460] },
  A: { title: 'Pantry Pairs', kind: 'Memory', pose: 'recipe-reading', icons: [2, 4],
    pitch: 'Five levels. Fresh cards every run.',
    rule: 'Match pairs in a row for extra points. Finish within the turn target for 100 more.',
    rivals: [4400, 4050, 3775, 3525] },
  B: { title: 'Burger Drop', kind: 'Timing', pose: 'burger', icons: [0, 1],
    pitch: 'Ten layers. A shifting target.',
    rule: 'Hit the striped zone for a streak. It shifts and shrinks as the layers speed up.',
    rivals: [1275, 1025, 850, 615] },
  C: { title: 'Fridge Raid', kind: 'Strategy', pose: 'ready-to-cook', icons: [3, 5],
    pitch: 'Fill an order in seven moves.',
    rule: 'Tap a group of 2+ matching foods that share an edge.',
    rivals: [161, 149, 68, 43] },
  D: { title: 'Chef’s Code', kind: 'Logic · Hard', pose: 'build', icons: [4, 2],
    pitch: 'Solve five clues. One order fits.',
    rule: 'Put the foods in order from left to right. Wrong guesses cost 25. Hints cost 50. Penalties stay on replay. Undo is free.',
    rivals: [475, 450, 400, 300] }
};
// The separate council preview uses the same rounds as the full playtest.
const shortlist = root.hasAttribute('data-shortlist');
const games = shortlist ? {
  E: {...catalogue.E, pitch:'90 seconds. Solo or together on one phone.'},
  B: catalogue.B,
  C: catalogue.C
} : catalogue;
const fridgeOrders = [
  {rows:['32000','41402','24121','31101','22443'], order:[0,1,2]},
  {rows:['24130','21442','03242','13330','44241'], order:[3,2,4]},
  {rows:['40044','13234','14341','00330','21210'], order:[0,4,1]}
];
let fridgeIndex = 0;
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
    '<section class="intro"><h1>The secret menu</h1><p>Beat your best or take on the kitchen.</p>' +
    '<div class="choices">' + Object.entries(games).map(([id, g]) =>
      '<article class="choice paper"><figure class="poster">' +
      (id === 'E' ? '<span>New</span><div class="chef-art">' + galleyChef() + '</div>' : mascot(g.pose)) + g.icons.map(food).join('') + '</figure>' +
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
// Pick different foods as well as new positions. Avoid a repeat opening deal within a session.
let previousOpening;
function freshDeck(count) {
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  const foods = shuffle([...foodNames.keys()]).slice(0, count);
  const deck = shuffle(foods.concat(foods));
  if (count === 3) {
    if (deck.join() === previousOpening) {
      const j = deck.findIndex(f => f !== deck[0]);
      [deck[0], deck[j]] = [deck[j], deck[0]];
    }
    previousOpening = deck.join();
  }
  return deck;
}
// Let the points rise from the tap without changing the size or position of any control.
function celebrate(el, value) {
  if (reduced.matches) return;
  const rect = el.getBoundingClientRect();
  const badge = document.createElement('span');
  badge.className = 'burst';
  badge.setAttribute('aria-hidden','true');
  badge.textContent = '+' + value;
  badge.style.left = rect.left + rect.width/2 + window.scrollX + 'px';
  badge.style.top = rect.top + rect.height/2 + window.scrollY + 'px';
  root.append(badge);
  if (value >= 16) {
    for (let i=0; i<8; i++) {
      const spark = document.createElement('i');
      const angle = Math.PI*i/4;
      spark.style.setProperty('--dx', Math.round(30*Math.cos(angle)) + 'px');
      spark.style.setProperty('--dy', Math.round(28*Math.sin(angle)) + 'px');
      badge.append(spark);
    }
  }
  badge.addEventListener('animationend', e => { if (e.target === badge) badge.remove(); });
}
function play(id) {
  current = id;
  const g = games[id];
  const rule = id === 'B' && reduced.matches ? 'Drop when a marked slot lights up. Hit several in a row for a bonus.' : g.rule;
  show(gameBar(id === 'A' ? 'Fresh shuffle' : 'Daily challenge · ' + day) + '<section class="sheet paper">' +
    '<div class="head"><div><span class="eyebrow">' + g.kind + '</span><h1>' + g.title + '</h1></div>' + mascot(g.pose) + '</div>' +
    '<p>' + rule + '</p><div class="score"><span id="turn"></span><strong id="points"></strong>' +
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
  function finish(summary = '') {
    const isBest = best[id] === undefined || score > best[id];
    best[id] = Math.max(score, best[id] ?? 0);
    results(id, score, isBest, summary);
  }
  if (id === 'E') {
    cleanUp = passPanic(board, (total, recap) => {
      score = total;
      action('See results', () => finish(recap));
      byId('go').focus();
      byId('go').scrollIntoView({block:'nearest'});
    });
  } else if (id === 'A') {
    const sizes = [3, 4, 6, 8, 10];
    const coverArt = svgArt('<path d="M10 42H50M5 48H55M12 37A18 18 0 0 1 48 37ZM30 19V13M26 13H34" stroke="currentColor"/><path d="M8 12V20M4 16H12M49 8V16M45 12H53" stroke="#F08A4B"/>');
    let level = 0, timer, chain = 0, peak = 0;
    cleanUp = () => clearTimeout(timer);
    board.className = 'grid memory';
    function deal(welcome) {
      const count = sizes[level];
      const deck = freshDeck(count);
      const limit = 2 * count;
      const cols = [3, 4, 4, 4, 5][level];
      let first = -1, miss = [], turns = 0, pairs = 0;
      const status = () => pairs + '/' + count + ' pairs';
      const track = root.querySelector('.track');
      track.innerHTML = sizes.map((_,j) => '<i class="' + (j < level ? 'won' : j === level ? 'here' : '') + '"></i>').join('');
      root.querySelector('.eyebrow').textContent = 'Level ' + (level+1) + ' of 5';
      const target = () => {
        byId('goal').textContent = turns < limit ? 'Turns left for bonus · ' + (limit-turns) : 'Keep matching';
      };
      board.style.setProperty('--cols', cols);
      board.replaceChildren();
      function cover(i) {
        const btn = board.children[i];
        btn.className = 'card';
        btn.innerHTML = coverArt;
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
            update(status(), name + '. Find its match.');
            return;
          }
          turns++;
          target();
          const other = first;
          first = -1;
          if (deck[other] !== piece) {
            miss = [other, i];
            chain = 0;
            update(status(), 'No match. Tap to try again.');
            return;
          }
          pairs++;
          peak = Math.max(peak, ++chain);
          const complete = pairs === count;
          const bonus = complete && turns <= limit ? 100 : 0;
          const points = 100 + Math.min(chain - 1, 4) * 25 + bonus;
          score += points;
          for (const j of [other, i]) {
            const tile = board.children[j];
            tile.className = 'card paired';
            tile.disabled = true;
            tile.setAttribute('aria-label', name + ', matched');
          }
          celebrate(btn, points);
          const feedback = chain > 1 ? chain + ' in a row!' : name + ' pair!';
          if (!complete) {
            update(status(), feedback + ' +' + points);
            if (btn.matches(':focus-visible') || document.activeElement === document.body) {
              board.querySelector('.card:not(:disabled)').focus({preventScroll:true});
            }
            return;
          }
          const last = level === sizes.length - 1;
          track.children[level].className = 'won';
          byId('goal').textContent = bonus ? 'Bonus +100' : 'Level clear';
          update(status(), (last ? 'All five levels clear!' : 'Level ' + (level+1) + ' clear!') + ' +' + points);
          if (last) {
            action('See results', () => finish('5 levels cleared · Best streak ' + peak));
            byId('go').focus({preventScroll:true});
          } else {
            timer = setTimeout(() => {
              level++;
              deal('Level ' + (level+1) + '! Find ' + sizes[level] + ' pairs.');
              board.firstElementChild.focus({preventScroll:true});
            }, 1100);
          }
        };
      });
      target();
      update(status(), welcome);
    }
    board.insertAdjacentHTML('beforebegin', '<div class="round"><div class="track" aria-hidden="true"></div><span id="goal"></span></div>');
    deal('Turn over two cards.');
  } else if (id === 'B') {
    const sequence = ['patty','cheese','lettuce','tomato','bacon','patty','cheese','onion','lettuce','bun'];
    const offsets = sequence.map(() => random(2) ? 1 : -1);
    // Centre first, then shift the target. The final three need a single-slot hit.
    const targets = [5,5,5,3,7,4,6,3,7,5];
    const speeds = [2550,2300,2150,2000,1900,1800,1700,1550,1450,1320];
    board.className = 'grill';
    board.innerHTML = '<div id="zone"></div><div id="slots" hidden>' + '<i></i>'.repeat(11) + '</div>';
    const slots = byId('slots'), zone = byId('zone');
    const centre = n => 50 + (n-5)*5.6;
    let i = 0, frame, began, active, last = -Infinity, shift = 0, hits = 0, streak = 0;
    const landingTime = 230;
    const radius = () => i < 3 ? 2 : i < 7 ? 1 : 0;
    const progress = () => 'Layer ' + (i+1) + ' of ' + sequence.length;
    const label = () => 'Drop ' + sequence[i];
    function aim() {
      root.querySelector('.eyebrow').textContent = i < 3 ? '1 / 3 · Warm-up' : i < 7 ? '2 / 3 · Rush' : '3 / 3 · Precision';
      zone.style.left = centre(targets[i]) + '%';
      zone.style.width = (radius()*2+1)*5.6 + '%';
      [...slots.children].forEach((el, n) => el.classList.toggle('target', Math.abs(n-targets[i]) <= radius()));
    }
    function add(type) {
      const el = document.createElement('div');
      el.className = 'layer';
      el.innerHTML = layer(type);
      board.append(el);
      return el;
    }
    const base = add('base');
    base.style.bottom = '19px';
    function fly(t) {
      // Let the last layer land before the next one moves. Every target is reachable on its first pass.
      if (began === undefined) began = t + landingTime;
      const phase = (Math.max(0, t - began) % speeds[i]) / speeds[i];
      shift = (Math.abs(phase*4 - 2) - 1) * offsets[i];
      // Reduced motion keeps the food still and lights one of eleven fixed slots.
      if (reduced.matches) {
        active.style.left = '50%';
        [...slots.children].forEach((el, n) => el.classList.toggle('lit', n === Math.round(5 + shift*5)));
      } else active.style.left = centre(5 + shift*5) + '%';
      slots.hidden = !reduced.matches;
      frame = requestAnimationFrame(fly);
    }
    function next() {
      aim();
      active = add(sequence[i]);
      active.classList.add('active');
      began = undefined;
      fly(performance.now());
    }
    function drop() {
      const t = performance.now();
      if (t - last < landingTime) return;
      last = t;
      cancelAnimationFrame(frame);
      const slot = 5 + shift*5;
      const distance = Math.abs(slot - targets[i]);
      const hit = Math.abs(Math.round(slot) - targets[i]) <= radius();
      streak = hit ? streak+1 : 0;
      if (hit) hits++;
      const extra = Math.min(3, Math.max(0, streak-1)) * 25;
      const gained = hit ? 100 + extra : Math.max(0, 75 - Math.round(distance*12));
      score += gained;
      const start = active.getBoundingClientRect();
      active.classList.remove('active');
      active.style.left = (50 + 1.95*(slot-5)) + '%';
      active.style.setProperty('--height', ++i);
      if (!reduced.matches) {
        const end = active.getBoundingClientRect();
        if (hit) celebrate(active, gained);
        active.animate([
          {translate:(start.left-end.left) + 'px ' + (start.top-end.top) + 'px', easing:'ease-in'},
          {translate:'0 0', scale:'1.04 .83', offset:.76},
          {translate:'0 -3px', scale:'.99 1.05', offset:.89},
          {translate:'0 0', scale:'1'}
        ], {duration:landingTime});
      }
      const text = hit ? (extra ? streak + ' in a row!' : 'On target!') :
        (slot < targets[i-1] ? 'Too far left.' : 'Too far right.');
      const done = i === sequence.length;
      update(done ? hits + '/10 on target' : progress(), text + ' +' + gained);
      if (!done) {
        next();
        byId('go').textContent = label();
      } else {
        slots.hidden = zone.hidden = true;
        action('See results', () => finish(hits + ' of 10 on target'));
        byId('go').focus({preventScroll:true});
      }
    }
    aim();
    slots.hidden = !reduced.matches;
    const tip = reduced.matches ? 'Watch for the outlined slots.' : 'Line up the pointer with the stripe.';
    update(progress(), tip);
    function ready() {
      last = performance.now();
      action(label(), drop);
      byId('go').focus({preventScroll:true});
    }
    action('Start stacking', () => { next(); ready(); });
    function pause() {
      if (!document.hidden || !active || i === sequence.length) return;
      cancelAnimationFrame(frame);
      action('Resume stacking', () => {
        began = undefined;
        fly(performance.now());
        ready();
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
      if (solved) action('See results', () => finish());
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
  } else if (id === 'C') {
    // Each digit is a food index. All three layouts allow seven moves on every path.
    const {rows, order} = fridgeOrders[fridgeIndex];
    const quota = [5,5,4];
    const initial = rows.join('').split('').map(Number);
    const moves = [];
    let pieces = initial.slice(), lastTap = -Infinity;
    board.className = 'grid pop';
    root.querySelector('.sheet').classList.add('raid');
    root.querySelector('.eyebrow').textContent = 'Order ' + (fridgeIndex+1) + ' of ' + fridgeOrders.length;
    const ticket = document.createElement('div');
    ticket.className = 'ticket';
    board.before(ticket);
    const undo = document.createElement('button');
    undo.className = 'second';
    undo.id = 'undo';
    undo.textContent = 'Undo move';
    byId('action').append(undo);
    function connected(index) {
      const found = new Set([index]);
      for (const n of found) {
        for (const j of [n-5,n+5,n-1,n+1]) {
          if (Math.abs(j-n)===1 && Math.floor(n/5)!==Math.floor(j/5)) continue;
          if (pieces[j] === pieces[index]) found.add(j);
        }
      }
      return [...found];
    }
    function collected(foodId) {
      return initial.filter(f => f === foodId).length - pieces.filter(f => f === foodId).length;
    }
    function filled() { return order.every((f,j) => collected(f) >= quota[j]); }
    function paint(message) {
      const done = moves.length === 7;
      const complete = filled();
      score = moves.reduce((sum,move) => sum + move.size ** 2, 0) + (complete ? 100 : 0);
      ticket.innerHTML = '<strong>' + (complete ? 'Filled' : 'Order') + '<br>+100</strong>' + order.map((f,j) => {
        const count = Math.min(collected(f), quota[j]);
        const met = count === quota[j];
        return '<span class="' + (met ? 'met' : '') + '">' + food(f) +
          '<span class="sr">' + foodNames[f] + ' </span>' + count + '/' + quota[j] + (met ? ' ✓' : '') + '</span>';
      }).join('');
      board.classList.toggle('finished', done);
      for (const [i,el] of [...board.children].entries()) {
        const empty = pieces[i] === null;
        el.className = empty ? 'tile empty' : 'tile';
        el.disabled = done;
        el.setAttribute('aria-label', (empty ? 'Empty' : foodNames[pieces[i]]) + ', row ' + (Math.floor(i/5)+1) + ', column ' + (i%5+1));
        el.innerHTML = empty ? '' : food(pieces[i]);
      }
      undo.disabled = !moves.length;
      byId('go')?.remove();
      const left = 7 - moves.length;
      update(done ? 'Round over' : left + (left === 1 ? ' move left' : ' moves left'), message);
      if (done) {
        const result = document.createElement('button');
        result.id = 'go';
        result.className = 'primary';
        result.textContent = 'See results';
        result.onclick = () => finish(complete ? 'Order filled · 100 bonus points' : 'Order incomplete · No bonus');
        byId('action').append(result);
        result.focus({preventScroll:true});
      }
    }
    function clearGroup(i) {
      const t = performance.now();
      if (t-lastTap < 230 || moves.length === 7 || pieces[i] === null) return;
      const selected = connected(i);
      if (selected.length === 1) {
        reply.textContent = 'No match. Find two touching sides.';
        return;
      }
      lastTap = t;
      const name = foodNames[pieces[i]];
      const wasFilled = filled();
      moves.push({pieces:pieces.slice(), i, size:selected.length});
      const falls = [];
      for (let x=0; x<5; x++) {
        let dest = x+20;
        for (let j=x+20; j>=0; j-=5) {
          if (pieces[j] === null || selected.includes(j)) continue;
          pieces[dest] = pieces[j];
          falls[dest] = (dest-j)/5;
          dest -= 5;
        }
        for (;dest>=0;dest-=5) pieces[dest] = null;
      }
      const bonus = !wasFilled && filled();
      const gained = selected.length ** 2 + (bonus ? 100 : 0);
      const status = bonus ? 'Order filled!' : name + ' × ' + selected.length;
      paint(status + ' · +' + gained);
      celebrate(board.children[i], gained);
      if (!reduced.matches) falls.forEach((rows,j) => {
        if (rows) board.children[j].querySelector('svg').animate([
          {translate:'0 -' + rows*125 + '%', opacity:.3},
          {translate:'0 0', opacity:1}
        ], {duration:210, easing:'ease-out'});
      });
    }
    undo.onclick = () => {
      root.querySelectorAll('.burst').forEach(b => b.remove());
      const before = moves.pop();
      pieces = before.pieces;
      lastTap = -Infinity;
      paint('Move undone.');
      board.children[before.i].focus({preventScroll:true});
    };
    board.onkeydown = e => {
      const i = [...board.children].indexOf(e.target);
      const delta = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-5, ArrowDown:5 }[e.key];
      if (!delta || i < 0) return;
      e.preventDefault();
      if (Math.abs(delta) === 1 && Math.floor((i+delta)/5) !== Math.floor(i/5)) return;
      board.children[i + delta]?.focus();
    };
    board.onfocusin = e => {
      for (const btn of board.children) btn.tabIndex = btn === e.target ? 0 : -1;
    };
    pieces.forEach((_, i) => {
      const btn = document.createElement('button');
      board.append(btn);
      btn.tabIndex = i ? -1 : 0;
      btn.onclick = () => clearGroup(i);
    });
    paint('Food drops into gaps. No refills.');
  }
}
function results(id, score, isBest, summary) {
  const g = games[id];
  show(gameBar('Today · ' + day) +
    '<section class="sheet paper results"><span class="eyebrow">' + g.title + '</span>' + mascot('burger') +
    '<h1>' + (isBest && score > 0 ? 'New personal best!' : 'Round complete') + '</h1><div class="total">' + score + ' points</div>' +
    (summary ? '<p class="recap">' + summary + '</p>' : '') +
    (best[id] > score ? '<b>Your best today · ' + best[id] + '</b>' : '') +
    '<details open><summary>Kitchen ladder</summary><p class="note">Made-up rivals. Post as Hash Brown to join them. Ties share a place.</p>' +
    '<ol class="ladder"></ol><div id="post"></div><div id="postAnswer" role="status"></div></details>' +
    '<button class="primary" id="again">Play again</button>' +
    (fromHome ? '<button class="try" id="choose">Choose another game</button>' : '') +
    '<p class="note">' + (id === 'A' ? 'Fresh cards every run.' : 'This preview stays on 17 Dec.') + ' Reload to reset scores.</p></section>');
  byId('back').onclick = exitGame;
  if (id === 'C') {
    fridgeIndex = (fridgeIndex+1) % fridgeOrders.length;
    byId('again').textContent = 'Play order ' + (fridgeIndex+1) + ' of ' + fridgeOrders.length;
  }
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
