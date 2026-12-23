import { describe, expect, it } from "vitest";
import { addedLines, findSecret, isForbiddenFile } from "../scripts/check-secrets.mjs";

// Fake values are assembled at runtime so this file doesn't trip the check itself.
const hex = (n: number) => "a1".repeat(n / 2);

describe("isForbiddenFile", () => {
  it.each([".env", ".env.local", ".env.production", "apps/web/.env", ".sentryclirc", "key.pem"])(
    "blocks %s",
    (path) => expect(isForbiddenFile(path)).toBe(true),
  );
  it.each([".env.example", "lib/env.ts", "scripts/env-check.mjs"])("allows %s", (path) =>
    expect(isForbiddenFile(path)).toBe(false),
  );
});

describe("findSecret", () => {
  it.each([
    ["Plaid token", `"access-sandbox-${hex(8)}-a1a1-a1a1-a1a1-${hex(12)}"`],
    ["Appwrite API key", `standard_${hex(64)}`],
    ["Private key", ["-----BEGIN", "PRIVATE KEY-----"].join(" ")],
    ["GitHub token", `ghp_${hex(36)}`],
    ["Value for a secret env var", `DWOLLA_SECRET=${hex(40)}`],
    ["Hardcoded credential", `const apiKey = "${hex(32)}"`],
  ])("finds: %s", (rule, line) => expect(findSecret(line)).toBe(rule));

  it.each([
    "PLAID_SECRET=",
    ".setKey(process.env.NEXT_APPWRITE_KEY!)",
    'NEXT_APPWRITE_KEY: "dummy"',
    'password: "",',
  ])("ignores: %s", (line) => expect(findSecret(line)).toBeNull());
});

describe("addedLines", () => {
  it("reports added lines only, with their file and line number", () => {
    const diff = [
      "diff --git a/x.ts b/x.ts",
      "--- a/x.ts",
      "+++ b/x.ts",
      "@@ -4 +4,2 @@",
      "-old",
      "+new",
      "+++ looks like a header",
    ].join("\n");
    expect(addedLines(diff)).toEqual([
      { file: "x.ts", line: 4, text: "new" },
      { file: "x.ts", line: 5, text: "++ looks like a header" },
    ]);
  });
});
