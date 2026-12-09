---
name: prove-it
description: Prove to the owner that a change to the Kitchen Book does what they asked, with pictures. Use after every change to what the book does or shows (anything outside docs/, tests/, .github/, .claude/ and Markdown), before saying it is done, before marking a pull request ready, and whenever the owner asks to see that something works. Walks the request in the book on the click-test stand-in, on the old book and the new one, and sends one proof sheet of pictures and checks. Not for notes, CI or tests-only changes.
---

# Prove it

Owner, 9 December 2026: "Prove to me every time we write code or make changes that what I wanted actually works, and show me pictures of how it works." The detail and the reasons: `docs/proof.md`.

## When

| The change | The proof |
| --- | --- |
| Anything people see or tap: a page, a sheet, a button, words, a layout, a fix on screen | A proof file, run on the old and the new book, with a picture for each step. The sheet sent to the owner. |
| Behaviour with nothing new to see (a save, a read, a timer, a helper like `js/amounts.js`) | The same, with checks for the behaviour and a picture of the screen where the result shows. If it shows nowhere, a picture of where it would and the check's PASS. |
| `firestore.rules` | The emulator run (`tests/rules`) as text in the reply and the pull request. No picture. Plus a proof for any screen that changed with it. |
| Notes, CI, tests only, tooling | None. Say "No proof: nothing in the book changed". |

The proof is the last step before you say a change is done. A proof that was not run is not a proof: never describe pictures you did not make.

## How

1. **Write the steps the owner asked for, in their words.** One line in `asked`, then the steps a cook or chef takes. Use the made-up kitchen only (Sam, Ann and Bo in `tests/fake/`). Never the live book's data, staff names, PINs, prices or anything from AVC Live: the repo and the pull requests are public.
2. **Write `tests/proofs/<short-name>.proof.js`.** Copy `tests/proofs/prep-add-line.proof.js`. Each `P.step(caption, page, fn)` does one thing and takes a picture; each `P.check(text, fn)` proves one thing the owner asked for, in plain words. Checks prove, pictures show: every picture worth showing has a check beside it.
3. **Open the widths the change is used at** (`docs/device-coverage.md`): 390 x 844 for every service page, plus 768 x 1024 and 1920 x 1080 when the change is about the tablet or a section screen, 1280 for admin and laptop pages. One `L.open` per width, its own steps.
4. **Run it:** `cd tests && npm install && npm run prove -- <short-name>`. It serves `origin/main` and this folder side by side, walks both, and writes `tests/shots/proof/<short-name>/sheet.png`. Run `git fetch origin main` first. A new page with nothing to compare: `--new-only`. Exit 1 means a check failed on the new book: fix the book, not the check.
5. **Read the sheet yourself first** (Read the PNG, or a crop of it). Look for what the checks missed: a hover lighting the wrong tab, the line scrolled out of view, a sheet covering the thing you meant to show, a cut-off word. Fix and run again.
6. **Send it:** `SendUserFile` with the sheet, `display: 'render'`, and a caption that says the verdict line in plain words. Codex or another agent with no file card: give the path and the verdict line.
7. **In the pull request:** fill in the Proof section of `.github/pull_request_template.md`: what was asked, each check with Before and After, the command, and "Pictures sent to the owner in the session". Never commit the pictures (`tests/shots/` is ignored for that reason). Commit the proof file, so anyone can run it again.
8. **Keep the checks.** A check that holds a promise to the team also goes in the matching `*.test.js`, so the Click tests keep it (CLAUDE.md, How changes ship, step 2). The proof file shows it once; the test keeps it true.

## What counts as proved

The sheet's coloured line says it:

- **Green, "Proved":** every check passes on the new book and at least one fails on the old one. This is the one the owner asked for: it shows the change made the difference.
- **Amber, "none fails on the old book":** it works, but the old book did it too. Fine for a check that nothing broke; for a fix it means the proof does not test the fix. Add the check that fails on the old code (CLAUDE.md: "Prove the fix fails first").
- **Red, "Not proved":** a check fails on the new book. Not done. Say so plainly if you stop there.

## Rules

- Australian English, no em dashes, plain short sentences, in the steps, the checks and the caption. Times are Queensland time.
- A proof is not a click test run: the Click tests still run as usual. The proof is what the owner looks at.
- Keep it cheap: one proof file per pull request, a few steps per width. Run it once when the work is finished, and again only after a fix.
- Pictures of the live site are not proof here: it holds real data. Live checks stay with the Live click tests workflow.
