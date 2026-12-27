import assert from "node:assert/strict";
import {test} from "node:test";
import {projectStandaloneLetterWrap} from "../../scripts/standalone/letter-wrap-calibration.ts";
const textLines=[
  "Während meiner Schnupperlehre bei der Beispiel AG im September 2026 durfte ich bei",
  "Supportaufgaben mithelfen und ein kleines Python-Skript testen. Mir hat gefallen, einen Fehler Schritt",
  "für Schritt zu suchen und dann zu prüfen, ob meine Lösung funktioniert. Deshalb bewerbe ich mich",
  "bei Ihnen um die Lehrstelle als Informatikerin EFZ ab August 2027.",
];
const text=textLines.join(" ");
const witness={text,widthPt:481.875,fontSizePt:10.5,face:"Arial",align:"justify",spacePt:2.918,
  lines:textLines.map((line,i)=>({text:line,advancePt:[405.157,471.15,458.895,311.168][i],
    webAdvancePt:[413.25,480.75,468.75,318][i],
    ...(i+1<textLines.length?{nextText:line+" "+textLines[i+1].split(" ")[0],nextAdvancePt:[488.678,486.323,475.83][i]}:{})}))};
const paragraph=()=>({kind:"paragraph",id:"letter.body.paragraph:0",role:"body",align:"justify",beforeMm:0,afterMm:0,lineHeight:1.55,keepNext:false,keepLines:false,
  runs:[{id:"letter.body.paragraph:0.run:0",text,style:{font:"Arial",sizePt:10.5,color:"111111",bold:false,italic:false,underline:false}}]});

test("measured plain wrap preserves all native paragraph text and bounded typography",()=>{
  const p=paragraph();
  assert.equal(projectStandaloneLetterWrap(p,witness,170),true);
  assert.equal(p.runs.map(r=>r.text).join(""),text);
  assert.ok(p.runs.every(r=>!r.text.includes("\n")&&r.style.font==="Arial"&&r.style.sizePt===10.5));
  assert.ok(p.runs.every(r=>(r.style.horizontalScalePct??100)>=96&&(r.style.horizontalScalePct??100)<=104&&Math.abs(r.style.trackingPt??0)<=.15));
  assert.equal(p.align,"justify");
});
test("custom formatting, different text or uncertain geometry never triggers a calibration",()=>{
  for(const update of [
    p=>p.runs[0].style.bold=true,
    p=>p.runs[0].style.font="Trebuchet MS",
    p=>p.runs[0].style.sizePt=12,
    p=>p.runs[0].style.trackingPt=.25,
    p=>p.runs[0].text+=" Additional text",
    p=>p.fieldControls=true,
    p=>p.runs.push({...p.runs[0]}),
  ]){
    const p=paragraph();update(p);const original=structuredClone(p);
    assert.equal(projectStandaloneLetterWrap(p,witness,170),false);
    assert.deepEqual(p,original);
  }
  const p=paragraph();assert.equal(projectStandaloneLetterWrap(p,witness,155),false);
  const invalid=structuredClone(witness);invalid.lines[0].advancePt=NaN;assert.equal(projectStandaloneLetterWrap(p,invalid,170),false);
});
