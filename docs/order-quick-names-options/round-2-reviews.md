# Clean order names: round 2 reviews

30 December 2026. Seven fresh Opus agents, the same [packet](round-2-packet.md) each, working separately. Role-based analysis, not research with staff. Scores out of 10. The reviews are shortened to their points; scores, order and recommendations are as given.

| Reviewer | A | B | C | Recommends |
| --- | --- | --- | --- | --- |
| Cook mid-service | 7 | 6 | 7 | A's sheet, B's Out now after the add, C's panel on section screens second |
| Head chef | 8 | 6 | 7 | A's layout first with today's words, then names with B's page, then C's panel if the buttons are used |
| Skeptic | 7 | 5 | 5 | A with B's added line; buttons first, then names for the 30 to 40 most ordered; hold C's panel |
| New starter | 6 | 8 | 5 | B with ten items from 768 px, items staying in place |
| Keeper of the book | 8 | 6 | 5 | A with B's naming page; defer C's panel; rejected urgency after the add |
| Kitchen screen designer | 8 | 6 | 7 | A with fixed button positions and B's urgency, then C's panel |
| UI and UX designer | 8 | 6 | 7 | A with fixed button positions and B's added line, then C's panel |
| **Total of 70** | **52** | **43** | **43** | A ranked first by 6 of 7 |

All seven said the designs differ structurally (the screen designer called A mainly today's sheet rearranged).

## What they found

- **Buttons move after a tap, in A and B** (cook, screen designer, UX designer, skeptic, new starter). The added item leaves and the added line pushes in, so a second quick tap can hit the wrong item. The screen designer measured the first button dropping 84 px in A and 161 px in B. Seen in the previews; a wrong add is Not evidenced.
- **A's How urgent sits below buttons that add at once** (new starter): "I would tap Lemons, then Out now, and think Lemons was marked Out."
- **Out now can be lost or stick** (skeptic, keeper, source review): `addOrder()` saves no urgency for a usual item and leaves the choice set.
- **B shows five items where tablets and section screens show ten today** (cook, skeptic, screen designer, UX designer, head chef). Change name on every row is clutter.
- **C's fold costs a phone row** (8 to 7, 3 when open), and the tablet hides what it shows today.
- **Two items with one name match nothing** (skeptic, source review): the naming page must refuse a duplicate.
- **"Rump, 250 g 1 box" reads as two amounts** (new starter). "Also found by" should be "Staff also write" (head chef).
- **The nightly join is not enough** (keeper, source review): `oRegsHTML()` builds buttons on the phone from raw 14-day history, so the phone applies the names there too, in "already on the list" and in amounts. Tapped clean names skip the spelling fix. Names can live inside `summary/ordlearned`, so there is no extra phone read; if that record is stale, keep the last good names.

## Follow-up on the combined preview

The three reviewers with the most objections looked at the first mix drawing (the added line below the buttons, a tick on the button even when not sent).

- **New starter: Yes with changes.** All ten show, buttons stay put, Low or Out names its item. Wants no tick until the line is sent ("Not sent" until then); asks how to mark Lemons Out after tapping Chips; a failed Out is not drawn.
- **Skeptic: Yes with changes.** Moving buttons and a sticking Out are repaired by the design. Wants the added line directly under the Amount box, above the buttons, because the phone keyboard probably stays up after a typed add and would cover it. The naming page still offered "Use Chips" beside the refusal.
- **Keeper: Yes with changes.** Urgency after the add can be made safe: the rules already let anyone with Add update a line, and `supd()` goes through `W()`, so it can wait as Not sent. It needs its own refused message ("Lemons is on the list. Out now not saved."), the urgency dropped with a refused add, an emulator check for the update, and Low and Out in the line's ··· menu too.

The lead then changed the drawing on every point above except the ··· menu, which goes in the build. **The changed drawing has not been reviewed again.**
