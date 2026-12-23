# Figma notes (Dash Bank)

Viewed logged out, view-only. No inspect panel: colours are by eye; hex values come from tutorial `tailwind.config.ts` (matching is inferred). Screenshots in `docs/research/figma/`. Figma says "Horizon": rename to "Dash Bank". Figma sample names/emails are placeholders.

Sections marked **Seen** = observed; **Inferred** = my reading.

## 1. Frames (Seen)
Page "🎨 Design" (page "🖼️ Thumbnail" = cover only). URL: design link + `?node-id=`.

| Frame | node-id | Size | Screenshot |
|---|---|---|---|
| Login | 8-1975 | 1440 wide | login.png |
| Signup | 10-5409 | 1440 wide | signup.png |
| Dashboard | 8-2978 | 1440×1048 | dashboard.png |
| My Banks | 8-4038 | 1440×960 | my-banks.png |
| Transaction History | 8-3679 | 1440×960 | transaction-history.png |
| Payment Transfer | 8-4940 | 1440 wide | payment-transfer.png |
| Select-Account-Menu | 8-4006 | 400×278 | select-account-menu-balance-cards.png |
| Balance-Card-01/02/03 | 8-3646 / 8-3657 / — | component | same |

**No mobile/tablet frames.** No link-bank, loading, empty, error, hover or filter-panel frames. Mobile design must follow tutorial responsive classes (Inferred).

## 2. Shared shell (Seen)
Sidebar: logo; **Search input**; Home, My Banks, Transaction History, Payment Transfer, Connect Bank; active = blue gradient pill (`#0179FE→#4893FF`), white text. Footer: avatar, name, email, logout icon, top divider.
Type (Inferred): Inter UI; serif (IBM Plex Serif) wordmark. Headings dark navy/gray-900, subtext gray-600.

## 3. Unbuilt screens / parts

### Home: Recent Transactions (dashboard.png) — Seen
- Header "Recent transactions" + outlined "View all" button (right).
- Underline tabs per bank: "Chase Bank" (active, blue), "Bank of America", "First Platypus Bank".
- Account summary strip (very light blue): round initials "CB", name, balance in blue, "savings" green pill (right).
- Table: Transaction (logo/avatar or initials + name) | Amount | Status | Date | Category. Grey header row.
- Amount: `- $15.00` red, `+ $88.00` green. (Figma shows one `- $18.99` in green; likely mistake.)
- Row tint: success = faint green, declined = faint red, processing = white.
- Status pill (dot+text): Processing grey, Success green, Declined red.
- Category badge (outlined pill+dot): Subscriptions blue, Deposit green, Income green, Groceries indigo, Food / "Food and dining" pink.
- Date format: "Wed 1:00pm".
- No pagination on Home.
- Balance box "+ Add bank". Right sidebar: gradient banner, avatar, name, email, "My Banks" + "+ Add bank", two stacked cards (front dark slate/pink VISA, back blue Mastercard), "**My budgets**" with kebab: Subscriptions "$25 left" (blue), "Food and booze" "$120 left" (pink), Savings "$50 left" (green), each icon + progress bar.

### My Banks (my-banks.png) — Seen
- H1 "My Bank Accounts"; sub "Effortlessly Manage Your Banking Activities".
- "Your cards" + kebab. 3-column grid, 6 cards.
- Card: bank name, copy icon **inside top-right**, wave lines, holder caps, "06/24", "1234 1234 1234 1234", Mastercard. Row 1 blue gradient, row 2 indigo/violet.
- Under each: "Spending this month" + "$2,840.40" + progress bar in card colour.

### Transaction History (transaction-history.png) — Seen
- H1 "Transaction history"; sub "Gain Insights and Track Your Transactions Over Time".
- Top-right "Select Account" dropdown (card icon, chevron).
- Blue banner: "Chase", "Chase Growth Savings Account", "●●●● ●●●● ●●●● 9999"; translucent box "Current Balance $41,382.80".
- Section "Transaction history" + "Apply filter" button (filter panel not designed).
- Same table as Home (avatars blank in this frame except "FV").
- Pagination: "← Previous", 1 2 3 … 8 9 10 (active has grey bg), "Next →".

### Bank dropdown (select-account-menu-balance-cards.png) — Seen
- White menu; rows: coloured initials circle (BA purple, CG blue, FB green), name, balance in blue, blue check on selected, dividers.
- Footer "+ Add new bank" with "⌘+" hint.
- Balance banner colour variants: green, purple, pink (plus blue). Inferred: colour per bank/account.

### Payment Transfer (payment-transfer.png) — Seen
- H1 "Payment Transfer"; sub "Please provide any specific details or notes related to the payment transfer".
- Two-column rows (label+help left, control right), dividers, section kebabs.
- "Transfer details" / "Enter the details of the recipient"
  - "Select Source Bank" / "Select the bank account you want to transfer funds from" → "Select Account" dropdown.
  - "Transfer Note (Optional)" / "Please provide any additional information or instructions related to the transfer" → textarea (sample "Dear John, …").
- "Bank account details" / "Enter the bank account details of the recipient"
  - "Recipient's Email Address" (sample john@gmail.com)
  - "Recipient's Bank Account Number" / placeholder "Enter the account number"
  - "Amount" (40000)
- Full-width (control column) gradient button "Transfer Funds". No success/error/sending states.

### Auth (built; for checking)
- Split layout: form left; right pale-blue panel with dashboard preview in dark device frame.
- Login: "Log in", "Welcome back! Please enter your details.", Email "Enter your email", Password "Enter your password", button "Login", "Don't have an account? Sign up".
- Signup: "Sign up", "Please enter your details.", First Name | Last Name ("ex: Doe"), Address "Enter your specific address", State "ex: NY" | Postal Code "ex: 11101", Date of Birth "yyyy-mm-dd" | SSN "ex: 1234", Email, Password, button "Sign up", "Don't have an account? Login" (copy bug; use "Already have…"). **No City field.**

## 4. Figma vs tutorial code
| Area | Figma | Tutorial |
|---|---|---|
| Table columns | no Channel | adds Channel; no avatars |
| Status | Processing/Success/Declined | derived from date (>2 days ago = Success); no Declined |
| Pagination | numbered, Previous/Next | "Prev  x / y  Next" |
| Home tabs/strip | as above | matches (`BankTabItem`, `BankInfo`) |
| Right sidebar | My budgets ($ left) | "Top categories" (counts) |
| Cards | VISA/dark + blue; copy icon on card; spend bar | blue only; balance on card, masked number, copy button *below* (sharable id); no spend bar |
| TH header | account dropdown + Apply filter | neither; subtitle "See your bank details and transactions." |
| Dropdown | initials, check, "Add new bank ⌘+" | label "Select a bank to display"; no initials/add |
| Transfer recipient | "Bank Account Number" | "Receiver's Plaid Sharable Id" |
| My Banks sub | "…Banking Activities" | "Effortlessly manage your banking activites." (typo) |
| Balance banner | colour variants | blue only |
| Signup | no City field | has City field (keep; Dwolla needs it — Inferred) |

### In Figma, never implemented by tutorial
Sidebar search; My budgets; Apply filter; account dropdown on TH; spending-this-month bars; kebab menus; transaction logos; Declined status; "Add new bank" in dropdown; numbered pagination; balance-banner/dropdown colours; VISA/dark card.
Inferred: treat as optional/stretch.

### In tutorial, not in Figma
Connect-bank (Plaid Link) step after sign-up; Channel column; mobile header + slide-out nav.

### Tutorial bugs seen (don't copy)
`MobileNav` renders literal "USER"; `Copy` renders `{title} test`; `sharaebleId` typo; `BankCard` console.logs account; right-sidebar "Add Bank" links to "/"; My Banks uses `key={accounts.id}`; transfer errors only console.logged.

## 5. FigJam app flow (Seen; flow-*.png)
```mermaid
flowchart TD
  A[Main Application] --> N[Create New Account]
  A --> E[Use Existing Account]
  E --> E1[Create email/password session] --> E2[Save session in cookie] --> E3[Get user collection from Appwrite] --> H
  N --> S1[Step 1: Account] --> S2[Step 2: Plaid] --> H[Step 3: Home] --> S4[Step 4: Transfer Funds]
```
**Step 1 Account**
- Appwrite: create user account → create email/password session → store session in cookies.
- Dwolla: create customer (profile for payments on their behalf) → get customer URL → derive customer ID.
- Store in Appwrite **User collection**: basic info (email, firstName, lastName, state, country, etc); account ID (from the email session); Dwolla customer URL and ID.

**Step 2 Plaid** (Plaid Link; needs a token to init client component)
1. Create link token → 2. pass to Plaid Link → 3. user connects bank → 4. get temporary public token → 5. exchange for permanent access token → 6. use access token to get bank account info → 7. processor:
   - generate processor token (access token + bank account id)
   - create Dwolla funding source with it (links Plaid-verified account)
   - store in Appwrite **Bank collection**: access token, Plaid bank account id, funding source URL, public (encrypted) bank account id (for payments).

**Step 3 Home** (after sign up/in; show connected accounts)
1. Appwrite Bank collection → account number + access token.
2. Pass to Plaid → name, balance, transactions, etc.

**Step 4 Transfer**
Submit form: provide user info; ask for receiver's **public bank account id**; make transfer:
1. Receiver: query Bank collection by public account number → access token, funding source URL, Plaid account id.
2. Sender: query Bank collection by selected bank document id → same three.
3. Dwolla transfer: sender funding source URL, receiver funding source URL, amount (2 decimals).
4. On success, store in Appwrite **Transaction collection**: name, amount, sender user id, sender bank id, receiver user id, receiver bank id.

(Small descriptive blurbs under the Appwrite/Dwolla/Plaid logos were not legible; generic service descriptions, Inferred.)

**Inferred:** flow confirms recipient field = public/sharable id, not a real account number. Access tokens are secrets: server-only.
