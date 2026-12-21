# Functions and events, taking them further: the proposal (council round 1, 21 Dec 2026)

The owner, 21 Dec 2026: "Let's improve the events and functions feature and take it to over 9000." Earlier the same week, for the shows: "Show me how before we improve and start coding", and "keep the whole app kitchen first": no new chip, tab or page for functions and events (17 Dec 2026). This is a menu, not a design. The council says what is worth building; the owner chooses; designs follow.

## What is there today (main 66dca1b)

A function is booked by a function manager or the admin (`#/functions/new`): name, day, start, room, guests, all or stag, up to 12 platter lines and 8 rounds (when each round goes out), notes (service and dietary needs, free text), a kitchen comment. The contact is kept apart. It shows in the band under the top bar, the slim strip on Prep, Home's Function this week card (Got it), `#/fn` (Functions and events: a card per day for 14 days, To make for the day and its ingredients, Print prep sheet), the service view `#/fn/now` and the front of house screen (rounds, trips, Confirm out, Print run sheet), Prep lines and Orders (what the platters need). A chef can cancel (with Undo) and clear a cancellation. The hotel's events (What's On and ticketed shows, read each night) sit read only across the top of `#/fn`, with the genre, cancelled shows in words and Shows ahead. Today's team's week strip shows the events, never the functions. Pictures: `today/`.

## The problem

1. **Dietary needs are free text.** "2 GF, 1 coeliac, nut allergy table 4" sits in the notes as typed. Nothing counts it, nothing puts it beside the platters, and the run sheet and service view show it only as the note. A missed coeliac guest is the worst mistake a function can make.
2. **Nobody sees a platter's allergens at the function.** The book knows each recipe's allergens (and whether they are checked), but the function card, service view and run sheet do not say them. Front of house answers guests from memory or calls the pass.
3. **Planning the week misses the functions.** Today's team's week strip (where the sous chef plans the roster) shows a show night but not an 80-guest wedding.
4. **Typing the same booking again.** A club lunch every month, the same wedding package: each is typed from nothing. Function managers already hold the booking form.
5. **Nothing is learned from the night.** After a function nobody records what came back. The next booking of the same size starts from a guess.
6. **Shows and functions do not meet.** A show night with an 80-guest function the same night is two separate lists. The band's meals for a show are booked by hand, if at all.

Who: the head chef and sous chefs (planning, rosters, ordering), the cook on the day (rounds out on time, the right platters, dietaries), front of house (bookings, guests' questions). How often: every function (several a week in season, more in December) and every show night.

## The menu (sorted by what it costs)

**Free: no new read, rule or saved field**

1. **Allergens on the function.** Each platter's allergens, as the book already works them out, said under the platter on the function's card, the service view and the run sheet ("Antipasto Platter: contains gluten, milk"), with the book's own "not checked yet" wording when a recipe is not checked. Files: `js/functions.js`, the print. Read: none (recipes are on the phone).
2. **Functions in Today's team's week.** The week strip says the day's function beside the event ("Fn 80" or "Wedding 80"), from the functions listener already running. Files: `js/prep.js`, `js/functions.js` (`LK_FN`). Read: none.
3. **Book again.** "Book again" on a past or confirmed function opens New function with its platters, rounds' times and room filled in, the day and guests empty. Files: `js/fnedit.js`. Read: none (the function is in hand).
4. **Allergens and serves in the platter picker** (the booking form): each platter's allergens in the list front of house picks from. Files: `js/fnedit.js`.
5. **"Do not send" on the paper after a cancellation is cleared** (open since 9 Dec). Files: the print in `js/functions.js`.

**Small: one new saved field on a function**

6. **Dietary needs as counts.** In the booking form, beside the notes: how many guests are gluten free, vegetarian, vegan, dairy free, nut allergy, other (a number each, 0 by default), and one line for details. Shown as one line on the card, the band's function sheet, the service view, the run sheet and the prep sheet ("Dietaries: 3 gluten free, 2 vegetarian, 1 nut allergy"). Rule: one more map on `functions`, checked within the 1000-step budget (the largest booking is the test). Read: none.
7. **Show night beside the function.** On the function's day card and the band's sheet, one quiet line when a show is on that night ("Show tonight 19:30, Concert"), from the events record already read. Read: none. (The 13 Dec choice keeps events off Home, Prep and the strip; this is on `#/fn` and the function's own sheet only.)

**Bigger: a new write or a new reader**

8. **After the function: what came back.** On the function the day after, for a chef: "Platters back: 0 / 1 / 2 ..." per line, and a short note. Seen on the next booking of a like size ("Last time, 80 guests: 3 Antipasto, 1 came back") and in the head chef's Inbox. A new small write (`fnback/<id>`), a rule, one read on the next booking form.
9. **Band's meals from a show** (deferred 17 Dec): "Book the band's meals" on a show in Shows ahead opens New function prefilled (the show's name, day, "Band meals", time before the show). Function managers only. Files: `js/functions.js`, `js/fnedit.js`.
10. **A new show in the head chef's Inbox** (deferred 17 Dec): "New show: 28 Jan, Rapper Example (Concert)" once, the night it is first listed. One more Inbox read a day and a record of shows already seen.
11. **Upload the booking form.** A photo or PDF of the booking form fills New function's fields for the manager to check. Needs a reader (an outside AI service or on-device text reading); a new outside service is a head chef decision and a security header change. Big.
12. **Covers against show nights and functions** (deferred 17 Dec): the head chef's covers card says what a show night or a function day did against the usual day. Needs KBSnap stage 2 and a few months of show nights (kept since 14 Dec). Not yet.

## What it costs, in total

Items 1 to 5: no reads, no rules, `js/functions.js`, `js/fnedit.js`, `js/prep.js`, print, tests and a proof each. Item 6: one rule change (published before the code), the form, five places it shows. Item 7: no read. Items 8 to 12: a write, a rule or a reader each, and items 11 and 12 depend on outside things.

## Chef first, and what it records

- **Fix where you see it:** a wrong dietary count or a wrong platter is changed from the function's own Change this function, by its manager, as today; a wrong allergen is the recipe's (the recipe card's own check, chefs). Events stay read only (13 Dec).
- **Plain words:** "Dietaries", "contains gluten, milk", "Book again", "Platters back". No codes.
- **Upload what they have:** item 11 only.
- **Records:** item 6 is seen on the card, service view, run sheet and prep sheet; item 8 on the next booking and the Inbox. Items 1 to 5, 7, 9 record nothing new. Item 10 records which shows were seen, read only by the Inbox.
- **Replaces:** item 6 moves dietary counts out of the free-text notes (the notes stay for the rest); nothing else is removed. No old name changes.

## Design references to test

Airbnb (a job's time, place, requirements and status together: dietaries and allergens on the function itself), Todoist (quick adding with known defaults: Book again, counts at 0), Flighty (what matters now and next, from data already read: the show beside the function, the week strip), Things 3 (today's work and later work apart: Shows ahead stays folded), Headspace (plain words), Duolingo (real progress only: item 8 records a real result, never points).

## Risks for the council

- Rules budget on `functions` (about 1000 steps a save) for item 6.
- Allergen wording: the book's allergens are worked out from ingredients and may be not checked; front of house must not read "contains gluten" as a full answer.
- Week strip cells are about 50 px at 390: a function and a show on one day.
- Book again must never overwrite a New function draft kept on the device.
- Items 9 to 12 each add a role question (who may book from a show, who sees the Inbox line, who reads covers).
