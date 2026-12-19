"""Report standard Citrus DOM positions against a pinned Main measurement."""
import argparse
import json
import math
from pathlib import Path

def load(name):
    return json.loads(Path(name).read_text())

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("main")
parser.add_argument("standalone")
parser.add_argument("--tolerance-mm", type=float, default=2)
args = parser.parse_args()
if not math.isfinite(args.tolerance_mm) or args.tolerance_mm < 0:
    parser.error("Tolerance must be a finite nonnegative distance.")
reference = load(args.main)
static = load(args.standalone)
for section in ("cover", "cv", "letter"):
    left, right = reference[section], static[section]
    keys = left["matches"]
    if keys.keys() != right["matches"].keys():
        parser.error(f"Checkpoint sets differ for {section}.")
    passed = 0
    print(f"\n{section}: {left['pages']} Main / {right['pages']} Standalone Web pages")
    for key, a in keys.items():
        b = right["matches"][key]
        if len(a) != 1 or len(b) != 1:
            print(f"  {key}: unresolved ({len(a)} Main, {len(b)} Standalone)")
            continue
        if a[0]["page"] != b[0]["page"]:
            print(f"  {key}: different page ({a[0]['page']} / {b[0]['page']})")
            continue
        dx, dy = (b[0][axis] - a[0][axis] for axis in ("x", "y"))
        delta = math.hypot(dx, dy)
        passed += delta <= args.tolerance_mm
        print(f"  {key}: {delta:.2f} mm (x {dx:+.2f}, y {dy:+.2f})")
    print(f"  {passed}/{len(keys)} within {args.tolerance_mm:g} mm")
