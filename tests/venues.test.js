/*
  Each venue its own project, address, name and empty book (19 Nov 2026, docs/venues.md).
  - venues/*.json is checked word by word, and Leichhardt's own files (js/firebase-config.js, the security header in
    index.html) are its venue file's, so a mismatched project and config stop the Click tests.
  - The guard each workflow job runs first refuses another venue's service account or project.
  - Every workflow job that holds a venue's secrets runs in that venue's GitHub environment and guards first.
  - A made-up second venue's copy of the book (scripts/venue-site.cjs) names only its own project, sign-in host and
    name, with an empty book and its own QR files, and opens in Chrome at 390, 768 and 1280 px with no JS errors and no
    sideways scroll, saying its own name in the top bar. Made-up venue, project and keys only.
*/
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const L = require('./lib');
const { R, ok } = L.results();
const V = require('../scripts/venues.cjs'), site = require('../scripts/venue-site.cjs'), live = require('../scripts/venue-live-check.cjs');
const root = path.join(__dirname, '..');
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return re.test(e.message); } };

const home = JSON.parse(fs.readFileSync(path.join(root, 'venues', 'leichhardt.json'), 'utf8'));
const demo = {
  id: 'demo', name: 'Seaside Hotel', short: 'Seaside', address: 'https://demo-venue-kb.web.app/', host: 'firebase', book: 'empty', secrets: 'environment', live: true,
  firebase: { apiKey: 'AIza' + 'D'.repeat(35), authDomain: 'demo-venue-kb.firebaseapp.com', projectId: 'demo-venue-kb', storageBucket: 'demo-venue-kb.firebasestorage.app',
    messagingSenderId: '123456789012', appId: '1:123456789012:web:abcdef0123456789', appCheckEnterpriseKey: '6L' + 'd'.repeat(38) }
};
const copy = x => JSON.parse(JSON.stringify(x));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'venues-'));
// a made-up registry: Leichhardt (its secrets moved into its environment) and the made-up venue with its QR files
function registry(extra) {
  const dir = fs.mkdtempSync(path.join(tmp, 'reg-'));
  fs.writeFileSync(path.join(dir, 'leichhardt.json'), JSON.stringify(Object.assign(copy(home), { secrets: 'environment' })));
  fs.writeFileSync(path.join(dir, 'demo.json'), JSON.stringify(Object.assign(copy(demo), extra || {})));
  fs.mkdirSync(path.join(dir, 'demo'));
  fs.writeFileSync(path.join(dir, 'demo', 'qr.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>');
  fs.writeFileSync(path.join(dir, 'demo', 'qr.png'), fs.readFileSync(path.join(root, 'icons', 'icon-192.png')));
  fs.writeFileSync(path.join(dir, 'demo', 'qr-sign.pdf'), '%PDF-1.4 made up');
  return dir;
}

(async () => {
  // 1. The venue files and Leichhardt's own files
  const list = V.loadVenues();
  ok(list.length >= 1 && list.some(v => v.id === 'leichhardt' && v.host === 'pages' && v.book === 'full'), 'venues/leichhardt.json: Leichhardt on GitHub Pages with the full book');
  ok(!throws(() => V.checkPagesFiles(list), /./), 'js/firebase-config.js and the security header are word for word Leichhardt\'s venue file');
  ok(fs.readFileSync(path.join(root, 'js', 'firebase-config.js'), 'utf8') === V.configJs(home), 'the settings the phones load are made from venues/leichhardt.json');
  ok(V.configJs(home).includes('window.LK_SUPPLIER_SALES_ENABLED = true;') &&
    !V.configJs(demo).includes('LK_SUPPLIER_SALES_ENABLED'), 'the generated settings enable the supplier sales pilot only for an opted-in venue');
  ok(V.configJs(home).includes("window.LK_VENUE = 'leichhardt';") && V.configJs(demo).includes("window.LK_VENUE = '" + demo.id + "';"),
    'every venue\'s settings name its venue, for its own KBSnap download (KBSnap-<id>.exe)');
  ok(V.configJs(home).includes('window.LK_PREP_CHART_ENABLED = true;') &&
    !V.configJs(demo).includes('LK_PREP_CHART_ENABLED') &&
    V.matrix([home, demo]).map(v => v.prepChart).join(',') === 'true,false', 'only venues using the acceptance chart run the matcher and show its report');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { prepChart: 'true' })), /prepChart is true or false/), 'an invalid chart opt-in is refused');
  ok(home.events && home.events.page === 'https://leichhardthotel.com.au/whats-on/' &&
    V.matrix([home, demo]).map(v => v.events).join(',') === 'true,false', 'only a venue with an events page reads the hotel\'s events each night');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { events: { page: 'http://leichhardthotel.com.au/whats-on/', skip: [] } })), /events.page/), 'an events page that is not https is refused');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { events: { page: 'https://leichhardthotel.com.au/whats-on/', skip: ['Not A Slug'] } })), /events.skip/), 'a skip list of anything but short names is refused');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { events: { page: 'https://leichhardthotel.com.au/whats-on/', skip: [], extra: 1 } })), /events is/), 'an events entry with other fields is refused');
  ok(home.kbsnap && home.kbsnap.label === 'KBSnap/leichhardt' && V.matrix([home, demo]).map(v => v.kbsnap).join(',') === 'true,false', 'only a venue with a KBSnap mailbox reads its cover reports each night');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { kbsnap: { mailbox: home.kbsnap.mailbox, label: 'KBSnap/demo' } })), /kbsnap.label/), 'a KBSnap label for another venue is refused');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { kbsnap: { mailbox: 'someone@example.com', label: 'KBSnap/leichhardt' } })), /kbsnap.mailbox/), 'a KBSnap mailbox that is not a Gmail address is refused');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { kbsnap: { mailbox: home.kbsnap.mailbox, label: 'KBSnap/leichhardt', password: 'x' } })), /kbsnap is/), 'a KBSnap entry with other fields (a password) is refused');
  ok(home.bookings && home.bookings.label === 'Bookings/leichhardt' && V.matrix([home, demo]).map(v => v.bookings).join(',') === 'true,false', 'only a venue with a bookings mailbox reads its booked covers');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { bookings: { mailbox: home.bookings.mailbox, label: 'Bookings/demo' } })), /bookings.label/), 'a bookings label for another venue is refused');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { bookings: { mailbox: home.bookings.mailbox, label: 'Bookings/leichhardt', password: 'x' } })), /bookings is/), 'a bookings entry with other fields (a password) is refused');
  const other = Object.assign(copy(home), { firebase: Object.assign(copy(home.firebase), { projectId: 'another-project', authDomain: 'another-project.firebaseapp.com', storageBucket: 'another-project.firebasestorage.app' }) });
  const fake = fs.mkdtempSync(path.join(tmp, 'pages-'));
  fs.mkdirSync(path.join(fake, 'js'));
  fs.writeFileSync(path.join(fake, 'js', 'firebase-config.js'), V.configJs(other));
  fs.copyFileSync(path.join(root, 'index.html'), path.join(fake, 'index.html'));
  ok(throws(() => V.checkPagesFiles(list, fake), /firebase-config\.js/), 'a config naming another project is refused');
  fs.writeFileSync(path.join(fake, 'js', 'firebase-config.js'), V.configJs(home));
  fs.writeFileSync(path.join(fake, 'index.html'), fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('https://' + home.firebase.authDomain + ';', 'https://' + home.firebase.authDomain + ' https://another-project.firebaseapp.com;'));
  ok(throws(() => V.checkPagesFiles(list, fake), /security header/), 'a security header naming a second sign-in host is refused');

  // live (13 Dec 2026): scheduled jobs leave out a venue that is not set up yet, so a red job is always a real fault
  const wip = Object.assign(copy(demo), { live: false });
  ok(home.live === true && list.every(v => typeof v.live === 'boolean'), 'every venue file says whether it is live, and Leichhardt is');
  ok(throws(() => V.validVenue(Object.assign(copy(home), { live: 'true' })), /live is true or false/), 'a live setting that is not true or false is refused');
  const noLive = copy(home); delete noLive.live;
  ok(throws(() => V.validVenue(noLive), /exactly these fields/), 'a venue file that does not say whether it is live is refused');
  ok(V.matrix([home, wip]).map(v => v.id).join(',') === 'leichhardt,demo', 'matrix with no filter still lists every venue (Set up a venue, Live click tests, Publish site)');
  ok(V.matrix([home, wip], false, true).map(v => v.id).join(',') === 'leichhardt', 'matrix --live leaves out a venue that is not set up yet');
  ok(V.matrix([home, wip], false, true, 'demo').map(v => v.id).join(',') === 'demo', 'a venue named by hand runs even when it is not live, alone');
  ok(V.matrix([home, wip], false, true, 'all').map(v => v.id).join(',') === 'leichhardt' && V.matrix([home, wip], false, true, '').length === 1, 'all or nothing named: only venues that are set up');
  ok(V.matrix([home, wip], true, true).length === 0 && V.matrix([home, demo], true, true).map(v => v.id).join(',') === 'demo', 'the hosted and live filters work together');
  ok(throws(() => V.matrix([home, wip], false, true, 'nowhere'), /no venue named/), 'naming a venue that does not exist is refused');
  ok(V.skipped([home, wip], '').join('|') === 'demo is not set up yet: skipped' && V.skipped([home, demo], '').length === 0 && V.skipped([home, wip], 'demo').length === 0, 'the job summary says in one plain line which venue was skipped');
  const cli = args => require('child_process').spawnSync(process.execPath, [path.join(root, 'scripts', 'venues.cjs')].concat(args), { encoding: 'utf8' });
  const liveIds = JSON.parse(cli(['matrix', '--live']).stdout).map(v => v.id), allIds = JSON.parse(cli(['matrix']).stdout).map(v => v.id);
  ok(liveIds.every(id => list.find(v => v.id === id).live === true) && liveIds.includes('leichhardt') && allIds.length === list.length, 'the command line gives only live venues with --live, every venue without it');
  // The scheduled jobs use --live; the jobs that set a venue up do not
  const wfText = f => fs.readFileSync(path.join(root, '.github', 'workflows', f), 'utf8');
  for (const f of ['nightly-backup.yml', 'lock-probe.yml', 'nightly-learning.yml', 'cutoff-push.yml', 'publish-rules.yml']) {
    ok(/venues\.cjs matrix --live --pick "\$PICK"/.test(wfText(f)), f + ' leaves out a venue that is not set up yet');
    // a refusal (a typo in the venue box) stops the step with its own sentence, not a later empty matrix
    ok(/^\s*list=\$\(node scripts\/venues\.cjs matrix --live --pick "\$PICK"\)$/m.test(wfText(f)), f + ' stops on a venue id with no venue file');
  }
  for (const f of ['venue-setup.yml', 'publish-site.yml', 'live-tests.yml', 'recipe-fold.yml']) ok(!/matrix --live/.test(wfText(f)), f + ' still runs for a venue that is not live');

  const bad = (change, re, msg) => ok(throws(() => V.validVenue(Object.assign(copy(demo), change)), re), 'a venue file is refused: ' + msg);
  bad({ supplierSales: 'true' }, /supplierSales/, 'its sales pilot setting must be a boolean');
  bad({ firebase: Object.assign(copy(demo.firebase), { authDomain: 'other-project.firebaseapp.com' }) }, /authDomain/, 'its sign-in host is another project\'s');
  bad({ firebase: Object.assign(copy(demo.firebase), { appId: '1:999999999:web:abcdef0123' }) }, /appId/, 'its web app is another project\'s');
  bad({ firebase: Object.assign(copy(demo.firebase), { projectId: 'Bad_Project' }) }, /projectId/, 'its project id is not one');
  bad({ address: 'https://kuschikuschbert.github.io/leichhardt-kitchen/' }, /own address/, 'a new venue on another venue\'s address');
  bad({ book: 'full' }, /empty book/, 'a new venue with the full book');
  bad({ name: "O'Reilly Hotel" }, /name/, 'a name that would break a quoted string');
  bad({ extra: true }, /exactly these fields/, 'an unknown field');
  const two = [Object.assign(copy(home), { secrets: 'repository' }), copy(demo)];
  ok(throws(() => V.checkRegistry(two), /repository secrets/), 'two venues while one still uses repository secrets is refused (a missing secret would be the other venue\'s)');
  ok(throws(() => V.checkRegistry([Object.assign(copy(home), { secrets: 'environment' }), copy(demo), Object.assign(copy(demo), { id: 'demo2', address: 'https://demo-venue-kb.firebaseapp.com/' })]), /share one project/), 'two venues on one project are refused');
  ok(!throws(() => V.checkRegistry([Object.assign(copy(home), { secrets: 'environment' }), copy(demo)]), /./), 'two venues, each with its own environment, are fine');

  // 1b. The kitchen PIN is exactly 4 digits everywhere, as the phones take it (13 Dec 2026, docs/venues.md). Every line in a
  // workflow, script or the Lock probe that checks a PIN's length is found and must say exactly 4 (a date's \d{2} on the same line is not a
  // PIN check). The ten-plus jobs that read the PIN must each keep a check.
  {
    const files = [];
    for (const dir of [path.join('.github', 'workflows'), 'scripts']) {
      for (const f of fs.readdirSync(path.join(root, dir))) if (/\.(yml|mjs|cjs|js|sh)$/.test(f)) files.push(path.join(dir, f));
    }
    files.push(path.join('tests', 'rules', 'probe.mjs'));
    const pinLine = /KITCHEN_PIN|\bpin\b|\bPIN\b/;
    const bounds = /(?:\\d|\[0-9\])\{(\d+)(?:,(\d*))?\}/g, words = /\b(\d+|four|six|eight) to (\d+|four|six|eight) digits\b/ig;
    const bad = [], checked = {};
    for (const f of files) {
      fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
        if (!pinLine.test(line)) return;
        let m;
        bounds.lastIndex = 0;
        while ((m = bounds.exec(line))) {
          if (m[1] === '4' && m[2] === undefined) (checked[f] = checked[f] || []).push(i + 1);
          else if (m[2] !== undefined || +m[1] >= 3) bad.push(f + ':' + (i + 1) + ' ' + m[0]);
        }
        if (words.test(line)) bad.push(f + ':' + (i + 1) + ' says a range of digits');
        words.lastIndex = 0;
      });
    }
    ok(bad.length === 0, 'every check of the kitchen PIN in the workflows and scripts takes exactly 4 digits and says so' + (bad.length ? ': ' + bad.join(', ') : ''));
    const must = ['.github/workflows/venue-setup.yml', '.github/workflows/publish-rules.yml', 'scripts/publish-rules.sh', 'scripts/nightly-backup.mjs',
      'scripts/access-bootstrap.mjs', 'scripts/import-prep-standards.mjs', 'scripts/cutoff-push.mjs', 'scripts/nightly-learn.mjs', 'scripts/nightly-analysis.mjs',
      'scripts/nightly-events.mjs', 'scripts/nightly-kbsnap.mjs', 'scripts/bookings-read.mjs', 'scripts/match-live-prep.mjs', 'scripts/function-order-receipts.mjs', 'scripts/season-recap.mjs',
      'scripts/transfer-index.mjs', 'scripts/waste-range-check.mjs', 'tests/rules/probe.mjs'].map(f => f.replace(/\//g, path.sep));
    const missing = must.filter(f => !checked[f]);
    ok(missing.length === 0, 'each job that reads the kitchen PIN still checks it is 4 digits' + (missing.length ? ': missing in ' + missing.join(', ') : ''));
    ok(!/4 to 8 digits|4 to 6 digits/.test(fs.readFileSync(path.join(root, 'docs', 'venues.md'), 'utf8')), 'docs/venues.md no longer says some checks take 4 to 8 or 4 to 6 digits');
  }

  // 2. The guard each job runs first
  const sa = p => JSON.stringify({ type: 'service_account', project_id: p, private_key: '-----BEGIN PRIVATE KEY-----made-up' });
  ok(V.guard(Object.assign(copy(home), { secrets: 'repository' }), sa('leichhardt-kitchen'), '') === 'leichhardt-kitchen', 'guard: a venue on repository secrets (Leichhardt until 20 Nov 2026)');
  ok(V.guard(home, sa('leichhardt-kitchen'), 'leichhardt-kitchen') === 'leichhardt-kitchen', 'guard: Leichhardt with its own environment (since 20 Nov 2026)');
  ok(throws(() => V.guard(home, sa('leichhardt-kitchen'), ''), /VENUE_PROJECT is not set/), 'guard: Leichhardt without its environment is refused now, with no fall back to repository secrets');
  ok(throws(() => V.guard(home, sa('demo-venue-kb'), 'leichhardt-kitchen'), /not leichhardt's service account/), 'guard: another venue\'s service account is refused');
  ok(throws(() => V.guard(home, sa('leichhardt-kitchen'), 'demo-venue-kb'), /VENUE_PROJECT is not/), 'guard: an environment naming another project is refused');
  ok(throws(() => V.guard(demo, sa('demo-venue-kb'), ''), /VENUE_PROJECT is not set/), 'guard: a venue whose environment is not set up is refused (no fall back to repository secrets)');
  ok(V.guard(demo, sa('demo-venue-kb'), 'demo-venue-kb') === 'demo-venue-kb', 'guard: a venue\'s own environment and service account pass');
  let said = '';
  try { V.guard(home, sa('demo-venue-kb'), 'leichhardt-kitchen'); } catch (e) { said = e.message; }
  ok(said && !/PRIVATE KEY|made-up|demo-venue-kb/.test(said), 'guard: the refusal names no secret and no other project');
  ok(V.scriptProject({}) === 'leichhardt-kitchen' && V.scriptProject({ VENUE: 'leichhardt' }) === 'leichhardt-kitchen' && throws(() => V.scriptProject({ VENUE: 'nowhere' }), /no venue/), 'server scripts: Leichhardt without VENUE, and an unknown venue refused');

  // 3. Every job that holds a venue's secrets runs in that venue's environment and guards first
  const wfDir = path.join(root, '.github', 'workflows');
  for (const f of fs.readdirSync(wfDir).filter(f => f.endsWith('.yml'))) {
    const text = fs.readFileSync(path.join(wfDir, f), 'utf8'), lines = text.split('\n');
    const start = lines.indexOf('jobs:');
    if (start < 0) continue;
    const jobs = [];
    for (let i = start + 1; i < lines.length; i++) if (/^  [a-z][a-z0-9_-]*:\s*$/.test(lines[i])) jobs.push(i);
    jobs.forEach((at, k) => {
      const body = lines.slice(at, k + 1 < jobs.length ? jobs[k + 1] : lines.length).join('\n'), name = f + ' ' + lines[at].trim();
      if (!/secrets\.(FIREBASE_SA|KITCHEN_PIN|OWNER_EMAIL|BACKUP_KEY)/.test(body)) return;
      ok(/\n    environment:\n      name: [^\n]+\n      deployment: false/.test(body), name + ' runs in its venue\'s environment, with no deployment record');
      const guard = body.search(/venues\.cjs guard/), firstUse = body.search(/node (?!scripts\/venues\.cjs)[^\n]*\.(m?js|cjs)|bash scripts\/venue-deploy/);
      const readsKitchen = /secrets\.(FIREBASE_SA|KITCHEN_PIN)/.test(body) && f !== 'prep-minimums.yml';
      if (readsKitchen) ok(guard > 0 && (firstUse < 0 || guard < firstUse), name + ' guards its venue\'s project before any script runs');
    });
  }
  // config/platform (24 Nov 2026): every run of the access preparation gets the venue's own PLATFORM_ID, so publish writes
  // the platform owner's record and the verify after publishing checks it (empty at Leichhardt: no record)
  const accessSteps = fs.readFileSync(path.join(wfDir, 'publish-rules.yml'), 'utf8').split('\n      - name: ').filter(x => /node access-bootstrap\.mjs/.test(x));
  ok(accessSteps.length === 2 && accessSteps.every(x => /\n          PLATFORM_ID: \$\{\{ secrets\.PLATFORM_STAFF_ID \}\}\n/.test(x)), 'publish rules: both access preparation steps pass PLATFORM_ID from PLATFORM_STAFF_ID (' + accessSteps.length + ' steps)');
  ok(/KITCHEN_PIN="\$PIN" PLATFORM_ID="\$PID" node scripts\/access-bootstrap\.mjs/.test(fs.readFileSync(path.join(root, 'scripts', 'publish-rules.sh'), 'utf8')), 'publish-rules.sh passes the platform owner\'s profile id to the access preparation');
  ok(!/secrets\.KITCHEN_PIN/.test(fs.readFileSync(path.join(wfDir, 'nightly-backup.yml'), 'utf8').split('Last night\'s backup')[1].split('Read the book')[0]), 'backup: last night\'s file is found without the kitchen PIN');
  ok(/kitchen-book-\$VENUE-backup-\[0-9\]\+/.test(fs.readFileSync(path.join(wfDir, 'nightly-backup.yml'), 'utf8')), 'backup: only this venue\'s own artifact is looked for');

  // 4. A made-up second venue's copy of the book
  const reg = registry();
  const out = path.join(tmp, 'site');
  const r = site.build('demo', out, { venuesDir: reg, now: Date.parse('2026-11-19T02:00:00Z') });
  ok(r.project === 'demo-venue-kb' && r.files > 50, 'the copy is made (' + r.files + ' files)');
  const read = f => fs.readFileSync(path.join(out, f), 'utf8');
  ok(read('js/firebase-config.js') === V.configJs(demo), 'the copy\'s settings are the venue\'s own');
  const hosts = V.cspAuthHosts(read('index.html'));
  ok(hosts.length === 1 && hosts[0] === 'https://demo-venue-kb.firebaseapp.com', 'the copy\'s security header names its own sign-in host only (' + hosts.join(', ') + ')');
  global.window = {}; eval(read('js/data.js'));
  const book = global.window.LK_DATA;
  ok(book.recipes.length === 0 && book.menuOrder.length === 0 && book.fnStock.length === 0 && book.allergens.length === 10 && book.updated === '19 November 2026', 'the copy\'s book is empty, with the ten allergens');
  const man = JSON.parse(read('manifest.webmanifest'));
  ok(man.name === 'Seaside Kitchen Book' && man.id === '/' && /Seaside Hotel/.test(man.description), 'the installed app has the venue\'s name and its own id');
  const leftovers = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|html|css|webmanifest|json|svg)$/.test(e.name) && /leichhardt/i.test(fs.readFileSync(p, 'utf8'))) leftovers.push(path.relative(out, p)); } })(out);
  ok(leftovers.length === 0, 'nothing in the copy names Leichhardt (' + leftovers.slice(0, 5).join(', ') + ')');
  ok(fs.readFileSync(path.join(out, 'qr.svg'), 'utf8') === fs.readFileSync(path.join(reg, 'demo', 'qr.svg'), 'utf8'), 'the copy\'s QR code is the venue\'s own');
  ok(!fs.existsSync(path.join(out, 'docs')) && !fs.existsSync(path.join(out, 'scripts')) && !fs.existsSync(path.join(out, 'firestore.rules')) && !fs.existsSync(path.join(out, 'venues')), 'notes, scripts, the rules template and the venue files stay out of the copy');
  ok(/Seaside Hotel Kitchen/.test(read('js/app.js')) && /seaside-prep-backup-/.test(read('js/prep.js')) === false && /demo-prep-backup-/.test(read('js/prep.js')), 'the top bar and saved file names say the venue (Seaside Hotel Kitchen, demo-prep-backup-)');
  const reg2 = registry(); fs.rmSync(path.join(reg2, 'demo', 'qr.png'));
  ok(throws(() => site.build('demo', path.join(tmp, 'site2'), { venuesDir: reg2 }), /qr\.png is missing/), 'no copy without the venue\'s own QR files');
  ok(throws(() => site.build('demo', out, { venuesDir: reg }), /not empty/), 'a copy is never made over another');
  ok(throws(() => site.build('leichhardt', path.join(tmp, 'site3'), { venuesDir: reg }), /GitHub Pages/), 'Leichhardt is published from the repository itself, never copied');

  // 5. The copy in Chrome, served from its own address (its own origin), signed out
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
  const server = http.createServer((q, s) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(out, p);
    if (!f.startsWith(out + path.sep) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'Last-Modified': 'Sun, 18 Oct 2026 00:00:00 GMT' });
    s.end(fs.readFileSync(f));
  });
  await new Promise(res => server.listen(0, '127.0.0.1', res));
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const fails = await live.check('demo', base, V.loadVenues(reg));
  ok(fails.length === 0, 'the live check passes on the served copy (' + fails.join('; ') + ')');
  const b = await L.start();
  try {
    for (const width of [390, 768, 1280]) {
      const p = await L.open(b, '#/', { base, width, noPin: true, who: '', wait: 1500 });
      const seen = await p.evaluate(() => ({ project: (window.LK_FIREBASE || {}).projectId, eyebrow: (document.querySelector('.rb-eb') || {}).textContent || '', venue: (document.querySelector('.rb-venue') || {}).textContent || '', venueShown: !!document.querySelector('.rb-venue') && document.querySelector('.rb-venue').getBoundingClientRect().width > 0, home: (document.querySelector('.wtop-brand') || { getAttribute: () => '' }).getAttribute('aria-label'), title: document.title, recipes: (window.LK_DATA || {}).recipes.length, body: document.body.innerText }));
      ok(seen.project === 'demo-venue-kb', width + ' px: the copy talks to its own project only');
      ok(seen.eyebrow === 'Seaside Hotel Kitchen' && /Seaside/.test(seen.title) && !/Leichhardt/i.test(seen.body), width + ' px: the top bar says Seaside Hotel Kitchen, nothing says Leichhardt (' + seen.eyebrow + ' | ' + seen.title + ')');
      ok(seen.venue === 'Seaside' && seen.venueShown === (width < 720) && seen.home === 'Kitchen Book, Seaside, home', width + ' px: the phone shows Seaside under the KB mark, and the home link says it (' + seen.venue + ')');
      ok(seen.recipes === 0, width + ' px: no recipes in the book');
      ok(!(await L.overflow(p)), width + ' px: no sideways scroll ' + (await L.overflow(p) || ''));
      await p.evaluate(() => { location.hash = '#/recipes'; }); await L.settle(p, 800);
      ok(!(await L.overflow(p)), width + ' px: the empty Recipes page has no sideways scroll');
      await L.waitFor(p, () => window.LK_PREP.rxState() === 'ok');
      for (const mode of ['pass', 'tiles']) {
        await p.locator('.find-bar .vsw [data-val="' + mode + '"]').press('Enter');
        ok(await L.txt(p, '#recipe-sync-status .empty') === 'No recipes yet.' && !(await p.$('[data-act="clearall"]')), width + ' px: ' + mode + ' says the confirmed empty book has no recipes');
      }
      if (width === 390) {
        await p.evaluate(async () => {
          const sdk = window.LK_PREP.book().fs(), get = sdk.getDoc;
          sdk.getDoc = ref => ref.path.join('/') === 'publicBook/index' ? Promise.resolve({ metadata: { fromCache: true }, exists: () => false }) : get(ref);
          try { await window.LK_PREP.rxSync(true); } finally { sdk.getDoc = get; }
        });
        const status = await L.txt(p, '#recipe-sync-status');
        ok(/No signal/.test(status || '') && !/No recipes yet/.test(status || '') && !(await p.$('[data-act="clearall"]')), 'an empty memory snapshot reports no signal without claiming there are no recipes');
      }
      const errs = p.errors.filter(e => !/net::ERR|Failed to load resource/i.test(e));
      ok(errs.length === 0, width + ' px: no JS errors (' + errs.slice(0, 3).join(' | ') + ')');
      await p.context().close();
    }
  } finally { await b.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  L.report(R);
})().catch(e => { console.log('FAIL ' + (e.stack || e)); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(1); });
