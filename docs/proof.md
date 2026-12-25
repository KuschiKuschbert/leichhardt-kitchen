# Proof with pictures

Owner, 9 December 2026: "Prove to me every time we write code or make changes that what I wanted actually works, and show me pictures of how it works."

The rule is in `CLAUDE.md` (How changes ship, step 2). The steps are in `.claude/skills/prove-it/SKILL.md`. This note says what the tool does and why it is built this way.

## What it does

`cd tests && npm run prove -- <name>` runs `tests/proofs/<name>.proof.js` twice: on the old book (`origin/main`, or `--old <ref>`) and on the new one (this folder). Both run on the click-test stand-in for Firebase (`tests/fake/`), so the pictures show only the made-up kitchen (Sam, Ann and Bo). It writes:

- `tests/shots/proof/<name>/old/` and `new/`: a picture for each step, at 2 pixels per CSS pixel, and `result.json`.
- `tests/shots/proof/<name>/sheet.html` and `sheet.png`: one sheet with the asked line (`decided` in place of `asked` when nobody asked for it), the time in Queensland time, the two commits, a verdict line, each step's pictures side by side (Before, After), and a table of every check with PASS or FAIL on each side.

It exits 1 when a check fails on the new book.

The verdict line:

| Colour | Says | Means |
| --- | --- | --- |
| Green | Proved | Every check passes on the new book, and at least one fails on the old one |
| Amber | None fails on the old book | It works, but the proof does not show the change made the difference |
| Red | Not proved | A check fails on the new book |

## A proof file

```js
module.exports = {
  title: 'Sam adds a Prep line on a phone',
  asked: 'A cook can add a line to Prep from the Prep tab and sees it on the list straight away.',
  async run(P) {
    const { L, b } = P;
    const p = await L.open(b, '#/prep', { who: 'sam', wait: 1600 });
    await P.step('Sam opens Prep on a 390 px phone', p);
    await P.step('Sam taps Add a line', p, () => p.click('[data-p="write"]'));
    await P.check('The sheet opens with the cursor in the box', () => p.evaluate(() => document.activeElement.id === 'p-text'));
    await p.context().close();
  }
};
```

`P.step(caption, page, fn, { full, el })` runs `fn`, then takes a picture of the screen (`full`: the whole page; `el`: one element). An error in a step is written under its picture and the proof goes on, because on the old book the missing button is the point. `P.check(text, fn)` and `P.ok(cond, text)` record a check; use the same words on both sides. The whole of `tests/lib.js` is `P.L`. The example: `tests/proofs/prep-add-line.proof.js`.

## Why this way

- **Checks prove, pictures show.** A picture can look right and be wrong. Every sheet carries the checks, and the run fails on a failed check.
- **Before and after.** The owner asked for proof that what they wanted works now. A check that also passes on the old book proves nothing about the change, so the sheet says so in amber.
- **The old book is a plain copy.** `git archive` of the old commit into a temporary folder, served on port 8782 (the new book on 8781, away from the Click tests' 8777). No worktree is made, so `scripts/pre-merge.sh` lists none, and the copy is removed after.
- **Never real data.** The repo and its pull requests are public. The stand-in has no PIN, staff names or prices. Pictures of the live site are not used.
- **Pictures are not committed.** `tests/shots/` is ignored by git. The sheet goes to the owner in the session (a file card in the Claude app). The proof file is committed, so the same proof can be run again.
- **Sharp pictures, unchanged tests.** `L.open` takes `scale`, or `LK_SCALE` from the environment, for pixels per CSS pixel. It is 1 unless set, so no click test changed; `npm run prove` sets 2.
- **Runs here.** In a cloud session with no Google Chrome, `tests/prove.js` uses Playwright's headless shell in `/opt/pw-browsers` by itself.

## Files

`tests/prove.js` (the runner and the sheet), `tests/proofs/*.proof.js` (one per change; not run by the Click tests), `tests/lib.js` (`scale` in `L.open`), `tests/package.json` (`npm run prove`), `.claude/skills/prove-it/SKILL.md`, `.github/pull_request_template.md` (Proof), `AGENTS.md`.
