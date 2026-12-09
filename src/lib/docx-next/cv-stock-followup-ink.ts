import type { Paragraph } from "./model";
import { withoutContinuationOrdinal } from "./cv-neon-continuation-optics";

export type StockFollowup = "welle"|"studio2"|"citrus"|"brief"|"aurora"|"glow"|"monoLuxe"|"pastell"|"verlauf2"|"verlauf3";
type Variant = "first" | "second";
const gradientTail={
  "sprachen.name.first":[277,21,104,-1], "sprachen.name.second":[277,21,100,-2],
  "sprachen.level.first":[280,24,92,-1], "sprachen.level.second":[280,24,92,0],
  "hobbys.second":[292,24,92,-1], "staerken.first":[292,24,92,0], "staerken.second":[292,24,92,-2],
  "referenzen.name":[293,21,104,-1], "referenzen.role":[277,23,100,-1], "referenzen.contact":[286,23,98,-1],
  "custom.date":[266,22,98,-1], "custom.title":[312,21,102,0],
  "custom.place":[277,23,102,-1], "custom.description":[292,24,92,-2],
} as const;
export function isGradientFollowup(profile:StockFollowup) { return profile==="verlauf2" || profile==="verlauf3"; }
const roleOf=/^cv[.]entry[.](sprachen|hobbys|staerken|referenzen|custom):[^.]+(?:[.](name|level|role|contact|date|title|place|description))?$/;
const stock = {
  verlauf2:gradientTail, verlauf3:gradientTail,
  welle:{
    "sprachen.name":[249,22,98,1], "sprachen.level":[252,21,94,2],
    hobbys:[263,21,104,4], staerken:[263,21,98,3],
    "referenzen.name":[264,23,104,3], "referenzen.role":[249,21,104,3], "referenzen.contact":[258,21,104,4],
    "custom.date":[239,20,98,2], "custom.title":[281,25,94,2], "custom.description":[263,21,92,1],
  },
  studio2:{
    "sprachen.name":[268,22,96,2], "sprachen.level":[248,19,96,1],
    hobbys:[286,21,98,1], staerken:[286,21,92,2],
    "referenzen.name":[268,22,98,2], "referenzen.role":[248,19,96,3], "referenzen.contact":[286,21,100,3],
    "custom.title":[268,22,92,2], "custom.place":[248,19,100,4],
  },
  citrus:{
    "sprachen.name":[249,19,111,2,116], "sprachen.level":[252,19,102,2,111],
    hobbys:[254,19,108,2,113], "hobbys.second":[254,19,104,2,113], staerken:[254,19,104,2,113],
    "referenzen.name":[264,19,118,2,123], "referenzen.role":[249,19,106,0,110],
    "referenzen.contact":[249,19,106,0,110],"custom.title":[281,19,129,2,129],
  },
  brief:{
    "sprachen.name":[275,24,96,0], "sprachen.nameWide":[275,24,93,0,97],
    hobbys:[291,24,98,2,98], staerken:[291,24,92,2,94],
    "referenzen.name":[291,26,93,1,97], "referenzen.role":[276,23,92,3,96,2],
    "referenzen.contact":[285,23,94,1,96,2],
    "custom.date":[264,22,100,1], "custom.title":[310,27,92,2],
    "custom.place":[276,23,104,4], "custom.description":[291,24,92,1],
  },
  aurora:{
    "sprachen.name":[249,19,121,2,116], "sprachen.level":[252,19,109,2,111],
    hobbys:[263,19,115,2,113], staerken:[263,19,106,3,113],
    "referenzen.name":[264,19,128,2,123], "referenzen.role":[249,19,106,2,110],
    "referenzen.contact":[258,19,108,3,110],
    "custom.title":[281,19,126,2,129], "custom.place":[249,19,112,2,110],
    "custom.description":[263,19,104,3],
  },
  glow:{
    "sprachen.name":[275,21,111,-1,116], "sprachen.level":[278,21,107,0,111],
    hobbys:[291,21,111,-1,113], staerken:[291,21,106,0,113],
    "referenzen.name":[291,21,116,-1,123], "referenzen.role":[276,21,101,0,110],
    "referenzen.contact":[285,21,103,-1,110],
    "custom.date":[264,21,102,-1], "custom.title":[310,21,119,0,129],
    "custom.place":[276,21,106,-1,110], "custom.description":[291,21,104,-2],
  },
  monoLuxe:{
    "sprachen.name":[275,21,109,1,116], "sprachen.level":[278,21,109,3,111],
    hobbys:[291,21,113,2,113], staerken:[291,21,106,3,113],
    "referenzen.name":[291,21,116,1,123], "referenzen.role":[276,21,106,2,110],
    "referenzen.contact":[285,21,103,3,110],
    "custom.date":[264,21,100,1], "custom.title":[310,21,119,3,129],
    "custom.place":[276,21,114,3,110], "custom.description":[291,21,102,1],
  },
  pastell:{
    "sprachen.name":[249,22,96,2], "sprachen.level":[252,21,92,2], "sprachen.levelLong":[252,21,92,0],
    hobbys:[263,21,92,2], staerken:[263,21,92,2],
    "referenzen.name":[264,23,100,2], "referenzen.role":[249,21,92,2],
    "referenzen.contact":[258,21,96,2],
    "custom.title":[281,25,96,2], "custom.description":[263,21,92,2],
  },
} as const;

export function matchStockFollowup(p:Paragraph,profile:StockFollowup,variant?:Variant) {
  const m=roleOf.exec(withoutContinuationOrdinal(p.id));
  if(!m)return;
  const width=p.runs[0]?.style.horizontalScalePct;
  const role=m[2]?m[1]+"."+m[2]:m[1];
  const ordered=isGradientFollowup(profile)&&/^(sprachen|hobbys|staerken)$/.test(m[1]);
  if(ordered&&!variant)return;
  const key=ordered?role+"."+variant:profile==="pastell"&&m[1]==="sprachen"&&m[2]==="level"&&(p.runs[0]?.text.trim().length??0)>=18
    ?"sprachen.levelLong":profile==="brief"&&m[1]==="sprachen"&&m[2]==="name"&&(width===97||width===93)?"sprachen.nameWide":profile==="citrus"&&m[1]==="hobbys"&&p.id.endsWith(":1")?"hobbys.second":m[2]?m[1]+"."+m[2]:m[1];
  const entries:Readonly<Record<string,readonly [number,number,number,number,number?,number?]>>=stock[profile];
  return Object.hasOwn(entries,key)?entries[key]:undefined;
}
export const countStockFollowup:Readonly<Record<StockFollowup,number>>={welle:14,studio2:13,citrus:12,brief:13,aurora:14,glow:15,monoLuxe:15,pastell:13,verlauf2:14,verlauf3:14};
type Proof=Readonly<{profile:StockFollowup;text:string;pitch:number;size:number;variant?:Variant}>;
const verified=new WeakMap<Paragraph,Proof>();
function valid(p:Paragraph,w:Proof,applied:boolean) {
  const c=matchStockFollowup(p,w.profile,w.variant);
  if(!c)return false;
  const [pitch,size,width,lift,old,oldLift]=c,style=p.runs[0]?.style;
  const bullet=/^cv[.]entry[.](hobbys|staerken):/.test(p.id);
  const italicDate=(w.profile==="glow"||w.profile==="monoLuxe") &&
    /^cv[.]entry[.]custom:[^.]+[.]date$/.test(withoutContinuationOrdinal(p.id));
  return !!style && p.role==="body" && p.align==="left" && p.runs.length===1 && p.runs[0].text===w.text &&
    !!w.text.trim() && !/[\r\n\t]/.test(w.text) && !p.flowSurface && !p.fieldControls && !p.controlPlacement &&
    !p.bottomRule && !p.ruleColor && !p.leadingRule &&
    (bullet ? p.list==="bullet" && !!p.listGroupId && !p.authoredListTabMm : !p.list) &&
    pitch===w.pitch && pitch===Math.round((p.exactLineHeightPt??0)*20) &&
    size===w.size && size===Math.round(style.sizePt*2) &&
    !style.backgroundColor && !style.underline && Boolean(style.italic)===italicDate && !style.allCaps &&
    (/^(Arial|Trebuchet MS|Cabin)$/.test(style.font) || ((w.profile==="welle"||w.profile==="monoLuxe"||w.profile==="pastell") && /^(Times New Roman|Georgia)$/.test(style.font))) &&
    style.baselineLiftHalfPt===(applied?(lift||undefined):oldLift) &&
    style.horizontalScalePct===(applied?(width===100?undefined:width):old);
}
export function canProjectStockFollowup(p:Paragraph,w:Proof) {return valid(p,w,false);}
export function applyStockFollowup(p:Paragraph,w:Proof) {
  const c=matchStockFollowup(p,w.profile,w.variant);
  if(!c || !canProjectStockFollowup(p,w))return false;
  const [, ,width,lift]=c;
  verified.set(p,Object.freeze({...w}));
  p.runs[0].style={...p.runs[0].style,horizontalScalePct:width===100?undefined:width,baselineLiftHalfPt:lift||undefined};
  return true;
}
export function validStockFollowup(p:Paragraph,template:string|undefined) {
  const w=verified.get(p);
  return !!w && w.profile===template && valid(p,w,true);
}

/** This proof keeps the original measured list/tab lane when only glyph ink changes. */
export function stockFollowupPreservesLane(p:Paragraph,width:number) {
  const w=verified.get(p),pinned=w&&matchStockFollowup(p,w.profile,w.variant);
  return !!w && !!pinned && (pinned[4]??100)===width && valid(p,w,true);
}
