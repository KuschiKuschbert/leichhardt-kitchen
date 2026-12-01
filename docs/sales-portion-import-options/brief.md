# Import the protein order workbook's Portion Map into Sales links

1 December 2026. **The head chef chose the recommendation (B, opened from Sales links and from the weekly line) and added a first-import setup. Built.** Role-based analysis by fresh reviewers given the same evidence packet, not research with staff.

## The problem

The head chef imported the week's sales into Supplier order, and nothing changed on the order sheet. Suggestions only show for linked products, and **Sales links (103)** had 103 products to link or ignore, each through a seven-field form. The head chef already keeps every portion in a workbook, "Leichhardt Weekly Protein Order". Its **Portion Map** gives each sales product its order item and quantity per sale in that item's unit (or Ignore). **Order Settings** gives each order item's unit, pack size and yield. In the head chef's workbook: 87 rows, 47 mapping 45 products to 21 order items, 40 Ignores, two partial platters and four fish meals still "to confirm". The weekly import already reads this same workbook (its Sales Import sheet gave the 103 products).

Checked by the lead on the head chef's workbook: the needed Portion Map and Order Settings cells are typed values; formulas sit only in other columns and in blank rows after the data; every yield is 100 %.

## Round 1: should we build it?

**Verdict: Build smaller, 4 of 5** (the cook said Build).

| Reviewer | Verdict | Main point |
| --- | --- | --- |
| Cook | Build | Nothing reaches the line; one Save repeats any unit slip 45 times, so show worked results |
| Head chef | Build smaller | Do not race Wednesday; a wrong order is worse than none; drop "remember the choices" |
| Skeptic | Build smaller | Clears fewer than 103; bulk Ignore is cheap; storing matches needs a rules change |
| New starter | Build smaller | Easier than 85 forms; one thing has four names; leave unclear rows for review in words |
| Keeper | Build smaller | Reuse the reader, validation and the one save; keep nothing new; links are born paused without units |

Conditions carried into every design: **units first** (an order item whose catalogue item has no order unit, or an each item bought by the carton without a count, is refused with the reason; the catalogue is never written); **keep nothing new** (a re-import offers the catalogue item confirmed links already use; no rules change); **worked results with both names and both numbers**; **only clean rows** (partial recipes, "to confirm" items and unmatched names left for review, the reason in words); **a different current link is kept unless the chef chooses**; one revision-checked Save whose message counts linked, ignored and left for review.

## Design frame

A fresh UX designer: the phone needs the file name and "nothing saved", each order item over its catalogue name with both units and the check in words, counts first, and Save with its counts. The one loud thing is the amber count of items failing the unit check (missing it pauses links or orders schnitzel in pieces, not cartons of 30). Three slots: inline in Sales links, its own page with steps, or inside the weekly Import sales report with sheets (sheets need the head chef's OK). The fiftieth use: the same platters, fish and unmapped products come back every import, so lead with what changed.

## Round 2: three designs

Drawn over the implemented app on main with synthetic TEST data. Interactions not built.

| | A Inline in Sales links | B Its own page, three steps | C Inside the weekly import |
| --- | --- | --- | --- |
| Where | Replaces the Sales links list | A page: Choose, Match, Check and save | The report check, two sheets |
| Save | End of a 5,734 px page at 390 px | In the dock, in view at 390 and 1280 px | Under the summary card, half under the order dock at 390 px |
| Match rows in view, 390 / 1280 px | 1 / 6 | 2 / 6 | 2 / 7 (in a sheet) |
| Weekly use | Import the map when it changes | Same | Every weekly import also rewrites the links |

| Reviewer | Ranking |
| --- | --- |
| Cook | B > A > C |
| Head chef | B > A > C |
| Skeptic | B > A > C |
| New starter | B > A > C |
| Keeper | A > C > B |
| Screen designer | B > C > A |
| UX designer | B > C > A |

Three points for first, two for second, one for third: **B 19, A 13, C 10.** B first with six of seven. The keeper put B last: a new address in a startup file, and steps lost on a reload.

**Why not C:** rewriting the links with every weekly Save would quietly re-confirm a link the book had paused after a catalogue change, so a wrong plan reaches the order sheet; one map fault would stop the Sunday report; two sheets need the OK, and the 1280 px sheet is not the centred modal the contract asks for. **Why not A:** at 390 px one match row shows and Save is never in view, while the dock offers Review order, the wrong next step.

### Mix

All seven rejected blending all three: two ways to write the same links, two Saves, sheets. Five of seven proposed the same two-way mix themselves: **B, opened from a quiet button in Sales links (A), and from one quiet line after the weekly report saves, shown only when the same file's Portion Map differs from the confirmed links (C's detection only)**. The keeper's own mix was A plus C's reader. The combined preview below is the lead's drawing of that mix; its parts were each reviewed, the whole was not re-scored.

Previews: [A](previews/A-match-390.png), [B check](previews/B-check-390.png), [C sheet](previews/C-sheet-390.png), and the recommended mix: [match](previews/R-match-390.png), [check](previews/R-check-390.png), [the weekly line](previews/R-line-390.png).

## Recommendation

**Recommend B's page, opened from a quiet Import portion map button in Sales links and from one quiet line after the weekly report saves.** The page lives at `#/suppliers/upload/portion`, next to the existing sales and catalogue uploads (one word added to the router). With the round 2 repairs:

1. Match: the items needing attention come first, with the reason in words and, where needed, a "pieces in one carton" box (the workbook's pack size as a hint, empty until typed). Matched items are folded.
2. Check: products whose link differs from the book come first, with both numbers, **Keep** by default and **Use** the map's. Then those left for review, then a total per order item with its products under it, then the Ignores counted.
3. Save in the dock carries every count; it is guarded against a double tap. The message: "Saved 21:52. 12 linked, 5 ignored, 3 left in Needs review."
4. At Save the links are merged against the freshly read document and the catalogue is checked again; a clash asks for a reload and keeps the choices.
5. Nothing is stored beyond the links. A reload or the daily lock returns to Choose, and a handover clears it.
6. The report and the links keep separate Saves.

**Main downside:** the most new code of the three, and on a re-import the head chef chooses the file a second time unless the weekly line opens it.

**Before it is useful:** set the order and par units on the meat items in Manage catalogue. Until then the import refuses them, as it should. For Wednesday's 13:00 order the workbook's Weekly Order still works.

## Chosen and built

The head chef: "yes", then "when first imported setup a wizard to link items to meals because multiple dishes can have similar items".

**Quick check on the setup** (a refinement inside the chosen page, so the lead's quick check, no new council). **Verdict: Build.** On the first import only, the Match step becomes **Set up**: one order item per screen, its catalogue item (matched by name, never guessed), whether the units agree, every dish in the map that uses it with its amount and last week's sales, and dishes from the week's sales that are not in the map but share a word, offered unticked with an amount to enter. Taps: about one Next per order item (21 for the head chef's workbook) against about 6 for the list, worth it because the first import is when a shared item (one schnitzel for seven dishes) and an each-by-the-case count are set, and a slip there repeats every week. Later imports skip it and open on what needs attention, with **Go through them one by one** to walk it again. Where it goes: inline on the import page, no sheet. Loudest thing: still the one amber attention count. The step name is plain text, not chips (screen designer).

Built as `js/supplier-portion.js` (lazy, loaded when a head chef opens the import), reading with `portionMap()` in `js/supplier-sales-report.js` and planning with `portionSuggestions()` and `planPortionMap()` in `js/supplier-sales-core.js`. The page is a focused task in Supplier order at `#/suppliers/upload/portion`. All six round 2 repairs are in: attention first and the rest folded; changes first with both numbers, Keep by default; Save in the dock with every count, refused while saving; the plan worked out again from the current catalogue and links at Save, a clash refused with the choices kept; nothing stored beyond the links, cleared on a handover; separate Saves for the report and the links.

**Implemented app** (synthetic sheet and workbook, head chef, system fonts): no sideways scroll at 390, 768 and 1280 px; Back and the action in the dock at 390 px; the first import walked 11 order items, asked for pieces per carton, added a dish from the week's sales, and saved 13 links and 5 ignores in one write with 3 left for review. Screens: [choose](previews/built-choose-390.png), [setup](previews/built-setup-390.png), [saved](previews/built-saved-390.png).

Browser checks, `tests/supplier-portion.test.js` (36): matching by name and never guessing; units first; the count per case with the workbook only as a hint; to-confirm items; partial recipes; the dish added during setup; counts, totals and the Save label; one write, no order recorded, the report unchanged; a re-import taking matches and counts from the links, changes first with Keep by default; a second writer refused, then saved after Load the latest; the weekly line after a report save from the same workbook, opening the import with the file; the address; a sous chef sees no import. A formula row after the data is skipped.

## Break-it findings

| Scenario | Evidence | Disposition |
| --- | --- | --- |
| A portion changes in the workbook; the old link looks hand-typed and is kept, or a replace wipes a hand fix | Risk, read from the code (a link holds only a name and parts) | Different rows first, both numbers, Keep by default, counted in the Save label |
| Units set after the import pause every imported link | Source review (catalogueKey) | Units first: the match step refuses an item with no order unit |
| A second writer or the daily lock during an import | Risk | Merge at Save against the fresh read; re-check the catalogue at Save; clear on handover |
| A weekly Save rewrites links and re-confirms a paused one (C) | Risk | C's joint Save rejected |
| Yield under 100 % ignored, so every order is short | Not in this workbook (all 100 %) | The import refuses an order item with a yield under 100 % |

## Contract fit

No rules change, no new read, no listener, no sheet or pop-up. The links stay in the private sales document, written by the head chef or verified admin with the existing revision check. The new address joins the existing supplier upload routes. Section screens are not affected.
