/*
  The overnight check (14 Dec 2026, the owner chose design M: docs/nightly-jobs-options/brief.md). It looks in GitHub at
  the jobs that keep the book safe overnight and keeps one record per venue that is set up, which the admin's Inbox reads:
    backup     job "Backup (<venue>)" in nightly-backup.yml
    learn      step "Learn" of job "Learn (<venue>)" in nightly-learning.yml (prep and order suggestions)
    analysis   step "Analyse existing kitchen data" of the same job (the numbers on the Dashboard)
    lock       job "Probe (<venue>)" in lock-probe.yml (private pages stay private)
    rules      job "Publish (<venue>)" in publish-rules.yml (the safety rules), a pass only when its step "Publish" ran
  Each one is J = { st, last, good, url, step }:
    st    ok: the newest job that did work passed; failed: it failed (or timed out); none: no job with work in the runs
          read; missing: runs did work but the job or step name was not found (renamed: never reads as a pass)
    last  when the newest job that did work started (ms, 0 when none); good: the newest one that passed (0 when none)
    url   only when failed: that job's page on GitHub, only in the one exact form below, else ''
    step  only when failed: the first failed step's name, at most 80 characters, else ''
  Did work: the job (or the step) passed or failed. Skipped, cancelled and still running are not work and never hide an
  earlier failure or pass: a run the night watch's guard stopped is green with its work job skipped, and counts as nothing.

    node scripts/overnight-check.cjs look   job Look of overnight-check.yml: reads GitHub, writes jobs=<JSON> to the job's
                                            output ({ <venue>: { jobs: {...} } }), then opens one issue (label
                                            night-watch) for a failed Publish rules job, never twice for one job,
                                            and one for the push timer (below) when it has stopped or its token is
                                            due for renewal
  scripts/overnight-write.mjs (job Write, per venue) checks the shape with checkJobs() and saves analysis/jobs whole.
  Needs GITHUB_TOKEN (or GH_TOKEN) and GITHUB_REPOSITORY. No secrets, no Firestore. GitHub calls: one list per workflow
  (4), at most 25 job lists per workflow, for Publish rules 1 more list and up to 8 failed runs' job lists (and, after a
  failed publish older than those, up to 2 more lists and 50 job lists), 1 for the push timer's runs, and 1 to 6 for
  issues: about 11 on a normal night, never more than about 175.
  A GitHub call that fails (after one more try) stops the look: nothing is written, so the record grows old and the
  Inbox says the checks did not run, never that they are fine.
  tests/overnight-check.test.js checks judge() with real runs, the record's shape and that every name it looks for is in
  the workflows.
*/
'use strict';
const fs = require('fs');
const NW = require('./night-watch.cjs');

const JOB_URL = /^https:\/\/github\.com\/KuschiKuschbert\/leichhardt-kitchen\/actions\/runs\/\d+\/job\/\d+$/;
const KINDS = ['backup', 'learn', 'analysis', 'lock', 'rules'];
const STATES = ['ok', 'failed', 'none', 'missing'];
// file: the workflow; workflow: its name: line; job: the work job's name before " (<venue>)"; step: judged by that step
// alone (learn and analysis share one job); passStep: the job passes only when this step passed (a preview or verify
// run of Publish rules by hand skips the publish and is not a publish).
const WATCH = {
  backup: { file: 'nightly-backup.yml', workflow: 'Nightly backup', job: 'Backup' },
  learn: { file: 'nightly-learning.yml', workflow: 'Nightly learning', job: 'Learn', step: 'Learn' },
  analysis: { file: 'nightly-learning.yml', workflow: 'Nightly learning', job: 'Learn', step: 'Analyse existing kitchen data' },
  lock: { file: 'lock-probe.yml', workflow: 'Lock probe', job: 'Probe' },
  rules: { file: 'publish-rules.yml', workflow: 'Publish rules', job: 'Publish', passStep: 'Publish', issue: 'Publish rules' },
};
// Jobs that only pick the venues or decide whether to publish: they pass on every run, work or not.
const SETUP_JOBS = ['Venues', 'changes'];
const MAX_FETCH = 25;   // job lists per workflow
const STEP_MAX = 80;
const FAIL = ['failure', 'timed_out'];
const t = x => Date.parse(x) || 0;

// The first failed step of a job, else the step a timeout stopped ('' when none says so).
function firstFailed(job) {
  const steps = (job.steps || []).slice().sort((a, b) => (a.number || 0) - (b.number || 0));
  const s = steps.find(x => FAIL.indexOf(x.conclusion) >= 0) || steps.find(x => x.conclusion === 'cancelled');
  return s ? String(s.name || '') : '';
}
// One finished job's answer for one kind: { st, step } or null when it did no work for that kind.
function result(w, job) {
  if (job.status !== 'completed') return null;
  const failed = FAIL.indexOf(job.conclusion) >= 0;
  if (!failed && job.conclusion !== 'success') return null;            // skipped, cancelled, neutral: no work
  const steps = job.steps || [];
  const own = w.step || w.passStep ? steps.find(s => s.name === (w.step || w.passStep)) : null;
  if (w.step) {
    if (own && own.conclusion === 'success') return { st: 'ok', step: '' };
    if (own && FAIL.indexOf(own.conclusion) >= 0) return { st: 'failed', step: own.name };
    // The job failed before (or while) its step ran: the guard, Install or a timeout. That is a failure, never nothing.
    if (failed) return { st: 'failed', step: firstFailed(job) || w.step };
    return own ? null : { st: 'missing', step: '' };                  // passed with the step skipped, or renamed
  }
  if (failed) return { st: 'failed', step: firstFailed(job) };
  if (w.passStep) return !own ? { st: 'missing', step: '' } : own.conclusion === 'success' ? { st: 'ok', step: '' } : null;
  return { st: 'ok', step: '' };
}

/*
  judge(kind, runs, venue) -> J. runs: the workflow's finished runs, each { id, conclusion, created_at, run_started_at, jobs }, jobs
  as GitHub lists them (name, status, conclusion, started_at, html_url, steps). Newest is by the job's own start, so a
  re-run of an older run counts from when it ran.
*/
function judge(kind, runs, venue) {
  const w = WATCH[kind];
  if (!w) throw new Error('Not a watched job: ' + kind);
  const name = w.job + ' (' + venue + ')', found = [];
  for (const run of runs || []) {
    const jobs = run.jobs || [];
    let job = jobs.find(j => j.name === name);
    // A job cancelled in a run that failed: GitHub may show a job stopped at its time limit that way (not seen in this
    // repository yet). A person's cancel, or a newer run replacing it, cancels the run too. fail-fast is off everywhere.
    if (job && job.conclusion === 'cancelled' && FAIL.indexOf(run.conclusion) >= 0) job = Object.assign({}, job, { conclusion: 'timed_out' });
    if (job) {
      const r = result(w, job);
      if (r) found.push({ ms: t(job.started_at), r, url: String(job.html_url || '') });
      continue;
    }
    // No job by that name, while a job that is not the venue picker, not another venue's and not an unexpanded name did
    // work: the job was renamed, and the check cannot see it.
    const other = jobs.some(j => j.status === 'completed' && (j.conclusion === 'success' || FAIL.indexOf(j.conclusion) >= 0) &&
      SETUP_JOBS.indexOf(j.name) < 0 && String(j.name || '').indexOf('${{') < 0 && String(j.name || '').indexOf(w.job + ' (') !== 0);
    if (other) found.push({ ms: t(run.run_started_at || run.created_at), r: { st: 'missing', step: '' }, url: '' });
  }
  found.sort((a, b) => b.ms - a.ms);
  const newest = found[0], pass = found.find(f => f.r.st === 'ok');
  const J = { st: newest ? newest.r.st : 'none', last: newest ? newest.ms : 0, good: pass ? pass.ms : 0, url: '', step: '' };
  if (J.st === 'failed') {
    J.url = JOB_URL.test(newest.url) ? newest.url : '';
    J.step = String(newest.r.step || '').slice(0, STEP_MAX);
  }
  return J;
}
// Found both the newest work and the newest pass: older runs cannot change J.
const settled = J => J.st !== 'none' && J.good > 0;

/*
  The record's shape, checked before it is saved (scripts/overnight-write.mjs) and after the look. Throws on anything
  missing or wrong; keeps only the known keys, an url only in its exact form, a step cut to 80 characters.
*/
function checkJobs(jobs) {
  if (!jobs || typeof jobs !== 'object' || Array.isArray(jobs)) throw new Error('The jobs record is not an object.');
  const out = {};
  for (const k of KINDS) {
    const J = jobs[k];
    if (!J || typeof J !== 'object' || Array.isArray(J)) throw new Error('The jobs record has no ' + k + '.');
    if (STATES.indexOf(J.st) < 0) throw new Error('The ' + k + ' state is not one of ' + STATES.join(', ') + '.');
    for (const f of ['last', 'good']) {
      if (typeof J[f] !== 'number' || !Number.isFinite(J[f]) || J[f] < 0) throw new Error('The ' + k + ' ' + f + ' time is not a time.');
    }
    if (typeof J.url !== 'string' || typeof J.step !== 'string') throw new Error('The ' + k + ' link or step is not text.');
    const failed = J.st === 'failed';
    out[k] = { st: J.st, last: Math.round(J.last), good: Math.round(J.good),
      url: failed && JOB_URL.test(J.url) ? J.url : '', step: failed ? J.step.slice(0, STEP_MAX) : '' };
  }
  return out;
}

// The issue for a failed Publish rules job (owner's choice 4), or null. A Lock probe that fails all 3 of its Monday tries,
// like the backup and learning, is told by the night watch's issue. A probe run by hand after the week's pass shows in
// the Inbox only (and GitHub's own note to whoever ran it). Plain words, the job's own link.
function issueFor(venue, kind, J) {
  const w = WATCH[kind];
  if (!w || !w.issue || !J || J.st !== 'failed' || !J.url) return null;
  const job = w.job + ' (' + venue + ')';
  return {
    title: 'A check did not pass: ' + w.issue + ' (' + venue + '), ' + NW.nightDay(J.last),   // the job's kitchen date (UTC+10)
    body: job + ' failed' + (J.step ? ' at the step "' + J.step + '"' : '') + ' at ' + NW.kitchenTime(J.last) + ' kitchen time: ' + J.url + '\n\n' +
      'Fix it, then use Run workflow on that job. Close this issue once it has passed (docs/night-watch.md).',
  };
}
// Already told: an issue with the night-watch label (open or closed) holds that job's link, not a longer job number.
function told(issues, url) {
  return !!url && (issues || []).some(i => String(i.body || '').split(url).slice(1).some(after => !/^\d/.test(after)));
}

/*
  The push timer (owner's council, 17 Dec 2026; docs/firestore-usage.md, The push timer). Google's scheduler starts
  cutoff-push.yml every 10 minutes with a GitHub token that ends on TIMER.tokenEnds, and the night watch rides on those
  runs. Two alarms, each an issue with the night-watch label, never the Inbox record (no phone update):
    renew    from TIMER.warnFrom (kitchen date), once: renew the token by TIMER.tokenEnds. Told once by its title, open
             or closed. Its body says to move both dates here to the new token's end, or next year's reminder never comes.
    stopped  the newest run the timer started (event workflow_dispatch; GitHub's own fallback timer is event schedule
             and does not count) is more than TIMER.staleHours old, or there is none. Told while an issue with its
             title is open, so a timer fixed and stopped again later is told again. A Run workflow by hand is
             workflow_dispatch too (GitHub does not say who started it), so one in the last 3 hours hides a
             stopped timer until it is 3 hours old.
  The overnight check runs on GitHub's own timer and after the night jobs, so with the push timer stopped it still runs,
  later: the alarm comes within about a day.
  Nothing here reads, holds or prints the token.
*/
const TIMER = { file: 'cutoff-push.yml', tokenEnds: '2027-11-19', warnFrom: '2027-10-01', staleHours: 3 };
const RENEW_TITLE = 'Renew the Cut-off push timer token by ' + TIMER.tokenEnds;
const STOPPED_TITLE = 'The push timer has stopped';
const ISSUE_PAGES = 5;   // night-watch issues read when an alarm is due: up to 500
// The renew issue from TIMER.warnFrom on (kitchen date), else null.
function timerRenew(now) {
  if (NW.nightDay(now) < TIMER.warnFrom) return null;
  return { title: RENEW_TITLE, open: false, body: [
    'The GitHub token Google\'s scheduler uses to start Cut-off pushes every 10 minutes ends on ' + TIMER.tokenEnds + '. After that the timer stops quietly: pushes before a cut-off come late, and the night jobs fall back to GitHub\'s own timer, hours late.',
    'Renew it before then: the steps are in docs/firestore-usage.md, The push timer. Never print the scheduler job without --format: it shows the token.',
    'Then change TIMER.tokenEnds and TIMER.warnFrom in scripts/overnight-check.cjs, and the date in docs/firestore-usage.md, to the new token\'s end, or next year\'s reminder never comes. Close this issue once that is merged.'].join('\n\n') };
}
// The stopped issue from the timer's newest run (GitHub's list, newest first), else null.
function timerStopped(runs, now) {
  const last = (runs || []).map(r => t(r.created_at)).filter(Boolean).sort((a, b) => b - a)[0] || 0;
  if (last && now - last <= TIMER.staleHours * 3600e3) return null;
  return { title: STOPPED_TITLE, open: true, body: [
    (last ? 'Google\'s scheduler last started Cut-off pushes ' + NW.nightDay(last) + ' ' + NW.kitchenTime(last) + ' kitchen time' : 'No run of Cut-off pushes started by Google\'s scheduler was found') +
      ', more than ' + TIMER.staleHours + ' hours before this check (' + NW.nightDay(now) + ' ' + NW.kitchenTime(now) + '). Pushes before a cut-off come late, and the night jobs fall back to GitHub\'s own timer, hours late.',
    'Check the timer in Cloud Shell with the commands in docs/firestore-usage.md, The push timer (Check it). 401 means the token is wrong or ran out (it ends ' + TIMER.tokenEnds + '), 403 that it lost Actions write. Never print the scheduler job without --format: it shows the token.',
    'Close this issue once the timer runs again.'].join('\n\n') };
}
// Already told: an issue with this title (only an open one, for an alarm that can come back).
function toldTitle(issues, alarm) {
  return (issues || []).some(i => i.title === alarm.title && (!alarm.open || i.state !== 'closed'));
}

/* GitHub */
const repo = () => process.env.GITHUB_REPOSITORY || '';
const pause = ms => new Promise(r => setTimeout(r, ms));
const settings = { retryMs: 3000, now: () => Date.now() };   // the tests make the wait short and fix the clock
// One more try after 3 s: a single dropped call should not cost the night's record.
function api(p, opts) { return NW.api(p, opts).catch(() => pause(settings.retryMs).then(() => NW.api(p, opts))); }

// One workflow's finished runs on main, each with its jobs, newest first, until every kind and venue it covers is
// settled or 25 job lists were read. A run whose every job was skipped is not opened.
async function runsOf(file, kinds, venues, say) {
  const r = await api('/repos/' + repo() + '/actions/workflows/' + file + '/runs?branch=main&status=completed&per_page=50');
  const runs = (r.workflow_runs || []).filter(x => x.conclusion !== 'skipped' && (!x.head_repository || x.head_repository.full_name === repo()))
    .sort((a, b) => t(b.created_at) - t(a.created_at));
  const got = [];
  for (const x of runs) {
    if (got.length >= MAX_FETCH) break;
    const j = await api('/repos/' + repo() + '/actions/runs/' + x.id + '/jobs?per_page=100');
    got.push({ id: x.id, conclusion: x.conclusion, created_at: x.created_at, run_started_at: x.run_started_at, jobs: j.jobs || [] });
    if (kinds.every(k => venues.every(v => settled(judge(k, got, v))))) break;
  }
  if (kinds.indexOf('rules') >= 0) await rulesGap(file, venues, runs, got, say);
  for (const k of kinds) for (const v of venues) {
    const J = judge(k, got, v);
    if (!settled(J)) say(file + ': for ' + k + ' (' + v + ') ' + (J.st === 'none' ? 'no run with work' : 'no pass') + ' in the ' + got.length + ' runs read.');
  }
  return got;
}

/*
  Publish rules runs about a dozen to 40 times a day, and most publish nothing (its Publish job is skipped), so a failed
  publish can sit further back than the 25 runs read above. The failed runs are listed on their own (1 call, then at most
  8 job lists), and when a failed publish is older than the runs read, the runs after it are read too (at most 50 more
  job lists, rare): a later run that skipped the publish leaves the old rules in place, so only a real publish clears
  it. Still not settled after that: the failure stands, and the log says so.
*/
const GAP_FAILED = 8, GAP_AFTER = 50;
async function rulesGap(file, venues, runs, got, say) {
  const open = () => venues.filter(v => !settled(judge('rules', got, v)));
  if (!open().length) return;
  const have = new Set(got.map(x => String(x.id)));
  // The oldest run read in order: a failure older than it may have a real publish after it that was not read.
  const inOrder = runs.filter(x => have.has(String(x.id)));
  const edge = inOrder.length ? Math.min(...inOrder.map(x => t(x.created_at))) : Infinity;
  const keep = x => x.conclusion !== 'skipped' && (!x.head_repository || x.head_repository.full_name === repo());
  const add = async x => {
    const j = await api('/repos/' + repo() + '/actions/runs/' + x.id + '/jobs?per_page=100');
    got.push({ id: x.id, conclusion: x.conclusion, created_at: x.created_at, run_started_at: x.run_started_at, jobs: j.jobs || [] });
    have.add(String(x.id));
  };
  const f = await api('/repos/' + repo() + '/actions/workflows/' + file + '/runs?branch=main&status=failure&per_page=20');
  let n = 0;
  for (const x of (f.workflow_runs || []).filter(keep).sort((a, b) => t(b.created_at) - t(a.created_at))) {
    if (n >= GAP_FAILED || !open().some(v => judge('rules', got, v).st !== 'failed')) break;
    if (have.has(String(x.id))) continue;
    await add(x); n++;
  }
  // Still to settle: a failure older than the edge (a real publish after it may be unread), or one with no good publish
  // found yet (the Inbox says when the rules last published). Read on, newest first, so every run after the failure is
  // read before any older one.
  const stale = () => venues.filter(v => { const J = judge('rules', got, v); return J.st === 'failed' && (J.last < edge || !J.good); });
  if (!stale().length) return;
  let m = 0;
  for (let page = 1; page <= 3 && m < GAP_AFTER && stale().length; page++) {
    const r = page === 1 ? { workflow_runs: runs } : await api('/repos/' + repo() + '/actions/workflows/' + file + '/runs?branch=main&status=completed&per_page=50&page=' + page);
    const list = (r.workflow_runs || []).filter(keep).sort((a, b) => t(b.created_at) - t(a.created_at));
    for (const x of list) {
      if (m >= GAP_AFTER || !stale().length) break;
      if (have.has(String(x.id))) continue;
      await add(x); m++;
    }
    if (!list.length) break;
  }
  stale().forEach(v => say(file + ': rules (' + v + ') failed ' + NW.nightDay(judge('rules', got, v).last) + ', and the runs read do not settle it (a publish after it, or the last good one); it stays failed.'));
}

async function look() {
  const venues = NW.liveVenues(), say = m => console.log(m);
  const out = {};
  venues.forEach(v => { out[v] = { jobs: {} }; });
  const files = [...new Set(KINDS.map(k => WATCH[k].file))];
  for (const file of files) {
    const kinds = KINDS.filter(k => WATCH[k].file === file);
    const runs = await runsOf(file, kinds, venues, say);
    for (const v of venues) for (const k of kinds) out[v].jobs[k] = judge(k, runs, v);
  }
  for (const v of venues) out[v].jobs = checkJobs(out[v].jobs);
  // The record first: an issue that cannot be opened never stops it.
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'jobs=' + JSON.stringify(out) + '\n');
  else console.log('jobs=' + JSON.stringify(out));
  const lines = ['Backup and overnight checks, looked at ' + NW.nightDay(Date.now()) + ' ' + NW.kitchenTime(Date.now()) + ' kitchen time:'];
  for (const v of venues) for (const k of KINDS) {
    const J = out[v].jobs[k];
    lines.push('- ' + v + ' ' + k + ': ' + J.st + (J.last ? ', last ' + NW.nightDay(J.last) + ' ' + NW.kitchenTime(J.last) : '') +
      (J.good ? ', last pass ' + NW.nightDay(J.good) + ' ' + NW.kitchenTime(J.good) : '') + (J.step ? ', failed at "' + J.step + '"' : '') + '.');
  }
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
  // The push timer: one list, after the record, so a failure here never stops it
  const now = settings.now(), alarms = [timerRenew(now)];
  try {
    const timer = await api('/repos/' + repo() + '/actions/workflows/' + TIMER.file + '/runs?branch=main&event=workflow_dispatch&per_page=5');
    alarms.push(timerStopped(timer.workflow_runs, now));
    const last = (timer.workflow_runs || [])[0];
    console.log('Push timer: ' + (last ? 'last started ' + NW.nightDay(t(last.created_at)) + ' ' + NW.kitchenTime(t(last.created_at)) + ' kitchen time' : 'no run started by Google\'s scheduler found') + '; token ends ' + TIMER.tokenEnds + '.');
  } catch (e) {
    console.log('::warning::The push timer\'s runs could not be read, so it was not checked: ' + e.message);
  }
  try {
    const want = [];
    for (const v of venues) for (const k of KINDS.filter(x => WATCH[x].issue)) {   // Publish rules only (issueFor())
      const J = out[v].jobs[k];
      if (J.st !== 'failed') continue;
      if (!J.url) { console.log('::warning::' + WATCH[k].issue + ' (' + v + ') failed, but its link is not in the usual form, so no issue was opened.'); continue; }
      want.push({ J, issue: issueFor(v, k, J) });
    }
    const tell = alarms.filter(Boolean);
    if (!want.length && !tell.length) return;
    // newest 100 first; for an alarm, up to 5 pages, so a renew issue told long ago is still found (reviewer, 17 Dec 2026)
    const issues = [];
    for (let page = 1; page <= (tell.length ? ISSUE_PAGES : 1); page++) {
      const got = await api('/repos/' + repo() + '/issues?state=all&labels=' + NW.ISSUE_LABEL + '&per_page=100' + (page > 1 ? '&page=' + page : ''));
      issues.push(...(got || []));
      if ((got || []).length < 100) break;
    }
    for (const x of want) {
      if (told(issues, x.J.url)) { console.log('Already told: ' + x.issue.title + '.'); continue; }
      // never tried twice: a slow answer may still have opened it, and a second try would open it again
      await NW.api('/repos/' + repo() + '/issues', { method: 'POST', body: JSON.stringify({ title: x.issue.title, labels: [NW.ISSUE_LABEL], body: x.issue.body }) });
      console.log('Told the owner: ' + x.issue.title + '.');
    }
    // each alarm on its own: one GitHub refuses never stops the next, and none is tried twice
    for (const a of tell) {
      if (toldTitle(issues, a)) { console.log('Already told: ' + a.title + '.'); continue; }
      try {
        await NW.api('/repos/' + repo() + '/issues', { method: 'POST', body: JSON.stringify({ title: a.title, labels: [NW.ISSUE_LABEL], body: a.body }) });
        console.log('Told the owner: ' + a.title + '.');
      } catch (e) { console.log('::warning::The issue "' + a.title + '" could not be opened: ' + e.message); }
    }
  } catch (e) {
    console.log('::warning::The issue for a failed check could not be opened: ' + e.message);
  }
}

module.exports = { KINDS, STATES, WATCH, SETUP_JOBS, MAX_FETCH, JOB_URL, TIMER, judge, checkJobs, issueFor, told, timerRenew, timerStopped, toldTitle, settled, runsOf, rulesGap, look, settings };

if (require.main === module) {
  const [cmd] = process.argv.slice(2);
  if (cmd === 'look') look().catch(e => { console.log('::error::The overnight check could not read GitHub (' + e.message + '). Nothing was written.'); process.exitCode = 1; });
  else { console.error('Use: node scripts/overnight-check.cjs look'); process.exitCode = 2; }
}
