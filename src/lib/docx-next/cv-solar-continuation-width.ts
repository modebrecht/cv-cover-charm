import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";
import type { InteriorTextMetrics } from "./interior-metrics";
import { walkBlocks,type DocumentPart,type Paragraph } from "./model";

type Flow=NonNullable<InteriorTextMetrics["cvPageFlow"]>;
const roles={
  "sprachen.name":[249,22,91,true,2],
  "sprachen.level":[252,21,90,false,2],
  "staerken":[263,21,90,false,2],
  "referenzen.name":[264,23,95,true,1],
  "referenzen.role":[249,21,91,false,1],
  "referenzen.contact":[258,21,94,false,1],
} as const;
const semantic=/^cv\.entry\.(sprachen|staerken|referenzen):[^.]+(?:\.(name|level|role|contact))?$/;
const norm=(s:string)=>s.normalize("NFKC").replace(/\s+/gu," ").trim();

/** Optically reconcile the already editable stock continuation with both
 * the measured browser advance and a bounded two-font width proof.
 * Unproved shapes, custom typography and the opening page remain intact. */
export function projectSolarContinuationWidth(part:DocumentPart,flow:Flow){
  if(part.id!=="cv"||part.layout.mode!=="classic"||flow.pages!==2||flow.freeReference||
     flow.measuredBaselinesByPage?.length!==2)return;
  const seam=part.blocks.findIndex(b=>b.kind==="page-break"&&b.id==="cv.classic.page.2");
  if(seam<0||part.blocks.slice(seam+1).some(b=>b.kind==="page-break"))return;
  const measured=flow.measuredBaselinesByPage[1],lookup=new Map(measured.map(m=>[m.id,m]));
  if(lookup.size!==measured.length)return;
  const edits:{p:Paragraph;newWidth:number}[]=[];
  const seen=new Map<string,number>();
  for(const p of walkBlocks(part.blocks.slice(seam+1))){
    if(p.kind!=="paragraph")continue;
    const m=semantic.exec(p.id);
    const key=m?.[2]?m[1]+"."+m[2]:m?.[1]??"";
    if(!Object.hasOwn(roles,key))continue;
    const [pitch,size,width,bold]=roles[key as keyof typeof roles];
    const r=p.runs[0],s=r?.style,a=lookup.get(p.id);
    if(!r||!s||!a||a.lines!==1||p.runs.length!==1||p.align!=="left"||p.role!=="body"||
       norm(r.text)!==norm(a.text)||!r.text.trim()||/[\r\n\t]/u.test(r.text)||
       Math.round((p.exactLineHeightPt??0)*20)!==pitch||Math.round(s.sizePt*2)!==size||
       Boolean(s.bold)!==bold||s.italic||s.trackingPt||s.allCaps||
       (s.horizontalScalePct??100)!==100||s.baselineLiftHalfPt||p.flowSurface||p.bottomRule||
       p.fieldControls||p.controlPlacement||(key==="staerken"?(p.list!=="bullet"||!p.listGroupId):!!p.list))
      return;
    const advance=bold?cvPinnedBoldWordAdvance(r.text,5):cvPinnedRegularWordAdvance(r.text);
    const authored=a.firstWidthPt??NaN;
    if(!advance||!Number.isFinite(authored)||authored<28||authored>145)return;
    const fitted=advance.map(v=>v.full*s.sizePt*width/100/authored);
    if(Math.min(...fitted)<.90||Math.max(...fitted)>1.10)return;
    edits.push({p,newWidth:width});seen.set(key,(seen.get(key)??0)+1);
  }
  if(Object.entries(roles).some(([k,v])=>seen.get(k)!==v[4]))return;
  for(const {p,newWidth} of edits)
    p.runs[0].style={...p.runs[0].style,horizontalScalePct:newWidth};
}
