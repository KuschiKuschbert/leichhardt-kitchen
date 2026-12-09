# Working on the Leichhardt Kitchen Book

At the start of every task in this repository, read [CLAUDE.md](./CLAUDE.md) in full and follow its applicable instructions before making changes. This applies when working in subfolders and worktrees too. Read the notes and skills that `CLAUDE.md` requires for the task, and resolve its paths from the root of the current checkout or worktree.

Keep shared working rules in `CLAUDE.md`. This file is the entry point for Codex, Antigravity and any other agent, and only says what differs for an agent that is not Claude Code.

Claude Code does these by itself. Do them by hand:

- **Start in step with GitHub.** Run `sh scripts/sync-on-start.sh` from the repository root (Claude's session start hook). Then `git fetch origin main` and make a worktree on a new branch, never on `main`. Claude's hook (`scripts/guard-main.mjs`) refuses work on `main`; nothing stops you, so check.
- **Branch names.** `feat/`, `fix/`, `docs/`, `ci/` or `ux/` plus a short name, or `codex/` plus a short name for Codex. One theme per branch.
- **The service council.** Claude loads `.claude/skills/` by itself. When `CLAUDE.md` says to run the council, read `.claude/skills/service-council/SKILL.md` and `.claude/skills/service-council/reviewers.md`.
- **Proof with pictures.** After every change to what the book does or shows, read `.claude/skills/prove-it/SKILL.md`, write the proof file, run `cd tests && npm run prove -- <name>` and give the owner the sheet's path and its verdict line.
- **Pull requests.** Fill in every heading of `.github/pull_request_template.md`, starting with Why, and the `Verdict:` line. Use the book's writing style: no em dashes, Australian English, short sentences.
- **Review before ready.** When `scripts/pre-merge.sh` asks for `/code-review medium` (a Claude Code command), keep the pull request as a draft and say in it that the review is still to do, so the owner can run it.
- **Settings.** `.claude/settings.json` (the model, the advisor and the hooks) belongs to Claude Code. Do not change it for another tool.
