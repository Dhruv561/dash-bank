# Video notes C: ch 13-18 (+ setup steps they depend on from ch 6-12)

Sources: transcripts 13-18 (some of 6-12), final repo code. Tags: **[video]** narrated, **[repo]** read in final code, **[inferred]** my reading/knowledge, not shown; verify.

## Ch 13 Transaction history (5:25:47-5:33:21)
1. 5:25:47 page wrapper `.transactions` + `HeaderBox` header.
2. 5:26:49 account panel: read `searchParams {id, page}`; copy home's data fetch (logged-in user, getAccounts, getAccount); show name, official name, masked number.
3. 5:29:51 current balance box.
4. 5:30:54 reuse `TransactionsTable` with `account.transactions`.
5. 5:31:54 home "View all" -> `/transaction-history/?id=<appwriteItemId>`.

## Ch 14 My Banks (5:33:21-5:41:48)
1. 5:33:21 header, "Your cards", flex-wrap of `BankCard` per account.
2. 5:36:23 show real `mask`; card links to transaction history. Tries min-width 325px, then removes it.
3. 5:38:26 `Copy` component (code from README) shows shareable ID on card when `showBalance`.
- Bug 5:39-5:41: ID not showing because property is misspelled `sharaebleId` (narrator blames DB save; in repo the typo is in `bank.actions.ts` mapping + BankCard; the DB attribute written is `shareableId`). Left unfixed; breaks build at deploy.
- 6:10:23 (later): card top shows user name; changed to `account.name`. Bottom-left still user name.

## Ch 15 Transfer (5:41:48-6:02:46)
1. 5:41:48 page + header. 5:43:49 `PaymentTransferForm` (client, ~250 lines from README; not refactored to CustomInput).
2. 5:44:50 `BankDropdown` (README); `shadcn add select`, `textarea`.
3. 5:45:51 `getBankByAccountId` (null unless exactly 1 match).
4. 5:46:53 page fetches accounts, passes to form (transaction action commented out meanwhile). 5:48:54 white bg on dropdown.
5. 5:49:55 `transaction.actions.ts` `createTransaction` (channel `online`, category `Transfer`).
6. 5:51:56 **manual Appwrite step** (below).
7. 5:54:58 build error "can't resolve fs": file missing `"use server"` (also import filename needed `.actions` with the s).
8. 5:55:58 test; 5:58:44 `getTransactionsByBankId` (two queries: senderBankId, receiverBankId, merged); 6:01:44 un-comment merge into getAccount; sender shows debit, receiver credit.
- Balance does not change immediately; narrator says 1-2 days. Transfers show "Processing" (that label is only date < 2 days old, **[repo]** not Dwolla status; flips to "Success" even if Dwolla fails).

## Ch 16 = transcript 16 is real-time transactions
Covered in 5:57:44-6:02:46 above. No webhooks/live updates; "real-time" = transfer records appear on reload. Dwolla dashboard check: **Customers -> open the sender customer -> transaction list** (not the top-level Transactions page, which was empty for them) (5:57:44). Narrator had 3 from repeated tests.

## Ch 17 Pagination and categories (6:03:18-6:18:34)
1. 6:03:18 `Pagination` (README), URL `?page=`.
2. 6:04:18 10 rows/page math + slice in RecentTransactions; 6:08:23 same in history page; show only if totalPages > 1. Page param must be `Number()`.
3. 6:09:23-6:11:23 card name fix.
4. 6:11:23 "Top categories" in RightSidebar via `countTransactionCategories` util.
5. 6:13:27 `Category` component (README); `shadcn add progress`.
- Bug 6:14:30: empty array; sidebar was passed `accounts.transactions`, should be `account.transactions`.
- 6:16:33 named vs default export mismatch.
- 6:17:33 add `indicatorClassName` prop to shadcn `ui/progress.tsx` (merge with `cn`).
- Narration mentions "money left" style; final shows only a count and share of total, selected account only.

## Ch 18 Deploy (6:18:34-6:29:39)
1. Commit + push to GitHub.
2. **Human:** vercel.com -> Add New Project -> Import repo -> preset Next.js -> paste all env vars (whole .env) -> Deploy. `NEXT_PUBLIC_SITE_URL` updated after first build.
3. Fail 1 (6:20:34): TS error from the deliberate `sharableId` misspelling. Instructor's "fix": `typescript.ignoreBuildErrors` + `eslint.ignoreDuringBuilds` in next.config.mjs. **Don't copy; fix the types, run `npm run build` locally before PR.**
4. Fail 2 (6:22:35): "Dynamic server usage ... used cookies" on all authed routes. Fix: `export const dynamic = 'force-dynamic'` in root `app/layout.tsx`. Same log warns missing Sentry auth token.
5. 6:23:35 deploy succeeds. **Human:** Visit -> copy domain (no `/sign-in`) -> Settings -> Environment Variables -> set `NEXT_PUBLIC_SITE_URL` to it.
6. 6:24:35 **Human:** add `SENTRY_AUTH_TOKEN` (narrator says "sentry auth token"; copy value from local `.sentryclirc`, written by Sentry wizard; captions garbled) -> Save -> Deployments -> **Redeploy** latest (env changes need it).
7. 6:25:35 smoke test on prod: sign up with a **new email** (same Appwrite/Plaid/Dwolla as local) -> Link: Chase, `user_good`/`pass_good`, checking -> home, history pagination, My Banks, transfer page, mobile. Transfer NOT tested on prod.
- **[repo]** `NEXT_PUBLIC_SITE_URL` is not referenced in app/components/lib.

## Manual account/dashboard setup
### Appwrite (ch 6, 8, 15)
- **Human:** account, project (pick region), copy project ID; create API key (server secret) -> `NEXT_APPWRITE_KEY`. Scopes: captions don't show; **[inferred]** need users, sessions, databases/collections/attributes/documents.
- **[inferred]** Endpoint may be region-specific now; copy from console, don't assume `https://cloud.appwrite.io/v1`.
- Database; collections `users`, `banks`, `transactions` (no items collection). Copy IDs.
- `users` attributes (ch 6/8, see those chapters for full list): all sign-up fields except password, plus `userId`, `dwollaCustomerId`, `dwollaCustomerUrl`. Forgetting `state` caused "unknown attribute" (4:25:20).
- `banks` (4:09:56-4:11:57): `accountId`, `bankId`, `accessToken`, `fundingSourceUrl`, `shareableId` (string 2000, required); `userId` = **relationship** to users, one-way, many-to-one, key renamed `userId`, on delete set null. Transfer code reads `bank.userId.$id`.
- `transactions` (5:52-5:54), all string, required: `name` 100, `amount` 100, `channel` 100, `category` 100, `senderId` 1000, `receiverId` 1000, `senderBankId` 1000, `receiverBankId` 1000, `email` 100 (narrator first says could be optional, then sets required).
- **[inferred]** Current Appwrite UI says "tables/columns/rows"; may not return relationship objects by default. Verify against SDK version.

### Plaid (ch 8, 9)
- **Human:** dashboard.plaid.com account, verify email; Developers -> Keys: client_id + **sandbox** secret. No production request.
- **Human (4:31:29):** Integrations -> Dwolla -> **Enable**. Without it processor token fails.
- Sandbox login: Developers -> Sandbox; `user_good` / `pass_good` (code step: any submit).

### Dwolla (ch 9)
- **Human (4:22:18):** sandbox account, verify email; left sidebar **Applications** -> copy Key and Secret. `DWOLLA_BASE_URL=https://api-sandbox.dwolla.com`, `DWOLLA_ENV=sandbox` (code throws at import on other values).
- Cleanup after failed sign-up (4:25:20-4:27:23): deactivate the Dwolla customer, delete Appwrite auth user/sessions/docs.
- **Sandbox processing [inferred, NOT in video]:** sandbox bank transfers stay `pending` until simulated. In dashboard-sandbox.dwolla.com use the "Process Bank Transfers" button (or `POST /sandbox-simulations`); may need running twice (debit leg, then credit). Check current Dwolla docs. Even processed, Plaid sandbox balances won't move (separate systems).

### Sentry (ch 7, 3:24-3:35)
- **Human:** account + Next.js project; run wizard (interactive browser login; SaaS, Vercel yes, example page yes).
- **[repo]** DSN hardcoded in 3 `sentry.*.config.ts`, org `jsm-x9`/project `javascript-nextjs` in next.config.mjs: replace with own. Don't copy.

### Env vars [repo .env.example]
`NEXT_PUBLIC_SITE_URL`; `NEXT_PUBLIC_APPWRITE_ENDPOINT`, `NEXT_PUBLIC_APPWRITE_PROJECT`, `APPWRITE_DATABASE_ID`, `APPWRITE_USER_COLLECTION_ID`, `APPWRITE_BANK_COLLECTION_ID`, `APPWRITE_TRANSACTION_COLLECTION_ID`, `NEXT_APPWRITE_KEY` (`APPWRITE_ITEM_COLLECTION_ID` unused); `PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ENV`, `PLAID_PRODUCTS`, `PLAID_COUNTRY_CODES` (last three not read by app code; sandbox hardcoded in lib/plaid.ts); `DWOLLA_KEY`, `DWOLLA_SECRET`, `DWOLLA_BASE_URL`, `DWOLLA_ENV`; plus `SENTRY_AUTH_TOKEN`.

**Secrets:** upstream `.gitignore` covers only `.env*.local`, NOT `.env`; video adds `.env` only at 4:30:27 while saying they'll "remove it later" (upstream has a "Delete .env" commit). Ignore `.env*` (except `.env.example`) and `.sentryclirc` before first commit.

## Manual end-to-end transfer test
Video only did own checking -> own savings (5:55:58-6:02:46). Two-user version below is **[inferred]** from code.
1. User A (normal window): sign up (2-letter state, 5-digit zip, DOB `YYYY-MM-DD` adult, SSN `1234`, password 8+, unique email), link Chase `user_good`/`pass_good`, checking.
2. User B (private window/other browser): same, different email, savings. (**Uncertain** whether Dwolla flags the same sandbox bank across customers; video's "duplicate resource" at 5:23:52 was same user re-adding.)
3. B: My Banks -> copy shareable ID.
4. A: Payment Transfer -> **explicitly pick source bank in dropdown** -> note (4+ chars), B's email, B's ID, amount `10.00` -> Transfer Funds. Expect redirect to `/`.
5. Checks: A history shows -$10.00 debit, Processing; B history shows +$10.00 credit; Appwrite `transactions` has 1 doc with right 4 IDs; Dwolla sandbox -> Customers -> A -> transfer pending; process -> status processed. Balances unchanged.
6. Negative: bad ID, amount `abc`/`-5`, own bank as receiver. Code has no handling (silent console error).

## Gotchas not (or barely) flagged by instructor [repo]
- Dropdown shows first account but form value stays empty until changed -> "Please select a valid bank account". Narrator blamed missing decimals (5:57:00); amount rule is `min(4)` chars ("10" fails, "abcd" passes). Captions unclear which message they saw.
- **Security:** `getBank`/`getBankByAccountId` are server actions called from the client, returning Plaid `accessToken` to the browser; `createTransfer`/`createTransaction` callable with arbitrary args, no auth/ownership check; shareable ID is just base64. Real project: one server action that takes (sourceId, shareableId, amount) and checks session.
- Transfer is not atomic; Dwolla success + Appwrite failure = unrecorded money. Errors swallowed.
- `getTransactions` loops `transactionsSync` with no cursor, overwrites list: can loop forever if `has_more`. Also sandbox data may be empty on first load (cf. 5:23:52 delay). Link token requests only `auth` product.
- Only `accounts[0]` of a linked item is stored.
- `Copy` renders `{title} test` (debug leftover); `BankCard` has `console.log(account)` (access-token-free, but remove). `getAccount` result has no shareable ID field.
- MyBanks `key={accounts.id}` (undefined key bug).
- Plaid positive amount = money out, but table colours by sign/`debit`: sandbox spending appears green.
- Rename: "Horizon" still in layout metadata and AuthForm of source; use Dash Bank.

## Narration vs final repo
- Video leaves `sharaebleId` typo; repo still has it (`sharaebleId` in bank.actions/BankCard), build errors suppressed. DB field `shareableId`; form field `sharableId`. Appwrite attribute name must match code: **use `shareableId`** (captions say "sharable ID").
- History page: narrated `section`, repo `div`.
- Narrator suggests CustomInput refactor of transfer form; repo didn't.
- Repo ships Sentry example API route; remove.
