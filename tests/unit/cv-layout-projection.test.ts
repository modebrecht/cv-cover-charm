import { cvRegularNativeAdvance } from "../../src/lib/docx-next/cv-regular-advance";
import { expect, test } from "bun:test";
import type { CvReadingGeometry, CvTwoLineReadingTrack } from "../../src/lib/cv-layout-plan";
import { applyCvReadingGeometry, fitMeasuredBriefMasonryProse, fitReservedBriefMasonryProse, fitReservedDenseNaturalProse, fitMeasuredContinuationProseInk, fitMeasuredSharedNaturalWrap, fitMeasuredSingleLinePractice, fitMeasuredTwoLinePractice, projectDenseContinuationPracticeOpticalLead, projectCompactBriefReadingInk, projectNarrowRightSidebarNaturalWrap, projectMeasuredCvMastheadName } from "../../src/lib/docx-next/cv-layout-projection";
import type { InteriorTextMetrics } from "../../src/lib/docx-next/interior-metrics";
import { walkBlocks, type DocumentPart, type Paragraph, type SectionBlock } from "../../src/lib/docx-next/model";

const paragraph = (id: string, text: string) =>
  ({
    kind: "paragraph",
    id,
    role: "body",
    runs: [{ id: id + ".run", text, style: { font: "Trebuchet MS", sizePt: 12, color: "111111" } }],
    align: "left",
    beforeMm: 0,
    afterMm: 0,
    lineHeight: 1,
    keepNext: false,
    keepLines: false,
  }) satisfies Paragraph;

function fixture() {
  const proof: CvReadingGeometry = { inkBottomMm: 244, schoolLeadMm: 3, practice: [] };
  const heading = paragraph("cv.section.schule.heading", "Schule");
  const school = {
    kind: "section",
    id: "cv.section.schule",
    placement: "main",
    width: "full",
    startPage: 1,
    blocks: [],
    heading,
  } satisfies SectionBlock;
  const practices: SectionBlock = { ...school, id: "cv.section.erfahrung", blocks: [] };
  const paragraphs = [];
  for (const [i, advance] of [148, 152, 90].entries()) {
    const entry = "cv.entry.erfahrung:r" + i;
    const id = entry + ".description";
    const body = { ...paragraph(id, "Beschreibung " + i), indentMm: 1.5 };
    proof.practice.push({
      id,
      text: body.runs[0].text,
      widthMm: 148,
      advancePerPt: (advance * 72) / (12 * 25.4),
    });
    paragraphs.push(body);
    practices.blocks.push({
      kind: "entry",
      id: entry,
      blocks: [
        {
          kind: "table",
          id: entry + ".dateRail",
          widthMm: 170,
          widths: [1, 1],
          columnWidthsMm: [30, null],
          decoration: { paddingXMm: 0, paddingYMm: 0, borderColor: "FFFFFF", borderWidthMm: 0 },
          rows: [
            { cells: [[paragraph(entry + ".date", "Juni 2026")], [body]], keepTogether: false },
          ],
        },
      ],
    });
  }
  const part = {
    id: "cv",
    layout: { mode: "classic" },
    page: { widthMm: 210, heightMm: 297, margins: { left: 20, right: 20, bottom: 5 } },
    blocks: [school, practices],
  } as DocumentPart;
  return { part, proof, paragraphs, heading };
}

test("plan fits two browser-proved single lines to the real native track", () => {
  const { part, proof, paragraphs, heading } = fixture();
  const old = structuredClone(paragraphs);
  applyCvReadingGeometry(part, proof);
  expect(paragraphs.map((p) => (p as Paragraph).runs[0].style.horizontalScalePct)).toEqual([
    93,
    90,
    undefined,
  ]);
  expect(paragraphs.map((p) => p.runs[0].text)).toEqual(old.map((p) => p.runs[0].text));
  expect(paragraphs.every((p) => p.runs[0].style.sizePt === 12)).toBe(true);
  expect(heading.beforeMm).toBe(1.5);
});

test("reject a stale field, unsupported native track or inadequate clearance without partially applying", () => {
  for (const change of ["stale", "track", "clearance"] as const) {
    const { part, proof, paragraphs, heading } = fixture();
    const before = structuredClone(paragraphs);
    if (change === "stale") proof.practice[2].text += " länger";
    if (change === "track") proof.practice[1].widthMm = 130;
    if (change === "clearance") proof.inkBottomMm = 287;
    applyCvReadingGeometry(part, proof);
    expect(paragraphs).toEqual(before);
    expect(heading.beforeMm).toBe(0);
  }
});

test("never request an unsupported percentage below native 90% character scaling", () => {
  for (const [advance, allowed] of [
    [153.5, true],
    [154, false],
  ] as const) {
    const { part, proof, paragraphs } = fixture();
    proof.practice[1].advancePerPt = (advance * 72) / (12 * 25.4);
    applyCvReadingGeometry(part, proof);
    expect((paragraphs[1] as Paragraph).runs[0].style.horizontalScalePct).toBe(
      allowed ? 90 : undefined,
    );
  }
});

test("a measured short practice description is fitted without changing text or other rows", () => {
  const { part, proof, paragraphs, heading } = fixture();
  const m = Object.fromEntries(proof.practice.map((item) => [
    item.id, { ...item, widthMm: 141 },
  ]));
  m[proof.practice[1].id].text += " changed";
  const before = structuredClone(paragraphs);
  fitMeasuredSingleLinePractice(part, m);
  expect((paragraphs[0] as Paragraph).runs[0].style.horizontalScalePct).toBe(93);
  expect(paragraphs.slice(1)).toEqual(before.slice(1));
  expect(paragraphs[0].runs[0].style.sizePt).toBe(12);
  expect(paragraphs[0].runs[0].text).toBe(before[0].runs[0].text);
  expect(heading.beforeMm).toBe(0);
});

test("leave a genuine longer paragraph, an unsafe compression, and invalid width evidence alone", () => {
  const { part, proof, paragraphs } = fixture();
  const m = Object.fromEntries(proof.practice.map((item) => [
    item.id, { ...item, widthMm: 141 },
  ]));
  paragraphs[0].runs[0].text += "\nFortsetzung";
  m[proof.practice[0].id].text = paragraphs[0].runs[0].text;
  m[proof.practice[1].id].advancePerPt *= 1.5;
  m[proof.practice[2].id].widthMm = NaN;
  const before = structuredClone(paragraphs);
  fitMeasuredSingleLinePractice(part, m);
  expect(paragraphs).toEqual(before);
});

test("a tiny remaining single-line overflow uses native tracking, never an invalid scale", () => {
  const { part, paragraphs } = fixture();
  const row = paragraphs[0];
  row.runs[0].text = "Praxistag im Büro, Ablage sortiert und danach am Empfang mitgeholfen.";
  const info = { text: row.runs[0].text, widthMm: 138.6, advancePerPt: 154.9 * 72 / (12 * 25.4) };
  fitMeasuredSingleLinePractice(part, { [row.id]: info });
  const style = (row as Paragraph).runs[0].style;
  expect(style.horizontalScalePct).toBe(90);
  expect(style.trackingPt).toBe(-0.1);
  expect(style.sizePt).toBe(12);
  expect(row.runs[0].text).toBe(info.text);
});

test("an authored two-line date story keeps both lines in the already reserved native row", () => {
  for (const plan of ["confirmed", "stale", "no native height", "no common width", "wrong column"]) {
    const { part, paragraphs } = fixture();
    const body: Paragraph = paragraphs[0];
    body.exactLineHeightPt = 14;
    const native = walkBlocks(part.blocks).find((b) => b.id === "cv.entry.erfahrung:r0.dateRail");
    if (native?.kind !== "table") throw new Error("Expected the native dated row");
    if (plan !== "no native height") native.rows[0].minimumHeightMm = 16;
    const text = body.runs[0].text, factor = 12 * 25.4 / 72;
    fitMeasuredTwoLinePractice(part, { [body.id]: {
      text: plan === "stale" ? "Changed description" : text,
      widthMm: plan === "wrong column" ? 133 : 138.5,
      longestAuthoredLinePerPt: 90 / factor,
      firstLineWithNextWordPerPt: (plan === "no common width" ? 92 : 120) / factor,
    } });
    if (plan === "confirmed") expect(body.rightIndentMm).toBeCloseTo(22, 6);
    else expect(body.rightIndentMm).toBeUndefined();
    expect(body.runs[0].text).toBe(text);
    expect(body.runs[0].style).toMatchObject({sizePt: 12, font: "Trebuchet MS", color: "111111"});
    expect(paragraphs.slice(1).every(p => !(p as Paragraph).rightIndentMm)).toBe(true);
  }
});

test("restore only the genuinely body-sized name in an already measured fixed masthead", () => {
  for (const kind of ["case", "normal", "stale", "short line", "styled"]) {
    const { part } = fixture();
    const name: Paragraph = {
      ...paragraph("cv.person.name", "Alex Maurer"), role: "heading", exactLineHeightPt: 30.05,
      runs: [{ id: "name", text: "Alex Maurer", style: { font: "Trebuchet MS",
        color: "111111", bold: true, sizePt: kind === "normal" ? 24 : 13,
        ...(kind === "styled" ? { italic: true } : {}) } }],
    };
    if (kind === "short line") name.exactLineHeightPt = 24;
    part.blocks.unshift(name);
    const before = structuredClone(name);
    projectMeasuredCvMastheadName(part, {
      text: kind === "stale" ? "Alex Hofer" : "Alex Maurer", sizePt: 32.39, widthPt: 156,
    });
    if (kind === "case") {
      expect(name.runs[0].style.sizePt).toBe(26);
      expect(name.exactLineHeightPt).toBe(before.exactLineHeightPt);
      expect(name.runs[0].style.font).toBe(before.runs[0].style.font);
      expect(name.runs[0].text).toBe(before.runs[0].text);
    } else expect(name).toEqual(before);
  }
});

test("continuation prose fits the measured four-line break only in both native width windows", () => {
  for (const mode of ["verified", "one native face does not fit", "layout seam absent", "source text changed", "already tuned"]) {
    const { part } = fixture();
    const practice = part.blocks.find((p) => p.id === "cv.section.erfahrung") as SectionBlock;
    practice.blocks = [];
    const proof: NonNullable<NonNullable<InteriorTextMetrics["cvPageFlow"]>["multilinePractice"]> = {};
    const entries: Paragraph[] = [];
    for (let i=0;i<3;i++) {
      const id="cv.entry.erfahrung:absatz-"+i;
      const p: Paragraph = { ...paragraph(id+".description",
        "Ausführliche Beschreibung der Tätigkeit nach übereinstimmenden Nachweisen der Schule"), exactLineHeightPt:13.15 };
      p.runs[0].style.sizePt=10.5;
      if (i!==1 || mode==="already tuned") p.runs[0].style.horizontalScalePct=92;
      entries.push(p);
      practice.blocks.push({kind:"entry",id,blocks:[{
        kind:"table",id:id+".dateRail",widthMm:170,widths:[1,1],columnWidthsMm:[29,141],
        decoration:{paddingXMm:0,paddingYMm:0,borderWidthMm:0,borderColor:"FFFFFF"},
        rows:[{cells:[[paragraph(id+".date","2026")],
          [paragraph(id+".title","Praktikum"),paragraph(id+".place","Solothurn"),p]]}],
      }]});
      proof[p.id]={
        text:i===1 && mode==="source text changed"?"Anderer Beschreibungstext":p.runs[0].text,
        widthPt:141*72/25.4,lines:4,longestInkPt:388,longestLinePerPt:43,firstWordOverflowPerPt:45,
        fittedLines:[0,1,2,3].map((line)=>({
          count: line===3?30:90,
          faceWidths: line===3?[15,16]:[41,mode==="one native face does not fit" ? 44 : 43],
          ...(line<3?{withNext:{count:96,faceWidths:[44,45]}}:{}),
        })),
      };
    }
    part.blocks.unshift(paragraph("cv.documentTitle","Lebenslauf"),paragraph("cv.person.name","Selin Wyss"));
    if(mode!=="layout seam absent") part.blocks.push({kind:"page-break",id:"cv.appendix",pageBreakBefore:true});
    const before=structuredClone(part);
    fitMeasuredContinuationProseInk(part,{pages:2,fields:{},multilinePractice:proof});
    if (mode!=="verified") expect(part).toEqual(before);
    else {
      expect(entries[1].runs[0].style).toMatchObject({font:"Trebuchet MS",sizePt:10.5,horizontalScalePct:90,trackingPt:-0.1});
      expect(entries[1].exactLineHeightPt).toBe(13.15);
      expect(entries[1].runs[0].text).toBe(proof[entries[1].id].text);
      expect(entries[0].runs[0].style.horizontalScalePct).toBe(92);
      expect(entries[2].runs[0].style.horizontalScalePct).toBe(92);
    }
  }
});

test("Brief Masonry retains native wrapping and requires both kinds of real two-line budget", () => {
  for (const mode of ["valid", "not two in fallback", "no true reserve", "stale source", "no Masonry group"]) {
    const { part } = fixture();
    const grouping: DocumentPart["blocks"][number] = {
      kind: "group", id: "cv.reading-columns:sample.flow", blocks: [], startPage: 1,
    };
    if (mode !== "no Masonry group") part.blocks.push(grouping);
    const section = part.blocks.find((b) => b.id === "cv.section.erfahrung") as SectionBlock;
    const proof: Record<string, CvTwoLineReadingTrack> = {};
    const paragraphs: Paragraph[] = [];
    section.blocks = [];
    const mmPerPt = 25.4/72;
    for (const [i,reserve] of [false,true].entries()) {
      const id = "cv.entry.erfahrung:sample-" + i;
      const body: Paragraph = { ...paragraph(id+".description", "Kurze Beschreibung im bisherigen Lebenslauf"),
        exactLineHeightPt: 14.55, indentMm: 3 };
      body.runs[0].style.sizePt = 10.5;
      paragraphs.push(body);
      section.blocks.push({ kind: "entry", id, blocks: [{
        kind: "table", id: id+".dateRail", widthMm: 170, widths: [1,1], columnWidthsMm: [32,138],
        decoration:{paddingXMm:0,paddingYMm:0,borderColor:"FFFFFF",borderWidthMm:0},
        rows: [{ cells: [[paragraph(id+".date","2026")],
          [paragraph(id+".title","Schnupperpraktikum"),paragraph(id+".place","Solothurn"),body]],
          ...(reserve && mode !== "no true reserve" ? {minimumHeightMm:61.5*mmPerPt} : {}) }],
      }] });
      proof[body.id] = {
        text: mode === "stale source" && reserve ? "Anderer Text" : body.runs[0].text,
        widthMm: 135, longestAuthoredLinePerPt: (reserve?233:259)/10.5,
        firstLineWithNextWordPerPt: (reserve?288:332)/10.5,
        pinnedRegular: {
          wholePerPt:(reserve?[363,383]:mode==="not two in fallback"?[407,385]:[407,430]).map((x)=>x/10.5),
          longestLinePerPt: (reserve?233:259)/10.5,
          firstOverflowPerPt: (reserve?288:332)/10.5,
        },
      };
    }
    const before = structuredClone(part);
    fitMeasuredBriefMasonryProse(part,proof);
    if (mode !== "valid") expect(part).toEqual(before);
    else {
      expect(paragraphs[0].rightIndentMm).toBeCloseTo(135-(259+332)/2*mmPerPt,5);
      expect(paragraphs[1].rightIndentMm).toBeCloseTo(135-(233+288)/2*mmPerPt,5);
      for (const body of paragraphs) {
        expect(body.runs[0].text).toBe("Kurze Beschreibung im bisherigen Lebenslauf");
        expect(body.exactLineHeightPt).toBe(14.55);
        expect(body.runs[0].style.horizontalScalePct).toBeUndefined();
      }
    }
  }
});


test("the shared natural word plan leaves all authored text and leading intact", () => {
  for (const mode of ["verified", "near word edge", "stale", "styled", "other document"] as const) {
    const { part, paragraphs } = fixture();
    const body: Paragraph = paragraphs[0];
    const rows = mode === "near word edge"
      ? ["Jungpflanzen umgetopft und die Bewässerung der", "Beete kontrolliert."]
      : ["Ein Bewegungsangebot vorbereitet und die Gruppe", "beim Spielen begleitet."];
    const text = rows.join(" ");
    body.runs[0].text = text;
    body.runs[0].style.sizePt = 10.5;
    // The application serializes the generic body face as Trebuchet.
    body.runs[0].style.font = "Arial";
    body.exactLineHeightPt = 14.55;
    delete body.indentMm;
    const rail = walkBlocks(part.blocks).find((b) => b.id === "cv.entry.erfahrung:r0.dateRail");
    if (rail?.kind !== "table") throw Error("Expected native practice table");
    const lane = 230.3 * 25.4 / 72;
    rail.widthMm = 30 + lane;
    rail.columnWidthsMm = [30, lane];
    if (mode === "other document") part.id = "letter";
    if (mode === "styled") body.runs[0].style.horizontalScalePct = 92;
    const relative = (v: string) => cvRegularNativeAdvance(v,10)!.map((w) => w.full) as [number,number];
    const withNext = rows[0] + " " + rows[1].split(" ")[0];
    const lines = rows.map((line,index) => ({
      graphemes: line.length,
      authoredAdvancePt: mode==="near word edge" ? (index===0?221:78) : (index===0?225:101),
      nativeAdvancePerPt: relative(line),
      ...(index===0?{withNext:{graphemes:withNext.length,nativeAdvancePerPt:relative(withNext)}}:{}),
    }));
    const before = structuredClone(part);
    fitMeasuredSharedNaturalWrap(part,{ pages:1,fields:{},naturalWrapPractice:{ [body.id]: {
      text: mode==="stale"?text+" Anderer Text":text,
      sourceLanePt: 233, wordsPerLine: rows.map((line)=>line.split(" ").length), lines,
    }}});
    if (mode === "verified" || mode === "near word edge") {
      expect(part).not.toEqual(before);
      expect(body.runs[0].style.horizontalScalePct).toBeGreaterThanOrEqual(90);
      expect(body.runs[0].style.sizePt).toBe(10.5);
      expect(body.runs[0].text).toBe(text);
      expect(body.exactLineHeightPt).toBe(14.55);
      expect(body.beforeMm).toBe(0);
      expect(body.afterMm).toBe(0);
    } else expect(part).toEqual(before);
  }
});

test("a proven two-line prose plan can spend only a compact row's existing tail", () => {
  const mm=(t:number)=>t*25.4/1440;
  for (const kind of ["verified","native may wrap","no tail budget","unrelated style"] as const) {
    const {part}=fixture();
    part.blocks.push({kind:"group",id:"cv.reading-columns:proven",blocks:[],startPage:1});
    const section = part.blocks.find(b=>b.id==="cv.section.erfahrung") as SectionBlock;
    const id="cv.entry.erfahrung:proof";
    const body: Paragraph={
      ...paragraph(id+".description","Unterlagen nach Ablageplan geordnet und den Schalterdienst kennengelernt."),
      exactLineHeightPt:14.55,indentMm:4,afterMm:mm(kind==="no tail budget"?2:32),
    };
    body.runs[0].style.sizePt=10.5;
    if (kind==="unrelated style") body.runs[0].style.horizontalScalePct=96;
    const make=(suffix:string,text:string,pitch:number,tail:number):Paragraph=>({
      ...paragraph(id+suffix,text),exactLineHeightPt:pitch,afterMm:mm(tail),
    });
    section.blocks=[{kind:"entry",id,blocks:[{
      kind:"table",id:id+".dateRail",widthMm:170,widths:[1,1],columnWidthsMm:[28,142],
      compactReadingBoundaries:"one-twip",
      decoration:{paddingXMm:0,paddingYMm:0,borderWidthMm:0,borderColor:"FFFFFF"},
      rows:[{minimumHeightMm:mm(1230),cells:[
        [make(".date","April 2026",13.2,28)],
        [make(".title","Einblick: Gemeindeverwaltung",15.5,4),
          make(".place","Solothurn",13.8,52),body],
      ]}],
    }]}];
    const before=structuredClone(part);
    fitReservedBriefMasonryProse(part,{ [body.id]:{
      text:body.runs[0].text,widthMm:138,longestAuthoredLinePerPt:22.19,firstLineWithNextWordPerPt:27.52,
      pinnedRegular:{
        wholePerPt:kind==="native may wrap"?[35,45]:[35,36],
        longestLinePerPt:232.9635/10.5,firstOverflowPerPt:289.00935/10.5,
      },
    }});
    if (kind==="verified"){
      expect(body.rightIndentMm).toBeCloseTo(45.9298,2);
      expect(body.afterMm).toBeCloseTo(mm(5),7);
      expect(body.runs[0].text).not.toContain("\n");
      expect(body.exactLineHeightPt).toBe(14.55);
    } else expect(part).toEqual(before);
  }
});

test("dense natural prose recovers a fourth line only inside an owned budget", () => {
  const mm=(t:number)=>t*25.4/1440;
  for (const allowed of [true,false]) {
    const {part}=fixture();
    const id="cv.entry.erfahrung:reserved";
    const text="Ein Modell gebaut, die Arbeitsschritte dokumentiert und im Team vorgestellt. Bilddaten für einen Anlass vorbereitet und die Dateinamen vereinheitlicht. Mit einer Lernenden Reifen geprüft, Licht eingestellt und Werkzeuge sortiert. Schnittblumen vorbereitet und bei der Gestaltung der Auslage mitgeholfen.";
    const make=(s:string,text:string,t:number,tail:number):Paragraph=>({
      ...paragraph(id+s,text),exactLineHeightPt:t/20,afterMm:mm(tail),
    });
    const p=make(".description",text,221,31);p.runs[0].style.sizePt=8;
    const lane=400.3*25.4/72;
    const section=part.blocks.find(b=>b.id==="cv.section.erfahrung") as SectionBlock;
    section.blocks=[{kind:"entry",id,blocks:[{
      kind:"table",id:id+".dateRail",widthMm:170,widths:[1,1],columnWidthsMm:[170-lane,lane],
      compactReadingBoundaries:"one-twip",
      decoration:{paddingXMm:0,paddingYMm:0,borderWidthMm:0,borderColor:"FFFFFF"},
      rows:[{minimumHeightMm:allowed?mm(1412):mm(1380),cells:[
        [make(".date","Juni 2025",201,26)],
        [make(".title","Einblick: Lernwerkstatt",236,26),make(".place","Biberist",209,26),p],
      ]}],
    }]}];
    const words=text.split(" "),cuts=[0,13,24,36,38];
    const lines=cuts.slice(1).map((n,i)=> {
      const v=words.slice(cuts[i],n).join(" ");
      return {graphemes:v.length, authoredAdvancePt:300, nativeAdvancePerPt:[36,38] as const};
    });
    const prior=structuredClone(part);
    fitReservedDenseNaturalProse(part,{pages:1,fields:{},naturalWrapPractice:{
      [p.id]:{text,sourceLanePt:400.3,wordsPerLine:[13,11,12,2],lines},
    }});
    if(!allowed)expect(part).toEqual(prior);
    else {
      expect(p.runs[0].text).toBe(text);
      expect(p.runs[0].style).toMatchObject({sizePt:8.5,trackingPt:0.1});
      expect(p.exactLineHeightPt).toBe(11);
      expect(p.beforeMm).toBeCloseTo(mm(41),7);
      expect(p.afterMm).toBeCloseTo(mm(16),7);
    }
  }
});

test("dense continuation optical lead respects visible proof and leaves row metrics untouched", () => {
  for (const validProof of [true,false]) {
    const {part}=fixture();
    const make=(i:number)=>{
      const id="cv.entry.erfahrung:optical-"+i;
      const p={...paragraph(id+".description", "Vier gut lesbare Zeilen im bestehenden Word-Absatz."),
        exactLineHeightPt:13.15};
      p.runs[0].style={...p.runs[0].style, sizePt:10.5, horizontalScalePct:i===0||i===1?91:90};
      const table={
        kind:"table" as const,id:id+".dateRail",widthMm:170,widths:[1,3],
        rows:[{cells:[[paragraph(id+".date","Januar")],
          [paragraph(id+".title","Werkstatt"),paragraph(id+".place","Biberist"),p]]}],
      };
      return {p,table};
    };
    const rows=[0,1,2,3].map(make);
    const section=part.blocks.find(b=>b.id==="cv.section.erfahrung") as SectionBlock;
    section.width="full";
    section.blocks=rows.slice(0,3).map(m=>m.table);
    while(part.blocks.length<4)part.blocks.push(paragraph("pad"+part.blocks.length," "));
    part.blocks.push({kind:"page-break",id:"seam",pageBreakBefore:true});
    part.blocks.push({...section,id:"cv.section.erfahrung.continuation.2",
      blocks:[rows[3].table]});
    const one=(p:Paragraph)=>({id:p.id,text:p.runs[0].text,lines:4,baselinePt:100,sizePt:12});
    const proofLines=[0,1,2,3].map(()=>({
      graphemes:14,authoredAdvancePt:70,nativeAdvancePerPt:[6,6] as const,
    }));
    const proof=Object.fromEntries(rows.map(({p},i)=>[p.id,{
      text:!validProof&&i===3?"ein anderer Text":p.runs[0].text,sourceLanePt:400,
      wordsPerLine:[2,2,2,2],lines:proofLines,
    }]));
    const prior=structuredClone(part);
    projectDenseContinuationPracticeOpticalLead(part,{
      pages:2,fields:{},naturalWrapPractice:proof,
      measuredBaselinesByPage:[rows.slice(0,3).map(({p})=>one(p)),[one(rows[3].p)]],
    });
    expect(rows.map(({p})=>p.runs[0].style.baselineLiftHalfPt))
      .toEqual(validProof?[1,undefined,undefined,2]:[undefined,undefined,undefined,undefined]);
    for (const {p} of rows)delete p.runs[0].style.baselineLiftHalfPt;
    expect(part).toEqual(prior);
  }
});

test("compact Brief ink uses Word-rounded pitch and preserves the single-line reserve", () => {
  for (const safe of [true,false]) {
    const {part}=fixture();
    const section=part.blocks.find(b=>b.id==="cv.section.erfahrung") as SectionBlock;
    section.width="full";
    const entries=Array.from({length:8},(_,i)=>{
      const id="cv.entry.erfahrung:reading-"+i;
      const prose={...paragraph(id+".description","Werkzeuge vorbereitet und bei einer Aufgabe im Team geholfen."),
        exactLineHeightPt:safe?13.399:13.349};
      prose.runs[0].style={...prose.runs[0].style,sizePt:10.5,horizontalScalePct:96};
      return {prose, table:{
        kind:"table" as const,id:id+".dateRail",widthMm:167.2,widths:[1,3],
        columnWidthsMm:[29.2,138],decoration:{paddingXMm:0,paddingYMm:0,borderWidthMm:0,borderColor:"FFFFFF"},
        rows:[{cells:[[paragraph(id+".date","Dezember")],
          [paragraph(id+".title","Werkstatt"),paragraph(id+".place","Biberist"),prose]]}],
      }};
    });
    section.blocks=entries.map(x=>x.table);
    const mon=(p:Paragraph)=>({id:p.id,text:p.runs[0].text,lines:1,baselinePt:140,sizePt:11.5});
    const flow={
      pages:1,fields:{},measuredBaselines:entries.map(x=>mon(x.prose)),
      briefMasonryInk:[{id:"cv.section.hobbys.heading",text:"Hobbys",color:"111111",
        caps:false,trackingPt:0,nameAdvancePerPt:4}],
      singleLineProseInk:Object.fromEntries(entries.map(({prose})=>[prose.id,{text:prose.runs[0].text,originToLastPt:320}])),
    };
    const prior=structuredClone(part);
    projectCompactBriefReadingInk(part,flow);
    if(!safe)expect(part).toEqual(prior);
    else for(const {prose} of entries){
      expect(prose.runs[0].style).toMatchObject({sizePt:11,horizontalScalePct:92,trackingPt:-.05,baselineLiftHalfPt:1});
      expect(prose.exactLineHeightPt).toBe(13.399);
      expect(prose.runs[0].text).toContain("im Team geholfen");
    }
  }
});

test("right sidebar wrap uses the authored two lines without assigning row or page height", () => {
  const first="Jungpflanzen umgetopft und die Bewässerung der";
  const second="Beete kontrolliert.";
  const text=first+" "+second;
  const width=(s:string)=>cvRegularNativeAdvance(s,10)!.map(x=>x.full) as [number,number];
  const plan={
    text,sourceLanePt:225.9,wordsPerLine:[6,2],lines:[
      {graphemes:first.length,authoredAdvancePt:223,nativeAdvancePerPt:width(first),
        withNext:{graphemes:(first+" Beete").length,nativeAdvancePerPt:width(first+" Beete")}},
      {graphemes:second.length,authoredAdvancePt:91,nativeAdvancePerPt:width(second)},
    ],
  };
  for(const proven of [4,3]){
    const {part}=fixture();
    part.layout={...part.layout,mode:"sidebar",side:"right"};
    const section=part.blocks[1] as SectionBlock;
    const lane=225.9*25.4/72;
    const paragraphs=Array.from({length:4},(_,i)=>{
      const id="cv.entry.erfahrung:wrap-"+i;
      const p={...paragraph(id+".description",text),exactLineHeightPt:13.15,afterMm:1};
      p.runs[0].style={...p.runs[0].style,sizePt:10.5,kerning:true};
      return p;
    });
    section.blocks=paragraphs.map(p=>({kind:"table",id:p.id.replace(".description",".dateRail"),widthMm:100,
      widths:[1,3],columnWidthsMm:[100-lane,lane],
      decoration:{paddingXMm:0,paddingYMm:0,borderWidthMm:0,borderColor:"FFFFFF"},
      rows:[{cells:[[paragraph(p.id+".date","Dezember")],
        [paragraph(p.id+".title","Gärtnerei"),paragraph(p.id+".place","Biberist"),p]]}]}));
    part.blocks=[{kind:"table",id:"cv.sidebar",widthMm:170,widths:[2,1,2],columnWidthsMm:[110,5,55],
      rows:[{cells:[[section],[],[]],cellDecorations:[{paddingXMm:0},{},{}]}]}];
    const before=structuredClone(part);
    const proof=Object.fromEntries(paragraphs.slice(0,proven).map(p=>[p.id,plan]));
    projectNarrowRightSidebarNaturalWrap(part,{pages:2,fields:{},sidebarNaturalWrapPractice:proof});
    if(proven<4)expect(part).toEqual(before);
    else{
      expect(paragraphs.every(p=>(p.runs[0].style.horizontalScalePct??100)<97)).toBeTrue();
      expect(paragraphs.every(p=>p.runs[0].text===text && p.exactLineHeightPt===13.15 &&
        p.afterMm===1 && p.runs[0].style.sizePt===10.5)).toBeTrue();
    }
  }
});
