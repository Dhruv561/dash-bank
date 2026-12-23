// Builds docs/progress.html from the status board in docs/PLAN.md.
// Usage: node scripts/progress.mjs
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const plan = readFileSync(new URL("docs/PLAN.md", root), "utf8");
const STATUSES = ["todo", "in progress", "in review", "done", "optional"];
const PHASES = [
  ["Foundation", ["S01", "H1", "S02", "S03"]],
  ["Accounts and linking", ["S04", "H2", "S05", "S06"]],
  ["Bank data and pages", ["S07", "S08", "S09"]],
  ["Transfers", ["S10", "S11"]],
  ["Ship", ["H3", "S12", "S13", "H4", "S14", "H5"]],
];
const esc = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const plain = (s) => s.replace(/[`*]/g, "");

const items = plan
  .split("\n")
  .filter((l) => /^\| [SH]\d+\+? \|/.test(l))
  .map((l) => {
    const [id, what, owner, needs, branch, , status] = l.split("|").slice(1, -1).map((c) => c.trim());
    if (!STATUSES.includes(status)) throw new Error(`${id}: unknown status "${status}". Use: ${STATUSES.join(", ")}`);
    const section = plan.split(`### ${id}: `)[1]?.split("\n### ")[0] ?? "";
    return {
      id, status, what: plain(what), branch: plain(branch),
      who: owner.startsWith("👤") ? "you" : owner.startsWith("🤝") ? "both" : "claude",
      // "S01 merged (GitHub part)" only blocks part of the step, so it isn't a hard dependency
      needs: needs.includes("part)") ? [] : (needs.match(/[SH]\d+/g) ?? []),
      note: needs.includes("part)") ? `Partly needs ${needs}` : "",
      done: plain(section.match(/\*\*Done when:\*\* (.+)/)?.[1] ?? ""),
    };
  });
const byId = new Map(items.map((i) => [i.id, i]));
for (const i of items) {
  i.waiting = i.needs.filter((n) => byId.get(n)?.status !== "done");
  i.state = i.status === "todo" ? (i.waiting.length ? "blocked" : "ready") : i.status;
}
const core = items.filter((i) => i.status !== "optional");
const placed = PHASES.flatMap(([, ids]) => ids);
const missing = core.filter((i) => !placed.includes(i.id)).map((i) => i.id);
const phases = missing.length ? [...PHASES, ["Added later", missing]] : PHASES;

const LABEL = { ready: "Ready", blocked: "Blocked", "in progress": "In progress", "in review": "In review", done: "Done" };
const WHO = { claude: "Claude", you: "You", both: "Claude + you" };
const count = (list, s) => list.filter((i) => i.state === s).length;
const cls = (s) => s.replace(" ", "-");

const card = (i) => `<li class="card ${cls(i.state)}">
  <div class="top"><b>${i.id}</b><span class="pill">${LABEL[i.state]}</span></div>
  <p class="what">${esc(i.what)}</p>
  <p class="meta"><span class="who ${i.who}">${WHO[i.who]}</span>${
    i.state === "blocked" ? ` Waiting on ${i.waiting.join(", ")}` : i.note ? ` ${esc(i.note)}` : ""}</p>
  ${i.done ? `<details><summary>Done when</summary><p>${esc(i.done)}</p>${i.branch !== "-" ? `<code>${esc(i.branch)}</code>` : ""}</details>` : ""}
</li>`;

const now = core.filter((i) => ["in progress", "in review", "ready"].includes(i.state));
const nextFor = (f) => now.filter(f).map((i) => `<li><b>${i.id}</b> ${esc(i.what)} <span class="pill ${cls(i.state)}">${LABEL[i.state]}</span></li>`).join("") || "<li>Nothing right now</li>";
const done = count(core, "done");

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dash Bank progress</title>
<style>
:root{color-scheme:light dark;--bg:#f7f9fc;--card:#fff;--ink:#101828;--mute:#526077;--line:#dfe4ec;--blue:#0166d6;--green:#067647;--amber:#93500a;--soft:#e8f2ff}
@media(prefers-color-scheme:dark){:root{--bg:#0d131d;--card:#161e2b;--ink:#eef2f8;--mute:#a3b0c4;--line:#2b3647;--blue:#6db3ff;--green:#5fd39a;--amber:#f3b866;--soft:#17304e}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 Inter,system-ui,sans-serif}
main{max-width:1240px;margin:auto;padding:32px 20px 56px}h1{font:600 30px/1.2 "IBM Plex Serif",Georgia,serif;margin:0}
h2{font-size:16px;margin:0}ul{list-style:none;margin:0;padding:0}p{margin:0}
header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:8px 24px}header p{color:var(--mute)}
.bar{display:flex;gap:3px;margin:20px 0 28px}.bar i{flex:1;height:12px;border-radius:3px;background:var(--line)}
.bar .done{background:var(--green)}.bar .in-progress,.bar .in-review{background:var(--amber)}.bar .ready{background:var(--blue)}
.next{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;margin-bottom:36px}
.next section{background:var(--soft);border-radius:12px;padding:16px 18px}.next li{margin-top:8px}
.phase{margin-top:28px}.phase>div{display:flex;gap:12px;align-items:baseline;margin-bottom:10px}.phase>div span{color:var(--mute)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;min-width:0}
.card.ready{border-color:var(--blue)}.card.in-progress,.card.in-review{border-color:var(--amber)}.card.done{border-color:var(--green)}
.top{display:flex;justify-content:space-between;align-items:center}.what{font-weight:600;margin:6px 0}
.meta,details{font-size:13px;color:var(--mute)}.who{font-weight:600;color:var(--ink)}
.pill{font-size:12px;font-weight:600;color:var(--mute);white-space:nowrap}.ready .pill,.pill.ready{color:var(--blue)}
.done .pill{color:var(--green)}.in-progress .pill,.in-review .pill,.pill.in-progress,.pill.in-review{color:var(--amber)}
details{margin-top:8px}summary{cursor:pointer}code{display:block;margin-top:6px;overflow-wrap:anywhere}
footer{margin-top:36px;color:var(--mute);font-size:13px}
</style></head><body><main>
<header><h1>Dash Bank progress</h1><p>${done} of ${core.length} steps done, ${count(core, "in progress")} in progress, ${count(core, "in review")} in review, ${count(core, "ready")} ready, ${count(core, "blocked")} blocked</p></header>
<div class="bar" role="img" aria-label="${done} of ${core.length} steps done">${phases.flatMap(([, ids]) => ids).map((id) => `<i class="${cls(byId.get(id).state)}" title="${id}"></i>`).join("")}</div>
<div class="next"><section><h2>You can do now</h2><ul>${nextFor((i) => i.who === "you")}</ul></section>
<section><h2>Claude can do now</h2><ul>${nextFor((i) => i.who !== "you")}</ul></section></div>
${phases.map(([name, ids]) => { const l = ids.map((id) => byId.get(id)); return `<section class="phase"><div><h2>${name}</h2><span>${count(l, "done")}/${l.length} done</span></div><ul class="grid">${l.map(card).join("")}</ul></section>`; }).join("\n")}
<footer>Generated from docs/PLAN.md on ${new Date().toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}. To refresh: node scripts/progress.mjs</footer>
</main></body></html>`;
writeFileSync(new URL("docs/progress.html", root), html);
console.log(`docs/progress.html: ${done}/${core.length} done`);
