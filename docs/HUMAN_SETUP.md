# Human setup steps

Only you can do these: they need your accounts. Put values in `.env` yourself; **never paste keys into chat, issues or PRs**. Use fake personal data everywhere. Dashboards change, so labels may differ slightly.

Check progress with `npm run env:check` (exists after S01; prints names only).

## H1: GitHub + Appwrite (before S03)

**GitHub** (repo Settings, after S01 merges)
1. Rules > Rulesets: protect `main`. Require a PR and the CI check; block force pushes. Required approvals: 0 (you can't approve your own PR).
2. Advanced Security: turn on secret scanning and **push protection**.

**Appwrite** (cloud.appwrite.io)
1. Open your existing project. It dates from Dec 2025: free projects pause after 7 idle days and are **deleted after 90 days paused**, so it may be gone. Restore it, or create a new one (Sydney region is closest).
2. Copy the project ID and the **region endpoint** (like `https://syd.cloud.appwrite.io/v1`):
   `NEXT_PUBLIC_APPWRITE_PROJECT`, `NEXT_PUBLIC_APPWRITE_ENDPOINT`
3. API key **runtime**: `sessions.write`, `users.read`, `users.write`, `rows.read`, `rows.write` -> `NEXT_APPWRITE_KEY`
4. API key **setup**, expiring in a few days: read + write for databases, tables, columns, indexes, rows. S03 tells you the variable name. Delete the key after S03.
5. Don't create tables by hand. The S03 script does it and prints the IDs to paste.
6. Encryption key: run `openssl rand -base64 32` in your own terminal and paste into `.env` as `ENCRYPTION_KEY`. Losing it means re-linking banks.

Open the Appwrite console weekly while developing, or the project pauses.

## H2: Plaid + Dwolla (before S05)

**Plaid** (dashboard.plaid.com/signup)
1. Sign up and verify your email. Stay in Sandbox; don't request production.
2. Developers > Keys: `PLAID_CLIENT_ID`, and the **Sandbox** secret as `PLAID_SECRET`.
3. Set `PLAID_ENV=sandbox`, `PLAID_PRODUCTS=auth,transactions`, `PLAID_COUNTRY_CODES=US`.
4. Developers > Integrations > Dwolla > **Enable**.
5. Link customisation > Account Select: **one account**.

**Dwolla** (accounts-sandbox.dwolla.com/sign-up)
1. Sign up and verify your email.
2. Applications: copy key and secret to `DWOLLA_KEY`, `DWOLLA_SECRET`.
3. Set `DWOLLA_ENV=sandbox`, `DWOLLA_BASE_URL=https://api-sandbox.dwolla.com`.

Not confirmed: whether either sign-up objects to an Australian address. If one does, stop and tell Claude before S05.

## H3: Sentry (before S12)
1. sentry.io: create an account and a Next.js project. **Skip the wizard**; S12 sets it up.
2. Copy the DSN, org slug and project slug to `.env`; S12 names the variables.
3. Create an auth token for source maps: `SENTRY_AUTH_TOKEN`.

## H4: Vercel (before S14)
1. vercel.com > Add New > Project > import `dash-bank`. Hobby is for non-commercial use.
2. Add every variable from `.env.example` in Settings > Environment Variables. Mark keys as secret.
3. After the first deploy, set `NEXT_PUBLIC_SITE_URL` to the real domain and redeploy. Env changes only apply to new deploys.

## Two-user transfer test (S11 and H5)
1. Normal window: sign up user A, link First Platypus Bank (`user_good` / `pass_good`; code `1234` if asked), checking.
2. Private window: sign up user B with another email, link savings. Copy B's shareable ID from My Banks.
3. As A: transfer 10.00 to B's email and shareable ID.
4. A shows a debit, B a credit, both pending.
5. Dwolla sandbox dashboard: Process Bank Transfers. It may take two runs. Reload; status updates.
6. Try a wrong ID, amount `-5`, amount `abc`, and your own account: each shows a clear error.

## H5: Production smoke test (after S14)
On the live URL: sign up with a new email, link a bank, open all 4 pages, repeat the transfer test, check on your phone, log out.
