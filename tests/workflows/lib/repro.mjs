// `repro`: run a workflow's declared case twice, one run after the other, into two fresh scratch folders,
// then compare them. Commands come only from the declaration (data, not shell), run without a shell, with a
// scrubbed environment and, on macOS, under sandbox-exec: no writes to the repo's output/ outside the run
// folder and the declared shared caches, none to .git or the automation Chrome profiles, no connections to
// the automation Chromes, adb or the phone's paste page, and adb itself can't start. Profiles, ports, the output
// and cache roots and the inputs come from the machine config (config/), read as the commands will read it.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { exists, git, walk } from "./util.mjs";
import { loadDeclaration, invocation, paperScriptDirs, listWorkflows, commandsFor, platformPlan } from "./declaration.mjs";
import { FORBIDDEN_SCRIPTS, FORBIDDEN_FLAGS, SCRUB_ENV, blockedPorts, blockedWrites } from "./policy.mjs";
import { loadConfig, findInput } from "../../../config/mfk.mjs";
import { compareWorkflowRun } from "./compare.mjs";
import { stateHash, record } from "./state.mjs";

const SANDBOX = "/usr/bin/sandbox-exec";

export function defaultScratch(root) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..*/, "").replace("T", "-");
  return path.join(root, "output", "workflow-tests", stamp);
}

// The machine config as the test commands will see it (their environment is scrubbed of MFK_* first).
export const runConfig = (root) => loadConfig({ root, env: childEnv({}) });

// A declared shared cache ("output/<x>") is <x> under the configured cache root.
const cachePath = (cfg, c) => path.join(cfg.values.cacheRoot, c.replace(/^output\//, ""));

// A `requires` entry that is missing, as a refusal; null when it is there. Entries: a repo-relative path,
// {"config": "<key>"} (a configured path that must exist) or {"input": "<name>"} (looked up in inputDirs).
export function missingRequirement(root, cfg, r) {
  if (typeof r === "string") return exists(path.join(root, r)) ? null : `missing input: ${r}`;
  if (r && r.config) {
    if (cfg.errors[r.config]) return `missing input: ${cfg.errors[r.config]}`;
    const v = cfg.values[r.config];
    if (!v) return `missing input: config "${r.config}" is not set; set it in config/local.json (workflows/README.md § Machine config)`;
    return exists(v) ? null : `missing input: ${v} (config "${r.config}", from ${cfg.source[r.config]}) does not exist${r.config === "sfxDir" ? "; run: node assets/setup.mjs" : ""}`;
  }
  if (r && r.input) { const f = findInput(r.input, cfg); return f.error ? `missing input: ${f.error}` : null; }
  return `missing input: ${JSON.stringify(r)} is not a path, {"config": key} or {"input": name}`;
}

// Everything that must hold before a single command starts. Returns a list of refusals.
export function vet(root, wf, decl, scratch, cfg = runConfig(root)) {
  const no = [];
  if (decl.kind === "paper") return [`${wf} is declared paper-only (${decl.reason}). It is never executed in a test; use the two-agent paper run and \`compare\`.`];
  const paperDirs = paperScriptDirs(root, listWorkflows(root));
  for (const c of commandsFor(decl)) {
    const script = c.node ?? c.python3 ?? `${c.prefix}/`;
    if (FORBIDDEN_SCRIPTS.some((re) => re.test(script))) no.push(`${script} is never run by a test`);
    if (paperDirs.some((d) => script.startsWith(d))) no.push(`${script} belongs to a paper-only workflow`);
    for (const a of c.args || []) if (FORBIDDEN_FLAGS.includes(a.split("=")[0])) no.push(`${a} is never used in a test`);
  }
  const outDir = path.join(root, "output");
  const s = path.resolve(scratch);
  const ignored = git(root, ["check-ignore", "-q", path.relative(root, path.join(s, "x"))], { allowFail: true }) !== null;
  if (s.startsWith(root + path.sep) && !ignored) no.push(`the scratch folder ${path.relative(root, s)} is inside the repo but not git-ignored`);
  for (const forbidden of ["output/awareness-carousels", "output/make-with-makey"]) if (s.startsWith(path.join(root, forbidden) + path.sep) || s === path.join(root, forbidden)) no.push(`the scratch folder may not be inside ${forbidden}/ (approved or scheduled artwork)`);
  if (s.startsWith(outDir + path.sep) && !s.startsWith(path.join(outDir, "workflow-tests") + path.sep)) no.push("inside output/, scratch runs go under output/workflow-tests/");
  for (const r of decl.requires || []) { const m = missingRequirement(root, cfg, r); if (m) no.push(m); }
  return no;
}

function sandboxProfile(root, runDir, decl, cfg) {
  const q = (p) => JSON.stringify(p);
  const real = (p) => { try { return fs.realpathSync(p); } catch { return p; } };
  const both = (p) => [...new Set([p, real(p)])];
  const lines = ["(version 1)", "(allow default)"];
  for (const r of both(root)) lines.push(`(deny file-write* (subpath ${q(path.join(r, ".git"))}))`);
  for (const o of new Set([path.join(root, "output"), cfg.values.outputRoot, cfg.values.cacheRoot])) for (const d of both(o)) lines.push(`(deny file-write* (subpath ${q(d)}))`);
  for (const d of both(runDir)) lines.push(`(allow file-write* (subpath ${q(d)}))`);
  for (const c of decl.sharedCaches || []) for (const d of both(cachePath(cfg, c))) lines.push(`(allow file-write* (subpath ${q(d)}))`);
  for (const h of blockedWrites(cfg)) for (const d of both(h)) lines.push(`(deny file-write* (subpath ${q(d)}))`);
  for (const p of blockedPorts(cfg)) lines.push(`(deny network-outbound (remote tcp "localhost:${p}"))`);
  lines.push('(deny process-exec (regex #"/adb$"))');
  return lines.join("\n") + "\n";
}

function childEnv(extra) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!SCRUB_ENV.some((re) => re.test(k))) env[k] = v;
  return { ...env, ...extra };
}

function runOne(root, inv, runDir, log, opts) {
  return new Promise((resolve) => {
    let cmd = inv.program, args = inv.argv;
    if (opts.sandbox) { cmd = SANDBOX; args = ["-f", opts.sandbox, inv.program, ...inv.argv]; }
    const t0 = Date.now();
    const child = spawn(cmd, args, { cwd: root, env: childEnv(inv.env), stdio: ["ignore", "pipe", "pipe"] });
    const out = fs.createWriteStream(log, { flags: "a" });
    out.write(`\n$ ${inv.display}\n`);
    child.stdout.pipe(out, { end: false });
    child.stderr.pipe(out, { end: false });
    const timer = setTimeout(() => { out.write(`\n[timed out after ${opts.timeoutMin} min]\n`); child.kill("SIGTERM"); }, opts.timeoutMin * 60000);
    child.on("close", (code, signal) => {
      clearTimeout(timer);
      out.write(`\n[exit ${code ?? signal} after ${((Date.now() - t0) / 1000).toFixed(1)} s]\n`);
      out.end(() => resolve({ code, signal }));
    });
  });
}

// Files written under the output root (outside the scratch root and the shared caches) since `since`.
function strayWrites(root, scratch, decl, since, wf, cfg) {
  const allow = [path.resolve(scratch), ...(decl.sharedCaches || []).map((c) => cachePath(cfg, c))];
  const stray = [];
  for (const outDir of new Set([path.join(root, "output"), cfg.values.outputRoot])) {
  if (!exists(outDir)) continue;
  for (const e of fs.readdirSync(outDir)) {
    if (!e.startsWith(wf.split("-")[0])) continue; // only the workflow's own default folders; other sessions write elsewhere
    const base = path.join(outDir, e);
    const files = fs.statSync(base).isDirectory() ? walk(base).map((f) => path.join(base, f)) : [base];
    for (const f of files) {
      if (allow.some((a) => f.startsWith(a + path.sep))) continue;
      try { if (fs.statSync(f).mtimeMs >= since) stray.push(path.relative(root, f).split(path.sep).join("/")); } catch {}
    }
  }
  }
  return stray;
}

export async function repro(root, wf, opts = {}) {
  const { decl, errors } = loadDeclaration(root, wf);
  if (errors.length) return { wf, verdict: null, error: errors.join("\n") };
  const scratch = path.resolve(opts.scratch || defaultScratch(root));
  const cfg = runConfig(root);
  const refusals = vet(root, wf, decl, scratch, cfg);
  if (refusals.length) return { wf, verdict: null, refused: true, error: refusals.join("\n") };
  const runs = ["run-a", "run-b"].map((r) => path.join(scratch, r));
  const plat = platformPlan(decl);
  const plan = runs.map((r) => commandsFor(decl, plat.platform).map((c) => invocation(root, wf, c, r)));
  if (opts.dry) return { wf, verdict: null, dry: true, notRun: plat.notRun, plan: plan.map((p, i) => ({ run: runs[i], commands: p.map((x) => ({ display: x.display, program: x.program, argv: x.argv, env: x.env })) })) };

  const lock = path.join(root, "output", "workflow-tests", ".lock");
  fs.mkdirSync(path.dirname(lock), { recursive: true });
  let fd;
  try { fd = fs.openSync(lock, "wx"); fs.writeSync(fd, String(process.pid)); }
  catch { return { wf, verdict: null, error: `another repro is running (${path.relative(root, lock)}); runs share build folders, so they go one at a time` }; }
  try {
    const before = stateHash(root, wf);
    const since = Date.now();
    const sandboxed = opts.sandbox !== false && exists(SANDBOX);
    for (const [i, runDir] of runs.entries()) {
      const wfDir = path.join(runDir, wf);
      if (exists(wfDir)) return { wf, verdict: null, error: `${wfDir} already exists; repro needs fresh folders` };
      fs.mkdirSync(path.join(wfDir, "out"), { recursive: true });
      fs.writeFileSync(path.join(wfDir, "state.txt"), before + "\n");
      fs.writeFileSync(path.join(wfDir, "commands.txt"), plan[i].map((x) => x.display).join("\n") + "\n");
      let sandbox = null;
      if (sandboxed) {
        sandbox = path.join(wfDir, "sandbox.sb");
        fs.writeFileSync(sandbox, sandboxProfile(root, runDir, decl, cfg));
      }
      for (const inv of plan[i]) {
        process.stderr.write(`[${wf} ${path.basename(runDir)}] ${inv.display}\n`);
        const r = await runOne(root, inv, runDir, path.join(wfDir, "log.txt"), { sandbox, timeoutMin: decl.timeoutMinutes || 20 });
        if (!inv.expectExit.includes(r.code)) return { wf, verdict: null, error: `${path.basename(runDir)}: exit ${r.code ?? r.signal} (expected ${inv.expectExit.join("/")}) from: ${inv.display}\n  log: ${path.join(wfDir, "log.txt")}` };
      }
    }
    // Under the sandbox such writes fail outright; without it, look for them (other sessions' writes to the same
    // default folders would show up here too, so this runs only when there is no sandbox).
    const stray = sandboxed ? [] : strayWrites(root, scratch, decl, since, wf, cfg);
    if (stray.length) return { wf, verdict: null, error: `the runs wrote outside the scratch folder:\n  ${stray.slice(0, 20).join("\n  ")}` };
    const after = stateHash(root, wf);
    const res = compareWorkflowRun(root, wf, decl, path.join(runs[0], wf), path.join(runs[1], wf), runs[0], runs[1], invocation);
    res.wf = wf; res.scratch = scratch;
    if (before !== after) res.lines.push("not recorded: the workflow's files changed during the run");
    else if (opts.record !== false && ["identical", "equivalent"].includes(res.verdict)) {
      record(root, wf, { state: after, verdict: res.verdict, how: "repro", summary: res.lines.find((l) => l.startsWith("out/:")), platform: plat.platform, notRun: plat.notRun.map((s) => s.step) });
      res.recorded = true;
    }
    return res;
  } finally {
    fs.closeSync(fd);
    fs.rmSync(lock, { force: true });
  }
}
