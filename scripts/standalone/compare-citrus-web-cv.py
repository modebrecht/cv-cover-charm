"""Compare the same synthetic Citrus CV in pinned Main and the static browser."""
import argparse
import json
import math
from pathlib import Path

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("main")
p.add_argument("static")
args = p.parse_args()
main, static = (json.loads(Path(f).read_text())["cv"] for f in (args.main, args.static))
print(f"CV pages: Main {main['pages']}, static {static['pages']}")
passed = 0
for name, reference in main["matches"].items():
    candidate = static["matches"].get(name, [])
    if len(reference) != 1 or len(candidate) != 1:
        print(f"{name}: unresolved ({len(reference)} Main, {len(candidate)} static)")
        continue
    a, b = reference[0], candidate[0]
    if a["page"] != b["page"]:
        print(f"{name}: page {a['page']} → {b['page']}")
        continue
    distance = math.hypot(b["x"] - a["x"], b["y"] - a["y"])
    passed += distance <= 2
    print(f"{name}: {distance:.2f} mm")
print(f"Within 2 mm on the same CV page: {passed}/{len(main['matches'])}")
