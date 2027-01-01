// `check`: static checks of every workflow, its skill, its test declaration and the two indexes.
// No network and no workflow runs; safe in a git hook.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { exists, isDir, readText, readJSON, run, git, globMatch } from "./util.mjs";
import { parseFrontmatter, headings, scanInline, skillCommands, parseCommandLine } from "./markdown.mjs";
import { listWorkflows, loadDeclaration } from "./declaration.mjs";
import { SKILL_KEYS, EXTERNAL_FLAGS, SCAN_PATTERNS, SCAN_SCOPE, SCAN_SKIP, SCAN_ALLOW } from "./policy.mjs";

export function check(root, opts = {}) {
  const errors = [], warnings = [], notes = [];
  const stats = { links: 0, anchors: 0, scripts: 0, flags: 0, npm: 0, proseFlags: 0, privacyFiles: 0 };
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const workflows = listWorkflows(root);
  const skillsDir = path.join(root, ".claude/skills");
  const skills = isDir(skillsDir) ? fs.readdirSync(skillsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : [];
  const agents = exists(path.join(root, "AGENTS.md")) ? readText(path.join(root, "AGENTS.md")) : "";
  const index = exists(path.join(root, "workflows/README.md")) ? readText(path.join(root, "workflows/README.md")) : "";
  const submodules = submodulePaths(root);

  // Pairing: workflow ↔ skill ↔ declaration ↔ indexes.
  for (const wf of workflows) {
    if (!exists(path.join(root, "workflows", wf, "README.md"))) err(`workflows/${wf}`, "no README.md (the runbook)");
    if (!skills.includes(wf)) err(`workflows/${wf}`, `no skill at .claude/skills/${wf}/SKILL.md`);
    if (!agents.includes(`workflows/${wf}/`)) err("AGENTS.md", `the workflow list doesn't mention \`workflows/${wf}/\``);
    if (!new RegExp(`^\\|\\s*\`${wf}/\`\\s*\\|`, "m").test(index)) err("workflows/README.md", `the table has no row for \`${wf}/\``);
    const { errors: de } = loadDeclaration(root, wf);
    de.forEach((m) => errors.push(m));
  }
  for (const s of skills) if (!workflows.includes(s)) err(`.claude/skills/${s}`, "a skill with no workflow folder of the same name");

  // Each skill.
  for (const s of skills) {
    const rel = `.claude/skills/${s}/SKILL.md`, file = path.join(root, rel);
    if (!exists(file)) { err(rel, "missing"); continue; }
    const text = readText(file);
    checkSkill(root, s, rel, text, err, warnings, submodules, stats);
  }

  // The official validator, when the Claude Code CLI is installed (no network; about 8 s).
  if (!opts.noValidator && skills.length) {
    const v = run("claude", ["plugin", "validate", path.join(root, ".claude/skills"), "--strict"], { timeout: 60000 });
    if (v.error && v.error.code === "ENOENT") warnings.push("claude plugin validate: skipped (the claude CLI is not on the PATH)");
    else if (v.status !== 0) err(".claude/skills", `claude plugin validate --strict failed:\n${(v.stdout + v.stderr).trim()}`);
    else notes.push("claude plugin validate --strict: passed");
  }

  // Privacy and device-specific values in committed workflows, skills, tooling and docs.
  const patterns = [...SCAN_PATTERNS, ...machinePatterns(root)];
  for (const f of scanFiles(root)) {
    stats.privacyFiles++;
    const text = readText(path.join(root, f));
    text.split("\n").forEach((line, i) => {
      for (const p of patterns) for (const m of line.matchAll(p.re)) {
        if (p.allow?.includes(m[0])) continue;
        if (SCAN_ALLOW.some((a) => a.file === f && a.what === p.what)) continue;
        err(`${f}:${i + 1}`, `${p.what} "${m[0].trim()}": machine settings go in the config (workflows/README.md § Machine config)`);
      }
    });
  }
  notes.push(`checked ${stats.links} relative links (${stats.anchors} with an anchor), ${stats.scripts} script invocations with ${stats.flags} flags, ${stats.npm} npm scripts, ${stats.proseFlags} flags named in prose, ${stats.privacyFiles} files for private or device-specific values`);
  return { errors, warnings, notes, workflows, skills };
}

function checkSkill(root, name, rel, text, err, warnings, submodules, stats) {
  const fm = parseFrontmatter(text);
  if (fm.error) err(rel, fm.error);
  else {
    const d = fm.data;
    for (const k of fm.keys) if (!SKILL_KEYS.includes(k)) err(rel, `frontmatter key "${k}" is not one of ${SKILL_KEYS.join(", ")}`);
    if (new Set(fm.keys).size !== fm.keys.length) err(rel, "a frontmatter key is repeated");
    if (d.name !== name) err(rel, `name "${d.name}" must equal the folder name "${name}"`);
    if (typeof d.name === "string") {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.name)) err(rel, "name must be lowercase letters, digits and single hyphens");
      if (d.name.length > 64) err(rel, `name is ${d.name.length} characters (max 64)`);
      if (/claude|anthropic/.test(d.name)) err(rel, 'name may not contain "claude" or "anthropic"');
    }
    if (typeof d.description !== "string" || !d.description.trim()) err(rel, "description is missing");
    else {
      if (d.description.length > 1024) err(rel, `description is ${d.description.length} characters (max 1,024)`);
      if (/[<>]/.test(d.description)) err(rel, "description may not contain < or >");
    }
    if ("disable-model-invocation" in d && typeof d["disable-model-invocation"] !== "boolean") err(rel, "disable-model-invocation must be true or false");
  }
  const lines = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  if (lines >= 500) err(rel, `${lines} lines (must stay under 500)`);
  const argCount = (text.match(/\$ARGUMENTS/g) || []).length;
  if (argCount !== 1) err(rel, `$ARGUMENTS appears ${argCount} times (exactly once)`);
  const h2 = headings(text).filter((h) => h.level === 2);
  if (!h2.length || h2[0].text !== "Stop and ask (gates)") err(rel, `the first H2 must be "Stop and ask (gates)" (found "${h2[0]?.text ?? "none"}")`);

  // Links and anchors.
  const dir = path.dirname(path.join(root, rel));
  for (const { target, line } of scanInline(text).links) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue; // http:, mailto: …
    stats.links++;
    if (target.includes("#")) stats.anchors++;
    const [p, anchor] = target.split("#");
    const file = p ? path.resolve(dir, decodeURIComponent(p)) : path.join(root, rel);
    if (!exists(file)) { err(`${rel}:${line}`, `link target ${p} does not exist`); continue; }
    if (anchor !== undefined && /\.md$/i.test(file) && !headings(readText(file)).some((h) => h.slug === decodeURIComponent(anchor)))
      err(`${rel}:${line}`, `anchor #${anchor} is not a heading in ${path.relative(root, file)}`);
  }

  // Commands: script paths exist, flags are the script's, npm scripts exist.
  const named = [];
  const cmds = skillCommands(text);
  for (const c of cmds) for (const seg of parseCommandLine(c.raw) || []) for (const a of seg.args) {
    const m = a.match(/\$\{CLAUDE_PROJECT_DIR\}\/(.+)/);
    if (m) named.push(m[1]);
  }
  const resolveScript = (tok) => {
    const t = tok.replace(/^\$\{CLAUDE_PROJECT_DIR\}\//, "").replace(/^\$CLAUDE_PROJECT_DIR\//, "");
    if (t.startsWith("…/") || t.startsWith(".../")) {
      const base = t.replace(/^(…|\.\.\.)\//, "");
      const hits = [...new Set(named.filter((n) => n.endsWith(`/${base}`)))];
      return hits.length === 1 ? hits[0] : { error: hits.length ? `"${tok}" matches several scripts` : `"${tok}" matches no script named in full elsewhere in the skill` };
    }
    return t;
  };
  const scriptFlags = new Map();
  for (const c of cmds) {
    const segs = parseCommandLine(c.raw);
    if (!segs) { err(`${rel}:${c.line}`, `unbalanced quotes in command: ${c.raw}`); continue; }
    for (const seg of segs) {
      const where = `${rel}:${c.line}`;
      if (["node", "python3", "python"].includes(seg.program) && seg.args[0]) {
        const tok = seg.args[0];
        if (!/CLAUDE_PROJECT_DIR|^(…|\.\.\.)\//.test(tok)) continue; // e.g. node -e, or a relative helper
        const s = resolveScript(tok);
        if (typeof s === "object") { err(where, s.error); continue; }
        if (s.includes("<")) continue;
        const abs = path.join(root, s);
        if (!exists(abs)) { if (!underSubmodule(s, submodules, root, warnings, where)) err(where, `script ${s} does not exist`); continue; }
        const src = sourceWithImports(abs);
        stats.scripts++;
        for (const f of flagsIn(seg.args.slice(1))) {
          stats.flags++;
          if (!src.includes(f)) err(where, `${f} is not in ${s} or the files it imports`);
          scriptFlags.set(f, true);
        }
      } else if (seg.program === "npm") {
        const pi = seg.args.indexOf("--prefix"), ri = seg.args.indexOf("run");
        if (pi < 0 || ri < 0) continue; // npm install etc.
        const prefix = seg.args[pi + 1].replace(/^\$\{CLAUDE_PROJECT_DIR\}\/?/, "");
        if (prefix.includes("<")) continue;
        const pkg = path.join(root, prefix, "package.json");
        if (!exists(pkg)) { if (!underSubmodule(prefix, submodules, root, warnings, where)) err(where, `${prefix}/package.json does not exist`); continue; }
        const script = seg.args[ri + 1];
        stats.npm++;
        if (!readJSON(pkg).scripts?.[script]) err(where, `npm script "${script}" is not in ${prefix}/package.json`);
      } else if (seg.program === "git") {
        // nothing to check
      }
    }
  }
  // Flags named in prose (`--partial`, or another workflow's `--ai-label`) must exist in some workflow script:
  // this catches a misspelt or removed flag that no command line shows.
  const allSrc = allWorkflowSource(root);
  for (const { code, line } of scanInline(text).spans) {
    for (const f of flagsIn(code.split(/[\s/]+/))) {
      if (scriptFlags.has(f) || EXTERNAL_FLAGS.has(f)) continue;
      stats.proseFlags++;
      if (!allSrc.includes(f)) err(`${rel}:${line}`, `${f} is not a flag of any workflow script`);
    }
  }
}

let srcCache = null;
function allWorkflowSource(root) {
  if (srcCache?.root === root) return srcCache.text;
  const files = (git(root, ["ls-files", "--cached", "--others", "--exclude-standard", "--", "workflows", "design-system"], { allowFail: true }) || "").split("\n")
    .filter((f) => /\.(mjs|js|py|ts|sh|swift)$/.test(f) && !f.includes("node_modules/") && !f.includes("/vendor/"));
  const text = files.filter((f) => exists(path.join(root, f))).map((f) => readText(path.join(root, f))).join("\n");
  srcCache = { root, text };
  return text;
}

const flagsIn = (toks) => [...new Set(toks.flatMap((t) => [...String(t).matchAll(/(?:^|[[|(\s])(--[a-z][a-z0-9-]*)/g)].map((m) => m[1])).filter((f) => !EXTERNAL_FLAGS.has(f)))];

function underSubmodule(rel, submodules, root, warnings, where) {
  const sm = submodules.find((s) => rel.startsWith(`${s}/`));
  if (!sm) return false;
  if (exists(path.join(root, sm, ".git"))) return false; // initialised: a missing file is a real error
  warnings.push(`${where}: ${rel} not checked (submodule ${sm} is not initialised)`);
  return true;
}

function submodulePaths(root) {
  const f = path.join(root, ".gitmodules");
  if (!exists(f)) return [];
  return [...readText(f).matchAll(/^\s*path\s*=\s*(.+)$/gm)].map((m) => m[1].trim());
}

// A script's text plus every relative import it reaches (same package), so flags parsed in a helper count.
export function sourceWithImports(file, seen = new Set()) {
  if (seen.has(file) || !exists(file) || isDir(file)) return "";
  seen.add(file);
  const src = readText(file);
  let all = src;
  for (const m of src.matchAll(/(?:import\s[^'"]*?from\s*|import\s*\(\s*|import\s+|require\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
    all += "\n" + sourceWithImports(path.resolve(path.dirname(file), m[1]), seen);
  }
  return all;
}

function scanFiles(root) {
  const listed = git(root, ["ls-files", "--cached", "--others", "--exclude-standard"], { allowFail: true });
  const files = listed ? listed.split("\n").filter(Boolean) : [];
  return files.filter((f) => SCAN_SCOPE.some((g) => (g.includes("/") ? globMatch(g, f) : f === g)) && !SCAN_SKIP.some((g) => globMatch(g, f)) && isFile(path.join(root, f)) && !isBinary(path.join(root, f)));
}
const isFile = (f) => { try { return fs.statSync(f).isFile(); } catch { return false; } };
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Patterns that depend on the computer the check runs on: its user's login name as a path segment, its own name,
// and a path that starts in a top-level folder of the repo git doesn't track (a week's footage folder, say; not a
// folder the scan covers, which is new source on its way in). On a fresh clone those don't exist, so they only catch
// values copied from the machine that has them.
export function machinePatterns(root) {
  const out = [];
  let user = "";
  try { user = os.userInfo().username; } catch {}
  if (user && user.length >= 2 && !repoWord(root, user)) out.push({ what: "user name in a path", re: new RegExp(`(?:^|[\\/])${escapeRe(user)}(?=[\\/])`, "g") });
  const host = os.hostname().replace(/\.(local|lan|home)$/i, "");
  if (host.length >= 4 && !/^(localhost|runner)$/i.test(host)) out.push({ what: "computer name", re: new RegExp(escapeRe(host), "gi") });
  const untracked = (git(root, ["ls-files", "--others", "--exclude-standard", "--directory"], { allowFail: true }) || "").split("\n")
    .filter((p) => /^[^/]+\/$/.test(p)).map((p) => p.slice(0, -1)).filter((d) => !SCAN_SCOPE.some((g) => g.split("/")[0] === d));
  if (untracked.length) out.push({ what: "path into an untracked folder (name the input relative to the config's inputDirs)", re: new RegExp(`(?:^|[\\s"'\`(=:,[])(?:${untracked.map(escapeRe).join("|")})/`, "g") });
  return out;
}
// A login name that main already uses as a path segment is the repo's own word, and the check can't tell the two apart
// (a login called "studio" and Poster Studio's "/studio/src/" imports: every file that imports it failed). The check
// skips that name there; the home-folder path rule still catches the name inside a home folder on any system.
function repoWord(root, name) {
  const ref = git(root, ["rev-parse", "--verify", "-q", "origin/main"], { allowFail: true }) ? "origin/main" : "HEAD";
  return !!git(root, ["grep", "-l", "-I", "-E", `(^|[/\\\\])${escapeRe(name)}[/\\\\]`, ref, "--", "."], { allowFail: true });
}
const isBinary = (f) => { const b = fs.readFileSync(f).subarray(0, 4096); return b.includes(0); };
