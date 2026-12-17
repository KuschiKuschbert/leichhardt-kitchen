# Section cleaning: the open questions, council of 16 December 2026

The owner asked: "Run a council on the open questions, be critical and respect the rules, and then I'll take their recommendations." Round 1 only: no new screen is proposed. Five fresh reviewers (the cook mid-service, the head chef, the skeptic, the new starter, the keeper of the book) had the same packet: source at `main` e010809e, the head chef's list ([proposal](proposal.md)), the decisions of 1 and 16 December 2026 and the book's rules. Source review only: the live book's saved jobs were not read. This is role-based analysis, not research with staff.

## Taken off the list before the council

- **Which Pack down a Fryers cook does.** Answered on 1 December 2026: Fryers, salads and dessert has its own Pack down (skim and wipe the fryers, wipe the oven and scrub the frame, wipe all fridge doors, wipe and sanitise the screen), built in #950 ([Cleaning](../cleaning-schedule.md#every-section-packs-down-1-december-2026)). The question in open-work item 5 was carried from a note of 26 November.
- **The OZ tank days.** On 1 December the head chef chose Thursdays and Sundays. On 16 December the owner said "every Sunday the grill tops go in the OZ tank", which does not rule out Thursday. A fact to confirm, not a council question.
- **Fryers 2 (the oven and its frame) and Fryers 13 (the screen).** Nightly in the Fryers Pack down since 1 December, so not loaded again. That left 10 lines with no day.

## Recommendations

| Question | Recommendation | Vote |
| --- | --- | --- |
| Q2. Does a missed monthly job stay due until done, like weekly? | Yes, by the same mechanism as weekly, built in the same change. A carried job counts as missed once, on its turn; later days say "Not done since" with the date, never a new Missed. The carry ends at its next turn, so misses never stack. The 26 November anchor never resets, so the turns do not drift (a very late clean can be followed by its next turn a few days later). Rules published before the code. | 5 of 5 |
| Q3. The days for the lines with no day | The table below: Sunday to Thursday only, by the head chef's standing rule (Friday and Saturday light jobs only, at most a tenth of the week; a job with no weight counts as medium; `js/cleaning-plan.js`). The same kind of job on one day (both screens on Wednesday). | Keeper's table, with the Everyone job moved off Monday (3 of 5) |
| Q4. "Step up and clean the top": the top of what? | Leave it out until the head chef names the top and what to stand on. A job a cook cannot picture gets ticked and not done, and once missed jobs stay due it would never clear. | 5 of 5 |
| Q5. Is Hot larder 12 ("once a week empty out the fridges") Hot larder 1 ("every Monday clean out the fridges")? | Do not load line 12; keep Monday's. Load it only if he names other fridges. | 5 of 5 (3 treat it as the same job, 2 ask first) |
| Q6. The App Check token time | Keep 1 hour. Section screens and the tablet renew their token by themselves all shift (`isTokenAutoRefreshEnabled`); only a phone closed over an hour waits. Time two cold starts, one closed over an hour and one within the hour: the difference is App Check's wait. If it is seconds, a few hours covers it; never longer than one shift; never off. | 5 of 5 |

### Q3, the days

| Line | Job, in his words | Day |
| --- | --- | --- |
| Grill 8 | Shelves in the dishpit | Tuesday |
| Grill 9 | Sort the meat doneness sticks | Thursday |
| Grill 11 | Clean the wall behind the hand washing sink | Thursday (Monday if the OZ tank is on Thursday too) |
| Pans 7 | Wipe out and sanitise the drawer fridge | Monday |
| Pans 9 | Wipe down screens with degreaser and sanitise | Wednesday |
| Hot larder 6 | Wipe down screens with degreaser and sanitise | Wednesday |
| Fryers 4 | Clean the rack shelves under the oven | Wednesday (Fryers has nothing else that day) |
| Everyone | Check the outside area, clean and reorganise the takeaway containers in the dry goods storage room | Sunday. One job in his words: two would be a guess. Not Monday, where Fryers cleans its takeaway shelves and one tick could be taken for both |
| Fryers 3 | Step up and clean the top | Left out (Q4) |
| Hot larder 12 | Empty out the fridges | Left out (Q5) |

Jobs that come round each day after this: Sunday 5, Monday 4, Tuesday 5, Wednesday 5, Thursday 5, Friday and Saturday none. Eight more jobs is eight more reads on every Cleaning open on every device. The owner's "evenly across the week" and the head chef's Friday and Saturday rule disagree for jobs with no weight; the council kept his rule.

## Disagreement

- **Fridays and Saturdays.** Four reviewers spread the jobs over all seven days; the keeper found the head chef's standing rule, which the recommendation follows.
- **The Everyone line.** Three split it in two (the outside area, the takeaway containers); the skeptic and the keeper kept it one job in his words. One job wins under "never guess".
- **Screens.** Grill and Fryers wipe theirs every night; Pans and Hot larder would be weekly. Three reviewers ask the head chef whether those two should be nightly too. Weekly until he answers.

## Break-it findings (source read, nothing reproduced)

| Scenario | Risk | Check before the build |
| --- | --- | --- |
| A missed weekly job stays due all week | The nightly count counts by day (`scripts/records-core.mjs`), so six Missed rows could name six cooks | The miss counts once, on its turn; a test that a carried job adds no new miss and keeps the original section and person |
| A tick between midnight and 04:00 | It lands on the next day after the count already marked the job missed | A test that ticks a carried job at 00:30 and at 03:30 |
| A chef edits a carried job | A new revision id; a carry kept by revision is lost | Keep the carry by root id; a test that edits a carried job |
| Staff tick a carried job | The rules accept a record only for a job due today (`cleanDue`), so the tick is refused | A rules row: accepted the day after a miss, refused once done, refused for a job not carried |
| A shared Everyone job | Nobody owns it, or every section must tick it | Open Cleaning as two sections, tick it once, look at both lists |

## Still for the head chef

All four answered by the owner on 17 Dec 2026 and built ([the decision](../head-chef-decisions.md)): the OZ tank on Thursday as well as Sunday; the top of the ovens, at Fryers, on Wednesday; Hot larder's weekly fridges are its Monday fridges; the screens every night at every section, Pass and Prep included.

1. Do the grill tops go in the OZ tank on Thursday as well as Sunday, as he chose on 1 December? Yes.
2. "Step up and clean the top": the top of what, and what does the cook stand on? The top of the ovens, with the step.
3. Is "empty out the fridges" the same job as Monday's "clean out the fridges"? Yes.
4. Grill and Fryers wipe their screens every night. Pans and Hot larder every night too, or weekly? Every night, and Pass and Prep too.

## Chosen

The owner took the council's recommendations on 16 December 2026, before it ran. To build, each on its own branch: the eight jobs on their days, then missed weekly and monthly jobs staying due until done (rules first).
