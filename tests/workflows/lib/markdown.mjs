// Just enough Markdown for the skill checks: frontmatter, headings and their GitHub anchors, links,
// code (fenced blocks and inline spans) and the shell commands inside it.
import { tokenize } from "./util.mjs";

// Frontmatter: single-line `key: value` pairs (plain, "double" or 'single' quoted), booleans, and | or > blocks.
export function parseFrontmatter(text) {
  const lines = text.split("\n");
  if (lines[0] !== "---") return { error: "no frontmatter (the file must start with a --- line)" };
  const end = lines.indexOf("---", 1);
  if (end < 0) return { error: "frontmatter is not closed with a --- line" };
  const data = {}, keys = [];
  for (let i = 1; i < end; i++) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) return { error: `frontmatter line ${i + 1} is not "key: value": ${line}` };
    const [, key, raw] = m;
    keys.push(key);
    let v = raw.trim();
    if (v === "|" || v === ">" || v === "|-" || v === ">-") {
      const block = [];
      while (i + 1 < end && (/^\s+/.test(lines[i + 1]) || !lines[i + 1].trim())) block.push(lines[++i].trim());
      v = v.startsWith("|") ? block.join("\n") : block.join(" ").replace(/\s+/g, " ");
    } else if (v.startsWith('"')) {
      if (!/"$/.test(v) || v.length < 2) return { error: `frontmatter ${key}: unclosed double quote` };
      try { v = JSON.parse(v); } catch { return { error: `frontmatter ${key}: bad escape in double-quoted value` }; }
    } else if (v.startsWith("'")) {
      if (!/'$/.test(v) || v.length < 2) return { error: `frontmatter ${key}: unclosed single quote` };
      v = v.slice(1, -1).replace(/''/g, "'");
    } else if (v === "true" || v === "false") v = v === "true";
    else if (/^[[{]/.test(v)) return { error: `frontmatter ${key}: flow collections are not supported in skills` };
    else if (/:\s/.test(v)) return { error: `frontmatter ${key}: an unquoted value may not contain ": " (quote it)` };
    data[key] = v;
  }
  return { data, keys, bodyStart: end + 1 };
}

// Lines outside fenced code, with a flag per line.
function fenceMask(lines) {
  const inFence = [];
  let fence = null;
  for (const l of lines) {
    const m = l.match(/^\s*(```+|~~~+)/);
    if (fence) { inFence.push(true); if (m && m[1][0] === fence[0] && m[1].length >= fence.length) fence = null; }
    else if (m) { inFence.push(true); fence = m[1]; }
    else inFence.push(false);
  }
  return inFence;
}

// GitHub's heading anchor: rendered text, lowercased, punctuation dropped, spaces → hyphens; repeats get -1, -2.
export function githubSlug(heading) {
  // Code spans keep their text (even "<slug>"); outside them, inline html and emphasis marks go.
  const textOnly = heading
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // links and images → their text
    .split(/(`[^`]*`)/)
    .map((part) => (part.startsWith("`") ? part.slice(1, -1) : part.replace(/<[^>]+>/g, "").replace(/(\*\*|__|\*|~~)/g, "")))
    .join("");
  return textOnly.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "").replace(/ /g, "-");
}

export function headings(text) {
  const lines = text.split("\n"), mask = fenceMask(lines), seen = new Map(), out = [];
  lines.forEach((l, i) => {
    if (mask[i]) return;
    const m = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (!m) return;
    let slug = githubSlug(m[2]);
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    if (n) slug = `${slug}-${n}`;
    out.push({ level: m[1].length, text: m[2], slug, line: i + 1 });
  });
  return out;
}

// Inline code spans and links outside fenced code. Links inside inline code are not links.
export function scanInline(text) {
  const lines = text.split("\n"), mask = fenceMask(lines), spans = [], links = [];
  lines.forEach((l, i) => {
    if (mask[i]) return;
    const codeRe = /(`+)([\s\S]*?[^`])\1(?!`)/g;
    let m, stripped = l;
    while ((m = codeRe.exec(l))) spans.push({ code: m[2].trim(), line: i + 1 });
    stripped = l.replace(codeRe, (s) => " ".repeat(s.length));
    const linkRe = /!?\[(?:[^\]\\]|\\.)*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
    while ((m = linkRe.exec(stripped))) links.push({ target: m[1], line: i + 1 });
  });
  return { spans, links };
}

// Fenced code blocks: [{lang, lines:[{text,line}]}].
export function codeBlocks(text) {
  const lines = text.split("\n"), out = [];
  let cur = null;
  lines.forEach((l, i) => {
    const m = l.match(/^\s*(```+|~~~+)\s*([\w-]*)/);
    if (cur) {
      if (m && m[1][0] === cur.fence[0] && m[1].length >= cur.fence.length && !m[2]) { out.push(cur); cur = null; }
      else cur.lines.push({ text: l, line: i + 1 });
    } else if (m) cur = { fence: m[1], lang: m[2], lines: [] };
  });
  return out;
}

const COMMAND_START = /(^|\s|&&\s*)(node|python3?|npm|npx|git|MFK_[A-Z_]+=|[A-Z_]+=\S*\s+(node|python3?|npm))\s/;

// Shell commands a skill tells the agent to run: every line of a bash/sh (or unlabelled) fence, with `\`
// continuations joined, plus inline code spans that read as a command.
export function skillCommands(text) {
  const out = [];
  for (const b of codeBlocks(text)) {
    if (b.lang && !["bash", "sh", "shell", "zsh", "console"].includes(b.lang)) continue;
    let buf = "", start = null;
    for (const { text: t, line } of b.lines) {
      if (start === null) start = line;
      if (/\\\s*$/.test(t)) { buf += t.replace(/\\\s*$/, " "); continue; }
      buf += t;
      if (buf.trim()) out.push({ raw: buf.trim().replace(/^\$\s+/, ""), line: start, from: "block" });
      buf = ""; start = null;
    }
  }
  for (const s of scanInline(text).spans) if (COMMAND_START.test(` ${s.code} `)) out.push({ raw: s.code, line: s.line, from: "inline" });
  return out;
}

// Split one command line into segments: [{env:{}, program, args:[]}], dropping `cd` segments.
export function parseCommandLine(raw) {
  const toks = tokenize(raw);
  if (!toks) return null;
  const segs = [];
  let cur = [];
  for (const t of [...toks, "&&"]) {
    if (["&&", "||", ";", "|"].includes(t)) { if (cur.length) segs.push(cur); cur = []; }
    else cur.push(t);
  }
  return segs.map((s) => {
    const env = {};
    let i = 0;
    while (i < s.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(s[i])) { const k = s[i].split("=")[0]; env[k] = s[i].slice(k.length + 1); i++; }
    return { env, program: s[i] ?? "", args: s.slice(i + 1) };
  }).filter((s) => s.program !== "cd");
}
