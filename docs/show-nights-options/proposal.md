# Show nights: the proposal (council round 1, 17 Dec 2026)

Written by the lead for the service council. No code, no app change. The owner asked on 17 Dec 2026, after the acts were built: "Can we take that to over 9000? Show me how before we improve and start coding."

## Where we are

Built and live since 14 Dec 2026 ([events brief](../events-options/brief.md)): the 03:00 job reads What's On and the Ticketed Events page's own search. Functions and events shows **Events at the hotel**, 14 days, one line per event: day, time, name (bold for a one-off), the act after the name ("with Matt Smith (Thirsty Merc)"), then the kind in small grey words ("Concert · one-off"). Today's team's week strip says "Concert 19:00". Read only. Front of house sees it. Not on Home, Prep or the functions strip (owner, 13 Dec 2026).

**Today's picture:** [390 px](today/fn-390.png), [1920 px](today/fn-1920.png) (Implemented app, click-test stand-in, made-up shows from `tests/proofs/events-acts.proof.js`, origin/main 9df4c28).

## What the listing holds (read by the lead on 17 Dec 2026)

The ticket search the hotel's page uses answered 12 Leichhardt shows: NYE 31 Dec, then 28 Jan to 27 Aug 2027. Six are comedy, five are music, and one is the NYE party. Fields it offers, sorted by what using them costs:

| Group | Fields | What it would give the kitchen |
| --- | --- | --- |
| **Free** (same night job, same record, no new read or rule) | `Categories` ("Hip Hop", "Rap", "Tribute", "Rock", "Comedy", "Acoustic"), every show's date (months ahead), two shows on one night (Ben Knight 18:00 and 20:00), `IsRescheduled`, `TourName`, `AvailabilityDate` (when it went on sale) | The crowd's flavour, the whole season ahead, early and late shows, moved shows |
| **Outside content** (an owner decision) | `EventImage1`, `HomepageImage` (the act's photo, a new outside load, needs the security header changed); `ShortEventUrl` (a link to the show page) | Who the act is, at a glance |
| **Reverses a recorded contract** | `EventDescription` (may hold doors time, set times, age limits, and prices) | Doors and set times. The events brief says "never a description" |
| **Never** | `PriceFrom`, `MinPrice`, `PriceBreakdown` | Nothing. Never asked for, never kept |

**Not in the listing at all:** tickets sold, capacity, sold out (`Availability` is true for every show, meaning unknown), doors time. So **the listing cannot say how busy a night will be.** The only real "how busy" source is the kitchen's own KBSnap covers (`kitchens/<PIN>/kbsnap/days`, about 400 days of lunch and dinner meals, head chef and admin only), and events by day have been kept only since 14 Dec 2026 (`summary/events-YYYY-MM`). The covers against events link is the [cover stats](../cover-stats-options/brief.md) stage 2, which waits for the owner's OK.

## The problem

1. **Shows arrive too late.** The card shows 14 days. A ticketed show is booked months ahead, and the roster is written a week ahead in Humanforce. Planning leave, a big order, a pre-show menu or extra hands for a sold-out comedy night needs weeks, not days. Today the 28 Jan Baker Boy show shows from about 14 Jan.
2. **"Concert" says little.** A Fleetwood Mac tribute crowd (dinner first, seated, early) eats differently from a hip hop crowd (late, snacks, chips). The kind word cannot tell them apart; the genres can.
3. **Nobody knows what a show did to the kitchen.** After a show night, nobody sees whether covers went up, down or moved earlier. So the next show is guessed again.
4. **Show-day jobs live in people's heads.** Band meals, a green room platter, an early pre-show dinner rush: none of it is on paper in the book.

Who has it: the head chef and sous chefs (planning, rostering, orders); front of house (pre-show dinner). How often: 12 shows in the next 8 months, about 1 or 2 a month, plus the weekly entertainment. Measured cost of missing one: **not known.**

## The menu: every way to take it further

Numbered so the council can keep or cut each one. The lead does not pick here.

**From the listing, free (no new read, rule or outside load)**
1. **The season ahead.** Every ticketed show the hotel lists, as far ahead as it lists them, behind the card's existing Next week fold (or a "Shows ahead: 11" fold of its own). The usual week stays 14 days.
2. **Genre on the line.** "Concert · Hip hop, rap" or "Comedy" in the grey kind line, from the categories, "Music" left out, at most two words.
3. **Early and late shows together.** Two shows on one night are one line: "Ben Knight 18:00 and 20:00".
4. **Moved and cancelled said, not vanished.** A show the book listed that is now moved or cancelled says so for 14 days ("Cancelled", "Moved to Sat 20 Feb") instead of disappearing.
5. **New show heads-up.** A show newly listed tonight gives one line in the head chef's Inbox: "New show: Stephen K Amos, Thu 13 May, comedy."

**From the kitchen's own data**
6. **Book the band's meals from the show.** A function manager taps the show and gets New function with its name, day and time filled in. Uses the existing function editor, rules and print.
7. **What the last show did.** Once covers are linked (stage 2), the night job works out show nights against the same weekday without a show: "Last 3 comedy nights: dinner 38 meals above a usual Thursday, the rush 30 minutes earlier." Shown on the head chef's covers card first. Needs stage 2 and some weeks of history.
8. **On the day, where people look.** On a show day only: a line on Home's day board, the chef panel's Today at a glance, Prep's head or the section screens ("Concert tonight 19:30: Baker Boy"). **A departure from the 13 Dec choice** (not on Home, Prep or the functions strip): the owner's call.
9. **On paper.** The printed prep sheet and the function run sheet say the day's show in their header ("Tonight: JEBEDIAH 19:30, concert").

**Needs an owner decision on outside content or a recorded contract**
10. **The act's photo** on the line or in a fold (a new outside load, the security header, a head chef decision; the design references warn against decorative photos).
11. **Doors and set times** from the description (reverses "never a description"; the job would keep only times, never prose or prices).
12. **"Who are they?"** a plain link to the show's page.

## Cost (lead's estimate, for the keeper to check)

- Items 1 to 5: the night job and its check (`scripts/events-core.mjs`, `scripts/nightly-events.mjs`, `scripts/events-check.mjs`), the card (`js/functions.js`), tests. **No new phone read**: the same `summary/events` record grows by about 12 shows (well under 10 KB). Item 5 adds one field the Inbox already reads, or one read of `summary/events` there (not evidenced which).
- Item 6: a prefilled link into the existing editor. No new rule.
- Item 7: night job work only (covers and events are both server side); one new small field the covers card reads. Waits for stage 2.
- Item 8: reads `summary/events` on the page that shows it (one `dayCache()` read a day per device). New pieces on service pages.
- Items 10 to 12: security header, a new outside source, or a reversed contract.
- **Risk:** the hotel's search changes shape and the season list empties or is wrong. A wrong genre misleads planning; a stale or vanished show misleads a roster.

## Chef first and What it records (lead's answers, for the reviewers to challenge)

- **Fix where you see it:** nothing to fix by hand in 1 to 5; the hotel's listing is the source. A wrong genre word is fixed in the job's word list. Item 6 opens the editor the chef already uses.
- **Plain words:** "Shows ahead", "Moved", "Cancelled", "New show"; genres as the listing writes them, never "category", "feed" or "search".
- **What it records, and where a chef sees it:** 1 to 4 on Functions and events; 5 in the Inbox; 7 on the covers card. Nothing kept that nobody sees.
- **What it replaces:** nothing removed. "Concert" stays as the kind; the genre joins it.

## Design references the lead thinks apply

- **Things 3:** this week distinct from the season ahead; the season tucked behind a fold.
- **Flighty:** a moved or cancelled show said as moved or cancelled; a stale list said as stale.
- **Airbnb:** the show's time, act and what it means for the kitchen together (item 6's band meals).
- **Headspace:** genre words short and calm, no promotional copy (no tour slogans).
- **Duolingo, Linear, Todoist:** not relevant at round 1.
