# Source repo analysis: adrianhajdin/banking ("Horizon"), HEAD eb59006 "Delete .env"
Read statically only; nothing installed/run. Line refs = source repo unless prefixed `dash:`. "verify" = external-API behaviour not provable from code.

## 0. Headlines
1. **Locale clash**: dash-bank form is Australian (VIC, 4-digit postcode, DD/MM/YYYY, `taxFileNumber`, `address`); source sends US KYC (`address1`, `ssn`, 2-letter state, YYYY-MM-DD) to Dwolla and Plaid `US`. Dwolla is US-only (domain knowledge, verify). DECISION NEEDED before sign-up work: US sandbox fields (recommended) vs AU UI + mapped fake US data vs drop Dwolla. Never collect real TFN/SSN.
2. Server actions have no auth/ownership checks; access tokens reach browser. Do not copy as-is.
3. Source `.gitignore` does NOT ignore `.env` (only `.env*.local`). dash-bank does (`dash:.gitignore:30`). Keep it.

## 1. File map (LOC)
Entry/pages
- app/layout.tsx (32): root; fonts Inter + IBM Plex Serif; metadata; `dynamic='force-dynamic'`. -> globals.css
- app/(root)/layout.tsx (31): auth gate `getLoggedInUser` -> redirect /sign-in; Sidebar, MobileNav.
- app/(root)/page.tsx (56) `Home`: getLoggedInUser, getAccounts, getAccount -> HeaderBox, TotalBalanceBox, RecentTransactions, RightSidebar. Reads ?id, ?page.
- app/(root)/my-banks/page.tsx (39): getAccounts -> BankCard[].
- app/(root)/transaction-history/page.tsx (74): getAccounts, getAccount; 10/page; TransactionsTable, Pagination.
- app/(root)/payment-transfer/page.tsx (30): getAccounts -> PaymentTransferForm.
- app/(auth)/layout.tsx (24): split screen + auth-image. sign-in/page (10), sign-up/page (10) -> AuthForm type.
- app/api/sentry-example-api/route.js (9), app/global-error.jsx (19): Sentry demo/capture.

lib
- appwrite.ts (44): `createSessionClient` (cookie `appwrite-session`), `createAdminClient` (API key; account, database, user). node-appwrite, next/headers.
- plaid.ts (12): `plaidClient`, basePath hard-coded sandbox.
- actions/user.actions.ts (294): getUserInfo, signIn, signUp, getLoggedInUser, logoutAccount, createLinkToken, createBankAccount, exchangePublicToken, getBanks, getBank, getBankByAccountId. -> appwrite, plaid, utils, dwolla.actions.
- actions/bank.actions.ts (184): getAccounts, getAccount, getInstitution, getTransactions. -> plaid, transaction.actions, user.actions.
- actions/dwolla.actions.ts (114): createFundingSource, createOnDemandAuthorization, createDwollaCustomer, createTransfer, addFundingSource. Module-level `Client`; `getEnvironment` throws at import if DWOLLA_ENV invalid.
- actions/transaction.actions.ts (60): createTransaction (defaults channel 'online', category 'Transfer'), getTransactionsByBankId.
- utils.ts (210): cn, formatDateTime, formatAmount, parseStringify, removeSpecialCharacters, formUrlQuery (uses window), getAccountTypeColors, countTransactionCategories, extractCustomerIdFromUrl, encryptId/decryptId (btoa/atob), getTransactionStatus, authFormSchema.

components
- AuthForm (175, client): signIn/signUp; after signUp shows PlaidLink. -> CustomInput, ui/{button,form,input}.
- CustomInput (44): RHF field typed from authFormSchema('sign-up').
- PlaidLink (73): createLinkToken on mount, exchangePublicToken on success; variants primary|ghost|default. -> react-plaid-link.
- Sidebar (59, client): sidebarLinks, PlaidLink, Footer. MobileNav (83): Sheet, Footer (no PlaidLink; literal "USER" text line 72).
- Footer (38): user initial/email, logoutAccount.
- HeaderBox (16), AnimatedCounter (17, react-countup), DoughnutChart (37, chart.js), TotalBalanceBox (30) -> previous two.
- RightSidebar (83): profile, 2 BankCards, top categories -> BankCard, Category, countTransactionCategories.
- BankCard (67) -> Copy (65, clipboard shareable id).
- Category (37) -> ui/progress (custom `indicatorClassName` prop), constants.topCategoryStyles.
- RecentTransactions (75) -> ui/tabs, BankTabItem (37), BankInfo (74), TransactionsTable (90), Pagination (64).
- TransactionsTable -> ui/table, constants.transactionCategoryStyles, utils; internal CategoryBadge.
- PaymentTransferForm (255) -> BankDropdown (84, ui/select), ui/{form,input,textarea,button}, createTransfer, createTransaction, getBank, getBankByAccountId, decryptId.
- components/ui: button form input label sheet select table tabs textarea progress.

Other
- constants/index.ts (143): sidebarLinks, topCategoryStyles, transactionCategoryStyles; unused TEST_USER_ID, TEST_ACCESS_TOKEN, ITEMS (committed sandbox tokens; don't copy).
- types/index.d.ts (330): ambient globals for all above.
- tailwind.config.ts (109), app/globals.css (378, component classes), components.json, next.config.mjs, tsconfig (strict, `@/*`), .eslintrc.json, postcss, sentry.{client,server,edge}.config.ts, .env.example, README (1629, includes code snippets for user/bank/dwolla actions and several components), public/icons/*.

## 2. Data flows
**Sign-up**: AuthForm.onSubmit -> `signUp({password,...userData})` (user.actions:55): createAdminClient -> account.create(ID.unique, email, password, "first last") -> `createDwollaCustomer({...userData,type:'personal'})` (POST customers, returns Location URL) -> `extractCustomerIdFromUrl` -> database.createDocument(users, {...userData, userId: authId, dwollaCustomerId, dwollaCustomerUrl}) -> createEmailPasswordSession -> cookie set (httpOnly, sameSite strict, secure) -> returns full user doc -> AuthForm setUser -> PlaidLink.

**Sign-in**: `signIn` -> createEmailPasswordSession (admin client) -> cookie -> getUserInfo(session.userId) -> router.push('/').

**Current user**: getLoggedInUser -> createSessionClient().account.get() -> getUserInfo (list users where userId = auth id).

**Plaid link/exchange**: PlaidLink useEffect -> `createLinkToken(user)` (client_user_id=user.$id, client_name=user's full name, products ['auth'], US, en) -> usePlaidLink -> onSuccess(public_token) -> `exchangePublicToken({publicToken,user})`: itemPublicTokenExchange -> accessToken,item_id -> accountsGet -> **accounts[0] only**.

**Processor token -> funding source**: processorTokenCreate(access_token, account_id, 'dwolla') -> `addFundingSource({dwollaCustomerId, processorToken, bankName})` -> createOnDemandAuthorization (POST on-demand-authorizations, _links) -> createFundingSource (POST customers/{id}/funding-sources {name, plaidToken}; `_links` passed in but not sent) -> Location URL -> `createBankAccount({userId:user.$id, bankId:itemId, accountId, accessToken, fundingSourceUrl, shareableId: encryptId(accountId)})` -> revalidatePath('/') -> client router.push('/'). Needs Plaid-Dwolla integration enabled in Plaid dashboard (verify).

**getAccounts({userId:user.$id})**: getBanks -> per bank in parallel: accountsGet -> accounts[0] -> getInstitution(item.institution_id) -> {id, availableBalance, currentBalance, institutionId, name, officialName, mask, type, subtype, appwriteItemId: bank.$id, sharaebleId (sic)} -> {data, totalBanks, totalCurrentBalance}.

**getAccount({appwriteItemId})**: getBank -> accountsGet -> getTransactionsByBankId(bank.$id) (two queries: senderBankId, receiverBankId; concat) mapped to {id,name,amount,date:$createdAt,paymentChannel,category,type: sender==bank?'debit':'credit'} -> getInstitution -> getTransactions -> merge, sort date desc -> {data, transactions}.

**getTransactions({accessToken})**: loop `transactionsSync` with no cursor; `transactions = added.map` (overwrite) -> {id,name,paymentChannel,type:payment_channel,accountId,amount,pending,category:category?.[0],date,image:logo_url}.

**Transfer**: PaymentTransferForm.submit (CLIENT orchestrates) -> decryptId(sharableId) -> getBankByAccountId (null unless total===1) -> getBank(senderBank) -> createTransfer({source/destination fundingSourceUrl, amount string}) (POST transfers, USD) -> createTransaction({name, amount, senderId: senderBank.userId.$id, senderBankId, receiverId: receiverBank.userId.$id, receiverBankId, email}) -> reset, push('/').

**Sign-out**: Footer.handleLogOut -> `logoutAccount`: session client -> cookies().delete -> account.deleteSession('current'). Returns undefined, so `if(loggedOut) router.push` never fires (Footer:9-12). Any redirect relies on Next re-rendering after cookie mutation (verify).

## 3. Appwrite schema (no schema/setup script in repo; inferred)
Auth: email/password users, name. API key needs sessions + users + databases scopes (verify exact names).

**users**
| attr | type | req | source |
|userId (auth $id)| string | yes | query key |
|email| email/string | yes |
|firstName, lastName| string | yes |
|address1| string(50) | yes |
|city| string | yes |
|state| string(2) | yes |
|postalCode| string(3-6) | yes |
|dateOfBirth| string YYYY-MM-DD | yes |
|ssn| string | yes | plaintext; recommend not storing |
|dwollaCustomerId| string | yes |
|dwollaCustomerUrl| url | yes |
password not stored (destructured out).

**banks**
| userId | relationship -> users (inferred: `.userId.$id` used, PaymentTransferForm:75,77; written as user doc $id) | yes |
| bankId (Plaid item_id), accountId | string | yes |
| accessToken | string | yes (plaintext) |
| fundingSourceUrl | url | yes |
| shareableId | string | yes |

**transactions**
| name (note) | string | yes |
| amount | string (TS type + written as string) | yes |
| senderId, senderBankId, receiverId, receiverBankId | string | yes |
| email | string | yes |
| channel | string ('online') | default |
| category | string ('Transfer') | default |
$createdAt used as date.

Indexes (key): users.userId (unique); banks.userId, banks.accountId (unique advisable); transactions.senderBankId, transactions.receiverBankId. $id lookup needs none.
Verify: current Appwrite may restrict querying relationship attributes and may not expand relationships by default. A plain string `banks.userId` avoids both (then fix `.userId.$id`). node-appwrite 21 (dash) uses object params and "tables" naming; source is v12 positional.

## 4. Env vars
| var | read at | client-exposed |
|NEXT_PUBLIC_APPWRITE_ENDPOINT| lib/appwrite.ts:8,28 | NEXT_PUBLIC prefix (inlinable); only server code references |
|NEXT_PUBLIC_APPWRITE_PROJECT| appwrite.ts:9,29 | same |
|NEXT_APPWRITE_KEY| appwrite.ts:30 | no (secret) |
|APPWRITE_DATABASE_ID| user.actions:14, transaction.actions:8 | no |
|APPWRITE_USER_COLLECTION_ID, APPWRITE_BANK_COLLECTION_ID| user.actions:15-16 | no |
|APPWRITE_TRANSACTION_COLLECTION_ID| transaction.actions:9 | no |
|PLAID_CLIENT_ID, PLAID_SECRET| plaid.ts:7-8 | no |
|DWOLLA_KEY, DWOLLA_SECRET, DWOLLA_ENV| dwolla.actions:6,22-23 | no |
In .env.example but never read: NEXT_PUBLIC_SITE_URL, APPWRITE_ITEM_COLLECTION_ID, PLAID_ENV, PLAID_PRODUCTS, PLAID_COUNTRY_CODES, DWOLLA_BASE_URL.
README env block says `APPWRITE_SECRET`; code wants `NEXT_APPWRITE_KEY`. Sentry DSN is hard-coded (no env).
dash .env.example = source minus APPWRITE_ITEM_COLLECTION_ID; values are empty/public defaults.

## 5. Packages (locked)
next 14.2.3, react 18, node-appwrite 12.0.1 (dash ^21.1.0), plaid 23.0.0 (dash missing), react-plaid-link 3.5.1 (missing), dwolla-v2 3.4.0 (missing; no bundled TS types, verify), zod 3.23.4 (dash ^4.2.1), react-hook-form 7.51.3 (dash ^7.68), @hookform/resolvers ^3 (dash ^5), @sentry/nextjs 7.112.2 (missing), chart.js ^4, react-chartjs-2 ^5, react-countup ^6.5, query-string ^9, lucide-react ^0.374, cva, clsx, tailwind-merge, tailwindcss ^3.4, tailwindcss-animate, typescript 5, eslint 8.
Radix: dialog, label, slot (dash has); progress, select, tabs (missing).
shadcn to add: select, table, tabs, textarea, progress (re-apply `indicatorClassName`). Present: button, form, input, label, sheet.
Consider: Next 14.2.3 has published security advisories (e.g. middleware bypass CVE-2025-29927) - upgrade to patched release (verify).

## 6. Bugs / security
Critical
- No auth/ownership in any server action. Exported in "use server" files = callable endpoints: getUserInfo (user.actions:19), getBanks:247, getBank:263, getBankByAccountId:279 return accessToken/fundingSourceUrl/PII for any id; createBankAccount:154 writes arbitrary record.
- PaymentTransferForm:57-68 calls getBank*/createTransfer from client: access tokens + funding URLs reach browser; createTransfer (dwolla:66) accepts arbitrary source/destination; createTransaction:12 accepts arbitrary records. Move to one server action that derives sender from session.
- createLinkToken:134 / exchangePublicToken:185 trust client-supplied `user` (id, dwollaCustomerId).
- getTransactions (bank.actions:150) takes raw accessToken from caller.
- IDOR: `?id=` -> getAccount (page.tsx:18-20; transaction-history:19-21; bank.actions:67) no ownership check.
- shareableId = btoa(accountId) (utils:182): reversible encoding, not secret.
- accessToken stored plaintext (user.actions:173); ssn/DOB stored plaintext (:85).
- Full user doc (incl. ssn) returned to client (:102, :115) and passed to client components Sidebar/MobileNav/PlaidLink, so serialized to browser.
Functional
- getTransactions: no cursor, overwrite (bank.actions:159-178); has_more=true => same page forever (infinite loop); else only first page.
- Products ['auth'] only (user.actions:141) yet transactionsSync used: add 'transactions' (verify).
- Only accounts[0] linked/read (user.actions:203; bank.actions:30,76).
- signUp not atomic (:63-100): Dwolla/DB failure leaves orphan auth user; retry then fails on email.
- Errors swallowed (try/console, return undefined) throughout; parseStringify(undefined) throws; UI shows nothing (AuthForm:78). exchange failure still redirects (PlaidLink:24-29). `throw Error` (user.actions:223).
- getAccounts/getAccount failure: pages `return` blank (page.tsx:15); my-banks and payment-transfer assume loggedIn. getAccount with no banks errors.
- Amount sign: Plaid positive = money out (verify), but table colors by type==debit / leading '-' (TransactionsTable:47-65) and Plaid rows have type=payment_channel (bank.actions:169) => spending shows green/positive.
- Transfer amount: only string min length 4 (PaymentTransferForm:32): "abcd", "-100" pass client; no balance check; no idempotency; button not disabled while loading (:240); Dwolla success + DB fail = money moved, unrecorded. Self-transfer not blocked.
- "Note (Optional)" requires 4 chars (:31). Recipient email never verified against recipient.
- BankDropdown: form senderBank empty until user changes selection though a bank shows as selected (:24,:38); defaultValue uses .id but items use appwriteItemId (:44 vs :69); crashes with zero accounts (:56); relative img src "icons/..." (:51; Footer:33).
- `sharaebleId` typo (bank.actions:48, BankCard:63) vs type `shareableId`; Copy renders literal " test" (Copy:26).
- AnimatedCounter decimal="," (:10) -> wrong format. my-banks key={accounts.id} undefined (:28). DoughnutChart 3 colours only. RightSidebar "Add Bank" links "/" (:34). Date status "Success" purely by age (utils:190). `"loan "` type typo (types:98). HeaderBox fine.
Hygiene
- next.config ignoreBuildErrors + ignoreDuringBuilds (:4-9). Keep dash config clean.
- console.log(account) in BankCard:9 (PII); raw error objects logged.
- Sentry: someone else's DSN, tracesSampleRate 1, replay (sentry.*.config). Don't copy.
- Committed test tokens/ids in constants:25-59.
- No middleware, rate limiting, tests, or CI. Cookie `secure:true` on http://localhost may fail in Safari (verify).

## 7. Feature dependency graph
F0 foundation (tooling, .gitignore, env, types, shadcn) 
F1 Appwrite setup (human) -> F2 auth (sign up/in/out, gate)  [Dwolla account (human) also needed by sign-up]
F2 -> F3 shell (sidebar, mobile nav, footer)
F2 + Plaid/Dwolla accounts (human) -> F4 Plaid link + Dwolla funding source
F4 -> F5 accounts data layer (getAccounts/getAccount/Transactions; + createTransaction/getByBank)
F5 -> F6 home (balance, chart, recent tx, pagination), F7 right sidebar/categories, F8 my banks, F9 transaction history
F5 + F6 table + F8 shareable id -> F10 transfer
F11 (optional) Sentry, deploy.
Static UI for F3/F6/F7 can precede data with mocks.

| feature | files | LOC |
|F0| types, constants, utils, tailwind, globals, config | ~1180 (mostly exists) |
|F2 auth| AuthForm, CustomInput, 3 auth files, appwrite, auth half of user.actions, root layout | ~450 |
|F3 shell| Sidebar, MobileNav, Footer, HeaderBox | ~200 |
|F4 link| PlaidLink, plaid.ts, dwolla.actions, link half of user.actions | ~330 |
|F5 data| bank.actions, transaction.actions, getBank* | ~300 |
|F6 home| page, TotalBalanceBox, AnimatedCounter, DoughnutChart, RecentTransactions, BankTabItem, BankInfo, TransactionsTable, Pagination | ~480 |
|F7 sidebar| RightSidebar, BankCard, Category, Copy | ~250 |
|F8 my banks| page | ~40 |
|F9 history| page | ~75 |
|F10 transfer| page, PaymentTransferForm, BankDropdown | ~370 (+server-side rewrite) |
|F11 sentry| 5 files | ~110 |
All small; each fits one session. F4 and F10 carry the integration risk.

## 8. dash-bank vs source
Missing: LICENSE; app/api/sentry-example-api; app/global-error.jsx; sentry.*.config.ts; components BankDropdown, BankInfo, BankTabItem, Category, Copy, Footer, Pagination, PaymentTransferForm, PlaidLink, RecentTransactions, TransactionsTable; ui progress/select/table/tabs/textarea; lib/plaid.ts; actions bank/dwolla/transaction.
Present but different: lib/actions/user.actions.tsx (note .tsx; untracked; signIn empty stub, signUp auth only, no Dwolla/DB, no logout); lib/appwrite.ts (untracked, ~same); AuthForm (Dash branding, AU fields, sign-in commented out, console.logs form data incl. password+TFN - remove); utils/types (address, taxFileNumber, sharableId spelling vs source shareableId: pick one); (root)/layout + page use hardcoded mock user/data; RightSidebar (no categories); BankCard (no Copy); DoughnutChart (mock data); Sidebar (imports `next/Image`, unused `link` from fs; no PlaidLink/Footer); MobileNav; globals.css (responsive tweaks - keep; lacks footer_*-mobile classes); constants lacks Travel style; auth layout is bare <main> (no split screen/auth image); package.json lacks plaid/dwolla/react-plaid-link/radix progress|select|tabs/sentry; .gitignore adds `.env` (keep); next.config clean (keep); public/icons identical except auth-image.svg.
Keep "Dash Bank" branding (app/layout, AuthForm, Sidebar, MobileNav).
