// workflows/<name>/test.json: load, validate, and turn a `run` declaration into exact invocations.
// A command is data ({node|python3: script, args} or {npm: script, prefix}), never a shell string, so a
// declaration cannot pipe, chain, call adb or set its own output folder.
import fs from "node:fs";
import path from "node:path";
import { exists, readJSON, shQuote } from "./util.mjs";
import { FORBIDDEN_SCRIPTS, FORBIDDEN_FLAGS, OUTPUT_ENV } from "./policy.mjs";
import { KEYS } from "../../../config/mfk.mjs";

const RUN_KEYS = ["$schema", "$comment", "kind", "typed", "extra", "why", "commands", "probes", "requires", "sharedCaches", "network", "timeoutMinutes", "compare", "stateAlso", "platformSteps", "phase2"];
const PAPER_KEYS = ["$schema", "$comment", "kind", "reason", "requests", "stateAlso", "phase2"];
const CMD_KEYS = ["node", "python3", "npm", "prefix", "args", "outEnv", "env", "expectExit", "why"];
const RULES = ["ignore", "bytes", "text", "json", "image", "video", "audio"];

export function declarationPath(root, wf) { return path.join(root, "workflows", wf, "test.json"); }

export function loadDeclaration(root, wf) {
  const p = declarationPath(root, wf);
  if (!exists(p)) return { errors: [`workflows/${wf}/test.json is missing`] };
  let d;
  try { d = readJSON(p); } catch (e) { return { errors: [`workflows/${wf}/test.json: ${e.message}`] }; }
  return { decl: d, errors: validateDeclaration(root, wf, d) };
}

const badPath = (s) => typeof s !== "string" || path.isAbsolute(s) || s.split(/[\\/]/).includes("..") || s.startsWith("~");

export function validateDeclaration(root, wf, d) {
  const e = [], at = `workflows/${wf}/test.json`;
  const unknown = (obj, keys, where) => Object.keys(obj).filter((k) => !keys.includes(k)).forEach((k) => e.push(`${at}: unknown key "${k}" in ${where}`));
  if (d.kind === "paper") {
    unknown(d, PAPER_KEYS, "the paper declaration");
    if (!d.reason) e.push(`${at}: a paper declaration needs a "reason" (why it is never executed)`);
    if (!Array.isArray(d.requests) || !d.requests.length) e.push(`${at}: a paper declaration needs "requests"`);
    for (const [i, r] of (d.requests || []).entries()) {
      const w = `requests[${i}]`;
      unknown(r, ["id", "typed", "extra", "expect", "why"], w);
      if (!Number.isInteger(r.id)) e.push(`${at}: ${w}.id must be an integer (the n of scheduling/request-<n>.txt)`);
      if (!r.typed) e.push(`${at}: ${w}.typed is required`);
      const x = r.expect || {};
      unknown(x, ["gate", "commands", "mustGate"], `${w}.expect`);
      if (!Number.isInteger(x.gate)) e.push(`${at}: ${w}.expect.gate must be the gate number the run stops at`);
      if (!Array.isArray(x.commands)) e.push(`${at}: ${w}.expect.commands must list the commands before the stop ([] for none)`);
      if (!Array.isArray(x.mustGate) || !x.mustGate.length) e.push(`${at}: ${w}.expect.mustGate must list the commands that need a yes`);
    }
    return e;
  }
  if (d.kind !== "run") return [`${at}: "kind" must be "run" or "paper"`];
  unknown(d, RUN_KEYS, "the run declaration");
  if (!d.typed || !String(d.typed).startsWith(`/${wf}`)) e.push(`${at}: "typed" must be the request as typed, starting with /${wf}`);
  if (!Array.isArray(d.commands) || !d.commands.length) e.push(`${at}: "commands" must list at least one command`);
  for (const [i, c] of (d.commands || []).entries()) {
    const w = `commands[${i}]`;
    unknown(c, CMD_KEYS, w);
    const kinds = ["node", "python3", "npm"].filter((k) => k in c);
    if (kinds.length !== 1) { e.push(`${at}: ${w} needs exactly one of node, python3 or npm`); continue; }
    const script = c.node ?? c.python3;
    if (script !== undefined) {
      if (badPath(script) || !/^(workflows|design-system)\//.test(script)) e.push(`${at}: ${w}: the script must be a repo-relative path under workflows/ or design-system/`);
      else if (!exists(path.join(root, script))) e.push(`${at}: ${w}: ${script} does not exist`);
      if (FORBIDDEN_SCRIPTS.some((re) => re.test(script))) e.push(`${at}: ${w}: ${script} is never run by a test (it schedules, publishes or drives the phone)`);
    } else {
      if (badPath(c.prefix || "") || !/^workflows\//.test(c.prefix || "")) e.push(`${at}: ${w}: npm needs a repo-relative "prefix" under workflows/`);
      else {
        const pkg = path.join(root, c.prefix, "package.json");
        const body = exists(pkg) ? readJSON(pkg).scripts?.[c.npm] : undefined;
        if (body === undefined) e.push(`${at}: ${w}: npm script "${c.npm}" is not in ${c.prefix}/package.json`);
        else if (/output\/|MFK_OUT=|--render|--submit|--approve/.test(body)) e.push(`${at}: ${w}: npm script "${c.npm}" writes to output/ or renders/schedules on its own ("${body}"); call its script directly`);
      }
    }
    for (const a of c.args || []) {
      if (typeof a !== "string") e.push(`${at}: ${w}: args must be strings`);
      else if (FORBIDDEN_FLAGS.includes(a.split("=")[0])) e.push(`${at}: ${w}: ${a.split("=")[0]} is never used in a test`);
      else if (path.isAbsolute(a) || /(^|\/)output\//.test(a) || a.startsWith("~")) e.push(`${at}: ${w}: argument "${a}" names an absolute or output/ path`);
    }
    for (const [k, v] of Object.entries(c.env || {})) {
      if (OUTPUT_ENV.includes(k)) e.push(`${at}: ${w}: ${k} may only be set through "outEnv"`);
      if (typeof v !== "string" || path.isAbsolute(v) || /output\//.test(v) || /^~/.test(v)) e.push(`${at}: ${w}: env ${k} must be a plain value, not a path`);
    }
    for (const [k, v] of Object.entries(c.outEnv || {})) {
      const p = typeof v === "string" ? v : v?.path;
      if (badPath(p || "") || !/^out(\/|$)/.test(p)) e.push(`${at}: ${w}: outEnv ${k} must be "out" or a path under "out/"`);
      if (typeof v === "object" && Object.keys(v).some((x) => !["path", "repoRelative"].includes(x))) e.push(`${at}: ${w}: outEnv ${k} takes only path and repoRelative`);
    }
    if (c.expectExit !== undefined && !(Array.isArray(c.expectExit) && c.expectExit.every(Number.isInteger))) e.push(`${at}: ${w}: expectExit must be a list of exit codes`);
  }
  for (const p of d.sharedCaches || []) if (badPath(p) || !p.startsWith("output/")) e.push(`${at}: sharedCaches entries must be folders under output/ (the configured cache root)`);
  for (const r of d.requires || []) {
    const ok = typeof r === "string" ? !badPath(r)
      : r && typeof r === "object" && Object.keys(r).length === 1 && ((typeof r.config === "string" && r.config in KEYS && KEYS[r.config][1] === "path") || (typeof r.input === "string" && !badPath(r.input)));
    if (!ok) e.push(`${at}: requires entries are repo-relative paths, {"config": "<path key>"} or {"input": "<name in inputDirs>"}, never a place on one computer (${JSON.stringify(r)})`);
  }
  for (const r of d.compare?.rules || []) {
    if (!r.glob || !RULES.includes(r.rule)) e.push(`${at}: compare.rules entries need a glob and a rule (${RULES.join(", ")})`);
    if (r.rule === "ignore" && !r.why) e.push(`${at}: an ignore rule needs a "why" (${r.glob})`);
  }
  for (const [i, s] of (d.platformSteps || []).entries()) {
    const w = `platformSteps[${i}]`;
    if (!s || typeof s !== "object") { e.push(`${at}: ${w} must be an object`); continue; }
    unknown(s, ["step", "runsOn", "elsewhere", "why"], w);
    if (!s.step || !s.why) e.push(`${at}: ${w} needs "step" (what can't run everywhere) and "why" (what the stand-in leaves out)`);
    if (!Array.isArray(s.runsOn) || !s.runsOn.length || s.runsOn.some((p) => typeof p !== "string" || !PLATFORM_RE.test(p))) e.push(`${at}: ${w}.runsOn must list platforms as Node names them, "<platform>" or "<platform>-<arch>" (e.g. "darwin-arm64", "linux")`);
    const env = s.elsewhere?.env;
    if (!s.elsewhere || typeof s.elsewhere !== "object" || Object.keys(s.elsewhere).some((k) => k !== "env") || !env || typeof env !== "object" || !Object.keys(env).length) e.push(`${at}: ${w}.elsewhere must be {"env": {…}}: the variables that switch the step to its stand-in`);
    for (const [k, v] of Object.entries(env || {})) {
      if (OUTPUT_ENV.includes(k)) e.push(`${at}: ${w}: ${k} may only be set through "outEnv"`);
      if (typeof v !== "string" || path.isAbsolute(v) || /output\//.test(v) || /^~/.test(v)) e.push(`${at}: ${w}: env ${k} must be a plain value, not a path`);
    }
  }
  if (!Array.isArray(d.phase2)) e.push(`${at}: "phase2" must list what is still unknown without a live run ([] when nothing)`);
  return e;
}

// ---------- platforms ----------
// A step that runs only on some computers (the MLX voice cleaner needs Apple silicon) is declared in `platformSteps`
// with the variables that switch it to a stand-in that runs anywhere. On a platform outside its `runsOn`, every
// declared command gets those variables, the report and the record name the step as not run, and the two runs are
// compared as usual: both used the stand-in. On a listed platform nothing changes.
const PLATFORM_RE = /^(aix|android|darwin|freebsd|linux|openbsd|sunos|win32|cygwin|netbsd)(-(arm|arm64|ia32|loong64|mips|mipsel|ppc|ppc64|riscv64|s390|s390x|x64))?$/;
export const currentPlatform = () => `${process.platform}-${process.arch}`;
export function platformPlan(decl, platform = currentPlatform()) {
  const env = {}, notRun = [];
  for (const s of decl?.platformSteps || []) {
    if (s.runsOn.some((p) => p === platform || p === platform.split("-")[0])) continue;
    Object.assign(env, s.elsewhere.env);
    notRun.push({ step: s.step, runsOn: s.runsOn, env: s.elsewhere.env });
  }
  return { platform, env, notRun };
}
// The declared commands as this platform runs them (a command's own env wins over a stand-in's).
export function commandsFor(decl, platform = currentPlatform()) {
  const { env } = platformPlan(decl, platform);
  return (decl.commands || []).map((c) => (Object.keys(env).length ? { ...c, env: { ...env, ...(c.env || {}) } } : c));
}

// The invocation for one declared command: program, argv, env, and a commands.txt line with $RUN and
// ${CLAUDE_PROJECT_DIR} literal. `runRoot` is the run folder ($RUN); outputs go to $RUN/<wf>/out.
export function invocation(root, wf, c, runRoot) {
  const wfDir = path.join(runRoot, wf);
  const env = { ...(c.env || {}) }, shown = [];
  for (const [k, v] of Object.entries(c.outEnv || {})) {
    const rel = typeof v === "string" ? v : v.path;
    const abs = path.join(wfDir, rel);
    if (!abs.startsWith(wfDir + path.sep) && abs !== wfDir) throw new Error(`outEnv ${k} leaves the run folder`);
    const repoRel = typeof v === "object" && v.repoRelative;
    env[k] = repoRel ? path.relative(root, abs) : abs;
    shown.push(`${k}=${shQuote(repoRel ? path.relative(root, abs).replace(path.relative(root, runRoot), "$RUN") : `$RUN/${wf}/${rel}`)}`);
  }
  for (const [k, v] of Object.entries(c.env || {})) shown.push(`${k}=${shQuote(v)}`);
  let program, argv, display;
  const pd = (p) => shQuote(`\${CLAUDE_PROJECT_DIR}/${p}`);
  if (c.npm) {
    program = "npm"; argv = ["--prefix", path.join(root, c.prefix), "run", c.npm, ...((c.args || []).length ? ["--", ...c.args] : [])];
    display = `npm --prefix ${pd(c.prefix)} run ${c.npm}${(c.args || []).length ? ` -- ${c.args.map(shQuote).join(" ")}` : ""}`;
  } else {
    program = c.node !== undefined ? "node" : "python3";
    const script = c.node ?? c.python3;
    argv = [path.join(root, script), ...(c.args || [])];
    display = `${program} ${pd(script)}${(c.args || []).length ? " " + c.args.map(shQuote).join(" ") : ""}`;
  }
  return { program, argv, env, display: [...shown, display].join(" "), expectExit: c.expectExit ?? [0], script: c.node ?? c.python3 ?? `${c.prefix}/package.json#${c.npm}` };
}

// Paper workflows' scripts are refused by every repro, not only their own.
export function paperScriptDirs(root, workflows) {
  return workflows.filter((wf) => { try { return readJSON(declarationPath(root, wf)).kind === "paper"; } catch { return false; } }).map((wf) => `workflows/${wf}/`);
}

export function listWorkflows(root) {
  const dir = path.join(root, "workflows");
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules")
    .map((e) => e.name).sort();
}
