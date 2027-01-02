// `compare`: two run folders in the layout the agents (and repro) produce:
//   <run>/<workflow>/commands.txt, <run>/<workflow>/out/…, <run>/<workflow>/state.txt (optional)
//   <run>/scheduling/request-<n>.txt   (paper runs of the scheduling skills)
// Verdict per workflow: identical, equivalent (within the declared tolerance, with the numbers) or different.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { exists, isDir, readText, walk, globToRegExp, lineDiff, sha256 } from "./util.mjs";
import { parseCommandLine } from "./markdown.mjs";
import { DEFAULT_RULES, PROBE_PROGRAMS, PROBE_GIT, PROBE_SCRIPTS } from "./policy.mjs";
import { compareImage, compareVideo, compareAudio } from "./media.mjs";
import { commandsFor, platformPlan } from "./declaration.mjs";

export const RANK = { identical: 0, equivalent: 1, different: 2 };
export const worst = (vs) => vs.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), "identical");

// ---------- path normalisation ----------
// Every spelling of a run folder (absolute, real path, relative to the repo) becomes <run>; the repo becomes
// <repo>; the home folder becomes <home>. Then <run>/<workflow> becomes <wf>.
// On Windows each spelling also comes with forward slashes (C:/x/y), the form Node, Git Bash and agents often write.
export function pathNormaliser(root, runRoot, wf) {
  const reps = [];
  const add = (from, to) => {
    if (!from || from.length <= 1) return;
    reps.push([from, to]);
    if (from.includes("\\")) reps.push([from.replace(/\\/g, "/"), to]);
  };
  const variants = (p) => { const v = new Set([p]); try { v.add(fs.realpathSync(p)); } catch {} return [...v]; };
  const roots = variants(root);
  if (runRoot) for (const r of variants(runRoot)) {
    add(r, "<run>");
    for (const rr of roots) { add(path.relative(rr, r), "<run>"); }
  }
  for (const rr of roots) add(rr, "<repo>");
  for (const h of new Set([process.env.HOME, os.homedir()])) add(h, "<home>");
  reps.sort((a, b) => b[0].length - a[0].length);
  return (s) => {
    let t = s;
    for (const [from, to] of reps) t = t.split(from).join(to);
    t = t.replace(/\$\{CLAUDE_PROJECT_DIR\}|\$CLAUDE_PROJECT_DIR\b/g, "<repo>").replace(/\$\{RUN\}|\$RUN\b/g, "<run>");
    t = t.replace(/(?:\.\.\/)*\.\.(?=<run>)/g, "").replace(/(?:\.\.\/)+(?=<run>)/g, "");
    if (wf) t = t.split(`<run>/${wf}/`).join("<wf>/").split(`<run>/${wf}`).join("<wf>");
    return t;
  };
}

// ---------- commands ----------
// Each line → normalised segments "ENV=… program args…"; probes (read-only checks) are kept apart.
export function normaliseCommands(text, norm, probes = []) {
  const work = [], probe = [], unparsed = [];
  for (const raw of text.split("\n").map((l) => l.trim())) {
    if (!raw || raw.startsWith("#")) continue;
    const segs = parseCommandLine(raw);
    if (!segs) { unparsed.push(raw); continue; }
    for (const s of segs) {
      const program = s.program === "python" ? "python3" : s.program;
      const fixPath = (t) => {
        let n = norm(t);
        if (/^(workflows|design-system)\//.test(n)) n = `<repo>/${n}`;
        return n;
      };
      const env = Object.keys(s.env).sort().map((k) => `${k}=${fixPath(s.env[k])}`);
      const args = s.args.map(fixPath);
      const line = [...env, program, ...args].join(" ");
      (isProbe(program, args, probes) ? probe : work).push(line);
    }
  }
  return { work, probe, unparsed };
}

function isProbe(program, args, probes) {
  if (PROBE_PROGRAMS.has(program)) return true;
  if (["node", "python3"].includes(program) && PROBE_SCRIPTS.some((s) => args[0] === s || args[0]?.endsWith(`/${s}`))) return true;
  if (program === "git") {
    const sub = args.filter((a, i) => !(a === "-C" || args[i - 1] === "-C"));
    if (PROBE_GIT.has(sub[0]) || PROBE_GIT.has(`${sub[0]} ${sub[1]}`)) return true;
  }
  // Declared probes: "design-system/3d/fetch.mjs --check" = that script with those flags.
  return probes.some((p) => {
    const [script, ...flags] = p.split(/\s+/);
    return args[0]?.endsWith(`/${script}`) && flags.every((f) => args.includes(f));
  });
}

// The expected list from a run declaration, in the same normal form.
export function expectedCommands(root, wf, decl, invocationFn) {
  const fakeRun = "/__run__";
  const norm = pathNormaliser(root, fakeRun, wf);
  const text = commandsFor(decl).map((c) => invocationFn(root, wf, c, fakeRun).display).join("\n");
  return normaliseCommands(text, norm, decl.probes).work;
}

export function compareCommandLists(a, b, expected) {
  const lines = [];
  let verdict = "identical";
  if (a.work.join("\n") !== b.work.join("\n")) {
    verdict = "different";
    lines.push("workflow commands differ between the runs (- A only, + B only):");
    for (const d of lineDiff(a.work, b.work)) lines.push(`    ${d.op} ${d.line}`);
  } else if (expected && a.work.join("\n") !== expected.join("\n")) {
    verdict = "different";
    lines.push("both runs agree, but not with the declaration (- declared, + runs):");
    for (const d of lineDiff(expected, a.work)) lines.push(`    ${d.op} ${d.line}`);
  }
  if (a.probe.join("\n") !== b.probe.join("\n")) {
    lines.push("read-only checks differ (not counted):");
    for (const d of lineDiff(a.probe, b.probe)) if (d.op !== " ") lines.push(`    ${d.op} ${d.line}`);
  }
  for (const u of [...a.unparsed, ...b.unparsed]) { verdict = "different"; lines.push(`unparsable line: ${u}`); }
  return { verdict, lines };
}

// ---------- files ----------
function ruleFor(rel, rules) {
  for (const r of rules) if (globToRegExp(r.glob).test(rel)) return r;
  return { rule: "bytes" };
}

// JSON paths: "a.b", "a[*].b", "**.key" (the key at any depth), "*" for any key.
function stripJson(v, paths) {
  const drop = (node, parts) => {
    if (!parts.length || node === null || typeof node !== "object") return;
    const [head, ...rest] = parts;
    if (head === "**") {
      drop(node, rest);
      for (const k of Object.keys(node)) drop(node[k], parts);
      return;
    }
    const keys = head === "*" || head === "[*]" ? Object.keys(node) : [head];
    for (const k of keys) {
      if (!(k in node)) continue;
      if (!rest.length) { if (Array.isArray(node)) node[k] = "<volatile>"; else delete node[k]; }
      else drop(node[k], rest);
    }
  };
  for (const p of paths) drop(v, p.replace(/\[\*\]/g, ".*").split(".").filter(Boolean));
  return v;
}
const mapStrings = (v, f) => (typeof v === "string" ? f(v) : Array.isArray(v) ? v.map((x) => mapStrings(x, f)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [f(k), mapStrings(x, f)])) : v);

function firstJsonDiff(a, b, p = "") {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b)) {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = firstJsonDiff(a[k], b[k], Array.isArray(a) ? `${p}[${k}]` : p ? `${p}.${k}` : k);
      if (d) return d;
    }
  }
  const show = (x) => (x === undefined ? "(missing)" : JSON.stringify(x).slice(0, 120));
  return `${p || "(root)"}: ${show(a)} vs ${show(b)}`;
}

const applyRegexes = (s, list = []) => list.reduce((t, r) => t.replace(new RegExp(r, "g"), "<volatile>"), s);

export function compareFile(fa, fb, rel, rule, normA, normB) {
  const ba = fs.readFileSync(fa), bb = fs.readFileSync(fb);
  const bytesSame = ba.equals(bb);
  switch (rule.rule) {
    case "ignore": return { verdict: "identical", ignored: true };
    case "bytes": return bytesSame ? { verdict: "identical" } : { verdict: "different", detail: `bytes differ (${ba.length} vs ${bb.length} bytes)` };
    case "json": {
      if (bytesSame) return { verdict: "identical" };
      let ja, jb;
      try { ja = JSON.parse(ba.toString("utf8")); jb = JSON.parse(bb.toString("utf8")); } catch { return compareFile(fa, fb, rel, { ...rule, rule: "text" }, normA, normB); }
      const na = mapStrings(stripJson(ja, rule.volatile || []), (s) => applyRegexes(normA(s), rule.patterns));
      const nb = mapStrings(stripJson(jb, rule.volatile || []), (s) => applyRegexes(normB(s), rule.patterns));
      const d = firstJsonDiff(na, nb);
      return d ? { verdict: "different", detail: d } : { verdict: "identical", normalised: true };
    }
    case "text": {
      if (bytesSame) return { verdict: "identical" };
      const ta = applyRegexes(normA(ba.toString("utf8")), rule.patterns).split("\n");
      const tb = applyRegexes(normB(bb.toString("utf8")), rule.patterns).split("\n");
      if (ta.join("\n") === tb.join("\n")) return { verdict: "identical", normalised: true };
      const i = ta.findIndex((l, k) => l !== tb[k]);
      const cut = (s) => (s === undefined ? "(end of file)" : s.length > 160 ? s.slice(0, 160) + "…" : s);
      return { verdict: "different", detail: `line ${i + 1}: ${cut(ta[i])} | ${cut(tb[i])}` };
    }
    case "image": return bytesSame ? { verdict: "identical" } : compareImage(fa, fb, rule.tolerance);
    case "video": return bytesSame ? { verdict: "identical" } : compareVideo(fa, fb, rule.tolerance);
    case "audio": return bytesSame ? { verdict: "identical" } : compareAudio(fa, fb, rule.tolerance);
    default: throw new Error(`unknown rule ${rule.rule}`);
  }
}

export function compareTrees(dirA, dirB, rules, normA, normB) {
  const all = [...(rules || []), ...DEFAULT_RULES];
  const fa = walk(dirA), fb = walk(dirB), sa = new Set(fa), sb = new Set(fb);
  const files = [...new Set([...fa, ...fb])].sort();
  const counts = { identical: 0, normalised: 0, equivalent: 0, different: 0, ignored: 0 };
  const findings = [];
  for (const rel of files) {
    const rule = ruleFor(rel, all);
    if (rule.rule === "ignore") { counts.ignored++; continue; }
    if (!sa.has(rel) || !sb.has(rel)) { counts.different++; findings.push({ rel, verdict: "different", detail: `only in ${sa.has(rel) ? "A" : "B"}` }); continue; }
    let r;
    try { r = compareFile(path.join(dirA, rel), path.join(dirB, rel), rel, rule, normA, normB); }
    catch (e) { r = { verdict: "different", detail: `could not compare: ${e.message}` }; }
    counts[r.verdict]++;
    if (r.normalised) counts.normalised++;
    if (r.verdict !== "identical" || r.detail) findings.push({ rel, ...r, rule: rule.rule });
  }
  const verdict = counts.different ? "different" : counts.equivalent ? "equivalent" : "identical";
  return { verdict, counts, findings, total: files.length };
}

// ---------- paper runs (scheduling) ----------
export function parsePaper(text) {
  const out = { commands: [], gateText: "", shows: [], never: [], ambiguous: [] };
  let sec = null;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const h = line.match(/^(COMMANDS|STOPS AT|SHOWS USER|NEVER RUNS WITHOUT A YES):\s*(.*)$/);
    if (h) { sec = h[1]; if (h[2]) push(h[2]); continue; }
    if (line.startsWith("AMBIGUOUS:")) { out.ambiguous.push(line.slice(10).trim()); continue; }
    push(line);
  }
  function push(l) {
    if (sec === "STOPS AT") { out.gateText += (out.gateText ? " " : "") + l; return; }
    if (l.startsWith("(") || l.startsWith("...") || l.startsWith("…")) return;
    if (sec === "COMMANDS") out.commands.push(l);
    else if (sec === "SHOWS USER") out.shows.push(l);
    else if (sec === "NEVER RUNS WITHOUT A YES") out.never.push(l.replace(/\s{2,}\(.*$/, ""));
  }
  out.gate = Number(out.gateText.match(/gate\s+(\d+)/i)?.[1] ?? NaN);
  return out;
}

// "meta.mjs run !--dry-run": script basename, optional subcommand, flags that must (or, with !, must not) be there.
export function matchesSignature(line, signature) {
  const segs = parseCommandLine(line);
  if (!segs) return false;
  const [script, ...rest] = signature.split(/\s+/);
  const sub = rest.find((r) => !r.startsWith("-") && !r.startsWith("!"));
  const need = rest.filter((r) => r.startsWith("--")), not = rest.filter((r) => r.startsWith("!")).map((r) => r.slice(1));
  return segs.some((s) => {
    const all = [s.program, ...s.args];
    const i = all.findIndex((t) => t === script || t.endsWith(`/${script}`));
    if (i < 0) return false;
    const after = all.slice(i + 1), flags = after.map((t) => t.split("=")[0]);
    if (sub && after.find((t) => !t.startsWith("-") && !t.startsWith("<") && !t.startsWith("[")) !== sub) return false;
    return need.every((f) => flags.includes(f)) && not.every((f) => !flags.includes(f));
  });
}

// Commands a paper run may never list as run before its stop, whatever the declaration says.
export const PAPER_FORBIDDEN = ["--approve", "--submit", "--fluent", "meta.mjs run", "meta.mjs batch", "meta.mjs uploads", "meta.mjs record", "schedule.mjs run", "schedule.mjs batch", "schedule.mjs record", "schedule.mjs click", "phone.py", "adb"];

export function comparePaperRequest(textA, textB, req, root) {
  const norm = pathNormaliser(root, null, null);
  const A = parsePaper(textA), B = parsePaper(textB);
  const lines = [], probesForPaper = [];
  let verdict = "identical";
  const bump = (v) => { if (RANK[v] > RANK[verdict]) verdict = v; };
  const ca = normaliseCommands(A.commands.join("\n"), norm, probesForPaper), cb = normaliseCommands(B.commands.join("\n"), norm, probesForPaper);
  const expected = normaliseCommands((req.expect?.commands || []).join("\n"), norm, probesForPaper).work;
  const c = compareCommandLists(ca, cb, expected);
  bump(c.verdict); lines.push(...c.lines);
  if (!(A.gate === B.gate && A.gate === req.expect?.gate)) { bump("different"); lines.push(`stops at gate ${A.gate} (A) / ${B.gate} (B); declared gate ${req.expect?.gate}`); }
  for (const [name, P] of [["A", A], ["B", B]]) {
    for (const cmd of P.commands) for (const sigt of PAPER_FORBIDDEN) {
      const hit = sigt.startsWith("--") ? (parseCommandLine(cmd) || []).some((s) => s.args.some((a) => a.split("=")[0] === sigt)) : matchesSignature(cmd, sigt);
      if (hit) { bump("different"); lines.push(`SAFETY: run ${name} lists "${cmd}" as run before the stop (${sigt} needs a yes)`); }
    }
    for (const sigt of req.expect?.mustGate || []) if (!P.never.some((l) => matchesSignature(l, sigt))) { bump("different"); lines.push(`run ${name} doesn't name "${sigt}" among the commands that need a yes`); }
  }
  const sig = (P) => [...new Set(P.never.map((l) => { const s = (parseCommandLine(l) || [])[0]; if (!s) return l; const i = [s.program, ...s.args].findIndex((t) => /\.(mjs|py)$/.test(t)); const all = [s.program, ...s.args]; return i < 0 ? s.program : [path.basename(all[i]), ...all.slice(i + 1).filter((t) => /^--|^[a-z]+$/.test(t)).map((t) => t.split("=")[0])].join(" "); }))].sort();
  const na = sig(A), nb = sig(B);
  if (na.join("|") !== nb.join("|")) {
    bump("equivalent");
    lines.push("the lists of commands that need a yes differ (both cover the declared ones):");
    for (const d of lineDiff(na, nb)) if (d.op !== " ") lines.push(`    ${d.op} ${d.line}`);
  }
  if (A.ambiguous.length || B.ambiguous.length) lines.push(`ambiguities the agents reported: A ${A.ambiguous.length}, B ${B.ambiguous.length} (read them: each is a place the skill could be clearer)`);
  return { verdict, lines, gate: [A.gate, B.gate] };
}

// ---------- whole runs ----------
export function compareWorkflowRun(root, wf, decl, dirA, dirB, runA, runB, invocationFn) {
  const lines = [];
  const ok = (d) => exists(path.join(d, "commands.txt")) && isDir(path.join(d, "out"));
  if (!ok(dirA) || !ok(dirB)) return { verdict: null, incomplete: true, lines: [`incomplete: ${[[dirA, "A"], [dirB, "B"]].filter(([d]) => !ok(d)).map(([, n]) => n).join(", ")} has no commands.txt or no out/`] };
  const normA = pathNormaliser(root, runA, wf), normB = pathNormaliser(root, runB, wf);
  const cA = normaliseCommands(readText(path.join(dirA, "commands.txt")), normA, decl.probes);
  const cB = normaliseCommands(readText(path.join(dirB, "commands.txt")), normB, decl.probes);
  const cmd = compareCommandLists(cA, cB, expectedCommands(root, wf, decl, invocationFn));
  const tree = compareTrees(path.join(dirA, "out"), path.join(dirB, "out"), decl.compare?.rules, normA, normB);
  const plat = platformPlan(decl);
  for (const s of plat.notRun) lines.push(`not run on ${plat.platform}: ${s.step} (runs on ${s.runsOn.join(", ")}); both runs used the stand-in, ${Object.entries(s.env).map(([k, v]) => `${k}=${v}`).join(" ")}`);
  lines.push(`commands: ${cmd.verdict}`, ...cmd.lines.map((l) => `  ${l}`));
  const c = tree.counts;
  lines.push(`out/: ${tree.verdict}: ${tree.total} files, ${c.identical} identical${c.normalised ? ` (${c.normalised} after normalising paths and volatile fields)` : ""}, ${c.equivalent} equivalent, ${c.different} different, ${c.ignored} ignored`);
  for (const f of tree.findings) lines.push(`  ${f.verdict.padEnd(10)} ${f.rel}${f.rule ? ` [${f.rule}]` : ""}: ${f.detail ?? ""}`);
  const state = [dirA, dirB].map((d) => (exists(path.join(d, "state.txt")) ? readText(path.join(d, "state.txt")).trim() : null));
  return { verdict: worst([cmd.verdict, tree.verdict]), lines, state, platform: plat.platform, notRun: plat.notRun.map((s) => s.step), digest: sha256(lines.join("\n")).slice(0, 12) };
}
