// The error log keeps fixed words (docs/error-log.md): an error's type, one sentence of a closed list, its code and its
// places in the code, and the first part of a page's address. Its own text is never kept: on the phone, in what is sent
// or in the name of its group. Made-up words and numbers only.
const fs = require('fs');
const L = require('./lib');
const { R, ok } = L.results();
const NUM = '483920', WORDS = ['Pavlova', 'pavlova', 'Samwise', 'samwise', 'Larderword', NUM, '4839', '839', '392', '3920'];
const local = p => p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('lk.errlog') || '{}').list || {}));
const sent = p => p.evaluate(() => Object.entries(window.__fake.dump()).filter(([k]) => /\/errors\/[^/]+$/.test(k)).map(([k, v]) => Object.assign({ id: k.split('/').pop() }, v)));
const found = x => { const s = ['msg', 'stack', 'src', 'page', 'fp', 'id'].map(k => k === 'fp' || k === 'id' ? '' : String(x[k] || '')).join('\n'); return WORDS.filter(w => s.includes(w)); };
// a script of the book's own folder that does what body says: an error thrown there reaches the page as the book's would
const book = async (p, body) => {
  if (!p.__route) { p.__route = true; await p.route(u => /\/js\/zz-fault\.js/.test(String(u.href || u)), r => r.fulfill({ status: 200, contentType: 'application/javascript', body: p.__body })); }
  p.__body = body;
  await p.evaluate(() => new Promise(res => { const s = document.createElement('script'); s.src = 'js/zz-fault.js?n=' + Math.random(); s.onload = s.onerror = () => setTimeout(res, 50); document.head.appendChild(s); }));
};
const flush = async p => { for (let i = 0; i < 4; i++) { await p.evaluate(() => LK_ERR.flush()); await L.settle(p, 300); } };

const json = w => 'function readNote() { JSON.parse(' + JSON.stringify(w) + '); }\nreadNote();';
const invalid = (pin, w) => 'function saveNote() { const e = new Error(' + JSON.stringify('Function setDoc() called with invalid data. Unsupported field value: undefined (found in field qty in document rooms/' + pin + '/days/2026-12-25/items/' + w + ')') + '); e.name = "FirebaseError"; e.code = "invalid-argument"; Promise.reject(e); }\nsaveNote();';
const CASES = [
  ['a JSON error', json('Samwise wrote Pavlova ' + NUM), json('Other words 5'), 'error', 'SyntaxError: not valid JSON', /^readNote \(js\/zz-fault\.js:1:\d+\)\njs\/zz-fault\.js:2:1$/],
  ['a Firestore error', invalid(NUM, 'pavlova'), invalid('7', 'x'), 'promise', 'FirebaseError: Firestore invalid data (invalid-argument)', /^saveNote \(js\/zz-fault\.js:1:\d+\)\njs\/zz-fault\.js:2:1$/],
  ['a plain text rejected with', 'Promise.reject("Pavlova for Samwise ' + NUM + '");', 'Promise.reject("something else");', 'promise', 'Error: text not kept', /^$/],
  ['a plain text that looks like the browser\'s words', 'Promise.reject("TypeError: Pavlova is not a function");', 'Promise.reject("ReferenceError: x is not defined");', 'promise', 'Error: text not kept', /^$/],
  ['a plain text thrown', 'throw "Pavlova is not defined";', 'throw "x";', 'error', 'Error: text not kept', /^$/],
  ['an error of a kind not on the list', 'function bake() { throw new Error("Pavlova\\nSamwise (js/' + NUM + '.js:1:1)\\n' + NUM + '"); }\nbake();', 'function bake() { throw new Error("y"); }\nbake();', 'error', 'Error: text not kept', /^bake \(js\/zz-fault\.js:1:\d+\)\njs\/zz-fault\.js:2:1$/],
  ['an error with a name and a code of its own', 'function bake() { const e = new Error("z"); e.name = "Pavlova"; e.code = "' + NUM + '"; throw e; }\nbake();', 'function bake() { const e = new Error("z"); e.name = "Other"; e.code = "q"; throw e; }\nbake();', 'error', 'Error: text not kept', /^bake /],
  ['a property of nothing', 'function look() { var o = null, k = "Larderword"; o[k]; }\nlook();', 'function look() { var o = null, k = "another"; o[k]; }\nlook();', 'error', 'TypeError: cannot read a property of null or undefined', /^look \(js\/zz-fault\.js:1:\d+\)/],
  ['a call the browser made for the code', 'function each() { [1].map("Pavlova"); }\neach();', 'function each() { [1].map("w"); }\neach();', 'error', 'TypeError: is not a function', /^each \(js\/zz-fault\.js:1:\d+\)/]
];

(async () => {
  const b = await L.start();
  const p = await L.open(b, '#/prep', { wait: 1200 });
  const names = [];
  for (const [label, body, other, kind, msg, stack] of CASES) {
    const one = async text => { await p.evaluate(() => localStorage.removeItem('lk.errlog')); await book(p, text); const l = (await local(p)).filter(x => x.kind !== 'event'); return l.length === 1 ? l[0] : { msg: 'records: ' + l.length, stack: '' }; };
    const x = await one(body), y = await one(other);
    ok(!found(x).length, label + ': none of its words are kept ' + JSON.stringify(found(x)));
    ok(x.kind === kind && x.msg === msg && stack.test(x.stack), label + ': "' + x.msg + '", with where it was ' + JSON.stringify(x.stack));
    // the group's name is worked out from the fixed words and the place: other words, the same name
    ok(!!x.fp && x.fp === y.fp, label + ': its group does not depend on its words');
    names.push(x.fp);
  }
  await p.evaluate(() => localStorage.removeItem('lk.errlog'));

  // what still finds a fault: the type, the code's own name for what it called, the file, the line and the function
  const real = async (body, msg, label) => { await p.evaluate(() => localStorage.removeItem('lk.errlog')); await book(p, body); const l = (await local(p)).filter(x => x.kind !== 'event'); ok(l.length === 1 && l[0].msg === msg && /^js\/zz-fault\.js:1:\d+$/.test(l[0].src), label + ': ' + JSON.stringify(l.map(x => [x.msg, x.src]))); };
  await real('function trimAll() { var row = {}; row.trim(); }\ntrimAll();', 'TypeError: is not a function: row.trim', 'a function that is not there keeps its name in the code');
  await real('function open1() { return zork; }\nopen1();', 'ReferenceError: is not defined: zork', 'and so does a name that is not there');
  await real('function call1() { var o = {}; o.table483920(); }\ncall1();', 'TypeError: is not a function', 'a name with three digits in a row is not kept');
  await real('function call2() { var o = {}; o["pavlova and cream"](); }\ncall2();', 'TypeError: is not a function', 'nor one that is not a plain name');
  await real('function call3() { var o = {}; o.' + 'a'.repeat(39) + '(); }\ncall3();', 'TypeError: is not a function', 'nor one over 40 letters');

  // LK_ERR.note() and the browser's own line without an error; an extension's error stays out
  // (made here by the test, so its place is not one of the book's files)
  await p.evaluate(() => { localStorage.removeItem('lk.errlog');
    LK_ERR.note(new Error('Pavlova for Samwise'), 'prep save'); LK_ERR.note('Pavlova', 'Samwise 483920!'); LK_ERR.note({ code: 'permission-denied', message: '' }, 'prep save');
    window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught RangeError: Pavlova', filename: location.href.replace(/[#?].*$/, '') + 'js/prep.js', lineno: 7, colno: 2 }));
    window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught Error: Pavlova', filename: 'https://example.com/pavlova/samwise.js', lineno: 7, colno: 2 }));
    window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught Error: x', filename: 'chrome-extension://abc/x.js', lineno: 7, colno: 2 })); });
  const more = (await local(p)).filter(x => x.kind !== 'event').map(x => x.kind + ' ' + x.msg + ' ' + (/zz|js\/|another/.test(x.src) ? x.src : ''));
  ok(!(await local(p)).some(x => found(x).length), 'noted errors and the browser\'s own line keep no words');
  ok(JSON.stringify(more.map(x => x.trim()).sort()) === JSON.stringify(['caught Error: text not kept', 'caught prep save: Error: no message (permission-denied)', 'caught prep save: Error: text not kept (another site)', 'error Error: text not kept (another site)', 'error RangeError: text not kept js/prep.js:7:2'].sort()), 'they say the place, the type and the code ' + JSON.stringify(more));

  // sent: the same fixed words, under a name made from them
  await p.evaluate(() => localStorage.removeItem('lk.errlog'));
  for (const c of CASES.slice(0, 3)) await book(p, c[1]);
  await flush(p);
  const up = (await sent(p)).filter(x => x.kind !== 'event');
  ok(up.length === 3 && up.every(x => !found(x).length && x.id === x.day + '_' + x.fp && names.includes(x.fp)), 'what is sent holds none of the words ' + JSON.stringify(up.map(x => [x.msg, found(x)])));
  await p.context().close();

  // the page in an event: its first part only
  let q = await L.open(b, '#/fn/pavlova-for-samwise', { who: 'ann', deviceMode: 'shared', wait: 1200 });
  await q.evaluate(() => LK_PREP.nightLock()); await L.waitFor(q, () => LK_PREP.state.privacyLocked);
  let l = await local(q), lock = l.find(x => /^Lock screen/.test(x.msg));
  ok(!!lock && lock.msg === 'Lock screen: idle' && lock.page === '#/fn' && / Page #\/fn\.$/.test(lock.stack) && !found(lock).length, 'a lock on a function keeps the kind of page only ' + JSON.stringify(lock && [lock.page, lock.stack.replace(/^.*ago\. /, '')]));
  ok(!l.some(x => found(x).length), 'and so does every other line');
  // the book's own pages only, however the address is written
  const pages = await q.evaluate(() => ['#/pavlova', '#/Pavlova', '#pavlova%20party', '#fn%2FPavlova%20party', '#/fn%252Fpavlova', '#fn/pavlova%20party', '#/fn/samwise', '#fn', '#/r/samwise-pie', '#/night-close', '#/prep?x=samwise', '#/recipes', '#/', ''].map(h => LK_ERR.page ? LK_ERR.page(h) : 'no list'));
  ok(JSON.stringify(pages) === JSON.stringify(['#/other', '#/other', '#/other', '#/other', '#/other', '#/fn', '#/fn', '#/fn', '#/r', '#/night-close', '#/prep', '#/recipes', '#/', '#/']), 'a page is one of the book\'s own, by its first word, or "other" ' + JSON.stringify(pages));
  await q.evaluate(() => { location.hash = '#/pavlova'; }); await q.evaluate(() => { LK_ERR.event('Synthetic event', 'Pavlova (staff) 483920'); LK_ERR.event('Screen redrawn again and again', '41 draws in 2 seconds on #fn/pavlova%20party.'); });
  l = await local(q); lock = l.find(x => x.msg === 'Synthetic event');
  ok(lock.page === '#/other' && lock.stack === '', 'a detail in no form the book writes is left out ' + JSON.stringify([lock.page, lock.stack]));
  ok(l.find(x => /^Screen redrawn/.test(x.msg)).stack === '41 draws in 2 seconds on #/fn.', 'a count of draws keeps the kind of page');
  // why the book was opened again: one of its own reasons
  await q.evaluate(() => { LK_ERR.why('Pavlova'); });
  ok(await q.evaluate(() => sessionStorage.getItem('lk.err.why')) === 'other', 'a reason that is not one of the book\'s is "other"');
  await q.evaluate(() => { sessionStorage.setItem('lk.err.why', 'Samwise'); }); await q.reload(); await L.settle(q, 800);
  l = await local(q);
  ok(l.some(x => x.msg === 'Book reloaded by itself: other') && !l.some(x => found(x).length), 'also one left by an older book');
  // each reason the book gives before it opens itself again is on the list, so the log says it and not "other"
  const jsDir = __dirname + '/../js/', given = [...new Set(fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).flatMap(f => [...fs.readFileSync(jsDir + f, 'utf8').matchAll(/LK_ERR\.why\(([^;]*)\);/g)].flatMap(m => [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]))))];
  const keeps = await q.evaluate(l2 => l2.map(w => { LK_ERR.why(w); return sessionStorage.getItem('lk.err.why'); }), given);
  ok(given.length >= 6 && given.includes('kitchen PIN changed in another tab') && JSON.stringify(keeps) === JSON.stringify(given), 'every reason in the book\'s files is kept as it is ' + JSON.stringify(given.filter((w, i) => keeps[i] !== w)));
  await q.evaluate(() => LK_ERR.why('kitchen PIN changed in another tab')); await q.reload(); await L.settle(q, 800);
  l = await local(q);
  ok(l.some(x => x.msg === 'Book reloaded by itself: kitchen PIN changed in another tab'), 'the next open says the kitchen PIN was changed in another tab ' + JSON.stringify(l.map(x => x.msg)));
  // the reason of a lock kept on the device is a saved text too
  await q.evaluate(() => { const s = JSON.parse(localStorage.getItem('lk.prep.sess')); s.locked = 'Pavlova'; localStorage.setItem('lk.prep.sess', JSON.stringify(s)); }); await q.reload(); await L.settle(q, 1200);
  l = await local(q);
  ok(!l.some(x => found(x).length || /Pavlova/.test(x.msg)) && l.some(x => x.msg === 'Lock screen: other'), 'a lock reason that is not one of the four is "other" ' + JSON.stringify(l.map(x => x.msg)));
  await q.context().close();

  // what is logged before js/app.js has loaded gets its page once it has, the kind of page only
  q = await L.open(b, '#/fn/pavlova-for-samwise', { who: 'ann', deviceMode: 'shared', wait: 800 });
  await q.evaluate(() => { localStorage.removeItem('lk.errlog'); localStorage.removeItem('lk.err.opens'); LK_ERR.why('the 04:00 refresh'); });
  await q.route(u => /\/js\/device\.js/.test(String(u.href || u)), async r => { const a = await r.fetch(); r.fulfill({ response: a, body: 'setTimeout(function () { throw new Error("Pavlova"); });LK_ERR.note(new Error("Samwise"), "start");\n' + await a.text() }); });
  for (let i = 0; i < 4; i++) { await q.reload(); await L.settle(q, 500); }
  l = await local(q);
  const at1 = m => (l.find(x => x.msg === m) || {}).page;
  ok(at1('Book reloaded by itself: the 04:00 refresh') === '#/fn' && at1('Book opened again and again') === '#/fn' && at1('start: Error: text not kept') === '#/fn', 'a reload, a reload run and an error at the start say the kind of page ' + JSON.stringify(l.map(x => [x.msg, x.page])));
  ok(!l.some(x => found(x).length), 'and nothing else of the address');
  // an error that repeats before that is kept once, at its last address: every kept address is asked for once when the pages come
  await q.unrouteAll({ behavior: 'ignoreErrors' });
  await q.evaluate(() => { localStorage.removeItem('lk.errlog'); localStorage.removeItem('lk.err.opens'); });
  await q.route(u => /\/js\/device\.js/.test(String(u.href || u)), async r => { const a = await r.fetch(); r.fulfill({ response: a, body: 'for (var zz = 0; zz < 300; zz++) { if (zz === 299) history.replaceState(null, "", "#/waste"); LK_ERR.note(new Error("Samwise"), zz % 2 ? "start" : "begin"); }\nwindow.__asked = []; LK_ERR.setPages(function (h) { window.__asked.push(h); return h.slice(2).split("/")[0]; });\n' + await a.text() }); });
  await q.reload(); await L.settle(q, 500);
  l = (await local(q)).filter(x => x.kind === 'caught');
  const asked = await q.evaluate(() => window.__asked.slice(0, 5).concat(window.__asked.length));
  ok(l.length === 2 && l.every(x => x.n === 150) && l.find(x => /^start/.test(x.msg)).page === '#/waste' && l.find(x => /^begin/.test(x.msg)).page === '#/fn' && asked[asked.length - 1] <= 10,
    'an error that repeats 300 times before the start is kept once for each place, with its last page ' + JSON.stringify([l.map(x => [x.msg, x.n, x.page]), asked]));
  await q.context().close();

  // the address without its first slash opens the same page, so its lock says the same
  q = await L.open(b, '#fn/pavlova%20party', { who: 'ann', deviceMode: 'shared', wait: 1200 });
  await q.evaluate(() => LK_PREP.nightLock()); await L.waitFor(q, () => LK_PREP.state.privacyLocked);
  lock = (await local(q)).find(x => /^Lock screen/.test(x.msg));
  ok(!!lock && lock.page === '#/fn' && / Page #\/fn\.$/.test(lock.stack), 'an address without its slash: the kind of page only ' + JSON.stringify(lock && [lock.page, lock.stack.replace(/^.*ago\. /, '')]));

  // odd errors: the browser's own notice is the only one left out, and one that cannot be read is still counted
  const odd = async fn => { await q.evaluate(() => localStorage.removeItem('lk.errlog')); await q.evaluate(fn); return (await local(q)).filter(x => x.kind !== 'event').map(x => x.msg); };
  ok(!(await odd(() => { for (const m of ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications.']) window.dispatchEvent(new ErrorEvent('error', { message: m })); })).length, 'the browser\'s ResizeObserver notice stays out');
  ok((await odd(() => { try { JSON.parse('ResizeObserver loop'); } catch (e) { LK_ERR.note(e); } })).join() === 'SyntaxError: not valid JSON', 'an error that only quotes those words is logged');
  ok((await odd(() => { LK_ERR.note({ get message() { throw new Error('Pavlova'); } }); })).join() === 'Error: text not kept', 'an error that cannot be read is logged without its words');
  const long = await q.evaluate(() => { localStorage.removeItem('lk.errlog'); const e = new Error('x'); e.message = 'Pavlova ' + 'a:1:1 '.repeat(60000); e.stack = 'Error: ' + e.message + '\n    at bake (' + location.href.replace(/[#?].*$/, '') + 'js/prep.js:3:4)'; const t = performance.now(); LK_ERR.note(e); return performance.now() - t; });
  const far = (await local(q)).find(x => x.kind === 'caught') || {};
  ok(far.stack === 'bake (js/prep.js:3:4)' && long < 200, 'a very long text costs nothing and its place is kept ' + JSON.stringify([far.stack, Math.round(long)]));
  const wide = await q.evaluate(() => { localStorage.removeItem('lk.errlog'); const e = new Error('x'); e.stack = 'Error\n' + '\n'.repeat(80000) + 'x'; const t = performance.now(); LK_ERR.note(e); return performance.now() - t; });
  ok(wide < 500, 'a very long stack is cut before it is read: ' + Math.round(wide) + ' ms');
  // the text at the top of a stack goes whole, and only where it is the text: Safari and Firefox begin with the first function
  const stacks = await q.evaluate(() => { const js = location.href.replace(/[#?].*$/, '') + 'js/prep.js', at = js + ':3:4', real = '\n    at bake (' + at + ')';
    const line = '\n    at pavlova (' + js + ':1:2)', two = 'Pavlova\nsamwise@' + js + ':1:2', like = 'Pavlova' + line, own = 'pavlova@' + js + ':1:2';
    return [
      ['Safari, the text begins a function name', 'photo', 'photoLoad@' + at], ['Safari, the text is a function name', 'photo', 'photo@' + at], ['Safari, the text ends a function name', 'cache', 'readcache@' + at], ['Safari, the text is in a later line', 'open', 'load@' + at + '\nopenCard@' + at],
      ['Chrome, a type and one line', 'photo', 'Error: photo\n    at photoLoad (' + at + ')'], ['Chrome, two lines, the second like a line of Safari', two, 'Error: ' + two + real], ['Chrome, two lines, the second like a stack line', like, 'TypeError: ' + like + real],
      ['Chrome, a stack line in the text and more text', like + '\nSamwise', 'Error: ' + like + '\nSamwise' + real], ['Chrome, a text that is one stack line', line.trim(), 'Error: ' + line.trim() + real], ['Chrome, like a line of Safari, alone', own, 'Error: ' + own + real],
      ['Chrome, no type in front', like, like + real], ['Chrome, no type in front, like a line of Safari', own, own + real], ['Chrome, a type of its own', like, 'Odd-Error [x]: ' + like + real], ['Chrome, the type twice', 'Error: ' + like, 'Error: Error: ' + like + real]
    ].map(([label, message, stack]) => { localStorage.removeItem('lk.errlog'); const e = new Error('x'); e.message = message; e.stack = stack; LK_ERR.note(e); const x = Object.values(JSON.parse(localStorage.getItem('lk.errlog')).list)[0]; return [label, x.stack.replace(/\n/g, ' then '), x.src]; }); });
  const want = ['photoLoad (js/prep.js:3:4)', 'photo (js/prep.js:3:4)', 'readcache (js/prep.js:3:4)', 'load (js/prep.js:3:4) then openCard (js/prep.js:3:4)', 'photoLoad (js/prep.js:3:4)'];
  stacks.forEach(([label, stack, src], i) => ok(stack === (want[i] || 'bake (js/prep.js:3:4)') && src === 'js/prep.js:3:4', label + ': ' + JSON.stringify([stack, src])));
  // and as the browser itself writes it
  for (const [label, text] of [['two lines', '"Pavlova\\nSamwise"'], ['a line like a stack line', '"Pavlova\\n    at samwise (" + location.href.replace(/[#?].*$/, "") + "js/prep.js:1:2)"']]) {
    await q.evaluate(() => localStorage.removeItem('lk.errlog')); await book(q, 'function bake() { throw new TypeError(' + text + '); }\nbake();');
    const x = (await local(q)).find(y => y.kind === 'error') || {};
    ok(x.msg === 'TypeError: text not kept' && /^bake \(js\/zz-fault\.js:1:\d+\)\njs\/zz-fault\.js:2:1$/.test(x.stack) && !found(x).length, 'thrown for real, ' + label + ': ' + JSON.stringify([x.msg, x.stack]));
  }
  // names that can be a key of the page's data
  await q.evaluate(() => { localStorage.removeItem('lk.errlog'); const at = ' (' + location.href.replace(/[#?].*$/, '') + 'js/prep.js:'; const e = new Error('x'); e.stack = 'Error: x\n    at Object.pavlova' + at + '1:2)\n    at Object.fn [as samwise]' + at + '3:4)\n    at async saveNote' + at + '5:6)\n    at new Card' + at + '7:8)'; LK_ERR.note(e); });
  const names2 = ((await local(q)).find(x => x.kind === 'caught') || {}).stack;
  ok(names2 === 'js/prep.js:1:2\njs/prep.js:3:4\nsaveNote (js/prep.js:5:6)\nCard (js/prep.js:7:8)', 'a function keeps its plain name only, every line its place ' + JSON.stringify(names2));
  // the book's own codes and the newer sentences
  const boot = fs.readFileSync(__dirname + '/../js/boot.js', 'utf8'), listed = (/var CODES = \(([\s\S]*?)\)\.split/.exec(boot) || ['', ''])[1].replace(/[^a-z -]/g, ' ').split(/\s+/);
  const inJs = [...new Set(fs.readdirSync(__dirname + '/../js').filter(f => f.endsWith('.js')).flatMap(f => [...fs.readFileSync(__dirname + '/../js/' + f, 'utf8').matchAll(/(?:\bcode: ?|\.code = )'([a-z-]+)'/g)].map(m => m[1])))];
  // and the codes given through a helper of the file: function fail(code, ...) and then fail('name', ...)
  const helped = [...new Set(fs.readdirSync(__dirname + '/../js').filter(f => f.endsWith('.js')).flatMap(f => { const s = fs.readFileSync(__dirname + '/../js/' + f, 'utf8');
    return [...new Set([...s.matchAll(/function (\w+)\(code\b/g)].map(m => m[1]))].flatMap(n => [...s.matchAll(new RegExp('\\b' + n + "\\((?:[^'()]*\\? ?)?'([^']+)'(?: : '([^']+)')?", 'g'))].flatMap(m => [m[1], m[2]].filter(Boolean))); }))];
  ok(helped.length > 40 && ['cutoff-conflict', 'template-missing', 'archive-unavailable', 'uncertain'].every(c => helped.includes(c)) && !helped.filter(c => !listed.includes(c)).length, 'and every code given through a helper ' + JSON.stringify([helped.length, helped.filter(c => !listed.includes(c))]));
  ok(inJs.length > 20 && !inJs.filter(c => !listed.includes(c)).length, 'every code the book gives an error is on the list ' + JSON.stringify(inJs.filter(c => !listed.includes(c))));
  const more2 = await odd(() => { LK_ERR.note({ code: 'workspace-version' }); LK_ERR.note({ code: 'pavlova' }); LK_ERR.note(new Error('Failed to get document because the client is offline.'));
    LK_ERR.note(new Error('The query requires an index. You can create it here: Pavlova')); LK_ERR.note(new DOMException('Failed to execute: The database connection is closing.', 'InvalidStateError')); LK_ERR.note(new ReferenceError("Cannot access 'pavlova' before initialization")); });
  ok(JSON.stringify(more2.sort()) === JSON.stringify(['Error: document read while offline', 'Error: missing index', 'Error: no message', 'Error: no message (workspace-version)', 'InvalidStateError: IndexedDB connection closing', 'ReferenceError: used before it is ready']), 'the newer sentences and codes ' + JSON.stringify(more2));
  // the phone's own database, in the browsers' own words: each says what happened, with its type
  const db = [['UnknownError', 'Connection to Indexed Database server lost. Refresh the page to try again', 'UnknownError: IndexedDB server lost'], ['UnknownError', 'An internal error was encountered in the Indexed Database server', 'UnknownError: IndexedDB internal error'],
    ['UnknownError', 'Attempt to get a record from database without an in-progress transaction', 'UnknownError: IndexedDB without a transaction'], ['UnknownError', 'Cannot iterate object store records without in-progress transaction', 'UnknownError: IndexedDB without a transaction'],
    ['TransactionInactiveError', "Failed to execute 'get' on 'IDBObjectStore': The transaction is inactive or finished.", 'TransactionInactiveError: IndexedDB transaction already finished'], ['InvalidStateError', 'The transaction has finished.', 'InvalidStateError: IndexedDB transaction already finished'],
    ['UnknownError', 'Database deleted by request of the user', 'UnknownError: IndexedDB deleted by the user'], ['UnknownError', 'Internal error opening backing store for indexedDB.open.', 'UnknownError: IndexedDB could not be opened'], ['UnknownError', 'Unable to open database file on disk', 'UnknownError: IndexedDB could not be opened'],
    ['InvalidStateError', 'Database connection is closed.', 'InvalidStateError: IndexedDB connection closing'], ['UnknownError', 'Database or transaction is closed', 'UnknownError: IndexedDB connection closing'], ['UnknownError', 'Encountered full disk while opening backing store for indexedDB.open.', 'UnknownError: storage is full'],
    ['VersionError', 'Pavlova', 'VersionError: text not kept'], ['DataError', 'Samwise', 'DataError: text not kept'],
    ['SyntaxError', 'The string did not match the expected pattern.', 'SyntaxError: text not in the expected form'], ['SyntaxError', "Failed to execute 'querySelector' on 'Document': 'Pavlova!' is not a valid selector.", 'SyntaxError: not a valid selector']];
  for (const [name, text, want2] of db) {
    // the page's own refusal, without a stack, as an iPad gives it
    const got = await q.evaluate(([n, m]) => { localStorage.removeItem('lk.errlog'); window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: new DOMException(m, n) })); return Object.values(JSON.parse(localStorage.getItem('lk.errlog')).list).filter(x => x.kind === 'promise').map(x => x.msg); }, [name, text]);
    ok(got.join() === want2, 'the phone\'s database and Safari: "' + text.slice(0, 60) + '" is ' + JSON.stringify(got));
  }
  await q.context().close();

  // records an older book left on the phone, not sent yet: into the fixed form before anything goes out
  const today = L.ymd(new Date(L.NOW));
  const old = (fp, x) => ({ [today + '_' + fp]: Object.assign({ day: today, fp, kind: 'error', src: '', stack: '', page: '#/prep', n: 1, sent: 0, at: 0, last: L.NOW - 60000 }, x) });
  const list = Object.assign({},
    old('aaaaaaaaaaaa', { msg: 'SyntaxError: Unexpected token \'S\', "Samwise 483920" is not valid JSON', src: 'js/prep.js:120:4', stack: 'SyntaxError: Unexpected token \'S\', "Samwise 483920" is not valid JSON\n    at JSON.parse (<anonymous>)\n    at readNote (BASE/js/prep.js?v=1:120:4)', n: 3, sent: 1, at: 5 }),
    old('bbbbbbbbbbbb', { kind: 'promise', msg: 'Function setDoc() called with invalid data. (found in document rooms/483920/days/pavlova)', stack: 'FirebaseError: Function setDoc() called with invalid data. (found in document rooms/483920/days/pavlova)\n    at https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js:1:99' }),
    old('cccccccccccc', { kind: 'promise', msg: 'Pavlova is not a function' }), old('dddddddddddd', { kind: 'promise', msg: 'Rejected: permission-denied' }),
    old('eeeeeeeeeeee', { msg: 'Pavlova already sent', n: 2, sent: 2, at: 5 }), old('ffffffffffff', { kind: 'event', msg: 'Lock screen: idle', stack: 'Ann (staff). Shared device. Last used 12 min ago. Page #/fn/pavlova-for-samwise.', page: '#/fn/pavlova-for-samwise' }));
  q = await L.open(b, '#/prep', { wait: 1200, init: 'if (!localStorage.getItem("zz.seeded")) { localStorage.setItem("zz.seeded", "1"); localStorage.setItem("lk.errlog", JSON.stringify({ day: ' + JSON.stringify(today) + ', sends: 0, made: 5, dropped: 0, madeEv: 1, list: ' + JSON.stringify(list) + ' }).split("BASE/").join(location.href.split("#")[0].replace(/[^/]*$/, ""))); }' });
  await flush(q);
  const docs = await sent(q), kept = await local(q), by = m => docs.find(x => x.msg === m) || {};
  ok(docs.length >= 4 && !docs.concat(kept).some(x => found(x).length), 'old records: none of the words are sent or left on the phone ' + JSON.stringify(docs.map(x => [x.msg, found(x)])));
  ok(!(await q.evaluate(() => localStorage.getItem('lk.errlog'))).match(/pavlova|samwise|483920/i), 'nor anywhere else in what the phone keeps');
  ok(by('SyntaxError: not valid JSON').n === 2 && by('SyntaxError: not valid JSON').src === 'js/prep.js:120:4' && by('SyntaxError: not valid JSON').stack === 'readNote (js/prep.js:120:4)', 'old records: what was not sent yet is counted, with its place ' + JSON.stringify(by('SyntaxError: not valid JSON')));
  ok(by('Error: Firestore invalid data').stack === 'www.gstatic.com/firebase-firestore.js:1:99' && !!by('Error: text not kept').fp && !!by('Error: no message (permission-denied)').fp, 'old records: each in its fixed words ' + JSON.stringify(docs.map(x => x.msg)));
  ok(by('Lock screen: idle').page === '#/fn' && / Page #\/fn\.$/.test(by('Lock screen: idle').stack) && by('Lock screen: idle').fp === 'ffffffffffff', 'old records: an event keeps its group, its page is cut short');
  ok(docs.every(x => x.id === x.day + '_' + x.fp), 'and each is sent under the name of its own group');
  ok(!q.errors.length, 'no page errors ' + q.errors.join(' | '));
  await q.context().close();

  // the same faults with other words have the same names: on the phone, in what is sent and in its id
  const seeded = async (words, prep) => {
    const n = 'Samwise', l2 = Object.assign({},
      old('aaaaaaaaaaaa', { msg: 'SyntaxError: "' + words + '" is not valid JSON', src: 'js/prep.js:120:4', stack: 'SyntaxError: "' + words + '" is not valid JSON\n    at readNote (BASE/js/prep.js?v=1:120:4)', n: 3, sent: 1, at: 5 }),
      old('bbbbbbbbbbbb', { kind: 'promise', msg: words, page: '#fn/' + words }),
      old('cccccccccccc', { kind: 'event', msg: 'Typed time not kept', stack: 'Error: ' + words }), old('dddddddddddd', { kind: 'event', msg: 'Lock screen: ' + words, stack: n + ' (head). Shared device. Last used 1234 min ago. Page #fn/' + words + '. Cause: held work.' }),
      old('eeeeeeeeeeee', { kind: 'event', msg: 'Health: Save refused', stack: 'prep line', page: '' }), old('999999999999', { kind: 'event', msg: 'Book opened again and again', stack: '4 opens in 3 minutes on this device. Last reload: ' + words }), old('888888888888', { kind: 'event', msg: 'Book opened again and again', stack: '5 opens in 3 minutes on this device. Last reload: the 04:00 refresh' }),
      old('ffffffffffff', { kind: 'event', msg: 'Signed out', stack: n + ' (staff). Tapped Sign out. ' + words }), { junk: words });
    const s2 = JSON.stringify({ day: today, sends: 0, made: 5, dropped: 0, madeEv: 1, list: l2 });
    const pg = await L.open(b, '#/prep', { wait: 600, init: 'if (!localStorage.getItem("zz.seeded")) { localStorage.setItem("zz.seeded", "1"); localStorage.setItem("lk.errlog", JSON.stringify(' + s2 + ').split("BASE/").join(location.href.split("#")[0].replace(/[^/]*$/, ""))); }' });
    if (prep) await pg.evaluate(prep);
    await flush(pg); return pg;
  };
  const both = [];
  for (const w of ['Pavlova', 'Larderword']) {
    q = await seeded(w);
    const d = (await sent(q)).map(x => [x.id, x.fp, x.kind, x.msg, x.src, x.stack, x.page, x.n]).sort();
    both.push(d);
    if (w === 'Pavlova') {
      const at = m => d.find(x => x[3] === m) || [];
      ok(at('SyntaxError: not valid JSON')[7] === 2, 'old records: what was sent before is not sent again');
      ok(at('Lock screen: other')[5] === 'Samwise (head). Shared device. Last used 1234 min ago. Page #/fn. Cause: held work.' && at('Typed time not kept')[5] === '' && at('Signed out')[5] === '' && at('Health: Save refused')[5] === 'prep line',
        'old events: the detail only in a form the book writes ' + JSON.stringify(d.filter(x => x[2] === 'event').map(x => [x[3], x[5]])));
      ok(d.filter(x => x[3] === 'Book opened again and again').map(x => x[5]).sort().join('|') === '4 opens in 3 minutes on this device. Last reload: other|5 opens in 3 minutes on this device. Last reload: the 04:00 refresh', 'old events: the last reload is one of the book\'s reasons, or "other"');
      ok(!/Pavlova/i.test(await q.evaluate(() => localStorage.getItem('lk.errlog')) + JSON.stringify(d)), 'old records: none of the words anywhere');
    }
    await q.context().close();
  }
  ok(both[0].length === 8 && JSON.stringify(both[0]) === JSON.stringify(both[1]), 'other words, the same records with the same names ' + JSON.stringify(both.map(d => d.map(x => x[1]))));

  // an older book in another tab: its send ends after this one opened, and it writes over a record that was clean
  q = await seeded('Pavlova', () => { LK_ERR.event('Synthetic event'); const s = JSON.parse(localStorage.getItem('lk.errlog')), x = Object.values(s.list).find(y => y.fp === 'aaaaaaaaaaaa'); if (x) { x.sent = x.n; localStorage.setItem('lk.errlog', JSON.stringify(s)); } });
  ok(!(await sent(q)).some(x => /not valid JSON/.test(x.msg)), 'a send that ended meanwhile is not sent once more under a new name');
  await q.evaluate(() => { localStorage.removeItem('lk.errlog'); LK_ERR.note(new Error('one')); const s = JSON.parse(localStorage.getItem('lk.errlog')), x = Object.values(s.list)[0]; x.n++; x.stack = 'Error: Pavlova\n    at bake (' + location.href.replace(/[#?].*$/, '') + 'js/prep.js:3:4)'; x.page = '#/fn/pavlova'; localStorage.setItem('lk.errlog', JSON.stringify(s)); });
  await flush(q);
  const over = (await sent(q)).filter(x => x.kind === 'caught');
  ok(over.length === 1 && over[0].stack === 'bake (js/prep.js:3:4)' && over[0].page === '#/fn' && over[0].n === 2, 'a raw stack written over a clean record is cleaned before it goes ' + JSON.stringify(over.map(x => [x.stack, x.page, x.n])));
  // a list that is no list starts empty, and new errors are kept
  for (const bad of ['{"day":"x","list":[]}', '[]', '{"list":"Pavlova"}', 'null']) {
    await q.evaluate(v => { localStorage.setItem('lk.errlog', v); LK_ERR.note(new Error('one')); }, bad);
    ok((await local(q)).length === 1, 'a stored log of ' + bad + ' loses no new error');
  }
  ok(!q.errors.length, 'no page errors at the end ' + q.errors.join(' | '));
  await q.context().close();
  await b.close();
  L.report(R);
})().catch(e => { console.error(e); process.exit(1); });
