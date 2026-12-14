/*
  The night watch (14 Dec 2026, docs/night-watch.md, scripts/night-watch.cjs). No browser and no GitHub: plan() is given
  made-up moments and the runs GitHub would list, and says what to start.
  The cases are real nights from GitHub's own timer: for the night of 3 Dec 2026 (kitchen time) it started no Nightly
  learning at all, and on 13 Dec it started the 03:00 run at 16:48. Under the watch both start at 03:00.
  guard() is what a night job asks before its work: a late timed run never reads the book twice, never goes past 3 tries,
  and Fold recipes never folds before tonight's backup. A green run that did no work counts as nothing.
  Also checks the workflows: Cut-off pushes runs the watch with no link to the push job, and each night job asks first.
*/
const fs = require('fs'), path = require('path');
const W = require('../scripts/night-watch.cjs');
let n = 0, fails = 0;
function ok(cond, msg) { n++; if (cond) console.log('PASS ' + msg); else { fails++; console.log('FAIL ' + msg); } }
function eq(a, b, msg) { const same = JSON.stringify(a) === JSON.stringify(b); ok(same, msg + (same ? '' : ' (got ' + JSON.stringify(a) + ', wanted ' + JSON.stringify(b) + ')')); }

const at = s => Date.parse(s);
const run = (created, status, conclusion, updated) => ({ created_at: created, updated_at: updated || created, status, conclusion: conclusion || null });
const L = 'nightly-learning.yml', B = 'nightly-backup.yml', F = 'recipe-fold.yml';
// The three night jobs (the weekly ones and the overnight check have their own checks below)
const acts = (ms, runs, backupIn) => W.plan(at(ms), runs || {}, !!backupIn).filter(s => [L, B, F].includes(s.file)).map(s => s.action);

// The night: from 17:00 UTC (03:00 kitchen time) to 17:00 the next day
eq(new Date(W.nightStart(at('2026-12-13T17:00:00Z'))).toISOString(), '2026-12-13T17:00:00.000Z', '03:00 kitchen time starts the night');
eq(new Date(W.nightStart(at('2026-12-13T16:59:59Z'))).toISOString(), '2026-12-12T17:00:00.000Z', 'a second before 03:00 is still the night before');
eq(new Date(W.nightStart(at('2026-12-14T06:48:00Z'))).toISOString(), '2026-12-13T17:00:00.000Z', 'the afternoon belongs to the night that started at 03:00');
eq(W.nightDay(W.nightStart(at('2026-12-13T17:30:00Z'))), '2026-12-14', 'the night is named by its kitchen date');

// Before 03:00 nothing starts: the day is not finished yet
eq(acts('2026-12-13T16:50:00Z', { [L]: [run('2026-12-12T17:01:00Z', 'completed', 'success')], [B]: [run('2026-12-12T17:31:00Z', 'completed', 'success')], [F]: [run('2026-12-12T18:41:00Z', 'completed', 'success')] }),
  ['passed', 'passed', 'passed'], 'at 02:50 last night\'s runs count, nothing starts');

// 3 Dec 2026: GitHub's timer started nothing. At 03:00 the watch starts learning, the others wait for their time.
eq(acts('2026-12-02T17:00:20Z', {}), ['start', 'early', 'early'], 'night of 3 Dec (no run from GitHub): learning starts at 03:00');
eq(acts('2026-12-02T17:30:15Z', { [L]: [run('2026-12-02T17:00:25Z', 'completed', 'success', '2026-12-02T17:03:30Z')] }), ['passed', 'start', 'early'], 'backup starts at 03:30');
eq(acts('2026-12-02T18:40:10Z', { [L]: [run('2026-12-02T17:00:25Z', 'completed', 'success')], [B]: [run('2026-12-02T17:30:20Z', 'completed', 'success')] }, true),
  ['passed', 'passed', 'start'], 'Fold recipes starts at 04:40 with tonight\'s backup in');

// 13 Dec 2026: GitHub's 03:00 run came at 16:48. With the watch, learning passed at 03:03 and that late run counts as tonight's
const dec13 = { [L]: [run('2026-12-12T17:00:30Z', 'completed', 'success', '2026-12-12T17:03:10Z')], [B]: [run('2026-12-12T17:30:30Z', 'completed', 'success')], [F]: [run('2026-12-12T18:40:30Z', 'completed', 'success')] };
eq(acts('2026-12-13T06:48:32Z', dec13, true), ['passed', 'passed', 'passed'], '13 Dec at 16:48: every night job already passed, nothing starts again');

// Fold recipes never folds the night before's file: it waits for tonight's backup
eq(acts('2026-12-13T19:00:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'completed', 'success')], [B]: [run('2026-12-13T17:30:30Z', 'in_progress')] }), ['passed', 'running', 'waiting'], 'backup still running: fold waits');
eq(acts('2026-12-13T19:00:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'completed', 'success')], [B]: [run('2026-12-13T17:30:30Z', 'completed', 'success')] }, false), ['passed', 'passed', 'waiting'],
  'backup passed but the book\'s own file is not in: fold waits');
eq(acts('2026-12-13T19:00:00Z', { [B]: [run('2026-12-12T17:30:30Z', 'completed', 'success')] }), ['start', 'start', 'waiting'], 'only last night\'s backup: fold waits, the others start');

// A run that is queued or running is left alone
eq(acts('2026-12-13T17:10:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'queued')] }), ['running', 'early', 'early'], 'a queued learning run is not started twice');

// A failed run is tried again after 20 minutes, 3 runs a night at most
const failed = (c, u) => run(c, 'completed', 'failure', u);
eq(acts('2026-12-13T17:10:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z')] })[0], 'pause', 'failed 6 minutes ago: waits');
eq(acts('2026-12-13T17:30:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z')] })[0], 'start', 'failed 26 minutes ago: tries again');
eq(acts('2026-12-13T18:30:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z'), failed('2026-12-13T17:30:30Z', '2026-12-13T17:34:00Z')] })[0], 'start', 'second failure: the third try');
const three = [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z'), failed('2026-12-13T17:30:30Z', '2026-12-13T17:34:00Z'), failed('2026-12-13T18:00:30Z', '2026-12-13T18:04:00Z')];
eq(acts('2026-12-13T23:00:00Z', { [L]: three })[0], 'gave-up', 'three failed runs: no fourth (the kitchen\'s reads), the owner is told');
eq(acts('2026-12-14T17:00:30Z', { [L]: three })[0], 'start', 'the next night starts afresh');
eq(acts('2026-12-13T23:00:00Z', { [L]: [failed('2026-12-13T17:00:30Z'), run('2026-12-13T17:30:30Z', 'completed', 'success')] })[0], 'passed', 'a failure then a pass: passed');
eq(acts('2026-12-13T17:35:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'completed', 'cancelled', '2026-12-13T17:01:00Z')] })[0], 'start', 'a cancelled run is not a pass: it starts again');
eq(acts('2026-12-13T17:10:00Z', { [L]: [run('2026-12-13T17:00:30Z', 'completed', 'cancelled', '2026-12-13T17:01:00Z')] })[0], 'pause', 'after a cancelled run it still waits 20 minutes');
const can = (c, u) => run(c, 'completed', 'cancelled', u);
const idle = (c) => Object.assign(run(c, 'completed', 'success'), { worked: false });
eq(acts('2026-12-13T19:30:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z'), can('2026-12-13T17:30:30Z', '2026-12-13T17:31:00Z'), failed('2026-12-13T18:00:30Z', '2026-12-13T18:04:00Z')] })[0], 'start',
  'a run cancelled in the queue does not use up a try (2 failures and a cancel: the third try starts)');
eq(acts('2026-12-13T23:00:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z'), failed('2026-12-13T17:30:30Z', '2026-12-13T17:34:00Z'), failed('2026-12-13T18:00:30Z', '2026-12-13T18:04:00Z'),
  idle('2026-12-13T19:00:00Z'), failed('2026-12-13T20:00:00Z'), failed('2026-12-13T20:30:00Z')] })[0], 'gave-up', 'failed runs by hand after 3 tries: still the 3 tries, not the backstop');
eq(W.decide(W.JOBS[0], [failed('2026-12-13T17:00:30Z'), failed('2026-12-13T17:30:30Z'), failed('2026-12-13T18:00:30Z'), idle('2026-12-13T19:00:00Z'), failed('2026-12-13T20:00:00Z'), failed('2026-12-13T20:30:00Z')], at('2026-12-13T23:00:00Z'), false).why,
  '5 runs tonight, none passed', 'and the reason names the failed runs, not "no work done"');

// A green run that did no work (the guard stopped it, or one venue picked by hand) is neither a pass nor a try
const did = (c) => Object.assign(run(c, 'completed', 'success'), { worked: true });
eq(acts('2026-12-13T19:00:00Z', { [L]: [did('2026-12-13T17:00:30Z')], [B]: [did('2026-12-13T17:30:30Z')], [F]: [idle('2026-12-13T18:40:30Z')] }, true), ['passed', 'passed', 'start'],
  'a timed Fold run that stopped before tonight\'s backup does not count: fold still starts once the file is in');
eq(acts('2026-12-13T23:00:00Z', { [L]: three.concat([idle('2026-12-13T22:00:00Z')]) })[0], 'gave-up', 'a stopped run is not a fourth try either');
eq(acts('2026-12-13T17:40:00Z', { [L]: [idle('2026-12-13T17:05:00Z'), idle('2026-12-13T17:15:00Z'), idle('2026-12-13T17:25:00Z')] })[0], 'start', 'stopped runs never use up the 3 tries');
const sixIdle = [0, 1, 2, 3, 4, 5].map(i => idle('2026-12-13T17:' + (10 + i * 5) + ':00Z'));
eq(acts('2026-12-13T18:30:00Z', { [L]: sixIdle })[0], 'gave-up', 'six runs that ended with no work: stop, never one every 10 minutes (a renamed work job)');
eq(W.worked(W.JOBS[0], [{ name: 'Learn (leichhardt)', conclusion: 'success' }], ['leichhardt']), true, 'Learn (leichhardt) passed: the run did its work');
eq(W.worked(W.JOBS[0], [{ name: 'Learn (${{ matrix.venue.id }})', conclusion: 'skipped' }], ['leichhardt']), false, 'the work job skipped by the guard: no work done');
eq(W.worked(W.JOBS[0], [{ name: 'Learn (strand)', conclusion: 'success' }], ['leichhardt']), false, 'one other venue picked by hand is not the night\'s work');
eq(W.worked(W.JOBS[1], [{ name: 'Backup (leichhardt)', conclusion: 'success' }, { name: 'Backup (seaside)', conclusion: 'failure' }], ['leichhardt', 'seaside']), false, 'every venue that is set up must pass');
eq(W.worked(W.JOBS[2], [{ name: 'Fold (leichhardt)', conclusion: 'success' }, { name: 'Draft pull request', conclusion: 'skipped' }], ['leichhardt']), true, 'Fold with nothing to fold did its work');
eq(W.worked(W.JOBS[0], [], []), false, 'no venue set up: no work done');

// A run still going from before 03:00 is still running
eq(acts('2026-12-13T17:05:00Z', { [L]: [run('2026-12-13T16:58:00Z', 'in_progress')] })[0], 'running', 'a run started at 02:58 and still going: no second one');

// The guard: GitHub's own timed run, and a run the watch started, do the work only when the watch would start it now
const G = (i, ms, runs, b) => W.guard(W.JOBS[i], runs, at(ms), !!b);
ok(G(0, '2026-12-14T02:00:00Z', [did('2026-12-13T17:00:30Z')]), 'timed learning run at 12:00 after the 03:00 run passed: does nothing');
ok(G(0, '2026-12-14T02:00:00Z', three), 'timed learning run after 3 failed tries: does nothing (the reads cap holds)');
ok(G(0, '2026-12-13T17:10:00Z', [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z')]), 'timed run 6 minutes after a failure: waits for the watch\'s retry');
ok(G(2, '2026-12-13T18:41:00Z', [], false), 'timed Fold run before tonight\'s backup is in: does nothing (never the night before\'s file)');
ok(!G(2, '2026-12-13T18:41:00Z', [], true), 'timed Fold run with tonight\'s backup in: folds');
ok(!G(0, '2026-12-13T17:00:40Z', []), 'the watch\'s own run at 03:00 does the work');
ok(!G(0, '2026-12-14T09:00:00Z', []), 'with no watch (the push timer stopped) GitHub\'s late timed run still does the work');
ok(G(0, '2026-12-13T17:01:00Z', [did('2026-12-13T17:00:05Z')]), 'the watch\'s run queued behind a timed run that passed: does nothing (no double read)');
// Two runs in one night, one at a time (the workflow's concurrency): the watch's run A is going while GitHub's timed run S
// waits. A asks first and sees S queued: it stops. Then S sees A finished with no work, and does it. Never both stop.
ok(G(0, '2026-12-13T17:01:00Z', [run('2026-12-13T17:00:50Z', 'queued')]), 'A sees S queued behind it: A stops');
ok(!G(0, '2026-12-13T17:02:00Z', [idle('2026-12-13T17:00:30Z')]), 'S sees A finished with no work: S does the work');
ok(G(0, '2026-12-13T17:05:00Z', [did('2026-12-13T17:00:30Z')]), 'and if A did the work, S then stops');

// The overnight check (14 Dec 2026, scripts/overnight-check.cjs): from 05:07, once learning and backup have finished. It
// also runs after each night job (workflow_run); those runs come before 05:07 and are not tonight's check.
const O = 'overnight-check.yml', oi = W.JOBS.findIndex(j => j.file === O);
const oc = (ms, runs, backupIn) => W.plan(at(ms), runs || {}, !!backupIn)[oi];
// These nights are Monday 14 Dec, so the week's lock probe passed at 04:00 too (the check also waits for it, below)
const probeOk = { 'lock-probe.yml': [did('2026-12-13T18:00:30Z')] };
const nightDone = Object.assign({ [L]: [did('2026-12-13T17:00:30Z')], [B]: [did('2026-12-13T17:30:30Z')], [F]: [did('2026-12-13T18:40:30Z')] }, probeOk);
ok(oi === W.JOBS.length - 1 && W.JOBS[2].file === F, 'the overnight check is last and Fold recipes stays third (run() asks it again by place)');
eq(W.JOBS[oi], { file: O, name: 'Overnight check', due: 127, work: 'Write', after: true }, 'the overnight check\'s entry');
eq(oc('2026-12-13T19:00:00Z', nightDone).action, 'early', 'at 05:00 the check is early');
eq(oc('2026-12-13T19:07:30Z', nightDone).action, 'start', 'at 05:07, learning and backup passed: the check starts');
eq(oc('2026-12-13T19:07:30Z', Object.assign({}, nightDone, { [O]: [did('2026-12-13T17:35:00Z'), did('2026-12-13T18:10:00Z')] })).action, 'start',
  'checks that ran after the night jobs, before 05:07, are not tonight\'s check');
eq(oc('2026-12-13T20:00:00Z', Object.assign({}, nightDone, { [O]: [did('2026-12-13T19:07:40Z')] })).action, 'passed', 'a check from 05:07 on that wrote the record: passed');
eq(oc('2026-12-13T20:00:00Z', Object.assign({}, nightDone, { [O]: [did('2026-12-13T19:30:00Z')] })).action, 'passed', 'a check after a night job at 05:30 counts too');
eq(oc('2026-12-13T19:10:00Z', Object.assign({}, nightDone, { [O]: [idle('2026-12-13T19:07:40Z')] })).action, 'start', 'a check the guard stopped counts as nothing');
const wait = (ms, runs) => oc(ms, Object.assign({}, probeOk, runs));
eq(wait('2026-12-13T19:07:30Z', { [L]: [did('2026-12-13T17:00:30Z')], [B]: [run('2026-12-13T19:05:00Z', 'in_progress')] }),
  { file: O, name: 'Overnight check', action: 'waiting', why: 'waits for the night jobs to finish' }, 'backup still running at 05:07: the check waits');
eq(wait('2026-12-13T19:10:00Z', { [L]: [failed('2026-12-13T17:00:30Z', '2026-12-13T17:04:00Z'), failed('2026-12-13T17:30:30Z', '2026-12-13T17:34:00Z')], [B]: [did('2026-12-13T17:30:30Z')] }).action,
  'waiting', 'learning failed twice and is due a third try: the check waits for it');
eq(wait('2026-12-13T19:10:00Z', { [L]: [failed('2026-12-13T19:00:30Z', '2026-12-13T19:04:00Z')], [B]: [did('2026-12-13T17:30:30Z')] }).action,
  'waiting', 'learning failed 6 minutes ago (its pause): the check waits');
eq(wait('2026-12-13T19:10:00Z', { [L]: three, [B]: [did('2026-12-13T17:30:30Z')] }).action, 'start', 'learning gave up after 3 runs: the check starts and reads that');
eq(wait('2026-12-13T19:10:00Z', { [L]: [did('2026-12-13T17:00:30Z')], [B]: [did('2026-12-13T17:30:30Z')], [F]: [run('2026-12-13T19:05:00Z', 'in_progress')] }).action,
  'start', 'Fold recipes still running does not hold the check');
eq(wait('2026-12-13T19:10:00Z', Object.assign({}, nightDone, { [O]: [run('2026-12-13T19:00:00Z', 'in_progress')] })).action, 'running', 'a check after a night job still running: no second one');
ok(W.guard(W.JOBS[oi], [], at('2026-12-13T19:07:30Z'), false, true), 'the guard: the watch\'s check while backup runs does nothing');
ok(!W.guard(W.JOBS[oi], [], at('2026-12-13T19:07:30Z'), false, false), 'the guard: the watch\'s check at 05:07 with the night jobs done goes ahead');
ok(W.guard(W.JOBS[oi], [did('2026-12-13T19:07:40Z')], at('2026-12-14T00:00:00Z'), false, false), 'the guard: GitHub\'s late timed check after tonight\'s check passed does nothing');
eq(W.AFTER, [L, B], 'tonight\'s check counts from when learning and backup finished');
eq(W.WAIT, [L, B, 'lock-probe.yml'], 'the check waits for learning, backup and the Monday lock probe');
// Monday: the probe failed at 04:00 and 04:30 (its 10 minute limit) and its third try is running or due; a check now
// would read try 2's failure, and try 3's pass would not reach the Inbox until Tuesday
const pfail = (c, u) => run(c, 'completed', 'failure', u);
const probe2 = [pfail('2026-12-13T18:00:30Z', '2026-12-13T18:10:30Z'), pfail('2026-12-13T18:30:30Z', '2026-12-13T18:40:30Z')];
const night = Object.assign({}, nightDone); delete night['lock-probe.yml'];
eq(oc('2026-12-13T19:10:00Z', Object.assign({}, night, { 'lock-probe.yml': [run('2026-12-13T19:00:30Z', 'in_progress')].concat(probe2) })).action, 'waiting', 'Monday 05:10, the probe\'s third try running: the check waits');
eq(oc('2026-12-13T18:52:00Z', Object.assign({}, night, { 'lock-probe.yml': [pfail('2026-12-13T18:30:30Z', '2026-12-13T18:52:00Z'), probe2[0]] })).action, 'early', 'Monday 04:52: the check is early anyway');
eq(oc('2026-12-13T19:10:00Z', Object.assign({}, night, { 'lock-probe.yml': [pfail('2026-12-13T18:30:30Z', '2026-12-13T19:05:00Z'), probe2[0]] })).action, 'waiting', 'Monday 05:10, the probe failed 5 minutes ago (its pause): the check waits');
eq(oc('2026-12-13T19:40:00Z', Object.assign({}, night, { 'lock-probe.yml': [did('2026-12-13T19:00:30Z')].concat(probe2) })).action, 'start', 'Monday 05:40, the third try passed: the check starts and reads the pass');
eq(oc('2026-12-13T19:40:00Z', Object.assign({}, night, { 'lock-probe.yml': [pfail('2026-12-13T19:00:30Z', '2026-12-13T19:10:30Z')].concat(probe2) })).action, 'start', 'Monday, the probe gave up after 3 tries: the check starts and reads that');
eq(oc('2026-12-14T19:10:00Z', { [L]: [did('2026-12-14T17:00:30Z')], [B]: [did('2026-12-14T17:30:30Z')], 'lock-probe.yml': [did('2026-12-13T18:00:30Z')] }).action, 'start', 'Tuesday: Monday\'s probe passed this week, so it holds nothing');
eq(oc('2026-12-14T03:00:00Z', Object.assign({}, nightDone, { [O]: [did('2026-12-13T19:07:40Z')], 'lock-probe.yml': [did('2026-12-14T02:00:30Z')].concat(probeOk['lock-probe.yml']) })).action, 'passed', 'Monday 13:00, a probe run by hand at 12:00 after the 05:07 check: no second check today');
ok(W.worked(W.JOBS[oi], [{ name: 'Write (leichhardt)', conclusion: 'success' }], ['leichhardt']), 'Write (leichhardt) passed: the check did its work');

// The backup file of the book's own venue, in the run that made it
eq(W.liveVenues(), ['leichhardt'], 'the venues set up now: Leichhardt (the Strand is on hold)');
eq(W.foldVenue(), 'leichhardt', 'Fold recipes\' venue is the one on GitHub Pages with the full book');
ok(W.hasBackupOf('leichhardt', [{ name: 'kitchen-book-leichhardt-backup-77', expired: false }], 77), 'the venue\'s file in that run counts');
ok(!W.hasBackupOf('leichhardt', [{ name: 'kitchen-book-strand-backup-77', expired: false }], 77), 'another venue\'s file does not');
ok(!W.hasBackupOf('leichhardt', [{ name: 'kitchen-book-leichhardt-backup-76', expired: false }], 77), 'a file named for another run does not');
ok(!W.hasBackupOf('', [{ name: 'kitchen-book--backup-77', expired: false }], 77), 'no venue, no file');

// The weekly jobs: the week runs from Monday 03:00 kitchen time (Sunday 17:00 UTC)
const P = 'lock-probe.yml', R = 'flaky-report.yml';
const wk = (ms, runs) => W.plan(at(ms), runs || {}, false).filter(s => [P, R].includes(s.file)).map(s => s.action);
eq(new Date(W.weekStart(at('2026-12-13T17:00:00Z'))).toISOString(), '2026-12-13T17:00:00.000Z', 'the week starts on Monday 03:00 (Sunday 17:00 UTC)');
eq(new Date(W.weekStart(at('2026-12-19T06:00:00Z'))).toISOString(), '2026-12-13T17:00:00.000Z', 'Saturday afternoon belongs to the week that started on Monday');
eq(new Date(W.weekStart(at('2026-12-13T16:59:00Z'))).toISOString(), '2026-12-06T17:00:00.000Z', 'Monday 02:59 is still the week before');
eq(W.nightDay(W.weekStart(at('2026-12-15T00:00:00Z'))), '2026-12-14', 'the week is named by its Monday');
// 14 Dec 2026: GitHub's timer had started neither by 09:00. The watch starts the probe at 04:00 and the report at 07:13
eq(wk('2026-12-13T17:30:00Z'), ['early', 'early'], 'Monday 03:30: neither is due yet');
eq(wk('2026-12-13T18:00:20Z'), ['start', 'early'], 'Monday 04:00: the lock probe starts');
eq(wk('2026-12-13T21:20:00Z', { [P]: [Object.assign(run('2026-12-13T18:00:30Z', 'completed', 'success'), { worked: true })] }), ['passed', 'start'], 'Monday 07:20: the report starts, the probe passed');
const weekDone = { [P]: [Object.assign(run('2026-12-13T18:00:30Z', 'completed', 'success'), { worked: true })], [R]: [Object.assign(run('2026-12-13T21:20:30Z', 'completed', 'success'), { worked: true })] };
eq(wk('2026-12-17T03:00:00Z', weekDone), ['passed', 'passed'], 'Thursday: both passed this week, nothing starts');
eq(wk('2026-12-20T18:00:20Z', weekDone), ['start', 'early'], 'the next Monday 04:00: the probe starts again');
// The lock probe that fails (the rules do not match) is tried 3 times, then the owner hears, and that week's issue stays one issue
const pf = (c, u) => run(c, 'completed', 'failure', u);
const probe3 = [pf('2026-12-13T18:00:30Z', '2026-12-13T18:03:00Z'), pf('2026-12-13T18:30:30Z', '2026-12-13T18:33:00Z'), pf('2026-12-13T19:00:30Z', '2026-12-13T19:03:00Z')];
eq(wk('2026-12-15T09:00:00Z', { [P]: probe3 })[0], 'gave-up', 'three failed probes: no fourth this week');
ok(W.guard(W.JOBS.find(j => j.file === P), probe3, at('2026-12-14T00:00:00Z'), false), 'GitHub\'s late timed probe after 3 failures: does nothing');
ok(W.guard(W.JOBS.find(j => j.file === P), weekDone[P], at('2026-12-14T00:00:00Z'), false), 'GitHub\'s late timed probe after the watch\'s passed: does nothing');
ok(!W.guard(W.JOBS.find(j => j.file === P), [], at('2026-12-14T00:00:00Z'), false), 'with no watch, GitHub\'s late timed probe still runs');
const probeJob = W.JOBS.find(j => j.file === P), reportJob = W.JOBS.find(j => j.file === R);
eq(W.issueTitle(probeJob, at('2026-12-15T09:00:00Z')), W.issueTitle(probeJob, at('2026-12-19T09:00:00Z')), 'one issue for the whole week, not one a night');
eq(W.issueTitle(probeJob, at('2026-12-15T09:00:00Z')), 'A weekly job did not finish: week of 2026-12-14', 'the weekly issue names its Monday');
eq(W.issueTitle(W.JOBS[0], at('2026-12-15T09:00:00Z')), 'A night job did not finish: night of 2026-12-15', 'the night issue names its night');
eq(W.worked(probeJob, [{ name: 'Probe (leichhardt)', conclusion: 'success' }], ['leichhardt']), true, 'Probe (leichhardt) passed: the week\'s probe is done');
eq(W.worked(reportJob, [{ name: 'Week', conclusion: 'success' }, { name: 'report', conclusion: 'success' }], []), true, 'the report job passed: the week\'s report is in');
eq(W.worked(reportJob, [{ name: 'Week', conclusion: 'success' }, { name: 'report', conclusion: 'skipped' }], []), false, 'the report skipped by the guard: no report');

// The workflows
const root = path.join(__dirname, '..');
const wf = f => fs.readFileSync(path.join(root, '.github', 'workflows', f), 'utf8');
const cut = wf('cutoff-push.yml'), watch = cut.split('\n  night-watch:\n')[1] || '';
ok(!!watch, 'Cut-off pushes has the Night watch job');
ok(/node scripts\/night-watch\.cjs run/.test(watch), 'the Night watch runs the watch');
ok(!/\n    needs:/.test(watch) && /continue-on-error: true/.test(watch), 'the Night watch has no link to the push job and never turns its run red');
ok(/actions: write/.test(watch) && !/secrets\./.test(watch), 'the Night watch starts workflows with the built-in token only, no venue secret');
for (const job of W.JOBS) {
  const text = wf(job.file);
  // worked() finds the work job by its name: a renamed job would make every run look idle
  const head = (text.split('\n  ' + job.work + ':\n')[1] || '').split('\n    steps:')[0];   // a oneJob job's lines before its steps
  ok(job.oneJob ? !!head && !/\n?    name:/.test(head)
    : text.indexOf('    name: ' + job.work + ' (${{ ' + (job.foldOnly ? 'needs.venue.outputs.id' : 'matrix.venue.id') + ' }})\n') > 0,
    job.name + ': its work job is named as the watch looks for it (' + job.work + ')');
  ok(text.indexOf('node scripts/night-watch.cjs done ' + job.file) > 0, job.name + ': a timed run asks whether tonight\'s run passed');
  // The overnight check also runs after each night job (workflow_run), and never asks then: it names workflow_dispatch.
  ok(/if: github\.event_name == 'schedule' \|\| \(?github\.actor == 'github-actions\[bot\]'( && (inputs\.venue == ''|github\.event_name == 'workflow_dispatch')\))?\n/.test(text), job.name + ': a timed run and the watch\'s runs ask; Run workflow by hand always runs');
  if (/workflow_run:/.test(text)) ok(/github\.actor == 'github-actions\[bot\]' && github\.event_name == 'workflow_dispatch'\)\n/.test(text), job.name + ': a run after a night job never asks the guard');
  if (/venue:\n\s+description/.test(text)) ok(/github\.actor == 'github-actions\[bot\]' && inputs\.venue == ''\)/.test(text), job.name + ': a run for one venue picked by name is never stopped by the night\'s guard');
  ok(/\n    if: needs\.(venues?|week)\.outputs\.done != 'true'\n/.test(text), job.name + ': the work is skipped when the guard says so');
  ok(/workflow_dispatch:/.test(text) && /actions: read/.test(text), job.name + ': can be started by the watch and read its own runs');
}

console.log((n - fails) + ' of ' + n + ' passed');
process.exit(fails ? 1 : 0);
