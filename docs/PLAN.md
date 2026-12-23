# Dash Bank: dev plan

Written 2026-12-23. Start a session with: **"Implement S01 from docs/PLAN.md"**.

- Human steps (H1-H5), click by click: [HUMAN_SETUP.md](HUMAN_SETUP.md)
- Findings behind this plan: [research/](research/) (index at the bottom)

## 1. Status board

Owner: 🤖 = Claude alone. 👤 = you only. 🤝 = Claude builds, you do a named step.
Token figures are planning estimates, not measurements.

| ID | What | Owner | Needs | Branch | Est. tokens | Status |
|---|---|---|---|---|---|---|
| S01 | Baseline: save WIP, secret guards, CI, green build | 🤖 | - | `chore/baseline` | 100k | done |
| H1 | GitHub protection + Appwrite project | 👤 | S01 merged (GitHub part) | - | - | todo |
| S02 | Upgrade to Next 16 / React 19 | 🤖 | S01 | `chore/next-16` | 120k | in review |
| S03 | Appwrite schema script + server data layer | 🤝 run script | S02, H1 | `feat/appwrite-data-layer` | 120k | todo |
| S04 | Auth: sign up, sign in, log out, route guard | 🤝 smoke test | S03 | `feat/auth` | 130k | todo |
| H2 | Plaid + Dwolla sandbox accounts | 👤 | - | - | - | todo |
| S05 | Link a bank with Plaid | 🤝 smoke test | S04, H2 | `feat/plaid-link` | 130k | todo |
| S06 | Dwolla customer + funding source | 🤝 smoke test | S05 | `feat/dwolla-funding` | 120k | todo |
| S07 | Accounts + transactions data layer | 🤖 | S05 | `feat/bank-data` | 130k | todo |
| S08 | Home page on real data | 🤖 | S07 | `feat/home` | 140k | todo |
| S09 | My Banks + Transaction History | 🤖 | S08 | `feat/banks-history` | 120k | todo |
| S10 | Transfer backend | 🤖 | S06, S07 | `feat/transfer-api` | 140k | todo |
| S11 | Transfer page | 🤝 two-user test | S09, S10 | `feat/transfer-ui` | 120k | todo |
| H3 | Sentry project | 👤 | - | - | - | todo |
| S12 | Sentry with PII scrubbing | 🤝 check event | S04, H3 | `feat/sentry` | 100k | todo |
| S13 | E2E tests, states, a11y, mobile | 🤖 | S11 | `test/e2e-polish` | 150k | todo |
| H4 | Vercel project + env vars | 👤 | S11 | - | - | todo |
| S14 | Deploy + production check | 🤝 | S12, S13, H4 | `chore/deploy` | 100k | todo |
| H5 | Production smoke test | 👤 | S14 | - | - | todo |
| S15+ | Figma extras (section 6) | 🤖 | S14 | one each | 100k each | optional |

```mermaid
flowchart LR
  S01-->S02-->S03-->S04-->S05-->S07-->S08-->S09-->S11-->S13-->S14-->H5
  S01-->H1-->S03
  H2-->S05-->S06-->S10-->S11
  S07-->S10
  S04-->S12-->S14
  H3-->S12
  S11-->H4-->S14
```

S01 and S02 need nothing from you. Do H1 and H2 while they run.

## 2. Rules for every session

### Secrets (hard rules)
1. **Never commit `.env` or any `.env.*` except `.env.example`.** No exceptions, no `git add -f`.
2. Claude never opens, prints or edits `.env`. You fill it in. Claude checks names only, with `npm run env:check` (prints SET/EMPTY).
3. Never `git add .` or `git add -A`. Stage named files and review `git diff --cached` before each commit.
4. No keys, tokens, real names, TFNs or SSNs in code, fixtures, logs, screenshots, PRs or Sentry. **The repo is public.**
5. If a secret is ever pushed: rotate it first, then clean up. Deleting the commit is not enough.

### Git flow
1. `git switch main && git pull`, then create the session's branch.
2. Small imperative commits.
3. Before the PR: `npm run check` (typecheck, lint, test, build). Never ignore build errors as the tutorial does.
4. Push, open a PR into `main` using the template, and wait for CI.
5. **You review and merge** (squash). Claude never merges or pushes to `main`.
6. One session = one branch = one PR. Start the next session after the merge.
7. The PR also updates this file: status, plus one line in section 7 if anything changed.
   Statuses: `todo`, `in progress`, `in review`, `done`. Set your H steps to `done` too. Then run `node scripts/progress.mjs` to refresh [progress.html](progress.html).

### Session routine
- Read `CLAUDE.md`, this file's section for the session, and only the research files it lists.
- SDKs have moved since the tutorial. Check installed types/current docs before calling an API; don't paste tutorial code.
- If the session outgrows about 150k tokens, stop at a green state, open the PR, and add a follow-up row.
- If a human step is missing, say so and stop. Don't fake it.

### Code rules
- Name is **Dash Bank**. Never reintroduce "Horizon" or "jsm".
- Every server action gets the user from the session and checks ownership. Never trust a user ID, bank ID or funding URL from the browser.
- Plaid tokens, Dwolla URLs and full DB rows never reach client components. Return small DTOs.
- Actions return `{ ok: true, data } | { ok: false, error }`, and the UI shows the error.
- Validate on the server with the same zod schema as the form.

## 3. Decisions

| # | Topic | Plan's default | Why |
|---|---|---|---|
| D1 | Next version | Upgrade 14.2.3 to 16.5.3+ | Next 14 is end of life; even 14.2.35 has critical unpatched RCEs. 15 loses security support 2027-01-31. Cheap now, while the app is small. |
| D2 | Australian form | Keep it. A server-only adapter sends Dwolla a fake US test identity | Dwolla is US-only; Plaid doesn't support Australia. Sandbox demo only. |
| D3 | Tax file number | **Your call before S04.** Default: keep the field, labelled as demo, accept only an obviously fake value, never store or send it | Real TFNs are legally restricted. Removing the field is safer and simpler. |
| D4 | Currency | Show USD | Sandbox balances and transfers are USD; an A$ label would be wrong. |
| D5 | Dwolla customer | Create when the first bank is linked, not at sign-up | The tutorial leaves a broken half-account if Dwolla fails during sign-up. |
| D6 | Shareable ID | Random ID | The tutorial's is base64 of the Plaid account ID, which anyone can decode. |
| D7 | Plaid access token | Encrypt (AES-256-GCM) before saving | The tutorial stores it in plain text. |
| D8 | Bank to user link | Plain string `userId` + index | Simpler than Appwrite relationships. |
| D9 | Accounts per link | One, chosen by the user in Plaid Link | The tutorial silently takes the first. |
| D10 | Figma vs tutorial | Follow Figma for the 4 main pages; tutorial for mobile and bank linking | Figma has no mobile or link-bank design. |

## 4. Target data model (Appwrite TablesDB)

No client permissions on any table: server API key only.

**users**: `userId` (unique), `email`, `firstName`, `lastName`, `address`, `city`, `state`, `postalCode`, `dateOfBirth`, `dwollaCustomerId?`, `dwollaCustomerUrl?`. No password, TFN or SSN.

**banks**: `userId` (index), `itemId`, `accountId` (unique), `accessTokenEnc`, `institutionId`, `institutionName`, `mask`, `shareableId` (unique), `fundingSourceUrl?`

**transactions**: `name`, `amountCents` (integer), `senderId`, `senderBankId` (index), `receiverId`, `receiverBankId` (index), `email`, `channel`, `category`, `status` (pending / processed / failed / cancelled), `idempotencyKey` (unique), `dwollaTransferUrl?`

## 5. Sessions

### S01: Baseline 🤖
**Read:** research/current-repo-audit.md
**Start:** your uncommitted sign-up work is on `main`. Create the branch with it in place, so nothing is lost.
**Build**
1. `.gitignore`: `.env*`, `!.env.example`, `.sentryclirc`. Prove it with `git check-ignore`.
2. `.githooks/pre-commit`, enabled through `core.hooksPath` in the `prepare` script: rejects env files and likely secrets, even when forced with `add -f`.
3. Remove the logging in `AuthForm.tsx` that prints the form, **including password and TFN**, before committing the WIP.
4. Commit the WIP in logical pieces: `.env.example`, Appwrite client, sign-up action, form changes, these docs.
5. Fix the 6 type errors that break `next build` (mock user/bank shapes; `next/Image` casing in `Sidebar.tsx`).
6. Delete the tutorial's sample Plaid tokens and test IDs from `constants/index.ts`. They are public tutorial values, so nothing to rotate.
7. `lib/appwrite.ts`: replace `"use server"` with `import "server-only"`; the current directive exposes the admin client factory as a server action. Rename `user.actions.tsx` to `.ts`.
8. Package name to `dash-bank`; real README.
9. Scripts: `typecheck`, `test` (Vitest), `check`, `env:check`.
10. GitHub Actions on Ubuntu: install, typecheck, lint, test, build, secret scan. No real secrets in CI; use dummy env values.
11. `CLAUDE.md` holding section 2 in short form; `.github/pull_request_template.md`.

**Done when:** CI is green; a test commit of a dummy env file is refused; `git ls-files | grep env` shows only `.env.example`.

### S02: Next 16 🤖
**Read:** research/services.md section 5
**Build:** official codemod to Next 16.5.3+ and React 19; async `cookies()`, `params`, `searchParams`; ESLint flat config (`next lint` is gone); bump lucide-react, zod, node-appwrite (33.x) and check Radix/chart.js peers; Node 24 in `engines`, `.nvmrc` and CI. Keep Tailwind 3. Local Node is 23, so you may need `nvm install 24`.
**Done when:** `npm run check` is green; no critical/high `npm audit` findings in production deps, or each is explained in the PR; before/after screenshots of every page match on desktop and mobile.

### S03: Appwrite data layer 🤝
**Read:** research/services.md section 1; section 4 above
**Build**
1. `lib/env.ts`: zod-validated server env with clear errors. Rename `*_COLLECTION_ID` to `*_TABLE_ID` in `.env.example`.
2. `scripts/appwrite-setup.ts`: idempotent; creates database, tables, columns and indexes; prints IDs for you to paste. Never drops anything. Uses a separate short-lived setup key.
3. `lib/server/`: session and admin clients (TablesDB), repositories for users, banks, transactions.
4. `lib/server/crypto.ts`: AES-256-GCM encrypt/decrypt (D7).
5. Align types with the schema (`address`, one spelling of `shareableId`).

**Tests:** crypto round trip and tamper failure; env errors; row to DTO mapping leaks no secret fields.
**You:** run the script, paste the IDs into `.env`.
**Done when:** a second script run changes nothing; a create/read/delete check on a throwaway row passes.

### S04: Auth 🤝
**Read:** research/video-ch00-07.md (ch 06), figma.md (Auth). **Needs D3.**
**Build**
1. `signUp`: server validation, Appwrite account, users row, session cookie with expiry. If the row fails, delete the new account.
2. `signIn`, `logout`, `getCurrentUser`; generic wrong-password message.
3. Guard in the `(root)` layout **and** in every data call; signed-in users are redirected away from auth pages.
4. Footer with name, email and logout in Sidebar and MobileNav, replacing the USER/FOOTER placeholders.
5. Auth side image; form error display; button disabled while submitting.
6. Fix validation: state is currently exactly 3 characters, which rejects WA, SA and NT; names under 3 letters fail; check postcode, date and 18+.
7. Move sign-up success to a "connect your bank" step with a skip option.

**Tests:** schemas; rollback on failure; duplicate email.
**You:** sign up, log out, sign in.
**Done when:** logged-out visits to all 4 pages redirect; errors are visible; no PII in logs.

### S05: Plaid link 🤝
**Read:** research/video-ch08-12.md (ch 8, 12), services.md section 2
**Build**
1. Plaid client on the current SDK; `createLinkToken` with products `auth` + `transactions`, country `US`, client name "Dash Bank".
2. `exchangePublicToken`: user from session, selected account (D9), encrypted token, random shareable ID, saved `banks` row.
3. `PlaidLink` component in sign-up step, sidebar, mobile nav and "Add bank" links.
4. Handle cancel, expired token, and re-linking the same account.

**Tests:** exchange with mocked Plaid; duplicate account; no token in return values.
**You:** link First Platypus Bank with `user_good` / `pass_good`.
**Done when:** the row exists with an encrypted token, and browser network traffic contains no access token.

### S06: Dwolla funding 🤝
**Read:** research/services.md section 3, video-ch08-12.md (ch 9)
**Build**
1. Dwolla client and the server-only US test identity adapter (D2), refusing to run unless `DWOLLA_ENV=sandbox`.
2. `ensureDwollaCustomer(user)`: create once, reuse after (D5).
3. Processor token, then funding source, using Dwolla's current exchange flow (check docs; older `plaidToken` is the fallback).
4. Bank linked but Dwolla failed: keep the bank, show "Transfers not set up" with a retry.

**Tests:** adapter output; customer reuse; duplicate funding source; retry.
**You:** confirm the customer and funding source in the Dwolla dashboard.
**Done when:** linking a bank fills `fundingSourceUrl`; a forced failure can be retried.

### S07: Bank data layer 🤖
**Read:** research/source-repo.md sections 2 and 6, services.md section 2
**Build:** `getAccounts`, `getAccount`, `getTransactions` in `lib/server/`, plus fixtures so UI work needs no keys.
- Sync with a cursor, collecting all pages. The tutorial version can loop forever.
- Treat `NOT_READY` as "still syncing", not an error.
- Plaid positive amount = money out. Convert to explicit debit/credit; the tutorial shows spending as green.
- Categories from `personal_finance_category`; rewrite the colour map.
- One broken bank must not take down the page.
- Merge in-app transfers, sorted by date.

**Tests:** pagination, sign, category mapping, partial failure, someone else's bank ID is refused.
**Done when:** tests pass and a script against the linked sandbox bank returns balances and transactions.

### S08: Home 🤖
**Read:** figma.md (Home); figma/dashboard.png
**Build:** replace all mock data; doughnut from real accounts; RecentTransactions with bank tabs, account strip, table, status and category badges; top categories in the right sidebar; Add bank opens Plaid. Loading, empty, syncing and error states.
**Tests:** table rendering, URL-driven tab selection.
**Done when:** it matches Figma at 1440px, works at 375px, and an invalid `?id=` is handled safely.

### S09: My Banks + Transaction History 🤖
**Read:** figma.md (both pages); figma/my-banks.png, transaction-history.png
**Build:** card grid with copyable shareable ID; history page with banner, account dropdown and table; one shared numbered Pagination (10 per page).
**Tests:** page maths, out-of-range page, copy button.
**Done when:** both pages work with 0, 1 and several banks.

### S10: Transfer backend 🤖
**Read:** source-repo.md sections 2 and 6, services.md section 3
**Build:** one server action: `transferFunds({ sourceBankId, shareableId, email, amount, note, idempotencyKey })`.
1. Sender from session; source bank must be theirs.
2. Receiver looked up on the server; email must match; same-account transfers blocked.
3. Amount parsed to integer cents: positive, max 2 decimals, not above available balance.
4. Save a `pending` row, call Dwolla with the idempotency key, then update the row. A crash or double click must not send money twice.
5. Refresh pending statuses from Dwolla on read. The tutorial just guesses from the date.

**Tests (most important in the project):** each rejection above, double submit, Dwolla failure, DB failure after Dwolla success.
**Done when:** all pass, and no other exported action can move money or write transactions.

### S11: Transfer page 🤝
**Read:** figma.md (Payment Transfer); figma/payment-transfer.png
**Build:** BankDropdown with the first bank properly preselected; form with truly optional note; pending, success and error states; transfers visible in both users' history.
**You:** follow the two-user test in HUMAN_SETUP.md.
**Done when:** sender sees a debit, receiver a credit, and status changes after you process it in Dwolla. Plaid sandbox balances won't change; that's expected.

### S12: Sentry 🤝
**Read:** services.md section 4, video-ch00-07.md (ch 07)
**Build:** manual setup (no wizard needed) with current instrumentation files; DSN from env; `global-error`; capture in server actions. Turn off default PII collection, scrub form data and tokens, no session replay.
**Tests:** scrubber removes password, TFN, tokens and email.
**You:** confirm one test error arrives, with no personal data.
**Done when:** the test route is removed and the app builds without a Sentry token.

### S13: E2E and polish 🤖
**Build:** Playwright for auth, guards, home, history and transfer against mocked providers, running in CI; keyboard and contrast fixes; 375/768/1440px pass; metadata; dead code and unused asset removal; security headers; `/security-review`, with findings fixed.
**Done when:** E2E is green in CI and there are no serious accessibility findings.

### S14: Deploy 🤝
**Read:** services.md section 6, video-ch13-18.md (ch 18)
**Build:** function region near Appwrite; production env check; deployment guide in README; "sandbox demo, no real money" notice; fix whatever the first deploy shows. Preview and production should not share an Appwrite database if the free plan allows it.
**Done when:** preview and production build cleanly, and H5 passes.

## 6. Optional: Figma extras the tutorial never built

Pick any, one session each: sidebar search · transaction filters · "My budgets" · spending-this-month bars on cards · bank colour variants · merchant logos · Plaid and Dwolla webhooks for live updates.

## 7. Change log

- 2026-12-23: plan created.
- 2026-12-23: S01: Vitest pinned to 3.x (5.x does not support local Node 23; revisit in S02). CI runs Node 22 until S02. Mock user and banks live in `lib/mock-data.ts`; S08 removes it.
- 2026-12-23: S02: Next 16.5, React 19.3, Node 24, Vitest 5. ESLint stays on 9 (deprecated) because the react, import and jsx-a11y plugins in `eslint-config-next` do not support 10 yet. TypeScript stays on 5 (`eslint-config-next` needs <6.1); `@hookform/resolvers` stays on 5.

## 8. Research index

| File | Contents |
|---|---|
| [current-repo-audit.md](research/current-repo-audit.md) | State of this repo, bugs, your customisations to keep |
| [source-repo.md](research/source-repo.md) | Tutorial code: data flows, schema, bugs not to copy |
| [video-ch00-07.md](research/video-ch00-07.md) | Setup, UI, Appwrite, Sentry |
| [video-ch08-12.md](research/video-ch08-12.md) | Plaid, Dwolla, bank data |
| [video-ch13-18.md](research/video-ch13-18.md) | History, transfers, deploy |
| [figma.md](research/figma.md) | Screens, design/tutorial differences, app flow. Screenshots in `research/figma/` are local only (git-ignored) |
| [services.md](research/services.md) | Current Appwrite, Plaid, Dwolla, Sentry, Next, Vercel docs with links |

The Next.js guide PDF is a general beginner's book (rendering, data fetching, server actions). Good for learning; it predates Next 16, so don't use it as an API reference.

Research files are working notes. Where they disagree with this plan, the plan wins.
