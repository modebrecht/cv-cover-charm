import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { withoutContinuationOrdinal } from "./cv-neon-continuation-optics";
import { walkBlocks,type DocumentPart,type Paragraph } from "./model";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;
type Profile="human"|"serioes";
const rows={
  "sprachen.name":[249,true,2,105,92,4,96,3],
  "sprachen.level":[252,false,2,101,90,4,91,3],
  "hobbys":[263,false,2,102,96,3,96,1],
  "staerken":[263,false,2,102,89,6,91,1],
  "referenzen.name":[264,true,1,111,96,6,104,5],
  "referenzen.role":[249,false,1,100,92,4,92,3],
  "referenzen.contact":[258,false,1,100,94,6,94,3],
  "custom.title":[281,true,1,118,94,3,108,4],
  "custom.place":[249,false,1,100,98,4,98,4],
  "custom.description":[263,false,1,100,90,3,90,3],
} as const;
type Role=keyof typeof rows;
const known=/^cv\.entry\.(sprachen|hobbys|staerken|referenzen|custom):[^.]+(?:[.](name|level|role|contact|title|place|description))?$/;
const norm=(s:string)=>s.normalize("NFKC").replace(/\s+/gu," ").trim();
type Witness={profile:Profile; key:Role; text:string; before:number; after:number; lift:number; pitch:number};
const verified=new WeakMap<Paragraph,Witness>();
const bullets=(k:Role)=>k==="staerken"||k==="hobbys";

export function validDenseContinuationRole(p:Paragraph,template?:string){
  const q=verified.get(p), r=p.runs[0];
  return !!q && (template===undefined||template===q.profile) && !!r &&
    p.runs.length===1 && r.text===q.text && p.align==="left" && p.role==="body" &&
    p.exactLineHeightPt!==undefined && Math.round(p.exactLineHeightPt*20)===q.pitch &&
    (bullets(q.key)?p.list==="bullet"&&!!p.listGroupId:!p.list) &&
    !p.flowSurface && !p.bottomRule && !p.ruleColor && !p.leadingRule &&
    r.style.baselineLiftHalfPt===q.lift && r.style.horizontalScalePct===q.after;
}
export function denseContinuationPreservesListWidth(p:Paragraph,old:number){
  const q=verified.get(p);
  return !!q && bullets(q.key) && old===q.before && validDenseContinuationRole(p);
}

/** Adjust only the already editable ink in a completely witnessed two-page
 * continuation. The lines, native fields and marker positions stay owned
 * by the existing Word flow. */
export function projectDenseContinuationRoleFit(part:DocumentPart,flow:Flow,profile:Profile){
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||flow.freeReference||
     flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<0||part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const measured=flow.measuredBaselinesByPage[1],visible=new Map(measured.map(m=>[m.id,m]));
  if(visible.size!==measured.length||measured.length!==20)return;
  const edits:{p:Paragraph;w:Witness}[]=[];
  const seen=new Map<Role,number>();
  for(const p of walkBlocks(part.blocks.slice(seam+1))){
    if(p.kind!=="paragraph")continue;
    const raw=withoutContinuationOrdinal(p.id),m=known.exec(raw);
    const role=m?.[2]?m[1]+"."+m[2]:m?.[1]??"";
    if(!Object.hasOwn(rows,role))continue;
    const key=role as Role,[pitch,strong,_,humanWidth,humanPct,humanLift,serioesPct,serioesLift]=rows[key];
    const r=p.runs[0],s=r?.style,a=visible.get(raw);
    if(!r||!s||!a||a.lines!==1||norm(a.text)!==norm(r.text)||p.runs.length!==1||
       p.align!=="left"||p.role!=="body"||!/\S/u.test(r.text)||/[\r\n\t]/u.test(r.text)||
       p.flowSurface||p.bottomRule||p.ruleColor||p.leadingRule||
       (bullets(key)?p.list!=="bullet"||!p.listGroupId||!p.listIndentMm||p.tabStopsMm?.length!==1:!!p.list)||
       Math.round((p.exactLineHeightPt??0)*20)!==pitch||Math.round(s.sizePt*2)!==21||
       Boolean(s.bold)!==strong||s.italic||s.trackingPt||s.allCaps||s.baselineLiftHalfPt||s.backgroundColor)
      return;
    const before=s.horizontalScalePct??100;
    if(before!==(profile==="human"?humanWidth:100))return;
    const percent=profile==="human"?humanPct:serioesPct;
    const after=Math.round(before*percent/100),lift=profile==="human"?humanLift:serioesLift;
    const advance=strong?cvPinnedBoldWordAdvance(r.text,3):cvPinnedRegularWordAdvance(r.text);
    const authored=a.firstWidthPt??NaN;
    if(!advance||!Number.isFinite(authored)||authored<20||authored>320||after<89||after>113||
       advance.some(v=>v.full*s.sizePt*after/100/authored<.87||v.full*s.sizePt*after/100/authored>1.17))return;
    edits.push({p,w:{profile,key,text:r.text,before,after,lift,pitch}});
    seen.set(key,(seen.get(key)??0)+1);
  }
  if(Object.entries(rows).some(([k,v])=>seen.get(k as Role)!==v[2]))return;
  for(const {p,w} of edits){
    verified.set(p,Object.freeze({...w}));
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:w.after,baselineLiftHalfPt:w.lift};
  }
}
