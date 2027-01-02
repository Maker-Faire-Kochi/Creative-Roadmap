// A workflow's state hash, the tracked record of passing runs (verified.json), and the pre-push check.
// The hash covers .claude/skills/<wf>/ and workflows/<wf>/ (its test.json included) minus STATE_EXCLUDE,
// plus the shared machine-config code (STATE_SHARED) and the declaration's `stateAlso` paths. Files are hashed as git blob ids and submodules by their commit,
// so the hash of a working tree equals the hash of the commit that holds the same files. Working-tree files go through
// git's own clean filters, so the CRLF line ends of a Windows checkout (core.autocrlf) don't change the hash.
import fs from "node:fs";
import path from "node:path";
import { git, exists, isDir, readJSON, gitBlobSha, gitBlobShas, sha256, globMatch, today } from "./util.mjs";
import { STATE_EXCLUDE, STATE_SHARED } from "./policy.mjs";
import { listWorkflows } from "./declaration.mjs";

export const VERIFIED = "tests/workflows/verified.json";

function scope(root, wf, decl) {
  const bases = [`.claude/skills/${wf}`, `workflows/${wf}`, ...STATE_SHARED, ...((decl && decl.stateAlso) || [])];
  return (p) => bases.some((b) => {
    if (!(p === b || p.startsWith(`${b}/`))) return false;
    if (!p.startsWith(`workflows/${wf}/`)) return true;
    const rel = p.slice(`workflows/${wf}/`.length);
    return !STATE_EXCLUDE.some((g) => globMatch(g, rel));
  });
}

function declAt(root, wf, commit) {
  try {
    const t = commit ? git(root, ["show", `${commit}:workflows/${wf}/test.json`], { allowFail: true }) : fs.readFileSync(path.join(root, "workflows", wf, "test.json"), "utf8");
    return t ? JSON.parse(t) : null;
  } catch { return null; }
}

// commit: a commit id, or null for the working tree (tracked + untracked, not ignored).
export function stateHash(root, wf, commit = null) {
  const decl = declAt(root, wf, commit);
  const inScope = scope(root, wf, decl);
  const bases = [`.claude/skills/${wf}`, `workflows/${wf}`, ...STATE_SHARED, ...((decl && decl.stateAlso) || [])];
  const entries = [];
  if (commit) {
    const out = git(root, ["ls-tree", "-r", "--full-tree", commit, "--", ...bases], { allowFail: true }) || "";
    for (const l of out.split("\n").filter(Boolean)) {
      const [meta, p] = l.split("\t");
      const [, , id] = meta.split(" ");
      if (inScope(p)) entries.push(`${p}\0${id}`);
    }
  } else {
    const staged = git(root, ["ls-files", "-s", "--", ...bases]) || "";
    const links = new Map(staged.split("\n").filter((l) => l.startsWith("160000 ")).map((l) => [l.split("\t")[1], true]));
    const files = (git(root, ["ls-files", "--cached", "--others", "--exclude-standard", "--", ...bases]) || "").split("\n").filter(Boolean);
    const blobs = [];
    for (const p of new Set(files)) {
      if (!inScope(p)) continue;
      const abs = path.join(root, p);
      if (links.has(p)) { const h = git(root, ["-C", abs, "rev-parse", "HEAD"], { allowFail: true }); entries.push(`${p}\0${(h || "uninitialised").trim()}`); continue; }
      if (!exists(abs) || isDir(abs)) continue; // deleted in the working tree
      blobs.push(p);
    }
    // A file that differs from the index only by CRLF line ends (a checkout made with core.autocrlf, later turned
    // off) counts as the index's file: line ends are not a change of state.
    const index = new Map(staged.split("\n").filter(Boolean).map((l) => [l.split("\t")[1], l.split(" ")[1]]));
    for (const [p, id] of gitBlobShas(root, blobs)) {
      let use = id;
      if (index.has(p) && id !== index.get(p)) {
        const buf = fs.readFileSync(path.join(root, p));
        if (buf.includes("\r\n") && gitBlobSha(Buffer.from(buf.toString("latin1").replace(/\r\n/g, "\n"), "latin1")) === index.get(p)) use = index.get(p);
      }
      entries.push(`${p}\0${use}`);
    }
  }
  entries.sort();
  return `sha256:${sha256(entries.join("\n"))}`;
}

export function readVerified(root, commit = null) {
  try {
    if (commit) { const t = git(root, ["show", `${commit}:${VERIFIED}`], { allowFail: true }); return t ? JSON.parse(t) : { workflows: {} }; }
    return exists(path.join(root, VERIFIED)) ? readJSON(path.join(root, VERIFIED)) : { workflows: {} };
  } catch { return { workflows: {} }; }
}

export function record(root, wf, entry) {
  const v = readVerified(root);
  v.version = 1;
  v.note = "Written by tests/workflows/wf.mjs (repro, or compare --record) when a workflow passes. Don't edit by hand; see tests/workflows/README.md.";
  v.workflows = v.workflows || {};
  v.workflows[wf] = { state: entry.state, verdict: entry.verdict, how: entry.how, date: today(), summary: entry.summary };
  // where it passed ("linux-x64"), and the platform-dependent steps that ran as their stand-ins there
  if (entry.platform) v.workflows[wf].platform = entry.platform;
  if (entry.notRun?.length) v.workflows[wf].notRun = entry.notRun;
  v.workflows = Object.fromEntries(Object.entries(v.workflows).sort(([a], [b]) => a.localeCompare(b)));
  fs.mkdirSync(path.dirname(path.join(root, VERIFIED)), { recursive: true });
  fs.writeFileSync(path.join(root, VERIFIED), JSON.stringify(v, null, 2) + "\n");
}

const ZERO = /^0+$/;

// The pushed range for one ref update: the commit the remote has, or for a new branch the parent of the oldest
// commit no remote has (null when there is none, i.e. everything is new).
function baseFor(root, localSha, remoteSha) {
  if (remoteSha && !ZERO.test(remoteSha) && git(root, ["cat-file", "-e", `${remoteSha}^{commit}`], { allowFail: true }) !== null) return remoteSha;
  const fresh = (git(root, ["rev-list", localSha, "--not", "--remotes"], { allowFail: true }) || "").split("\n").filter(Boolean);
  if (!fresh.length) return localSha;
  const oldest = fresh[fresh.length - 1];
  return git(root, ["rev-parse", "--verify", "--quiet", `${oldest}^`], { allowFail: true })?.trim() || null;
}

// For each pushed ref: every workflow whose state differs between the remote's commit and the pushed one
// must have a passing record for the pushed state in the pushed verified.json.
export function hookCheck(root, refLines) {
  const problems = [], seen = [];
  for (const line of refLines) {
    const [localRef, localSha, , remoteSha] = line.trim().split(/\s+/);
    if (!localSha || ZERO.test(localSha)) continue; // a delete
    const base = baseFor(root, localSha, remoteSha);
    const verified = readVerified(root, localSha);
    const wfs = new Set([...listWorkflowsAt(root, localSha), ...(base ? listWorkflowsAt(root, base) : [])]);
    for (const wf of wfs) {
      const now = stateHash(root, wf, localSha);
      const before = base ? stateHash(root, wf, base) : null;
      if (now === before) continue;
      seen.push(wf);
      if (!listWorkflowsAt(root, localSha).includes(wf)) continue; // removed
      const rec = verified.workflows?.[wf];
      if (!rec) problems.push(`${wf}: changed in ${localRef}, and ${VERIFIED} has no passing run for it`);
      else if (rec.state !== now) problems.push(`${wf}: changed in ${localRef} since its recorded run (${rec.date}, ${rec.verdict}); the record is for another state`);
      else if (!["identical", "equivalent"].includes(rec.verdict)) problems.push(`${wf}: its recorded verdict is ${rec.verdict}`);
    }
  }
  return { problems, changed: [...new Set(seen)] };
}

function listWorkflowsAt(root, commit) {
  const out = git(root, ["ls-tree", "-d", "--name-only", commit, "workflows/"], { allowFail: true }) || "";
  return out.split("\n").filter(Boolean).map((p) => p.replace(/^workflows\//, "")).filter((n) => n && n !== "node_modules");
}

export { listWorkflows };
