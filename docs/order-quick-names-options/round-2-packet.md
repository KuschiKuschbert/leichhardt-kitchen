# Clean order names: round 2 packet

For the seven scorers, with the [round 1 packet](round-1-packet.md) (today's page and measurements) and the current contracts. Previews only: the real Orders page from `b90a928` in the click-test stand-in, changed in the browser by `designs.cjs`. Buttons in the pictures do nothing. Ann (staff), or Sam for the chef pictures, touch, the book's fonts, default text size, made-up items.

## Round 1

Build smaller, 5 of 5. Browse items is cut. What stays: usual items easy to reach on a phone; one clean name per item with old spellings joined to it; names set by the head chef only (the rules' `headWrite()` already refuses sous chefs on supplier items), the 30 to 40 most ordered first; free typing always; a chef fixes a bad name from Orders.

## The design frame (a fresh UI and UX designer, before drawing; as given, layout tidied)

1. **Must stay visible, 390 px, busiest day:** the open requests with amount and Out or Low (8 of 8 today), and Add request. A function strip or due cut-off on top: Not evidenced.
2. **Loudness:** Out stays loudest on the list: missing it costs a dish. Add request keeps its orange. Usual items, matches and Change name stay quiet. No New name badges.
3. **Devices:** phone, usual items above the keyboard, no sideways swipe. Kitchen tablet, same flow, all 10 showing. Section screen, the empty space right of the list could hold usual items; names and amounts must read from the bench (distance Not evidenced). Laptop, room for naming many items.
4. **Placements.** Usual items: in the sheet first, wrapped (no rows lost; 2 taps, then 1 each; pushes the typing box down); on the page inline (1 tap, costs phone rows, risks stray adds); on the page in a closed fold (one line; 2 taps). Typed matches: directly under the item box replacing usual items (one list, above the keyboard), or full-width rows (long names fit, fewer show); a tap must do the same as a usual item, or say it only fills the box. Amount, unit, How urgent: always open below (tall sheet); after an item is picked (controls move); or on the added line (fastest, but Out is easily forgotten). If the unit changed, show no amount and ask. Change name, head chef only: in the line's ··· menu (quiet, misses names not on today's list); inline beside a match (fixed where seen, crowds the sheet); a small new sheet (new pop-up, needs the head chef's OK). First 30 to 40 names: on each supplier item (scattered); own page, most ordered first (one sitting, needs a way in); the existing spreadsheet (quick in bulk, joining spellings is harder).
5. **Fiftieth use:** buttons changing order daily so thumbs hit the wrong one; usual items already on the list still taking a button; a renamed item showing its old name until morning, so the chef changes it twice; Close and the hint filling the phone sheet every time. Keyboard cover and real name lengths: Not evidenced.

## The three designs

**The same in all three:** clean names; one button per item; a tap on a usual item or a typed match adds it with its usual amount and Undo (today a typed match only fills the box); an item whose unit changed asks how many; an item already on the list says so and cannot be tapped; button order holds for the day; free typing and Add as today; nothing new pops up; one daily summary read.

- **A, same sheet, buttons first.** Add request opens as today. The usual buttons move up under the item box and wrap. Typing swaps them for matches in the same spot. Unit and How urgent stay open below. The added line shows above the buttons. Change name is in the line's ··· on the list. Naming is on each supplier item.
- **B, tap a row.** Add request opens to five full-width rows, each with an Add, and Show 5 more. Unit and How urgent are gone from the start; the added line offers Running low, Out now, Change amount and Undo. The head chef sees Change name on every row. Naming is its own page, most ordered first, with a one-tap suggested name.
- **C, on the page.** Usual items are on the Orders page: a closed one-line fold above the list on a phone and tablet, always open at the right of the list on a section screen, with bigger buttons. Add request is for typing only. Change name is in the line's ···. Naming is in the existing supplier spreadsheet.

Pictures: `A-phone.png`, `B-phone.png`, `C-phone.png`, `screens.png`, and each one full size in `preview/<design>-<width>-<state>.png` (states add, typed, added, name, list, open, setup). Today: `shots/`.

| | Today | A | B | C |
| --- | --- | --- | --- | --- |
| Taps, first usual item, phone | 2 (plus a swipe for 8 of 10) | 2 | 2 (3 for items 6 to 10) | 2 |
| Taps, each usual item after it | 1 | 1 | 1 | 1 |
| Taps, usual item, section screen | 2 | 2 | 2 | **1** |
| Taps, a typed known item, plus typing | 4 | 3 | 3 | 3 |
| Taps, a usual item that is Out now | Not possible in one go: the button ignores How urgent (`addOrder()`), so typing is needed | 3 if the button is made to respect it (choose Out now, tap) | 3 (Out now on the added line) | Not drawn |
| Usual items whole on opening, 390 / 768 / 1920 | 2 / 10 / 10 of 10 | 10 / 10 / 10 | 5 / 5 / 5 | 0 closed, 10 open / 0 closed, 10 open / 10 |
| Request rows whole on the list, 390 / 768 / 1920 | 8 / 8 / 8 | 8 / 8 / 8 | 8 / 8 / 8 | 7 (3 open) / 8 / 8 |
| Add request sheet height, 390 | 602 px | 760 px, its limit, so Close needs a scroll (× stays) | 663 px | Not measured empty |
| First usual button below the sheet's top, 390 | 415 px or so, last thing in it | 240 px | 242 px | on the page |
| Smallest tap target | 44 px | 44 px | 44 px | 44 px, 56 px on a section screen |
| Navigation levels to a usual item | 2 | 2 | 2 | 1 (section screen), 1 with a fold (phone) |
| New page | | No | Yes, naming, chef only | No |
| Build size, reasoned not measured | | 2 to 3 pull requests | 3 to 4 | 3 |

Rows on the list for A and B are today's page, unchanged by those designs.

**How they differ:** A changes placement only. B changes the task order (add, then say how urgent) and uses rows in place of buttons. C changes where the job happens (page, not sheet) and shows more on a wide screen.

**Not drawn or tested in any design:** a failed or unsent add, no names set yet, the names record missing or old, a real phone keyboard, large text, contrast, real name lengths, a day with a functions strip and a cut-off due.

## Leading Break-it findings from round 1 (none run)

| Risk | Repair all three designs assume |
| --- | --- |
| Two spellings stay as two buttons, because the phone builds usual items from raw order text | The nightly job joins the old spellings to the clean name before the phone gets the list |
| One name at two suppliers shows the request on both supplier pages, and could be ordered twice | The head chef picks one usual supplier for a name |
| An old "6 L" becomes 6 cartons | No amount shown when the unit changed; the book asks |
| Phones on older code show a supplier with names as unreadable | Code that accepts names ships first; names are saved later; a rollback must still accept them |
| A failed or two-day-old names record looks like "no items" | Keep the last good copy; free typing always works |
