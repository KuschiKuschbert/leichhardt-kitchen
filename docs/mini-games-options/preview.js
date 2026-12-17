// The two earlier games keep the original playtest date.
// All five trials use the same entry and exit, with separate scores.
'use strict';
const root = document.querySelector('#game');
const day = '17 Dec';
const daySeed = 20261217;
const catalogue = {
  E: { title: 'Pass Panic', kind: 'Kitchen rush', pose: 'flip', icons: [0,1],
    pitch: '90 seconds. Solo or together.',
    rule: 'Prep the food, then tap a ticket to plate.',
    engine: 'rush' },
  A: { title: 'Pantry Pairs', kind: 'Memory', pose: 'recipe-reading', icons: [2, 4],
    pitch: 'Five levels. Fresh cards every run.',
    rule: 'Match pairs in a row for extra points. Finish within the turn target for 100 more.',
    rivals: [4400, 4050, 3775, 3525] },
  B: { title: 'Burger Drop', kind: 'Timing', pose: 'burger', icons: [0, 1],
    pitch: 'Ten drops. Four hot layers.',
    rule: 'Hit the striped zone for a streak. It shifts and shrinks as the layers speed up.',
    engine: 'burger' },
  C: { title: 'Fridge Raid', kind: 'Strategy', pose: 'ready-to-cook', icons: [3, 5],
    pitch: '18 orders. Seven moves each.',
    rule: 'Tap a group of 2+ matching foods that share an edge.',
    engine: 'raid' },
  D: { title: 'Chef’s Code', kind: 'Logic · Hard', pose: 'build', icons: [4, 2],
    pitch: 'Solve five clues. One order fits.',
    rule: 'Put the foods in order from left to right. Wrong guesses cost 25. Hints cost 50. Penalties stay on replay. Undo is free.',
    rivals: [475, 450, 400, 300] }
};
// The separate council preview uses the same rounds as the full playtest.
const shortlist = root.hasAttribute('data-shortlist');
const games = shortlist ? {
  E: catalogue.E,
  B: catalogue.B,
  C: catalogue.C
} : catalogue;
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
  if (shortlist) return arcadeMenu(secret);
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
    '<button class="try" id="match">Enter challenge</button>'+
    '<p class="note">The three new games keep local scores. Pantry Pairs and Chef’s Code still use practice rivals.</p></section>');
  byId('match').onclick = () => challengePage();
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
  else {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    menu();
  }
}
function route() {
  const id = location.hash.slice(1);
  fromHome = false;
  if (id === 'home') home();
  else if (Object.hasOwn(games, id)) {
    if (!games[id].engine || !restoreGame(id)) play(id);
  }
  else if (id.startsWith('match-')) openMatch(id.slice(6));
  else menu();
}
window.addEventListener('popstate', route);
window.addEventListener('keydown', e => {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  if (e.key === 'Escape' && !e.repeat && byId('back')) exitGame();
});
function home() {
  current = null;
  fromHome = true;
  show(gameBar('Home preview', 'All games') +
    '<section class="secret"><h1>Find the golden egg</h1><p>Keep tapping the little chef.<br>He’s hiding something.</p>' +
    '<div class="phone"><img alt="Example Kitchen Book Home" src="home-390.png">' +
    '<span id="kitchen-quips" role="status" aria-atomic="true"></span>' +
    '<button aria-label="Kitchen mascot, play again" id="mascot"></button></div></section>', '#mascot');
  byId('back').onclick = exitGame;
  const btn = byId('mascot'), quip = byId('kitchen-quips');
  const jokeKey = 'jokes.' + alias;
  let taps = 0, timer, joke, actor;
  function stopActor() { if (actor) { actor.stop(); actor = null; } }
  function reset() {
    clearTimeout(timer);
    stopActor();
    taps = 0;
    btn.className = '';
    btn.replaceChildren();
    quip.textContent = '';
    btn.setAttribute('aria-label','Kitchen mascot, play again');
  }
  btn.onclick = () => {
    if (taps === 7) { practiceStats('visits'); return menu(true); }
    btn.className = 'changed';
    practiceStats('mascot', ++taps);
    if (taps === 1) btn.innerHTML = mascot('flip');
    clearTimeout(timer);
    if (taps === 4) {
      let seen;
      try { seen = JSON.parse(loadLocal(jokeKey)); } catch { seen = []; }
      joke = window.LK_MASCOT.drawJoke(seen);
      saveLocal(jokeKey, JSON.stringify(joke.seen));
      const sheet = '../../art/mascot/' + joke.pose + '-sheet-compact.webp';
      actor = window.LK_MASCOT.jokeActor(btn, joke, sheet, btn.querySelector('img'));
    }
    if (taps >= 4 && taps < 7) {
      actor.say(taps - 4);
    }
    quip.textContent = taps >= 4 && taps < 7 ? joke.lines[taps - 4] : '';
    // The picture has a fixed bubble. A fallback font can be wider while Caveat loads.
    quip.style.fontSize = '';
    if (quip.textContent && quip.scrollWidth > quip.clientWidth) {
      quip.style.fontSize = (5 * quip.clientWidth / quip.scrollWidth) + 'cqw';
    }
    if (taps === 7) {
      stopActor();
      btn.innerHTML = '<span id="hatch">' + goldenEgg + 'Play</span>';
      btn.setAttribute('aria-label','Play the daily games');
    }
    timer = setTimeout(reset, taps === 7 ? 12000 : taps >= 4 ? 3000 : 2000);
  };
  function elsewhere(e) { if (!btn.contains(e.target)) reset(); }
  document.addEventListener('pointerdown', elsewhere);
  document.addEventListener('visibilitychange', reset);
  cleanUp = () => {
    clearTimeout(timer);
    stopActor();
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
  if (g.engine) return playArcade(id);
  const rule = g.rule;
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
  if (id === 'A') {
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
window.LK_MASCOT.gameTaps(root, () => !byId('mascot') && practiceStats('games'));
route();
