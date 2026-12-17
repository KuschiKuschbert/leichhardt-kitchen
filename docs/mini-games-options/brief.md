# The secret menu on Home

**[Try the three local practice games](shortlist.html)** · [Compare all five](index.html) · [Try the hidden entrance](shortlist.html#home) · [Find the egg](egg-390.png)

## Hidden team ladder, 17 December 2026

**Chosen by the owner.** Keep the three games together with a live leaderboard for everyone in the kitchen team. Discover the games and ladder through the hidden Easter egg. The comparison pages below still demonstrate local scoring only. They have no access to the team.

**In the book.** On a personal device, sign into the kitchen and tap the Home mascot seven times. Keep the gaps under two seconds until he speaks, then under three seconds so you can read each line. Play appears in the same spot for 12 seconds. Tap it, then **Kitchen ladder**. The usual animation still plays on a normal tap. Tapping elsewhere cancels the reveal. Home, Back or Escape leaves the hidden menu. No work page advertises the games.

- Today's best score for each signed-in cook appears under their current kitchen name. The menu tells them before play. Food nicknames are for challenge codes. A **Guest turn** stays off the ladder. Keep the phone in sight as the book stays signed in. Paste a challenge message or enter its code to set the target. The code never awards points.
- Pass Panic has separate Solo and Pairs ladders. Pairs use the cook who signed in on that phone. Burger Drop has one ladder. Each Fridge Raid order has its own ladder. Equal scores share a place. Queensland midnight starts a fresh round, separately from the usual 04:00 kitchen lock.
- Finished service and ten-layer runs submit automatically. Fridge Raid waits for **See results** so the seventh move is still undoable. The result says Sending until confirmed. If a save fails, retry on that result before leaving. A round left behind is not queued for the next person.

### Council follow-up

**Seven taps, chosen by the owner.** The first three taps keep ordinary replay. On taps four, five and six the mascot tells one of ten jokes in writing, one line per tap. For instance, “Who’s there?”, “Oh. Your finger.” and “Knock once more.” The two extra taps keep the menu a surprise. The jokes use the greeting bubble, so the button and work cards stay still. Tapping elsewhere, leaving Home or hiding the page cancels the sequence. The practice entrance uses the same timing and puts Play on the mascot too. The earlier five-tap studies below record the original trials.

**Ten jokes, requested by the owner.** A new joke starts on tap four, even if the cook leaves halfway through the last one. Each cook sees all ten on their phone before a repeat. The first one after the shuffle differs from the last one before it. `js/mascot.js` supplies the lines and draw for the book and both practice pages. The book keeps the joke numbers with the daily mascot on the phone. Practice keeps its own list for each nickname. No score reads, sounds, new controls or extra taps. A cook can try again by tapping the date and starting over.

**Acting out the jokes.** Every line has its own reaction. For example, an egg cracks and a chip jumps off the plate. Each short sequence ends on a different pose or prop. Reduced motion goes straight to that picture. The drawing sits over the normal replay. A slow or missing sheet leaves the moving prop over the welcome. The drawing clears with the joke.

**The owner’s clarification.** Keep the personalised greeting and the live ladder for staff scores. The hidden menu never shows tap counts, even to a chef. Show per-person counts and their sum only in the admin, head chef and sous chef panels under **Team → Staff and roles → Game activity today**. The practice page keeps scores on the device and sends no activity.

**Quick check.** The same page exists for all three roles. The report comes after the roster, before the Save dock, with no new tab or step. It shares no controls with editing staff. The kitchen total comes first and the cooks follow in name order. Two lines of counts on a phone become one on wider screens. The existing people colour groups the total. Labels explain every number. A number changing updates just the report, keeping the roster draft and focus. A cold or refused answer clears the figures. The service pages and the taps to reach the games stay the same. This is a live activity report, with no print job or settings.

The browser checks covered two sets, a reload halfway through the first and another set when saving failed. All 30 lines fit the greeting at 320 and 390 px with both the book fonts and stand-ins. The practice picture also fits at 320, 375, 390, 768, 1280 and 1920 px. The preview shrinks wide fallback text while the handwriting loads.

**Build smaller, five of five in the earlier vote.** The owner chose the three-game mix and then requested shared scores. The quick check keeps the same entrance, games, leaderboard page and result fold. There is no extra posting step, work control, admin setup or print job. The vote concerned the games. The access and live data changes have separate checks below.

**Placement and contracts.** The Things principle keeps an occasional action off work pages. The One tap rule keeps normal replay and the Prep tick. Flighty favours showing live status only while the selected board has a current answer. The daily standing goes on the existing ladder, the best score and retry stay beside the result. A final missed order matters during play. The ladder has no deadline that could justify a banner during service. A charcoal status line, plain text for rank, an explicit You label, a tick only after server confirmation and words beside a failed save follow the [surface](../surface-colours.md), [state](../colour-coding.md) and [feedback](../action-feedback.md) rules. Control positions were checked in Chrome. Complete contrast coverage and real phone play are not evidenced.

**Implemented app, synthetic kitchen.** At 390 × 844 the 48 × 64 px mascot becomes Play without moving the greeting. The three games fit. The last game's control ends at 602 px, the same as the shortlist. Seven taps, Play, then one choice to open the ladder or a game. Three seeded players fit together on the ladder. The previous book had no game step. In the busy Prep fixture with 16 extra lines the phone kept six full rows and one tap to tick. Counts before and after at 768, 1280 and 1920 px stayed at 10, 5 and 5. The 768 and 1920 service fixtures were shared screens. Shared screens keep ordinary mascot playback. Also played the personal version at 320, 390, 768, 1280 and 1920 px with the test browser's fallback fonts. Sampled controls were at least 44 px.

### Score and access contract

**What counts.** A mascot tap includes an interrupted attempt on a personal kitchen sign-in. Tap four starts a joke. Tap seven counts an unlock. A visit starts when Play opens the menu. Game taps count presses on enabled game and menu controls, including a second finger in Pairs and keyboard activation. Finishing a round counts once. Fridge Raid waits for See results. A score retry adds no round. Guest play and ordinary work controls stay out. Only the preset nickname number goes in `lk.arcade.<staff id>` on the device.

**Game activity today.** One document at `gameDays/<yyyy-mm-dd>` per venue and Queensland day holds the usual last writer’s `by` and a `people` map. Each staff ID has six integers, `mascot`, `games`, `jokes`, `unlocks`, `visits` and `rounds`. Only the admin or a live, active kitchen session with canonical head chef or sous chef authority can get this document. No list, past day or delete access. Both panels use the existing roster for names and sum the records for the kitchen total. No names, coordinates, tap history or scores are saved in it.

One document read on opening or resuming Staff and roles, then one per change while visible. Stop on leaving, hiding or losing access. The report starts fresh at Queensland midnight. The player never asks for the activity record. A current personal kitchen session may increase only its own counts. Each batch may add up to 50,000 in each tap field and 10,000 in each other field. The server requires at least one increase.

One guarded write through `W()` uses atomic increments with no document read. A mascot sequence goes after five quiet seconds or when Play opens. Later batches go on completing a round, returning to the menu, hiding or closing. Offline taps wait in memory for the same session and day. A lost reply may mean the counts already landed, so the phone allows just one attempt per tally transaction. Scores keep the usual retries. Neither game write holds up a kitchen handover. Closing offline, signing out or crossing midnight with unsent taps can leave the count short.

One Firestore document per venue, Queensland day and board at `gameDays/<yyyy-mm-dd>/boards/<board>` below the existing kitchen. Board keys are `rush`, `pairs`, `burger` and `fridge1` to `fridge18`. The document stores only the last writer's `by` and a `scores` map from staff ID to integer points. Current names come from the existing roster. The app keeps scores in memory for this open menu only.

Only active kitchen staff with a current personal PIN session can get today's specific board or improve their own score. View only may play. Shared devices, Functions-only, signed-out and locked sessions cannot. No listing, deleting, changing other players or viewing past days. The rules check identity, date, board, range and improvements. They do not replay the game to verify a score. This is friendly competition.

One document listener while a ladder is visible. No score reads on Home, entering the menu, during a game or from a closed fold. Opening a board or resuming it reads one document, then one per change. Hiding, switching boards, closing, locking or changing person drops the listener. Each eligible result uses a guarded transaction through `W()` with one document read per attempt and at most one write for a new best. A retry reads the current map again. If two devices finish for the same cook, the rules may refuse a lower score. On a refused write one extra server read checks whether the cook already has that score or higher. Usual session checks also apply. No extra service at startup. No change to the work read budget.

**Break-it checks.** The activity report sits inside the staff section. Making it a separate top-level section added navigation above the staff list and pushed the first name down. In the test kitchen the report fitted 390, 768, 1280 and 1920 px. At 390 px the total and two cooks took 588 px including the heading. At wider sizes the same section took 341 px. Revoking sous chef access removed the rows. Two phones could increment the same person while a third added to another. A cached or refused read must never mean nobody played. Tested cold, warming, refusal, retry and confirmed empty in the stand-in. Checked ties, late changes to an old order, a guest perfect score, long names as text, a hidden entrance on a shared device and the daily lock. The emulator exercised two live clients, three competing device sessions, all 18 orders, roles and date boundaries. The old and new books use the same synthetic fixtures for the proof. The browser proof delivers the saved document to the second isolated store. The emulator checks the actual subscription separately.

**Release and rollback.** Additive rules. Publish before the client at each live venue, then verify the Lock probe. Each venue uses its own roster and data. Past boards and tallies stay in Firestore and are inaccessible from the app. Recreational scores and tallies are outside the operational nightly backup. No migration. Revert the client before removing its rule. The earlier book ignores the scores and totals.

## Standalone 100,000 point challenge, 17 December 2026

The owner asked to enhance the three games the council chose and their scoring. Each has a reachable 100,000 point Golden egg. Try a round, then tap **Pass the phone** to set a target for the next player. On two phones, choose **Challenge a mate** and enter the nine-character code under **Enter challenge**. Both players get the same round. A perfect score sets a target to match.

| Game | What earns points | Play it again |
| --- | --- | --- |
| [Pass Panic](special-390.png) | Serve specials, time the flip and send dishes within 11 seconds of one another. A chain of three speeds up chopping and washing. | Three waves in 90 seconds. Try the bigger dishes solo or share a chef with a mate. Each mode has its own ladder. |
| [Burger Drop](hot-390.png) | Earn up to 72,000 for accuracy, 18,000 for a streak and 10,000 for catching the four hot layers on their first pass. | A moving stripe gets narrower as the stack grows. Ten drops, three stages and the same scoring with reduced motion. |
| [Fridge Raid](feast-390.png) | Fill the order in seven taps. Chain large groups for bonuses. Each order has its own best possible score scaled to 100,000. | [Pick from 18 orders](orders-390.png) across Starter, Main and Feast. No timer or answers. Undo works until you submit the last move. |

[Results](receipt-390.png) show how each part adds up and what to try next. Bronze starts at 25,000, Silver at 50,000 and Gold at 75,000. Eight food names let players take turns. Today's ladder counts each player's best once. Ties share a place. The sound switch starts off.

**Fair rematches.** The daily round changes at midnight in Queensland. Fridge layouts vary by reflection and food, preserving the difficulty of the underlying puzzle. [Challenge codes](challenge-390.png) carry the date, game, mode, order, alias and score. Older rounds stay playable off today's ladder. A checksum catches typing slips. The score is taken on trust.

**Scope.** This is a separate preview. The working book, venue clocks, access, staff records and backups are untouched. The preview keeps the selected food name and the most recent daily best per player, game, mode and order in browser storage under `kb.secret.arcade.v1.`. Scores last until reload if storage is blocked. Each preview address has its own ladder. Sharing a target does not post anyone's score. The five-game comparison keeps the original practice ladders for Pantry Pairs and Chef’s Code.

### Checks on the upgraded three

[Phone](arcade-390.png) · [Tablet](arcade-768.png) · [Laptop](arcade-1280.png) · [Wide](arcade-1920.png)

Tested in Chrome with simulated screens, touch except on the laptop and reduced motion at 375 px. The table shows the bottom of the last game button in pixels. Scores and rematches sit below the games. All three games fit even on the shortest phone. The smallest sampled control measured 44 px.

| Preview | 320 × 568 | 375 × 667 | 390 × 844 | 768 × 1024 | 1280 × 900 | 1920 × 1080 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous three | 556 | 556 | 556 | 668 | 652 | 661 |
| Daily games | 510 | 524 | 602 | 616 | 629 | 638 |

- The Home demonstration takes seven taps on the mascot, one on Play and one to pick a game. Exit takes one tap. At 390 px the Prep stand-in keeps six full rows and a one-tap tick. The study adds no work controls.
- The menu gives the main game action the strongest colour. The order picker and challenge entry have separate pages. During play the next deadline, stripe or order count takes priority. Words, numbers and shapes accompany colour. The ladder folds under results.
- Scripted runs reached 100,000 in every game, including an 11-dish service. Burger Drop returned the same 85,841 on mixed drops with both motion settings. Checked pause, replay, late flips, burns, dishes and consecutive orders. On the web preview a slow mascot image moved the Drop button by up to 16 px. The header now reserves its space before loading.
- Checked 215,274 fridge paths including reflections. All 18 orders can reach 100,000. No path ran out of moves early. A filled order always earns at least Gold and an incomplete one stays below Gold. Checked Undo through move seven.
- Reproduced a reload switching pairs to solo and losing the selected order. Reproduced a stale order when the menu stayed open overnight. Rechecked the repairs, ties, blocked storage, previous days, replay links and target scores. Checked 840 code round trips, 234,360 single-character changes and 6,585 adjacent unequal swaps in the sample.
- The council vote below predates these scoring changes. These checks cover the preview. Real phone play, how often cooks reach each medal and a shared online ladder remain untested.

## Earlier council vote on which games to keep, 17 December 2026

**Recommend Pass Panic, Burger Drop and Fridge Raid for the first team trial.** [Play the three](shortlist.html) · [Compare all five](index.html) · [Phone](shortlist-390.png) · [Tablet](shortlist-768.png) · [Laptop](shortlist-1280.png) · [Wide](shortlist-1920.png)

Six of the seven scorers picked this exact menu. One game lets two mates run a kitchen, one gives a quick rematch and one rewards careful planning without a timer. The cost is losing the harder deduction game and the familiar matching game. The owner subsequently asked to enhance the recommended three. All five stay in the full preview.

### First round

**Build smaller, five of five.** The question was whether to keep all five games for friendly competition on a break. No work task depends on play. No staff usage figures are available. This is role-based analysis without staff research. Independent Codex reviewers worked in batches because Opus and enough simultaneous seats were unavailable. They used the same current games, contract excerpts, pictures and measurements. The earlier three-game rankings below concern different versions.

The cook, head chef, sceptic and keeper wanted Burger Drop, Chef’s Code and Pass Panic. All valued the quick rematch, a hard puzzle and playing together. The new starter would also keep Fridge Raid for cooks who prefer pictures to reading. Nobody wanted five compulsory memory levels in a short team contest. The cook and chef wanted separate scores for pairs. The sceptic and keeper questioned whether puzzle penalties would survive reload. The new starter wanted the menu to say two can play on one phone.

**Design frame.** Preserve the Home greeting, section, shift, break, return, people and normal mascot replay. Nothing about a game earns attention during service. Only show the secret menu after a deliberate reveal on a personal device. Use a page for the choices and one for play. A fold would hide alternatives. Keep Exit one tap away. Inside play, emphasise the next move or deadline. Put replay beside results and keep the optional ladder in its fold. Shared tablets and section screens keep their work. The wider preview shows the same choices across the page. Look for memorised answers, repeated instructions and unfair rematches on the fiftieth go.

### Second round

Seven fresh scorers ranked every current game, then named any number to keep. The designer who wrote the frame did not score. Keep votes count inclusion, including conditional support for practice. First choices count only the top rank. No points or averages were assigned. These two rounds answer different questions and their votes stay separate.

| Play a round | Keep | First | What earns a place | Main cost |
| --- | ---: | ---: | --- | --- |
| [E Pass Panic](index.html#E) | 7/7 | 3 | Two people can share the kitchen. Three waves in 90 seconds. | Two players share one chef and can interrupt each other. |
| [B Burger Drop](index.html#B) | 7/7 | 2 | Ten drops with a moving, narrowing target. Easy to challenge a mate again. | Still demands quick timing with reduced motion. |
| [C Fridge Raid](index.html#C) | 6/7 | 2 | Solve a pictured order in seven moves. Undo works through the last move. | Just three boards. Compare runs on the same order. |
| [D Chef’s Code](index.html#D) | 1/7 | 0 | Five clues give the hardest deduction challenge. | Replaying a known solution adds little. The final control is below the fold on short phones. |
| [A Pantry Pairs](index.html#A) | 0/7 | 0 | Familiar pictures and fresh shuffles. | At least 62 flips. Different deals make high scores hard to compare. |

| Role | Best first | Keep | Deciding point |
| --- | --- | --- | --- |
| Cook | B E C D A | B E C | A quick rematch, teamwork and planning. Give each its own score. |
| Head chef | E B D C A | E B D | Preserve the hardest puzzle. The three fridge boards could wear out. |
| Sceptic | E B C D A | E B C | Keep pairs unranked. Fridge orders differ even with the same maximum. |
| New starter | C B E A D | C B E | The order and counters take little English. Keep the rush for practice. |
| Keeper | B C E D A | B C E | Same burger sequence. Compare like orders. Keep rush scores informal. |
| Kitchen screen | C B E D A | C B E | Order, board and Undo sit together. Separate pair scores before ranking. |
| UI and UX | E B C D A | E B C | Playing together changes the challenge. Make a burning pan easier to spot. |

**The split was over the puzzle.** All five first reviewers valued Chef’s Code. In the direct comparison, six scorers favoured Fridge Raid for the short, visual strategy round. At 375 × 667 the fridge controls end at 636 px. Check order in Chef’s Code ends at 751 px. The head chef reviewer still preferred deduction. A fresh occasional Chef’s Code puzzle could preserve that extra challenge. That is an option for the owner, outside the three-game vote.

### Same task and contract checks

The five existing designs differ in both board layout and action sequence. Each starts one level below the menu. From the current Home trial, add seven taps on the mascot and one separate Play. Exit takes one tap. Each game has a results page, optional practice post and replay. No changes to the working book, reads, rules, saved fields, printing, setup or Admin. A future build would need Home and game integration and a separate review for any live scores. No team ladder is authorised by this vote.

| Compare | A | B | C | D | E |
| --- | --- | --- | --- | --- | --- |
| Choice through results, minimum taps for a completed run | 64 | 13 | 9 | 8 | Variable. 10 to serve the first Sunnyside once playing. |
| Main action to learn | Flip and remember | Time a drop | Tap touching groups | Order and check | Prep, swap, plate and wash |
| Clear next move, Headspace and Flighty | Works, matching ticks | Works, striped zone | Works, counts by food | Needs work, long clues | Needs work, competing timers |
| Task together, Airbnb and Linear | Works, fixed cards | Works, fixed Drop | Works, order beside grid | Needs work on short phones | Works, heat and tickets together |
| Progress and recovery, Duolingo | Works, streak and turns | Works, miss direction | Works, Undo | Needs work for reload | Works for pause. Pair results need work. |

**Combined preview.** The three-game shortlist keeps the separate boards, scores and original routes through play. The all-five menu adds memory and deduction but divides practice across five ladders and pushes two choices below the fold at 375 × 667. The shortlist names the duration and shared phone. The UI and UX reviewer found no new interaction conflict. The sceptic flagged the added invitation to pairs while scores still mix. Keep the comparison informal. This preview is a follow-up to the ballot. Reviewers voted on the games before seeing the shorter menu.

**Measured in Chrome.** Game source `88e3e65b` and the separate shortlist in this study. Synthetic personal player, Barlow, Barlow Condensed and Caveat. Touch except the laptop. Opened and exited each game through both entrances. Checked results, practice posts and replay. The last Play button ends at these heights in px.

| Preview | 320 × 568 | 375 × 667 | 390 × 844 | 768 × 1024 | 1280 × 900 | 1920 × 1080 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Five | 839 | 802 | 802 | 958 | 652 | 661 |
| Three | 556 | 556 | 556 | 668 | 652 | 661 |

**Works in preview.** The Things principle keeps occasional choices off Home. Todoist supports quick entry with no staff typing. All three Play buttons fit at 320 × 568. The practice note still needs scrolling there. Sampled opening buttons were at least 44 px. The shared paper, orange actions and named outcomes follow the [surface](../surface-colours.md) and [colour](../colour-coding.md) rules. Sampled opaque text at 390 px measured at least 5.05 to 1, including ancestor opacity. Focus and reduced motion were sampled. Full layered, disabled, enlarged text, assistive technology and physical device checks remain unverified. The [earlier stand-in](#measurements-for-review) had six visible Prep lines and a one-tap tick at 390 px. No work page changed. Recheck both after real integration.

**Competition checks.** Reproduced in the local preview or checked against its source. No real people or scores.

- A pair and a solo player can share the same Pass Panic best. Keep co-op for fun. Separate results before comparing players. Check the best and post after switching modes.
- Fridge Raid carries one best across orders. Exhaustive enumeration found 98, 42 and 32 perfect group sequences out of 1,576, 6,195 and 12,502. Those counts describe routes through each board, not a player's odds. Three of the four invented rival scores cannot be reached on any board. Use attainable examples and match the order before comparing results.
- At 390 px a hint in Chef’s Code reduced 500 to 450. Exit and re-entry kept 450. Reload restored 500 with the same clues. Fine for a resettable demo. Keep a known answer off a ranked ladder until attempts and hints are handled consistently.

Real posting, offline failure, handover, role checks, venue separation, daily changes and the 04:00 lock remain outside the preview. The [earlier checks](#contract-fit-and-break-it-findings) still apply.

## Kitchen rush and fridge orders, 17 December 2026

**Pass Panic.** [Phone](rush-390.png) · [Chopped and fried](chopped-390.png) · [Ready to serve](serve-390.png) · [Tablet](rush-768.png) · [Laptop](rush-1280.png) · [Wide](rush-1920.png)

The owner found the first minute too easy. The 90-second trial now has three 30-second waves. Opening starts with two simple tickets. Lunch rush brings mushrooms and more ingredients. Last call brings three-food orders. New tickets get shorter deadlines. Food already cooking keeps its current timer. The first pantry tap starts the shift. Pause shows the guide. Switching away also pauses until Resume.

- Pick one ingredient below the kitchen. Tomatoes and cheese need the board. Eggs go straight into the pan. Chop mushrooms before frying. While the board works, start another job. Flip food once and take it off the pan before it burns.
- The owner wanted to see what had been chopped. The knife moves while the board works. A tomato turns into rounds, cheese into a stack of slices and a mushroom into halves. The halves brown in the pan when cooked. The chef, bench and plated ticket show the same prepared portion. The pantry keeps the original pictures. No extra taps or changes to the timers.
- The chef carries one thing. Use the spare bench to park a portion or swap it. Tap the same pantry ingredient to put it back. Bring each prepared item to a specific ticket. Tap the full ticket to serve. The first item on a ticket uses a clean plate. Three plates circulate. Serving or missing a partly filled order sends a plate to the sink. Wash the dirty stack together.
- Play alone or share the phone. One person handles ingredients and plates while a mate watches the pan and washes up. Both share one chef and score. Earn one, two or three stars at four, six and eight dishes. Serve a pair within six seconds for 75 extra. Dishes earn 50 per ingredient, 40 extra for mushrooms, plus 10 per consecutive dish after the first up to 40 extra. A burn or missed ticket breaks the streak.
- **Trade-off.** The original two-food ticket took five taps. The new Sunnyside takes ten, including the flip. Choosing what to carry, where to put it and when to serve is the challenge. There is no extra step to enter the game. Exiting still takes one tap.

**Fridge Raid.** [Phone](fridge-390.png) · [Tablet](fridge-768.png) · [Laptop](fridge-1280.png) · [Wide](fridge-1920.png)

At `e16a9f68`, the game gave away five groups through their scores. It also revealed all 25 tiles’ status to a screen reader. The owner wanted more strategy. All occupied squares now look and behave alike. Each announces its food and position. Tap one food to clear its whole matching group along shared edges. A single costs nothing. Food above drops into gaps. There are no refills.

Collect the three quantities on the order for 100 bonus points. Each group still scores its size squared. Undo restores the board, counts and bonus even at the end. Each round takes seven valid taps, or nine with choosing the game and opening results. Play the next order from results. Three boards cycle through increasingly demanding orders. Undo remains available for experimenting.

### Focused follow-up and evidence

- **Recommendation.** Keep the runner automatic, both tickets in reach and one shared score. The UI and UX reviewer favoured fixed stations, immediate answers and a start on the first tap. The skeptic flagged hints from hover and spoken labels, and early dead ends if the original board lost its refills. Replaced that board. This is role-based review and preview testing, without staff research.
- **Layout.** The work page and five-tap discovery stay as they were. No admin trip, typing, saved fields, new work controls or print. The kitchen, timer, tickets and feedback stay together. The counters stay still. Pause is on the score line. Colour has words and icons alongside it. Reduced motion stops the runner travel, steam and knife animation. Prepared food still changes shape. All five Play buttons end by 802 px on the 390 × 844 phone, up from 735 px for four. Short phones can scroll. No work list loses a line.
- **Preview in Chrome.** Exercised 320 × 568, 375 × 667, 390 × 844, 768 × 1024, 1280 × 900 and 1920 × 1080 with the study fonts. Two simultaneous contacts started the board and flipped the pan. Checked separate plates, a rejected ingredient, bench swap, empty plate supply, washing, double service, both types of prep, burns, pause, expiry, replay and exit. Checked that cut food keeps its shape through a bench swap and plating. Swapped chopped and fried mushrooms with each other and checked the label and picture in both places. A real-time automated run at 390 × 844 served eight dishes in 90 seconds. This measures the scripted run. No physical phone, staff or network multiplayer test.
- **Repairs.** A paused game needed a timer tick before controls worked again. Resume now repaints at once. At 320 px the mushroom label could touch the next label. Shortened it and rechecked the three-food tickets. A tap as a ticket expired could act on its replacement. The original ticket now owns the tap. The 37,499 ms check served in time. At 37,500 ms the missed message stayed and no points were awarded. See results scrolls into view on short phones.
- **Puzzle checks.** Enumerated every sequence of group choices on all three boards. All paths have seven moves. Each order has more than one solution and a maximum of 166. Always picking the biggest group fails on each. Played all three to 166 and one incomplete order to 57. Verified gravity, empty cells, single taps, keyboard travel and Undo on bonus and final moves. The earlier study's linked tiles, score labels, hover differences and spoken hints are gone. Rankings below refer to the earlier designs.

## Earlier four-game trial

On 17 December the owner asked for more excitement, fresh memory levels, a harder burger stack and an easier Fridge Raid. The first trial at `b50920b1` dealt the same 12 cards on reload and replay. A memorised round scored 750 twice. The eight burger drops always aimed at the centre. Seven fridge moves took 14 taps.

**Quick check for the earlier trial.** Put difficulty in the play itself. Keep controls in place, the next action clear and each score visible where it happens. No setup, typing, printing or Admin. A player can undo a fridge move where it happened. There is no extra navigation or change to a service page. This is role-based analysis and a working study, without staff research.

| Game | How it played then | Taps from choosing the game through See results, before and after |
| --- | --- | --- |
| [Pantry Pairs](pairs-390.png) | Deal from 12 foods. Match 3, 4, 6, 8 and 10 pairs. Each level starts on its own. | 14 to 64 minimum for five levels. Two taps per turn as before. |
| [Burger Drop](burger-390.png) | Warm-up, Rush, Precision. The striped zone shifts, then narrows from five slots to three to one. | 11 to 13 including Start. The two extra drops are part of the challenge. |
| [Fridge Raid](fridge-390.png) | Tap any food in a bright group. The badge gives its value. Singles cost nothing. Undo works through the last move. | 16 to 9 for seven valid groups. No separate Clear. |
| [Chef’s Code](code-390.png) | Same five clues, hints, Undo and penalties. | 8 to 8 minimum. |

A pair starts at 100. Each consecutive match adds 25 to the next pair up to 200. Finish within twice the number of pairs in turns for another 100 per level. Missing the bonus never blocks the next level. The longest streak shows in results. A burger hit starts at 100 and rises by 25 for each hit in a row up to 175. A miss earns less according to distance and resets the streak. Fridge groups score their size squared. The practice ladder uses invented rivals. Fresh deals vary in difficulty, so a memory score is for friendly comparison only.

### Checks on the revised preview

- **Checked in Chrome.** Source and single-file copies at 320 × 568, 375 × 667, 390 × 844, 768 × 1024, 1280 × 900 and 1920 × 1080, with the study fonts. Played all four games through results, best, practice post and replay. Five mascot taps still reveal Play. At 390 all four choices end by 735 px. No sampled sideways scroll or target smaller than 44 px. The shortest phones scroll for the menu and logic clues.
- **Pantry Pairs.** Checked 1,000 fresh deals for each level. Every food had exactly one match. Checked a repeated tap, mismatches, the 6,450 maximum with all bonuses, playing beyond the bonus and leaving before the next deal. Starting a new run changed the opening board.
- **Burger Drop.** A tap guard initially swallowed hits on the first pass at layers eight and nine. Movement now starts after landing. A controlled frame clock hit every first pass for 1,600 points at five widths with both motion settings, including a pause and resume. Reduced motion uses fixed slots. The timing challenge remains.
- **Fridge Raid.** A second quick tap could hide a score and the last board looked playable. The score now survives the extra tap and the last board dims. Undo restored score, board and refill order on moves one and seven. The same seven choices still scored 107. Undo and See results ended at 530 px on the shortest phone, down from 621 px during development.
- **Contract fit.** Linear's steady controls, Headspace's plain instructions and Duolingo's immediate feedback keep the extra challenge on the board. Points rise from the action unless motion is reduced. White badge text measured 5.59 to 1 against the orange and the focus outline 14.35 to 1 against the board. Real phones, screen readers and a live ladder still need checks. No saved fields or service reads. Earlier rankings and original counts below describe the first trial.

## First four games together

[Seven taps](egg-390.png) · [The secret menu](unlocked-390.png) · [Chef’s Code](code-390.png) · [An answer](solved-390.png)

Open the local playtest. Try the hidden entrance on Home. Tap the mascot seven times in succession, then Play in the same spot. This is the only extra control on the sample Home, shown only after discovery. One more tap chooses the game. Leave through Exit game, or after results tap Choose another game. The main playtest menu is a shortcut to compare the four. Only the simulated Home route models the secret.

Chef’s Code is a five-place logic problem. The clues are all visible. Tap the five foods in order and check. Undo a pick for free. A new wrong order costs 25 points. Hint gives a position for 50. Scores start at 500. A repeat of the same wrong guess takes nothing more. Today’s hints and penalties carry through a replay in this open preview. Reloading resets the study. A real ladder needs to address that reset before it can claim fair daily results.

### Original combined preview checks

Focused follow-up with the UI and UX reviewer, skeptic and keeper. They supported separate games behind a single entrance. The UI and UX reviewer found the fourth action ended at 938 px on a 390 by 844 phone. Shorter copy and smaller posters brought all four actions above 757 px. The skeptic found a perfect replay could erase earlier hints. Penalties now survive replay. The keeper called for a separate ladder per game, player, venue and day and a bounded read only on opening.

In the original trial, checked in Chrome with the preview and its self-contained copy. The secret flow adds one game choice to the single-game counts below. From Home to a result with no mistakes takes 20 taps for A, 17 for B, 22 for C and 14 for D. One tap posts to the practice ladder under a made-up name. Exit costs one tap from a round. The combined menu’s last Play ends at 757, 918, 653 and 662 px on the four main widths. Short phones can scroll. No work list is part of this preview. No extra sheet.

For D, checked all 120 permutations against the visible clues at every size. Only one fit. The three clue patterns also each have a unique answer before swapping the food labels. A wrong guess followed by the same guess, Undo, a hint and a correct solution gave 425 points. Replaying kept that ceiling. The six sizes also covered separate practice posts and bests for each game. Keyboard and assistive technology coverage for all four games is incomplete. The puzzle is untimed, with visible numbers, named foods and feedback after each pick. It follows the same paper and status rules as C. Its longer clues need more scrolling on short phones.

[Logic at 768](code-768.png) · [Logic at 1280](code-1280.png) · [Logic at 1920](code-1920.png)

## Original proposal for the council

The owner wants a little game hidden as an Easter egg. A cook could find it on a break and challenge someone else. The owner would like a bit of competition. There is no report of how often anyone would play. Today the Home mascot replays his daily move, with a still for reduced motion. There is no work problem to fix.

Try a secret on the signed-in Home mascot on a personal device. Keep today's replay on a tap. Five deliberate taps in a row reveal an egg in his space. Choose Play to start a short kitchen game and leave in one tap. Compare a score for the same numbered round on separate phones, by word of mouth. Try different games before choosing. No leaderboard, handing over unlocked phones, hint, score, prompt, sound or menu row in the working book. Shared screens, finished lists, signed-out Home and Functions-only users keep what they have.

Use invented play pieces. Nothing to type, upload, fix in Admin, print or set up. Progress belongs to the current round on screen and vanishes on exit. No new record or replacement for any existing control. Keep the mascot's shuffle and saved day intact.

A build could touch the Home and mascot scripts, a lazy game file and styles, plus click tests. No new Firestore reads, writes, rules, listeners or shell files. Check replay, mistaken taps, keyboard access, loading without signal, leaving, locks, a delayed load and a return to work. Test keeping the entry out of the way (Things), giving a straight answer to every move (Duolingo) and making the next move clear (Headspace).

### The owner's follow-up

The owner asked for friendly competition with the team. Given a daily game, a hidden team ladder and a personal best, the owner chose a mix. Consider one identical challenge each Queensland day, a best for that challenge, and a kitchen ladder hidden inside the game. Each cook plays on their own device. The game works alone. A cook can choose to put their best score on the kitchen ladder under a game alias. No private names or real scores in the preview. No notifications or work rewards.

This changes the cost of a future build. A shared ladder needs a private, venue-specific store, a binding between players and their own results, checks on submitted scores, read limits, day boundaries and tests on the emulator. A possible budget is one lookup of your existing result on opening play, a bounded query on opening the ladder and one update per chosen improvement. Include checks made by the rules in the budget. No polling. Do not show an unconfirmed score as posted. The preview uses made-up rivals and session results only, with no network or permanent data.

## Round 1

**Build smaller, four of five.** Five independent role reviews, followed up on the owner's mix. The vote held. This is role-based analysis without staff research. The available Codex model stood in for Opus and reviews ran in batches.

- Cook, Build. People on separate shifts can compete. Leave in a tap even if a score is on its way.
- Head chef, Build smaller. One daily game, one best per entrant. No history or performance measures.
- Skeptic, Build smaller. Prove ownership and improvement before sharing. Keep the game independent of the ladder.
- New starter, Build smaller. Explain the reveal, the alias and the new day in plain words.
- Keeper, Build smaller. Keep personal play separate, bound the ladder, check writes and lock behaviour. No prizes.

## Design frame

Keep Home's whole greeting, date, section, shift, break, return, people and reminders. Only work deadlines earn attention there. The 48 by 64 px phone mascot can reveal a secret in place. Starting in that same spot risks a stray tap. A fold shifts Home. A separate deliberate start avoids both. On the personal laptop use the same flow with keyboard access. Leave the shared tablet, bench screens and Functions alone.

Play could unfold inline, competing with work, or take its own page with a way back. A sheet needs approval and must never sit over a list. Show results beside play or in its place for more room. Keep the best near the result or in a fold. A ladder fold saves a trip, a separate view gives aliases room. A post beside the score is quicker, one beside rivals makes the audience clearer. Even on the fiftieth replay a burst of taps must never launch a game. Leave in one action and drop any late answer.

## The original three games

Open [the playtest](index.html) in a browser. The first study compared three single games. The updated trial opens the combined menu from the Home picture. Only the mascot and revealed Play work there. The first drawing covered the greeting. The repaired version reveals Play beside it. A real build must also fit long names and keep the heading accessible. Exit returns to Home from that trial, or to the comparison when opened directly.

| Same task, a daily score | A, Pantry Pairs | B, Burger Drop | C, Fridge Raid |
| --- | --- | --- | --- |
| Decision | Remember two places | Time the drop | Choose a group and plan the next fall |
| Board | Four by three hidden cards | One moving layer above a stack | Five by five open grid |
| Sequence after entry | Flip twice per turn, at most 12 turns | Start then drop eight layers | Pick and clear seven times |
| Taps to results from a revealed Play | 14 to 26 | 11 | 16 minimum |
| New navigation | One play page, result in place | Same | Same |
| Learning and risk | Familiar, memorise on replay | Easy first move, timing can exclude | Needs a scoring example, more thinking |
| Cost if chosen | One game change plus ladder work | Also timing and reduced motion | Also group selection and refill |
| Reads and rules | Local trial, none | Same | Same |

All three use five Home taps before Play, one Exit and one optional post after results. A correct first attempt on A needs 12 flips. B asks for nine actions including Start. C requires 14 if every choice is valid. One See results tap in each. Plan two small changes for a chosen game and its private ladder. No change to Prep. Any game is a prototype with a fixed 17 December board. The made-up competitors and your alias illustrate sharing. Your best and your practice post last until the page reloads.

### Measurements for review

Baseline at `23a99d89`, Chrome with the Kitchen Book stand-in and stand-in fonts, synthetic staff. [Home](home-390.png) and [Prep](prep-390.png) are independent captures. 22 lines on Prep, one urgent. Fully visible rows were 6, 10, 5 and 5 at 390, 768, 1280 and 1920. Ticks were 44 by 44 and tested in one tap on both personal sizes. Opening and closing the existing hat retained the counts. No real after-game integration yet. Expect the same counts and taps since the game adds nothing on a list.

Preview in Chrome, same four widths plus 320 and 375. Barlow, Barlow Condensed and Caveat from the existing study fonts. Touch apart from the laptop. Widths represent available room, not permission to play on a shared screen. The preview uses a phone picture for the reveal at every width. The mascot accepts click, tap and keyboard. Four taps left Play hidden. Five showed it. More taps in the same place and holding Enter did not start the game. A separate Play opens the menu. Escape returns. Tested a mismatch, repeated card, perfect pairs after one miss (725 points), then a zero round which kept 725. Tested eight drops, seven groups, personal best on replay and opt-in post in all three. All six widths had the same C starting board and scored 107 with the same picks. No sampled sideways overflow or buttons below 44 px. Reduced motion at 375 and 768 uses fixed slots for B. Timing remains essential in B.

Rendered opaque samples on C at 390, against actual backgrounds, ranged from 5.05 for primary text to 15.90 for body text. The selected boundary measured 15.24 against its fill. Keyboard focus inspected. Screen reader play, all backdrop combinations, a live leaderboard, posting failures, anti-cheat, locks, midnight and the complete book after a game remain unproved.

## Round 2

Seven independent rankings. No numeric scores. Reviewers saw the initial reveal, followed by the repairs recorded below.

| Reviewer | Best first | Reason |
| --- | --- | --- |
| Cook | C, A, B | A wet thumb can choose again before Clear. A call from the pass breaks timing. |
| Head chef | C, A, B | Better strategy on a second go. Keep setup out. |
| Skeptic | C, A, B | The same card layout is easy to memorise. Repair keyboard travel on C. |
| New starter | A, C, B | Pairs is easiest to learn alone. Spell out who can see a post. |
| Keeper | C, A, B | The same choices scored alike, even with reduced motion. Sharing needs separate checks. |
| Kitchen screen | C, A, B | The board and Clear fit at 390. The small plus needs the outline and words. |
| UI and UX | C, A, B | Steady controls, no race. Avoid saying the best twice. |

### All three together

| Source | Take or reject | Benefit and trade-off |
| --- | --- | --- |
| A | Keep named answers. Leave hidden cards out of C. | Headspace clarity. A remembered deck favours repeat attempts. |
| B | Keep the stable main action. Leave timing out. | Linear placement. Quick reactions give an advantage even with motion reduced. |
| C | Keep the open board, selection and Clear. | Duolingo feedback. A second tap protects the move and costs seven taps a round. |

Original recommendation, C on its own. The three mechanics together would need unrelated instructions and scoring systems. Each preview already includes the owner's mix of daily play, own best and a ladder. The later request keeps the mechanics separate behind one entry, as tested above.

### Reference fit

| Principle | Pantry Pairs | Burger Drop | Fridge Raid |
| --- | --- | --- | --- |
| Things and Linear, optional and consistent | Works, hidden entry and Exit | Works, one steady action | Works, one place to clear |
| Duolingo, answer each move | Works, tick and food named | Works, points on each drop | Works, value before Clear |
| Headspace, plain next step | Works, pick a card | Needs work, quick reactions | Works, matching edges with an example |
| Airbnb, task and action together | Works at 390 | Works at 390 | Needs work on short phones |
| Flighty, honest current information | Not evidenced beyond fixed trial date | Same | Same |

Todoist's entry defaults are not relevant. Nothing is entered. Nobody needs to print, import or correct work in Admin. The prototype replaces no working control, field or file. An actual build would add a deliberate exception to the mascot's replay-only behaviour. It needs the owner's choice.

### Contract fit and break-it findings

- **Works in preview.** [Home](../home-staff-first.md), [mascot](../kitchen-mascot.md), [patterns](../design-patterns.md) and [misses](../design-misses.md). Discovery adds no permanent control or band. Play opens its own page. The always available Exit leaves in one action. Every game uses the same [paper](../surface-colours.md), [orange action and named outcomes](../colour-coding.md). No work status colours for scores. The board shows a tick, named points or an outlined selection. [Feedback](../action-feedback.md) is local. [Reduced motion](../loading-motion.md) removes the card effect and replaces sliding food with fixed slot indicators. B still needs timing.
- **Reproduced and repaired.** The first Play covered the name on the sample Home. Moved it beside the bubble. The first keyboard path from C's second tile to Clear cost 24 Tabs. One Tab now reaches Clear, Shift+Tab returns and arrows move across the board. Retested both repairs on six sizes. The 375 px mascot shrank to 43.3 px while pressed. Changed press feedback and checked a minimum 44 px again.
- **Needs work.** At 375 by 667 the bottom of C's selected action reached 679 px. Results can need scrolling on the two short phones. Exit stays at the top. Before building, keep the action in reach with a smaller board where necessary. The repaired results show the best just once when it equals the current score.
- **Risk / Not evidenced.** Real long greetings, missing mascot art, a hidden tab during a round, the shuffle through midnight, and a late download after leaving Home. Use a disposable Home visit, cancel on navigation or lock and test the complete shell with reminders and enlarged text. No testing with staff, real identities or live screens.
- **Risk / Not evidenced.** Real reads and writes. Use [private access](../private-kitchen-access.md), [sessions](../device-sessions.md) and [venue boundaries](../venues.md). Before exposing a ladder, test refusals and pending posts with explicit retry, competing improvements, yesterday's score at midnight, the 04:00 unlock, handover, scope by venue, role and author and bounded queries on the emulator. A locally computed score alone cannot prove a fair result. Avoid rewards. Loading, empty, saving, saved, not sent and server failure are not applicable to the offline example data.

### Pictures of the revised preview

| Width | Implemented Home | Implemented Prep | Preview menu | A | B | C |
| --- | --- | --- | --- | --- | --- | --- |
| 390 | [Home](home-390.png) | [Prep](prep-390.png) | [Menu](menu-390.png) | [Pairs](pairs-390.png) | [Drop](burger-390.png) | [Raid](fridge-390.png) |
| 768 | [Home](home-768.png) | [Prep](prep-768.png) | [Menu](menu-768.png) | [Pairs](pairs-768.png) | [Drop](burger-768.png) | [Raid](fridge-768.png) |
| 1280 | [Home](home-1280.png) | [Prep](prep-1280.png) | [Menu](menu-1280.png) | [Pairs](pairs-1280.png) | [Drop](burger-1280.png) | [Raid](fridge-1280.png) |
| 1920 | [Home](home-1920.png) | [Prep](prep-1920.png) | [Menu](menu-1920.png) | [Pairs](pairs-1920.png) | [Drop](burger-1920.png) | [Raid](fridge-1920.png) |

[The finished stack](stack-390.png) · [A score on the ladder](ladder-390.png)
