# Video notes A: chapters 00-07 (PuOVqP_cjkE)

Dash Bank status per brief: UI, sidebars, auth forms built; Appwrite auth in progress. So 00-05 brief, 06-07 detailed.
[H] = human-only step. Sources: captions; [F] = checked on video frame; [R] = checked in source repo.

## 00 Intro [0:00:00]
Demo only. Stack: Next.js (app router), TS, Tailwind, shadcn, Appwrite, Plaid (sandbox), Dwolla, chart.js, Sentry. [H] provides Figma + flowchart links.

## 01 Setup [0:03:31]
shadcn init (= Next app; no src dir, app router) -> button -> assets zip (globals.css, constants, lib/utils, public, types, tailwind.config) -> Inter + IBM Plex Serif fonts, metadata.

## 02 Structure [0:20:40]
Route groups (root), (auth); sign-in/sign-up pages; first GitHub push (imperative commit msgs).

## 03 Home UI [0:31:10]
HeaderBox -> TotalBalanceBox (`query-string`, `react-countup`) -> AnimatedCounter (client) -> DoughnutChart (`chart.js`, `react-chartjs-2`, cutout 60%, no legend).
Gotchas: react-countup needs client component; `<p>` in `<p>` hydration error [0:51].

## 04 Sidebars [0:54:05]
Sidebar (`cn`, usePathname active state) -> MobileNav (shadcn `sheet`) -> RightSidebar (profile, banks) -> BankCard -> empty routes my-banks, transaction-history, payment-transfer [1:36]. Mock user throughout.

## 05 Auth UI [1:39:30]
AuthForm (shadcn form/input, RHF + Zod) -> CustomInput (FieldPath typing) -> loading state -> sign-up fields (firstName, lastName, address1, city [added 2:28], state, postalCode, dateOfBirth, ssn, email, password) -> server-action stubs `lib/actions/user.actions.ts` [2:32].
Gotcha: schema must be a function of form type, else sign-in fails on hidden required fields [2:20]. Rules: names min 3, address1/city max 50, state exactly 2, postalCode 3-6, password min 8.


## 06 Appwrite auth [2:35:00 - 3:23:00]

### Build order
1. [H] project, env, API key, database, collections, user attributes [2:35-2:43]
2. `npm i node-appwrite`; `lib/appwrite.ts` with createSessionClient / createAdminClient (from Appwrite Next.js SSR tutorial) [2:44-2:49]
3. getLoggedInUser [2:50]
4. signUp: account.create(ID.unique(), email, password, "first last") -> createEmailPasswordSession -> set cookie -> parseStringify [2:51-2:55]
5. Wire AuthForm; make SignUpParams extras optional [2:56]
6. signIn [3:04]; show real user on home/right sidebar (`user.name` at this stage) [3:06]
7. logoutAccount + `components/Footer.tsx` in Sidebar and MobileNav (type desktop|mobile) [3:08-3:15]
8. (root)/layout: `if (!loggedIn) redirect('/sign-in')` [3:18]
9. (auth)/layout: right-hand auth image [3:19]
10. Sign-up then shows "Link Account" (Plaid placeholder); no redirect to home by design [3:21]

### [H] Dashboard steps (cloud.appwrite.io) [F]
1. Sign up.
2. Create project (video name jsm_adrian_bank; pick region). Copy Project ID -> NEXT_PUBLIC_APPWRITE_PROJECT.
3. Overview -> integrate with server -> API key: name (jsm_bank_node), Expiration **Never**, Scopes **Select all** (groups shown: Auth 5, Database 10, Functions 4, Storage 4, Messaging 10, Other 5). Copy secret -> NEXT_APPWRITE_KEY. Instructor says one could be pickier. Suggestion (mine, not video): only Auth + Database scopes.
4. Auth -> Settings: Email/Password on (default; nothing to change).
5. Databases -> Create database `bank` (ID auto) -> APPWRITE_DATABASE_ID.
6. Collections `users`, `transactions`, `banks` (IDs auto) -> APPWRITE_USER_/TRANSACTION_/BANK_COLLECTION_ID. No ITEM collection.
7. `users` attributes, ALL required, non-array, keys case-sensitive:

| key | type | size |
|---|---|---|
| email | Email (not String) [F] | - |
| userId | String | 2000 |
| dwollaCustomerUrl | String | 2000 |
| dwollaCustomerId | String | 2000 |
| firstName | String | 100 |
| lastName | String | 100 |
| address1 | String | 100 |
| city | String | 100 |
| state | String | 100 suggested. **Forgotten in ch.06**; added in ch.09 [4:25] after "Unknown attribute: state". Caption says 1000; uncertain, any >=2 works |
| postalCode | String | 10 |
| dateOfBirth | String | 100 |
| ssn | String | 50 |

No password attribute (password lives only in Appwrite Auth).
Note: because dwolla* are required, a users document cannot be created until Dwolla exists (ch.08/09). In ch.06 only the Auth account is created; no document. If Dash Bank wants DB documents before Dwolla, make those two optional temporarily.

`banks` / `transactions` attributes come later (ch.08, ch.15), for planning:
- banks [4:09-4:12]: accountId, bankId, accessToken, fundingSourceUrl, shareableId (String 2000 req; captions spell "sharable", code uses shareableId); userId = **Relationship** to users, one-way, many-to-one, key `userId`, on delete "set null" (caption "set n", uncertain).
- transactions [5:52-5:54]: name 100, amount String 100, channel, category 100, senderId, receiverId, senderBankId, receiverBankId (1000), email 100; all required (email "could be optional" but he sets required, uncertain). Sizes of channel unclear.

### Env vars introduced
NEXT_PUBLIC_SITE_URL=http://localhost:3000, NEXT_PUBLIC_APPWRITE_ENDPOINT, NEXT_PUBLIC_APPWRITE_PROJECT, APPWRITE_DATABASE_ID, APPWRITE_USER_COLLECTION_ID, APPWRITE_BANK_COLLECTION_ID, APPWRITE_TRANSACTION_COLLECTION_ID, NEXT_APPWRITE_KEY. Also `.env.example` committed with blanks.
Name trap: README and early video use `APPWRITE_SECRET`; renamed to `NEXT_APPWRITE_KEY` at [3:02] to match tutorial code. Repo code + `.env.example` use NEXT_APPWRITE_KEY [R]; README still says APPWRITE_SECRET [R]. APPWRITE_ITEM_COLLECTION_ID lingers in `.env.example`, unused.

### Bugs / gotchas
- **`.env` safety**: video uses `.env`, but source `.gitignore` only ignores `.env*.local` [R]; source HEAD commit is literally "Delete .env". Ignore `.env*` with `!.env.example` BEFORE creating it.
- [2:56] invisible characters in code pasted from Appwrite docs -> parse error on process.env lines.
- `!` on process.env for TS.
- Server actions can't return class instances -> parseStringify (getLoggedInUser returned null until wrapped + env name fixed) [3:01-3:03].
- [3:04] **narrated signIn never sets the session cookie** and returns the session object to client. Appeared to work because sign-up cookie still existed. Final code sets cookie, returns user doc [R]. Use final.
- [3:16] "undefined undefined" on cards (user has only `name`); [3:17] crash in Footer/RightSidebar after logout -> layout redirect (use `redirect`, not useRouter, in server component).
- Delete test users in Auth tab when retrying [3:19]; later also users docs + Dwolla customers [4:25].

### Narrated vs final repo [R]
- getLoggedInUser: narration returns account.get(); final also fetches users doc via new getUserInfo (ch.10) -> firstName/lastName, not `name`.
- signUp: final adds Dwolla customer + users document; destructures `password` out so it isn't written (ch.09). "Atomic" claim [4:12] not met: no rollback, Dwolla failure leaves orphan Auth user.
- logoutAccount returns nothing, so Footer's `if (loggedOut) router.push` never fires; redirect happens only because cookie deletion re-renders the guarded layout.
- Footer logout image `src="icons/logout.svg"` lacks leading slash (next/image error/breakage); narration says "/icons/...".
- Cookie: `appwrite-session`, path /, httpOnly, sameSite strict, secure.
- Final build config ignores TS + ESLint errors (next.config). Don't copy.

### Current-day checks (my knowledge, not from video; verify in docs)
- Appwrite console now says Tables / Columns / Rows (was Collections / Attributes / Documents); endpoint is usually region-specific (e.g. https://fra.cloud.appwrite.io/v1): copy from project settings.
- Free plan allows one database (frame shows "1/1 created" [F]); reusing an Appwrite org may need care.
- If Dash Bank is on Next 15+, `cookies()` is async (`await cookies()`).
- SSN/DOB stored plaintext in DB: use fake data only.

## 07 Sentry [3:23:18 - 3:35:40]
### [H] steps [F]
1. Sign up at sentry.io (name, org, email, password, data storage location; or GitHub/Google). Onboarding: Install Sentry -> Start -> Next.js (creates project `javascript-nextjs`).
2. `npx @sentry/wizard@latest -i nextjs` (interactive, needs browser login: human runs it). Answers: continue despite dirty git = Yes (better: commit first); Sentry SaaS; log in; pick project; tunnel through Next server = No; create example page = Yes; using CI/CD = Yes; wizard prints SENTRY_AUTH_TOKEN ("do not commit") -> continue.
3. Visit /sentry-example-page, throw error, confirm in Sentry Issues + Replay (text masked).

Wizard creates/changes: sentry.{client,server,edge}.config.ts, next.config.mjs (withSentryConfig, org/project), app/global-error.jsx, app/sentry-example-page, app/api/sentry-example-api, `.sentryclirc` (holds token; wizard gitignores it) [F]. Installed @sentry/nextjs ^7.105.0.
Env: SENTRY_AUTH_TOKEN (needed on Vercel, ch.18 [6:24]). DSN is hardcoded in config files, not env.
[3:35] instructor says delete example page + global error; commit "Implement appwrite and Sentry". Final repo still has global-error.jsx and api/sentry-example-api route; page gone [R].
Final config [R]: tracesSampleRate 1, replaysOnErrorSampleRate 1.0, replaysSessionSampleRate 0.1, replay maskAllText + blockAllMedia. Repo DSN and org `jsm-x9` are instructor's: replace.
Current-day check: newer wizard (SDK v8+) has different prompts and files (instrumentation.ts, instrumentation-client.ts); expect mismatch with repo. Server-side errors/logs can still contain PII; masking covers replay only.
