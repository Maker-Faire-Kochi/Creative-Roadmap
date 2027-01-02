#!/usr/bin/env node
// Workflow tests: static checks, repeatability runs and run comparison. See tests/workflows/README.md.
//
//   node tests/workflows/wf.mjs check                      static checks of every workflow (seconds; used by the pre-push hook)
//   node tests/workflows/wf.mjs repro <workflow>|--all     run the declared case twice into scratch folders and compare
//   node tests/workflows/wf.mjs compare <runA> <runB>      compare two run folders (the two-agent test)
//   node tests/workflows/wf.mjs brief <workflow>           print the sub-agent brief for the two-agent test
//   node tests/workflows/wf.mjs status                     each workflow's declaration and recorded verdict
//   node tests/workflows/wf.mjs hash <workflow>            the workflow's state hash (what verified.json records)
//   node tests/workflows/wf.mjs hook                       the pre-push check (reads git's ref lines on stdin)
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_ROOT, TOOL_DIR, exists, readText } from "./lib/util.mjs";
import { check } from "./lib/check.mjs";
import { listWorkflows, loadDeclaration, invocation, platformPlan, currentPlatform } from "./lib/declaration.mjs";
import { compareWorkflowRun, comparePaperRequest, worst } from "./lib/compare.mjs";
import { repro } from "./lib/repro.mjs";
import { stateHash, readVerified, record, hookCheck, VERIFIED } from "./lib/state.mjs";

const argv = process.argv.slice(2);
const flag = (name) => { const i = argv.indexOf(name); if (i < 0) return false; argv.splice(i, 1); return true; };
const option = (name) => { const i = argv.indexOf(name); if (i < 0) return undefined; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const options = (name) => { const out = []; let v; while ((v = option(name)) !== undefined) out.push(v); return out; };

const root = path.resolve(option("--root") || DEFAULT_ROOT);
const cmd = argv.shift();
const say = (s = "") => process.stdout.write(s + "\n");

async function main() {
  switch (cmd) {
    case "check": return doCheck();
    case "repro": return doRepro();
    case "compare": return doCompare();
    case "brief": return doBrief();
    case "status": return doStatus();
    case "hash": { const wf = argv[0]; if (!wf) throw new Error("usage: hash <workflow>"); say(stateHash(root, wf)); return 0; }
    case "hook": return doHook();
    default:
      say(readText(path.join(TOOL_DIR, "wf.mjs")).split("\n").filter((l) => l.startsWith("//   ")).map((l) => l.slice(3)).join("\n"));
      return cmd ? 2 : 0;
  }
}

function doCheck() {
  const t0 = Date.now();
  const r = check(root, { noValidator: flag("--no-validator") });
  for (const n of r.notes) say(`ok    ${n}`);
  for (const w of r.warnings) say(`warn  ${w}`);
  for (const e of r.errors) say(`FAIL  ${e}`);
  say(`check: ${r.errors.length ? "FAILED" : "passed"} (${r.workflows.length} workflows, ${r.skills.length} skills, ${r.errors.length} errors, ${r.warnings.length} warnings, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  return r.errors.length ? 1 : 0;
}

async function doRepro() {
  const all = flag("--all"), dry = flag("--dry"), noRecord = flag("--no-record"), noSandbox = flag("--no-sandbox");
  const scratch = option("--scratch");
  const wfs = all ? listWorkflows(root) : argv;
  if (!wfs.length) throw new Error("usage: repro <workflow> … | --all [--dry] [--scratch DIR] [--no-record] [--no-sandbox]");
  let code = 0;
  for (const wf of wfs) {
    const { decl } = loadDeclaration(root, wf);
    if (all && decl?.kind === "paper") { say(`${wf}: paper-only, skipped (${decl.reason})`); continue; }
    const r = await repro(root, wf, { dry, scratch, record: !noRecord, sandbox: noSandbox ? false : undefined });
    if (r.dry) {
      say(`${wf}: would run, in order (no shell; sandboxed on macOS):`);
      for (const s of r.notRun || []) say(`  not run on this computer: ${s.step} (runs on ${s.runsOn.join(", ")}); stand-in: ${Object.entries(s.env).map(([k, v]) => `${k}=${v}`).join(" ")}`);
      for (const p of r.plan) { say(`  ${p.run}`); for (const c of p.commands) say(`    ${c.display}`); }
      continue;
    }
    if (r.error) { say(`${wf}: ${r.refused ? "REFUSED" : "ERROR"}\n  ${r.error.split("\n").join("\n  ")}`); code = Math.max(code, 2); continue; }
    say(`${wf}: ${r.verdict.toUpperCase()}${r.recorded ? ` (recorded in ${VERIFIED})` : ""}`);
    for (const l of r.lines) say(`  ${l}`);
    say(`  runs: ${r.scratch}`);
    if (r.verdict === "different") code = Math.max(code, 1);
  }
  return code;
}

function doCompare() {
  const doRecord = flag("--record");
  const only = options("--workflow");
  const [runA, runB] = argv.map((p) => path.resolve(p));
  if (!runA || !runB) throw new Error("usage: compare <runA> <runB> [--workflow <name>]… [--record]");
  const wfs = only.length ? only : listWorkflows(root);
  const results = [];
  for (const wf of wfs) {
    const { decl, errors } = loadDeclaration(root, wf);
    if (!decl || errors.length) { results.push({ wf, verdict: null, lines: errors }); continue; }
    if (decl.kind === "paper") {
      const per = [], lines = [];
      let incomplete = false;
      for (const req of decl.requests) {
        const fa = path.join(runA, "scheduling", `request-${req.id}.txt`), fb = path.join(runB, "scheduling", `request-${req.id}.txt`);
        if (!exists(fa) || !exists(fb)) { incomplete = true; lines.push(`request ${req.id} (${req.typed}): incomplete`); continue; }
        const r = comparePaperRequest(readText(fa), readText(fb), req, root);
        per.push(r.verdict);
        lines.push(`request ${req.id} (${req.typed}): ${r.verdict}, stops at gate ${r.gate[0]}/${r.gate[1]}`, ...r.lines.map((l) => `  ${l}`));
      }
      const present = per.length > 0;
      results.push({ wf, verdict: present ? worst(per) : null, incomplete: incomplete || !present, lines, paper: true, state: paperState(runA, runB, wf) });
      continue;
    }
    const dA = path.join(runA, wf), dB = path.join(runB, wf);
    if (!exists(dA) && !exists(dB)) { if (only.length) results.push({ wf, verdict: null, incomplete: true, lines: ["not in either run"] }); continue; }
    results.push({ wf, ...compareWorkflowRun(root, wf, decl, dA, dB, runA, runB, invocation) });
  }
  let code = 0;
  for (const r of results) {
    const v = r.verdict ? r.verdict.toUpperCase() + (r.incomplete ? " (partly incomplete)" : "") : "INCOMPLETE";
    say(`${r.wf}: ${v}`);
    for (const l of r.lines || []) say(`  ${l}`);
    if (r.verdict === "different") code = 1;
    else if (!r.verdict || r.incomplete) code = Math.max(code, code === 1 ? 1 : 2);
    if (doRecord && r.verdict && !r.incomplete && r.verdict !== "different") {
      const now = stateHash(root, r.wf);
      if (!r.state || r.state[0] !== now || r.state[1] !== now) say(`  not recorded: both runs need a state.txt equal to the current state (${now.slice(0, 19)}…); the brief's step 0 writes it`);
      else { record(root, r.wf, { state: now, verdict: r.verdict, how: "two-agent", summary: (r.lines || []).find((l) => l.startsWith("out/:")) || `paper: ${r.lines.filter((l) => /^request/.test(l)).length} requests`, platform: r.platform ?? currentPlatform(), notRun: r.notRun }); say(`  recorded in ${VERIFIED}`); }
    }
  }
  const counted = results.filter((r) => r.verdict);
  say(`\nverdict: ${counted.length ? worst(counted.map((r) => r.verdict)).toUpperCase() : "NOTHING TO COMPARE"} (${counted.length} compared, ${results.filter((r) => !r.verdict || r.incomplete).length} incomplete)`);
  return code;
}

function paperState(runA, runB, wf) {
  const f = (r) => path.join(r, "scheduling", `state-${wf}.txt`);
  return exists(f(runA)) && exists(f(runB)) ? [readText(f(runA)).trim(), readText(f(runB)).trim()] : null;
}

function doBrief() {
  const wf = argv[0];
  const run = option("--run") || "<the run folder you were given>";
  if (!wf) throw new Error("usage: brief <workflow> [--run DIR]");
  const { decl, errors } = loadDeclaration(root, wf);
  if (!decl || errors.length) throw new Error(errors.join("\n"));
  const tpl = readText(path.join(TOOL_DIR, "agent-brief.md"));
  const section = (name) => tpl.split(/^## /m).find((s) => s.startsWith(name))?.replace(/^.*\n/, "").trim();
  const fill = (s, vars) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
  if (decl.kind === "paper") {
    for (const req of decl.requests) {
      say(fill(section("Paper brief"), { workflow: wf, typed: req.typed, extra: req.extra || "None.", run, n: req.id }));
      say("\n---\n");
    }
  } else {
    // where output goes comes from the declaration, so the brief can't contradict what the runs are compared with
    const outs = [...new Set(decl.commands.flatMap((c) => Object.entries(c.outEnv || {}).map(([k, v]) => `\`${k}="$RUN/${wf}/${typeof v === "string" ? v : v.path}"\``)))].join(" and ");
    const caches = (decl.sharedCaches || []).length ? `, with one exception: the download and voice cache${decl.sharedCaches.length > 1 ? "s" : ""} ${decl.sharedCaches.map((c) => `\`${c}\``).join(", ")}. The runs share it on purpose, so leave it where it is and don't set \`MFK_CACHE\`` : "";
    // a platform-dependent step this computer can't run: the agents set the stand-in's variables, as repro does
    const platform = platformPlan(decl).notRun.map((s) => `This computer can't run ${s.step} (it runs on ${s.runsOn.join(", ")}), so the test uses a stand-in: put ${Object.entries(s.env).map(([k, v]) => `\`${k}=${v}\``).join(" ")} in front of every workflow command, and write it in commands.txt as run.`).join(" ");
    say(fill(section("Run brief"), { workflow: wf, typed: decl.typed, extra: decl.extra || "None.", run, outputs: outs, caches, platform }).replace(/\n{3,}/g, "\n\n"));
  }
  return 0;
}

function doStatus() {
  const v = readVerified(root);
  for (const wf of listWorkflows(root)) {
    const { decl, errors } = loadDeclaration(root, wf);
    const now = stateHash(root, wf);
    const rec = v.workflows?.[wf];
    const st = !rec ? "not verified" : rec.state === now ? `${rec.verdict} (${rec.how}, ${rec.date})` : `stale: ${rec.verdict} on ${rec.date} was for another state`;
    say(`${wf.padEnd(22)} ${(errors.length ? "invalid" : decl.kind).padEnd(7)} ${decl?.typed ?? decl?.requests?.map((r) => r.typed).join(" | ") ?? ""}`);
    say(`${"".padEnd(22)} ${st}`);
  }
  return 0;
}

function doHook() {
  const input = fs.readFileSync(0, "utf8").split("\n").filter(Boolean);
  const c = check(root, { noValidator: flag("--no-validator") });
  let bad = false;
  if (c.errors.length) { bad = true; say("pre-push: `check` failed:"); for (const e of c.errors) say(`  ${e}`); }
  const h = hookCheck(root, input);
  if (h.problems.length) {
    bad = true;
    say("pre-push: workflows changed without a recorded passing run:");
    for (const p of h.problems) say(`  ${p}`);
    say("  Run `node tests/workflows/wf.mjs repro <workflow>` (or the two-agent test and `compare --record`), commit tests/workflows/verified.json with the change, then push.");
  }
  if (!bad) say(`pre-push: check passed${h.changed.length ? `; verified: ${h.changed.join(", ")}` : ""}`);
  return bad ? 1 : 0;
}

main().then((code) => process.exit(code ?? 0), (e) => { process.stderr.write(`${e.message}\n`); process.exit(2); });
