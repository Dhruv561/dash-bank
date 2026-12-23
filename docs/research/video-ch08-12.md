# Video notes B: chapters 8-12 (3:36:16 - ~5:25)

Tags: [V]=narrated, [R]=final repo, [F]=confirmed from video frame, [ext]=outside knowledge, verify against current docs, [?]=unclear.
Video is from 2024; dashboards/SDKs have likely changed.

## Ch 8: Plaid (3:36:16 - 4:21:07)

### Build order
1. 3:37 HUMAN: Plaid account (below), keys into .env.
2. 3:39 `npm i react-plaid-link`, `npm i plaid`.
3. 3:39 `lib/plaid.ts`: Configuration(basePath sandbox, headers PLAID-CLIENT-ID / PLAID-SECRET); export `plaidClient = new PlaidApi(...)`.
4. 3:42 `components/PlaidLink.tsx` (props user, variant), used in AuthForm once `user` exists. Variants: primary / ghost / default, all "Connect bank". To view it, instructor temporarily comments out the `user ?` condition (restore at 4:23).
5. 3:45 PlaidLink logic: token state; useEffect with inner async fn -> createLinkToken(user); onSuccess (useCallback, PlaidLinkOnSuccess) -> exchangePublicToken({publicToken,user}) -> router.push('/'); usePlaidLink({token,onSuccess}); button disabled until ready.
6. 3:52 `createLinkToken` in user.actions: client_user_id=user.$id, client_name, products ['auth'], language 'en', country_codes ['US']; returns {linkToken}.
7. 3:55 `exchangePublicToken` (pasted from README): itemPublicTokenExchange -> accountsGet -> accounts[0] -> processorTokenCreate(processor 'dwolla') -> addFundingSource -> createBankAccount -> revalidatePath('/').
8. 4:01 `lib/actions/dwolla.actions.ts` pasted from README; `npm i dwolla-v2`. Instructor: an error stays in browser for a while (no Dwolla env yet; getEnvironment throws until ch9).
9. 4:04 `createBankAccount` server action (createDocument in bank collection, ID.unique()). Destructure DATABASE_ID / USER_COLLECTION_ID / BANK_COLLECTION_ID from env at top of file.
10. 4:10 HUMAN: banks collection attributes (below).
11. 4:12 Rework signUp: "atomic" intent; `let newUserAccount` + throw if missing; createDwollaCustomer({...userData,type:'personal'}) + throw if missing; extractCustomerIdFromUrl; createDocument in users {...userData, userId: account.$id, dwollaCustomerId, dwollaCustomerUrl}; session cookie; return the DB user (not auth account).
12. 4:17 AuthForm builds explicit `userData` (firstName, lastName, address1, city, state, postalCode, dateOfBirth, ssn with `!`; email, password) so SignUpParams fields are non-optional.

### HUMAN: Plaid (3:36-3:39, 4:30-4:32)
1. plaid.com "Get started" -> onboarding: developer, email, full name, company (any), country, password.
2. Verify email. Production access not requested.
3. Developers -> Keys: copy client_id and **Sandbox** secret.
4. Developers -> Sandbox: test creds user_good / pass_good [F].
5. Developers -> Integrations -> find "Dwolla" -> **Enable** (toggle shows OFF until enabled) [F]. Said at 4:31; required before processor token works.

### Env introduced
```
PLAID_CLIENT_ID=
PLAID_SECRET=            # sandbox secret
PLAID_ENV=sandbox
PLAID_PRODUCTS=auth,transactions,identity   # caption garbled [?]
PLAID_COUNTRY_CODES=US,CA
```
[R]: PLAID_ENV / PRODUCTS / COUNTRY_CODES are never read; sandbox, ['auth'], ['US'] are hardcoded.

### HUMAN: Appwrite banks collection (4:09-4:12) [F]
Database "Bank" already has collections `users`, `banks`, `transactions` (created in ch6). banks -> Attributes, all String, size 2000, Required:
`accountId`, `bankId`, `accessToken`, `fundingSourceUrl`, `shareableId`
Plus Relationship: **One-way**, related collection `users`, attribute key **`userId`** (default is "users", must change), relation **Many to one**, on delete **Set NULL**.

### users collection fixes found by testing (4:25-4:27)
- Signup error "unknown attribute state": `state` missing. Add String, instructor says size 1000 [?], Required.
- Second error on `password`: was being spread into createDocument. Fix: `signUp({password, ...userData})`.
- Full users field set [R types]: userId, email, firstName, lastName, address1, city, state, postalCode, dateOfBirth, ssn, dwollaCustomerId, dwollaCustomerUrl (no password).

### Cleanup after a failed signup (4:25-4:28)
HUMAN: delete Appwrite auth user + sessions (and any DB doc), and **deactivate** the Dwolla sandbox customer. Else retry fails. Instructor first deletes all old auth users (4:20) since they lack DB docs.

## Ch 9: Dwolla env + first end-to-end (4:21:18 - ~4:32:58)

### HUMAN: Dwolla sandbox (4:22)
1. Create sandbox account (link in video description; [ext] accounts-sandbox.dwolla.com/sign-up): first/last name, business name (any), job title, email, password, country.
2. Verify email -> Overview -> left sidebar **Applications** -> copy Key and Secret.
3. Sandbox customers list is where test customers get deactivated.

### Env
```
DWOLLA_KEY=
DWOLLA_SECRET=
DWOLLA_BASE_URL=https://api-sandbox.dwolla.com   # unused by code
DWOLLA_ENV=sandbox                               # must be exactly sandbox|production or module throws
```

### Test values for signup (4:24)
| Field | Value |
|---|---|
| first/last/address/city | anything; zod: names min 3 chars; address, city max 50 |
| state | 2 letters: NY |
| postal code | 12345 (instructor: "around five"; zod 3-6) |
| date of birth | 1990-01-01, format YYYY-MM-DD |
| SSN | 4 digits, e.g. 1234 (last four) |
| password | instructor says 9 chars [?]; zod min 8 (Appwrite min 8) |
| email | unused one each time |

[ext] Dwolla personal customer: age 18+, DOB YYYY-MM-DD, 2-letter US state abbreviation, unique email per customer. Video never states the age rule; zod does not enforce any of this (worth adding).

### Fixes (4:28)
- Uncomment exchangePublicToken call in PlaidLink onSuccess.
- client_name used `user.name`; DB user has none -> `${firstName} ${lastName}`. [ext] Plaid caps client_name at 30 chars; use "Dash Bank".
- Restore `user ?` condition in AuthForm (4:23).

### Git (4:29-4:30)
Instructor adds env file to .gitignore only now, then commits "implement Plaid link and Dwolla". Upstream history has a "Delete .env" commit (eb59006), i.e. .env was committed at some point. For Dash Bank: verify `git check-ignore .env` BEFORE adding any key.

### Plaid Link sandbox flow (4:30-4:32)
Institution (Chase in video; frames show First Platypus Bank) -> Continue -> user_good/pass_good -> "Verify your identity" Get code -> Submit (prefilled) -> select accounts (checking + savings) -> accept terms -> Success -> redirected to `/`. A "Simulate OAuth experience with account selection step" checkbox appears [F].

## Ch 10: Real bank data (4:33:08 - 4:53:28)

### Build order
1. 4:34 `lib/actions/bank.actions.ts` pasted from README: getAccounts, getAccount, getInstitution, getTransactions. Transfer-transaction import/use (getTransactionsByBankId) **commented out** until later chapter.
2. 4:37 user.actions: getBanks({userId}) (Query.equal('userId',[userId])), getBank({documentId}) (Query on $id, documents[0]).
3. 4:40 `app/(root)/page.tsx`: getAccounts({userId: loggedIn.$id}); return if none; appwriteItemId = searchParams.id || data[0].appwriteItemId; getAccount. Feed TotalBalanceBox (accounts, totalBanks, totalCurrentBalance); RightSidebar (transactions, banks slice(0,2)). searchParams id, page.
4. 4:50 DoughnutChart: labels = account names, data = currentBalance.
5. 4:52 `<RecentTransactions accounts transactions appwriteItemId page>`; currentPage = Number(page) || 1.

### Bugs hit and fixed
- 4:43 $0 balance, "cannot read accessToken", invalid query on $id: logged-in user was the Appwrite auth object, not DB doc.
  - Add getUserInfo({userId}) (listDocuments users where userId equals; documents[0]).
  - getLoggedInUser returns getUserInfo(result.$id).
  - signIn was not setting the session cookie: set `appwrite-session` cookie (httpOnly, sameSite strict, secure) then return getUserInfo(session.userId).
- 4:47 `user.name` gone: replace with firstName (+ lastName) everywhere (Footer, profile card, greeting, BankCard userName; also `loggedIn.name`).
- 4:37 "sharable" spelling: instructor fixes narratively, but [R] still has `sharaebleId` in bank.actions getAccounts and BankCard Copy, while DB/types use `shareableId`. Pick `shareableId` everywhere.

## Ch 11: Recent transactions (4:53:58 - 5:20:50)

### Build order
1. 4:53 RecentTransactions.tsx: header, "View all" -> `/transaction-history/?id=${appwriteItemId}`.
2. 4:56 `npx shadcn-ui@latest add tabs` (old CLI; now `npx shadcn@latest add tabs` [ext]). Tabs defaultValue=appwriteItemId; one trigger + content per account.
3. 4:58 BankTabItem.tsx (README): active style; click sets ?id= via formUrlQuery, scroll:false. Needs `query-string` [R] (install not narrated in these chapters [?]).
4. 5:00 BankInfo.tsx (README): type "full"; getAccountTypeColors.
5. 5:02 TransactionsTable.tsx; `shadcn add table`. Columns: Transaction, Amount, Status, Date, Channel, Category (last two hidden < md). Header bg #f9fafb.
6. 5:06 Utils used: getTransactionStatus (newer than 2 days = "Processing" else "Success"), formatAmount, removeSpecialCharacters, formatDateTime. Debit -> "-" prefix.
7. 5:12 Row bg #FFFBFA (debit/negative) vs #F6FEF9; amount text #f04438 vs #039855; cell padding/widths.
8. 5:15 CategoryBadge using transactionCategoryStyles (constants) with default fallback.
9. 5:19 Add "Travel" style to constants (copy Success; bg-blue-500, text-blue-700, border #0047AB).

### Differences / latent bugs vs [R]
- getTransactions sets `type: payment_channel`, so type is never debit/credit for Plaid rows. [ext] Plaid amounts are positive for money OUT, so spending renders green/unsigned and income red. Fix: derive type from sign.
- getTransactions: no cursor in transactionsSync; overwrites instead of appending; `has_more` true would loop forever. Implement cursor + concat.
- `category: transaction.category[0]` is legacy [ext]; new Plaid accounts may only return personal_finance_category, so badges may be blank.
- Channel cell lacks `max-md:hidden` (header has it); classes `!over:bg-none` (meant hover) and `!border-b-DEFAULT` are dubious.
- Pagination in [R] RecentTransactions comes in a later chapter.
- getAccount at this stage excludes transfer transactions; [R] merges them and sorts by date.

## Ch 12: Multiple banks (5:20:50 - ~5:25)

### Build order
1. Add `<PlaidLink user={user}/>` (no variant) to Sidebar.
2. Style default (.plaidlink-default) and ghost (.plaidlink-ghost) variants: connect-bank.svg 24px + label; ghost label shows only on xl.
3. Test: connect second (Chase, user_good/pass_good, savings).

### Gotchas
- 5:23 "Creating a funding source failed: duplicate resource / bank already exists" = same account already a Dwolla funding source. Second account showed up after a delay/reload.
- 5:24 New tab's transactions empty on first load, appear later (Plaid sandbox lag; [ext] first transactionsSync may return nothing; products is only ['auth']. Consider adding 'transactions').
- Only accounts[0] of the selected accounts is ever saved (exchange + getAccounts). Selecting checking+savings yields one. Re-linking the same institution picks a specific first account and can hit the duplicate error. Decide: save all, or restrict Link to one account.
- [R] typo `hiddenl` in ghost variant. MobileNav still has literal "USER" text and no PlaidLink. RightSidebar "Add Bank" links to "/" (does not open Link).
- DoughnutChart has only 3 colours.

## Cross-cutting issues for the Dash Bank plan
- Env naming: README says APPWRITE_SECRET; code and .env.example use NEXT_APPWRITE_KEY. .env.example also has unused APPWRITE_ITEM_COLLECTION_ID. APPWRITE_TRANSACTION_COLLECTION_ID needed later.
- Security (tutorial shortcuts): SSN + Plaid access_token stored plaintext; full user (incl. SSN) and bank docs can reach client components; shareableId is just base64 (btoa), not encryption; lock collection permissions to server key.
- signUp is not actually atomic: no rollback of Appwrite user / Dwolla customer on failure.
- addFundingSource builds on-demand authorization `_links` but createFundingSource does not send them.
- Actions swallow errors (console only), so UI fails silently; check terminal.
