// Suggest the days (js/cleaning-plan.js, results by section step 4b): the planner's node checks, first written for the
// council's previews (docs/cleaning-tracking-options/previews/planner.test.js). Made-up weights and kinds; no people.
const assert = require('assert');
const P = require('../js/cleaning-plan.js'), J = require('./cleaning-plan-jobs.js');
const chosen = id => /^sc-/.test(id) && !['sc-pans-01', 'sc-grill-03', 'sc-gen-03'].includes(id);
const jobs = J.jobs(chosen), r = P.plan(jobs), by = id => jobs.find(j => j.id === id);
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
ok(JSON.stringify(P.plan(J.jobs(chosen))) === JSON.stringify(r), 'the same jobs give the same plan');
ok(jobs.filter(j => !j.move).every(j => r.days[j.id] === undefined), 'a job that was not chosen is never given a day');
ok(jobs.filter(j => /^pd-/.test(j.id) || /^c\d/.test(j.id)).every(j => !j.move), 'Pack down steps and the general list are never chosen here');
const quiet = id => r.days[id].some(d => d === 5 || d === 6);
ok(jobs.filter(j => j.move && quiet(j.id)).every(j => j.w === 1), 'Friday and Saturday take light jobs only');
ok(r.quiet.used <= r.quiet.most && r.quiet.most === Math.floor(r.quiet.of * 0.1), 'Friday and Saturday hold at most a tenth of the jobs that come round');
const heavyDays = {}; jobs.filter(j => j.w === 3 && j.sec).forEach(j => (j.move ? r.days[j.id] : j.days).forEach(d => { const k = j.sec + d; heavyDays[k] = (heavyDays[k] || 0) + 1; }));
ok(Object.values(heavyDays).every(v => v === 1), 'no section has two heavy jobs on one day');
const shelves = jobs.filter(j => j.move && j.kind === 'Shelves').map(j => r.days[j.id][0]);
ok(new Set(shelves).size === 1, 'every shelves job lands on one day (' + shelves.join(',') + ')');
ok(r.gave.length >= 1 && r.gave.every(id => /not on the/.test(r.why[id])), 'a job kept off its kind\'s day says why');
const unset = P.plan([{ id: 'a', sec: 'Grill', kind: '', w: 0, per: 1, days: [], move: true }, ...[0, 1, 2, 3, 4].map(d => ({ id: 'f' + d, sec: 'Grill', kind: '', w: 3, per: 1, days: [d], move: false }))]);
ok(unset.days.a.every(d => d !== 5 && d !== 6), 'a job with no weight is never put on Friday or Saturday, even when every other day is heavier');
const twice = P.plan([{ id: 't', sec: 'Grill', kind: '', w: 2, per: 2, days: [], move: true }]).days.t;
ok(twice.length === 2 && Math.min(Math.abs(twice[0] - twice[1]), 7 - Math.abs(twice[0] - twice[1])) >= 2, 'a job on two days a week has them at least two days apart (' + twice + ')');
const months = jobs.filter(j => j.move && j.every === 28).map(j => r.week[j.id]);
ok(months.length === 3 && new Set(months).size === 3, 'the three monthly jobs start in different weeks (' + months + ')');
ok(by('sc-hot-04').days.join() === r.days['sc-hot-04'].join() && by('sc-grill-01').days.join() === r.days['sc-grill-01'].join(), 'a job with no reason to move keeps its day');
// leaving one line out of a proposal: the page checks the rest again and says what it breaks
const notes = P.check(jobs, r.days);
ok(notes.length === 1 && /is on Friday and is not marked light/.test(notes[0]), 'the whole proposal breaks none of its own rules, and names the one job already on Friday that is not marked light (' + notes.join('; ') + ')');
const without = Object.assign({}, r.days); delete without['sc-hot-02'];
ok(P.check(jobs, without).some(m => /Hot larder is at weight/.test(m)), 'with one line left out, the check says which day is now too heavy (' + P.check(jobs, without).join('; ') + ')');
// same kind on the same day is a choice: off, the week is spread by load alone
const apart = P.plan(J.jobs(chosen), { together: false });
const perDay = d => jobs.filter(j => !j.every && (j.move ? apart.days[j.id] : j.days.length < 7 ? j.days : []).includes(d)).length;
ok(new Set(jobs.filter(j => j.move && j.kind === 'Shelves').map(j => apart.days[j.id][0])).size > 1, 'with same-kind days off, shelves jobs are not pulled onto one day');
ok(P.check(jobs, apart.days).length === 1, 'the plan with same-kind days off also breaks no rule');
ok(jobs.filter(j => j.move && j.days.length && j.days.length < 7).every(j => apart.days[j.id].every(d => (d !== 5 && d !== 6) || j.days.includes(d))) && jobs.filter(j => j.move && j.days.length && j.days.length < 7).every(j => r.days[j.id].every(d => (d !== 5 && d !== 6) || j.days.includes(d))), 'a job that has a day is never moved onto Friday or Saturday');
ok(jobs.filter(j => j.move).every(j => !/not on the/.test(apart.why[j.id])), 'with same-kind days off, no reason speaks of a kind\'s day');
ok(jobs.filter(j => j.move && j.days.length && j.days.length < 7).every(j => j.days.join() === apart.days[j.id].join()), 'with same-kind days off, every job that has a day keeps it');
// a job every few days has no weekday: it gets a start day, never a weekday, and says it will reach Friday and Saturday
const few = P.plan([{ id: 'a', sec: 'Grill', kind: '', w: 3, per: 1, days: [], every: 3, move: true }, { id: 'b', sec: 'Grill', kind: '', w: 1, per: 1, days: [], every: 3, move: true }, { id: 'c', sec: 'Pans', kind: '', w: 1, per: 1, days: [], every: 3, move: true }]);
ok(few.days.a === undefined && few.days.b === undefined && few.start.a !== few.start.b && few.start.c === 1 && [few.start.a, few.start.b].every(n => n >= 1 && n <= 3) && /reaches Friday and Saturday/.test(few.why.a), 'two jobs every 3 days in one section start on different days after the save, never the night it is saved, get no weekday, and say they reach Friday and Saturday (' + few.start.a + ',' + few.start.b + ')');
const fort = P.plan([{ id: 'a', sec: 'Grill', kind: '', w: 3, per: 1, days: [], every: 14, move: true }, { id: 'b', sec: 'Grill', kind: '', w: 3, per: 1, days: [], every: 14, move: true }, { id: 'c', sec: 'Grill', kind: '', w: 2, per: 1, days: [], every: 10, move: true }]);
ok(fort.days.a.length === 1 && fort.days.a.every(d => d !== 5 && d !== 6) && fort.week.a !== fort.week.b && [fort.week.a, fort.week.b].every(n => n === 1 || n === 2) && fort.start.a === undefined && fort.days.c === undefined && fort.start.c === 1, 'a job every 2 weeks keeps one weekday off Friday and Saturday and gets a starting week, 1 or 2; a job every 10 days gets a start day only (' + fort.days.a + ' week ' + fort.week.a + ', ' + fort.days.b + ' week ' + fort.week.b + ')');
ok(jobs.filter(j => j.every > 1 && j.every % 7).every(j => !j.move && r.days[j.id] === undefined), 'the one job every few days in the book\'s lists is a Pack down step and is never touched');
// a new job proposed for today is due tonight: the page leaves it out by default, and the rest still breaks no rule
const WED = 3, late = P.tonight(jobs, r.days, WED), open = Object.assign({}, r.days); late.forEach(id => delete open[id]);
// with them off, the OZ tank's Thursday (owner, 17 Dec 2026) makes Grill's Thursday heavier, so the meat sticks go to Wednesday
ok(late.join() === 'new-pans-fridge' && P.tonight(jobs, apart.days, WED).join() === 'new-grill-sticks', 'saved on a Wednesday, one new job would be due tonight either way: the drawer fridge with same-kind days on, the meat sticks with them off (' + late + ' / ' + P.tonight(jobs, apart.days, WED) + ')');
ok(P.check(jobs, open).length === 1 && /is on Friday and is not marked light/.test(P.check(jobs, open)[0]), 'with same-kind days on and the job due tonight left out, as that page is drawn, no rule is broken');
ok(jobs.filter(j => j.move && j.days.length).every(j => P.tonight(jobs, r.days, j.days[0]).indexOf(j.id) < 0), 'a job that already has a day is never called due tonight: a move starts tomorrow');
// the switch after a save: Off never moves a job that has a day, so it puts none back either
const saved = J.jobs(chosen).map(j => r.days[j.id] && !j.every ? Object.assign(j, { days: r.days[j.id].slice() }) : j), back = P.plan(saved, { together: false });
ok(saved.filter(j => j.move && !j.every).every(j => j.days.join() === back.days[j.id].join()), 'after a save with same-kind days on, choosing off moves no job and puts none back');
// the head chef's day levels (26 Nov 2026): Thursday heavy, Tuesday medium, Friday and Saturday light. Sunday, Monday and Wednesday heavy is the lead's reading.
const LEVEL = [3, 3, 2, 3, 3, 1, 1], cost = j => j.w >= 1 && j.w <= 3 ? j.w : 2;
const orders = { off: { level: LEVEL, together: false }, kind: { level: LEVEL }, section: { level: LEVEL, order: 'section' } }, lv = {}; Object.keys(orders).forEach(k => { lv[k] = P.plan(J.jobs(chosen), orders[k]); });
ok(Object.keys(lv).every(k => jobs.filter(j => j.move).every(j => lv[k].days[j.id].every(d => LEVEL[d] >= cost(j)))), 'with day levels set, no chosen job goes on a day lighter than the job, in any order: no heavy job on a medium Tuesday');
ok(Object.keys(lv).every(k => P.check(jobs, lv[k].days, orders[k]).length === 1) && P.check(jobs, {}, { level: LEVEL }).some(m => /is marked heavy and is on Tuesday, a medium day/.test(m)), 'each plan breaks no day level, and a heavy job left on a medium day is named for the chef');
const worstOf = days => { const s = {}; jobs.forEach(j => { if (!j.sec || j.every) return; (days[j.id] || (j.days.length < 7 ? j.days : [])).forEach(d => { s[j.sec] = s[j.sec] || [0, 0, 0, 0, 0, 0, 0]; s[j.sec][d] += cost(j); }); }); const o = {}; Object.keys(s).forEach(k => { o[k] = Math.max.apply(null, s[k]); }); return o; };
const wOff = worstOf(lv.off.days), wKind = worstOf(lv.kind.days), wSec = worstOf(lv.section.days);
ok(Object.keys(wOff).every(k => wSec[k] <= wOff[k]) && Object.keys(wOff).some(k => wSec[k] < wOff[k]), 'section first: no section\'s heaviest night is heavier than with same-kind days off, and some are lighter (' + Object.keys(wOff).map(k => k.split(',')[0] + ' ' + wOff[k] + ' to ' + wSec[k]).join(', ') + ')');
ok(Object.keys(wOff).some(k => wKind[k] > wOff[k]), 'kind first: some section\'s heaviest night is heavier than with same-kind days off (' + Object.keys(wOff).map(k => k.split(',')[0] + ' ' + wOff[k] + ' to ' + wKind[k]).join(', ') + ')');
const shared = (days, kind) => { const m = {}; jobs.filter(j => j.move && !j.every && j.kind === kind).forEach(j => days[j.id].forEach(d => { (m[d] = m[d] || new Set()).add(j.sec); })); return Object.values(m).some(x => x.size > 1); };
const kindsIn2 = [...new Set(jobs.filter(j => j.move && !j.every && j.kind).map(j => j.kind))].filter(k => new Set(jobs.filter(j => j.move && !j.every && j.kind === k).map(j => j.sec)).size > 1);
ok(kindsIn2.length === 4 && kindsIn2.every(k => shared(lv.section.days, k)), 'section first: every kind found in two or more sections still has a day that two sections share (' + kindsIn2.join(', ') + ')');
const savedSec = J.jobs(chosen).map(j => lv.section.days[j.id] && !j.every ? Object.assign(j, { days: lv.section.days[j.id].slice() }) : j), againSec = P.plan(savedSec, orders.section);
ok(savedSec.filter(j => j.move && !j.every).every(j => j.days.join() === againSec.days[j.id].join()), 'section first: planning again after a save moves no job');
const perDayOf = days => [0, 1, 2, 3, 4, 5, 6].map(d => jobs.filter(j => !j.every && (j.move ? days[j.id] : j.days.length < 7 ? j.days : []).includes(d)).length).join(',');
// round 1 asks, each an option with the defaults untouched
const few2 = P.plan(J.jobs(chosen), { level: LEVEL, order: 'fewest' }), wFew = worstOf(few2.days);
const movedIn = r2 => jobs.filter(j => j.move && j.days.length && j.days.length < 7 && j.days.join() !== r2.days[j.id].join());
ok(movedIn(few2).length < movedIn(lv.section).length && Object.keys(wOff).every(k => wFew[k] <= wOff[k]), 'fewest moves: fewer dated jobs move than section first, and no section\'s heaviest night is heavier than with days kept (' + movedIn(few2).length + ' against ' + movedIn(lv.section).length + '; ' + Object.keys(wOff).map(k => k.split(',')[0] + ' ' + wOff[k] + ' to ' + wFew[k]).join(', ') + ')');
ok(movedIn(few2).every(j => /heaviest night goes from \d+ to \d+ points|has the least|not on the|with the other|a day the rules allow/.test(few2.why[j.id])) && P.check(jobs, few2.days, { level: LEVEL }).length === 1, 'fewest moves: every moved job says why, and the plan breaks no rule');
const onlyNew = P.plan(J.jobs(chosen), { level: LEVEL, order: 'section', only: 'new' });
ok(jobs.filter(j => j.move && j.days.length && j.days.length < 7).every(j => onlyNew.days[j.id] === undefined) && jobs.filter(j => j.move && !j.days.length && !j.every).every(j => onlyNew.days[j.id].length === 1), 'only new: a job that has a day is never given another, and each job with no day gets one');
const bare = J.jobs(chosen); bare.find(j => j.id === 'new-grill-sticks').w = 0; const nw = P.plan(bare, { level: LEVEL, order: 'section', needWeight: true });
ok(nw.days['new-grill-sticks'] === undefined && nw.noWeight.join() === 'new-grill-sticks' && /No weight yet/.test(nw.why['new-grill-sticks']), 'a job with no weight is not planned and says "No weight yet"');
ok(Object.keys(lv).concat(['few']).every(k => Object.values((k === 'few' ? few2 : lv[k]).why).every(w => !/light day/.test(w))), 'no reason calls a night "a light day": light is a job\'s weight and a day\'s level only');
// round 2: a refused day says so first, and a suggested night that becomes the section's heaviest says so (the skeptic's case)
ok(!/becomes/.test(few2.why['sc-pans-02']), 'a job moved off a night it was already the whole of does not claim a new heaviest night (' + few2.why['sc-pans-02'] + ')');
ok(/^Tuesday takes up to medium jobs/.test(few2.why['sc-pans-02']), 'a heavy job moved off a medium Tuesday says so first (' + few2.why['sc-pans-02'] + ')');
const afterPlan = J.jobs(chosen).map(j => few2.days[j.id] && !j.every ? Object.assign(j, { days: few2.days[j.id].slice() }) : j).concat([{ id: 'late', text: 'A heavy job added later', sec: 'Hot larder', kind: '', w: 3, per: 1, days: [], every: 0, move: true }]);
const lateJob = P.plan(afterPlan, { level: LEVEL, order: 'section', only: 'new' });
ok(/it becomes Hot larder's heaviest night, at \d+ points/.test(lateJob.why.late) && lateJob.heaviest.indexOf('late') >= 0 && !/has the least/.test(lateJob.why.late) && P.check(afterPlan, lateJob.days, { level: LEVEL }).some(m => /Hot larder is at weight/.test(m)), 'a new heavy job that makes its section\'s heaviest night says so, and the rule check names the night (' + lateJob.why.late + ')');
// The book's own call (step 4b, 26 Nov 2026): fewest moves with no evening-out pass, only weighed jobs, the head chef's
// days. Jobs come from cleaning revisions the way js/cleaning.js hands them over (jobsFrom), on a Queensland clock.
const DAY = 86400000, Q = 36000000;
const clock = { at: d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Q, dow: ms => new Date(ms + Q).getUTCDay(), day: ms => new Date(ms + Q).toISOString().slice(0, 10) };
const schedule = require('../js/cleaning-schedule.js'), K = require('../js/cleaning-core.js');
const SECN = { grill: 'Grill', pans: 'Pans', fry: 'Fryers, salads and dessert', hot: 'Hot larder' };
const revs = () => schedule.drafts().concat(schedule.packDownDrafts(), J.sectionDrafts21()).map(d => { const id = 'clean-template-' + d.plan.template, g = schedule.sectionGroupOf(d); return Object.assign(JSON.parse(JSON.stringify(d)), { id, root: id, section: g || '', shared: !g }); }).filter(K.round);
const W8 = {}, K8 = {}; Object.keys(J.EX).forEach(t => { W8['clean-template-' + t] = J.EX[t][1]; K8['clean-template-' + t] = J.EX[t][0]; });
const adapt = (tasks, w) => P.jobsFrom(tasks, { w: w || W8, k: K8, key: t => t.root, sec: t => t.shared ? '' : SECN[t.section], clock });
const BOOK = { level: LEVEL, order: 'fewest', even: true, needWeight: true }, TODAY = '2026-11-26';   // a Thursday
const tasks0 = revs(), bj = adapt(tasks0), bp = P.plan(bj, BOOK), ch = P.changes(bj, bp, clock, TODAY);
ok(tasks0.length >= 20 && bj.filter(j => j.move).length >= 15, 'the three built-in lists give the weekly and monthly jobs, most of them free to move (' + bj.filter(j => j.move).length + ' of ' + bj.length + ')');
const datedMoves = ch.filter(c => c.was.length);
if (process.env.SHOW) ch.forEach(c => console.log(c.id, c.was, '->', c.days, c.anchor || '', bp.why[c.id]));
ok(datedMoves.length >= 1 && datedMoves.every(c => /^\w+ takes up to (light|medium) jobs|already has a heavy job on \w+ \(a suggested rule\)|Friday and Saturday already hold|heaviest night goes from \d+ to \d+ points/.test(bp.why[c.id])) && datedMoves.length === 3, 'fewest moves, the book\'s call (the council\'s m3): a dated job moves when its day breaks a rule or to lighten its section\'s heaviest night, and its reason says which (' + datedMoves.map(c => c.id.replace('clean-template-', '') + ': ' + bp.why[c.id]).join(' | ') + ')');
const offPlan = P.plan(bj, Object.assign({}, BOOK, { even: false }));
ok(Object.values(offPlan.why).every(w => !/heaviest night goes from/.test(w)) && P.changes(bj, offPlan, clock, TODAY).filter(c => c.was.length).length === 1, 'with even off, only the job whose day breaks a rule moves');
ok(P.check(bj, bp.days, BOOK).every(m => !/only a light job goes on|a heavy job does not go on/.test(m)), 'the book\'s plan puts no job on a day lighter than the job (' + P.check(bj, bp.days, BOOK).join('; ') + ')');
const loose = P.plan(bj, Object.assign({}, BOOK, { twoHeavy: false })), looseCh = P.changes(bj, loose, clock, TODAY).filter(c => c.was.length);
ok(looseCh.length <= datedMoves.length && looseCh.every(c => /^\w+ takes up to|heaviest night goes from/.test(loose.why[c.id])) && P.check(bj, loose.days, Object.assign({}, BOOK, { twoHeavy: false })).every(m => !/two heavy jobs/.test(m)), 'with the lead\'s two-heavy rule dropped, only jobs on a day too light for them move, and the check no longer names two heavy jobs (' + looseCh.length + ' against ' + datedMoves.length + ')');
// the real list (reviewer, 16 Dec 2026): the 29 section jobs as the book loads them, the 8 of 16 Dec with no weight yet
const full = adapt(schedule.drafts().concat(schedule.packDownDrafts(), schedule.sectionDrafts()).map(d => { const id = 'clean-template-' + d.plan.template, g = schedule.sectionGroupOf(d); return Object.assign(JSON.parse(JSON.stringify(d)), { id, root: id, section: g || '', shared: !g }); }).filter(K.round));
// the screens went nightly on 17 Dec 2026 (owner), Pass and Prep's too, so they are not weekly jobs to plan; the top of the ovens joined the weekly ones
const NIGHTLY = ['sc-pans-05', 'sc-hot-08', 'sc-pass-01', 'sc-prep-01'];
const NEW8 = J.ADDED_16_DEC.concat(J.ADDED_17_DEC).filter(c => !NIGHTLY.includes(c)).map(c => 'clean-template-' + c), fp = P.plan(full, BOOK), fc = P.changes(full, fp, clock, TODAY);
ok(NEW8.length === 7 && NEW8.every(id => full.some(j => j.id === id && j.w === 0 && j.days.length === 1 && j.days.every(d => d !== 5 && d !== 6))) && NIGHTLY.every(c => !full.some(j => j.id === 'clean-template-' + c)), 'the real list: the weekly lines with no day come in on their own days, none on Friday or Saturday, with no weight yet; the nightly screens are not planned');
ok(NEW8.every(id => fp.noWeight.includes(id) && fp.why[id] === 'No weight yet. Not planned.') && fc.every(c => !NEW8.includes(c.id)), 'the real list: a job with no weight is not planned or moved, and says No weight yet, never read as a light job');
ok(Object.keys(fp.days).every(id => !(fp.days[id] || []).some(d => d === 5 || d === 6) || full.find(j => j.id === id).w === 1) && P.check(full, fp.days, BOOK).every(m => !/only a light job goes on|a heavy job does not go on/.test(m)), 'the real list: Friday and Saturday still take light jobs only (' + P.check(full, fp.days, BOOK).join('; ') + ')');
// monthly jobs: one with a first date stays on its weekday; one with none gets a weekday, a week and a first date from tomorrow
const monthly = bj.filter(j => j.every === 28);
ok(monthly.length >= 3 && monthly.every(j => j.move && !j.days.length), 'the built-in monthly jobs have no first date yet, so each may be planned');
const mCh = ch.filter(c => !c.was.length && c.anchor);
ok(mCh.length === monthly.length && mCh.every(c => c.anchor > TODAY && clock.dow(clock.at(c.anchor)) === c.days[0] && (clock.at(c.anchor) - clock.at(TODAY)) / DAY <= 7 * (bp.week[c.id] || 1)), 'each monthly job gets a first date after today, on its suggested weekday, in its week (' + mCh.map(c => c.anchor + ' w' + bp.week[c.id]).join(', ') + ')');
// saved: apply the changes as revisions would hold them, plan again, and nothing moves, monthly jobs included
const after = revs().map(t => { const c = ch.find(x => x.id === t.id); if (!c) return t; if (c.anchor) t.plan.repeat = { days: t.plan.repeat.days, anchor: c.anchor }; else t.dows = c.days.slice(); return t; });
const aj = adapt(after), again = P.changes(aj, P.plan(aj, BOOK), clock, TODAY);
ok(again.length === 0 && aj.filter(j => j.every === 28).every(j => !j.move && j.days.length === 1), 'planning again after a save moves nothing, and a monthly job with its new first date stays put (' + again.map(c => c.id).join(',') + ')');
// Keep the old day: two heavy Grill jobs on a Monday. The lead's rule moves one, which can be kept (Monday takes heavy)
const hv = (id, x) => Object.assign({ id, key: id, text: 'Made-up heavy job ' + id, sec: 'Grill', kind: '', w: 3, per: 1, days: [1], every: 0, move: true }, x || {});
const two = bj.concat([hv('hv-a'), hv('hv-b')]), tp = P.plan(two, BOOK), tc = P.changes(two, tp, clock, TODAY).filter(c => /^hv-/.test(c.id));
ok(tc.length === 1 && tc[0].id === 'hv-b' && /^Grill already has a heavy job on Monday \(a suggested rule\)/.test(tp.why['hv-b']) && !/takes up to/.test(tp.why['hv-b']), 'two heavy jobs on one Grill night: one moves, naming the suggested rule, so it may be kept (' + tp.why['hv-b'] + ')');
const kept = two.map(j => j.id === 'hv-b' ? Object.assign({}, j, { move: false }) : j), kp = P.plan(kept, BOOK);
ok(kp.days['hv-b'] === undefined && kp.days['hv-a'].indexOf(1) < 0 && /already has a heavy job on Monday/.test(kp.why['hv-a']) && P.check(kept, kp.days, BOOK).every(m => !/two heavy jobs|only a light job goes on|a heavy job does not go on/.test(m)), 'Keep the old day: that job stays on Monday and the rest is planned again around it, so the other heavy job moves instead and no rule is broken (' + kp.days['hv-a'] + ')');
const both = two.map(j => /^hv-/.test(j.id) ? Object.assign({}, j, { move: false }) : j), bp2 = P.plan(both, BOOK);
ok(P.check(both, Object.assign({}, bp2.days, { 'hv-a': [1], 'hv-b': [1] }), BOOK).some(m => m === 'Grill has two heavy jobs on Monday') && P.check(both, Object.assign({}, bp2.days, { 'hv-a': [1], 'hv-b': [1] }), Object.assign({}, BOOK, { twoHeavy: false })).every(m => !/two heavy jobs/.test(m)), 'both kept: the check names the two heavy jobs while that rule is on, and not once it is dropped');
// a night over 5 points: three medium Pans jobs on five weekdays (they never move) and one more on a Thursday. Every
// night it could take is already at 6, so it stays, and the check says so while the rule is on
const over = bj.concat(['pv-a', 'pv-b', 'pv-c'].map(id => hv(id, { sec: 'Pans', w: 2, days: [0, 1, 2, 3, 4], move: false })), [hv('pv-d', { sec: 'Pans', w: 2, days: [4] })]), op = P.plan(over, BOOK);
ok(P.check(over, op.days, BOOK).some(m => /^Pans is at weight \d+ on Thursday, over 5$/.test(m)) && P.check(over, op.days, Object.assign({}, BOOK, { cap: false })).every(m => !/over 5/.test(m)), 'a Pans night over 5 points is named while that rule is on, and not once it is dropped (' + P.check(over, op.days, BOOK).filter(m => /over 5/.test(m)).join('; ') + ')');
// Another day: the suggested day is never offered again for that job
const mover = datedMoves[0], av = P.plan(bj, Object.assign({}, BOOK, { avoid: { [mover.id]: mover.days } }));
ok(av.days[mover.id].every(d => mover.days.indexOf(d) < 0) || /No day fits/.test(av.why[mover.id]), 'Another day: the job gets a different day, or says no day fits (' + mover.days + ' to ' + av.days[mover.id] + ')');
// a job on four weekdays stays; a job with no weight is never planned and is counted
const four = Object.assign(revs()[0], { id: 'four', root: 'four', dows: [0, 1, 2, 3] });
ok(adapt([four])[0].move === false, 'a job on four weekdays only counts toward its days; it never moves');
const unweighed = Object.assign({}, W8); delete unweighed['clean-template-sc-hot-02'];
const uj = adapt(tasks0, unweighed), up = P.plan(uj, BOOK);
ok(up.noWeight.indexOf('clean-template-sc-hot-02') >= 0 && P.changes(uj, up, clock, TODAY).every(c => c.id !== 'clean-template-sc-hot-02'), 'a job with no weight is listed, never planned and never moved (' + up.noWeight.length + ' with no weight)');
console.log('day levels, weekly jobs Sunday to Saturday. off: ' + perDayOf(lv.off.days) + '; kind first: ' + perDayOf(lv.kind.days) + '; section first: ' + perDayOf(lv.section.days) + '; dated jobs moved: ' + ['off', 'kind', 'section'].map(k => jobs.filter(j => j.move && j.days.length && j.days.length < 7 && j.days.join() !== lv[k].days[j.id].join()).length).join(', '));
console.log('with same-kind days: ' + [0, 1, 2, 3, 4, 5, 6].map(d => jobs.filter(j => !j.every && (j.move ? r.days[j.id] : j.days.length < 7 ? j.days : []).includes(d)).length).join(',') + '; without: ' + [0, 1, 2, 3, 4, 5, 6].map(perDay).join(',') + '; moved without: ' + jobs.filter(j => j.move && j.days.length && j.days.length < 7 && j.days.join() !== apart.days[j.id].join()).length);
console.log('PASS planner: ' + n + ' checks');
