import { food, foodNames } from './art.js?v=1';

// Each order has a 5 × 5 layout, quantities for foods 0 onwards and the
// highest group + combo total attainable while filling the order in seven moves.
// Every legal path lasts seven moves. The share that fill the order decreases
// from 840/1260 to 20/4084. A mirror and a relabelling preserve every path.
const raidOrders = [
  // Starter
  ['4323201202101042130003314', [4,4], 63],
  ['3002211120041201221443303', [4,5], 95],
  ['3240002123310131300211424', [5,5], 84],
  ['3130211011204111340212400', [5,6], 112],
  ['3404012433110423130122201', [4,6], 114],
  ['1432000210120130211204343', [6,6], 68],
  // Main
  ['1330303020144011201122422', [4,4,3], 120],
  ['0121300414312310423312200', [5,4,3], 96],
  ['1122420423123401103032034', [4,4,5], 125],
  ['2443121411132302201030020', [6,4,4], 118],
  ['0021401121103231202342141', [4,6,5], 107],
  ['1001420130211204423332021', [5,5,5], 84],
  // Feast
  ['4340020230321230110004211', [4,3,3,3], 83],
  ['0403343211421310201004122', [4,4,3,3], 120],
  ['0123431222304110400014132', [5,4,3,3], 68],
  ['2340210142302341201120013', [4,4,4,4], 75],
  ['1322010303211404122030241', [5,5,4,3], 66],
  ['4302231214021141320010430', [6,5,4,3], 114]
];
export const raidCount = raidOrders.length;

function raidDeal(level, rng) {
  const [layout, targets, peak] = raidOrders[level];
  const foods = foodNames.map((_,i) => i);
  for (let i = foods.length - 1; i > 0; i--) {
    const j = rng(i+1);
    [foods[i],foods[j]] = [foods[j],foods[i]];
  }
  const mirror = rng(2);
  const tiles = Array.from(layout, (digit,i) => Number(mirror ? layout[i+4-2*(i%5)] : digit));
  return {
    foods, tiles, targets, left:targets, peak, moves:0, streak:0, longest:0,
    groups:0, combo:0, collected:0
  };
}

// Keep old boards intact. Undo restores the score, combo and order together.
function raidMove(state, index) {
  const {tiles} = state;
  const id = tiles[index];
  if (id == null || state.moves >= 7) return null;
  const group = new Set([index]);
  for (const i of group) {
    for (const j of [i-5, i+5, i-1, i+1]) {
      if (Math.abs(i-j) === 1 && Math.floor(i/5) !== Math.floor(j/5)) continue;
      if (tiles[j] === id) group.add(j);
    }
  }
  const size = group.size;
  if (size < 2) return null;
  const next = Array(25).fill(null);
  const falls = [];
  for (let col=0; col<5; col++) {
    let to = 20 + col;
    for (let i = to; i >= 0; i -= 5) {
      if (tiles[i] === null || group.has(i)) continue;
      next[to] = tiles[i];
      if (i !== to) falls[to] = (to-i)/5;
      to -= 5;
    }
  }
  const left = state.left.slice();
  const collected = Math.min(left[id] || 0, size);
  if (collected) left[id] -= collected;
  const streak = size >= 3 ? state.streak + 1 : 0;
  return {
    ...state, tiles:next, group, index, falls, left, streak, moves:state.moves+1,
    longest:Math.max(streak,state.longest), collected:state.collected + collected,
    groups:state.groups + size*size, combo:state.combo + Math.max(0,streak-1)*6
  };
}

function raidTally(state) {
  // Ten per requested item, 175 for the whole order, size squared per group.
  // Consecutive groups of 3+ earn 6, 12, 18... extra. Round the running sum
  // so even fractional shares add up to exactly the displayed score.
  const filled = state.left.every(n => !n);
  const orderBonus = 175;
  const limit = 10 * state.targets.reduce((a,b) => a+b) + orderBonus + state.peak;
  let raw = 0, score = 0;
  const breakdown = [
    ['Food collected', state.collected*10], ['Full order', filled ? orderBonus : 0],
    ['Groups', state.groups], ['Combos', state.combo]
  ].map(([label,value]) => {
    const before = score;
    raw += value;
    score = Math.round(100000 * raw / limit);
    return [label,score-before];
  });
  return {filled, score, breakdown};
}

export function fridgeRaid(board, end, run) {
  const { celebrate, reduced } = run;
  const sheet = board.closest('.sheet');
  const level = run.level;
  const history = [raidDeal(level, run.rng)];
  const {foods,targets} = history[0];
  const title = ['Starter','Main','Feast'][Math.floor(level/6)];
  const action = sheet.querySelector('#action');
  const reply = sheet.querySelector('#reply');
  const turn = sheet.querySelector('#turn');
  const points = sheet.querySelector('#points');
  let lastTap = -Infinity;
  sheet.classList.add('raid');
  sheet.querySelector('.head .eyebrow').textContent = title + ' · Order ' + (level+1) + ' of ' + raidCount;
  sheet.querySelector('.head + p').textContent = 'Tap 2+ matching foods touching sides. Clear groups of 3+ in a row for a combo.';
  board.className = 'grid pop';
  board.setAttribute('role','group');
  board.setAttribute('aria-label','Fridge. Use the arrow keys to move. Space to clear a group.');
  const ticket = document.createElement('div');
  ticket.className = 'ticket';
  ticket.innerHTML = '<strong></strong>' + targets.map((n,i) =>
    '<span>' + food(foods[i]) + '<b></b><i aria-hidden="true"></i></span>').join('');
  board.before(ticket);
  const goals = [...ticket.querySelectorAll('span')];
  const undo = document.createElement('button');
  undo.id = 'undo';
  undo.className = 'second';
  undo.textContent = 'Undo move';
  action.append(undo);
  const buttons = history[0].tiles.map((_,i) => {
    const btn = document.createElement('button');
    btn.tabIndex = i ? -1 : 0;
    btn.onclick = () => clearGroup(i);
    board.append(btn);
    return btn;
  });

  function paint(state, message) {
    const {score, filled, breakdown} = raidTally(state);
    const done = state.moves === 7;
    const remaining = 7 - state.moves;
    turn.textContent = done ? 'Round over' : remaining + (remaining === 1 ? ' move left' : ' moves left');
    points.textContent = run.format(score) + ' pts';
    undo.disabled = !state.moves;
    reply.textContent = message;
    board.classList.toggle('finished',done);
    ticket.querySelector('strong').textContent = filled ? 'Filled ✓' : 'Fill order';
    goals.forEach((goal,i) => {
      const need = targets[i];
      const qty = need-state.left[i];
      const tick = qty === need;
      goal.classList.toggle('met',tick);
      goal.querySelector('b').innerHTML = '<span class="sr">' + foodNames[foods[i]] + ' </span>' +
        (tick ? '✓ ' : '') + qty + '/' + need;
      goal.style.setProperty('--got', 100*qty/need + '%');
    });
    buttons.forEach((btn,i) => {
      const id = state.tiles[i];
      const empty = id === null;
      btn.className = empty ? 'tile empty' : 'tile';
      btn.disabled = done;
      btn.setAttribute('aria-label', (empty ? 'Empty' : foodNames[foods[id]]) +
        ', row ' + (Math.floor(i/5)+1) + ', column ' + (i%5+1));
      btn.innerHTML = empty ? '' : food(foods[id]);
    });
    if (done) {
      const summary = (filled ? 'Order filled' : 'Order incomplete') +
        (state.longest > 1 ? ' · Best combo ×' + state.longest : '');
      end({score, summary, breakdown, tip: score === 100000 ? 'Perfect order. You hit the highest possible score.' :
        filled ? 'Bigger groups earn more. Each group of 3+ keeps a combo going.' :
        'A full order earns a bonus. Only foods on the ticket count towards it.'});
    }
  }

  function clearGroup(i) {
    const before = history.at(-1);
    const t = performance.now();
    if (t-lastTap < 230 || before.moves >= 7) return;
    const next = raidMove(before,i);
    if (!next) {
      reply.textContent = before.tiles[i] === null ? 'Empty shelf. No move used.' : 'No match. Find two touching sides.';
      run.sound('bad');
      return;
    }
    lastTap = t;
    const result = raidTally(next);
    const gained = result.score - raidTally(before).score;
    const done = next.moves === 7;
    const combo = next.streak > 1;
    const name = foodNames[foods[before.tiles[i]]];
    let hit = name + ' × ' + next.group.size;
    if (combo) hit = 'Combo ×' + next.streak + '!';
    if (result.filled && (done || before.left.some(Boolean))) hit = 'Order filled!';
    if (done && !result.filled) hit = 'Order incomplete';
    history.push(next);
    paint(next, hit + '  +' + run.format(gained));
    if (done && result.filled) run.sound('win');
    else if (combo) run.sound('combo');
    else run.sound(next.group.size >= 4 ? 'perfect' : 'good');
    if (reduced.matches) return;
    celebrate(buttons[i], gained);
    next.group.forEach(j => {
      const fly = document.createElement('span');
      fly.className = 'raid-lift';
      fly.setAttribute('aria-hidden','true');
      fly.innerHTML = food(foods[before.tiles[i]]);
      buttons[j].append(fly);
      fly.onanimationend = () => fly.remove();
    });
    next.falls.forEach((rows,j) => buttons[j].querySelector('svg').animate([
      {translate:'0 -' + rows*130 + '%', opacity:.2}, {translate:'0 5%', offset:.84}, {translate:'0 0'}
    ], {duration:215, easing:'ease-in'}));
    if (combo) points.animate([{scale:1},{scale:1.14},{scale:1}], {duration:220});
  }

  function clearEffects() {
    sheet.parentNode?.querySelectorAll('.burst').forEach(el => el.remove());
    points.getAnimations().forEach(anim => anim.cancel());
  }
  undo.onclick = () => {
    if (history.length < 2) return;
    const removed = history.pop();
    action.querySelector('#go')?.remove();
    clearEffects();
    lastTap = -Infinity;
    paint(history.at(-1), 'Move undone.');
    run.sound('tap');
    buttons[removed.index].focus({preventScroll:true});
  };
  board.onkeydown = e => {
    const i = buttons.indexOf(e.target);
    const delta = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-5, ArrowDown:5 }[e.key];
    if (!delta || i < 0) return;
    e.preventDefault();
    if (Math.abs(delta) === 1 && Math.floor(i/5) !== Math.floor((i+delta)/5)) return;
    buttons[i+delta]?.focus();
  };
  board.onfocusin = e => {
    for (const btn of buttons) btn.tabIndex = btn === e.target ? 0 : -1;
  };
  paint(history[0],'Fill the order. Food drops into gaps.');
  return clearEffects;
}
