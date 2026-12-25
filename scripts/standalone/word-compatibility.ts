import {renderDossierDocx} from "../../src/lib/docx-next/renderer";
import {createFontResolver} from "../../src/lib/docx-next/fonts";
import type {DossierDocModel,DocumentPart,DocBlock,TextRun,TextStyle,Paragraph} from "../../src/lib/docx-next/model";
import {createA4MeasureFrame,settleA4Frame} from "../../standalone/paginate-modern-cv.mjs";

const parts=["cover","letter","cv"] as const;
const imageData=/^data:image\/(?:png|jpe?g|webp|gif);base64,/i;
const clean=(s:string)=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"");
const isBlock=(el:Element,style:CSSStyleDeclaration)=>/^(?:block|flow-root|flex|grid|table|table-row|table-cell|list-item)/.test(style.display)||/^(?:P|H[1-6]|LI|TD|TH|PRE|BLOCKQUOTE)$/.test(el.tagName);

async function drawingSource(svg:SVGElement){
  const clone=svg.cloneNode(true) as SVGElement;
  const b=svg.getBoundingClientRect();clone.setAttribute("width",String(Math.max(1,Math.ceil(b.width*2))));clone.setAttribute("height",String(Math.max(1,Math.ceil(b.height*2))));
  const image=new Image();image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(clone));await image.decode();
  const canvas=document.createElement("canvas");canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Die Zeichnung konnte nicht in Word übernommen werden.");
  ctx.drawImage(image,0,0);const source=canvas.toDataURL("image/png");canvas.width=canvas.height=0;return source;
}

/** Last resort for Word-only layout failures: use visible authored content,
 * not raw JSON guesses or a raster screenshot of the dossier. Every visible
 * text node becomes an editable Word run; each user picture remains an
 * independent original image. The stored design is never mutated. */
export async function renderStandaloneFlowWord(preview:HTMLElement,scope:DocumentPart["id"]|undefined,metadata:DossierDocModel["metadata"]){
  const selected=parts.filter(p=>!scope||p===scope);
  const sources=[...preview.children].filter((el):el is HTMLElement=>el instanceof HTMLElement&&selected.includes(el.dataset.document as DocumentPart["id"]));
  if(!sources.length||selected.some(p=>!sources.some(el=>el.dataset.document===p)))throw Error("Ein Dokument fehlt in der Vorschau.");
  const frame=createA4MeasureFrame();frame.append(...sources.map(el=>el.cloneNode(true)));document.body.append(frame);
  try{
    await settleA4Frame(frame);
    let sequence=0;
    const docPart=(id:DocumentPart["id"]):DocumentPart=>({id,blocks:[],artwork:[],header:[],footer:[],chrome:{borderWidthMm:0},layout:{mode:"classic",side:"left",sidebarFraction:.3},page:{widthMm:210,heightMm:297,margins:{top:20,right:20,bottom:20,left:20},headerDistanceMm:0,footerDistanceMm:0}});
    const model:DossierDocModel={version:1,templateId:"modern",...(scope?{exportPart:scope}:{}),metadata,theme:{font:"Arial",ink:"111111",accent:"334155",paper:"FFFFFF"},fonts:{embedding:"disabled",availability:"target-application",selections:[]},cover:docPart("cover"),cv:docPart("cv"),letter:docPart("letter"),issues:[]};
    const fonts=createFontResolver();fonts.resolve("Arial");
    for(const p of selected){
      const blocks=model[p].blocks;
      const pages=[...frame.children].filter((el):el is HTMLElement=>el instanceof HTMLElement&&el.dataset.document===p);
      for(const [pageIndex,page] of pages.entries()){
        const scale=210/page.getBoundingClientRect().width;
        if(!Number.isFinite(scale)||scale<=0)throw Error("Die Dokumentvorschau konnte nicht gelesen werden.");
        let runs:TextRun[]=[],paraRole:Paragraph["role"]="body";
        const id=()=>p+".flow."+sequence++;
        const flush=()=>{
          if(!runs.some(r=>r.text.trim())){runs=[];paraRole="body";return;}
          blocks.push({kind:"paragraph",id:id(),role:paraRole,runs,align:"left",beforeMm:0,afterMm:paraRole==="heading"?2:1.5,lineHeight:1.2,keepNext:false,keepLines:false});
          runs=[];paraRole="body";
        };
        const styleOf=(el:Element):TextStyle=>{
          const s=getComputedStyle(el),size=Number.parseFloat(s.fontSize)*scale*72/25.4;
          return {font:"Arial",sizePt:Math.max(9,Math.min(22,Number.isFinite(size)?size:11)),color:"111111",bold:Number(s.fontWeight)>=600||s.fontWeight==="bold",italic:s.fontStyle!=="normal",underline:s.textDecorationLine.includes("underline"),...(s.textTransform==="uppercase"?{allCaps:true}:{})};
        };
        const addText=(text:string,el:Element)=>{
          const value=clean(text);if(!value)return;
          // Preserve word spacing and deliberate line breaks, but never add
          // text from a decorative CSS pseudo-element or an invisible field.
          if(!runs.length&&!value.trim())return;
          const style=styleOf(el);
          if(!runs.length&&el.closest("h1,h2,h3,h4,[data-cv-explicit-heading],.paper-label"))paraRole="heading";
          runs.push({id:id(),text:value,style});
        };
        const addPicture=async(source:string,el:Element,alt:string)=>{
          flush();
          if(!imageData.test(source))throw Error("Ein Bild konnte nicht sicher für Word übernommen werden. Die Dossier-Datei bleibt verfügbar.");
          const im=new Image();im.src=source;await im.decode();
          if(!im.naturalWidth||!im.naturalHeight)throw Error("Ein Bild konnte nicht gelesen werden.");
          const owner=el.closest("[data-free-element],[data-cover-block],.cv-authored-photo")??el;
          const intended=Math.max(15,owner.getBoundingClientRect().width*scale);
          const ratio=im.naturalHeight/im.naturalWidth;
          const width=Math.min(170,intended,180/ratio);
          blocks.push({kind:"image",id:id(),source,alt,widthMm:width,maxHeightMm:180,placement:"inline",align:"left",xMm:0,yMm:0,gapMm:0});
        };
        const visit=async(node:Node):Promise<void>=>{
          if(node.nodeType===Node.TEXT_NODE){if(node.parentElement)addText(node.textContent??"",node.parentElement);return;}
          if(!(node instanceof Element))return;
          if(["SCRIPT","STYLE","TEMPLATE","BUTTON"].includes(node.tagName))return;
          const style=getComputedStyle(node);
          if(style.display==="none"||style.visibility==="hidden"||Number(style.opacity)===0)return;
          if(node.getAttribute("aria-hidden")==="true"){
            // CV bullets and some contact separators are deliberately
            // aria-hidden, but are part of its visible reading order.
            const marker=node.textContent?.trim()??"";
            if(/^[•·—–+|/]$/.test(marker))addText(marker+" ",node);
            return;
          }
          if(node instanceof HTMLImageElement){
            if(imageData.test(node.src))await addPicture(node.src,node,node.alt||node.closest<HTMLElement>("[data-free-label]")?.dataset.freeLabel||"Bild");
            return;
          }
          if(node instanceof SVGElement){
            if(node.tagName.toLowerCase()==="svg"&&node.closest('[data-free-kind="shape"][data-free-shape="path"]'))await addPicture(await drawingSource(node),node,"Zeichnung");
            return;
          }
          if(node.tagName==="BR"){addText("\n",node);return;}
          const block=isBlock(node,style);if(block)flush();
          for(const child of node.childNodes)await visit(child);
          if(block)flush();
        };
        if(pageIndex>0)blocks.push({kind:"page-break",id:id()});
        // Absolute cover elements have a meaningful physical reading order.
        // CV and letter use the author's ordinary semantic DOM order.
        const children=[...page.childNodes];
        if(p==="cover"){
          const sorted=children.filter((x):x is HTMLElement=>x instanceof HTMLElement&&x.hasAttribute("data-cover-block")).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top||a.getBoundingClientRect().left-b.getBoundingClientRect().left);
          for(const node of sorted)await visit(node);
        }else for(const node of children)await visit(node);
        flush();
      }
      if(!blocks.length)blocks.push({kind:"paragraph",id:id(),role:"body",runs:[{id:id(),text:"",style:{font:"Arial",sizePt:11,color:"111111",bold:false,italic:false,underline:false}}],align:"left",beforeMm:0,afterMm:0,lineHeight:1.2,keepNext:false,keepLines:false});
    }
    model.fonts=fonts.result();
    return await renderDossierDocx(model,{...(scope?{part:scope}:{})});
  }finally{frame.remove();}
}
