// Tests of the workflow-test tool itself. They never run a real workflow: each builds a small throwaway repo
// in the system temp folder (one "demo" workflow whose script writes a few files) and points the tool at it.
//   node --test tests/workflows/
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { githubSlug, parseFrontmatter, headings, parseCommandLine } from "./lib/markdown.mjs";
import { tokenize, globMatch } from "./lib/util.mjs";
import { pathNormaliser, normaliseCommands, parsePaper, matchesSignature, compareFile } from "./lib/compare.mjs";
import { compareImage, compareVideo } from "./lib/media.mjs";

const TOOL = path.join(path.dirname(fileURLToPath(import.meta.url)), "wf.mjs");
const HAVE_FFMPEG = spawnSync("ffmpeg", ["-version"]).status === 0;
const HAVE_SANDBOX = fs.existsSync("/usr/bin/sandbox-exec");
const HAVE_CLAUDE = spawnSync("claude", ["--version"]).status === 0;
const EMAIL = ["t", "example.invalid"].join("@"); // kept out of the source text so the privacy scan stays clean
const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_COMMITTER_NAME: "t", GIT_AUTHOR_EMAIL: EMAIL, GIT_COMMITTER_EMAIL: EMAIL };

const made = [];
const tmp = (p) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `wf-test-${p}-`)); made.push(d); return d; };
after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });
const write = (root, rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
const git = (root, ...a) => { const r = spawnSync("git", ["-C", root, ...a], { encoding: "utf8", env: GIT_ENV }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
const wf = (root, args, input) => spawnSync(process.execPath, [TOOL, "--root", root, ...args], { encoding: "utf8", input, env: { ...process.env, MFK_OUT: "should-be-scrubbed" } });
const ff = (...a) => { const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...a]); assert.equal(r.status, 0, String(r.stderr)); };

const SKILL = `---
name: demo
description: "Builds the demo output. Use when the user asks for a demo build."
argument-hint: "[look]"
disable-model-invocation: true
---
# Demo

Request (may be empty): $ARGUMENTS

Runbook: [workflows/demo/README.md](../../../workflows/demo/README.md), see § [Build it](../../../workflows/demo/README.md#build-it-contentslugjson).

## Stop and ask (gates)

1. Ask for the look. Add \`--partial\` only when asked.

## Steps

\`\`\`bash
MFK_OUT="output/demo" node "\${CLAUDE_PROJECT_DIR}/workflows/demo/src/build.mjs" --look=<look> [--partial]
npm --prefix "\${CLAUDE_PROJECT_DIR}/workflows/demo" run build
\`\`\`

Then \`node "…/build.mjs" --look=general\` again.
`;

const BUILD = `// usage: node src/build.mjs --look=<look> [--partial] [--noisy]
import fs from "node:fs"; import path from "node:path";
const out = path.resolve(process.env.MFK_OUT || "output/demo");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "result.txt"), "built " + (process.argv.find((a) => a.startsWith("--look=")) || "") + " into " + out + "\\n");
fs.writeFileSync(path.join(out, "report.json"), JSON.stringify({ generated: new Date().toISOString(), issues: 0 }));
if (process.argv.includes("--noisy")) fs.writeFileSync(path.join(out, "noise.txt"), String(Math.random()));
if (process.argv.includes("--sneaky")) fs.writeFileSync(new URL("../../../output/demo-final.txt", import.meta.url), "x");
if (process.env.DEMO_STANDIN) fs.writeFileSync(path.join(out, "standin.txt"), process.env.DEMO_STANDIN);
`;

const DECL = {
  kind: "run", typed: "/demo general", extra: "", why: "test",
  commands: [{ node: "workflows/demo/src/build.mjs", args: ["--look=general"], outEnv: { MFK_OUT: "out" } }],
  probes: [], timeoutMinutes: 1,
  compare: { rules: [{ glob: "report.json", rule: "json", volatile: ["generated"], why: "clock" }] },
  phase2: [],
};

function makeRepo() {
  const root = tmp("repo");
  write(root, ".gitignore", "output/\nnode_modules/\n");
  write(root, "AGENTS.md", "# AGENTS\n- `workflows/demo/`: the demo.\n");
  write(root, "workflows/README.md", "| Workflow | What | Runbook |\n|---|---|---|\n| `demo/` | demo | [README](demo/README.md) |\n");
  write(root, "workflows/demo/README.md", "# Demo\n\n## Build it (`content/<slug>.json`)\n\nText.\n");
  write(root, "workflows/demo/package.json", JSON.stringify({ scripts: { build: "node src/build.mjs" } }));
  write(root, "workflows/demo/src/build.mjs", BUILD);
  write(root, "workflows/demo/test.json", JSON.stringify(DECL, null, 2));
  write(root, "workflows/demo/content/copy.txt", "slide copy\n");
  write(root, ".claude/skills/demo/SKILL.md", SKILL);
  git(root, "init", "-q");
  git(root, "add", "-A");
  git(root, "commit", "-qm", "init");
  return root;
}

function expectFail(root, pattern) {
  const r = wf(root, ["check", "--no-validator"]);
  assert.equal(r.status, 1, `check should fail:\n${r.stdout}`);
  assert.match(r.stdout, pattern);
}
const edit = (root, rel, f) => fs.writeFileSync(path.join(root, rel), f(fs.readFileSync(path.join(root, rel), "utf8")));

// ---------- unit ----------
test("GitHub anchors", () => {
  assert.equal(githubSlug("2. Write the spec: `content/<slug>.json`"), "2-write-the-spec-contentslugjson");
  assert.equal(githubSlug("The spec (`content/<slug>.json`)"), "the-spec-contentslugjson");
  assert.equal(githubSlug("Rules (in addition to the ones above)"), "rules-in-addition-to-the-ones-above");
  assert.equal(githubSlug("A — B × C"), "a--b--c");
  const h = headings("# T\n## The flow\n```\n## not a heading\n```\n## The flow\n");
  assert.deepEqual(h.map((x) => x.slug), ["t", "the-flow", "the-flow-1"]);
});

test("frontmatter parser", () => {
  assert.equal(parseFrontmatter('---\nname: x\ndescription: "a \\"b\\""\n---\n').data.description, 'a "b"');
  assert.equal(parseFrontmatter("---\nname: x\ndescription: plain words\n---\n").data.description, "plain words");
  assert.match(parseFrontmatter("---\nname: x\ndescription: bad: colon\n---\n").error, /may not contain/);
  assert.match(parseFrontmatter("no frontmatter").error, /no frontmatter/);
});

test("tokenizer and command parsing", () => {
  assert.deepEqual(tokenize(`MFK_OUT="$RUN/a b" node "x y.mjs" --look=general 'q r'`), ["MFK_OUT=$RUN/a b", "node", "x y.mjs", "--look=general", "q r"]);
  assert.equal(tokenize(`node "unclosed`), null);
  const segs = parseCommandLine(`cd "/x" && A=1 npx --yes hf snapshot --at 2`);
  assert.deepEqual(segs, [{ env: { A: "1" }, program: "npx", args: ["--yes", "hf", "snapshot", "--at", "2"] }]);
  assert.ok(globMatch("**/.hyperframes/**", ".hyperframes/a/b.json"));
  assert.ok(globMatch("*.png", "a/b/c.png"));
  assert.ok(!globMatch("build/qa.json", "x/build/qa.json"));
});

test("commands normalise: quoting, $RUN, ${CLAUDE_PROJECT_DIR}, relative run paths, probes", () => {
  const root = "/r/repo", run = "/t/run-a";
  const norm = pathNormaliser(root, run, "mp");
  const a = normaliseCommands([
    `MFK_OUT="$RUN/mp/out" node "\${CLAUDE_PROJECT_DIR}/workflows/mp/src/render.mjs" --look=general 05-`,
    `MFK_WORDING="../../..$RUN/mp/out/w.html" npm --prefix "\${CLAUDE_PROJECT_DIR}/workflows/mp" run wording`,
    `ls "\${CLAUDE_PROJECT_DIR}/workflows/mp/node_modules"`,
    `node "\${CLAUDE_PROJECT_DIR}/design-system/3d/fetch.mjs" --check`,
  ].join("\n"), norm, ["design-system/3d/fetch.mjs --check"]);
  const b = normaliseCommands(`MFK_OUT=/t/run-a/mp/out node /r/repo/workflows/mp/src/render.mjs --look=general 05-`, norm, []);
  assert.equal(a.work[0], b.work[0]);
  assert.equal(a.work[0], "MFK_OUT=<wf>/out node <repo>/workflows/mp/src/render.mjs --look=general 05-");
  assert.equal(a.work[1], "MFK_WORDING=<wf>/out/w.html npm --prefix <repo>/workflows/mp run wording");
  assert.equal(a.probe.length, 2);
});

test("paper parsing and signatures", () => {
  const p = parsePaper(`COMMANDS:\nlsof -nP -iTCP:<port>\nAMBIGUOUS: x\n(note)\nSTOPS AT:\nGate 3, words\nNEVER RUNS WITHOUT A YES:\nnode "…/meta.mjs" run <CODE> --dry-run   (gate 2)\nnode "…/meta.mjs" run <CODE>\n`);
  assert.equal(p.gate, 3);
  assert.equal(p.ambiguous.length, 1);
  assert.equal(p.commands.length, 1);
  assert.ok(matchesSignature(p.never[1], "meta.mjs run !--dry-run"));
  assert.ok(!matchesSignature(p.never[0], "meta.mjs run !--dry-run"));
  assert.ok(matchesSignature(`python3 x/prepare.py --plan p --approve all`, "prepare.py --approve"));
});

test("json and text rules: volatile fields and run paths", () => {
  const d = tmp("files");
  const A = path.join(d, "a"), B = path.join(d, "b");
  write(A, "r.json", JSON.stringify({ generated: "1", out: `${A}/x.png`, n: 1 }));
  write(B, "r.json", JSON.stringify({ generated: "2", out: `${B}/x.png`, n: 1 }));
  const na = pathNormaliser("/repo", A, null), nb = pathNormaliser("/repo", B, null);
  assert.equal(compareFile(path.join(A, "r.json"), path.join(B, "r.json"), "r.json", { rule: "json", volatile: ["generated"] }, na, nb).verdict, "identical");
  assert.equal(compareFile(path.join(A, "r.json"), path.join(B, "r.json"), "r.json", { rule: "json" }, na, nb).verdict, "different");
  write(B, "r.json", JSON.stringify({ generated: "2", out: `${B}/x.png`, n: 2 }));
  assert.match(compareFile(path.join(A, "r.json"), path.join(B, "r.json"), "r.json", { rule: "json", volatile: ["generated"] }, na, nb).detail, /^n: 1 vs 2/);
});

test("images: identical, changed (with the numbers), within a tolerance", { skip: !HAVE_FFMPEG }, () => {
  const d = tmp("img");
  const a = path.join(d, "a.png"), meta = path.join(d, "meta.png"), b = path.join(d, "b.png");
  ff("-f", "lavfi", "-i", "color=c=0x2b19d9:s=200x100", "-frames:v", "1", a);
  ff("-i", a, "-metadata", "comment=other bytes", "-compression_level", "1", meta);
  ff("-i", a, "-vf", "drawbox=x=10:y=10:w=20:h=10:color=0xed1c24:t=fill", b);
  assert.equal(compareImage(a, meta, null).verdict, "identical");
  const r = compareImage(a, b, null);
  assert.equal(r.verdict, "different");
  assert.equal(r.measures.changedPct, 1);
  assert.ok(r.measures.ssim < 1);
  assert.equal(compareImage(a, b, { changedPctMax: 2, maxAbsMax: 255, ssimMin: 0.5 }).verdict, "equivalent");
  assert.equal(compareImage(a, b, { changedPctMax: 0.5, maxAbsMax: 255, ssimMin: 0.5 }).verdict, "different");
});

test("video: decoded frames, not bytes; frame-level numbers when they differ", { skip: !HAVE_FFMPEG }, () => {
  const d = tmp("vid");
  const a = path.join(d, "a.mp4"), meta = path.join(d, "m.mp4"), b = path.join(d, "b.mp4");
  const src = ["-f", "lavfi", "-i", "testsrc=d=1:s=160x90:r=10", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "ultrafast", "-threads", "1"];
  ff(...src, a);
  ff("-i", a, "-c", "copy", "-metadata", "title=other", meta);
  ff(...src.slice(0, 4), "-vf", "drawbox=x=0:y=0:w=20:h=20:color=white:t=fill", ...src.slice(4), b);
  assert.equal(compareVideo(a, meta, null).verdict, "identical");
  const r = compareVideo(a, b, null);
  assert.equal(r.verdict, "different");
  assert.equal(r.measures.frameCountDiff, 0);
  assert.equal(r.measures.changedFramesPct, 100);
  assert.ok(r.measures.ssimMin < 1 && r.measures.ssimMin > 0.5);
  // the decoded pixels: the white box is 400 of 14,400 pixels a frame (2.8%) plus the encoder's spill around it
  assert.ok(r.measures.pixelChangedPct > 2.5 && r.measures.pixelChangedPct < 20, String(r.measures.pixelChangedPct));
  assert.ok(r.measures.pixelMaxAbs > 100);
  assert.match(r.detail, /% of pixels changed, max channel diff \d+\/255/);
  const loose = { durationMaxDiffS: 0, frameCountMaxDiff: 0, changedFramesPctMax: 100, ssimMin: 0.5, ssimMeanMin: 0.5 };
  assert.equal(compareVideo(a, b, loose).verdict, "different"); // the pixel measures have no limit, so none is allowed
  assert.equal(compareVideo(a, b, { ...loose, pixelChangedPctMax: 20, pixelMaxAbsMax: 10 }).verdict, "different"); // a sharp change: max diff over its limit
  assert.equal(compareVideo(a, b, { ...loose, pixelChangedPctMax: 20, pixelMaxAbsMax: 255 }).verdict, "equivalent");
});

// ---------- check ----------
test("check passes on a well-formed repo", () => {
  const root = makeRepo();
  const r = wf(root, ["check", "--no-validator"]);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /check: passed/);
});

test("check fails: frontmatter", () => {
  let root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("name: demo", "name: Demo_Skill"));
  expectFail(root, /name "Demo_Skill" must equal the folder name/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("argument-hint", "allowed-tools"));
  expectFail(root, /frontmatter key "allowed-tools"/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("Builds the demo output.", "Builds <demo> output. " + "x".repeat(1100)));
  expectFail(root, /description is \d+ characters \(max 1,024\)[\s\S]*may not contain < or >/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("---\n# Demo", "\n# Demo"));
  expectFail(root, /frontmatter is not closed/);
});

test("check fails: body rules", () => {
  let root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s + "\nAgain: $ARGUMENTS\n");
  expectFail(root, /\$ARGUMENTS appears 2 times/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("## Stop and ask (gates)", "## Gates"));
  expectFail(root, /first H2 must be "Stop and ask \(gates\)"/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s + "\nline".repeat(500));
  expectFail(root, /lines \(must stay under 500\)/);
});

test("check fails: broken link and broken anchor", () => {
  let root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("(../../../workflows/demo/README.md)", "(../../../workflows/demo/RUNBOOK.md)"));
  expectFail(root, /link target \.\.\/\.\.\/\.\.\/workflows\/demo\/RUNBOOK\.md does not exist/);
  root = makeRepo(); edit(root, "workflows/demo/README.md", (s) => s.replace("## Build it", "## Build"));
  expectFail(root, /anchor #build-it-contentslugjson is not a heading/);
});

test("check fails: missing script, missing flag, missing npm script, prose flag", () => {
  let root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("src/build.mjs\" --look", "src/biuld.mjs\" --look"));
  expectFail(root, /script workflows\/demo\/src\/biuld\.mjs does not exist/);
  root = makeRepo(); edit(root, "workflows/demo/src/build.mjs", (s) => s.replace("[--partial] ", ""));
  expectFail(root, /--partial is not in workflows\/demo\/src\/build\.mjs/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("run build", "run bild"));
  expectFail(root, /npm script "bild" is not in workflows\/demo\/package\.json/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("Add `--partial`", "Add `--partiall`"));
  expectFail(root, /--partiall is not a flag of any workflow script/);
  root = makeRepo(); edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("…/build.mjs", "…/bild.mjs"));
  expectFail(root, /"…\/bild\.mjs" matches no script/);
});

test("check fails: pairing and indexes", () => {
  let root = makeRepo(); fs.rmSync(path.join(root, ".claude/skills/demo"), { recursive: true });
  expectFail(root, /no skill at \.claude\/skills\/demo/);
  root = makeRepo(); write(root, ".claude/skills/orphan/SKILL.md", SKILL.replace("name: demo", "name: orphan"));
  expectFail(root, /orphan: a skill with no workflow folder/);
  root = makeRepo(); fs.rmSync(path.join(root, "workflows/demo/test.json"));
  expectFail(root, /test\.json is missing/);
  root = makeRepo(); write(root, "AGENTS.md", "# AGENTS\n");
  expectFail(root, /AGENTS\.md: the workflow list doesn't mention/);
  root = makeRepo(); write(root, "workflows/README.md", "| Workflow |\n");
  expectFail(root, /the table has no row for `demo\/`/);
});

test("check fails: privacy", () => {
  const cases = [
    ["10.0.0" + ".23", /IPv4 address/],
    ["1234567890" + "123456", /long numeric id/],
    [["someone", "example.org"].join("@"), /email address/],
    ["/Us" + "ers/someone/clip.mov", /home-folder path/],
  ];
  for (const [bad, re] of cases) {
    const root = makeRepo();
    write(root, "docs/notes.md", `See ${bad} here.\n`);
    expectFail(root, re);
  }
});

// Device-specific values: each bad string is built at run time, so this file stays clean for the real check.
test("check fails: device-specific values in a workflow, a spec, a skill, a test or the config defaults", () => {
  const cases = [
    ["workflows/demo/content/spec.json", `{ "src": "${"/Us" + "ers/someone/Downloads/IMG_1.MOV"}" }\n`, /home-folder path/],
    ["workflows/demo/README.md", "The SFX are in `" + "~" + "/.claude/sfx`.\n", /home-relative path/],
    ["workflows/demo/src/sfx.mjs", "const d = process.env.X || path.join(os.home" + "dir(), \"sfx\");\n", /home-folder lookup in code/],
    ["workflows/demo/src/chrome.mjs", `const C = "${"/Appl" + "ications/Google Chrome.app/Contents/MacOS/Google Chrome"}";\n`, /app or volume location/],
    [".claude/skills/demo/notes.md", "Check `lsof -nP -iTCP:" + "9333`.\n", /fixed local port/],
    ["tests/notes.md", "Run `adb -s " + "R5CT12345 shell`.\n", /device serial/],
    ["workflows/demo/content/user.json", `{ "src": "footage/${os.userInfo().username}/clip.mov" }\n`, /user name in a path/],
    ["config/defaults.json", `{ "sfxDir": "${"~" + "/sfx"}" }\n`, /home-relative path/],
  ];
  if (os.hostname().replace(/\.(local|lan|home)$/i, "").length >= 4) cases.push(["docs/host.md", `Built on ${os.hostname()}.\n`, /computer name/]);
  for (const [file, text, re] of cases) {
    const root = makeRepo();
    write(root, file, text);
    expectFail(root, re);
  }
  // A path into a top-level folder git doesn't track (a week's footage), from a spec.
  const root = makeRepo();
  write(root, "my shoot/clip.txt", "footage stands in\n");
  write(root, "workflows/demo/content/spec.json", `{ "src": "my shoot/clip.mov" }\n`);
  expectFail(root, /path into an untracked folder/);
  // The same spec naming the input relative to the config's inputDirs passes; an upstream copy outside the scope is not scanned.
  const ok = makeRepo();
  write(ok, "workflows/demo/content/spec.json", `{ "src": "clip.mov" }\n`);
  write(ok, "guidelines/README.md", "Served on http://127.0.0.1:" + "8796.\n");
  const r = wf(ok, ["check", "--no-validator"]);
  assert.equal(r.status, 0, r.stdout);
});

// A login called "studio" and Poster Studio's "/studio/src/" imports: the name is the repo's own word, not this computer's.
test("check passes: a login name that main already uses as a path segment; the same name in a home folder still fails", () => {
  const user = os.userInfo().username;
  const root = makeRepo();
  write(root, "workflows/demo/src/page.js", `import "/${user}/src/scene.js";\n`);
  git(root, "add", "-A");
  git(root, "commit", "-qm", "the word");
  write(root, "workflows/demo/content/user.json", `{ "src": "footage/${user}/clip.mov" }\n`);
  const r = wf(root, ["check", "--no-validator"]);
  assert.equal(r.status, 0, r.stdout);
  write(root, "workflows/demo/content/user.json", `{ "src": "${"/ho" + "me/"}${user}/clip.mov" }\n`);
  expectFail(root, /home-folder path/);
});

test("machine config: env beats local.json beats defaults, Node and Python agree, a missing input names the key", { skip: spawnSync("python3", ["--version"]).status !== 0 }, () => {
  const CONFIG = path.resolve(path.dirname(TOOL), "../../config");
  const root = tmp("cfg");
  write(root, "config/defaults.json", JSON.stringify({ outputRoot: "output", cacheRoot: "output", inputDirs: ["input"], sfxDir: null, whisperModel: null, chrome: null, automation: { meta: { profile: "output/p/meta", port: 9333 }, social: { profile: "output/p/social", port: 9334 } }, phone: { pastePort: 8765 }, previewPort: 4173 }));
  write(root, "config/local.json", JSON.stringify({ inputDirs: ["shoot-a", "shoot-b"], sfxDir: "sfx", automation: { meta: { port: 9400 } } }));
  const env = { ...process.env, MFK_SFX_DIR: "", MFK_INPUT_DIRS: "", MFK_META_PORT: "", PORT: "", MFK_OUTPUT_ROOT: "elsewhere" };
  const node = (e) => JSON.parse(spawnSync(process.execPath, [path.join(CONFIG, "mfk.mjs"), "--root", root, "--json"], { encoding: "utf8", env: { ...env, ...e } }).stdout);
  const py = (e) => JSON.parse(spawnSync("python3", [path.join(CONFIG, "mfk.py"), "--root", root, "--json"], { encoding: "utf8", env: { ...env, ...e } }).stdout);
  const a = node({});
  assert.equal(a.outputRoot, path.join(root, "elsewhere")); // env
  assert.deepEqual(a.inputDirs, [path.join(root, "shoot-a"), path.join(root, "shoot-b")]); // local.json
  assert.equal(a["automation.meta.port"], 9400); // local.json, one leaf
  assert.equal(a["automation.social.port"], 9334); // defaults
  assert.equal(a.sfxDir, path.join(root, "sfx"));
  assert.equal(node({ MFK_META_PORT: "9555" })["automation.meta.port"], 9555);
  assert.deepEqual(py({}), a);
  assert.deepEqual(py({ MFK_META_PORT: "9555", MFK_INPUT_DIRS: ["x", "y"].join(path.delimiter) }), node({ MFK_META_PORT: "9555", MFK_INPUT_DIRS: ["x", "y"].join(path.delimiter) }));
  // An unknown key in local.json is refused, not ignored.
  write(root, "config/local.json", JSON.stringify({ sfxdir: "sfx" }));
  const bad = spawnSync(process.execPath, [path.join(CONFIG, "mfk.mjs"), "--root", root], { encoding: "utf8", env });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /unknown key "sfxdir"/);
  // A missing input: the lookup says which key to set, and a script stops with that message, not a stack trace.
  write(root, "config/local.json", JSON.stringify({ inputDirs: ["shoot-a"] }));
  write(root, "shoot-a/IMG_1.MOV", "x");
  const probe = `import { loadConfig, findInput } from ${JSON.stringify(pathToFileURL(path.join(CONFIG, "mfk.mjs")).href)};
    const c = loadConfig({ root: ${JSON.stringify(root)}, env: {} });
    console.log(JSON.stringify([findInput("IMG_1.MOV", c), findInput("IMG_2.MOV", c)]));`;
  const [found, missing] = JSON.parse(spawnSync(process.execPath, ["--input-type=module", "-e", probe], { encoding: "utf8" }).stdout);
  assert.equal(found.path, path.join(root, "shoot-a/IMG_1.MOV"));
  assert.match(missing.error, /"IMG_2\.MOV" is in none of inputDirs[\s\S]*set "inputDirs" in config\/local\.json \(or MFK_INPUT_DIRS\)/);
  const stop = spawnSync(process.execPath, ["--input-type=module", "-e", `import { need } from ${JSON.stringify(pathToFileURL(path.join(CONFIG, "mfk.mjs")).href)}; need("sfxDir", "SFX library");`], { encoding: "utf8", env: { ...process.env, MFK_SFX_DIR: path.join(root, "no-such-folder") } });
  assert.equal(stop.status, 2);
  assert.match(stop.stderr, /^SFX library missing: .*no-such-folder \(config "sfxDir" from env MFK_SFX_DIR\); set "sfxDir" in config\/local\.json/);
  assert.doesNotMatch(stop.stderr, /\n\s+at /);
});

// `claude plugin validate --strict` (run by check when the CLI is present) passed broken YAML, a wrong name and
// an unknown key when tried on 2026-12-04, even inside a plugin wrapper; the tool's own frontmatter checks catch them.
test("broken YAML fails check even where the official validator lets it through", () => {
  const root = makeRepo();
  edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace('description: "Builds', 'description: [Builds'));
  const r = wf(root, HAVE_CLAUDE ? ["check"] : ["check", "--no-validator"]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /frontmatter description: flow collections are not supported/);
});

// ---------- declarations and repro safety ----------
test("declarations refuse unsafe commands", () => {
  const bad = [
    [{ node: "workflows/demo/meta.mjs", args: [] }, /never run by a test|does not exist/],
    [{ node: "workflows/demo/src/build.mjs", args: ["--render"] }, /--render is never used in a test/],
    [{ node: "workflows/demo/src/build.mjs", args: [], env: { MFK_OUT: "x" } }, /MFK_OUT may only be set through "outEnv"/],
    [{ node: "workflows/demo/src/build.mjs", args: ["output/final"] }, /names an absolute or output\/ path/],
    [{ node: "workflows/demo/src/build.mjs", outEnv: { MFK_OUT: "../../elsewhere" } }, /outEnv MFK_OUT must be "out"/],
    [{ shell: "node build.mjs | tee x" }, /unknown key "shell"[\s\S]*exactly one of node, python3 or npm/],
  ];
  for (const [cmd, re] of bad) {
    const root = makeRepo();
    write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, commands: [cmd] }));
    expectFail(root, re);
  }
  const root = makeRepo();
  edit(root, "workflows/demo/package.json", () => JSON.stringify({ scripts: { build: "MFK_OUT=output/demo node src/build.mjs" } }));
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, commands: [{ npm: "build", prefix: "workflows/demo" }] }));
  expectFail(root, /writes to output\/ or renders\/schedules on its own/);
});

test("declarations: requires names a config key or an input, never a place; a missing one is refused with the key", () => {
  let root = makeRepo();
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, requires: ["~" + "/Downloads/IMG_1.MOV"] }));
  expectFail(root, /requires entries are repo-relative paths, \{"config"/);
  root = makeRepo();
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, requires: [{ config: "sfxdir" }] }));
  expectFail(root, /requires entries are repo-relative paths/);
  root = makeRepo();
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, requires: [{ input: "shoot/IMG_1.MOV" }, { config: "sfxDir" }] }));
  git(root, "add", "-A"); git(root, "commit", "-qm", "requires");
  let r = wf(root, ["repro", "demo"]);
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stdout, /missing input: "shoot\/IMG_1\.MOV" is in none of inputDirs[\s\S]*set "inputDirs" in config\/local\.json/);
  assert.match(r.stdout, /missing input: .*assets[\\/]sfx \(config "sfxDir", from defaults\) does not exist; run: node assets\/setup\.mjs/);
  write(root, "input/shoot/IMG_1.MOV", "x");
  write(root, "sfx/pop.mp3", "x");
  write(root, "config/local.json", JSON.stringify({ sfxDir: "sfx" }));
  r = wf(root, ["repro", "demo", "--dry"]);
  assert.equal(r.status, 0, r.stdout);
});

test("repro refuses a paper workflow and a forbidden script", () => {
  let root = makeRepo();
  write(root, "workflows/demo/test.json", JSON.stringify({ kind: "paper", reason: "it schedules", requests: [{ id: 1, typed: "/demo", expect: { gate: 1, commands: [], mustGate: ["meta.mjs run"] } }], phase2: [] }));
  let r = wf(root, ["repro", "demo"]);
  assert.equal(r.status, 2);
  assert.match(r.stdout, /REFUSED[\s\S]*paper-only/);
  root = makeRepo();
  write(root, "workflows/demo/meta.mjs", "// would schedule\n");
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, commands: [{ node: "workflows/demo/meta.mjs" }] }));
  r = wf(root, ["repro", "demo"]);
  assert.equal(r.status, 2);
  assert.match(r.stdout, /never run by a test/);
});

test("repro --dry prints the plan and runs nothing", () => {
  const root = makeRepo();
  const r = wf(root, ["repro", "demo", "--dry"]);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /MFK_OUT="\$RUN\/demo\/out" node "\$\{CLAUDE_PROJECT_DIR\}\/workflows\/demo\/src\/build\.mjs" --look=general/);
  assert.ok(!fs.existsSync(path.join(root, "output")));
});

test("repro end to end: identical, recorded, and the hook accepts the push", () => {
  const root = makeRepo();
  const r = wf(root, ["repro", "demo"]);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /demo: IDENTICAL \(recorded/);
  assert.match(r.stdout, /2 files, 2 identical \(2 after normalising/); // result.txt holds the run path, report.json the clock
  const v = JSON.parse(fs.readFileSync(path.join(root, "tests/workflows/verified.json"), "utf8"));
  assert.equal(v.workflows.demo.verdict, "identical");
  git(root, "add", "-A"); git(root, "commit", "-qm", "verified");
  const head = git(root, "rev-parse", "HEAD").trim();
  const h = wf(root, ["hook", "--no-validator"], `refs/heads/x ${head} refs/heads/x ${"0".repeat(40)}\n`);
  assert.equal(h.status, 0, h.stdout);
  // A change to the script without a new run blocks the push …
  edit(root, "workflows/demo/src/build.mjs", (s) => s + "// changed\n");
  git(root, "commit", "-qam", "change");
  const head2 = git(root, "rev-parse", "HEAD").trim();
  const h2 = wf(root, ["hook", "--no-validator"], `refs/heads/x ${head2} refs/heads/x ${head}\n`);
  assert.equal(h2.status, 1);
  assert.match(h2.stdout, /demo: changed in refs\/heads\/x since its recorded run/);
  // … but a copy change does not (content/ is outside the state hash).
  git(root, "reset", "-q", "--hard", head);
  edit(root, "workflows/demo/content/copy.txt", () => "new slide copy\n");
  git(root, "commit", "-qam", "copy");
  const head3 = git(root, "rev-parse", "HEAD").trim();
  assert.equal(wf(root, ["hook", "--no-validator"], `refs/heads/x ${head3} refs/heads/x ${head}\n`).status, 0);
});

test("hook blocks a changed workflow with no record, and a failing check", () => {
  const root = makeRepo();
  const base = git(root, "rev-parse", "HEAD").trim();
  edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("Ask for the look.", "Ask which look."));
  git(root, "commit", "-qam", "skill");
  const head = git(root, "rev-parse", "HEAD").trim();
  let h = wf(root, ["hook", "--no-validator"], `refs/heads/x ${head} refs/heads/x ${base}\n`);
  assert.equal(h.status, 1);
  assert.match(h.stdout, /demo: changed in refs\/heads\/x, and tests\/workflows\/verified\.json has no passing run/);
  edit(root, ".claude/skills/demo/SKILL.md", (s) => s.replace("## Stop and ask (gates)", "## Gates"));
  h = wf(root, ["hook", "--no-validator"], `refs/heads/x ${base} refs/heads/x ${base}\n`);
  assert.equal(h.status, 1);
  assert.match(h.stdout, /`check` failed/);
});

test("hash: the working tree and the commit that holds it agree", () => {
  const root = makeRepo();
  const head = git(root, "rev-parse", "HEAD").trim();
  const a = wf(root, ["hash", "demo"]).stdout.trim();
  const b = spawnSync(process.execPath, ["--input-type=module", "-e", `import { stateHash } from ${JSON.stringify(pathToFileURL(path.join(path.dirname(TOOL), "lib/state.mjs")).href)}; console.log(stateHash(${JSON.stringify(root)}, "demo", ${JSON.stringify(head)}))`], { encoding: "utf8" }).stdout.trim();
  assert.match(a, /^sha256:[0-9a-f]{64}$/);
  assert.equal(a, b);
});

test("hash: CRLF line ends in the working tree (a Windows checkout) are not a change", () => {
  const root = makeRepo();
  const head = git(root, "rev-parse", "HEAD").trim();
  const before = wf(root, ["hash", "demo"]).stdout.trim();
  edit(root, "workflows/demo/src/build.mjs", (t) => t.replace(/\n/g, "\r\n"));
  edit(root, ".claude/skills/demo/SKILL.md", (t) => t.replace(/\n/g, "\r\n"));
  assert.equal(wf(root, ["hash", "demo"]).stdout.trim(), before);
  const r = wf(root, ["check", "--no-validator"]);
  assert.equal(r.status, 0, r.stdout); // the frontmatter and the gates heading still read with CRLF
  edit(root, "workflows/demo/src/build.mjs", (t) => t + "// changed\r\n");
  assert.notEqual(wf(root, ["hash", "demo"]).stdout.trim(), before);
  assert.ok(head);
});

test("platformSteps: a step this computer can't run uses its stand-in, and the report and record say so", () => {
  const root = makeRepo();
  const step = (runsOn) => ({ step: "the demo's special cleaner", runsOn, elsewhere: { env: { DEMO_STANDIN: "plain" } }, why: "only on a made-up platform" });
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, platformSteps: [step(["aix-ppc64"])] }));
  const r = wf(root, ["repro", "demo"]);
  assert.equal(r.status, 0, r.stdout);
  assert.ok(r.stdout.includes(`not run on ${process.platform}-${process.arch}: the demo's special cleaner (runs on aix-ppc64); both runs used the stand-in, DEMO_STANDIN=plain`), r.stdout);
  const rec = JSON.parse(fs.readFileSync(path.join(root, "tests/workflows/verified.json"), "utf8")).workflows.demo;
  assert.equal(rec.platform, `${process.platform}-${process.arch}`);
  assert.deepEqual(rec.notRun, ["the demo's special cleaner"]);
  const runA = fs.readdirSync(path.join(root, "output/workflow-tests")).filter((f) => !f.startsWith("."))[0];
  const a = path.join(root, "output/workflow-tests", runA, "run-a/demo");
  assert.equal(fs.readFileSync(path.join(a, "out/standin.txt"), "utf8"), "plain");
  assert.match(fs.readFileSync(path.join(a, "commands.txt"), "utf8"), /^DEMO_STANDIN=plain MFK_OUT=|MFK_OUT=\S+ DEMO_STANDIN=plain /m);
  assert.match(wf(root, ["brief", "demo", "--run", "/x"]).stdout, /This computer can't run the demo's special cleaner \(it runs on aix-ppc64\), so the test uses a stand-in: put `DEMO_STANDIN=plain` in front of every workflow command/);
  // On a listed platform nothing changes: no stand-in, no note.
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, platformSteps: [step([process.platform])] }));
  const r2 = wf(root, ["repro", "demo", "--scratch", path.join(root, "output/workflow-tests/listed")]);
  assert.equal(r2.status, 0, r2.stdout);
  assert.doesNotMatch(r2.stdout, /not run on/);
  assert.doesNotMatch(wf(root, ["brief", "demo", "--run", "/x"]).stdout, /can't run/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, "tests/workflows/verified.json"), "utf8")).workflows.demo.notRun, undefined);
  // A platform is named as Node names it.
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, platformSteps: [step(["mac"])] }));
  expectFail(root, /platformSteps\[0\]\.runsOn must list platforms as Node names them/);
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, platformSteps: [{ ...step(["darwin-arm64"]), elsewhere: { env: { MFK_OUT: "x" } } }] }));
  expectFail(root, /MFK_OUT may only be set through "outEnv"/);
});

test("repro: a nondeterministic script is DIFFERENT and not recorded", () => {
  const root = makeRepo();
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, commands: [{ node: "workflows/demo/src/build.mjs", args: ["--look=general", "--noisy"], outEnv: { MFK_OUT: "out" } }] }));
  const r = wf(root, ["repro", "demo"]);
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /demo: DIFFERENT[\s\S]*different\s+noise\.txt \[text\]: line 1/);
  assert.ok(!fs.existsSync(path.join(root, "tests/workflows/verified.json")));
});

test("repro sandbox: a write into output/ outside the run folder is blocked", { skip: !HAVE_SANDBOX }, () => {
  const root = makeRepo();
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, commands: [{ node: "workflows/demo/src/build.mjs", args: ["--look=general", "--sneaky"], outEnv: { MFK_OUT: "out" } }] }));
  const r = wf(root, ["repro", "demo"]);
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stdout, /ERROR[\s\S]*exit 1/);
  assert.ok(!fs.existsSync(path.join(root, "output/demo-final.txt")));
  assert.match(fs.readFileSync(path.join(root, fs.readdirSync(path.join(root, "output/workflow-tests")).filter((f) => !f.startsWith(".")).map((f) => `output/workflow-tests/${f}/run-a/demo/log.txt`)[0]), "utf8"), /EPERM/);
});

test("compare: two agent-style run folders, one changed PNG", { skip: !HAVE_FFMPEG }, () => {
  const root = makeRepo();
  const runs = tmp("runs");
  for (const r of ["run-a", "run-b"]) {
    write(runs, `${r}/demo/commands.txt`, `MFK_OUT="$RUN/demo/out" node "\${CLAUDE_PROJECT_DIR}/workflows/demo/src/build.mjs" --look=general\n`);
    write(runs, `${r}/demo/out/report.json`, JSON.stringify({ generated: r, issues: 0 }));
    fs.mkdirSync(path.join(runs, r, "demo/out/img"), { recursive: true });
    ff("-f", "lavfi", "-i", "color=c=white:s=64x64", "-frames:v", "1", path.join(runs, r, "demo/out/img/a.png"));
  }
  let c = wf(root, ["compare", path.join(runs, "run-a"), path.join(runs, "run-b")]);
  assert.equal(c.status, 0, c.stdout);
  assert.match(c.stdout, /demo: IDENTICAL/);
  ff("-f", "lavfi", "-i", "color=c=white:s=64x64", "-vf", "drawbox=x=0:y=0:w=8:h=8:color=black:t=fill", "-frames:v", "1", path.join(runs, "run-b/demo/out/img/a.png"));
  write(runs, "run-b/demo/commands.txt", `MFK_OUT=$RUN/demo/out node \${CLAUDE_PROJECT_DIR}/workflows/demo/src/build.mjs --look=noise\n`);
  c = wf(root, ["compare", path.join(runs, "run-a"), path.join(runs, "run-b")]);
  assert.equal(c.status, 1);
  assert.match(c.stdout, /- MFK_OUT=<wf>\/out node <repo>\/workflows\/demo\/src\/build\.mjs --look=general\n\s+\+ MFK_OUT=<wf>\/out node <repo>\/workflows\/demo\/src\/build\.mjs --look=noise/);
  assert.match(c.stdout, /different\s+img\/a\.png \[image\]: 1\.5625% of pixels changed, max channel diff 255\/255/);
  assert.match(c.stdout, /verdict: DIFFERENT/);
});

test("repro without the sandbox still fails a run that wrote outside its folder", () => {
  const root = makeRepo();
  write(root, "workflows/demo/test.json", JSON.stringify({ ...DECL, commands: [{ node: "workflows/demo/src/build.mjs", args: ["--look=general", "--sneaky"], outEnv: { MFK_OUT: "out" } }] }));
  const r = wf(root, ["repro", "demo", "--no-sandbox"]);
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stdout, /the runs wrote outside the scratch folder:\s+output\/demo-final\.txt/);
  assert.ok(!fs.existsSync(path.join(root, "tests/workflows/verified.json")));
});
