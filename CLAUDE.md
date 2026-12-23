# Dash Bank

Banking demo: Next.js, Appwrite, Plaid and Dwolla, sandbox only. Work is split into sessions in `docs/PLAN.md`; read the session's section and only the research files it lists.

## Commands
- `npm run check`: typecheck, lint, test, build. Must pass before a PR.
- `npm run env:check`: which env vars are set (names only).
- `npm run secrets:check`: scan tracked files for secrets.
- `node scripts/progress.mjs`: rebuild `docs/progress.html` after a status change.

## Secrets (the repo is public)
- Never commit `.env*` except `.env.example`. No `git add -f`, no `--no-verify`.
- Never open, print or edit `.env`. Use `npm run env:check`.
- Never `git add .` or `-A`. Stage named files and review `git diff --cached`.
- No keys, tokens, real names, TFNs or SSNs in code, fixtures, logs, screenshots or PRs.
- If a secret is pushed: rotate first, then clean up.

## Git
- One session = one branch from fresh `main` = one PR. Small imperative commits.
- Never push to or merge into `main`; the owner reviews and squash-merges.
- The PR also updates the status in `docs/PLAN.md` (`todo`, `in progress`, `in review`, `done`).
- Missing human step: say so and stop. Don't fake it.

## Code
- The name is Dash Bank. Never reintroduce "Horizon" or "jsm".
- Server actions take the user from the session and check ownership. Never trust a user ID, bank ID or funding URL from the browser.
- Plaid tokens, Dwolla URLs and full DB rows never reach client components. Return small DTOs.
- Actions return `{ ok: true, data } | { ok: false, error }`, and the UI shows the error.
- Validate on the server with the same zod schema as the form.
- Check installed types or current docs before using an SDK; don't paste tutorial code.
