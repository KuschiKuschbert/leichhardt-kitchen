/*
  The overnight check (14 Dec 2026, scripts/overnight-check.cjs, design M in docs/nightly-jobs-options/brief.md). No
  browser and no GitHub: judge() is given the runs and jobs GitHub would list, and says what the admin's Inbox record
  holds for each venue: ok, failed, none (no run did work) or missing (the job or step was renamed, never a pass).
  The backup cases are Leichhardt's real failures: the BACKUP_KEY check stopped the backup on 10 and 11 Dec 2026 (kitchen
  time 17:04, 18:38 and 09:07 the next morning), and the run at 09:10 on 12 Dec passed (job ids and links as GitHub has them).
  Also: the record's shape before it is saved, the issue for a failed Publish rules job (never twice), how
  many GitHub calls a look makes, and that every workflow, job and step name it looks for is in .github/workflows.
*/
const fs = require('fs'), os = require('os'), path = require('path');
const NW = require('../scripts/night-watch.cjs');
const C = require('../scripts/overnight-check.cjs');
let n = 0, fails = 0;
function ok(cond, msg) { n++; if (cond) console.log('PASS ' + msg); else { fails++; console.log('FAIL ' + msg); } }
function eq(a, b, msg) { const same = JSON.stringify(a) === JSON.stringify(b); ok(same, msg + (same ? '' : ' (got ' + JSON.stringify(a) + ', wanted ' + JSON.stringify(b) + ')')); }
function throws(f, re) { try { f(); return false; } catch (e) { return re.test(e.message); } }
const at = s => Date.parse(s);
const URL0 = 'https://github.com/KuschiKuschbert/leichhardt-kitchen/actions/runs/';

// A job as GitHub lists it. steps: [name, conclusion] in order.
const job = (name, conclusion, started, url, steps, status) => ({ name, status: status || 'completed', conclusion, started_at: started, html_url: url || '',
  steps: (steps || []).map((s, i) => ({ number: i + 1, name: s[0], status: 'completed', conclusion: s[1] })) });
const runOf = (id, created, jobs, conclusion) => ({ id, conclusion: conclusion || 'success', created_at: created, run_started_at: created, jobs });

// The backup job's real steps (nightly-backup.yml), stopped at the key check or all passed
const BSTEPS = ['Check the key is there before reading anything', 'Run actions/checkout@v4', 'Run actions/setup-node@v4', 'This venue\'s own project', 'Install',
  'Last night\'s backup, for the days that have not changed', 'Read the book', 'Encrypt and verify', 'Remove plaintext', 'Keep it for 90 days'];
const keyStop = () => [['Set up job', 'success']].concat(BSTEPS.map((s, i) => [s, i === 0 ? 'failure' : s === 'Remove plaintext' ? 'success' : 'skipped']), [['Complete job', 'success']]);
const allGood = () => [['Set up job', 'success']].concat(BSTEPS.map(s => [s, 'success']), [['Complete job', 'success']]);
const backupRun = (id, created, jobId, started, conclusion, strandId) => runOf(id, created, [
  job('Venues', 'success', created, URL0 + id + '/job/' + (jobId - 1), [['Set up job', 'success']]),
  job('Backup (leichhardt)', conclusion, started, URL0 + id + '/job/' + jobId, conclusion === 'success' ? allGood() : keyStop()),
  job('Backup (strand)', 'failure', started, URL0 + id + '/job/' + strandId, keyStop()),
]);
// Newest first, as GitHub lists them
const real = [
  backupRun(48895460744, '2026-12-11T23:09:55Z', 150372901123, '2026-12-11T23:10:22Z', 'success', 150372901173),
  backupRun(48894999513, '2026-12-11T23:06:40Z', 150371278467, '2026-12-11T23:07:07Z', 'failure', 150371278936),
  backupRun(48746551999, '2026-12-11T08:37:52Z', 149851733123, '2026-12-11T08:38:19Z', 'failure', 149851733068),
  backupRun(48492448256, '2026-12-10T07:03:49Z', 148966582878, '2026-12-10T07:04:12Z', 'failure', 148966582879),
];
const B = (runs, v) => C.judge('backup', runs, v || 'leichhardt');

// 1. The real backup failures, then the pass
eq(B(real.slice(1)), { st: 'failed', last: at('2026-12-11T23:07:07Z'), good: 0, url: URL0 + '48894999513/job/150371278467', step: 'Check the key is there before reading anything' },
  'three real failures at the key check: failed, the newest one\'s link and step, no good copy found');
eq(B(real.slice(3)).last, at('2026-12-10T07:04:12Z'), 'the first failure alone: last is when that job started (17:04 kitchen time)');
eq(B(real), { st: 'ok', last: at('2026-12-11T23:10:22Z'), good: at('2026-12-11T23:10:22Z'), url: '', step: '' }, 'the pass at 09:10 on 12 Dec: ok, no link and no step');
eq(B(real, 'strand').st, 'failed', 'the Strand\'s own job is judged on its own (it failed every time)');
eq(B([]), { st: 'none', last: 0, good: 0, url: '', step: '' }, 'no runs: none');

// 2. What is not work never hides a failure or a pass
const guardStopped = (id, created) => runOf(id, created, [job('Venues', 'success', created, URL0 + id + '/job/1', [['Run node scripts/night-watch.cjs done nightly-backup.yml', 'success']]),
  job('Backup (${{ matrix.venue.id }})', 'skipped', null, URL0 + id + '/job/2', [])]);
eq(B([guardStopped(49000000001, '2026-12-12T09:00:00Z')].concat(real.slice(1))).st, 'failed', 'a green run the night watch\'s guard stopped (work job skipped) after a failure: still failed, not missing');
eq(B([guardStopped(49000000001, '2026-12-12T09:00:00Z')].concat(real)).last, at('2026-12-11T23:10:22Z'), 'a guard-stopped run after the pass: last stays the pass');
const cancelled = runOf(49000000002, '2026-12-12T10:00:00Z', [job('Venues', 'success', '2026-12-12T10:00:02Z'), job('Backup (leichhardt)', 'cancelled', '2026-12-12T10:00:30Z', URL0 + '49000000002/job/9', [['Read the book', 'cancelled']])], 'cancelled');
eq(B([cancelled].concat(real.slice(1))).st, 'failed', 'a cancelled run is ignored: the failure before it stays');
eq(B([cancelled].concat(real)).st, 'ok', 'a cancelled run is ignored: the pass before it stays');
const running = runOf(49000000003, '2026-12-12T11:00:00Z', [job('Backup (leichhardt)', null, '2026-12-12T11:00:30Z', '', [], 'in_progress')]);
eq(B([running].concat(real.slice(1))).st, 'failed', 'a job still running is not work');
const strandByHand = runOf(49000000004, '2026-12-12T12:00:00Z', [job('Venues', 'success', '2026-12-12T12:00:02Z'), job('Backup (strand)', 'success', '2026-12-12T12:00:30Z', URL0 + '49000000004/job/5', allGood())]);
eq(B([strandByHand].concat(real.slice(1))).st, 'failed', 'one other venue picked by hand is neither work nor a renamed job');
const timedOut = runOf(49000000005, '2026-12-12T13:00:00Z', [job('Backup (leichhardt)', 'timed_out', '2026-12-12T13:00:30Z', URL0 + '49000000005/job/6', [['Read the book', 'cancelled']])]);
eq(B([timedOut].concat(real)), { st: 'failed', last: at('2026-12-12T13:00:30Z'), good: at('2026-12-11T23:10:22Z'), url: URL0 + '49000000005/job/6', step: 'Read the book' }, 'a job that timed out is a failure, after the last good one, at the step it stopped');
const limit = runOf(49000000007, '2026-12-12T15:00:00Z', [job('Venues', 'success', '2026-12-12T15:00:02Z'), job('Backup (leichhardt)', 'cancelled', '2026-12-12T15:00:30Z', URL0 + '49000000007/job/8', [['Read the book', 'cancelled']])], 'failure');
eq([B([limit].concat(real)).st, B([limit].concat(real)).step], ['failed', 'Read the book'], 'a job cancelled in a run that failed (stopped at its time limit): a failure, never hidden');

// 3. A renamed job or step never reads as a pass
const renamed = runOf(49000000006, '2026-12-12T14:00:00Z', [job('Venues', 'success', '2026-12-12T14:00:02Z'), job('Copy the book (leichhardt)', 'success', '2026-12-12T14:00:30Z', URL0 + '49000000006/job/7', allGood())]);
eq(B([renamed].concat(real)), { st: 'missing', last: at('2026-12-12T14:00:00Z'), good: at('2026-12-11T23:10:22Z'), url: '', step: '' }, 'the job renamed while other jobs ran: missing, the last pass kept');

// 4. Learn and the numbers, two steps of one job
const LSTEPS = ['Run actions/checkout@v4', 'Run actions/setup-node@v4', 'This venue\'s own project', 'Install', 'Learn', 'Analyse existing kitchen data', 'Read the hotel\'s events'];
const learnRun = (id, started, conc, over) => runOf(id, started, [job('Venues', 'success', started),
  job('Learn (leichhardt)', conc, started, URL0 + id + '/job/' + (id + 1), [['Set up job', 'success']].concat(LSTEPS.map(s => [s, over[s] || 'success'])))]);
const L = (k, runs) => C.judge(k, runs, 'leichhardt');
const pass = learnRun(10, '2026-12-13T17:00:30Z', 'success', {});
const learnFail = learnRun(20, '2026-12-14T17:00:30Z', 'failure', { Learn: 'failure' });
eq(L('learn', [learnFail, pass]), { st: 'failed', last: at('2026-12-14T17:00:30Z'), good: at('2026-12-13T17:00:30Z'), url: URL0 + '20/job/21', step: 'Learn' }, 'Learn failed: learn failed at its step');
eq(L('analysis', [learnFail, pass]), { st: 'ok', last: at('2026-12-14T17:00:30Z'), good: at('2026-12-14T17:00:30Z'), url: '', step: '' }, 'Learn failed, the numbers passed: analysis ok');
const anaFail = learnRun(30, '2026-12-14T17:00:30Z', 'failure', { 'Analyse existing kitchen data': 'failure' });
eq([L('learn', [anaFail]).st, L('analysis', [anaFail]).st, L('analysis', [anaFail]).step], ['ok', 'failed', 'Analyse existing kitchen data'], 'the numbers failed, Learn passed');
const guardFail = learnRun(40, '2026-12-14T17:00:30Z', 'failure', { 'This venue\'s own project': 'failure', Install: 'skipped', Learn: 'skipped' });
eq([L('learn', [guardFail]).st, L('learn', [guardFail]).step], ['failed', 'This venue\'s own project'], 'the job stopped before Learn ran: learn failed at the step that stopped it, never nothing');
const learnTimeout = learnRun(50, '2026-12-14T17:00:30Z', 'failure', { Learn: 'cancelled', 'Analyse existing kitchen data': 'skipped' });
eq([L('learn', [learnTimeout]).st, L('learn', [learnTimeout]).step, L('analysis', [learnTimeout]).st], ['failed', 'Learn', 'failed'], 'the job timed out in Learn: both failed');
const stepRenamed = runOf(60, '2026-12-14T17:00:30Z', [job('Learn (leichhardt)', 'success', '2026-12-14T17:00:30Z', URL0 + '60/job/61', [['Learn from the days', 'success'], ['Analyse existing kitchen data', 'success']])]);
eq([L('learn', [stepRenamed, pass]).st, L('learn', [stepRenamed, pass]).good, L('analysis', [stepRenamed]).st], ['missing', at('2026-12-13T17:00:30Z'), 'ok'], 'the Learn step renamed: learn missing (last pass kept), the numbers still ok');
const guarded = runOf(70, '2026-12-14T19:00:00Z', [job('Venues', 'success', '2026-12-14T19:00:00Z'), job('Learn (${{ matrix.venue.id }})', 'skipped', null, '', [])]);
eq(L('learn', [guarded, learnFail, pass]).st, 'failed', 'learning: a guard-stopped run after a failure keeps it failed');

// 5. Publish rules: a run that published nothing is not work
const R = runs => C.judge('rules', runs, 'leichhardt');
const noPublish = id => runOf(id, '2026-12-14T02:00:00Z', [job('changes', 'success', '2026-12-14T02:00:05Z'), job('Publish (${{ matrix.venue.id }})', 'skipped', null, '', [])]);
const published = (id, started, conc, steps) => runOf(id, started, [job('changes', 'success', started), job('Publish (leichhardt)', conc, started, URL0 + id + '/job/' + (id + 1), steps)]);
const goodPublish = published(100, '2026-12-12T03:00:00Z', 'success', [['This venue\'s own project', 'success'], ['Publish', 'success'], ['Prove the lock on the live book', 'success']]);
eq(R([noPublish(110), noPublish(120), goodPublish]).st, 'ok', 'site publishes with no rules change (Publish skipped): not work and not missing, the publish before counts');
eq(R([noPublish(110)]).st, 'none', 'only runs that published nothing: none');
const preview = published(130, '2026-12-14T03:00:00Z', 'success', [['This venue\'s own project', 'success'], ['Publish', 'skipped'], ['Prove the lock on the live book', 'skipped']]);
const probeFail = published(140, '2026-12-13T03:00:00Z', 'failure', [['This venue\'s own project', 'success'], ['Publish', 'success'], ['Prove the lock on the live book', 'failure']]);
eq(R([preview, probeFail, goodPublish]), { st: 'failed', last: at('2026-12-13T03:00:00Z'), good: at('2026-12-12T03:00:00Z'), url: URL0 + '140/job/141', step: 'Prove the lock on the live book' },
  'a preview by hand (Publish skipped) does not hide the failed publish before it');

// 6. Newest by the job's own start (a re-run of an older run), the link's one form, the step's length
const rerun = runOf(200, '2026-12-10T00:00:00Z', [job('Backup (leichhardt)', 'success', '2026-12-12T00:00:00Z', URL0 + '200/job/201', allGood())]);
eq(B(real.slice(1).concat([rerun])).st, 'ok', 'an older run re-run after the failures: its pass is the newest');
const bad = u => B([runOf(1, '2026-12-12T00:00:00Z', [job('Backup (leichhardt)', 'failure', '2026-12-12T00:00:00Z', u, [['Read the book', 'failure']])])]).url;
eq(bad('https://github.com/someone/leichhardt-kitchen/actions/runs/1/job/2'), '', 'a link to another repository: no link');
eq(bad(URL0 + '1/job/2?pr=3'), '', 'a link with more after it: no link');
eq(bad('javascript:alert(1)//' + URL0 + '1/job/2'), '', 'a link with anything before it: no link');
eq(bad(URL0 + '1/job/2'), URL0 + '1/job/2', 'the exact form: kept');
const long = B([runOf(1, '2026-12-12T00:00:00Z', [job('Backup (leichhardt)', 'failure', '2026-12-12T00:00:00Z', URL0 + '1/job/2', [['x'.repeat(120), 'failure']])])]);
eq(long.step.length, 80, 'a failed step\'s name is cut to 80 characters');

// 7. The record's shape before it is saved (scripts/overnight-write.mjs)
const J = (st, extra) => Object.assign({ st, last: 1765000000000, good: 1764000000000, url: '', step: '' }, extra || {});
const good = { backup: J('ok'), learn: J('ok'), analysis: J('none', { last: 0, good: 0 }), lock: J('failed', { url: URL0 + '1/job/2', step: 'Prove the lock on the live book' }), rules: J('missing') };
eq(C.checkJobs(good), good, 'a good record passes unchanged');
ok(throws(() => C.checkJobs(Object.assign({}, good, { rules: undefined })), /no rules/), 'a missing job is refused');
ok(throws(() => C.checkJobs(Object.assign({}, good, { backup: J('fine') })), /backup state/), 'a state that is not one of the four is refused');
ok(throws(() => C.checkJobs(Object.assign({}, good, { backup: J('ok', { last: -1 }) })), /last time/), 'a time below 0 is refused');
ok(throws(() => C.checkJobs(Object.assign({}, good, { backup: J('ok', { good: NaN }) })), /good time/), 'a time that is not a number is refused');
ok(throws(() => C.checkJobs(Object.assign({}, good, { backup: J('ok', { last: '1765000000000' }) })), /last time/), 'a time as text is refused');
ok(throws(() => C.checkJobs(Object.assign({}, good, { lock: J('failed', { url: 5 }) })), /not text/), 'a link that is not text is refused');
ok(throws(() => C.checkJobs(null), /not an object/) && throws(() => C.checkJobs([]), /not an object/), 'no record, or a list, is refused');
const cleaned = C.checkJobs(Object.assign({}, good, { backup: J('failed', { url: 'https://evil.example/x', step: '<img src=x onerror=alert(1)>'.repeat(5), extra: 'x' }), learn: J('ok', { url: URL0 + '1/job/2', step: 'Learn' }) }));
eq([cleaned.backup.url, cleaned.backup.step.length, 'extra' in cleaned.backup], ['', 80, false], 'a failed job: a link in any other form is dropped, the step cut to 80, other keys dropped');
eq([cleaned.learn.url, cleaned.learn.step], ['', ''], 'a job that is not failed keeps no link and no step');

// 8. The issue for a failed Publish rules job (owner's choice 4). A failed Lock probe is told by the night watch, which
// tries it again first and opens one issue after its third try (#1113), like the backup and learning.
const lockJ = { st: 'failed', last: at('2026-12-14T18:00:40Z'), good: at('2026-12-07T18:00:30Z'), url: URL0 + '300/job/301', step: 'Prove the lock on the live book' };
const issue = C.issueFor('leichhardt', 'rules', lockJ);
eq(issue.title, 'A check did not pass: Publish rules (leichhardt), 2026-12-15', 'the title names the check, the venue and the kitchen date of the failed job (04:00 Mon 15 Dec)');
ok(issue.body.split('\n')[0] === 'Publish (leichhardt) failed at the step "Prove the lock on the live book" at 04:00 kitchen time: ' + URL0 + '300/job/301', 'the first line: the job, its failed step, the time and its link');
ok(/Fix it, then use Run workflow on that job\. Close this issue once it has passed \(docs\/night-watch\.md\)\./.test(issue.body) && !/\u2014/.test(issue.title + issue.body), 'a short plain help line, no em dash');
eq(C.issueFor('leichhardt', 'rules', Object.assign({}, lockJ, { last: at('2026-12-14T13:59:00Z'), step: 'Publish' })).title, 'A check did not pass: Publish rules (leichhardt), 2026-12-14', 'Publish rules: its own title, 23:59 is still that kitchen day');
ok(C.issueFor('leichhardt', 'backup', lockJ) === null && C.issueFor('leichhardt', 'learn', lockJ) === null && C.issueFor('leichhardt', 'lock', lockJ) === null, 'no issue here for the backup, learning or lock check (the night watch tries each again and opens one)');
ok(C.issueFor('leichhardt', 'rules', Object.assign({}, lockJ, { url: '' })) === null && C.issueFor('leichhardt', 'rules', Object.assign({}, lockJ, { st: 'ok' })) === null, 'no issue without the job\'s link, or when it passed');
ok(C.told([{ body: 'Probe (leichhardt) failed: ' + lockJ.url + '\n\nFix it' }], lockJ.url), 'an issue (open or closed) with that job\'s link: already told');
ok(!C.told([], lockJ.url) && !C.told([{ body: null }], lockJ.url), 'no issue with that link: not told');
ok(!C.told([{ body: 'Probe (leichhardt) failed: ' + URL0 + '300/job/3010\n' }], lockJ.url), 'a longer job number that starts the same is another job: not told');

// 9. The workflows: every name the check looks for is there, and the check's own workflow
const root = path.join(__dirname, '..'), wfDir = path.join(root, '.github', 'workflows');
const wf = f => fs.readFileSync(path.join(wfDir, f), 'utf8');
for (const k of C.KINDS) {
  const w = C.WATCH[k], text = fs.existsSync(path.join(wfDir, w.file)) ? wf(w.file) : '';
  ok(!!text, k + ': ' + w.file + ' is there');
  ok(new RegExp('^name: ' + w.workflow + '\\n', 'm').test(text), k + ': its workflow is named "' + w.workflow + '"');
  ok(text.indexOf('\n    name: ' + w.job + ' (${{ matrix.venue.id }})\n') > 0, k + ': its job is "' + w.job + ' (<venue>)"');
  for (const s of [w.step, w.passStep].filter(Boolean)) ok(text.indexOf('\n      - name: ' + s + '\n') > 0, k + ': its step "' + s + '" is there');
  ok(['Backup', 'Learn', 'Probe', 'Publish'].indexOf(w.job) >= 0, k + ': a job name the contract names');
}
const own = wf('overnight-check.yml');
const runsOn = (own.match(/workflow_run:\n    workflows: \[([^\]]*)\]/) || [])[1] || '';
eq(runsOn.split(',').map(s => s.trim().replace(/"/g, '')).sort(), [...new Set(C.KINDS.map(k => C.WATCH[k].workflow))].sort(), 'the check follows exactly the four workflows it reads, by their names (a renamed one would stop it silently)');
ok(/^name: Overnight check\n/m.test(own) && /\n  schedule:\n    - cron: '7 19 \* \* \*'\n/.test(own) && /\n  workflow_dispatch:\n/.test(own), 'named Overnight check, GitHub\'s timer at 05:07 kitchen time, Run workflow by hand');
ok(/concurrency:\n  group: overnight-check\n  cancel-in-progress: false\n/.test(own), 'one run at a time, none cancelled');
ok(/github\.event\.workflow_run\.head_branch == 'main' && github\.event\.workflow_run\.head_repository\.full_name == github\.repository/.test(own) && !/workflow_run\.conclusion/.test(own),
  'after a run on main in this repository only, failed runs included');
const jobBody = name => (own.split('\n  ' + name + ':\n')[1] || '').split(/\n  [a-z]+:\n/)[0];
const lookJob = jobBody('look'), writeJob = jobBody('write');
ok(/\n    name: Look\n/.test('\n' + lookJob) && /timeout-minutes: 5/.test(lookJob) && /node scripts\/overnight-check\.cjs look/.test(lookJob), 'Look: 5 minutes, runs the look');
ok(/permissions:\n      contents: read\n      actions: read\n      issues: write\n/.test(lookJob) && !/secrets\./.test(lookJob), 'Look: reads runs and opens issues with the built-in token, no secret');
ok(/needs: \[venues, look\]/.test(writeJob) && /name: Write \(\$\{\{ matrix\.venue\.id \}\}\)/.test(writeJob) && /timeout-minutes: 5/.test(writeJob), 'Write: per venue, after the look, 5 minutes');
ok(writeJob.indexOf('venues.cjs guard "$VENUE"') > 0 && writeJob.indexOf('venues.cjs guard') < writeJob.indexOf('node overnight-write.mjs'), 'Write: this venue\'s own project is checked before the writer runs');
ok(/LOOK: \$\{\{ needs\.look\.outputs\.jobs \}\}/.test(writeJob) && /VENUE: \$\{\{ matrix\.venue\.id \}\}/.test(writeJob.split('Save the record')[1] || ''), 'Write: gets the look\'s answer and its venue');
const writer = fs.readFileSync(path.join(root, 'scripts', 'overnight-write.mjs'), 'utf8');
ok(/\.collection\('analysis'\)\.doc\('jobs'\)\.set\(\{ v: 1, at: Date\.now\(\), jobs \}\)/.test(writer) && !/merge/.test(writer.replace(/never a merge/, '')), 'the writer saves analysis/jobs whole, never merged');
ok(!/\.get\(|getDoc|\.doc\('health'\)/.test(writer) && /checkJobs\(/.test(writer), 'the writer reads nothing, never touches analysis/health, and checks the shape first');

// 10. A look against a stand-in GitHub: how many calls, the record in the job's output, the issue once
(async () => {
  C.settings.retryMs = 5;
  process.env.GITHUB_REPOSITORY = 'KuschiKuschbert/leichhardt-kitchen';
  const realApi = NW.api;
  let calls = [], runsByFile = {}, jobsById = {}, issues = [], fail = null;
  NW.api = async (p, opts) => {
    calls.push((opts && opts.method || 'GET') + ' ' + p);
    if (fail && fail.test(p)) throw new Error('GitHub answered 502 for ' + p.split('?')[0]);
    let m;
    if ((m = /\/actions\/workflows\/([a-z-]+\.yml)\/runs\?/.exec(p))) return { workflow_runs: (runsByFile[m[1]] || [])
      .filter(r => !/status=failure/.test(p) || r.conclusion === 'failure').filter((r, i) => /[?&]page=[2-9]/.test(p) ? false : !/status=failure/.test(p) || i < 20).map(r => ({ id: r.id, status: 'completed', conclusion: r.conclusion || 'success', created_at: r.created_at, run_started_at: r.created_at, head_repository: { full_name: 'KuschiKuschbert/leichhardt-kitchen' } })) };
    if ((m = /\/actions\/runs\/(\d+)\/jobs\?/.exec(p))) return { jobs: jobsById[m[1]] || [] };
    if (/\/issues\?state=all&labels=night-watch/.test(p)) { const pg = +((/[?&]page=(\d+)/.exec(p) || [])[1] || 1); return issues.slice((pg - 1) * 100, pg * 100); }
    if (/\/issues$/.test(p) && opts && opts.method === 'POST') { const b = JSON.parse(opts.body); issues.push({ title: b.title, body: b.body, labels: b.labels }); return {}; }
    throw new Error('not expected: ' + p);
  };
  const store = runs => runs.map(r => { jobsById[r.id] = r.jobs; return { id: r.id, created_at: r.created_at, conclusion: r.conclusion }; });
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'overnight-')), 'out');
  const quiet = async f => { const log = console.log; console.log = () => {}; try { return await f(); } finally { console.log = log; } };
  try {
    // Fifty runs that did no work: one list and 25 job lists, then it stops
    runsByFile = { 'nightly-backup.yml': store(Array.from({ length: 50 }, (_, i) => guardStopped(1000 + i, new Date(at('2026-12-14T00:00:00Z') - i * 3600e3).toISOString()))) };
    calls = [];
    const got = await quiet(() => C.runsOf('nightly-backup.yml', ['backup'], ['leichhardt'], () => {}));
    eq([calls.length, got.length], [26, 25], '50 runs with no work: 1 list and 25 job lists, no more');
    // The newest run passed after a failure: settled after 2 job lists
    runsByFile = { 'nightly-backup.yml': store(real) };
    calls = [];
    await quiet(() => C.runsOf('nightly-backup.yml', ['backup'], ['leichhardt'], () => {}));
    eq(calls.length, 2, 'the newest run passed: 1 list and 1 job list (newest work and newest pass both found)');
    runsByFile = { 'nightly-backup.yml': store(real.slice(1)) };
    calls = [];
    await quiet(() => C.runsOf('nightly-backup.yml', ['backup'], ['leichhardt'], () => {}));
    eq(calls.length, 4, 'three failures and no pass among them: every run is read looking for the last pass (1 list, 3 job lists)');

    // Publish rules: 30 newer runs that published nothing, then a failed publish. The 25 read in order miss it; the list
    // of failed runs finds it, and no real publish after it means the old rules are still live: failed.
    const ago = (i, h) => new Date(at('2026-12-14T06:00:00Z') - (i * 600e3) - (h || 0) * 3600e3).toISOString();
    const skips = Array.from({ length: 30 }, (_, i) => runOf(5000 + i, ago(i), noPublish(5000 + i).jobs));
    const badPub = runOf(6000, ago(31), [job('changes', 'success', ago(31)), job('Publish (leichhardt)', 'failure', ago(31), URL0 + '6000/job/6001', [['Publish', 'failure']])], 'failure');
    const okPub = runOf(6100, ago(32), [job('changes', 'success', ago(32)), job('Publish (leichhardt)', 'success', ago(32), URL0 + '6100/job/6101', [['Publish', 'success']])]);
    runsByFile = { 'publish-rules.yml': store(skips.concat([badPub, okPub])) };
    let pgot = await quiet(() => C.runsOf('publish-rules.yml', ['rules'], ['leichhardt'], () => {}));
    let RJ = C.judge('rules', pgot, 'leichhardt');
    eq([RJ.st, RJ.url, RJ.good], ['failed', URL0 + '6000/job/6001', at(ago(32))], 'a failed publish behind 30 runs that published nothing is still found, with the last good publish');
    // A real publish after that failure, also behind the 25: it clears it
    const okLater = runOf(6200, ago(28), [job('changes', 'success', ago(28)), job('Publish (leichhardt)', 'success', ago(28), URL0 + '6200/job/6201', [['Publish', 'success']])]);
    runsByFile = { 'publish-rules.yml': store(skips.slice(0, 28).concat([okLater], skips.slice(28), [badPub, okPub])) };
    calls = [];
    pgot = await quiet(() => C.runsOf('publish-rules.yml', ['rules'], ['leichhardt'], () => {}));
    RJ = C.judge('rules', pgot, 'leichhardt');
    eq([RJ.st, RJ.good], ['ok', at(ago(28))], 'a real publish after the failure, also further back than 25 runs: the rules are fine');
    ok(calls.length <= 1 + 25 + 1 + 8 + 50, 'the extra reads stay within their caps (' + calls.length + ' calls)');

    // A whole look: the lock check failed on Monday and a rules publish after it, everything else fine
    const rulesRun = runOf(320, '2026-12-14T19:00:00Z', [job('changes', 'success', '2026-12-14T19:00:05Z'), job('Publish (leichhardt)', 'failure', '2026-12-14T19:00:40Z', URL0 + '320/job/321', [['Publish', 'failure']])], 'failure');
    const lockRun = runOf(300, '2026-12-14T18:00:00Z', [job('Venues', 'success', '2026-12-14T18:00:05Z'), job('Probe (leichhardt)', 'failure', '2026-12-14T18:00:40Z', URL0 + '300/job/301', [['Prove the lock on the live book', 'failure']])]);
    runsByFile = { 'nightly-backup.yml': store(real), 'nightly-learning.yml': store([pass]), 'lock-probe.yml': store([lockRun, runOf(290, '2026-12-07T18:00:00Z', [job('Probe (leichhardt)', 'success', '2026-12-07T18:00:30Z', URL0 + '290/job/291', [])])]), 'publish-rules.yml': store([rulesRun, noPublish(110), goodPublish]) };
    // the push timer ran 10 minutes before this look (section 11 has the timer's own cases)
    runsByFile['cutoff-push.yml'] = [{ id: 900, created_at: '2026-12-14T19:50:00Z' }];
    C.settings.now = () => at('2026-12-14T20:00:00Z');
    process.env.GITHUB_OUTPUT = out; fs.writeFileSync(out, '');
    calls = []; issues = [];
    await quiet(() => C.look());
    const line = fs.readFileSync(out, 'utf8').trim(), rec = JSON.parse(line.replace(/^jobs=/, ''));
    ok(/^jobs=\{/.test(line) && line.split('\n').length === 1, 'the look writes one line, jobs=<JSON>, to the job\'s output');
    eq(Object.keys(rec), ['leichhardt'], 'one record for each venue that is set up (the Strand is on hold)');
    eq(Object.keys(rec.leichhardt.jobs), C.KINDS, 'every job in the record');
    eq([rec.leichhardt.jobs.backup.st, rec.leichhardt.jobs.learn.st, rec.leichhardt.jobs.analysis.st, rec.leichhardt.jobs.lock.st, rec.leichhardt.jobs.rules.st], ['ok', 'ok', 'ok', 'failed', 'failed'], 'each job\'s state');
    eq(C.checkJobs(rec.leichhardt.jobs), rec.leichhardt.jobs, 'the writer takes the look\'s answer as it is');
    eq(issues.map(i => [i.title, i.labels]), [['A check did not pass: Publish rules (leichhardt), 2026-12-15', ['night-watch']]], 'the failed rules publish opens one issue, labelled night-watch; the failed lock check none (the night watch tells it)');
    ok(calls.length < 20, 'a normal look makes few GitHub calls (' + calls.length + ')');
    fs.writeFileSync(out, '');
    await quiet(() => C.look());
    eq(issues.length, 1, 'the next look finds that job\'s link in the issue and opens no second one');
    issues[0].state = 'closed';
    await quiet(() => C.look());
    eq(issues.length, 1, 'not even once the owner closed it');

    // GitHub not answering: the look stops and writes nothing, never a record that says none
    fs.writeFileSync(out, ''); fail = /lock-probe\.yml\/runs/;
    let threw = false;
    await quiet(() => C.look()).catch(() => { threw = true; });
    ok(threw && fs.readFileSync(out, 'utf8') === '', 'a list GitHub does not answer (tried twice): the look fails and nothing goes to the writer');
    ok(calls.filter(c => /lock-probe\.yml\/runs/.test(c)).length >= 2, 'a failed call is tried once more first');
    // Opening an issue is never tried twice: a slow answer may already have opened it
    fail = /\/issues$/; issues = [];
    fs.writeFileSync(out, ''); calls = [];
    await quiet(() => C.look());
    eq(calls.filter(c => /^POST .*\/issues$/.test(c)).length, 1, 'an issue GitHub does not answer is not opened a second time');
    // The issue part failing never stops the record
    fail = /\/issues/; issues = [];
    fs.writeFileSync(out, '');
    await quiet(() => C.look());
    ok(/^jobs=/.test(fs.readFileSync(out, 'utf8')), 'issues GitHub refuses: the record still goes to the writer');

    // 11. The push timer (owner's council, 17 Dec 2026): renew the token in time, and say when the timer stopped
    const T = C.TIMER, H = 3600e3;
    eq(C.timerRenew(at('2027-09-30T13:59:00Z')), null, 'renew: 23:59 on 30 Sep 2027 kitchen time, the day before it starts telling: nothing');
    const renew = C.timerRenew(at('2027-09-30T14:00:00Z'));
    ok(renew && renew.title === 'Renew the Cut-off push timer token by ' + T.tokenEnds && renew.open === false, 'renew: from 00:00 on 1 Oct 2027 kitchen time, one issue named for the day the token ends');
    ok(renew && /TIMER\.tokenEnds and TIMER\.warnFrom in scripts\/overnight-check\.cjs/.test(renew.body) && /docs\/firestore-usage\.md/.test(renew.body),
      'renew: the issue says to move both dates here and in the note, or next year\'s reminder never comes');
    ok(T.warnFrom < T.tokenEnds && (at(T.tokenEnds) - at(T.warnFrom)) / (24 * H) >= 30, 'renew: it starts telling at least 30 days before the token ends');
    const usage = fs.readFileSync(path.join(__dirname, '..', 'docs', 'firestore-usage.md'), 'utf8');
    const [ty, tm, td] = T.tokenEnds.split('-').map(Number), MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    ok(usage.indexOf('Renew the token before ' + td + ' ' + MON[tm - 1] + ' ' + ty) >= 0, 'renew: the date here is the one docs/firestore-usage.md gives for renewing the token');
    const fresh = [{ created_at: new Date(at('2026-12-17T05:00:00Z') - (3 * H - 60e3)).toISOString() }];
    eq(C.timerStopped(fresh, at('2026-12-17T05:00:00Z')), null, 'stopped: the timer\'s newest run 2 h 59 min ago: nothing');
    const stale = C.timerStopped([{ created_at: new Date(at('2026-12-17T05:00:00Z') - (3 * H + 60e3)).toISOString() }], at('2026-12-17T05:00:00Z'));
    ok(stale && stale.title === 'The push timer has stopped' && stale.open === true && /2026-12-17 11:59 kitchen time/.test(stale.body), 'stopped: 3 h 01 min ago: one issue, with when it last ran in kitchen time');
    const none = C.timerStopped([], at('2026-12-17T05:00:00Z'));
    ok(none && /No run of Cut-off pushes started by Google's scheduler was found/.test(none.body), 'stopped: no run the timer started at all: told too');
    ok([renew, stale, none].every(a => !/github_pat_|ghp_|Bearer|Authorization/i.test(a.body)), 'neither issue holds a token or a header');
    eq([C.toldTitle([{ title: renew.title, state: 'closed' }], renew), C.toldTitle([{ title: stale.title, state: 'closed' }], stale), C.toldTitle([{ title: stale.title, state: 'open' }], stale)],
      [true, false, true], 'told: renew once ever; stopped while its issue is open, so a timer that stops again later is told again');
    const cutoffYml = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', T.file), 'utf8');
    ok(/^name: Cut-off pushes$/m.test(cutoffYml) && /\n  workflow_dispatch:/.test(cutoffYml) && /\n  schedule:/.test(cutoffYml), 'the timer\'s workflow is there, started by hand or by the timer (workflow_dispatch) and by GitHub\'s fallback (schedule)');

    // A whole look with the timer stopped: one issue, not two, and again once the owner closed it and it stopped again
    const lookRuns = { 'nightly-backup.yml': store(real), 'nightly-learning.yml': store([pass]), 'lock-probe.yml': store([runOf(290, '2026-12-07T18:00:00Z', [job('Probe (leichhardt)', 'success', '2026-12-07T18:00:30Z', URL0 + '290/job/291', [])])]), 'publish-rules.yml': store([noPublish(110), goodPublish]) };
    runsByFile = Object.assign({}, lookRuns, { 'cutoff-push.yml': [{ id: 901, created_at: '2026-12-14T10:00:00Z' }] });
    fail = null; issues = []; calls = []; fs.writeFileSync(out, '');
    await quiet(() => C.look());
    ok(/^jobs=/.test(fs.readFileSync(out, 'utf8')), 'timer stopped: the record still goes to the writer first');
    eq(issues.map(i => [i.title, i.labels]), [['The push timer has stopped', ['night-watch']]], 'timer stopped 10 hours ago: one issue, labelled night-watch');
    ok(calls.some(c => /cutoff-push\.yml\/runs\?branch=main&event=workflow_dispatch/.test(c)), 'the look asks only for the runs the timer started (workflow_dispatch), never GitHub\'s fallback');
    await quiet(() => C.look());
    eq(issues.length, 1, 'the next look while that issue is open opens no second one');
    issues[0].state = 'closed';
    await quiet(() => C.look());
    eq(issues.length, 2, 'closed by the owner and still stopped: told again');
    // From 1 Oct 2027: the renew issue, once
    runsByFile['cutoff-push.yml'] = [{ id: 902, created_at: '2027-10-01T00:55:00Z' }];
    C.settings.now = () => at('2027-10-01T01:00:00Z');
    issues = [];
    await quiet(() => C.look());
    eq(issues.map(i => i.title), ['Renew the Cut-off push timer token by ' + T.tokenEnds], 'on 1 Oct 2027 with the timer running: the renew issue alone');
    issues[0].state = 'closed';
    await quiet(() => C.look());
    eq(issues.length, 1, 'the renew issue is never opened twice, even once closed');
    // 150 newer night-watch issues since: the renew issue is on the second page, still found
    issues = Array.from({ length: 150 }, (_, i) => ({ title: 'A check did not pass: Publish rules (leichhardt), day ' + i, body: '', state: 'closed' })).concat([{ title: 'Renew the Cut-off push timer token by ' + T.tokenEnds, state: 'closed' }]);
    calls = [];
    await quiet(() => C.look());
    eq([issues.length, calls.filter(c => /\/issues\?state=all/.test(c)).length], [151, 2], 'the renew issue told long ago, behind 150 newer issues: found on page 2, not opened again');
    // The timer's list not answering: not checked, nothing about it opened, the record and the rules issue go ahead
    C.settings.now = () => at('2026-12-14T20:00:00Z');
    runsByFile = Object.assign({}, lookRuns, { 'publish-rules.yml': store([rulesRun, noPublish(110), goodPublish]) });
    fail = /cutoff-push\.yml\/runs/; issues = []; fs.writeFileSync(out, '');
    await quiet(() => C.look());
    ok(/^jobs=/.test(fs.readFileSync(out, 'utf8')), 'the timer\'s runs not answering: the record still goes to the writer');
    eq(issues.map(i => i.title), ['A check did not pass: Publish rules (leichhardt), 2026-12-15'], 'the timer\'s runs not answering: no timer issue (not checked), the failed publish still told');
    fail = null;
  } finally { NW.api = realApi; C.settings.now = () => Date.now(); }

  console.log((n - fails) + ' of ' + n + ' passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
