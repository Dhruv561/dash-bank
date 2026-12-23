# Dash Bank

A banking dashboard demo: link bank accounts, see balances and transactions, and send transfers. It runs on **sandbox services only**. No real money, and please don't enter real personal details.

**Status:** in progress. The page layouts and sign-up form exist; sign-in, bank linking and transfers are still being built. See [docs/PLAN.md](docs/PLAN.md).

## Stack

Next.js, React, TypeScript, Tailwind CSS and Appwrite. Plaid (bank data) and Dwolla (transfers) are planned.

## Run it locally

Needs Node 24 (see `.nvmrc`).

```bash
npm install
cp .env.example .env   # then fill it in; see docs/HUMAN_SETUP.md
npm run env:check      # shows which variables are set, never their values
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command | What it does |
|---|---|
| `npm run check` | Typecheck, lint, test and build |
| `npm test` | Tests only |
| `npm run env:check` | Lists which env variables are set |
| `npm run secrets:check` | Scans tracked files for secrets |

`npm install` also turns on a pre-commit hook that refuses env files and likely secrets.
