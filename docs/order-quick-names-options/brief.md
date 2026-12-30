# Clean order names and quicker buttons on Orders: council study

30 December 2026. **Status: the mix is approved, without amounts or units (owner, 30 December 2026). Step 1, the buttons, is built. Step 2, the naming page, is built too: [Names staff see](../order-names.md) is the contract. The names are saved in their own record, not on the supplier item as drawn below, so older phones and a rollback are safe.**

The pictures below were drawn before that answer and still show amounts. The built sheet has none: staff say what is needed, the head chef decides how much.

The owner asked whether the order list should have quick buttons in clean language, made from the supplier list, so staff do not write everything by hand. They agreed that staff may see a clean name, unit and group for supplier items, and that only the head chef sets the names, and asked for the council and designs first.

[Round 1 packet](round-1-packet.md) · [Round 1 reviews](round-1-reviews.md) · [Round 2 packet, with the frame and designs](round-2-packet.md) · [Round 2 reviews](round-2-reviews.md)

## Recommendation

**Recommend the mix: A's sheet, with B's Low and Out after the add, and B's naming page.** Built in this order:

1. **The buttons first, with today's words.** No naming, no new saved field. It fixes the fault that was measured: on a phone, 2 of 10 usual buttons show today.
2. **Clean names.** The head chef names the 30 to 40 most ordered items on one page. Old spellings join the clean name, so one item is one button, and a tapped item finds its supplier row.
3. **The section screen panel (from C), only if the buttons are used.** The book already counts taps on them.

**Main downside:** clean names, the thing first asked for, wait for step 2 and cost the head chef a sitting. Until then two spellings are still two buttons. Low or Out is a second save.

![The mix on a phone](mix-phone.png)

![The mix on a section screen, and the naming page](mix-screens.png)

## Round 1: Build smaller, 5 of 5

Cut: **Browse items** (groups, then items). Opening groups is slower than three letters, unnamed items would look as if the kitchen does not stock them, and nobody could show that staff fail to find items by typing. Kept: the buttons where a thumb finds them, one name for each item, and a chef fixing a bad name from Orders.

**Not evidenced, said by all five or most:** how many requests a day are typed, and how many fail to match a supplier row.

**Who can set a name (the keeper's question).** Supplier saves need `isAdmin() || headWrite()`, and `headWrite()` is the head chef only (`firestore.rules`, line 1291). Sous chefs are already refused, so step 2 needs no rules change for that. Source review; to be proved on the emulator.

## Round 2: three designs

| ![A](A-phone.png) | ![B](B-phone.png) | ![C](C-phone.png) |
| --- | --- | --- |
| **A, same sheet, buttons first: 52 of 70** | **B, tap a row, urgency after: 43** | **C, on the Orders page: 43** |

[Section screens](screens.png). A was first for 6 of 7. The new starter put B first.

| | Today | A | B | C | The mix |
| --- | --- | --- | --- | --- | --- |
| Usual items whole on opening, 390 / 768 / 1920 | 2 / 10 / 10 | 10 / 10 / 10 | 5 / 5 / 5 | 0 until opened / 0 until opened / 10 | 10 / 10 / 10 |
| Taps, first usual item, then each after | 2 (and a swipe for 8 of 10 on a phone), 1 | 2, 1 | 2 (3 for items 6 to 10), 1 | 2, 1; section screen 1, 1 | 2, 1 |
| Taps, a typed known item, plus typing | 4 | 3 | 3 | 3 | 3 |
| Taps, a usual item that is Out now | 5 and typing | 3 | 3 | Not drawn | 3 |
| Request rows whole, 390 px | 8 of 8 | 8 | 8 | 7, or 3 open | 8 |
| Sheet height, 390 x 844 | 602 px | 760 px, scrolls | 663 px | Not measured empty | 690 px, no scroll |
| New page | | No | Naming | No | Naming (step 2) |
| New reads on a phone | | None if names sit in `summary/ordlearned` | Same | Same | Same |

Today is the implemented app. The rest are previews on the real page with made-up items. Taps are counted from the page, not timed.

### How they differ

A changes only where things sit. B changes the order of the task and uses rows. C moves the job out of the sheet and onto the page.

### The mix: what was taken

| From | Taken | Rejected, and why |
| --- | --- | --- |
| A | Wrapped buttons under the item box; matches in the same spot; a tap adds at once (Todoist: usual items easy to find) | How urgent below instant buttons: easy to set on nothing. The staff hint: it filled the sheet |
| B | Low and Out on the added line; the naming page (Things 3: extras when needed; Headspace: one name each) | Five rows and Show 5 more: fewer than tablets show today. Change name on every row: clutter |
| C | The section screen panel, later | The phone and tablet fold: costs a row and hides items. Naming only by spreadsheet: a desk job |

All three together from the start is two places to add from and two layouts to test, so C's part waits.

### The mix, piece by piece

- **A tapped button never moves.** It keeps its place and width and says "✓ on the list", or "not sent" until the server has it. Positions compared before and after a tap at 390, 768 and 1920 px: no button moved.
- **One place for Low and Out:** the added line, for tapped and typed items alike. Before anything is added the spot says how. Tapping a ticked button brings that item back to the line, so Lemons can still be marked out after Chips.
- **A refused Out says so:** "Out now not saved. Lemons is still on the list. Tap Out now to try again."
- **The unit changed:** the book asks how many. An old "6 L" never becomes 6 cartons.
- **Change name** is in the line's ··· menu for the head chef, and on the naming page for any item. The naming page needs a way in: a quiet line on Orders for the head chef is proposed, not drawn.
- **Where it goes:** all inside the existing Add request sheet, so no new pop-up on a service page. The naming page is new and needs the head chef's OK.

## Contract fit

| Check | Result |
| --- | --- |
| Surface, words, no new palette | Works, Preview: steel cover, quiet paper, orange only on Add |
| Contrast of the new pieces | Works, Preview: 6.2 to 1 or better; the duplicate name words 5.27 to 1. Light look only |
| Stable targets | Works, Preview. On a tablet or section screen a refused Out makes the centred sheet taller, which could move the buttons: reserve that room in the build |
| 44 px targets, sideways scroll | Works, Preview |
| No supplier catalogue on Orders (9 Nov 2026) | Works by plan: only names the head chef approved, never the catalogue |
| Saving, refused, no signal | Drawn, not run |
| Phone keyboard, large text, dark look, real name lengths, a busy day with functions and a cut-off | Not evidenced |

## Break-it findings

| Scenario | Evidence | Repair |
| --- | --- | --- |
| A second quick tap adds the wrong item because buttons moved | Movement seen in A and B's previews | Fixed in the mix drawing. Build test: two quick taps on one spot |
| Out now is lost, or sticks to the next item | Today's behaviour checked in source | One place for urgency, on the added line. Test two adds in a row, refused, offline, Undo |
| Two spellings stay as two buttons | Source review | Step 2: the names are applied on the phone as well as at night |
| One name at two suppliers is ordered twice | Risk, Not evidenced | Step 2: the head chef picks the usual supplier. **Open:** not drawn |
| Phones on older code show a supplier with names as unreadable | Source review (`cleanItem()`) | Step 2: the code that accepts names ships first, names later; a rollback must still accept them |
| A clean name is "corrected" by the spelling fix and misses its row | Source review | Step 2: tapped clean names skip it |

## Chef first, and what it records

- **Fix where you see it:** Change name on the line; the naming page for the rest. A changed name shows on this device at once and on the others next morning, and the page says so.
- **Plain words:** "Names staff see" and "Staff also write".
- **Records:** step 1 saves nothing new. Step 2 saves one name an item, seen on Orders and the supplier item. It replaces the extra spellings on the buttons, not in past orders.

## How the previews were made

From the repo root with a file server on 8777 and `CHROME` set: `node docs/order-quick-names-options/baseline.cjs`, `designs.cjs`, `mix.cjs`. `fixture.cjs` holds the made-up day. Numbers: `shots/baseline.json`, `preview/measurements.json`, `preview/mix-measurements.json`.
