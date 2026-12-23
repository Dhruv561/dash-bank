// Shows which variables from .env.example are set in .env. Prints names only, never values.
// Usage: npm run env:check
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const root = new URL("../", import.meta.url);
const read = (name) => parseEnv(readFileSync(new URL(name, root), "utf8"));

const expected = Object.keys(read(".env.example"));
if (!existsSync(new URL(".env", root))) {
  console.error("No .env file. Copy .env.example to .env and fill it in.");
  process.exit(1);
}
const actual = read(".env");
for (const name of expected) console.log(`${actual[name]?.trim() ? "SET  " : "EMPTY"} ${name}`);
