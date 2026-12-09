import { expect, test } from "bun:test";
import { planReservedLedgerWrapSpans } from "../../src/lib/docx-next/cv-ledger-wrap-spans";
import { cvPinnedRegularWordAdvance } from "../../src/lib/docx-next/cv-regular-advance";
import type { CvAuthoredNaturalWrap } from "../../src/lib/docx-next/cv-two-line-reading.browser";

function proof(): CvAuthoredNaturalWrap {
  const rows = [
    "Schnittblumen vorbereitet und bei der Gestaltung der Auslage mitgeholfen. Bilddaten für einen Anlass",
    "vorbereitet und die Dateinamen vereinheitlicht. Mit einer Lernenden Reifen geprüft, Licht eingestellt",
    "und Werkzeuge sortiert. Schnittblumen vorbereitet und bei der Gestaltung der Auslage mitgeholfen.",
  ];
  const metric = (s:string) => {
    const [treb,noto]=cvPinnedRegularWordAdvance(s)!;
    return {graphemes:Array.from(s).length,nativeAdvancePerPt:[treb.full,noto.full] as const};
  };
  return {
    text: rows.join(" "), sourceLanePt:400, wordsPerLine:[13,12,12],
    lines:rows.map((t,i)=>({...metric(t),authoredAdvancePt:[395,388,385][i],
      ...(i<2?{withNext:metric(t+" "+rows[i+1].split(" ")[0])}:{})})),
  };
}

test("compact native spans retain exactly one continuous string",()=>{
  const data=proof(), plan=planReservedLedgerWrapSpans(data,400);
  expect(plan?.spans.map(x=>x.text).join("")).toBe(data.text);
  expect(plan?.spans.length).toBe(3);
  expect(plan?.insetTwips).toBeLessThanOrEqual(80);
  expect(plan?.spans.every(x=>!/[\n\t]/.test(x.text))).toBe(true);
  expect(plan?.spans[0].text.endsWith(" ")).toBe(true);
});

test("unsafe tracks, inconsistent source metrics or explicit line breaks fail closed",()=>{
  const data=proof();
  expect(planReservedLedgerWrapSpans(data,388)).toBeUndefined();
  expect(planReservedLedgerWrapSpans({...data,wordsPerLine:[15,12,12]},400)).toBeUndefined();
  expect(planReservedLedgerWrapSpans({...data,text:data.text.replace("Anlass ","Anlass\n")},400)).toBeUndefined();
  data.lines[0].nativeAdvancePerPt=[10,12];
  expect(planReservedLedgerWrapSpans(data,400)).toBeUndefined();
});

test("a complete four-line reserved row keeps a short final segment editable",()=>{
  const rows=[
    "Ein Modell gebaut, die Arbeitsschritte dokumentiert und im Team vorgestellt. Bilddaten für einen",
    "Anlass vorbereitet und die Dateinamen vereinheitlicht. Mit einer Lernenden Reifen geprüft,",
    "Licht eingestellt und Werkzeuge sortiert. Schnittblumen vorbereitet und bei der Gestaltung der",
    "Auslage mitgeholfen.",
  ];
  const metric=(s:string)=>{
    const [treb,noto]=cvPinnedRegularWordAdvance(s)!;
    return {graphemes:Array.from(s).length,nativeAdvancePerPt:[treb.full,noto.full] as const};
  };
  const data:CvAuthoredNaturalWrap={
    text:rows.join(" "),sourceLanePt:400,wordsPerLine:[13,11,12,2],
    lines:rows.map((t,i)=>({...metric(t),authoredAdvancePt:[374,352,364,82][i],
      ...(i<3?{withNext:metric(t+" "+rows[i+1].split(" ")[0])}:{})})),
  };
  const plan=planReservedLedgerWrapSpans(data,400,4);
  expect(plan?.spans.map(x=>x.text).join("")).toBe(data.text);
  expect(plan?.spans[3].text).toBe("Auslage mitgeholfen.");
  expect(planReservedLedgerWrapSpans(data,400,3)).toBeUndefined();
});
