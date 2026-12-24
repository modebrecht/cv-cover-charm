import {walkBlocks,type DocumentPart,type Paragraph} from "../../src/lib/docx-next/model";
import {NATIVE_BOUNDARY_HEIGHT_MM} from "../../src/lib/docx-next/flow-boundaries";

type ModernRoles = {
  headingStyle: {uppercase:boolean; trackingEm:number; lineHeight:number};
  bodyScale:number; headingScale:number; sideHeadingPt:number; sideBody:number; sideSmall:number;
  sectionGap:number|null; namePt:number; nameStyle?:{fontSizePt?:number};
  docTitle:{sizePx:number;gapPx:number};
  familyLayouts:Record<string,unknown>;
  mainDensity?:number; typography?:{nameWeight:number;nameTrackingEm:number;nameLineHeight:number}; portableCard?:unknown; portableNameInk?:string; sideHobbyGapMm?:number;
};

// Main’s Modern CV zooms its primary row wrappers to 90%, leaving the rail and
// A4 margins alone. These are the authored role values, not fixture offsets.

function role(paragraph:Paragraph,size:number,height:number,before:number,after:number) {
  paragraph.runs.forEach(run=>{run.style.sizePt=size;});
  paragraph.minimumLineHeightPt=size*height;
  paragraph.lineHeight=height;
  paragraph.beforeMm=before;
  paragraph.afterMm=after;
}

export function alignModernNativeCv(part:DocumentPart,roles:ModernRoles) {
  const density=roles.mainDensity??.9;
  const table=part.blocks.find(block=>block.kind==="table" && block.id==="cv.sidebar");
  if (table?.kind!=="table") return;
  const index=part.layout.side==="right" ? 2 : 0;
  const rail=walkBlocks(table.rows[0].cells[index]);
  const main=walkBlocks(table.rows[0].cells[2-index]);
  const pt=(size:number)=>size*1.2*roles.bodyScale*density;
  for(const field of rail) {
    if(field.kind!=="paragraph") continue;
    if(/^cv\.section\.(person|sprachen|hobbys|staerken)\.heading$/.test(field.id)) {
      role(field,roles.sideHeadingPt,roles.headingStyle.lineHeight,
        field.id==="cv.section.person.heading" ? 0 : 1.4,.6+(field.id==="cv.section.hobbys.heading"?(roles.sideHobbyGapMm??0):0));
    } else if (field.id==="cv.person.geburtsdatum") {
      role(field,roles.sideBody,1.23,0,.8);
    } else if(/^cv\.entry\.sprachen:.*\.name$/.test(field.id)) {
      role(field,roles.sideBody+.1,1.13,0,field.keepNext ? .2 : .8);
    } else if(/^cv\.entry\.sprachen:.*\.level$/.test(field.id)) {
      role(field,roles.sideSmall,1.19,0,.8);
    } else if (field.id.startsWith("cv.entry.hobbys:")) {
      role(field,roles.sideBody-.2,1.23,0,.8);
    } else if (field.id.startsWith("cv.entry.staerken:")) {
      role(field,roles.sideBody-.2,1.34,0,.8);
      field.list="bullet";
      field.listGroupId="cv.section.staerken.list";
      field.listIndentMm=3.18;
    }
  }
  const familyField=(id:string)=>Object.keys(roles.familyLayouts)
    .some(section=>id.startsWith(`cv.entry.${section}:`));
  for (const field of main) {
    if(field.kind!=="paragraph") continue;
    if(/^cv\.section\..+\.heading$/.test(field.id)) {
      const size=(roles.headingStyle.uppercase?10.2:11.4)*1.2*roles.headingScale*density;
      role(field,size,roles.headingStyle.lineHeight,(roles.sectionGap??1.4)*density,.6*density);
    } else if (field.id==="cv.documentTitle") {
      role(field,roles.docTitle.sizePx*.75*density*(roles.portableCard?1.22:1),1.5,0,roles.portableCard?2.8*1.22*density:roles.docTitle.gapPx*25.4/96*density);
    } else if (field.id==="cv.person.name" && !roles.nameStyle?.fontSizePt) {
      role(field,roles.namePt*density,roles.typography?.nameLineHeight??1,0,(roles.portableCard?8:3.3)*density);
      if(roles.typography)for(const run of field.runs)run.style={...run.style,bold:roles.typography.nameWeight>=600,trackingPt:run.style.sizePt*roles.typography.nameTrackingEm,...(roles.portableNameInk?{color:roles.portableNameInk.replace("#","").toUpperCase()}:{})};
    } else if (familyField(field.id) && field.id.endsWith(".place")) {
      role(field,pt(9.9),1.35,0,.3*density);
    } else if (familyField(field.id) && field.id.endsWith(".description")) {
      role(field,pt(9.4),1.19,0,(roles.portableCard?2.9:.8)*density);
    } else if (field.id.startsWith("cv.entry.referenzen:")) {
      const name=field.id.endsWith(".name"), job=field.id.endsWith(".role");
      role(field,pt(name?10.8:9.7),name?1.13:job?1.19:1.23,0,name ? .27 : job ? .315 : 0);
    }
  }
  for (const track of main) {
    if (track.kind!=="table" || !/^cv\.entry\.(schule|erfahrung):.*\.dateTrack$/.test(track.id)) continue;
    const [date,body]=track.rows[0].cells as Paragraph[][];
    const heights={date:[9.3,1.35],title:[11.4,1.13],place:[9.7,1.19],description:[9.9,1.23]};
    track.columnWidthsMm=[27*density,null];
    track.decoration={borderWidthMm:0,borderColor:"000000",paddingXMm:0,paddingYMm:0};
    track.afterMm=Math.max(0,(roles.portableCard?2.9:.8)*density-2*NATIVE_BOUNDARY_HEIGHT_MM);
    for (const [i,field] of [...date,...body].entries()) {
      const key=field.id.split(".").at(-1) as keyof typeof heights;
      if (!Object.hasOwn(heights,key)) continue;
      const [size,line]=heights[key];
      role(field,pt(size),line,key==="date" ? .45*density : 0,
        key==="title" && body[i]?.id.endsWith(".place") ? .35*density
          : key==="place" && body[i]?.id.endsWith(".description") ? .75*density : 0);
    }
  }
}
