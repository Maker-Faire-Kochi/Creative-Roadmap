// The repo's machine config, for Node. Everything that depends on the computer (where output, caches, footage, the
// SFX library and the Whisper model live; Chrome's location; the automation Chrome profiles and ports) is read here,
// so no workflow names a place on one machine. Precedence, highest first:
//   1. an environment variable (the names below; the existing MFK_* and CHROME_PATH keep working)
//   2. config/local.json   (git-ignored: this machine's real values; start from config/local.example.json)
//   3. config/defaults.json (tracked, generic)
// Relative paths are relative to the repo root; "~/" is expanded in local.json and environment values.
// config/mfk.py is the same for Python: keep the two in step (tests/workflows/wf.test.mjs compares them).
//
//   node config/mfk.mjs                 every key, its value and where it came from
//   node config/mfk.mjs get <key>       one value (e.g. automation.meta.port), for a shell or a skill
//   node config/mfk.mjs --json          the resolved values as JSON
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, "..");
export const DOC = "workflows/README.md § Machine config";

// key → [environment variables (first set wins), kind]
export const KEYS = {
  outputRoot: [["MFK_OUTPUT_ROOT"], "path"],
  cacheRoot: [["MFK_CACHE_ROOT"], "path"],
  inputDirs: [["MFK_INPUT_DIRS"], "paths"],
  sfxDir: [["MFK_SFX_DIR"], "path"],
  whisperModel: [["MFK_WHISPER_MODEL"], "path"],
  chrome: [["CHROME_PATH"], "path"],
  "automation.meta.profile": [["MFK_META_PROFILE"], "path"],
  "automation.meta.port": [["MFK_META_PORT"], "port"],
  "automation.social.profile": [["MFK_SOCIAL_PROFILE"], "path"],
  "automation.social.port": [["MFK_SOCIAL_PORT"], "port"],
  "phone.pastePort": [["MFK_PASTE_PORT"], "port"],
  previewPort: [["PORT"], "port"],
};

export function fail(msg) {
  console.error(msg);
  process.exit(2);
}

const readJSON = (file, what) => {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { fail(`${what}: ${e.message}`); }
};
const dig = (obj, key) => key.split(".").reduce((o, k) => (o && typeof o === "object" ? o[k] : undefined), obj);

function leaves(obj, prefix = "") {
  const out = [];
  for (const [k, v] of Object.entries(obj || {})) {
    if (k.startsWith("$")) continue;
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) out.push(...leaves(v, key));
    else out.push(key);
  }
  return out;
}

function normalise(root, key, kind, raw, from) {
  if (raw === null || raw === undefined || raw === "") return null;
  const where = `config "${key}" (${from})`;
  const place = (p) => {
    if (typeof p !== "string") throw new Error(`${where}: expected a path, got ${JSON.stringify(p)}`);
    if (from !== "defaults" && (p === "~" || p.startsWith("~/"))) p = path.join(os.homedir(), p.slice(2));
    return path.resolve(root, p);
  };
  if (kind === "path") return place(raw);
  if (kind === "paths") return (Array.isArray(raw) ? raw : String(raw).split(path.delimiter)).filter(Boolean).map(place);
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 65535) throw new Error(`${where}: expected a port number, got ${JSON.stringify(raw)}`);
  return n;
}

// The resolved config of a repo: { values: {key: value}, source: {key: "defaults" | "config/local.json" | "env NAME"},
// errors: {key: message}, root }. A bad value stops a script only when the script asks for that key.
export function loadConfig({ root = REPO, env = process.env } = {}) {
  const defFile = fs.existsSync(path.join(root, "config/defaults.json")) ? path.join(root, "config/defaults.json") : path.join(HERE, "defaults.json");
  const defaults = readJSON(defFile, "config/defaults.json");
  const localFile = path.join(root, "config/local.json");
  const local = fs.existsSync(localFile) ? readJSON(localFile, "config/local.json") : {};
  for (const k of leaves(local)) if (!(k in KEYS)) fail(`config/local.json: unknown key "${k}" (the keys: ${Object.keys(KEYS).join(", ")}; see ${DOC})`);
  const values = {}, source = {}, errors = {};
  for (const [key, [vars, kind]] of Object.entries(KEYS)) {
    const v = vars.find((n) => env[n] !== undefined && env[n] !== "");
    let raw, from;
    if (v) { raw = env[v]; from = `env ${v}`; }
    else if (dig(local, key) !== undefined) { raw = dig(local, key); from = "config/local.json"; }
    else { raw = dig(defaults, key); from = "defaults"; }
    try { values[key] = normalise(root, key, kind, raw, from); } catch (e) { errors[key] = e.message; values[key] = null; }
    source[key] = from;
  }
  return { values, source, errors, root };
}

export const config = loadConfig();
export const get = (key) => {
  if (!(key in KEYS)) fail(`config: unknown key "${key}"`);
  if (config.errors[key]) fail(config.errors[key]);
  return config.values[key];
};
const howToSet = (key) => `set "${key}" in config/local.json (or ${KEYS[key][0][0]}); see ${DOC}`;

/** A folder under the output root (default output/), e.g. outDir("live-action", slug). */
export const outDir = (...parts) => path.join(get("outputRoot"), ...parts);
/** A folder under the cache root (default output/), e.g. cacheDir("live-action-v2", "_cache"). */
export const cacheDir = (...parts) => path.join(get("cacheRoot"), ...parts);

/** A file that comes with the repo (assets/README.md): its path, or null when it isn't there. e.g. bundled("music", "blue-ska.mp3") */
export const bundled = (...parts) => { const f = path.join(REPO, "assets", ...parts); return fs.existsSync(f) ? f : null; };
/** The file name a music track has in assets/music. */
export const trackFile = (title) => `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.mp3`;

/** A configured path that must exist (sfxDir, whisperModel …); stops with a message naming the key when it doesn't. */
export function need(key, what = key) {
  const p = get(key);
  if (!p) fail(`${what}: not configured; ${howToSet(key)}`);
  if (!fs.existsSync(p)) fail(`${what} missing: ${p} (config "${key}" from ${config.source[key]}); ${howToSet(key)}${key === "sfxDir" ? ", or run: node assets/setup.mjs" : ""}`);
  return p;
}

/**
 * Where an outside input named in a spec or plan (footage, a delivered poster …) is, under a config: a relative name is
 * looked up in each of inputDirs in turn; "output/…" means the output root; an absolute path is taken as it is.
 * Returns { path } or { error } (the error names the config key to set).
 */
export function findInput(name, cfg = config) {
  if (typeof name !== "string" || !name) return { error: "no file named" };
  if (path.isAbsolute(name)) return fs.existsSync(name) ? { path: name } : { error: `${name} does not exist` };
  const rel = name.replace(/\\/g, "/");
  if (rel.startsWith("output/")) {
    const root = cfg.values.outputRoot, p = path.join(root, rel.slice("output/".length));
    return fs.existsSync(p) ? { path: p } : { error: `"${name}" is not in the output root ${root}; set "outputRoot" in config/local.json (or MFK_OUTPUT_ROOT); see ${DOC}` };
  }
  const dirs = cfg.values.inputDirs || [];
  for (const d of dirs) { const p = path.join(d, rel); if (fs.existsSync(p)) return { path: p }; }
  return { error: `"${name}" is in none of inputDirs (${dirs.join(", ") || "none set"}). Put it there, or ${howToSet("inputDirs")}` };
}

/** findInput, or stop with "<what> missing: …" naming the config key. */
export function resolveInput(name, what = "input") {
  if (config.errors.inputDirs) fail(config.errors.inputDirs);
  if (config.errors.outputRoot) fail(config.errors.outputRoot);
  const r = findInput(name);
  if (r.error) fail(`${what} missing: ${r.error}`);
  return r.path;
}

const CHROME_AT = {
  darwin: () => ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", path.join(os.homedir(), "Applications/Google Chrome.app/Contents/MacOS/Google Chrome")],
  linux: () => ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/opt/google/chrome/chrome"],
  win32: () => [process.env.PROGRAMFILES, process.env["PROGRAMFILES(X86)"], process.env.LOCALAPPDATA].filter(Boolean).map((d) => path.join(d, "Google/Chrome/Application/chrome.exe")),
};
/** Google Chrome: the configured binary, else the standard install location for this OS. */
export function chromePath() {
  const set = get("chrome");
  if (set) return need("chrome", "Google Chrome");
  const found = (CHROME_AT[process.platform]?.() || []).find((p) => fs.existsSync(p));
  if (!found) fail(`Google Chrome: not found at the standard location for ${process.platform}; ${howToSet("chrome")}`);
  return found;
}

/** An automation Chrome ("meta" or "social"): its profile folder and debugging port. */
export const automation = (name) => ({ profile: get(`automation.${name}.profile`), port: get(`automation.${name}.port`) });

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const ri = args.indexOf("--root");
  const c = ri >= 0 ? loadConfig({ root: path.resolve(args.splice(ri, 2)[1]) }) : config;
  if (args[0] === "get") {
    if (!(args[1] in KEYS)) fail(`usage: node config/mfk.mjs get <key>   (keys: ${Object.keys(KEYS).join(", ")})`);
    if (c.errors[args[1]]) fail(c.errors[args[1]]);
    const v = c.values[args[1]];
    console.log(Array.isArray(v) ? v.join(path.delimiter) : v ?? "");
  } else if (args[0] === "--json") {
    console.log(JSON.stringify(c.values, null, 2));
  } else {
    for (const k of Object.keys(KEYS)) console.log(`${k.padEnd(26)} ${c.errors[k] ? `ERROR ${c.errors[k]}` : JSON.stringify(c.values[k])}   (${c.source[k]})`);
  }
}
