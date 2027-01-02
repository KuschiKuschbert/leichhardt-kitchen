# The expiry check: every section in one place, and the kitchen's own names

**2 January 2027. Step 1, every section in one place, is chosen and built. So are two parts of step 2: the quick tap and Undo. Step 3, the kitchen's own names, and the rest of the step 2 drawing are drawings only.** The head chef asked: "draw up how those two expiry check options would look".

These are two features that depend on each other. They are not rival designs, so nothing here ranks one against the other. All names, tubs and dates in the pictures are made up.

## Verdict and recommendation

**Verdict: Build smaller.** Do both, in this order, each its own change:

1. **Every section in one place.** The head chef and sous chefs get one Expiry check row on Prep, All. It can go live alone.
2. **Finish a label in two taps, with Undo.** This must be in place before names are taught, because every taught name makes another label to finish.
3. **The kitchen's own names**, starting with about ten that are ticked most. Teach more only if the cooks keep up with the labels.

Main downside: names bring daily label work for the cooks. If the labels are not done, the book knows a tub exists and still cannot say when it is due.

| Council | Every section | Names and labels |
| --- | --- | --- |
| Round 1, five reviewers | Build 4, Build smaller 1 | Build smaller 5 |
| The cook | Build, 8 | Build smaller, 6 |
| The head chef | Build, 8 | Build smaller, 6 |
| The skeptic | Build smaller, 7 | Build smaller, 4 |
| The new starter | Build, 8 | Build smaller, 6 |
| The keeper of the book | Build, 8 | Build smaller, 6 |
| The kitchen screen designer | Build smaller, 7 | Build smaller, 6 |
| The UI and UX designer | Build, 8 | Build smaller, 6 |
| **Average of the seven, out of 10** | **7.7** | **5.7** |

**Who disagreed.** The skeptic wants the row on All to show counts by section with no list of tubs, and points out that no missed tub has been shown. The list stays in the drawing because the counts alone would send the chef back through the tabs. The reviewers are role-based agents working from pictures and source, not kitchen staff.

The scores are for the first drawings. Most of the faults the seven found in the pictures were then repaired. What was left, and why, is under Try to break it. The repaired pictures were checked by the lead and were not scored again.

## Chosen and built: step 1

**1 January 2027.** Shown the drawings, the head chef said yes to **every section in one place**. The quick tap and Undo came a day later (below). Set their food is not built.

The words below are the plain ones of 1 January 2027 ([decision](../head-chef-decisions.md)); the drawings and study keep the first words.

What the head chef and sous chefs get on today's whole prep list (All): one **Expiry check** row above the first section, or at the top of Handy on a laptop and the section screen. Staff, leads, the wall board, past days and later days are as before.

**When it reads.** Up to 101 open tubs once, each time the chef comes to All (from another page, a section's tab, another day or the PIN screen), and on **Check again**. Back from a tub is one of those, so the row says it is reading again. The wall board and back is not: it is All in another shape. Never on a redraw, when the row is opened or with Add a line open. No timer, no listener, and not by itself when the signal returns. A new day is a new look. One read, one answer: there is no reading further. With more than 100 tubs open the row is part of the picture only, says **Check each section**, and never says Nothing to check today.

**The row is only a picture of one server read.** It does not merge in what a section shows or what this device saved. A read is used only if it came from the server, it is the newest one asked, and no tub was written on this device nor the signal dropped since it was asked. Anything else is dropped, and not asked again by itself. A tub action, a visit to a section or a dropped signal makes the picture old: the row says **May be old**, or reads again when the chef comes back. While anything on this device is unsent, an ordinary prep tick included, the small line says **Not sent** (and **Waiting to send** where there is no count) and never Nothing to check today. A look that was only waiting for that is asked once it is sent. A read that failed or stopped at 100 never says Nothing to check today. Other devices' changes show at the next look.

**The row is one height, closed, whatever it says.** A list must not move under a thumb. The name keeps one narrow column: **Expiry check**, then the state (**Not sent**, **No signal**, **May be old**), then the read time, each on its own line. That leaves the counts room for three lines. One or two kinds on a whole list read as drawn (**2 too old · 3 check today**). Three kinds or more, or a partial list, shorten only the label words (**1 ask chef · 2 too old · 3 check today · 1 label**), and **+** means at least. Every state is 52 px in a wide font at 390 px and in the Handy card. Open, the words about an old picture sit under the list in a space kept for three lines. When a read lands or a write is sent, only the row is repainted, so the keyboard and typed words elsewhere on the page stay put.

**A tap only takes the chef to the tub.** It opens that section with the tub chosen. The section's own live list is the only place to act and the only thing that says whether the tub is still open. Another device can add older tubs after All was read, which pushes this one past its section's first 100: on a partial list the book says that not all tubs are shown and to tap Show more tubs, never that it was closed.

**Measured in the built book** (made-up kitchen, 15 jobs, row closed, old book then new): whole prep lines in view 6 then 5 at 390 px, 9 then 9 at 768 px, 9 then 9 at 1920 px. From All to Used up on a tub: 3 taps. Adding and ticking a line are unchanged. The layout checks showed the same cost for a sous chef with more on the page: with Before service and Set today's team showing at 390 px, 5 lines become 4. Those checks now count the page without the row and hold the row to one line.

**Different from the drawings, and why**

| Drawing | Built |
| --- | --- |
| Old labels stay out of the loud number (question 3, still open) | A tub with no label from an earlier day is counted ("1 old label"), as today's section check does. Today's labels are named beside "Nothing to check today" |
| Labels fold with the names of who ticked | One quiet line for each section, "2 labels to fill in". It opens the section at the oldest one, with today's label sheet |
| Read the rest | Not built. Past 100 the row says to check each section, so it is one read and never a mix of two |
| No picture of tubs nobody closed | Four or more tubs more than a week too old sit in one fold at the top of the list. They still count in the loud number |

The choices above are the careful ones. The head chef can overrule any of them.

**Break-it findings that belong to step 1:** a tub to ask the chef about counts first. A tub that is already closed says it is not on that section's list any more. A section that is switched off or renamed still opens its tub. A double tap on a tub cannot reach Used up. Independent reviews found that a row which merged saves and section lists into its own copy could hide a due tub after a refused Undo or Still here, or undo a newer tick with a late page. The copy was removed, and each case has a check in `tests/prep-expiry-every.test.js`. Two real phones were not tried.

## Chosen and built: the quick tap and Undo

**2 January 2027.** The head chef: "Yes, assume a usual storage spot and let us confirm it", then "Yes, add an Undo". Verdict: Build smaller. This is the right-hand picture of [the label drawing](shots/2-labels-phone.png), without the fold of labels and without taught names.

**The button.** Open a tub that has no details yet and one button names the food and says everything it will save: **Soups. Fridge, made today. Last day Mon, 4 Jan**. Beside it, **Something different** opens the label sheet as before. On these tubs the two stand in place of Fill in label. Finishing a normal label from the open tub is 1 tap. It was 4 or more.

- **Which foods.** Food made here with a fixed fridge time on the chart: soups, house sauces and stock gravy, cooked rice and pasta, cooked and leftover dishes, cooked seafood, cooked eggs, prepared salads, cut fruit and vegetables, house desserts, and (head chef, "yeah one tap") fresh eggs out of the shell, mesclun, rocket or spinach, and iceberg or cos lettuce. The list, `usualSpots`, sits beside the chart in `js/food-expiry.js`. Never raw meat or fish, dairy, deli, frozen or packet food. Eggs in the shell, whole fruit and vegetables and frozen vegetables are left out.
- **Only the food saved on the tub.** A tub saved with no food keeps Fill in label, even when its name matches the chart: the hourly check or a person was not sure, and a phone cannot tell which. One gap is left: a line ticked before the hourly check has looked at it keeps the food its name gave, so the button names the food for the cook to confirm. Closing that gap needs a read of the section's minimums, which is not built.
- **The made day is the day of the tick.** A tub ticked yesterday says "made Fri, 1 Jan", also on a page left open past midnight.
- **Nothing is written over.** A tub with a storage, a made day, a packet date or a look-again day, or a label typed and not saved yet, has no quick button.
- **A second tap does nothing.** For half a second after the tap, and again when the save lands, that spot on the screen takes no tap, so a double tap cannot reach Used up, Thrown out or another tub. Opening a tub holds back its buttons around the finger for the same half second, because Used up comes up where the tapped row was.
- **No new reads.** It saves the way the sheet does.

**Undo.** The message after a label is saved has an Undo button, for the quick tap and for the whole sheet: both are the same save. It puts the tub back exactly as it was.

- **Who and when.** The person who saved it, within 2 minutes of the server's time of that save (never a phone's clock), and only while that save is the last thing that happened to the tub. Used up, Thrown out, Prep more, Still here, a later label or a change by anyone else ends it. Only the phone that saved it shows the button.
- **What is kept.** One small field on the tub, `labelBefore`: the version, the server's time of the save and only the values it replaced. The rules check them against the tub at the save, so they cannot be made up, and check the tub against them at the Undo. Undo empties the field.
- **No signal.** Undo says so at once and is never sent later: it is tried once. The button stays until the 2 minutes are up.
- **Everything else about a saved label stays locked.**

**Not built:** the fold of labels to finish, the next tub opening by itself, taught names.

## What is wrong today

Read from the source at `66ad4300` and tried in the click tests' kitchen.

- **Nobody sees the whole kitchen.** The Expiry check watches one section: the open tab, or the section a cook or lead is on. On All the head chef sees nothing, even with tubs due. With 7 dated and 16 unlabelled tubs in the made-up kitchen, All showed 0 expiry rows and the Larder tab showed "11 to check · 1 overdue".
- **Most ticks start no check.** The line must match the food chart's wording exactly. "Slaw", "Diced onion" and "Aioli" are skipped with no word to anyone. Of the book's 150 recipe names, 1 matches outright and 3 ask for a label check. That is a sample. The live prep lines were not read.

Not known: how often a due tub was really missed, how many tubs are open today, and which names the kitchen ticks most.

## Drawing 1: every section in one place

![Today, before any change](shots/0-today-phone.png)
![One row on All, the list by section, and a tub open in its section](shots/1-phone.png)
![Nothing due, could not load, no signal, and more than 100 open tubs](shots/1-states.png)

Tablet: [open list](shots/1-every-section-open-768.png). Section screen: [open list](shots/1-every-section-open-1920.png), [a tub in its section](shots/1-tub-in-its-section-1920.png).

- One closed row says how many tubs are past their date and due today, and when it was read.
- Open, it lists the tubs by section, with a section that has a tub past its date first. A tap opens that section with the tub open. Today's own buttons are there: Used up, Discarded, Prep more. **Back to every section** returns to the same place.
- In this drawing, labels are not in the loud number, not even one left from yesterday. Today's check does count them in "to check", so this is a step back unless old labels join the number (question 3). "None due" always says how many tubs still need a label, because a tub with no label has no date.
- **On its own, before names are taught,** this looks calmer than the pictures. There is no Set their food link, far fewer labels wait, and a label opens today's label sheet.
- **No signal** keeps the last numbers and says what time they are from. After a reload with no signal there are none to show: tubs are never kept on the phone.
- **Could not load** never reads as nothing due. **More than 100 open tubs** puts a + after each count (at least that many).

## Drawing 2: the book learns the names, and labels get quick

![From the line's menu, choosing the food, two gravies, change or stop](shots/2-phone.png)
![Two taps a tub, saving and not saved, and one open question](shots/2-labels-phone.png)

Tablet: [choosing](shots/2-choose-food-768.png), [labels](shots/2-labels-768.png). Section screen: [choosing](shots/2-choose-food-1920.png), [labels](shots/2-labels-1920.png). Laptop: [the list of names in the chef panel](shots/2-names-1280.png).

- The head chef opens the line's own three dots, taps **Set its food for the expiry check** and picks the chart food. It counts from the next tick, for that exact wording, in that section.
- "Gravy" fits two chart foods with different dates. The book shows both and waits. It never guesses.
- **Food, no chart date** is for a food the chart does not have, such as house-made aioli. **Not food** is for jobs like Set up bench. Both stop the book asking.
- **Change** and **Stop checking** sit in the same place. Tubs already ticked keep their label.
- **Labels to finish** is a quiet fold in the section's own check, oldest first. One tub is open at a time: tap where it is, then **Made today, save**. The use-by date shows before the save. The next tub opens by itself.
- The book fills in no storage and no date. A tub ticked yesterday offers yesterday by name.
- The right-hand picture, one tap for "Fridge, made today, save", is **a question for the head chef**, not part of the design.

## Taps and lines

| Measure | Today (Implemented app) | Drawing (Preview) |
| --- | --- | --- |
| Expiry rows for the chef on All | 0 | 1 |
| Whole prep lines on All, 390 px | 6 | 5 |
| Whole prep lines on All, 768 px | 9 | 8 |
| Whole prep lines on All, 1920 px | 9 | 9 (the row sits on the Handy page) |
| From All to Used up on a tub | 4 for each section opened, without knowing which | 3 |
| Finish one label, from the section tab | 7, or 8 under Show remaining | 4 for the first, then 2 for each |
| Teach a name | Not possible from the line | 4 taps and some typing, once |

The one line lost on a phone and tablet is worth it: it is the only place the chef can see a tub past its date. It is lost for the head chef and sous chefs on All only, not on a cook's section tab. Opened on a phone, the list covers the prep lines until it is closed.

Lowest text contrast in the drawn pieces is 5.05 to 1. No drawn control is under 44 px and nothing scrolls sideways ([measured.json](measured.json)). Taps on the drawings are counted, not performed.

## What it needs behind the scenes

| | Every section | Names and labels |
| --- | --- | --- |
| New index | None | None |
| Rules change | None | Yes: the names record, and Undo for a label |
| New stored data | None | One small names record; what a label was before Undo |
| Reads | 1 for each open tub, 101 at most, each time the chef comes to All, back from a section included, and on Check again. 60 open tubs, 2 chefs, 20 looks each a day is 2,400 of the 50,000 a day | 1 each time Prep opens, 1 an hour for the hourly job |
| New listener | None. A tap on a tub starts that section's existing one (101 tub reads at most, then 101 for each Load more tapped) | None |

**Confirmed from source:** a kitchen session may already list open tubs 101 at a time, and the nightly backup already asks for open tubs the same way. **Proved for step 1:** that list for each role, and its next page, on the rules emulator. It asks for one field and the record's own name, which needs no built index; it has not been run on the live project. **Still to prove for steps 2 and 3:** both rules changes with their size.

**A stored due date** would read only what is due. It needs a new field on every tub, a rules change, a new index and the old tubs filled in. A tub with no label would still need its own read. Not wanted now. Look again if open tubs often pass 100.

**Old tubs nobody closed** cost a read on every look. They come first in the list, so they can push today's tubs off the first page and keep the row amber.

### Where the names are kept

| | On the Before service minimums | One small record of names |
| --- | --- | --- |
| Works with Before service switched off | Yes, the hourly job does not look at that switch | Yes |
| Fits a name with no minimum | No: a minimum needs a unit, and the name would show on Before service | Yes |
| How soon it works | At the next hourly run. A line written and ticked before it is missed | At once on the chef's phone, on others when Prep next opens |
| Main risk | Saving a minimum rewrites all of it, so a phone on an older copy would drop the food | A second place that holds names |

**Recommended: one small record.** Extending the minimums was looked at first, as the other names already live there. They only help when one of a line's names already matches the chart. The record holds, for each section and exact wording: the chart food (or no chart date, or not food), who set it and when. The head chef writes it and kitchen sessions read it. It joins the nightly backup, the restore and the PIN move. A name the chef set wins over the hourly match, then the chart.

**Order to ship:** every section; then the rules, tested and published; then backup, restore and the hourly job; then labels with Undo; then names.

## Where each piece could go

| Piece | Drawn | Other places looked at |
| --- | --- | --- |
| Every section | A fold above the first section | A count on each section heading (no single answer, one more thing on every heading). Its own page (one more place to remember) |
| Acting on a tub | Opens its section with the tub open | Opens in place on All (keeps your spot, but doubles the buttons on a long list) |
| Finishing a label | One open at a time in the section's fold | Every tub open at once (first drawing: too tall, about two tubs on a phone). Today's label sheet (7 taps) |
| Teaching a name | The line's own menu turns into the choice | A link on a ticked line (repeats all day). A separate pop-up (new pop-up, needs the head chef's OK) |
| All the names | A fold in the chef panel's Prep room, drawn open | Its own page (too much for a short list) |
| "No expiry check" note | One line inside the open row on All | Words on each ticked line (noise). Words on the tick's own slip (gone before it is read) |

The loudest thing is the count of tubs past their date or due today. Missing it means food served past its date. Everything else is quiet.

## Try to break it

| Found | State |
| --- | --- |
| No signal turned the row grey and hid "2 past date" | Repaired in the drawing |
| "None due in 14 tubs" hid the tubs with no label | Repaired in the drawing |
| "Not allowed" storage looked as tappable as "5 days" | Repaired: greyed and off, with the words kept |
| Every label open at once pushed the prep off the screen | Repaired: one open at a time |
| No picture of saving or a failed save | Repaired: both drawn |
| "Ask the chef" was shown to the chef | Repaired: "Date the tub by hand" |
| Opening one due tub hid the other | Repaired |
| Undo cannot work yet: a saved label is locked in the book and in the rules | Built 2 January 2027, for 2 minutes and the same person. Checked on the rules emulator |
| A wrong storage, such as Freezer for a fridge soup, gives months instead of days | The quick tap shows the date before the save and only offers the fridge. Undo is the repair for the sheet. Built and tested |
| A tub with no label for days sits in a quiet fold, while today it counts in "to check" | Open. Recommended: from the next day it joins the loud number. The head chef's call |
| A tub on Hold for chef is not drawn | Must count with past date and come first, as it does now. Test before release |
| A tub ticked before midnight and labelled after it could get a later date | Built: the quick tap names the tick day. Tested at 23:57 and 00:01 |
| A name taught while a section screen stays open is not known there | Open. Later ticks would be silently skipped. Needs a two-device test and an answer before release |
| Another cook closes a tub after the chef's list was read | Must say who closed it. Test with two devices |
| A section switched off still has an open tub, so its tab is gone | Must still open and close. Test before release |

**Not taken, and why**

- **Prep more is louder than Remove from service** on a tub past its date (the cook). Those are today's own buttons and words, left as they are in the drawing. Worth fixing when this is built.
- **All past-date tubs first, across sections** (the head chef reviewer). The drawing keeps tubs under their section, so a chef can walk one section at a time. A due today tub can sit above another section's past-date tub.
- **"Last checked 14:00" instead of "read 14:00"** (the new starter). Plainer, but longer on a phone. Use it if it fits when built.
- **Counts only on All** (the skeptic). See Who disagreed.

## Contract fit and references

| Check | Result |
| --- | --- |
| Service rules: main job one tap, no pop-up, nothing over the list | **Works.** Adding and ticking a line are unchanged. No ping, bell or pop-up |
| Surface colours and status meaning | **Works.** Amber for attention, steel for nothing due, green only on Saved |
| Words as well as colour | **Works** after the repairs |
| Truthful state when saving, failed or offline | **Works** in the drawing, **Not evidenced** in an app |
| Who may do what | **Needs work.** Sous chefs see every section but cannot teach a name today, so "Set their food" must hide for them unless the head chef says otherwise |
| Saved labels are locked | **Works.** Undo is a deliberate, 2 minute change to that rule |
| Reading from the bench, wet hands, large text, 30 labels | **Not evidenced.** Check on the built app |

Useful: Flighty (real read times, never old news shown as live), Things 3 (due now kept apart from later), Todoist (never guess from unclear words), Headspace (short plain labels), Duolingo (each tap answers honestly). Airbnb and Linear add nothing specific here.

**Chef first.** Both are done where the chef is standing, on the prep list. New at a venue with another food chart: the names point at this chart, so they need that venue's own.

**Records:** which chart food a name is, who said so and when, shown on the line's menu and in the chef panel. **Replaces:** the long way to label a normal tub. The full label stays for packet dates and anything unusual.

## Questions for the head chef

1. **Answered 2 January 2027: yes, for a usual spot the cook confirms.** May a food have a usual storage, so a cook confirms "Fridge, made today" in one tap? Or must they pick the storage every time?
2. **Built as the day of the tick, shown on the button.** May the button offer "made today", or must the cook always say the day?
3. Who finishes the labels, and by when? Should a tub with no label count as urgent from the next day?
4. What happens to old tubs nobody closed: does someone clear them, or may the book close them after a set time?
5. May sous chefs teach names too, or only you?

## How the pictures were made

`node docs/expiry-seen-options/draw.cjs` opens the real Prep page in the click tests' kitchen ([shift.cjs](shift.cjs)), lays the drawing over it ([draw.js](draw.js)), measures it and joins the phone pictures ([sheets.py](sheets.py)). It needs `tests/node_modules`, Chrome and Python with Pillow. The book loads none of it.
