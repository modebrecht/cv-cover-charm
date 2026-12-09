import { expect, test } from "bun:test";
import { paragraph } from "../../src/lib/docx-next/native-text";
import { projectZoomedCvDocumentTitle } from "../../src/lib/docx-next/cv-zoomed-title-advance";
import type { DocumentPart, Paragraph } from "../../src/lib/docx-next/model";

type Flow = Parameters<typeof projectZoomedCvDocumentTitle>[1];
function sample() {
  const title: Paragraph = {
    id:"cv.documentTitle",kind:"paragraph",role:"title",align:"left",beforeMm:0,afterMm:2.5,
    exactLineHeightPt:22.25,lineHeight:1,keepNext:true,keepLines:false,
    runs:[{text:"Lebenslauf",id:"title",style:{font:"Arial",color:"6F3540",sizePt:12,trackingPt:1.45,
      bold:true,italic:false,underline:false,allCaps:true}}],
  };
  const part = {
    id:"cv",layout:{mode:"classic"},page:{widthMm:210,heightMm:297,
      margins:{left:20,right:20,top:20,bottom:20}},
    blocks:[title,{kind:"page-break",pageBreakBefore:true,id:"cv.classic.page.2"}],
  } as DocumentPart;
  const field = {id:title.id,text:"LEBENSLAUF",lines:1,baselinePt:83.74,xPt:56.66,
    sizePt:13.4949,leadingPx:27,firstWidthPt:107,toLastOriginPt:96.97};
  const flow = {pages:2,measuredBaselinesByPage:[[field],[]]} as Flow;
  return {title,part,field,flow};
}
test("fits the measured zoomed title in the original editable line",()=>{
  const {title,part,flow}=sample();
  const orig=structuredClone(title);
  projectZoomedCvDocumentTitle(part,flow);
  expect(title.runs[0].style).toEqual({...orig.runs[0].style,horizontalScalePct:123});
  expect(title.exactLineHeightPt).toBe(orig.exactLineHeightPt);
  expect(title.runs[0].text).toBe(orig.runs[0].text);
  expect(paragraph(title,undefined)).toContain('<w:w w:val="123"/>');
});
test("leaves changed geometry or a wrapped, mismatched, or unsafe title unchanged",()=>{
  for(const edit of [
    (f:ReturnType<typeof sample>)=>{f.field.text="ANDERER TITEL"},
    (f:ReturnType<typeof sample>)=>{f.field.lines=2},
    (f:ReturnType<typeof sample>)=>{f.title.runs[0].style.sizePt=15},
    (f:ReturnType<typeof sample>)=>{f.field.firstWidthPt=75},
    (f:ReturnType<typeof sample>)=>{f.field.xPt=455},
  ]) {
    const f=sample(); edit(f);
    const orig=structuredClone(f.title);
    projectZoomedCvDocumentTitle(f.part,f.flow);
    expect(f.title).toEqual(orig);
  }
});
