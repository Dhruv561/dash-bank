# External services research (checked 2026-12-23)

## Tutorial does X -> do Y today

| Area | Tutorial | Today |
|---|---|---|
| Next.js | 14.2.3, sync `cookies()` | **16.x (>=16.5.3)**, React 19, `await cookies()`, async `params`/`searchParams`. 14 is EOL with unpatched RCEs |
| Appwrite API | `Databases`, documents, positional args (node-appwrite 12) | `TablesDB`, tables/rows/columns, object params |
| Appwrite schema | click in Console | script or CLI (`appwrite push tables`), committed |
| Session cookie | set with no expiry | add `expires: new Date(session.expire)`; keep httpOnly, secure, sameSite |
| Plaid import | `from 'plaid'`, `response.data` | v51+ (latest 53): `from 'plaid/legacy'` keeps tutorial code, or new grouped API |
| Plaid products | `['auth']` | `['auth','transactions']` |
| Plaid category | `transaction.category[0]` | `personal_finance_category.primary` (legacy often `null`) |
| transactionsSync | no cursor, overwrites per page, breaks on empty | cursor loop, accumulate, handle `NOT_READY` |
| client_name | user's full name | "Dash Bank" |
| Account pick | `accounts[0]` | account id from Link `metadata.accounts[0].id` |
| Dwolla funding source | `plaidToken` + on-demand auth | exchange flow (recommended); `plaidToken` still in API spec |
| Sentry | v7, 3 `sentry.*.config.ts`, DSN hardcoded, `replayIntegration` | v11: `instrumentation.ts`, `instrumentation-client.ts`, own DSN, restrict `dataCollection` |
| next.config | ignores TS/ESLint errors | remove |

## 1. Appwrite

**Deprecation: yes.** `Databases` document methods are `@deprecated` since server 1.8.0, replaced by `TablesDB` (`createRow`, `listRows`, `getRow`, `updateRow`, `deleteRow`). Old methods still work.
Source: node-appwrite typings https://cdn.jsdelivr.net/npm/node-appwrite@33.1.0/dist/services/databases.d.ts ; https://appwrite.io/blog/post/announcing-appwrite-databases-new-ui

**SDK versions** (https://www.npmjs.com/package/node-appwrite): latest 33.1.0 (2026-12-18). 21.1.0, 24.0.0, 33.1.0 all have TablesDB and object params (positional form marked deprecated). They send response format 1.8.0 / 1.9.1 / 2.7.2. `^21.1.0` stays on major 21. Recommend bumping to latest 33.x before writing Appwrite code (verify breaking changes then: https://github.com/appwrite/sdk-for-node/blob/main/CHANGELOG.md). Not verified: exact first version with each feature; whether Cloud will ever reject 21.x.

```ts
const tables = new TablesDB(client);
await tables.createRow({ databaseId, tableId, rowId: ID.unique(), data });
await tables.listRows({ databaseId, tableId, queries: [Query.equal('userId', [id])] }); // -> { total, rows }
await account.create({ userId: ID.unique(), email, password, name });
await account.createEmailPasswordSession({ email, password });
await account.deleteSession({ sessionId: 'current' });
```
Env naming: `*_COLLECTION_ID` -> `*_TABLE_ID` (cosmetic).

**SSR auth** (https://appwrite.io/docs/products/auth/server-side-rendering): admin client (API key) creates session; store `session.secret` in an httpOnly/secure/sameSite cookie with `session.expire`; fresh session client per request with `setSession`. Cookie name is free for server-only use (`a_session_<PROJECT_ID>` only needed for client SDK sharing). Optionally forward user agent (`setForwardedUserAgent`; not re-verified today).

**API key scopes** (https://appwrite.io/docs/partners/project/api-keys): runtime = `sessions.write`, `rows.read`, `rows.write` (add `users.read`/`users.write` only if `Users` service is used, e.g. cleanup on failed signup). Schema script = also `databases.read/write`, `tables.read/write`, `columns.read/write`, `indexes.read/write`; use a separate short-lived key. Keys are created in Console.

**Regions** (https://appwrite.io/docs/products/network/regions): `https://<REGION>.cloud.appwrite.io/v1`, region = fra, nyc, syd, sfo, sgp, tor. Endpoint must match the project's region (copy from Console).

**Free plan** (https://appwrite.io/pricing.md): 2 projects, 1 database per project, 1 bucket, 2 functions, 75K MAU, 500K reads / 250K writes per month, 2 GB storage, 5 GB bandwidth, 2 webhooks, 1 h logs.

**Pausing: act on this first.**
- Free projects with no development activity for 7 days are paused (https://appwrite.io/changelog/entry/2026-02-20-1.md). App traffic reportedly does not count; "development activity in the Console".
- Paused 90 days -> **deleted with all resources**, after email warnings (https://appwrite.io/changelog/entry/2026-06-29.md).
- A Dec 2025 project may be paused or gone. HUMAN: open Console; restore or create new (choose `syd` if desired). Could not check the project.

**Relationships** (https://appwrite.io/docs/products/databases/relationships): available; rows do not load related data unless selected; max depth 3; key/type/direction immutable. Recommendation (judgement): don't use. Store string ids (`userId`, `senderBankId`, `receiverBankId`) with indexes, as tutorial does. Did not verify any current "beta/experimental" label.

**Schema as code** (https://appwrite.io/docs/products/databases/tables ; CLI `appwrite-cli` 29.x): `appwrite init tables` / `pull tables` / `push tables` with `appwrite.config.json` (holds project id + schema, no secrets). Or idempotent TS script using `TablesDB.createTable/createStringColumn|.../createIndex` (column creation is async; wait for `available` before indexing). Recommend script or CLI push; CLI needs HUMAN `appwrite login`.
Tables: users, banks, transactions. `banks.accessToken` is a Plaid secret: no client permissions (leave table permissions empty; API-key access only), consider app-level encryption; consider Appwrite encrypted string columns (free-plan availability not verified; encrypted columns can't be queried).

## 2. Plaid

- **Sandbox signup:** https://dashboard.plaid.com/signup ; free (https://plaid.com/docs/sandbox/). Dwolla-specific signup https://dashboard.plaid.com/signup/dwolla auto-enables integration. CLI alternative: `plaid register` / `plaid config set --env sandbox` (https://plaid.com/docs/quickstart/). Not verified: that an Australian-resident signup is accepted without friction.
- **Australia: not supported.** Official list: US, Canada, UK + 17 EU/EEA countries (https://support.plaid.com/hc/en-us/articles/27895826947735 ; API `country_codes` enum https://plaid.com/docs/api/link/). Use `['US']`. Real-data Trial plans are US/Canada only; stay in Sandbox.
- **SDKs:** `plaid` 53.0.0; `react-plaid-link` 5.0.0 (React 16.8-19; `onSuccess` public_token may be `null` in types, `exit({force})`). Sources: https://github.com/plaid/plaid-node/blob/master/MIGRATION.md ; https://github.com/plaid/react-plaid-link/blob/master/CHANGELOG.md
- **plaid-node 51:** new default export (`client.link.createToken`, returns body, typed errors, iterators). `plaid/legacy` = old `PlaidApi` + `.data`, no removal date. Recommend new API for new code if the planner is willing to translate; `plaid/legacy` for fastest port.
- **Products:** `auth` (required for Dwolla) + `transactions`. `country_codes: ['US']` (Dwolla requires).
- **Enable Dwolla:** Dashboard > Developers > Integrations > Dwolla > Enable (https://plaid.com/docs/auth/partnerships/dwolla/). Also complete application/company profile; set Link "account select" to one account (https://developers.dwolla.com/docs/secure-exchange/plaid). HUMAN.
- **Processor token:** `processorTokenCreate({access_token, account_id, processor:'dwolla'})`.
- **Sandbox creds** (https://plaid.com/docs/sandbox/test-credentials/): `user_good` / `pass_good`; `user_transactions_dynamic` / any password for rich, updating transactions; MFA code `1234`. Special users need non-OAuth bank, e.g. First Platypus Bank `ins_109508`.
- **transactionsSync** (https://plaid.com/docs/api/products/transactions/): right after Link, may return empty arrays, `next_cursor: ""`, `transactions_update_status: NOT_READY`. Not an error. Loop while `has_more`, passing `cursor`; accumulate `added`, apply `modified`/`removed` if persisting; on mutation-during-pagination error restart from the loop's first cursor. For the demo: fetch all from no cursor each load, show "syncing" empty state, optionally retry. Request `transactions` at link time so prep starts early.
- **Categories:** `personal_finance_category.{primary,detailed}` (e.g. `FOOD_AND_DRINK`, `TRAVEL`); PFCv2 opt-in via `options.personal_finance_category_version:'v2'`. Legacy `category` not scheduled for removal but frozen, and doc samples show `null` (https://plaid.com/docs/transactions/pfc-migration/). UI category colour map must be rewritten.
- **Webhooks:** `SYNC_UPDATES_AVAILABLE`; optional for demo (https://plaid.com/docs/transactions/webhooks/).
- **OAuth redirect:** not needed for desktop/mobile web (popup); needed for webviews/native. No `redirect_uri` for demo (https://plaid.com/docs/link/oauth/).

## 3. Dwolla

- **Sandbox:** still free, self-serve, email only, auto-creates app + $5,000 test balance: https://accounts-sandbox.dwolla.com/sign-up ; https://developers.dwolla.com/docs/quickstart . HUMAN. Not verified: that signup works from Australia.
- **US only:** "only available for businesses registered to operate within the United States" (https://developers.dwolla.com/docs/what-is-dwolla#limitations). Banks must be US, currency USD. Production is not realistic for an AU developer; sandbox demo only.
- **SDKs:** `dwolla-v2` 3.4.2 (2026-06) still documented; newer typed `dwolla` 1.4.1 (https://github.com/Dwolla/dwolla-typescript), used in the quickstart. Keep `dwolla-v2`.
- **Funding source:** recommended = exchange flow (https://developers.dwolla.com/docs/secure-exchange/plaid):
  1. `GET exchange-partners`, pick Plaid (filter by name; the doc's sample filter is buggy: `obj => "Plaid"`).
  2. `POST customers/{id}/exchanges` `{_links:{'exchange-partner':{href}}, token: processorToken}`
  3. `POST customers/{id}/funding-sources` `{_links:{exchange:{href}}, bankAccountType, name}`
  Legacy `{plaidToken, name, bankAccountType}` still in API spec, not marked deprecated (https://developers.dwolla.com/docs/api-reference/funding-sources/create-customer-funding-source). Note `bankAccountType` is listed required; tutorial omits it. There is also an "exchange sessions" flow (Dwolla issues the Link token): not needed.
- **Customer types** (https://developers.dwolla.com/docs/customer-types): unverified customers can only transact with verified customers / master account, so user-to-user transfers need **personal verified**. Keep `type:'personal'`.
- **Required fields** (https://developers.dwolla.com/docs/personal-verified-customer): firstName, lastName, email, type, address1, city, `state` (2-letter US), `postalCode` (5-digit or ZIP+4), `dateOfBirth` YYYY-MM-DD (age 18-125), `ssn` (last 4 ok). Email unique per Dwolla account (not re-verified) -> handle retried signups; clean up Appwrite user if Dwolla fails.
- **Test data only** in sandbox. Verification statuses simulated by firstName (`retry`, `document`, `suspended`); normal names verify.
- **Transfers:** bank-sourced stay `pending` forever; use Sandbox Dashboard "Process bank transfers" button or `POST sandbox-simulations` (processes last 500). Force failures by naming funding source with an R code (https://developers.dwolla.com/docs/testing).
- **Webhooks:** optional for demo. Subscription with secret; verify `X-Request-Signature-SHA-256` HMAC; reply 2xx within 10 s; auto-pause after repeated failures (https://developers.dwolla.com/docs/working-with-webhooks). Vercel preview protection would block them; use production URL.

### Australian UI vs US sandbox
Dwolla demands US address/state/ZIP/SSN4; Plaid offers only US test banks here. TFN, Melbourne addresses cannot be sent.
- **A (recommended):** keep Australian UI (suburb, state VIC, postcode, DOB); server-side adapter sends fixed fake US test identity (e.g. state NY, zip 11101, ssn 1234, as in Dwolla docs) with user's name/email/DOB. Keep AU values only in Appwrite. Label "demo: sandbox identity used".
- **B:** drop the TFN field entirely (or accept a clearly fake placeholder, don't persist, never send to Sentry/logs). Real TFNs are legally restricted in Australia (Privacy (Tax File Number) Rule); not researched today. Do not collect real ones.
- **C:** switch UI to US fields (matches tutorial; loses AU flavour).
- **D:** real AU rails = different providers (e.g. Basiq for data; not researched in depth). Out of scope.
Also: amounts are USD in sandbox; showing AUD formatting is cosmetic and misleading; decide explicitly.

## 4. Sentry (`@sentry/nextjs` 11.29.0)

- Peer: next 14/15/16; Node >= 20.19 (22.x needs >=22.12). Sources: https://docs.sentry.io/platforms/javascript/guides/nextjs/migration/v10-to-v11/ ; npm registry.
- Setup: `npx @sentry/wizard@latest -i nextjs` (HUMAN: login) or experimental `npx sentry@latest init`. Manual (https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/): `instrumentation-client.ts`, `instrumentation.ts` (`register()` imports `sentry.server.config` / `sentry.edge.config`; `export const onRequestError = Sentry.captureRequestError`, needs Next 15+), `app/global-error.tsx`, `withSentryConfig` (import from `@sentry/nextjs/config`), optional `Sentry.withServerActionInstrumentation`.
- Next 14 (if stayed): guide is 15+/Turbopack; need webpack guide + `experimental.instrumentationHook`. Moot after upgrade.
- **Git:** `.env.sentry-build-plugin` (wizard writes `SENTRY_AUTH_TOKEN`; https://github.com/getsentry/sentry-wizard) and `.sentryclirc`. **Current `.gitignore` does NOT ignore `.env.sentry-build-plugin`.** Add it (better: `.env*` plus `!.env.example`) before running wizard. Put token in Vercel env as Secret. DSN is public but use own project, not tutorial's.
- **PII:** v11 **collects everything by default** (IP, cookies, headers, bodies, query params). Set
  `dataCollection: { userInfo:false, cookies:false, httpHeaders:false, httpBodies:[], queryParams:false }` (check exact key shapes: https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/options/#dataCollection), plus `beforeSend`/`beforeSendSpan`/`beforeSendLog`, server-side scrubbing in Sentry UI, replay with `maskAllText`/`blockAllMedia` or no replay. Never log signup payload, Plaid/Dwolla tokens (plaid-node error objects include API secret headers: log `error.response.data` only, per README).

## 5. Next.js

- **14.2.3 is unsafe.** OSV lists critical: Middleware auth bypass (GHSA-f82v-jwr5-mffw), RCE in Image Optimization SVG (GHSA-2464-fhr4-w9xw) and AVIF (GHSA-2xp9-vwfh-vxw4), RCE on Windows hosts (GHSA-p293-qw3h-jr36), plus many highs (https://osv.dev/list?q=next&ecosystem=npm).
- **No safe 14.2.x exists.** Last is 14.2.35 (2025-12-11); it still matches critical RCE advisories fixed only in 15.5.x/16.x (OSV query today). 14 EOL/unsupported (https://nextjs.org/support-policy).
- 15: security fixes only until **2027-01-31** (5 weeks away). So go to **16** (Active LTS), >=16.5.3; 16.5.2 was the 2026-12-15 security release (https://nextjs.org/blog/december-2026-security-release).
- Upgrade (https://nextjs.org/docs/app/guides/upgrading/version-16): `npx @next/codemod@canary upgrade latest` (+ async request API codemod). Node >=20.9; React 19.2; Turbopack default (custom webpack config breaks build); `next lint` removed (ESLint CLI, flat config); `middleware.ts` -> `proxy.ts`; `next/image` default changes (`images.domains` deprecated, use `remotePatterns`); sync `cookies()/headers()/params` removed.
- Cost: small now (little code written): one session. `lucide-react ^0.374.0` peer excludes React 19: bump. Check `react-chartjs-2` (>=5.3 installed), Radix (recent). Tailwind 3 can stay. zod 4 + `@hookform/resolvers` 5 already installed and compatible with tutorial pattern (`z.infer`/`z.input`; `z.email()` preferred over `z.string().email()`). resolvers 7.0 released 2026-12-22: don't chase.
- Auth checks in server code (DAL / server actions), not only proxy: Next no longer treats proxy bypasses as vulnerabilities (Dec 2026 post). Tutorial's server actions take `userId`/`documentId` from client with admin key: add ownership checks (judgement; code review).
- Local Node is v23.11.0 (EOL line, not a Vercel option): move to 24 LTS, set `engines.node: "24.x"`.

## 6. Vercel

- Env vars (https://vercel.com/docs/environment-variables): per Production / Preview / Development; types Config or Secret (write-only); changes need redeploy; `vercel env pull` writes `.env.local`; 64 KB total. `NEXT_PUBLIC_*` inlined at build. HUMAN to enter values.
- Preview per PR/branch push automatic with GitHub app (https://vercel.com/docs/git/vercel-for-github). Standard Protection (all plans) can require Vercel login on previews (https://vercel.com/docs/deployment-protection).
- Hobby (https://vercel.com/docs/plans/hobby): 1M invocations, 4 CPU-h, 100 GB transfer, 100 deploys/day, function max 300 s. Exceed -> paused, typically 30 days. Personal/non-commercial only (standard Hobby term; wording not re-captured today: https://vercel.com/docs/limits/fair-use-guidelines).
- **Private repo:** no collaboration on Hobby; commit author must own the Vercel team (https://vercel.com/docs/deployments/troubleshoot-project-collaboration). Commit with the git identity linked to the Vercel account. Effect of `Co-Authored-By` trailers not verified: check first preview deploy.
- Default function region `iad1`; change to match Appwrite region (e.g. `syd1`) (https://vercel.com/docs/regions).
- Node 26 default, 24/22 available (https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).

## Human-input checklist
Appwrite project restore/create + API keys; Plaid signup + keys + Dwolla toggle + account-select; Dwolla sandbox signup + keys; Sentry project + login; Vercel import + env vars; approve: Next 16 upgrade, AU-field option.
