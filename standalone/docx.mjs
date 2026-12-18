import {modernDocuments} from "./document-model.mjs";
import {writeZipEntries} from "./zip.mjs";

export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const header = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const relationships = "http://schemas.openxmlformats.org/package/2006/relationships";
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

// XML 1.0 cannot represent some control characters or isolated surrogates.
const escape = value => value.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")
  .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

const styles=[
  ["Normal","Normal",22,72],
  ["Title","Title",48,140],
  ["DossierName","Dossier name",32,120],
  ["Heading1","heading 1",26,100],
  ["DossierMeta","Dossier details",22,48],
  ["DossierBody","Dossier body",22,145],
];
const stylesXml=header+'<w:styles xmlns:w="'+w+'"><w:docDefaults><w:rPrDefault><w:rPr>'
  +'<w:rFonts w:ascii="Trebuchet MS" w:hAnsi="Trebuchet MS" w:cs="Trebuchet MS"/><w:lang w:val="de-CH"/>'
  +'</w:rPr></w:rPrDefault></w:docDefaults>'+styles.map(([id,label,size,after])=>{
    const heading=id==="Heading1", keep=heading || id==="Title";
    return '<w:style w:type="paragraph" w:styleId="'+id+'"'+(id==="Normal"?' w:default="1"':'')+'>'
      +'<w:name w:val="'+label+'"/>'+(id==="Normal"?'':'<w:basedOn w:val="Normal"/>')
      +'<w:pPr>'+(keep?'<w:keepNext/>':'')+(heading?'<w:spacing w:before="180" w:after="'+after+'"/><w:outlineLvl w:val="0"/>':'<w:spacing w:after="'+after+'"/>')
      +'</w:pPr><w:rPr>'+(keep||id==="DossierName"?'<w:b/>':'')+'<w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/></w:rPr></w:style>';
  }).join("")+'</w:styles>';

function paragraphs(doc) {
  const rows=[];
  const add=(style,...chunks)=>{for(const value of chunks??[]) if(value) rows.push({style,value});};
  const meta=(...values)=>add("DossierMeta",...values);
  const group=(title,values)=>{if(values?.length){add("Heading1",title);meta(...values);}};
  if(doc.kind==="cover") {
    meta(doc.eyebrow,doc.label);
    add("Title",doc.title);
    add("DossierName",doc.name);
    meta(doc.start);
    group(doc.contactLabel,doc.contact);
    group("Beilagen",doc.attachments);
    group(doc.recipientLabel,doc.recipient);
  } else {
    if(doc.kind==="cv") add("Title",doc.title);
    add("DossierName",doc.name);
    meta(doc.subtitle,...doc.contact);
    if(doc.kind==="cv") {
      for(const section of doc.sections) {
        add("Heading1",section.label);
        for(const row of section.rows) add("DossierBody",row.join("\n"));
      }
    } else {
      meta(...doc.recipient,doc.date);
      add("Heading1",doc.title);
      add("DossierBody",...doc.body);
    }
  }
  return rows;
}
function paragraph({style,value},pageBreak,color) {
  const runs=value.replace(/\r\n?/g,"\n").split(/([\n\t])/)
    .map(part=>part==="\n"?"<w:br/>":part==="\t"?"<w:tab/>":
      '<w:t xml:space="preserve">'+escape(part)+'</w:t>').join("");
  return '<w:p><w:pPr><w:pStyle w:val="'+style+'"/>'+(pageBreak?"<w:pageBreakBefore/>":"")
    +'</w:pPr><w:r><w:rPr><w:color w:val="'+color.slice(1)+'"/></w:rPr>'+runs+'</w:r></w:p>';
}
export function createModernTextDocx(project) {
  const included=modernDocuments(project).map(doc=>({doc,rows:paragraphs(doc)})).filter(x=>x.rows.length);
  if(!included.length) throw new Error("Kein Modern-Dokument mit Text vorhanden.");
  const body=included.map(({doc,rows},i)=>rows.map((row,j)=>paragraph(row,i>0&&j===0,doc.theme.primary)).join("")).join("");
  const documentXml=header+'<w:document xmlns:w="'+w+'"><w:body>'+body
    +'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>';
  const contentTypes=header+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    +'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    +'<Default Extension="xml" ContentType="application/xml"/>'
    +'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
    +'<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
  const rel=(type,target)=>header+'<Relationships xmlns="'+relationships+'"><Relationship Id="rId1" Type="'+office+'/'+type+'" Target="'+target+'"/></Relationships>';
  const encoder=new TextEncoder();
  return writeZipEntries(Object.entries({
    "[Content_Types].xml":contentTypes,
    "_rels/.rels":rel("officeDocument","word/document.xml"),
    "word/_rels/document.xml.rels":rel("styles","styles.xml"),
    "word/document.xml":documentXml,
    "word/styles.xml":stylesXml
  }).map(([name,data])=>({name,bytes:encoder.encode(data)})));
}
