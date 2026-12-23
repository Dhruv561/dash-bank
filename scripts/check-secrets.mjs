// Refuses env files and likely secrets. Reports file, line and rule, never the value.
// Usage: node scripts/check-secrets.mjs --staged          (pre-commit hook)
//        node scripts/check-secrets.mjs --all             (every tracked file)
//        node scripts/check-secrets.mjs --range A..B      (every commit in a range)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { pathToFileURL } from "node:url";

const RULES = [
  ["Plaid token", /\b(access|public|link|processor)-(sandbox|development|production)-[0-9a-f]{8}-[0-9a-f-]{20,}/i],
  ["Appwrite API key", /\bstandard_[0-9a-f]{40,}/i],
  ["Private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["AWS key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ["Sentry token", /\bsntry[su]_[A-Za-z0-9+/=_-]{20,}/],
  ["Stripe-style key", /\b[sr]k_(live|test)_[A-Za-z0-9]{16,}/],
  [
    "Value for a secret env var",
    /\b(NEXT_APPWRITE_KEY|PLAID_CLIENT_ID|PLAID_SECRET|DWOLLA_KEY|DWOLLA_SECRET|ENCRYPTION_KEY|SENTRY_AUTH_TOKEN)["']?\s*[:=]\s*["']?[A-Za-z0-9+/_-]{16,}/,
  ],
  [
    "Hardcoded credential",
    /(secret|token|password|api_?key)["']?\s*[:=]\s*["'][A-Za-z0-9+/_-]{24,}={0,2}["']/i,
  ],
];

export function isForbiddenFile(path) {
  const name = basename(path).toLowerCase();
  if (name === ".env.example") return false;
  return name.startsWith(".env") || name === ".sentryclirc" || name.endsWith(".pem");
}

export function findSecret(line) {
  return RULES.find(([, pattern]) => pattern.test(line))?.[0] ?? null;
}

/** Added lines of a unified diff, as { file, line, text }. */
export function addedLines(diff) {
  const out = [];
  let file = "";
  let line = 0;
  let inHunk = false;
  for (const text of diff.split("\n")) {
    if (text.startsWith("diff --git ")) {
      inHunk = false;
    } else if (!inHunk && text.startsWith("+++ ")) {
      file = text.slice(4).replace(/^"?b\//, "").replace(/["\t]+$/, "");
    } else if (text.startsWith("@@ ")) {
      inHunk = true;
      line = Number(text.match(/\+(\d+)/)[1]);
    } else if (inHunk && text.startsWith("+")) {
      out.push({ file, line: line++, text: text.slice(1) });
    }
  }
  return out;
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 30 });
const names = (raw) => [...new Set(raw.split("\0").map((n) => n.trim()).filter(Boolean))];

const DIFF = ["--no-color", "--no-ext-diff", "--no-textconv", "--src-prefix=a/", "--dst-prefix=b/", "-U0"];
const LIST = ["--name-only", "-z", "--diff-filter=ACMRT"];

function collect(mode, range) {
  if (mode === "--staged") {
    return [names(git("diff", "--cached", ...LIST)), addedLines(git("diff", "--cached", ...DIFF))];
  }
  if (mode === "--range" && range) {
    return [
      names(git("log", "--format=", ...LIST, range)),
      addedLines(git("log", "-p", "--format=", ...DIFF, range)),
    ];
  }
  if (mode === "--all") {
    const files = names(git("ls-files", "-z"));
    const lines = files.filter((f) => !isForbiddenFile(f)).flatMap((file) => {
      const body = readFileSync(file, "utf8");
      if (body.includes("\0")) return []; // binary
      return body.split("\n").map((text, i) => ({ file, line: i + 1, text }));
    });
    return [files, lines];
  }
  throw new Error("Use --staged, --all or --range A..B");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [files, lines] = collect(process.argv[2], process.argv[3]);
  const problems = [
    ...files.filter(isForbiddenFile).map((f) => `${f}: this file must never be committed`),
    ...lines.flatMap(({ file, line, text }) => {
      const rule = findSecret(text);
      return rule ? [`${file}:${line}: ${rule}`] : [];
    }),
  ];
  if (problems.length) {
    console.error(`Blocked: possible secrets found.\n  ${problems.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`Secret check passed (${files.length} files).`);
}
