# Depth levels across the book (2 December 2026)

The head chef asked whether the flat look had been improved "across the board and all pages". Two earlier rounds had covered how taps feel and move ([felt taps](../felt-taps-options/brief.md)). This round was about static depth: shadows, edges, surfaces and layering, how the screens look when nothing moves.

## The audit

The baseline was 216 screenshots of every page at 390, 768, 1280 and 1920 px (touch and mouse), from the book's own page tests with made-up data. Three independent reviewers each read one part of the book against the contract "rich, calm and simple, with depth used sparingly, never flat and never loud":
- Home, recipes, the editor and drawing studio, Guides and Settings;
- the service pages;
- the admin and chef panels.

This is their analysis of screenshots and source, not staff research.

Main findings:
- **No shared shadow style.** The book had six paper shadows (2 to 6 px, opacity .08 to .18) and five soft pop-up shadows for the same kinds of thing.
- **One pop-up shadow cast the wrong way.** The loudest one, `0 20px 90px`, cast downward from bottom sheets.
- **Four pages went flat on a laptop.** Orders, Wastage, Transfers and Minutes lost their notebook paper from 900 px wide: a rule meant for Prep's two-page spread caught them, leaving square grey boxes.
- **Prep stood alone.** It was the only notebook on a soft blurred float; the others used hard paper.
- **Boxes in boxes.** A guide's steps sat in a framed box inside a raised card, which on a phone wrapped steps onto two lines. The Drinks run had a box inside its notebook.
- **The admin panel is nearly all flat.** Its work area is a faint patch, and its stat tiles had two different edges.
- **The top bar's ledge was the loudest shadow on every page.**

All three reviewers proposed the same three levels.

## Chosen (head chef, 2 December 2026)

The before and after was shown on the real pages (private artifact "Depth levels").

| Question | Choice |
| --- | --- |
| Prep's spread | Match the other notebooks (hard paper, one sheet including the spine) |
| Paper shadow | 4 px, calmer |
| Top bar | A quieter ledge |
| Admin work area | No border: "fewer boxes" (22 Oct 2026) stands |
| The Add bar on a phone | A soft edge over the list (the one docked bar with depth) |
| Shipping | Council check, then build |

## The levels

| Level | Token | Value | Used on |
| --- | --- | --- | --- |
| Flat | (none) | rules and space | rows, inputs, chips, tabs, the tab bar, Save docks, tables, the admin work area, rows inside a card |
| Raised paper | `--lift-raised` | `0 4px 0 rgb(28 29 31 / .12)` | notebooks, cards that are the work, stat tiles |
| Floating | `--lift-float` | `0 12px 32px rgb(28 29 31 / .22)` | sheets, pop-ups, menus, pickers, slips, tips |
| Floating, from the bottom | `--lift-float-up` | `0 -8px 24px rgb(28 29 31 / .2)` | a sheet that rises from the bottom on a phone |
| The Add bar | `--lift-dock` | `0 -6px 12px -6px rgb(28 29 31 / .18)` | the Add bar over the list on a phone |

Attention stays the inset 4 px edge, never a lift. On paper (print) every level is none. The full list of selectors is in [design patterns](../design-patterns.md#the-look).

## Try to break it (the Skeptic and the Keeper)

The first build appended an override block at the end of the stylesheet. Both reviewers broke it:
- **Shadows the wrong way.** The chef hat menu and the shared modal frame on a phone, and a ping on a laptop, cast their shadow the wrong way.
- **A box inside a box.** Drinks got one inside its notebook.
- **Too many lifts.** About 27 plain cards lifted at once.
- **An off card changed depth.** A function handover that went off kept the old shadow.
- **Inbox rows lifted.** The admin Inbox rows lifted like tiles.
- **Prep's spread broke up.** It no longer lifted as one sheet, and lost its gutter shading.
- **Lost in high contrast.** The red edge on urgent mail would have disappeared.
- **Against two decisions.** The admin border went against "fewer boxes", and the Add bar edge against flat docks.

Repairs:
- **Folded in.** The levels are folded into each rule where it is declared, and nothing is appended.
- **Left flat.** Plain cards stay flat.
- **Prep's spread lifts as one sheet.** Its filter is the paper shadow, and the gutters are kept.
- **Bottom sheets cast upward.** Each is set per width.
- **The urgent mail edge stays a border.**
- **The two departures went to the head chef.** No admin border; the Add bar edge was allowed.

`tests/depth-levels.test.js`:
- fails on any new literal outer shadow in the book's stylesheets (16 small named exceptions: pins, spines, a knob, the hover lift, the docket);
- checks in a browser that the Orders page is raised paper at 390 and 1280, and that the chef hat menu casts its shadow up on a phone and down on a laptop. That check fails on the old code.

## Code review (2 December 2026)

`/code-review medium` found:
- **Two cards out of step with their neighbours.** A function handover on Home sat flat beside raised cards, and an overdue transfer card dropped flat. Both now keep their attention edge and the paper lift.
- **The pinned functions strip** had been given the loud floating shadow. It stays flat: bars are flat.
- **Prep's spread** used the token's value instead of the token, so it would have printed with a shadow. It now uses the token.
- **The admin Inbox rows** keep their work-colour stripe.
- **The recipe title** keeps its paper background (out of scope here).
- **A guide's steps** get a 2 px rule above them, so they stand apart from the page pictures.
- **The baseline tag** is not on GitHub: see Baseline and rollback.

## Not changed

Motion and taps (earlier rounds), colours, the recipe title's paper, the pinned functions strip (flat), the notebook style, the admin panel's unboxed blocks, plain cards (`.p-card`), recipe cards, the Pass, Settings rows, and the seasonal, April Fools and Your season looks (each its own occasion).

## Baseline and rollback

- **The baseline screenshots** are in `tests/shots-baseline/` (ignored by git) on the branch. A git tag `depth-baseline-2026-12-02` was asked for, but this session could not push tags. Tag the merge's parent from a computer if wanted.
- **Rollback:** revert the pull request.
