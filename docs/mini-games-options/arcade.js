// The three daily games share one scorecard. The book and the network see no scores.
'use strict';
const crew = [['Sunny',1],['Pickle',3],['Buttons',2],['Cheddar',4],['Roma',0],['Crumbs',8],['Zest',7],['Sprout',10]];
const numberAU = new Intl.NumberFormat('en-AU');
const pointsText = n => numberAU.format(n);
const localDay = new Intl.DateTimeFormat('en-AU', {timeZone:'Australia/Brisbane',day:'2-digit',month:'2-digit',year:'numeric'});
const storagePrefix = 'kb.secret.arcade.v1.';
let alias = 0, orderIndex = 0, storageWorks = true, soundOn = false, audioBus;
const localCache = new Map();

function statRow(id, title, stats) {
  const labels = {mascot:'Mascot taps', games:'Game taps', jokes:'Jokes', unlocks:'Unlocks', rounds:'Rounds'};
  const visits = stats ? pointsText(stats.visits)+(stats.visits===1?' visit':' visits') : 'Connecting…';
  return '<section class="totals" id="'+id+'"><h2>'+title+' · '+visits+'</h2><dl>'+
    Object.entries(labels).map(([key,label])=>'<div><dt>'+label+'</dt><dd data-stat="'+key+'">'+(stats ? pointsText(stats[key]) : '…')+'</dd></div>').join('')+
    '</dl></section>';
}

function practiceStats(event, choice) {
  const key = 'activity.' + alias;
  let previous;
  try { previous = JSON.parse(loadLocal(key)); } catch { previous = null; }
  const totals = window.LK_MASCOT.tally(previous, event, choice);
  if (event) {
    saveLocal(key, JSON.stringify(totals));
    practiceKitchen(event, choice);
  }
  return totals;
}

// The study has no real staff or shared database. Combine today's practice
// nicknames on this phone and start a fresh kitchen total at Brisbane midnight.
function practiceKitchen(event, choice) {
  const date = gameDate();
  let record;
  try { record = JSON.parse(loadLocal('kitchen')); } catch { record = null; }
  const totals = window.LK_MASCOT.tally(record?.date === date ? record.totals : null, event, choice);
  if (event) saveLocal('kitchen', JSON.stringify({date,totals}));
  return totals;
}

function gameDate() {
  const [d,m,y] = localDay.format(new Date()).split('/');
  return Number(y+m+d);
}
function dayText(date) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return date%100 + ' ' + months[Math.floor(date/100)%100-1];
}
function gameRef(id, mode = 'solo', level = 0, date = gameDate()) {
  return {id, mode, level, date};
}
function category(ref) {
  return ref.id === 'E' ? (ref.mode === 'pair' ? 'Pairs' : 'Solo') :
    ref.id === 'C' ? 'Order ' + (ref.level+1) : 'Ten layers';
}
function playerName(player, ref) {
  return (ref.mode==='pair' ? 'Team ' : '') + crew[player][0];
}
function loadLocal(key) {
  if (storageWorks) {
    try {
      const value = localStorage.getItem(storagePrefix+key);
      if (value !== null) localCache.set(key,value);
      return value;
    } catch { storageWorks = false; }
  }
  return localCache.get(key) ?? null;
}
function saveLocal(key, value) {
  localCache.set(key, String(value));
  if (storageWorks) {
    try { localStorage.setItem(storagePrefix+key,String(value)); }
    catch { storageWorks = false; }
  }
}
// Store only the most recent challenge date for each game, mode, order and alias.
// A link to an older challenge is a friendly rematch, never a new daily record.
function scoreKey(ref, player) {
  return [ref.id, ref.mode, ref.level, player].join('.');
}
function chooseAlias(value) {
  alias = value;
  saveLocal('player',value);
}
const lastPlayer = Number(loadLocal('player'));
if (Number.isInteger(lastPlayer) && crew[lastPlayer]) alias = lastPlayer;

function high(ref, player = alias) {
  const entry = loadLocal(scoreKey(ref, player));
  if (entry === null) return null;
  const [date, score] = entry.split('/').map(Number);
  return date===ref.date && Number.isInteger(score) && score>=0 && score<=100000 ? score : null;
}
function record(ref, player, score) {
  practiceStats('rounds');
  const previous = high(ref,player);
  const eligible = ref.date === gameDate();
  const improved = eligible && (previous === null || previous < score);
  if (improved) saveLocal(scoreKey(ref,player),ref.date+'/'+score);
  return {previous, eligible, improved};
}
function boardRows(ref) {
  return crew.map((_,i)=>({i, score:high(ref,i)})).filter(x=>x.score!==null).sort((a,b)=>b.score-a.score);
}
function award(score) {
  if (score===100000) return 'Golden egg';
  if (score>=75000) return 'Gold';
  if (score>=50000) return 'Silver';
  if (score>=25000) return 'Bronze';
  return 'In training';
}
function nextAward(score) {
  const next = [25000,50000,75000,100000].find(n=>n>score);
  return next ? pointsText(next-score) + ' to ' + award(next) : 'All four medals earned';
}

// Short, optional kitchen chimes. Unlock only after the player enables sound.
function arcadeSound(kind) {
  if (!soundOn || !audioBus || document.hidden) return;
  const tones = {tap:[430],good:[550,740],perfect:[660,880,1320],bad:[247,165],win:[523,659,784,1047],combo:[740,988,1175]};
  (tones[kind] || tones.tap).forEach((hz,i)=>{
    const at = audioBus.currentTime + i*.065;
    const tone = audioBus.createOscillator(), gain = audioBus.createGain();
    tone.frequency.value = hz;
    tone.type = kind==='bad' ? 'triangle' : 'sine';
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(.055,at+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.15);
    tone.connect(gain).connect(audioBus.destination);
    tone.start(at);
    tone.stop(at+.16);
  });
}
function wireSound() {
  const btn = byId('sound');
  if (!btn) return;
  function paintSound() {
    btn.setAttribute('aria-pressed',String(soundOn));
    btn.setAttribute('aria-label',soundOn ? 'Mute game sounds' : 'Turn on game sounds');
    btn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3z"/>' +
      (soundOn ? '<path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>' : '<path d="M16 9l6 6m-6 0 6-6"/>') + '</svg>';
  }
  paintSound();
  btn.onclick = async () => {
    try {
      if (!audioBus) audioBus = new (window.AudioContext || window.webkitAudioContext)();
      if (!soundOn) await audioBus.resume();
      soundOn = !soundOn;
      paintSound();
      if (soundOn) arcadeSound('good');
    } catch {
      soundOn = false;
      btn.textContent = 'Muted';
      btn.disabled = true;
    }
  };
}
// Restarting a loaded round must never change its order, alias or scoring group.
function restoreGame(id) {
  const state = history.state?.arcade;
  if (!state || state.ref.id !== id) return false;
  alias = state.player;
  playArcade(id,state.ref,state.rival);
  return true;
}
function startRun(ref, rival = null) {
  if (!fromHome && !location.hash) history.pushState({trial:true}, '', '#'+ref.id);
  playArcade(ref.id,ref,rival);
}
function playArcade(id, ref = gameRef(id), rival = null) {
  current = id;
  const g = games[id], player = alias;
  if (id==='C') orderIndex = ref.level;
  if (!fromHome) {
    history.replaceState({trial:!!history.state?.trial, arcade:{ref,player,rival}}, '', '#'+id);
  }
  const personal = high(ref,player);
  const seed = (Math.imul(ref.date, 2654435761) ^ Math.imul(ref.level+1, 1597334677) ^ id.charCodeAt(0)) >>> 0;
  const run = {...ref,seed,rng:generator(seed),best:personal ?? 0,sound:arcadeSound,format:pointsText};
  const group = id==='E' ? category(ref) : playerName(player,ref);
  const label = rival ? targetText(rival.score) : dayText(ref.date) + ' · ' + group;
  show('<header class="top game-top"><button id="back">← Exit game</button><span class="stamp">'+label+'</span><button id="sound"></button></header>' +
    '<section class="sheet paper"><div class="head"><div><span class="eyebrow">' + g.kind + '</span><h1>' + g.title + '</h1></div>' + mascot(g.pose) + '</div>' +
    '<p>' + g.rule + '</p><div class="score"><span id="turn"></span><strong id="points">0 pts</strong>' +
    '<span class="count">' + (personal === null ? 'First go' : 'Best '+pointsText(personal)) + '</span></div>' +
    '<div id="board"></div><p role="status" id="reply"></p><div id="action"></div></section>');
  byId('back').onclick = exitGame;
  wireSound();
  const board = byId('board');
  const engine = {E:passPanic, B:burgerDrop, C:fridgeRaid}[id];
  function end(result) {
    if (!board.isConnected || byId('go')) return;
    const btn = document.createElement('button');
    btn.className = 'primary';
    btn.id = 'go';
    btn.textContent = 'See results';
    // Only Fridge Raid allows Undo on the final move. Its result is provisional until confirmed.
    const final = id==='C' ? null : record(ref,player,result.score);
    btn.onclick = () => {
      if (!btn.isConnected) return;
      const saved = final || record(ref,player,result.score);
      showReceipt(ref,player,result,saved,rival);
    };
    byId('action').append(btn);
    btn.focus({preventScroll:true});
    btn.scrollIntoView({block:'nearest'});
  }
  cleanUp = engine(board, end, run) || (()=>{});
}

function kitchenPoster(id) {
  let art;
  if (id === 'E') {
    art = '<div class="mini-chef">'+galleyChef()+'</div>' + food(0) + food(1);
  } else if (id === 'B') {
    const stack = ['base','patty','cheese','lettuce','tomato','bun'].map((type,i)=>
      '<g transform="translate(' + [0,-2,2,-2,3,0][i] + ' ' + [98,81,69,55,41,0][i]+')">'+fillings[type]+'</g>').join('');
    art = '<div class="mini-burger">'+svgArt(stack,'-6 -3 152 136')+'</div>';
  } else {
    art = '<div class="mini-fridge">'+[0,0,6,7,10,6,7,2,2].map(i=>'<span>'+food(i)+'</span>').join('')+'</div>';
  }
  return '<div class="poster-art art-'+id+'" aria-hidden="true"><i>✦</i>'+art+'<i>✦</i></div>';
}
function person() {
  return '<button id="player" aria-label="Choose player. Now '+crew[alias][0]+'">'+food(crew[alias][1])+crew[alias][0]+' <span>⌄</span></button>';
}
function targetText(score) {
  return (score===100000?'Match ':'Beat ')+pointsText(score);
}
function menuTag(ref, fallback) {
  const score = high(ref);
  return score===null ? fallback : 'Best '+pointsText(score);
}
function arcadeMenu(secret) {
  const ref = gameRef('C','solo',orderIndex);
  const stamp = '<span class="mini-brand">'+goldenEgg+' Kitchen Book</span>';
  const art = (id,tag,pitch,buttons) => '<article class="arcade-card paper">'+ kitchenPoster(id)+
    '<div><span class="eyebrow">'+tag+'</span><h2>'+games[id].title+'</h2><p>'+pitch+'</p><div class="plays">'+buttons+'</div></div></article>';
  const playButton = (id,label) => '<button class="primary" data-game="'+id+'" aria-label="Play '+games[id].title+(id==='B'?'':' '+label)+'">'+label+' <span>▶</span></button>';
  show('<header class="top arcade-top">'+(secret ? '<button id="back">← Home</button>' : stamp) +person()+'<button id="sound"></button></header>' +
    '<section class="arcade"><div class="mast"><h1>'+(secret ? 'Ann' : crew[alias][0])+'’s secret menu</h1><span>'+dayText(ref.date)+' · Daily games</span></div>' +
    '<div class="arcade-list">'+
    art('E', 'Kitchen rush · 90s','Solo or two on one phone.',playButton('E','Solo')+'<button class="second" id="pairs">Pairs</button>') +
    art('B','Timing · '+menuTag(gameRef('B'),'10 layers'),'Hit all four hot layers.',playButton('B','Play')) +
    art('C','Strategy · '+menuTag(ref,'18 orders'),'Fill the order in seven moves.',playButton('C','Order '+(orderIndex+1))+'<button class="second" id="levels">Pick order</button>')+
    '</div><div class="menu-tools"><button id="scores">'+trophyIcon()+' Kitchen ladder</button><button id="match">Enter challenge</button></div>'+
    statRow('chef-stats','On this phone',practiceStats())+statRow('kitchen-stats','Practice kitchen today',practiceKitchen())+
    '<button class="try score-guide" id="medals">How to earn medals · 100,000 max</button>'+
    '<p class="fine share-note">Practice only. The kitchen total combines all nicknames on this phone.</p>'+
    (secret ? '' : '<button class="try" id="secret">Try the hidden entrance on Home →</button>')+'</section>');
  wireSound();
  if (secret) byId('back').onclick = home;
  else byId('secret').onclick = () => enter('home');
  root.querySelectorAll('[data-game]').forEach(btn=>btn.onclick=()=>{
    const id = btn.dataset.game;
    startRun(gameRef(id,'solo',id==='C' ? orderIndex : 0));
  });
  byId('pairs').onclick = () => startRun(gameRef('E','pair'));
  byId('levels').onclick = pickOrder;
  byId('medals').onclick = medalGuide;
  byId('scores').onclick = () => ladderPage(gameRef('E'));
  byId('match').onclick = () => challengePage();
  byId('player').onclick = () => pickPlayer(backToMenu);
}
function backToMenu() {
  if (!fromHome && location.hash) history.replaceState(null,'',location.pathname + location.search);
  menu(fromHome);
}
function trophyIcon() {
  return svgArt('<path d="M15 11H5V18Q5 30 21 30M45 11H55V18Q55 30 39 30M30 31V49M15 53H45" stroke="currentColor" stroke-width="5"/><path fill="#ffd466" d="M14 6H46V15Q45 35 30 37Q15 35 14 15Z"/><path fill="#fff5be" d="M30 11L33 17L40 18L35 23L36 29L30 26L24 29L25 23L20 18L27 17Z" stroke-width="2"/>');
}

function panel(title, body, back = backToMenu, backText = 'Menu') {
  show(gameBar('The secret menu',backText) + '<section class="sheet paper page"><h1>'+title+'</h1>'+body+'</section>');
  byId('back').onclick = back;
}
function pickPlayer(done, ref = null, excluded = -1, selected = alias) {
  panel(ref?.mode==='pair'?'Choose a team':'Who’s playing?',
    '<p>Pick a kitchen name for this round. Scores stay on this device.</p><div class="names">'+
    crew.map(([name,icon],i)=>i===excluded ? '' : '<button class="second" data-player="'+i+'" aria-pressed="'+(selected===i)+'">'+
      food(icon)+'<span>'+(ref?.mode==='pair'?'Team ':'')+name+'</span></button>').join('')+'</div>' +
    '<p class="fine">Use different names to compare scores on one phone.</p>', () => done(), 'Back');
  root.querySelectorAll('[data-player]').forEach(btn=>btn.onclick=()=>{
    const choice = Number(btn.dataset.player);
    if (excluded===-1) chooseAlias(choice);
    arcadeSound('tap');
    done(choice);
  });
}
function medalGuide() {
  const daily = gameRef('C','solo',orderIndex);
  const marks = [gameRef('E'),gameRef('E','pair'),gameRef('B'),daily].map(ref=>{
    const value = high(ref);
    return '<div><span>'+games[ref.id].title+(ref.id==='B' ? '' : ' · '+category(ref))+'</span><b>'+
      (value===null ? 'Unplayed' : award(value)+' · '+pointsText(value))+'</b></div>';
  }).join('');
  panel('Chase the golden egg',
    '<p>Each round is worth up to 100,000. Your best score counts once per challenge.</p>'+
    '<div class="thresholds">'+[25000,50000,75000,100000].map(n=>
      '<div><b>'+pointsText(n)+'</b>'+award(n)+'</div>').join('')+'</div>'+
    '<h2>'+crew[alias][0]+' today</h2><div class="itemised">'+marks+'</div>'+
    '<div class="score-rules"><p><b>Pass Panic</b> Serve a special for 1,800 extra. Flip on gold for 900 on delivery. Serve three dishes in a chain to speed up the board and sink.</p>'+
    '<p><b>Burger Drop</b> Get up to 7,200 per drop for accuracy. Each hit after the first in a streak adds 2,000. Hit a hot layer on its first pass for 2,500.</p>'+
    '<p><b>Fridge Raid</b> Fill the order for gold. Clear big groups and chain groups of three or more. Every order has a perfect solution.</p></div>'+
    '<button class="primary" id="ladder">Kitchen ladder</button>');
  byId('ladder').onclick = () => ladderPage(gameRef('E'));
}
function pickOrder() {
  const tiers = ['Starter','Main','Feast'];
  panel('Choose an order','<p>Seven moves. More foods to collect as you go. Pick any order to start.</p>'+
    tiers.map((tier,t)=>'<div class="order-tier"><h2>'+tier+' <small>· '+(2+t)+' foods</small></h2><div>'+
    Array.from({length:6},(_,i)=>{
      const level = i+t*6, score = high(gameRef('C','solo',level));
      return '<button class="second" data-order="'+level+'"><b>'+(level+1)+'</b><span>' +
        (score===null ? 'Play' : pointsText(score))+'</span></button>';
    }).join('')+'</div></div>').join(''));
  root.querySelectorAll('[data-order]').forEach(btn=>btn.onclick=()=>{
    orderIndex = Number(btn.dataset.order);
    startRun(gameRef('C','solo',orderIndex));
  });
}
function rankList(ref, player) {
  const rows = boardRows(ref);
  if (!rows.length) return '<p class="no-score">No scores here yet. Set the first one!</p>';
  let rank = 0;
  return '<ol class="ladder">'+rows.map(({i,score},j)=>{
    if (!j || rows[j-1].score !== score) rank = j+1;
    return '<li class="'+(i===player?'you':'')+'"><b>#'+rank+'</b><span>'+food(crew[i][1])+playerName(i,ref)+'</span><b>'+pointsText(score)+'</b></li>';
  }).join('')+'</ol>';
}
function storageMessage() {
  return storageWorks ? 'Today’s bests on this device. Ties share a place.' : 'Storage unavailable. Scores last until you reload.';
}
function ladderPage(ref) {
  const refs = [gameRef('E'),gameRef('E','pair'),gameRef('B'),gameRef('C','solo',orderIndex)];
  const tab = ref.id==='C'?3:ref.id==='B'?2:ref.mode==='pair'?1:0;
  panel('Kitchen ladder',
    '<div class="rank-tabs">'+['Rush solo','Rush pairs','Burger','Fridge'].map((name,i)=>
      '<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+name+'</button>').join('')+'</div>'+
    '<h2>'+games[ref.id].title+' · '+category(ref)+'</h2>'+
    (tab===3 ? '<label class="level-select">Compare order <select id="number">'+
      Array.from({length:raidCount},(_,i)=>'<option '+(i===ref.level?'selected':'')+'>'+(i+1)+'</option>').join('')+
      '</select></label>' : '')+rankList(ref,alias)+'<p class="fine">'+storageMessage()+'</p>'+
    '<button class="primary" id="start">Play as '+playerName(alias,ref)+'</button><button class="second" id="swap">Change '+(tab===1?'team':'player')+'</button>');
  root.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>ladderPage(refs[Number(btn.dataset.tab)]));
  if (tab===3) byId('number').onchange = e=>{
    orderIndex = Number(e.target.value)-1;
    ladderPage(gameRef('C','solo',orderIndex));
  };
  byId('start').onclick = () => startRun(gameRef(ref.id, ref.mode, ref.level));
  byId('swap').onclick = () => pickPlayer(()=>ladderPage(ref),ref);
}
function showReceipt(ref,player,result,saved,rival) {
  const {score,summary,breakdown,tip} = result;
  const {previous, eligible, improved} = saved;
  const target = rival?.score ?? previous;
  const title = rival ? (score>target?'You beat the challenge!':score===target?'It’s a tie!':'Challenge complete') :
    score===100000?'Perfect round!' : improved && previous!==null?'New personal best!':'Round complete';
  const vs = rival ? playerName(rival.player,ref)+' · '+pointsText(target) : 'Previous best · '+pointsText(target);
  const delta = target===null ? '' : '<div class="compare">'+vs+' <b>'+(score===target?'Tie':(score>target?'+':'−')+pointsText(Math.abs(score-target)))+'</b></div>';
  const tags = games[ref.id].title+' · '+category(ref);
  show(gameBar(dayText(ref.date)+' · '+playerName(player,ref)) +
    '<section class="sheet paper receipt"><span class="eyebrow">'+tags+'</span><h1>'+title+'</h1>'+
    '<div class="prize">'+(score===100000?goldenEgg:trophyIcon())+'<div><div class="total">'+pointsText(score)+'</div><b>'+award(score)+'</b></div></div>'+
    '<div class="medal-track"><i style="width:'+score/1000+'%"></i></div><p class="threshold">'+nextAward(score)+'</p>'+
    '<p class="recap">'+summary+'</p>'+delta+
    '<div class="itemised">'+breakdown.map(([label,value])=>'<div><span>'+label+'</span><b>'+pointsText(value)+'</b></div>').join('')+'</div>'+
    (score<100000 ? '<p class="advice">'+tip+'</p>' : '')+
    '<div class="retry"><button class="primary" id="again">Play again</button>'+
    (ref.id==='C' ? '<button class="second" id="next-order">'+(ref.level+1===raidCount?'Order 1':'Next order')+' →</button>':'')+'</div>'+
    '<div class="retry"><button class="second" id="duel">Challenge a mate</button><button class="second" id="versus">Pass the phone</button></div>'+
    (eligible ? '<details><summary>Kitchen ladder · '+category(ref)+'</summary>'+rankList(ref,player)+'<p class="fine">'+storageMessage()+'</p></details>' :
      '<p class="fine">Past round. This score stays off today’s ladder.</p>')+
    (!storageWorks ? '<p class="fine">Storage unavailable. Scores last until reload.</p>' : '')+
    '<button id="choose" class="try">Choose another game</button></section>');
  byId('back').onclick = exitGame;
  byId('choose').onclick = backToMenu;
  byId('again').onclick = () => playArcade(ref.id,ref,rival);
  if (byId('next-order')) byId('next-order').onclick = () => {
    orderIndex = (ref.level+1)%raidCount;
    playArcade('C',gameRef('C','solo',orderIndex));
  };
  const returnHere = () => showReceipt(ref,player,result,saved,rival);
  byId('duel').onclick = () => sendChallenge(ref,player,score,returnHere);
  byId('versus').onclick = () => passPhone(ref,player,score,returnHere);
  if (!reduced.matches) root.querySelector('.prize svg').animate([
    {transform:'scale(.45) rotate(-18deg)'},{transform:'scale(1.12) rotate(6deg)'},{transform:'none'}
  ],{duration:420,easing:'ease-out'});
}
function passPhone(ref,player,score,back) {
  panel('Pass the phone','<p>Can you '+(score===100000?'match ':'beat ')+playerName(player,ref)+' on the same round?</p><div class="goal">'+pointsText(score)+' pts</div><div class="names">'+
    crew.map(([name,icon],i)=>i===player ? '' : '<button class="second" data-rival="'+i+'">'+food(icon)+'<span>'+playerName(i,ref)+'</span></button>').join('')+
    '</div><p class="fine">Choose a different '+(ref.mode==='pair'?'team':'player')+' to start.</p>',back,'Results');
  root.querySelectorAll('[data-rival]').forEach(btn=>btn.onclick=()=>{
    chooseAlias(Number(btn.dataset.rival));
    playArcade(ref.id,ref,{score,player});
  });
}

// A short replay code carries only the date, course, preset alias and target.
// The last character catches a mistyped code. Friendly targets are unverified
// and never added to the recipient's local ladder.
const matchAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const dayZero = Date.UTC(2025,0,1);
function matchCheck(code) {
  let sum = 7;
  // Five-bit checksum. Detect substitutions and adjacent swaps in a nine-character code.
  for (const c of code) {
    sum ^= matchAlphabet.indexOf(c);
    sum = (sum<<1) ^ (sum&16 ? 0x25 : 0);
  }
  return matchAlphabet[sum];
}
function encodeMatch(ref,player,score) {
  const utc = Date.UTC(Math.floor(ref.date/10000),Math.floor(ref.date/100)%100-1,ref.date%100);
  const days = (utc-dayZero)/86400000;
  const course = ref.id==='C' ? ref.level+3 : ref.id==='B' ? 2 : ref.mode==='pair' ? 1 : 0;
  let n = ((days*32+course)*8+player)*100001+score;
  let code = '';
  for (let i=0;i<8;i++) {
    code = matchAlphabet[n%32]+code;
    n = Math.floor(n/32);
  }
  return (code+matchCheck(code)).match(/.{3}/g).join('-');
}
function decodeMatch(input) {
  const token = input.toUpperCase().replace(/[\s-]/g,'');
  if (token.length!==9 || [...token].some(c=>!matchAlphabet.includes(c)) || matchCheck(token.slice(0,8))!==token[8]) return null;
  let n = 0;
  for (const c of token.slice(0,8)) n = n*32+matchAlphabet.indexOf(c);
  const score = n%100001;
  n = Math.floor(n/100001);
  const player = n%8, course = Math.floor(n/8)%32;
  const date = Number(new Date(dayZero+Math.floor(n/256)*86400000).toISOString().slice(0,10).replaceAll('-',''));
  if (course>=raidCount+3 || date>gameDate()) return null;
  const ref = gameRef(course<2?'E':course===2?'B':'C', course===1?'pair':'solo',Math.max(0,course-3),date);
  return {ref,player,score};
}
function sendChallenge(ref,player,score,back) {
  const code = encodeMatch(ref,player,score);
  panel('Challenge a mate',
    '<p>'+games[ref.id].title+' · '+category(ref)+' · '+dayText(ref.date)+'</p>'+
    '<div class="goal">'+targetText(score)+' pts</div><p>Open the same game preview on another phone. Tap <b>Enter challenge</b> and type this code.</p>'+
    '<div class="match-code">'+code+'</div><button id="copy" class="primary">Copy challenge</button>'+
    '<p role="status" id="copy-status"></p><p class="fine">Same round and scoring. Only your game name and target travel with the code. The link needs access to this preview.</p>',back,'Results');
  const link = location.protocol==='https:' ? '\n'+location.href.split('#')[0]+'#match-'+code : '';
  const text = playerName(player,ref)+' scored '+pointsText(score)+' in '+games[ref.id].title+' ('+category(ref)+'). Can you '+(score===100000?'match':'beat')+' it? '+code+link;
  const message = byId('copy-status');
  byId('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      message.textContent = 'Copied. Paste it into your team chat.';
    } catch { message.textContent = 'Copy is unavailable. Hold the code above to copy it.'; }
  };
}
function challengePage(error = '') {
  panel('Enter challenge',
    '<p>Use the code from a mate’s scorecard to try the same round.</p><form id="redeem">'+
    '<label for="code">Challenge code</label><input id="code" maxlength="15" placeholder="ABC-DEF-GHJ" required autocomplete="off" autocapitalize="characters" spellcheck="false">'+
    '<p role="status" id="error">'+error+'</p><button class="primary">Check challenge</button></form>');
  byId('redeem').onsubmit = e=>{
    e.preventDefault();
    openMatch(byId('code').value);
  };
}
function openMatch(code, choice = alias) {
  const match = decodeMatch(code);
  if (!match) return challengePage('Check the nine characters and try again.');
  const {ref,score,player} = match;
  const selected = choice===player ? (choice+1)%crew.length : choice;
  panel(score===100000 ? 'Can you match it?' : 'Can you beat it?',
    '<p>'+games[ref.id].title+' · '+category(ref)+' · '+dayText(ref.date)+'</p>'+
    '<div class="goal">'+playerName(player,ref)+' · '+pointsText(score)+'</div>'+
    '<p>Friendly target only. '+(ref.date!==gameDate()?'This older round won’t change today’s scores.':'You’ll play the same round.')+'</p>'+
    '<button class="primary" id="accept">Play as '+playerName(selected,ref)+'</button>'+
    '<button class="second" id="switch">Change '+(ref.mode==='pair'?'team':'player')+'</button>');
  byId('accept').onclick = () => {
    chooseAlias(selected);
    startRun(ref,{score,player});
  };
  byId('switch').onclick = () => pickPlayer((next=selected)=>openMatch(code,next),ref,player,selected);
}
