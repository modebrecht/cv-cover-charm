"""Reproducible Latin-only WOFF fallback fonts for Standalone (SIL OFL)."""
from pathlib import Path
import argparse
from fontTools import subset
from fontTools.ttLib import TTFont
parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path, help="Directory containing LiberationSans/Serif TTFs")
parser.add_argument("destination", type=Path)
args = parser.parse_args()
args.destination.mkdir(parents=True, exist_ok=True)
for kind in ("Sans", "Serif"):
    for style in ("Regular", "Bold", "Italic", "BoldItalic"):
        font = TTFont(args.source / f"Liberation{kind}-{style}.ttf")
        family = f"CVCC Compatible {kind}"
        ps = f"CVCCCompatible{kind}-{style}"
        for record in font["name"].names:
            if record.nameID in (1, 4, 6, 16, 18, 21):
                replacement = {1: family, 4: family + " " + style, 6: ps, 16: family, 18: family + " " + style, 21: family}[record.nameID]
                record.string = replacement.encode(record.getEncoding())
            elif record.nameID == 3:
                record.string = (ps + "-1.0").encode(record.getEncoding())
        opts = subset.Options()
        opts.name_IDs = ["*"]
        opts.name_legacy = True
        opts.name_languages = ["*"]
        opts.layout_features = ["*"]
        sub = subset.Subsetter(options=opts)
        sub.populate(unicodes=list(range(0x20,0x100))+[0x152,0x153,*range(0x2010,0x2020),0x2022,0x2026,0x20ac])
        sub.subset(font)
        font.flavor = "woff"
        font.save(args.destination / (ps+".woff"))
