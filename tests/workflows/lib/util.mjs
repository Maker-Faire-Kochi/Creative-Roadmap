// Shared helpers: repo root, git, files, globs, a small shell tokenizer, hashing. Node built-ins only.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const TOOL_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_ROOT = path.resolve(TOOL_DIR, "../..");

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: opts.encoding ?? "utf8", maxBuffer: 1 << 30, ...opts });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, error: r.error };
}

export function git(root, args, opts = {}) {
  const r = run("git", ["-C", root, ...args], opts);
  if (r.status !== 0 && !opts.allowFail) throw new Error(`git ${args.join(" ")}: ${r.stderr || r.error}`);
  return r.status === 0 ? r.stdout : null;
}

export const exists = (p) => { try { fs.statSync(p); return true; } catch { return false; } };
export const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
// Text as git stores it: a checkout with core.autocrlf (the Windows default) has CRLF line ends on disk.
export const readText = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
export const readJSON = (p) => JSON.parse(readText(p));
export const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
export const gitBlobSha = (buf) => crypto.createHash("sha1").update(`blob ${buf.length}\0`).update(buf).digest("hex");

// The blob ids git would give these working-tree files if they were added now: the same clean filters (autocrlf,
// .gitattributes) as `git add`, so a Windows checkout with CRLF line ends hashes like the commit that holds it.
// One git process for the lot. Returns a Map of repo-relative path to blob id.
export function gitBlobShas(root, paths) {
  const out = new Map();
  if (!paths.length) return out;
  const r = run("git", ["-C", root, "hash-object", "--stdin-paths"], { input: paths.join("\n") + "\n" });
  const ids = r.status === 0 ? r.stdout.split("\n").map((l) => l.trim()).filter(Boolean) : [];
  if (ids.length !== paths.length) throw new Error(`git hash-object: ${r.stderr || r.error || "unexpected output"}`);
  paths.forEach((p, i) => out.set(p, ids[i]));
  return out;
}

// Every file under dir, as forward-slash paths relative to dir (symlinked files followed, symlinked dirs not).
export function walk(dir, rel = "") {
  const out = [];
  let entries;
  try { entries = fs.readdirSync(path.join(dir, rel), { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(dir, r));
    else if (e.isFile() || (e.isSymbolicLink() && !isDir(path.join(dir, r)))) out.push(r);
  }
  return out.sort();
}

// Glob → RegExp. Supports **, *, ?, {a,b}. Patterns without a slash match the basename anywhere.
export function globToRegExp(glob) {
  let g = glob;
  if (!g.includes("/")) g = `**/${g}`;
  let re = "";
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*") {
      if (g[i + 1] === "*") {
        i++;
        if (g[i + 1] === "/") { i++; re += "(?:.*/)?"; } else re += ".*";
      } else re += "[^/]*";
    } else if (c === "?") re += "[^/]";
    else if (c === "{") {
      const end = g.indexOf("}", i);
      re += `(?:${g.slice(i + 1, end).split(",").map((s) => s.replace(/[.+^$()|[\]\\]/g, "\\$&")).join("|")})`;
      i = end;
    } else re += c.replace(/[.+^$()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}
export const globMatch = (glob, p) => globToRegExp(glob).test(p);

// A small POSIX-ish tokenizer for one command line. Quotes are removed, $VARS are kept as text,
// and the operators && || ; | become their own tokens. Returns null on an unclosed quote.
export function tokenize(line) {
  const toks = [];
  let cur = "", have = false, i = 0;
  const push = () => { if (have) toks.push(cur); cur = ""; have = false; };
  while (i < line.length) {
    const c = line[i];
    if (c === "'") {
      const end = line.indexOf("'", i + 1);
      if (end < 0) return null;
      cur += line.slice(i + 1, end); have = true; i = end + 1;
    } else if (c === '"') {
      i++;
      while (i < line.length && line[i] !== '"') {
        if (line[i] === "\\" && i + 1 < line.length && '"\\$`'.includes(line[i + 1])) { cur += line[i + 1]; i += 2; }
        else cur += line[i++];
      }
      if (i >= line.length) return null;
      have = true; i++;
    } else if (c === "\\" && i + 1 < line.length) { cur += line[i + 1]; have = true; i += 2; }
    else if (/\s/.test(c)) { push(); i++; }
    else if (c === "&" && line[i + 1] === "&") { push(); toks.push("&&"); i += 2; }
    else if (c === "|" && line[i + 1] === "|") { push(); toks.push("||"); i += 2; }
    else if (c === ";" || c === "|") { push(); toks.push(c); i++; }
    else if (c === "#" && !have) break; // comment
    else { cur += c; have = true; i++; }
  }
  push();
  return toks;
}

// Quote a token for display in a commands.txt line, keeping $RUN and ${CLAUDE_PROJECT_DIR} literal.
export function shQuote(t) {
  if (/^[\w@%+=:,./-]+$/.test(t)) return t;
  return `"${t.replace(/(["\\`])/g, "\\$1")}"`;
}

// Line diff (LCS) for short lists: returns [{op:' '|'-'|'+', line}].
export function lineDiff(a, b) {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push({ op: " ", line: a[i] }); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ op: "-", line: a[i++] });
    else out.push({ op: "+", line: b[j++] });
  }
  while (i < n) out.push({ op: "-", line: a[i++] });
  while (j < m) out.push({ op: "+", line: b[j++] });
  return out;
}

export const today = () => new Date().toISOString().slice(0, 10);
