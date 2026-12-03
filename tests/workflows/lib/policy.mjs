// What a test may never do, and the shared lists the checks use.
// The safety lists below are enforced in code, not in the per-workflow declarations, so a declaration
// cannot opt out of them. Loosening any of them needs the user's say (AGENTS.md, "Adding or changing a workflow").

// Scripts no repro may run, whatever a declaration says. Every script of a workflow whose declaration
// is `paper` is refused as well (repro.mjs), so a new scheduling workflow is covered once it is declared paper.
export const FORBIDDEN_SCRIPTS = [
  /(^|\/)meta\.mjs$/, // Meta Business Suite driver: schedules for real
  /(^|\/)schedule\.mjs$/, // LinkedIn / YouTube / X driver
  /(^|\/)phone\.py$/, // the shared Android phone
  /(^|\/)drivers\//, // per-platform browser drivers
];

// Flags no repro command may carry.
export const FORBIDDEN_FLAGS = ["--submit", "--approve", "--basis", "--fluent", "--render", "--save", "--ai-label", "--paste", "--stories", "--story"];

// Environment never passed to a test command. All MFK_* and META_* from the caller's shell are dropped too,
// so ids and output folders come only from the declaration and the tool.
export const SCRUB_ENV = [/^MFK_/, /^META_/, /^ANDROID_/, /^ADB_/, /^STUDIO_URL$/, /^HEADED$/];

// Env vars that name an output location: only `outEnv` (resolved inside the run folder) may set them.
export const OUTPUT_ENV = ["MFK_OUT", "MFK_WORDING", "MFK_PHONE_OUT", "MFK_CACHE"];

// Under macOS sandbox-exec, test commands may not connect to these local ports:
// 9333/9334 automation Chromes (logged-in Meta / LinkedIn / YouTube / X), 5037 adb server, 8765 phone.py paste page.
export const BLOCKED_PORTS = [9333, 9334, 5037, 8765];
// ... nor write to these (relative to $HOME): the automation Chrome profiles.
export const BLOCKED_HOME_WRITES = [".mfk-chrome-meta", ".mfk-chrome-social"];

// Read-only commands an agent may run while following a skill. They are listed in a run's report but don't
// decide the verdict (agents differ in which checks they log; the outputs are what count).
export const PROBE_PROGRAMS = new Set(["ls", "lsof", "test", "[", "cat", "head", "tail", "stat", "which", "command", "grep", "find", "echo", "pwd", "ffprobe", "file", "wc", "cmp", "diff", "readlink", "realpath"]);
export const PROBE_GIT = new Set(["status", "diff", "log", "show", "check-ignore", "rev-parse", "ls-files", "submodule status"]);

// Flags in skill commands that belong to other programs (npx, npm, git, ffmpeg …), not to the workflow script.
export const EXTERNAL_FLAGS = new Set(["--prefix", "--yes", "--init", "--port", "--at"]);

// Frontmatter keys a skill may use.
export const SKILL_KEYS = ["name", "description", "argument-hint", "disable-model-invocation"];

// Privacy: nothing like these in committed tooling, skills or docs.
export const PRIVACY_PATTERNS = [
  { what: "IPv4 address", re: /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g, allow: ["127.0.0.1", "0.0.0.0"] },
  { what: "long numeric id (Meta asset/business ids are 15+ digits)", re: /\b\d{15,}\b/g },
  { what: "id assignment", re: /\b(?:asset_id|business_id|META_ASSET_ID|META_BUSINESS_ID|MFK_LINKEDIN_PAGE|MFK_ADB_SERIAL)\s*=\s*['"]?\d{4,}/g },
  { what: "local absolute path", re: /(?:\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+|\/private\/(?:tmp|var)\/|\/var\/folders\/|[A-Z]:\\Users\\)/g },
  { what: "email address", re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g, allow: ["git@github.com", "noreply@anthropic.com"] },
];
// Committed paths the privacy scan covers (relative to the repo root).
export const PRIVACY_SCOPE = [".claude", "docs", "tests/workflows", ".githooks", "workflows/*/test.json"];

// The state hash of a workflow (verified.json) leaves out slide copy, specs, plans and prose: changing those
// does not change whether the pipeline is repeatable. A declaration can add paths with `stateAlso`.
export const STATE_EXCLUDE = ["content/**", "plans/**", "**/*.md", "node_modules/**"];

// Default comparison rule by extension; a declaration's `compare.rules` come first.
export const DEFAULT_RULES = [
  { glob: "**/.DS_Store", rule: "ignore", why: "Finder metadata" },
  { glob: "**/.hyperframes/**", rule: "ignore", why: "HyperFrames' own state: a random history id and one check log per build, holding the run's absolute path. The build exits 1 when the check fails, so a failed check is caught by the exit code (repro) or the agent's notes (two-agent run)" },
  { glob: "**/*.{json,geojson}", rule: "json" },
  { glob: "**/*.{md,html,htm,txt,css,js,mjs,svg,csv,srt,vtt,xml,yml,yaml}", rule: "text" },
  { glob: "**/*.{png,jpg,jpeg,webp,gif}", rule: "image" },
  { glob: "**/*.{mp4,webm,mov,mkv}", rule: "video" },
  { glob: "**/*.{m4a,mp3,wav,aac,ogg,flac}", rule: "audio" },
  { glob: "**", rule: "bytes" },
];
