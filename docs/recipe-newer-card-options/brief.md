# The newer recipe card, without the head chef's taps

Asked 14 Dec 2026 by the owner: "we gotta find a way so the headchef doesnt have to do that anymore for the future when we expand to multiple venues". "That" is tapping **Go back to the book file's copy** on each recipe whose head chef copy is older than a later change to `js/data.js` (19 recipes after the fold of 14 Dec, [recipe fold](../recipe-fold.md)).

**Chosen 14 Dec 2026 (owner): the recommended mix** (Final recommendation, below, with the follow-up's changes). Built in the same pull request as this study: the fold side in `scripts/fold-recipes.mjs`, the phone side in `js/overlay.js`, `js/manage.js` and `js/prep.js` ([recipe fold](../recipe-fold.md), The newer cards).

## The problem

Two people change recipes at Leichhardt. The head chef changes them in the book (Manage), and each change is a copy in Firestore that `js/overlay.js` lays over `js/data.js` on every phone. The owner changes `js/data.js` through Claude Code sessions. The nightly fold folds the head chef's copies into the file, and since 14 Dec the newer change wins there. But the copy stays in Firestore and keeps winning on every phone. So any later change the owner makes to that recipe is hidden until the head chef taps Go back to the book file's copy. After the fold of 14 Dec, 124 of the 158 copies said exactly what the file says, 10 differed only by allergen marks, 5 were hidden and 19 were older than the file.

**Multiple venues.** A new venue's book starts with an empty `js/data.js` (`scripts/venue-site.cjs`, [second venue](../second-venue-options/brief.md) decision 4), and Fold recipes runs for Leichhardt only, so a new venue has one place to change a recipe and cannot get this. It is a Leichhardt problem today. Every design below still works per venue, so it stays right if a venue's file is ever filled.

**Separate bug fix, no council.** The Manage list flags "Book file changed" only for a copy that has a `base` fingerprint (`js/manage.js` line 98). A copy of a recipe made in the book (`base: ''`) that the file later took in is never flagged, so 6 of the 19 cannot be found from the list.

## Round 1: Build smaller (5 of 5)

| Reviewer | Verdict | Direction |
| --- | --- | --- |
| Cook mid-service | Build smaller | Send back only the file-newer list, with a version check and a morning line with Undo |
| Head chef | Build smaller | Retire a copy once the published file holds it word for word; the 19 once by hand |
| Skeptic | Build smaller | The fold writes into `js/data.js` which copy version it has taken; the phone ignores exactly that copy; a later save wins |
| New starter | Build smaller | Retire matching copies, send back file-newer ones, in kitchen words with who and when |
| Keeper | Build smaller | A separate job (not the fold) with only the venue's service account, for copies the published file holds; reject the phone time rule and C |

Agreed: the root fault is copies left behind after the fold. Multiple venues add no weight. Reject one source of truth (C of round 1: too big for one venue) and a phone rule on git times or the old `base` (a quick change keeps an old `base`, `js/manage.js` line 1007). Use kitchen words: never file, copy, fold or `js/data.js` where a chef reads it. Keep the fold job read-only.

Disagreed:
- Whether a real conflict is switched by itself (cook, new starter) or stays a person's call (head chef, skeptic, keeper).
- Whether the copies are retired by a server write (head chef, keeper, new starter) or by a stamp in the file (skeptic).

Leading Break-it findings from round 1 (all Risk / Not evidenced):
1. **Publish race.** A server write lands before the phone has the newer file, so the card falls back to a version older than both.
2. **A save after the 03:30 backup** is overwritten without a version check.
3. **A deliberate change is undone.** The head chef's change (a yield, or an allergen mark he added) is undone by an unrelated later owner edit to the same recipe.
4. **An open card is not redrawn.** A card open on a section screen keeps the old version.
5. **Server writes skip the rules.** The `publicRecipes` mirror, the index, history and `by` must be written by the script.
6. **A worried head chef restores his old version.** He thinks his work was lost and restores it, and that undoes the owner's change.

## Design frame (UI and UX designer)

1. **Must stay visible:** the recipe card stays as it is: name, amounts, method, allergens. Nothing new goes above the amounts.
2. **Loudness:** only a real conflict earns attention ink, never red. A card the book took by itself is a quiet line. A copy retired because it already matches earns nothing for the chef.
3. **Devices:** phone, one row and through to the editor; tablet, the same; section screen, the card unchanged; laptop, Manage and the Inbox may show both versions side by side (Earlier versions cannot compare two today: Not evidenced).
4. **Placements:**
   - What he learns: a row on `#/chef` Today; a state word in the Manage list; or a quiet line on the card for recipe editors (asks the head chef).
   - Undo: Use my version again in the editor; or Undo on the Today row (blind, needs a confirm).
   - The owner: lists in the draft pull request report.
   - Cooks: nothing.
5. **Fiftieth use:** a Today row that never clears; a nightly line listing 124 retired copies. Keep the matching copies to a count in the report.

## Three designs

Pictures: Preview, the real book in the click-test stand-in with made-up recipes and people, pieces drawn into the page (`shoot.cjs`). Phone 390 px and laptop 1280 px. The baseline is today's book. No sideways scroll on any picture (`previews/measures.json`).

| Today | |
| --- | --- |
| The editor's top box | ![](previews/base-editor-phone.png) |
| Earlier versions: The book file | ![](previews/base-hist-phone.png) |
| The Manage list, Needs a look | ![](previews/base-list-phone.png) |

### A. The recipe file says which version it already holds

**Central idea.** The nightly fold, which already knows for every copy whether the file holds it or has a newer change, writes that answer into `js/data.js` itself: a short list of recipe ids and the copy version the file has taken (`bookTaken: { gravy: 7 }`). The file takes a copy when it is folded, when it already says the same, when the fold kept the file's allergen marks on it, and when the file's change is newer (the owner sees these by name in the draft pull request before he marks it ready). Every phone shows the file's recipe for a copy whose version equals that number. Any later save by the head chef is a new version and wins again.

- **What the head chef sees.** Nothing unless he looks. In the Manage list the row says Newer card showing, Your version kept. In the editor's Earlier versions: "Showing the newer card. This recipe card was updated on 13 Dec. Your version 7 from 2 Nov is kept. [Use my version again]" (one tap: saves version 7 as version 8, which wins).
- **The owner.** The draft fold report gains three lists: taken because the file is newer, folded, and already the same (a count). He marks it ready as today.
- **When.** When the fold pull request merges and the site publishes. The number arrives on the phone in the same file as the newer recipe, so a phone never shows an older file without it.
- **Cost.** No Firestore reads or writes, no new keys. Changes `js/overlay.js` (a saved shell file, loaded on every start), `js/manage.js`, `scripts/fold-recipes.mjs` and its tests. A phone that has not updated keeps showing the copy until the 04:00 refresh.

| Editor | List | Laptop |
| --- | --- | --- |
| ![](previews/a-editor-phone.png) | ![](previews/a-list-phone.png) | ![](previews/a-editor-laptop.png) |

### B. A morning job sends them back and tells the head chef

**Central idea.** A new job runs after the fold and the morning publish, in each venue's own environment, with only that venue's service account (the fold stays read-only). It reads which recipes the live site's file holds. For each copy the published file holds word for word, or that the file changed later (the newer change wins, by git time), it does what the tap does today, in one transaction per recipe: only if the live version still equals the backup's, then `off: true`, a new version, the old one in Earlier versions, `by` "Morning recipe check", the book index and the public mirror kept equal.

- **What the head chef sees.** On `#/chef` Today, the morning after, one quiet row (flat tag Updated): "Overnight 2 recipe cards switched to the newer card. Aioli and Chicken Burger were updated on 13 Dec. Your earlier versions are kept. [See them]" (opens the list filtered). The editor says the same as A, with "and the book switched to it overnight", and Use my version again. Copies retired because they already matched are not named: a count in the job log only.
- **The owner.** The job's run page lists what it sent back. Nothing to do.
- **When.** The first morning job after the site published the newer file.
- **Cost.** A new workflow job and script with Firestore writes from the server (the rules do not check them: the script must keep the mirror, index and history, proved on the emulator). The first morning about 143 recipe reads per device, then a handful. A Today row on the chef panel.

| Today | Editor | Laptop Today |
| --- | --- | --- |
| ![](previews/b-chef-phone.png) | ![](previews/b-editor-phone.png) | ![](previews/b-chef-laptop.png) |

### C. The head chef chooses, all at once

**Central idea.** Nothing switches by itself. Every save records the fingerprint of the file's recipe it was made against (all save paths, books' own recipes too), so the phone knows exactly when the file changed after the head chef's last save. Those recipes show as a newer card waiting, and he chooses with one tap for all of them, or one by one.

- **What the head chef sees.** On `#/chef` Today an attention row (To look at): "2 recipe cards have a newer version. Aioli and Chicken Burger were updated on 13 Dec. Staff still see your older versions. [Show the newer cards]" opens the list filtered with "Show the newer card on all 2" (one tap, written by him through `W()`, undoable). In the editor: the top box says a newer card is waiting, and Earlier versions has "Show the newer card" and "Keep mine" (Keep mine saves his version against the newer file, so the row goes).
- **The owner.** Tells the head chef, as today, or not at all: the row tells him.
- **When.** When the head chef taps.
- **Cost.** No server writes, no new rules: the write is the existing tap. Changes `js/manage.js` (all save paths keep the fingerprint), the chef Today row. The copies the file already holds still sit in Firestore, so every later owner change to those recipes comes back as a row.

| Today | List | Editor |
| --- | --- | --- |
| ![](previews/c-chef-phone.png) | ![](previews/c-list-phone.png) | ![](previews/c-editor-phone.png) |

## Comparison

Main task: after the owner changes 19 recipe cards, every screen shows the newer cards. Counted in the stand-in and by reading the code (Preview, not the implemented app).

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Head chef taps for 19 cards | about 60 to 75, and 6 found by search | 0 | 0 (read one row) | 3 (Today, Show the newer cards, Show on all) |
| Owner's taps | tells the head chef | marks the fold ready (as today) | 0 | 0 |
| Cook's recipe card on a 390 px phone | unchanged | unchanged | unchanged | unchanged |
| New rows on the chef's Today | 0 | 0 | 1, the morning after only | 1, until he chooses |
| Navigation levels to undo one | 3 (Manage, recipe, Earlier versions) | 3, then 1 tap | 3, then 1 tap (or Today, See them) | 3, then 1 tap |
| When the cards change | when tapped | when the fold merges and publishes | the morning job after publishing | when tapped |
| Build size | | 2 pull requests | 3 pull requests | 2 pull requests |
| New reads or rules | | none | server writes; about 143 reads per device once | none |
| Relearning | | none | one Today row | one Today row and a choice |
| Main risk | | a saved shell file changes; old phones until the 04:00 refresh | a server writer; publish race; transaction | the root stays: a row after every owner change |

**How they differ in structure.** A and B differ in who acts (the file the phone loads versus a server job writing Firestore), when (with the publish versus the next morning) and what the head chef is shown (nothing on Today versus a row). A and C differ in sequence (automatic versus a choice) and the task (none versus Today, then one tap for all). B and C differ in who writes (a job versus the head chef) and loudness (a quiet row once versus an attention row until he chooses).

## Round 2 scores

Seven fresh reviewers, scores out of 10 (10 best for the kitchen). Role-based analysis from the brief, the Preview pictures and the source, not research with staff.

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 8 | 6 | 3 | A, with B's editor words, a quiet list word, the fingerprint fix |
| Head chef | 8 | 5 | 3 | A, plus B's quiet row worked out on the phone, list word out of Needs a look |
| Skeptic | 6 | 4 | 5 | A trimmed: never switch a file-newer copy by itself; it waits for the head chef's choice (C's editor choice) |
| New starter | 6 | 8 | 5 | A's stamp, plus B's quiet row and words, no server writer |
| Keeper | 7 | 4 | 6 | A, with C's undo words and a quiet list word |
| Kitchen screen designer | 8 | 6 | 4 | A, one neutral list word, B's and C's editor lines |
| UI and UX designer | 8 | 6 | 4 | A, list word out of Needs a look; B's row optional |

A ranks first with 6 of 7. All 7 recommend A's way of working (the answer travels in the file the phone loads) and none wants B's server writer. The new starter ranked B's experience first but recommends A's mechanism with B's row.

Disagreement:
- **A real conflict.** That is a copy the head chef saved and the file never took, followed by a later, unrelated owner change to the same recipe. The skeptic (and, in round 1, the head chef and the keeper) would never switch it by itself: a typo fix by the owner would otherwise undo his yield or an allergen mark he added. The head chef, the new starter and the UI and UX designer accept the switch if he is told by name.
- **A Today row.** The head chef and the new starter want one quiet row. The cook, the keeper and the screen designer say it adds a fact in a third place.

### Break-it findings, reconciled

| Finding | Role and state | Expected | Status | Repair or check | Disposition |
| --- | --- | --- | --- | --- | --- |
| The editor builds from the hidden copy | Head chef opens a recipe the file has taken and fixes a typo | The form starts from the card staff see | Risk, from the source: the editor and quick change start from `cur.r` unless `off` (`js/manage.js` 235, 1001 to 1003), so his save of version 8 brings the old card back | `LK_RX.change()` reports a taken copy as sent back, so every reader agrees; a Manage click test | Required in the mix |
| An allergen mark or a deliberate change is undone | Head chef's own change, then an unrelated owner edit | His change is not lost without his say | Risk (source and design) | Switch by itself only a copy the file has held word for word at some point (it was folded, then changed by the owner on top). A copy the file never held waits for his choice | Required in the mix |
| A hidden or drawn copy | A hidden recipe, or one with a drawing made in the book, is taken | A hidden dish stays hidden; the book's drawing stays | Risk (source: `js/overlay.js` 180, `scripts/fold-recipes.mjs` 218 to 222) | The fold never takes a hidden copy or a book drawing; the phone checks hidden first; the list is written fresh each night | Required in the mix |
| An open card or a busy screen | A section screen in use across the publish | The newer card shows after the update | Risk / Not evidenced | Today's update rule (it waits for 2 minutes idle, or 04:00); a click test that the card redraws after the update | Accepted, as today for every recipe change; check before release |
| Two orange buttons | C's editor and list | One main action | Preview picture | The mix uses plain buttons for the choice | Fixed in the mix |
| Words read wrong | A new head chef reads "Your version kept" as still showing | One clear state word | Preview picture | One word per state: Newer card showing (quiet, not Needs a look), Newer card waiting (Needs a look) | Fixed in the mix |
| B's publish race and server writer | B only | | Risk | Not in the mix | Removed |

### Mix considered

| Source and part | Take or reject | Why | Principle |
| --- | --- | --- | --- |
| A: the taken list written by the fold into `js/data.js`, read by every phone | Take | No server writes or keys, it arrives with the newer recipe, works per venue | Linear: one source of truth |
| A: Newer card showing under Needs a look with an attention tag | Reject | Nothing to do: a quiet state word, not attention ink | Headspace: calm, one meaning per colour |
| B: the server job | Reject | A second writer for the same decision, a publish race, rules do not check it | |
| B: the editor words ("the book switched to it, your version is kept, Use my version again") | Take | Plain words with who, when and the way back | Todoist: undo after an automatic action |
| B: a Today row for every switch | Reject | The fact in a third place, every time the owner changes a card | Things 3: nothing to tidy |
| C: the head chef chooses when his own change was never in the card | Take, for that case only | His deliberate change is never undone by an unrelated edit | Duolingo: honest; nothing done he did not see |
| C: Show on all, the orange row and two orange buttons | Reject | Blind bulk switch, loud for a chore | Flighty: quiet status |
| C: every save keeps the fingerprint | Take, as the separate bug fix | The 6 cards the list cannot flag today | Linear: one rule on every save path |

**All three cannot blend.** C's "nothing switches by itself" contradicts A and B, and A with B is two writers. The mix keeps A's mechanism and takes C's choice only where his change was never in the card.

## Recommendation (lead synthesis, before the focused follow-up)

**Recommend A's taken list + C's choice for a change the card never had + B's editor words.**

1. **The fold writes the list** (`bookTaken`, recipe id to copy version) into `js/data.js` in its nightly draft. The list holds every copy the file now holds or has held word for word and then changed on top: folded tonight, the same as the file, the file's allergen marks kept, or an older copy the file once held. It never holds a hidden copy or a book drawing, and it is written fresh each night. The owner sees the lists by name in the draft before he marks it ready, as today.
2. **Every phone shows the file's recipe** for a copy whose version equals the number in the list. `LK_RX.change()` reports it as sent back, so the editor, quick changes and the list all start from the card staff see. A later save by the head chef is a new version and wins.
3. **A copy the file never held**, followed by a newer owner change to the same recipe, is a real conflict. Nothing switches. The fold report lists it for the owner. The book marks it Newer card waiting under Needs a look, and Earlier versions offers Show the newer card or Keep mine (plain buttons). Keep mine saves his version again, so the next fold puts it into the card.
4. **Words**:
   - In the list: Newer card showing (a quiet word) or Newer card waiting (Needs a look).
   - In the editor: "This recipe card was updated on 13 Dec, after your version 7 from 2 Nov, and the book switched to it. Your version is kept. [Use my version again]".
   - Never file, copy, fold or `js/data.js` where a chef reads it.
5. **Today row**: only while a newer card is waiting (rare), one quiet row with Choose. Never for a card the book took by itself. This is the open question for the head chef.
6. **Separate bug fix**: the list flag for recipes made in the book (`js/manage.js` line 98).

Why it beats the rest: it removes the trap at its root (a copy stops winning once the card holds it), with no server writes, no new keys and no reads. It arrives in the same file as the newer recipe, so a phone never shows an older card without it. It works per venue. The head chef keeps his say only where his own change would otherwise be lost.

**Main downside.** It changes `js/overlay.js`, a saved shell file. A phone that has not updated keeps the old card until the 04:00 refresh, as it does today for every change. A real conflict still needs one tap from him, and so do the 4 of today's 19 that the file may never have held (feast-of-the-feather, yorkshire-pudding, red-wine-jus, cowboy-butter). The other 15 were folded on 13 Dec (#1074) and changed by the owner after, so they switch by themselves on the first fold.

| Mix | Today | Recommended |
| --- | --- | --- |
| Head chef taps after the owner changes cards he once changed | 3 to 4 each | 0 |
| Head chef taps for a real conflict | 3 to 4 | 3 (Today or Manage, the recipe, Show or Keep mine) |
| Cook's card on a 390 px phone | unchanged | unchanged |
| New rows on chef Today | 0 | 1 only while a card waits |

| Showing (taken by itself) | Waiting (his choice) | List | Today, only while waiting |
| --- | --- | --- | --- |
| ![](previews/mix-editor-auto-phone.png) | ![](previews/mix-editor-wait-phone.png) | ![](previews/mix-list-phone.png) | ![](previews/mix-chef-phone.png) |

## Focused follow-up on the mix

The mix adds a flow the original designs did not have, so the head chef, the skeptic, the keeper and the UI and UX designer reviewed it on the combined pictures and the source (four fresh agents, source review only, nothing run). **All four: Endorse with changes.** The changes they named, which the build must include:

1. **Taken is its own state, not "sent back".** One helper, `LK_RX.taken(id, record)`, is used on every record the book reads, cached or fresh from the server: `apply()`, `change()`, `status()`, the editor start (`js/manage.js` 235), quick change (which reads the server record directly, 998 to 1007) and the save's conflict check (850 to 861). A taken copy opens in the editor from the card staff see, with `off` false, so his next edit saves as a normal new version and shows. If it were reported as `off`, his typo fix would save with `off: true` and never show; if quick change kept reading the hidden copy, it would bring the old card back.
2. **The fold writes two lists** into `js/data.js`: taken (recipe, the copy's version and save time) and waiting (recipe, version, the date of the newer card). The phone never works out "waiting" from the old `base`: recipes made in the book have none and quick change keeps an old one. Both lists are read before `js/app.js` changes the data.
3. **A change to either list counts as a change**, so a night after an owner-only edit still opens or refreshes the draft (today `changedAny` counts only recipes and the menu), and the read-back check covers both lists.
4. **"Held" is a new history check**, compared after the fold's own steps (tidy, the checks carried, the book drawing kept, the file's marks kept) and with the No allergens marks kept. It counts only a card the file held after the copy was saved. No history means waiting, never taken. An entry is carried forward while the copy's version is unchanged. Proved by fold tests, a two-night test included.
5. **Keep mine** is its own forced save (an unchanged save is refused today). Its words say the newer card's changes are replaced and that it goes into the card at the next update (the owner's merge sets the time, not "tonight"). The fold report names it: "Head chef kept his version over your change of 13 Dec".
6. **The waiting card shows what is different** (the changed lines; side by side on a laptop) above Show the newer card and Keep mine.
7. **Words**: "updated by the owner on 13 Dec" (no name in this public repo). On a taken card the save line says "Newer card showing. Your version 7 is kept.", not "Saved. Version 7.".
8. **Order**: the phone's reader ships before the fold writes the lists. A dry run of the fold (no `--write`) lists which of today's 19 are taken and which wait before the head chef is told; the 15 and 4 split above is Not evidenced until then.

**Today row: keep it, all four.** Only while the waiting list holds a card, as one quiet row (not the orange To look at tag of the picture). It costs no read: it reads the list in `js/data.js` and this phone's copies. It clears itself when he chooses. With one card, Choose opens that recipe at the choice; with more, the filtered list. Never for a card the book took by itself.

Break-it findings from the follow-up (Risk, from the source; each becomes a click or fold test that fails on the naive build first):

| Scenario | Repair |
| --- | --- |
| A quick change on a taken card, online | The taken helper on the server record; a click test |
| An editor fix on a taken card saves as sent back | Taken is not `off`; a click test that the edit shows |
| A marks-only copy (No allergens) matches an old file and is taken | Compare with the marks kept; a fold test that it waits |
| A night after an owner-only edit opens nothing | The lists count as a change; a fold test |
| A deliberate restore of an older version matches an old file | Held only after the copy's save time; a fold test |
| Keep mine replaces the owner's change quietly | Words that say so and a report line |

## Final recommendation

**Recommend the mix with the follow-up's changes:** A's lists in the recipe file (taken and waiting), C's choice only where the head chef's own change was never in the card, B's editor words, and one quiet Today row only while a card waits. Build in this order, each its own pull request:

1. The bug fix: the list flag for recipes made in the book (`js/manage.js` line 98). No council.
2. The phone: `LK_RX.taken()` on every read path, the words, Keep mine, the changed lines, the Today row while waiting. Reads no lists yet, so nothing changes for anyone until step 3.
3. The fold: the two lists, the held check, the report lines, the lists counted as a change. A dry run against the latest backup first.

**Main downside.** `js/overlay.js` (a saved shell file) and the fold both change. A phone that has not updated keeps the old card until its update or the 04:00 refresh, as today. A real conflict still needs one choice from the head chef, now with the changes shown.
