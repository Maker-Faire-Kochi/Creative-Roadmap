"""The repo's machine config, for Python: the same keys, files and precedence as config/mfk.mjs (keep the two in step;
tests/workflows/wf.test.mjs compares them). Precedence, highest first: an environment variable, config/local.json
(git-ignored), config/defaults.json (tracked, generic). Relative paths are relative to the repo root; "~/" is expanded
in local.json and environment values. See workflows/README.md § Machine config.

A script outside config/ imports it with:
    sys.path.insert(0, str(REPO / 'config')); import mfk

    python3 config/mfk.py --json     the resolved values as JSON
"""
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent
DOC = 'workflows/README.md § Machine config'

KEYS = {
    'outputRoot': (['MFK_OUTPUT_ROOT'], 'path'),
    'cacheRoot': (['MFK_CACHE_ROOT'], 'path'),
    'inputDirs': (['MFK_INPUT_DIRS'], 'paths'),
    'sfxDir': (['MFK_SFX_DIR'], 'path'),
    'whisperModel': (['MFK_WHISPER_MODEL'], 'path'),
    'chrome': (['CHROME_PATH'], 'path'),
    'automation.meta.profile': (['MFK_META_PROFILE'], 'path'),
    'automation.meta.port': (['MFK_META_PORT'], 'port'),
    'automation.social.profile': (['MFK_SOCIAL_PROFILE'], 'path'),
    'automation.social.port': (['MFK_SOCIAL_PORT'], 'port'),
    'phone.pastePort': (['MFK_PASTE_PORT'], 'port'),
    'previewPort': (['PORT'], 'port'),
}


def fail(msg):
    print(msg, file=sys.stderr)
    raise SystemExit(2)


def _read(file, what):
    try:
        return json.loads(Path(file).read_text(encoding='utf-8'))
    except Exception as e:  # noqa: BLE001 - any parse or read error is reported the same way
        fail(f'{what}: {e}')


def _dig(obj, key):
    for k in key.split('.'):
        if not isinstance(obj, dict) or k not in obj:
            return None, False
        obj = obj[k]
    return obj, True


def _leaves(obj, prefix=''):
    out = []
    for k, v in (obj or {}).items():
        if k.startswith('$'):
            continue
        key = f'{prefix}.{k}' if prefix else k
        out += _leaves(v, key) if isinstance(v, dict) else [key]
    return out


def _normalise(root, key, kind, raw, frm):
    if raw is None or raw == '':
        return None
    where = f'config "{key}" ({frm})'

    def place(p):
        if not isinstance(p, str):
            raise ValueError(f'{where}: expected a path, got {json.dumps(p)}')
        if frm != 'defaults' and (p == '~' or p.startswith('~/')):
            p = str(Path.home() / p[2:])
        return os.path.normpath(os.path.join(root, p))

    if kind == 'path':
        return place(raw)
    if kind == 'paths':
        items = raw if isinstance(raw, list) else str(raw).split(os.pathsep)
        return [place(p) for p in items if p]
    try:
        n = int(raw)
    except (TypeError, ValueError):
        n = 0
    if isinstance(raw, bool) or not 1 <= n <= 65535 or str(n) != str(raw).strip():
        raise ValueError(f'{where}: expected a port number, got {json.dumps(raw)}')
    return n


def load(root=REPO, env=None):
    """Returns (values, source, errors): {key: value}, {key: 'defaults' | 'config/local.json' | 'env NAME'} and
    {key: message}. A bad value stops a script only when the script asks for that key."""
    env = os.environ if env is None else env
    root = Path(root)
    def_file = root / 'config/defaults.json'
    defaults = _read(def_file if def_file.exists() else HERE / 'defaults.json', 'config/defaults.json')
    local_file = root / 'config/local.json'
    local = _read(local_file, 'config/local.json') if local_file.exists() else {}
    for k in _leaves(local):
        if k not in KEYS:
            fail(f'config/local.json: unknown key "{k}" (the keys: {", ".join(KEYS)}; see {DOC})')
    values, source, errors = {}, {}, {}
    for key, (names, kind) in KEYS.items():
        var = next((n for n in names if env.get(n)), None)
        if var:
            raw, frm = env[var], f'env {var}'
        else:
            raw, found = _dig(local, key)
            frm = 'config/local.json'
            if not found:
                raw, _ = _dig(defaults, key)
                frm = 'defaults'
        try:
            values[key] = _normalise(str(root), key, kind, raw, frm)
        except ValueError as e:
            values[key], errors[key] = None, str(e)
        source[key] = frm
    return values, source, errors


VALUES, SOURCE, ERRORS = load()


def get(key):
    if key not in KEYS:
        fail(f'config: unknown key "{key}"')
    if key in ERRORS:
        fail(ERRORS[key])
    return VALUES[key]


def _how(key):
    return f'set "{key}" in config/local.json (or {KEYS[key][0][0]}); see {DOC}'


def out_dir(*parts):
    """A folder under the output root (default output/)."""
    return Path(get('outputRoot'), *parts)


def cache_dir(*parts):
    """A folder under the cache root (default output/)."""
    return Path(get('cacheRoot'), *parts)


def need(key, what=None):
    """A configured path that must exist; stops with a message naming the key when it doesn't."""
    what = what or key
    p = get(key)
    if not p:
        fail(f'{what}: not configured; {_how(key)}')
    if not os.path.exists(p):
        fail(f'{what} missing: {p} (config "{key}" from {SOURCE[key]}); {_how(key)}')
    return Path(p)


def resolve_input(name, what='input'):
    """An outside input named in a spec or plan: a relative name is looked up in each of inputDirs in turn, "output/…"
    means the output root, an absolute path is taken as it is. Stops with a message naming the config key."""
    if not isinstance(name, str) or not name:
        fail(f'{what}: no file named')
    if os.path.isabs(name):
        if not os.path.exists(name):
            fail(f'{what} missing: {name}')
        return Path(name)
    rel = name.replace('\\', '/')
    if rel.startswith('output/'):
        p = out_dir(rel[len('output/'):])
        if not p.exists():
            fail(f'{what} missing: {name} (looked in the output root {get("outputRoot")}; set "outputRoot" in config/local.json (or MFK_OUTPUT_ROOT); see {DOC})')
        return p
    dirs = get('inputDirs') or []
    for d in dirs:
        p = Path(d, rel)
        if p.exists():
            return p
    fail(f'{what} missing: "{name}" is in none of inputDirs ({", ".join(dirs) or "none set"}). Put it there, or {_how("inputDirs")}')


if __name__ == '__main__':
    args = sys.argv[1:]
    root = REPO
    if '--root' in args:
        i = args.index('--root')
        root = Path(os.path.abspath(args[i + 1]))
        del args[i:i + 2]
    values, source, errors = load(root)
    if args[:1] == ['--json']:
        print(json.dumps(values, indent=2, ensure_ascii=False))
    else:
        for k in KEYS:
            shown = f'ERROR {errors[k]}' if k in errors else json.dumps(values[k])
            print(f'{k:<26} {shown}   ({source[k]})')
