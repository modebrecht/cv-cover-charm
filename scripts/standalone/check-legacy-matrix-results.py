"""Audit the legacy matrix without changing the canonical 2-mm comparator.
Pass a directory with <scenario>/<variant>/score.json plus standalone exports.
"""
import argparse
import json
import math
import re
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

p = argparse.ArgumentParser()
p.add_argument("root", type=Path)
p.add_argument("--templates", default="modern,citrus,edge,studio3,forestFlow,edelDark,neon,monoLuxe")
p.add_argument("--out", type=Path, required=True)
p.add_argument("--main-reference", type=Path)
args = p.parse_args()
templates = set(args.templates.split(","))
pairs = ("web_pdf", "web_docx", "pdf_docx")
scenarios = ("compact", "contact", "long", "no-photo")
variants = ("minimal", "timeline", "editorial")
counts = dict.fromkeys(pairs, 0)
maxima = dict.fromkeys(pairs, 0.0)
total = 0
cases = []
issues = []
added_entries = 0
ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
def norm(s):
    return re.sub(r"\s+", "", s)
for scenario in scenarios:
    for variant in variants:
        folder = args.root / scenario / variant
        records = json.loads((folder / "score.json").read_text())
        assert len(records) == len(templates) and {r["id"] for r in records} == templates, (scenario, variant)
        for record in records:
            ident = record["id"]
            name = f"{scenario}/{variant}/{ident}"
            rows = record["rows"]
            assert len(rows) == 51, (name, len(rows))
            total += len(rows)
            pages = [record[k] for k in ("webPages", "pdfPages", "docxPages")]
            status = record["status"]
            if len(set(pages)) != 1 or status.get("errors") or status.get("pdf") != "ok" or status.get("docx") != "ok":
                issues.append([name, "export", pages, status])
            case = dict(scenario=scenario, variant=variant, template=ident, pages=pages)
            for pair in pairs:
                values = [a.get(pair) for a in rows]
                count = sum(isinstance(v, (int, float)) and v <= 2 for v in values)
                maximum = max((v for v in values if isinstance(v, (int, float))), default=None)
                counts[pair] += count
                if maximum is not None:
                    maxima[pair] = max(maxima[pair], maximum)
                case[pair] = {"passed": count, "total": len(rows), "maxMm": maximum}
                if count < len(rows):
                    issues.append([name, pair, count, len(rows)])
            if scenario == "long":
                dest = folder / "standalone" / ident
                fixture = json.loads((dest / "fixture.json").read_text())
                titles = [e["titel"] for e in fixture["cv"]["data"]["erfahrung"][2:]]
                assert len(titles) == 9, name
                texts = [subprocess.check_output(["pdftotext", str(path), "-"]).decode()
                    for path in (dest / "dossier.pdf", dest / "writer" / "dossier.pdf")]
                with zipfile.ZipFile(dest / "dossier.docx") as z:
                    root = ET.fromstring(z.read("word/document.xml"))
                    texts.append(" ".join("".join(t.itertext()) for t in root.findall(".//" + ns + "t")))
                misses = [(i, t) for i, text in enumerate(texts) for t in titles if norm(t) not in norm(text)]
                if misses:
                    issues.append([name, "missing-long-text", misses])
                else:
                    added_entries += len(titles)
                case["longEntriesPresentInBothPdfsAndEditableDocx"] = len(titles) - len({t for _, t in misses})
            cases.append(case)
# Cross-app comparison is intentionally separate: actual Main CV page counts
# and matching rubric headings, with no invented pass threshold or conflation
# with internal Web/PDF/DOCX positions.
main_cross = []
if args.main_reference:
    names = ("Familie", "Schulbildung", "Praktika", "Sprachen", "Hobbys", "Stärken", "Referenzen")
    for variant in variants:
        for ident in sorted(templates):
            main = json.loads((args.main_reference / variant / ident / "geometry.json").read_text())
            web = json.loads((args.root / "compact" / variant / "standalone" / ident / "web.json").read_text())["cv"]
            rows = []
            for i, page in enumerate(main):
                for f in page["fields"]:
                    if not f["id"].endswith(".heading"):
                        continue
                    name = next((n for n in names if f["text"].casefold().startswith(n.casefold())), None)
                    if not name:
                        continue
                    a = web["anchors"].get(name)
                    rows.append(dict(label=name, mainPage=i, standalonePage=a[0] if a else None,
                                     distanceMm=round(math.hypot(a[1]-f["x"], a[2]-f["y"]), 3) if a and a[0]==i else None))
            main_cross.append(dict(template=ident, variant=variant, mainPages=len(main), standalonePages=web["pages"], headings=rows))
output = dict(templates=sorted(templates), scenarios=scenarios, variants=variants,
              comparison="Web anchor / downloaded PDF raster / native editable DOCX rendered in LibreOffice, 2mm",
              totalCases=len(cases), totalAnchorsPerPair=total, passed=counts, maxMm=maxima,
              additionalLongEntriesPresent=added_entries, cases=cases, mainReference=main_cross, issues=issues)
args.out.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({k: v for k, v in output.items() if k not in ("cases", "mainReference")}, ensure_ascii=False))
raise SystemExit(bool(issues))
