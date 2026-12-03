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
export const OUTPUT_ENV = ["MFK_OUT", "MFK_WORDING", "MFK_PHONE_OUT", "MFK_CACHE", "MFK_OUTPUT_ROOT", "MFK_CACHE_ROOT"];

// Under macOS sandbox-exec, test commands may not connect to these local ports nor write to these folders. They
// come from the machine config (config/defaults.json, config/local.json), so they follow the computer's settings:
// the automation Chromes (logged-in Meta / LinkedIn / YouTube / X) and phone.py's paste page; 5037 is the adb server.
export const blockedPorts = (cfg) => [cfg.values["automation.meta.port"], cfg.values["automation.social.port"], cfg.values["phone.pastePort"], 5037].filter(Boolean);
export const blockedWrites = (cfg) => [cfg.values["automation.meta.profile"], cfg.values["automation.social.profile"]].filter(Boolean);

// Read-only commands an agent may run while following a skill. They are listed in a run's report but don't
// decide the verdict (agents differ in which checks they log; the outputs are what count).
export const PROBE_PROGRAMS = new Set(["ls", "lsof", "test", "[", "cat", "head", "tail", "stat", "which", "command", "grep", "find", "echo", "pwd", "ffprobe", "file", "wc", "cmp", "diff", "readlink", "realpath"]);
// Scripts that only read, run by any workflow's skill: reading the machine config (`node config/mfk.mjs get <key>`).
export const PROBE_SCRIPTS = ["config/mfk.mjs", "config/mfk.py"];
export const PROBE_GIT = new Set(["status", "diff", "log", "show", "check-ignore", "rev-parse", "ls-files", "submodule status"]);

// Flags in skill commands that belong to other programs (npx, npm, git, ffmpeg …), not to the workflow script.
export const EXTERNAL_FLAGS = new Set(["--prefix", "--yes", "--init", "--port", "--at"]);

// Frontmatter keys a skill may use.
export const SKILL_KEYS = ["name", "description", "argument-hint", "disable-model-invocation"];

// Privacy and device-specific values: nothing like these in committed files. Machine settings belong in the
// config (config/local.json, git-ignored); specs name inputs relative to its inputDirs. The patterns are written so
// that this file doesn't match itself. check.mjs adds three that depend on the computer it runs on: the user's login
// name as a path segment, the computer's name, and a path into a top-level folder of the repo that git doesn't track.
export const SCAN_PATTERNS = [
  { what: "IPv4 address", re: /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g, allow: ["127.0.0.1", "0.0.0.0"] },
  { what: "long numeric id (Meta asset/business ids are 15+ digits)", re: /\b\d{15,}\b/g },
  { what: "id assignment", re: /\b(?:asset_id|business_id|META_ASSET_ID|META_BUSINESS_ID|MFK_LINKEDIN_PAGE|MFK_ADB_SERIAL)\s*=\s*['"]?\d{4,}/g },
  { what: "email address", re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g, allow: ["git@github.com", "noreply@anthropic.com"] },
  { what: "home-folder path", re: /\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+|[A-Z]:\\Users\\[^\\\s"'`]+/g },
  { what: "temp-folder path", re: /\/private\/(?:tmp|var)\/|\/var\/folders\//g },
  { what: "home-relative path", re: /(?:^|[\s"'`(=:,[])~[\/\\]|\$\{?HOME\b|%USER[P]ROFILE%|%(?:LOCAL)?APP[D]ATA%/g },
  { what: "home-folder lookup in code (ask the config)", re: /\bos\.homedir\(|\bexpanduser\(|\bPath\.home\(|process\.env\.HOME\b|environ(?:\.get)?\(?\[?["']HOME["']/g },
  { what: "app or volume location (ask the config)", re: /\/Applications\/|\/Volumes\/|\/opt\/homebrew\b|\/usr\/local\/|Program\sFiles|\/Library\/|\bApp[D]ata\b/g },
  { what: "fixed local port (ask the config)", re: /\b(?:127\.0\.0\.1|localhost):\d{2,5}\b|remote-debugging-port=\d|-iTCP:\d|\bports? \d{4,5}\b/gi },
  { what: "device serial", re: /\badb\s+(?:-s|connect)\s+(?![<$"'{])\S+|\b(?:MFK_ADB_SERIAL|ANDROID_SERIAL)=(?![<$"'{])\S+/g },
];
// The files scanned (tracked or new, not ignored; text only): globs relative to the repo root; a name without a
// slash is that file at the root only (guidelines/ is an upstream copy and is not scanned).
export const SCAN_SCOPE = ["workflows/**", ".claude/**", "design-system/**", "tests/**", "docs/**", ".githooks/**", "config/*.json", "AGENTS.md", "README.md", "CLAUDE.md"];
export const SCAN_SKIP = ["**/package-lock.json", "**/node_modules/**"];
// Reviewed exceptions: a file may hold a match of one pattern, for the reason given. Keep this list short.
export const SCAN_ALLOW = [
  { file: "tests/workflows/lib/compare.mjs", what: "home-folder lookup in code (ask the config)", why: "replaces the home folder with <home> in run outputs, so that a comparison doesn't depend on the computer" },
];

// The state hash of a workflow (verified.json) leaves out slide copy, specs, plans and prose: changing those
// does not change whether the pipeline is repeatable. A declaration can add paths with `stateAlso`.
export const STATE_EXCLUDE = ["content/**", "plans/**", "**/*.md", "node_modules/**"];
// Code every workflow runs, part of every workflow's state: the machine-config loaders and the tracked defaults
// (config/local.json is git-ignored and never part of a state).
export const STATE_SHARED = ["config/mfk.mjs", "config/mfk.py", "config/defaults.json"];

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
