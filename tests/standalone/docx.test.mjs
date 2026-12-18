import {test} from "node:test";
import assert from "node:assert/strict";
import {createModernTextDocx} from "../../standalone/docx.mjs";

function unpack(bytes) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const decoder=new TextDecoder();
  const parts=new Map();
  for(let i=0;view.getUint32(i,true)===0x04034b50;) {
    const length=view.getUint16(i+26,true);
    const start=i+30+length+view.getUint16(i+28,true);
    const end=start+view.getUint32(i+18,true);
    parts.set(decoder.decode(bytes.slice(i+30,i+30+length)),decoder.decode(bytes.slice(start,end)));
    i=end;
  }
  return parts;
}
test("editable Word paragraphs, A4, native headings and two page boundaries",()=>{
  const project={
    cover:{template:"modern",data:{beruf:"Informatikerin",vorname:"Lea",nachname:"Müller"}},
    cv:{design:{template:"modern"},data:{person:{vorname:"Lea",geburtsdatum:"01.01.2010"},schule:[{titel:"Muster & Partner",zeit:"2021–2026"}]}},
    letter:{design:{template:"modern"},data:{betreff:"Lehre <A>",text:"Erste Zeile.\nZweite\tZeile \u0001 😀"}},
  };
  const parts=unpack(createModernTextDocx(project));
  const xml=parts.get("word/document.xml");
  assert.deepEqual([...parts.keys()],["[Content_Types].xml","_rels/.rels","word/_rels/document.xml.rels","word/document.xml","word/styles.xml"]);
  assert.match(xml,/w:w="11906" w:h="16838"/);
  assert.match(xml,/<w:t xml:space="preserve">Muster &amp; Partner<\/w:t>/);
  assert.match(xml,/Lehre &lt;A&gt;/);
  assert.match(xml,/Zweite<\/w:t><w:tab\/>/);
  assert.match(xml,/😀/);
  assert.doesNotMatch(xml,/\u0001/);
  assert.equal(xml.match(/<w:pageBreakBefore\/>/g).length,2);
  assert.doesNotMatch(xml,/<w:drawing/);
  assert.match(parts.get("word/styles.xml"),/w:styleId="Heading1"/);
});
test("non-Modern data is not packaged and empty exports fail",()=>{
  const cover={template:"modern",data:{beruf:"Informatikerin"}};
  const cv={design:{template:"citrus"},data:{person:{vorname:"Soll nicht erscheinen"}}};
  const xml=unpack(createModernTextDocx({cover,cv})).get("word/document.xml");
  assert.doesNotMatch(xml,/Soll nicht erscheinen|pageBreakBefore/);
  assert.throws(()=>createModernTextDocx({cv}),/Kein Modern-Dokument/);
});
