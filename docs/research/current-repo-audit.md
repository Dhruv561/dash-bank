# dash-bank audit (tree as is, 2026-12-23)
HEAD ae0b120, branch main = only branch. Remote github.com/Dhruv561/dash-bank is PUBLIC (gh repo view).
Uncommitted: M AuthForm.tsx, lib/utils.ts (city rule), package(.lock).json (node-appwrite ^21.1.0), types/index.d.ts (SignUpParams);
untracked .env.example, lib/actions/user.actions.tsx, lib/appwrite.ts. Audit changed nothing in repo; .env never opened.

## Feature status
| Feature | State | Notes |
|---|---|---|
|Root layout, fonts, metadata|done|Dash Bank|
|Sidebar|partial|links done; USER/FOOTER text placeholders; no Footer, PlaidLink|
|MobileNav|partial|same placeholders|
|Home header + total balance|partial|hardcoded user/values; doughnut data hardcoded (accounts ignored)|
|Recent transactions|missing|literal "RECENT TRANSACTIONS" page.tsx:28; no table/tabs/pagination/category|
|Right sidebar|partial|profile + cards mock; no top categories; Add bank links "/"|
|BankCard|partial|no Copy, links "/", showBalance unused|
|Sign-up UI + validation|partial|uncommitted schema tweak|
|Sign-up backend|partial (uncommitted)|Appwrite account+session only; no DB user doc, Dwolla, redirect; errors swallowed|
|Sign-in UI|done| |
|Sign-in backend|stub|user.actions.tsx:8-13 empty; call commented AuthForm.tsx:65-72|
|getLoggedInUser|partial (uncommitted), never called| |
|Logout, route protection|missing|(root) pages public|
|Auth side image|missing|(auth)/layout.tsx has no auth-asset; public/icons/auth-image.svg unused (differs from tutorial copy: 712056 vs 779854 bytes)|
|My Banks, Transaction History, Transfer|stub| |
|Plaid, Dwolla, bank/transaction actions, DB collections|missing| |
|Sentry, global-error|missing| |
|components/ui|button, form, input, label, sheet; missing tabs, table, select, progress, textarea| |
|types/constants|copied ahead from tutorial| |

## Customisations to preserve (deliberate)
- Name "Dash Bank": app/layout.tsx:13-14, AuthForm.tsx:89-92, Sidebar.tsx:21-24, MobileNav.tsx:42-45
- AU: taxFileNumber (not ssn), address (not address1), placeholders Melbourne/VIC/3000/DD/MM/YYYY, 4-digit postcode, 3-char state
- Own copy ("Please enter your details to continue." etc); validation messages
- Responsive CSS tweaks in globals.css (home, home-content, total-balance, right-sidebar, input text gray-500); BankCard fallbacks (name||userName, mask||1234)
(Intent is inference.)
Leftovers: package.json:2 and package-lock.json:2,8 "jsm_banking"; public/icons/jsm.svg (and figma.svg etc from tutorial). No "Horizon" strings. README.md is create-next-app default.

Likely accidental: types User still address1/ssn (types/index.d.ts:36,41) and NewDwollaCustomerParams:131,136 vs form address/taxFileNumber; USD/en-US formatting (utils.ts:42-75) under AU localisation; constants lacks Travel entry in transactionCategoryStyles; `sharableId` (types:62,91,315) vs tutorial `shareableId`.

## AU vs tutorial providers (needs user decision; inference from knowledge, verify in docs)
Dwolla is US-only (2-letter US state, 5-digit ZIP, SSN, YYYY-MM-DD DOB). AU fields cannot be sent as is. Plaid does not list AU as supported; code plan needs US sandbox or a mock/other provider. Storing raw TFN is legally restricted (TFN Rule) - recommend fake/omit.

## Checks
- `tsc --noEmit --incremental false`: exit 2, 6 errors:
  - app/(root)/layout.tsx(14,16) TS2740 & (19,24) TS2322: {firstName,lastName} not User
  - app/(root)/page.tsx(32,9) TS2740; (34,17),(34,44) TS2322: {currentBalance} not Bank & Account
  - components/Sidebar.tsx(5,19) TS1149: "next/Image" vs "next/image" casing
- `next lint`: clean.
- `next build` (copy, no .env): compiles, FAILS type check at app/(root)/layout.tsx:14:16 (first error above). With ignoreBuildErrors in copy only: succeeds, 9/9 static pages. All routes static (incl "/"; will turn dynamic once cookies used). Copy at scratchpad/buildcheck (its next.config.mjs altered).
- Inference: "next/Image" also fails on case-sensitive FS (Vercel/Linux) as module not found.

## Bugs
Security/PII
1. AuthForm.tsx:55 logs whole form incl. password + TFN (uncommitted). :56 debug log; :75 console.error.
2. lib/appwrite.ts:2 "use server" turns client factories (admin key) into server-action exports. Remove; use `import "server-only"`. (Tutorial has same flaw.) Exploitability unverified.
3. signUp (user.actions.tsx:15) no server-side zod validation.
4. user.actions.tsx:36 returns full Appwrite user to client; SDK model has password/hash/hashOptions fields (models.d.ts:2108-2116). Whether server populates them: unverified. Return minimal DTO.
5. TFN input type="text" (CustomInput.tsx:37 only masks name==="password").
Functional
6. utils.ts:229-231 state must be exactly 3 chars: rejects WA, SA, NT. 
7. utils.ts:224 city max 15 too short; :206,212 names min 3 rejects e.g. "Li"; :237 postcode not digit-checked; :244 DOB any 3+ chars; :248 TFN any 3+ chars; :250 z.string().email() deprecated in zod 4 (use z.email()); :252 password min 8 matches Appwrite min.
8. user.actions.tsx:37-39 catch logs and returns undefined; AuthForm.tsx:62-63 setUser(undefined): no UI error (duplicate email etc silent). No rollback/no redirect. AuthForm catch never sees server errors.
9. AuthForm.tsx:107-108 success shows "Link Account" with empty div: dead end.
10. AuthForm.tsx:65-72 sign-in does nothing.
11. user.actions.tsx:29 cookie: httpOnly, strict, secure, path ok; no expires/maxAge (browser-session cookie; set from session.expire). sameSite strict may drop cookie on cross-site returns (e.g. OAuth redirect) - minor.
12. No env validation: non-null `!` in appwrite.ts:8-9,31-33. APPWRITE_DATABASE_ID etc unused so far.
Hygiene
13. Sidebar.tsx:5 next/Image; :7 `import { link } from "fs"` unused in client component; :16 class "gap" no-op.
14. RightSidebar.tsx:13 "test-5xl" typo; :14 user.firstName[0]; banks[0].$id undefined with mock.
15. Unused imports: AuthForm.tsx:5 `set`, :9-18 form/Input, :23 signIn; CustomInput.tsx:2-10 Form, FormDescription; useRouter unused.
16. types/index.d.ts: Transaction duplicate `type` :70,:77; AccountTypes "loan " :97; errors hidden by skipLibCheck; signInProps/LoginUser duplicate; SignUpParams all-optional weakens signUp (`"undefined undefined"` name possible, user.actions.tsx:24).
17. Stale mock: (root)/layout.tsx:10, page.tsx:7-34, DoughnutChart.tsx:12,16; constants/index.ts:25-50 TEST_USER_ID/TEST_ACCESS_TOKEN/ITEMS unused.
18. Extension .tsx for user.actions (no JSX) -> .ts. Commented div (root)/layout.tsx:24.

## zod4/resolvers5, node-appwrite 21
- zod 4.2.1 + resolvers 5.2.2 + RHF 7.68: type-checks, no errors from AuthForm/CustomInput. `z.string("msg")` valid v4. CustomInput typed to sign-up schema (ok).
- Object-param account.create / createEmailPasswordSession valid in v21 (positional also, deprecated). Databases.createDocument/listDocuments deprecated (since server 1.8) -> use TablesDB (createRow/listRows); tutorial (v12, positional) code should not be pasted. Server version compatibility of the user's Appwrite project unverified.
- next 14.2.3: cookies() is sync; `await cookies()` in appwrite.ts:11 harmless. Next 15 would require await.

## npm audit --omit=dev: 17 (2 critical, 11 high, 4 moderate)
next 14.2.3 critical incl. GHSA-f82v-jwr5-mffw middleware auth bypass (fix 14.2.25), RCE image optimisation AVIF GHSA-2xp9-vwfh-vxw4 (<15.5.24) and SVG GHSA-2464-fhr4-w9xw (<=15.5.27), Windows RCE GHSA-p293-qw3h-jr36; server actions DoS GHSA-p3m5-59mp-jv5r (<=15.5.27). 14.2.35 (latest 14.x) fixes many, not all -> plan upgrade to 15.5.x latest+/16. cross-spawn critical (transitive, `npm audit fix`). zod <4.6.6 high (bump to 4.6.7). query-string/decode-uri-component high.
## npm outdated (current -> latest)
next 14.2.3->16.5.3; node-appwrite 21.1.0->33.1.0; zod 4.2.1->4.6.7; resolvers 5.2.2->7.0.26; react 18.3.0->19.3.1; tailwind 3.4.3->4.3.5; lucide 0.374->1.95; typescript 5.4.5->7.1.2; eslint 8->9. plaid/dwolla/react-plaid-link/sentry not installed.

## Secrets
- .gitignore covers .env and .env*.local (verified). Does NOT cover .env.production / .env.development / .env.test: use `.env*` + `!.env.example`. .claude/ (settings.local.json) not listed in repo .gitignore (global ignore may cover; it is not shown untracked).
- No .env/key file ever committed (history filenames).
- .env.example (untracked): all secret fields empty; only SITE_URL and APPWRITE_ENDPOINT have values (lengths checked). Safe to commit.
- Pattern hits in history: Plaid *sandbox* access tokens at constants/index.ts:29,33,38,45 (commit ae0b120, PUBLIC repo). Same file as tutorial's; low risk (inference), delete anyway. No other hits (patterns: plaid tokens, sk_, appwrite standard_, AKIA, private keys, KEY/SECRET=literal). .env values not compared (not opened).
