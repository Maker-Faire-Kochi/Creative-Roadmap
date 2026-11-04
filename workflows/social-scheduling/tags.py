"""Per-platform hashtag checks for LinkedIn, YouTube and X (README, "Tags and keywords").

Every tag comes from the one pool, ../instagram-scheduling/hashtags.json (spelling, avoid list, vertical keys);
tags.json says how many each platform takes, which come first, and what each vertical picks. Standard library only.

usage: python3 tags.py --selfcheck                       # tags.json agrees with hashtags.json
       python3 tags.py --platform linkedin|youtube|x FILE  # check the hashtag line of a caption text file
"""
import importlib.util
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
RULES_FILE = os.path.join(HERE, "tags.json")
RULES = json.load(open(RULES_FILE, encoding="utf-8"))
POOL_FILE = os.path.normpath(os.path.join(HERE, RULES["pool"]))

# Reuse the Instagram checker's pool loader and line splitter (one source of tags, one parser).
_spec = importlib.util.spec_from_file_location("ig_hashtags", os.path.join(os.path.dirname(POOL_FILE), "hashtags.py"))
ig = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ig)
POOL, ALLOWED, AVOID = ig.load_pool(POOL_FILE)
DROP = {t["tag"].lower(): t["why"] for t in RULES["dropEverywhere"]}
CANDIDATES = {t["tag"].lower() for t in RULES["candidates"]}
split_tags = ig.split_tags


def check(platform, text):
    """Raise ValueError if the hashtag line breaks the platform's rules; return the tags.
    `text` is the part that carries the tags: the LinkedIn post, the YouTube description or post, X post 1."""
    rule = RULES["platforms"][platform]
    body, tags = split_tags(text)
    if not tags:
        raise ValueError(f"{platform}: no hashtag line; end with {rule['min']}-{rule['cap']} tags ({rule['rule']})")
    if not body.strip():
        raise ValueError(f"{platform}: the hashtags can't be the only line")
    stray = re.findall(r"(?<![\w/])#[A-Za-z]\w*", body)
    if stray:
        raise ValueError(f"{platform}: hashtags outside the last line: {' '.join(stray)}")
    if not rule["min"] <= len(tags) <= rule["cap"]:
        raise ValueError(f"{platform}: {len(tags)} hashtags; use {rule['min']} to {rule['cap']}")
    if len({t.lower() for t in tags}) != len(tags):
        raise ValueError(f"{platform}: a hashtag is repeated")
    lead = rule["always"]
    if tags[:len(lead)] != lead[:len(tags)] or len(tags) < len(lead):
        raise ValueError(f"{platform}: start with {' '.join(lead)}")
    for t in tags:
        k = t.lower()
        if k in DROP: raise ValueError(f"{platform}: drop {t} ({DROP[k]})")
        if k in AVOID: raise ValueError(f"{t} is on the avoid list in hashtags.json")
        if k in CANDIDATES and k not in ALLOWED:
            raise ValueError(f"{t} is a candidate: add it to hashtags.json with a measured count, source and date first")
        if k not in ALLOWED: raise ValueError(f"{t} isn't in hashtags.json: add it there first, with its count and source")
        if t != ALLOWED[k]: raise ValueError(f"write {ALLOWED[k]}, not {t}")
    return tags


def suggest(platform, vertical, place="#Kochi"):
    """The default tag line for a vertical, for drafting (the approver can change it within the rules)."""
    v = RULES["verticals"][vertical]
    place = v.get("place", place)
    if platform == "linkedin":
        return " ".join(["#MakerFaireKochi"] + v["linkedin"][:2])
    if platform == "youtube":
        picks = [t for t in v["youtube"] if t != place][:1]
        return " ".join(["#MakerFaireKochi", "#MakerFaire"] + picks + [place])
    return " ".join(["#MakerFaireKochi", v["x"]])


def selfcheck():
    """tags.json and hashtags.json agree: same vertical keys, every named tag in the pool."""
    problems = []
    pool_v, ours = set(POOL["verticals"]), set(RULES["verticals"])
    if pool_v != ours:
        problems.append(f"vertical keys differ: only in hashtags.json {sorted(pool_v - ours)}, only in tags.json {sorted(ours - pool_v)}")
    named = [t for p in RULES["platforms"].values() for t in p["always"] + p.get("second", [])]
    for v in RULES["verticals"].values():
        named += v["linkedin"] + v["youtube"] + [v["x"]] + ([v["place"]] if "place" in v else [])
    for t in sorted(set(named)):
        if t.lower() not in ALLOWED: problems.append(f"{t} isn't in hashtags.json")
        elif t != ALLOWED[t.lower()]: problems.append(f"{t} is spelled {ALLOWED[t.lower()]} in hashtags.json")
        if t.lower() in AVOID or t.lower() in DROP: problems.append(f"{t} is on an avoid/drop list")
    for platform in RULES["platforms"]:
        for key in RULES["verticals"]:
            try: check(platform, "Line.\n" + suggest(platform, key))
            except ValueError as e: problems.append(f"default {platform}/{key}: {e}")
    return problems


if __name__ == "__main__":
    import argparse, sys
    ap = argparse.ArgumentParser()
    ap.add_argument("--selfcheck", action="store_true")
    ap.add_argument("--platform", choices=sorted(RULES["platforms"]))
    ap.add_argument("file", nargs="?")
    a = ap.parse_args()
    if a.selfcheck:
        p = selfcheck()
        print("\n".join(p) or "ok: tags.json agrees with hashtags.json")
        sys.exit(1 if p else 0)
    try:
        print("ok:", " ".join(check(a.platform, open(a.file, encoding="utf-8").read())))
    except ValueError as e:
        print("error:", e); sys.exit(1)
