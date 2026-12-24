"""Generate synthetic mirrored Classic framed-photo cases from stock contact fixtures."""
import argparse, base64, io, json
from pathlib import Path
from PIL import Image, ImageDraw
p=argparse.ArgumentParser()
p.add_argument("source",type=Path)
p.add_argument("output",type=Path)
args=p.parse_args()
image=Image.new("RGB",(120,180))
draw=ImageDraw.Draw(image)
for x,y,color in [(0,0,"#DC2145"),(60,0,"#1090E7"),(0,90,"#19B854"),(60,90,"#FCE02C")]:
    draw.rectangle((x,y,x+59,y+89),fill=color)
buffer=io.BytesIO()
image.save(buffer,format="PNG")
photo="data:image/png;base64,"+base64.b64encode(buffer.getvalue()).decode()
for source in args.source.glob("*/fixture.json"):
    project=json.loads(source.read_text())
    state=project["cv"].setdefault("portableState",{})
    state.update(layout="classic",mirrored=True,infoPosition="mirrored",
        photoStyle=dict(shape="portrait",zoom=1,x=50,y=50,borderWidth=.5))
    state.setdefault("photoPlacement",{}).update(mode="auto",frameColor="#702b85")
    project["cv"]["data"]["person"]["foto"]=photo
    project["cover"]["data"]["foto"]=photo
    target=args.output/source.parent.name
    target.mkdir(parents=True,exist_ok=True)
    (target/"fixture.json").write_text(json.dumps(project))
