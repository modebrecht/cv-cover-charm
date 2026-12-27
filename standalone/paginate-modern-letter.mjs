import {createA4MeasureFrame,settleA4Frame} from "./paginate-modern-cv.mjs";

const fits = (page, limit) => Math.ceil(page.getBoundingClientRect().height) <= limit;
const bodyOf = page => page.querySelector('[data-letter-block="body"]');

// The page and its A4 measuring frame are already connected. Keep formatted
// paragraphs intact rather than slicing the rendered image through the text.
export function paginateModernLetter(page, limit) {
  if(page.dataset.letterCustomOpening==="true"){
    // Compare only the painted text, not the minimum-height recipient box.
    // This permits an envelope-position adjustment across blank space but
    // warns before the address actually collides with neighbouring text.
    const roles=["header","sender","recipient","date","subject"];
    const rects=roles.map(id=>{
      const box=page.querySelector('[data-letter-block="'+id+'"]');if(!box)return [];
      const r=document.createRange(),walker=document.createTreeWalker(box,NodeFilter.SHOW_TEXT),out=[];
      for(let n=walker.nextNode();n;n=walker.nextNode())if(n.data.trim()){r.selectNodeContents(n);out.push(...r.getClientRects());}
      return out;
    });
    for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++)
      if(rects[i].some(a=>rects[j].some(b=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)))
        throw new Error("Die Adress- oder Briefkopfzeilen überlappen. Ändere die Schriftgrösse oder die Position der Firma.");
  }
  // Free images must remain wholly on page 1. Absolute positioning does
  // not contribute to the flow height, so reject an off-paper picture explicitly.
  const bounds=page.getBoundingClientRect(),a4Bottom=bounds.top+bounds.width*297/210;
  for(const img of page.querySelectorAll('[data-letter-image-placement="free"]')){
    const r=img.getBoundingClientRect();
    if(r.left<bounds.left-1||r.right>bounds.right+1||r.top<bounds.top-1||r.bottom>a4Bottom+1)
      throw new Error("Ein frei platziertes Bild liegt ausserhalb der ersten Briefseite. Verschiebe oder verkleinere es.");
  }
  if (fits(page,limit)) return [page];
  const original = page.querySelector('[data-letter-region="text"]');
  const body = bodyOf(page);
  if (!original || !body ||
      [...body.childNodes].some(node => node.nodeType !== 1 && node.textContent.trim()))
    throw new Error("Dieses Brieflayout lässt sich nicht automatisch aufteilen. Kürze den Text oder entferne verschachtelte Bilder.");
  // Images placed before the body are owned by the opening page. A
  // continuation contains only the remaining paragraphs and final tail.
  // Refuse arbitrary inline/nested images rather than duplicating or clipping.
  const pictures = [...original.querySelectorAll("img")];
  if (pictures.some(img => img.parentElement !== original ||
      !(["left","right"].includes(getComputedStyle(img).float)||img.dataset.letterImagePlacement==="free")))
    throw new Error("Dieses Brieflayout lässt sich nicht automatisch aufteilen. Kürze den Text oder entferne verschachtelte Bilder.");
  const paragraphs = [...body.children];
  if (!paragraphs.length) throw new Error("Der Briefkopf ist zu hoch für eine A4-Seite.");
  const tail = [...original.children].slice([...original.children].indexOf(body)+1);
  const alternate=page.querySelector('template[data-letter-continuation]');
  const earlyFirst=page.querySelector('template[data-letter-early-opening]')?.content.firstElementChild;
  const earlyNext=page.querySelector('template[data-letter-early-continuation]')?.content.firstElementChild;
  const finalFirst=earlyFirst?page.cloneNode(false):null;
  if(finalFirst){finalFirst.append(...[...page.children].filter(n=>n.tagName!=="TEMPLATE").map(n=>n.cloneNode(true)));}
  const finalNext=alternate?.content.firstElementChild?.cloneNode(true);
  const continuation = earlyNext?.cloneNode(true) ?? finalNext?.cloneNode(true) ?? page.cloneNode(false);
  if(!earlyNext&&!finalNext){
    continuation.append(...[...page.children].filter(node=>node!==original && !node.hasAttribute("data-letter-opening-motif")).map(node=>node.cloneNode(true)));
    const flow = original.cloneNode(false);
    flow.append(body.cloneNode(false));
    continuation.append(flow);
  }
  const switchSurface=(target,variant)=>{
    if(!variant)return;
    const flow=target.querySelector('[data-letter-region="text"]');
    const reference=variant.querySelector('[data-letter-region="text"]');
    // Keep real text nodes and rich paragraphs; replace only nonsemantic
    // chrome and the footer's physical space requirements.
    for(const node of [...target.children])if(node!==flow)node.remove();
    for(const node of variant.children)if(node!==reference&&node.tagName!=="TEMPLATE")target.insertBefore(node.cloneNode(true),flow);
    flow.style.marginBottom=reference.style.marginBottom;
  };
  if(earlyFirst)switchSurface(page,earlyFirst);
  else alternate?.remove();
  const pages = [page];
  body.replaceChildren();
  tail.forEach(node=>node.remove());
  if (!fits(page,limit))
    throw new Error("Der Briefkopf oder das Bild ist zu hoch für eine A4-Seite. Verkleinere den Briefkopf oder das Bild.");
  const next = () => {
    const created = continuation.cloneNode(true);
    pages.at(-1).after(created);
    pages.push(created);
    return created;
  };
  const last = paragraphs.at(-1), prior = paragraphs.at(-2);
  const groupedTail = pictures.length && body.dataset.letterUnified==="true" && prior && last &&
    [prior,last].every(n=>n.textContent.trim() && n.textContent.trim().length<=100);
  const chunks = groupedTail
    ? [...paragraphs.slice(0,-2).map(p=>[p]),[prior,last]]
    : paragraphs.map(p=>[p]);
  for (const [i,chunk] of chunks.entries()) {
    const isLast=i===chunks.length-1;
    const nodes = isLast ? [...chunk,...tail] : chunk;
    const place = on => {
      const region = on.querySelector('[data-letter-region="text"]');
      bodyOf(on).append(...chunk);
      if (isLast) region.append(...tail);
    };
    let current = pages.at(-1);
    place(current);
    if(isLast&&earlyFirst)switchSurface(current,current===page?finalFirst:finalNext);
    if (fits(current,limit)) continue;
    nodes.forEach(node=>node.remove());
    if(isLast&&earlyFirst)switchSurface(current,current===page?earlyFirst:earlyNext);
    if (!bodyOf(current).childElementCount)
      throw new Error("Ein Briefabsatz passt nicht vollständig auf eine A4-Seite. Teile ihn in kürzere Absätze auf oder verkleinere die Schrift.");
    current = next();
    place(current);
    if(isLast&&earlyFirst)switchSurface(current,finalNext);
    if (!fits(current,limit))
      throw new Error("Ein Briefabsatz passt nicht vollständig auf eine A4-Seite. Teile ihn in kürzere Absätze auf oder verkleinere die Schrift.");
  }
  // Attachment lines in the footer belong to the end, not to every page.
  for (const entry of pages.slice(0,-1)) {
    entry.querySelector('.letter-authored-footer [data-letter-block="attachments"]')?.remove();
  }
  return pages;
}

export async function paginateVisibleModernLetter(letter) {
  const parent = letter.parentElement;
  if (!parent) return;
  letter.dataset.letterPagination = "pending";
  const frame = createA4MeasureFrame();
  const clone = letter.cloneNode(true);
  frame.append(clone);
  document.body.append(frame);
  try {
    const {a4Height} = await settleA4Frame(frame);
    if (!letter.isConnected || letter.parentElement!==parent) return;
    const pages = paginateModernLetter(clone,a4Height);
    for (const [index,page] of pages.entries()) {
      page.dataset.letterPagination = "ready";
      page.dataset.letterPage = String(index+1);
      page.setAttribute("aria-label",`Motivationsschreiben, Seite ${index+1} von ${pages.length}`);
    }
    if (pages.length > 1) letter.replaceWith(...pages);
    else {
      letter.dataset.letterPagination = "ready";
      letter.dataset.letterPage = "1";
    }
  } catch (error) {
    if (letter.isConnected && letter.parentElement===parent) {
      letter.dataset.letterPagination = "unpaged";
      throw error;
    }
  } finally { frame.remove(); }
}

/** Witness the real Web column boundaries at physical A4 width. Word's
 * continuous sections do not balance a single paragraph in all editors.
 * Preserve those boundaries in editable native table tracks instead. */
export async function measureLetterColumns(preview) {
  const pages=[...preview.querySelectorAll('.paper-letter-authored[data-document="letter"]')];
  if(!pages.some(page=>page.querySelector('[data-letter-block="body"] [data-columns]')))return [];
  const frame=createA4MeasureFrame();
  frame.append(...pages.map(page=>page.cloneNode(true)));document.body.append(frame);
  try{
    const {width}=await settleA4Frame(frame),result=[];
    for(const block of frame.querySelectorAll('[data-letter-block="body"] > [data-columns]')){
      const count=Number(block.dataset.columns),box=block.getBoundingClientRect(),style=getComputedStyle(block);
      const gap=parseFloat(style.columnGap),pad=parseFloat(style.paddingLeft)||0;
      const colWidth=(box.width-pad-(count-1)*gap)/count;
      if(![2,3].includes(count)||!(colWidth>0)||!Number.isFinite(gap))throw Error("Die Briefspalten konnten nicht vermessen werden.");
      let column=0;const strings=Array(count).fill("");
      const r=document.createRange();
      function walk(node){
        if(node.nodeType===Node.TEXT_NODE){
          const content=node.textContent??"";
          for(let i=0;i<content.length;){
            const length=content.codePointAt(i)>0xffff?2:1;r.setStart(node,i);r.setEnd(node,i+length);
            const rect=r.getClientRects()[0];
            if(rect?.width>0&&content.slice(i,i+length).trim()){
              const candidate=Math.max(0,Math.min(count-1,Math.floor((rect.left-box.left-pad+gap/2)/(colWidth+gap))));
              if(candidate<column)throw Error("Die Briefspalten konnten nicht eindeutig vermessen werden.");
              column=candidate;
            }
            strings[column]+=content.slice(i,i+length);i+=length;
          }
        }else if(node.nodeType===Node.ELEMENT_NODE){
          if(node.hasAttribute("data-letter-list-marker"))return;
          if(node.tagName==="BR"){strings[column]+="\n";return;}
          for(const child of node.childNodes)walk(child);
        }
      }
      walk(block);
      result.push({count,strings,gapMm:gap*210/width});
    }
    return result;
  }finally{frame.remove();}
}

// Physical CSS role boxes from the actual authored letter at A4 size.
export async function measureLetterRoleFlow(preview) {
  const pages=[...preview.querySelectorAll('.paper-letter-authored[data-document="letter"]')];
  if(!pages.length)return;
  const frame=createA4MeasureFrame();frame.append(...pages.map(page=>page.cloneNode(true)));document.body.append(frame);
  try {
    await settleA4Frame(frame);
    const result=[];
    for(const page of frame.children){
      const bounds=page.getBoundingClientRect(),scale=210/bounds.width;
      const physical=el=>{const r=el.getBoundingClientRect();return {x:(r.x-bounds.x)*scale,y:(r.y-bounds.y)*scale,w:r.width*scale,h:r.height*scale}};
      const boxes={};
      for(const id of ["sender","header","recipient","date","subject","salutation","body","closing","signature","attachments","footer"]){
        const node=page.querySelector('[data-letter-block="'+id+'"]');if(!node)continue;
        const css=getComputedStyle(node),pos=physical(node);
        const divider=node.nextElementSibling?.classList.contains("letter-authored-divider")?node.nextElementSibling:null;
        boxes[id]={...pos,...(divider?{rule:physical(divider)}:{}),lineHeightPt:parseFloat(css.lineHeight)*scale*72/25.4,fontSizePt:parseFloat(css.fontSize)*scale*72/25.4,
          text:node.textContent,children:[...node.children].map(child=>{
            const value=child.textContent??"",result={...physical(child),text:value};
            // Only measure plain paragraphs. A single trailing word, when
            // present, is a stable editable soft-wrap witness.
            if(id==="body"&&child.childNodes.length===1&&child.firstChild.nodeType===Node.TEXT_NODE){
              const words=[...value.matchAll(/\S+/g)],range=document.createRange(),lines=[];
              let fragmentedWord=false;
              for(const word of words){range.setStart(child.firstChild,word.index);range.setEnd(child.firstChild,word.index+word[0].length);
                const rects=range.getClientRects(),rect=rects[0];if(!rect)continue;
                if(rects.length!==1)fragmentedWord=true;
                if(!lines.length||Math.abs(rect.y-lines.at(-1).y)>1)lines.push({y:rect.y,index:word.index,count:1});
                else lines.at(-1).count++;
              }
              if(lines.length>1&&lines.at(-1).count===1)result.trailingWordStart=lines.at(-1).index;
              if(lines.length>1)result.lineStarts=lines.slice(1).map(l=>l.index);
              // High-size Canvas measurement removes CSS pixel hinting from
              // the advance estimate used by the native editable run. Keep
              // the exact measured browser line boundaries separately.
              const c=getComputedStyle(child),pt=parseFloat(c.fontSize)*scale*72/25.4;
              const face=/CVCC Compatible Sans|Arial/i.test(c.fontFamily)&&!/Serif|Narrow/i.test(c.fontFamily.replace(/sans-serif/ig,""))?"Arial":
                /CVCC Compatible Serif|Times New Roman/i.test(c.fontFamily)?"Times New Roman":null;
              if(lines.length&&!fragmentedWord&&face&&["left","justify"].includes(c.textAlign)&&
                  Number(c.fontWeight)===400&&c.fontStyle==="normal"&&/^\S+( \S+)*$/.test(value)){
                const ctx=document.createElement("canvas").getContext("2d");
                if(ctx){
                  const list=lines.map((line,i)=>value.slice(line.index,lines[i+1]?.index??value.length).trimEnd());
                  if(list.join(" ")===value){
                    const cssSize=parseFloat(c.fontSize);
                    ctx.font=cssSize+"px "+c.fontFamily;
                    const web=list.map(t=>ctx.measureText(t).width*scale*72/25.4);
                    ctx.font=(cssSize*100)+"px "+c.fontFamily;
                    ctx.fontKerning="none";
                    const width=t=>ctx.measureText(t).width/100*scale*72/25.4;
                    result.plainWrap={text:value,widthPt:result.w*72/25.4,fontSizePt:pt,face,align:c.textAlign,spacePt:width(" "),
                      lines:list.map((t,i)=>{
                        const next=i+1<list.length?t+" "+list[i+1].split(" ")[0]:undefined;
                        return {text:t,advancePt:width(t),webAdvancePt:web[i],...(next?{nextText:next,nextAdvancePt:width(next)}:{})};
                      })};
                  }
                }
              }
            }
            return result;
          })};
      }
      const region=page.querySelector('[data-letter-region="text"]');
      if(!region)throw Error("Die Briefgeometrie konnte nicht vermessen werden.");
      result.push({region:{...physical(region),bottomMm:parseFloat(getComputedStyle(region).marginBottom)*scale},boxes});
    }
    return result;
  }finally{frame.remove();}
}

// Measure the full-width practice heading on the authored A4 page, not the
// perspective-transformed home preview. Keep its original text and all word
// starts; a wrapped or specially positioned heading is left untouched.
export async function measureCvPracticeRubric(preview){
  const pages=[...preview.querySelectorAll('[data-document="cv"][data-cv-layout="classic"]')];
  const headings=pages.flatMap(page=>[...page.querySelectorAll('[data-dossier-field-id="cv.section.erfahrung.heading"]')]);
  if(headings.length!==1||headings[0].closest('[data-cv-free-section],[data-cv-half-row]'))return;
  const frame=createA4MeasureFrame(),page=headings[0].closest('[data-document="cv"]').cloneNode(true);
  frame.append(page);document.body.append(frame);
  try{
    await settleA4Frame(frame);
    const heading=page.querySelector('[data-dossier-field-id="cv.section.erfahrung.heading"]'),group=heading?.closest('[data-cv-section]');
    if(!group||heading.childNodes.length!==1||heading.firstChild.nodeType!==Node.TEXT_NODE)return;
    const node=heading.firstChild,text=node.textContent,style=getComputedStyle(heading);
    if(!text||text!==text.trim()||style.textAlign!=="left"||style.textTransform!=="none"&&style.textTransform!=="uppercase")return;
    const full=document.createRange();full.selectNodeContents(heading);
    const boxes=[...full.getClientRects()];if(boxes.length!==1||!boxes[0].width)return;
    const k=210/page.getBoundingClientRect().width*72/25.4,box=boxes[0];
    const offsets=[],origins=[];
    for(const word of text.matchAll(/\S+/gu)){
      const r=document.createRange();r.setStart(node,word.index);r.setEnd(node,word.index+word[0].length);
      const pos=[...r.getClientRects()];if(pos.length!==1||Math.abs(pos[0].y-box.y)>1)return;
      offsets.push(word.index);origins.push((pos[0].x-box.x)*k);
    }
    const rule=group.querySelector('[data-cv-accent="section"]')?.getBoundingClientRect(),end=group.getBoundingClientRect().right;
    return {text,caps:style.textTransform==="uppercase",bold:Number(style.fontWeight)>=600,italic:style.fontStyle!=="normal",
      sizePt:parseFloat(style.fontSize)*k,trackingPt:(parseFloat(style.letterSpacing)||0)*k,
      wordOffsets:offsets,originsPt:origins,widthPt:box.width*k,
      roomPt:(Math.min(end,rule?.width>0?rule.x:end)-box.x)*k,
      ...(rule?.width>0?{ruleStartPt:(rule.x-box.x)*k,ruleWidthPt:rule.width*k}:{})};
  }finally{frame.remove();}
}

// Header text remains a native Word story, not a raster image. Measure the
// actual page-relative boxes for explicitly configured contact headers.
export async function measureContactHeaders(preview) {
  const selected=[...preview.querySelectorAll('[data-document="cv"],[data-document="letter"]')];
  if(!selected.length)return {};
  const frame=createA4MeasureFrame();frame.append(...selected.map(page=>page.cloneNode(true)));document.body.append(frame);
  try{
    await settleA4Frame(frame);const result={};
    // A Classic CV may naturally continue inside a dated rubric. Carry its
    // exact first row identity, not OCR, screenshots, or a guessed page count.
    const cvPages=[...frame.children].filter(page=>page.dataset.document==="cv");
    const hasHalf=cvPages.some(p=>p.dataset.cvVariant||p.querySelector("[data-cv-half-row],[data-cv-free-section],[data-cv-person-flow]"));
    // Explicit rubric rules are measured in the actual A4 DOM. The semantic
    // heading stays editable; only the non-text stroke becomes a native shape.
    result.cvRubricRules=cvPages.flatMap(page=>{
      const b=page.getBoundingClientRect(),k=210/b.width;
      return [...page.querySelectorAll(hasHalf?'[data-cv-section] .paper-label':'[data-cv-explicit-heading]')].flatMap(heading=>{
        const group=heading.closest('[data-cv-section]'),line=heading.closest('[data-cv-rubric-row]')?.querySelector('[data-cv-accent="section"]');
        if(!group)return [];
        const h=heading.getBoundingClientRect(),r=line?.getBoundingClientRect(),c=line&&getComputedStyle(line),t=getComputedStyle(heading);
        const range=document.createRange();range.selectNodeContents(heading);
        const ink=[...range.getClientRects()],lines=new Set(ink.map(v=>Math.round(v.y))).size;
        const visibleRule=lines===1&&r&&r.width*k>=.5;
        // Georgia is sometimes absent from the browser device. If the actual
        // CSS fallback is Times New Roman, carry that font to Word rather
        // than allowing a different, wider native substitute under the rule.
        let fontFallback;
        if(/^["']?Georgia["']?,/i.test(t.fontFamily)){
          const c=document.createElement("canvas").getContext("2d");
          if(c){
            const sample="Praktika & Schnuppertage MWQ",measure=font=>{c.font=`${t.fontStyle} ${t.fontWeight} ${t.fontSize} ${font}`;return c.measureText(sample).width;};
            if(Math.abs(measure("Georgia, monospace")-measure("monospace"))<.02&&
              Math.abs(measure(t.fontFamily)-measure('"Times New Roman", serif'))<.02)fontFallback="Times New Roman";
          }
        }
        return [{key:group.dataset.cvSection,text:heading.textContent,x:visibleRule?(r.x-h.x)*k:0,y:visibleRule?(r.y-h.y)*k:0,
          width:visibleRule?r.width*k:0,height:visibleRule?r.height*k:0,opacity:visibleRule?Number(c.opacity):0,color:visibleRule?c.backgroundColor:t.color,
          pt:parseFloat(t.fontSize)*k*72/25.4,boxHeightPt:h.height*k*72/25.4/Math.max(1,lines),trackingPt:(parseFloat(t.letterSpacing)||0)*k*72/25.4,
          bold:Number(t.fontWeight)>=600,caps:t.textTransform==="uppercase",fontFallback}];
      });
    });
    const photo=cvPages[0]?.querySelector('img[alt="Bewerbungsfoto"]')?.parentElement;
    if(photo){const page=cvPages[0].getBoundingClientRect(),r=photo.getBoundingClientRect(),k=210/page.width;
      result.cvPhoto={x:(r.x-page.x)*k,y:(r.y-page.y)*k,w:r.width*k,h:r.height*k};}
    const opening=[...frame.children].find(page=>page.dataset.document==="letter");
    if(opening){const page=opening.getBoundingClientRect(),k=210/page.width;
      result.letterImages=[...opening.querySelectorAll('[data-letter-flow-image]')].map(img=>{
        const r=img.getBoundingClientRect();return {id:img.dataset.letterFlowImage,x:(r.x-page.x)*k,y:(r.y-page.y)*k,w:r.width*k,h:r.height*k};
      });}
    result.cvSharedPersonalRows=cvPages.flatMap(page=>{
      const b=page.getBoundingClientRect(),k=210/b.width;
      return [...page.querySelectorAll("[data-cv-personal-track-row]")].map((row,i,rows)=>{
        const label=row.querySelector("[data-cv-shared-personal-label]"),value=row.querySelector("[data-cv-shared-personal-value]");
        const r=row.getBoundingClientRect(),l=label.getBoundingClientRect(),v=value.getBoundingClientRect(),lc=getComputedStyle(label),vc=getComputedStyle(value),next=rows[i+1]?.getBoundingClientRect();
        const valueInset=(parseFloat(vc.paddingLeft)||0)*k;
        return {id:row.dataset.cvPersonalTrackRow,aligned:row.dataset.cvPersonalTrackMode!=="inline",stacked:row.dataset.cvPersonalTrackMode==="stacked",label:label.textContent.trim(),value:value.textContent,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k,track:(v.x-r.x)*k+valueInset,labelX:(l.x-b.x)*k,valueX:(v.x-b.x)*k+valueInset,labelY:(l.y-b.y)*k,valueY:(v.y-b.y)*k,labelH:l.height*k,valueH:v.height*k,
          labelPt:parseFloat(lc.fontSize)*k*72/25.4,valuePt:parseFloat(vc.fontSize)*k*72/25.4,labelLh:parseFloat(lc.lineHeight)*k*72/25.4,valueLh:parseFloat(vc.lineHeight)*k*72/25.4,
          labelBold:Number(lc.fontWeight)>=600,valueBold:Number(vc.fontWeight)>=600,labelItalic:lc.fontStyle!=="normal",valueItalic:vc.fontStyle!=="normal",labelColor:lc.color,valueColor:vc.color,pitch:next?(next.y-r.y)*k:r.height*k};
      });
    });
    result.cvFlow=cvPages.map(page=>{
      const b=page.getBoundingClientRect(),k=210/b.width;
      const measureRubric=(group,el)=>{
            const box=(group.parentElement?.matches("[data-cv-free-section]")?group.parentElement:group).getBoundingClientRect(),pair=group.closest("[data-cv-half-row]"),rows=[...group.querySelectorAll(":scope > .paper-row")];
            const fields=row=>[...row.querySelectorAll("[data-dossier-field-id]")].filter(e=>e.textContent.trim()).map(e=>{
              const c=getComputedStyle(e),f=e.getBoundingClientRect(),text=e.textContent;
              // Capture line starts at real text-node offsets, without altering source data.
              const starts=[],widths=[];let previousY=null,offset=0;const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
              while(walker.nextNode()){
                const node=walker.currentNode;
                for(let i=0;i<node.length;i++){
                  const range=document.createRange();range.setStart(node,i);range.setEnd(node,i+1);const a=range.getBoundingClientRect();
                  if(a.width>0){if(previousY===null||Math.abs(a.y-previousY)>1){starts.push(offset+i);widths.push(a.width*k);previousY=a.y;}else widths[widths.length-1]+=a.width*k;}
                }offset+=node.length;
              }
              return {id:e.dataset.dossierFieldId,text,x:(f.x-b.x)*k,y:(f.y-b.y)*k,w:f.width*k,h:f.height*k,pt:parseFloat(c.fontSize)*k*72/25.4,
                lh:parseFloat(c.lineHeight)*k*72/25.4,starts,widths};
            });
            const heading=group.querySelector(":scope > :is(.paper-label,[data-cv-rubric-row])");
            const headingLead=heading?(heading.getBoundingClientRect().y-box.y)*k:undefined;
            const person=group.dataset.cvPersonFlow==="true",photo=person?group.querySelector(".cv-authored-photo")?.getBoundingClientRect():null;
            return {key:group.dataset.cvSection,headingLead,half:!!pair,masonry:!!pair?.dataset.cvMasonry,lane:pair?Number(group.parentElement?.dataset.cvMasonryLane??group.style.gridColumn):undefined,pair:pair?[...el.children].indexOf(pair):undefined,
              ...(person?{fields:measureSidebar(group,true),...(photo?{photo:{x:(photo.x-b.x)*k,y:(photo.y-b.y)*k,w:photo.width*k,h:photo.height*k}}:{})}:{}),
              x:(box.x-b.x)*k,y:(box.y-b.y)*k,w:box.width*k,h:box.height*k,
              rows:rows.map((row,i)=>{const v=row.getBoundingClientRect(),next=rows[i+1]?.getBoundingClientRect();
                return {index:row.dataset.cvReferenceGrid!==undefined&&group.parentElement?.matches("[data-cv-free-section]")?i:Number(row.dataset.cvRowIndex),title:row.querySelector('[data-cv-entry="title"]')?.textContent??row.textContent??"",
                  x:(v.x-b.x)*k,y:(v.y-b.y)*k,w:v.width*k,h:v.height*k,pitch:next?(next.y-v.y)*k:(v.height+(parseFloat(getComputedStyle(row).marginBottom)||0))*k,fields:hasHalf?fields(row):undefined};})};
      };
      const read=el=>{
        if(!el)return null;
        const r=el.getBoundingClientRect(),c=getComputedStyle(el),left=(r.x-b.x)*k;
        return {left,right:210-left-r.width*k,top:(r.y-b.y+parseFloat(c.paddingTop))*k,bottom:parseFloat(c.paddingBottom)*k,
          rubrics:[...el.querySelectorAll(":scope > [data-cv-section], :scope > [data-cv-half-row] > [data-cv-section], :scope > [data-cv-half-row] > [data-cv-masonry-lane] > [data-cv-section]")].map(group=>measureRubric(group,el))};
      };
      const measureSidebar=(story,person=false)=>story?[...story.querySelectorAll(person?"[data-dossier-field-id],[data-cv-personal-label]":"[data-dossier-field-id]")].filter(e=>e.textContent.trim()&&(!person||!e.parentElement?.closest("[data-dossier-field-id]"))).map(e=>{
        const r=e.getBoundingClientRect(),c=getComputedStyle(e);
        const range=document.createRange();range.selectNodeContents(e);
        const ink=range.getClientRects()[0];
        const starts=[],widths=[];let offset=0,previous=null;const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
        while(walker.nextNode()){const n=walker.currentNode;for(let i=0;i<n.length;i++){range.setStart(n,i);range.setEnd(n,i+1);const a=range.getBoundingClientRect();if(a.width>0){if(previous===null||Math.abs(a.y-previous)>1){starts.push(offset+i);widths.push(a.width*k);previous=a.y;}else widths[widths.length-1]+=a.width*k;}}offset+=n.length;}
        return {id:e.dataset.dossierFieldId??e.dataset.cvPersonalLabel+".label",text:e.textContent,x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k,
          pt:parseFloat(c.fontSize)*k*72/25.4,lh:parseFloat(c.lineHeight)*k*72/25.4,
          bold:Number(c.fontWeight)>=600,italic:c.fontStyle==="italic"||c.fontStyle==="oblique",color:c.color,caps:c.textTransform==="uppercase",
          trackingPt:(parseFloat(c.letterSpacing)||0)*k*72/25.4,starts,widths,inkX:ink?(ink.x-b.x)*k:undefined,bullet:!!e.closest(".cv-authored-bullet"),align:c.textAlign};
      }):[];
      const header=page.querySelector('[data-cv-story="main"] > header');
      const id=header?.getBoundingClientRect();
      const headerStyle=header&&getComputedStyle(header);
      // Measure only explicitly rendered nonsemantic legacy decoration.
      const art=[];
      if(page.dataset.cvVariant==="timeline"){
        const story=page.querySelector('[data-cv-story="main"]');
        for(const el of [story,...story.querySelectorAll("[data-cv-section], [data-cv-section] > .paper-row")]){
          const d=getComputedStyle(el,"::before"),v=el.getBoundingClientRect();
          if(d.display==="none"||d.content==="none"||d.content==="normal")continue;
          const width=parseFloat(d.width),top=parseFloat(d.top),left=parseFloat(d.left);
          const height=parseFloat(d.height)||v.height-top-parseFloat(d.bottom);
          if([width,height,top,left].every(Number.isFinite)&&width>0&&height>0)
            art.push({kind:el===story?"axis":el.matches("[data-cv-section]")?"heading":"entry",
              x:(v.x-b.x+left)*k,y:(v.y-b.y+top)*k,w:width*k,h:height*k,color:getComputedStyle(el).color,border:parseFloat(d.borderLeftWidth)*k||0});
        }
      }
      if(page.dataset.cvVariant==="editorial"&&header&&headerStyle&&parseFloat(headerStyle.borderBottomWidth)>0){
        const v=header.getBoundingClientRect(),h=parseFloat(headerStyle.borderBottomWidth)*k;
        art.push({kind:"header",x:(v.x-b.x)*k,y:(v.bottom-b.y)*k-h,w:v.width*k,h,color:headerStyle.color,border:0});
      }
      const trailing=headerStyle?(parseFloat(headerStyle.paddingBottom)+parseFloat(headerStyle.borderBottomWidth))*k:0;
      return {footerText:page.querySelector(".letter-authored-footer")?.textContent?.trim()??"",art:art.length?art:undefined,sidebarFields:page.dataset.cvSide?measureSidebar(page.querySelector('[data-cv-story="side"]')):undefined,mainFields:page.dataset.cvSide||page.dataset.cvVariant?measureSidebar(page.querySelector('[data-cv-story="main"]')):undefined,identity:id?{x:(id.x-b.x)*k,y:(id.y-b.y)*k,w:id.width*k,h:id.height*k,trailing}:undefined,main:read(page.querySelector('[data-cv-story="main"]')),side:read(page.querySelector('[data-cv-story="side"]')),free:[...page.querySelectorAll(':scope > [data-cv-free-section] > [data-cv-section]')].map(group=>{const person=group.dataset.cvSection==="person",picture=person?group.querySelector(".cv-authored-photo"):null,r=picture?.getBoundingClientRect();
        return {...measureRubric(group,page),fields:measureSidebar(group,person),...(r?{photo:{x:(r.x-b.x)*k,y:(r.y-b.y)*k,w:r.width*k,h:r.height*k}}:{})};})};
    });
    if(cvPages.length===1&&cvPages[0].dataset.template==="citrus"&&cvPages[0].dataset.cvLayout==="classic"){
      const page=cvPages[0],bounds=page.getBoundingClientRect(),k=210/bounds.width;
      const story=page.querySelector('[data-cv-story="main"]');
      if(story){
        const fields=[...story.querySelectorAll("[data-dossier-field-id]")].filter(e=>e.textContent.trim()).map(e=>{
          const r=e.getBoundingClientRect(),c=getComputedStyle(e),row=e.closest(".paper-row"),head=e.closest("[data-cv-rubric-row]");
          const range=document.createRange();range.selectNodeContents(e);
          const lines=new Set([...range.getClientRects()].map(r=>Math.round(r.y))).size;
          const margin=(el,key)=>el?(parseFloat(getComputedStyle(el)[key])||0)*k:0;
          const peers=row?[...row.querySelectorAll("[data-dossier-field-id]")].filter(el=>el.textContent.trim()):[];
          const next=peers.slice(peers.indexOf(e)+1).find(el=>el.getBoundingClientRect().y>r.y+1);
          const after=next?Math.max(0,(next.getBoundingClientRect().y-r.bottom)*k):
            row&&peers.at(-1)===e?margin(row,"marginBottom"):head?margin(head,"marginBottom"):margin(e,"marginBottom");
          return {id:e.dataset.dossierFieldId,text:e.textContent,x:(r.x-bounds.x)*k,y:(r.y-bounds.y)*k,w:r.width*k,h:r.height*k,
            pt:parseFloat(c.fontSize)*k*72/25.4,lh:parseFloat(c.lineHeight)*k*72/25.4,
            bold:Number(c.fontWeight)>=600,italic:c.fontStyle==="italic"||c.fontStyle==="oblique",underline:c.textDecorationLine.includes("underline"),color:c.color,caps:c.textTransform==="uppercase",trackingPt:(parseFloat(c.letterSpacing)||0)*k*72/25.4,
            before:head?margin(head,"marginTop"):0,after,lines};
        });
        result.cvCitrusFields=fields;
      }
    }
    if(cvPages.length===2&&cvPages.every(page=>page.dataset.cvLayout==="classic")){
      const story=cvPages[1].querySelector(':scope > [data-cv-story="main"]'),group=story?.firstElementChild;
      const key=group?.dataset.cvSection,row=group?.querySelector(':scope > .paper-row');
      const heading=group?.querySelector(".paper-label");
      if(key&&row&&heading&&heading.textContent.trim()&&!cvPages[0].querySelector('[data-cv-section="'+CSS.escape(key)+'"]'))
        result.cvSeam={key,index:0,titles:[],whole:true,heading:heading.textContent};
      else if(key&&row&&["schule","erfahrung"].includes(key)&&row.dataset.cvRowIndex!=null){
        const rows=cvPages.flatMap(p=>[...p.querySelectorAll('[data-cv-section="'+key+'"] > .paper-row')]);
        const titles=rows.map(r=>r.querySelector('[data-cv-entry="title"]')?.textContent??"");
        const index=Number(row.dataset.cvRowIndex);
        if(Number.isInteger(index)&&index>0&&index<rows.length&&rows.every((r,i)=>Number(r.dataset.cvRowIndex)===i)&&titles.every(Boolean))
          result.cvSeam={key,index,titles};
      }
    }
    if(cvPages.length===2&&cvPages.every(page=>page.querySelector('[data-cv-story="side"]'))){
      const mains=cvPages.map(page=>page.querySelector('[data-cv-story="main"]'));const last=mains[0]?.lastElementChild,first=mains[1]?.firstElementChild;
      const key=last?.dataset.cvSection,row=last?.querySelector(':scope > .paper-row:last-child'),next=first?.querySelector(':scope > .paper-row');
      if(key&&key===first?.dataset.cvSection&&["schule","erfahrung"].includes(key)&&row&&next&&Number(next.dataset.cvRowIndex)===Number(row.dataset.cvRowIndex)+1){
        const physical=(p,el)=>{const b=p.getBoundingClientRect();return (el.getBoundingClientRect().bottom-b.y)*210/b.width;};
        const maxEnd=Math.max(...[...mains[1]?.children??[],...cvPages[1].querySelector('[data-cv-story="side"]')?.children??[]].map(el=>physical(cvPages[1],el)));
        result.sidebarSeam={key,lastRow:Number(row.dataset.cvRowIndex),lastEnd:physical(cvPages[0],row),nextEnd:maxEnd};
      }
    }
    for(const page of frame.children){
      const part=page.dataset.document;if(!["cv","letter"].includes(part))continue;
      const bounds=page.getBoundingClientRect(),scale=210/bounds.width;
      const el=page.querySelector('.letter-authored-header [data-letter-block="header"]');
      if(!result[part])result[part]=[];
      if(!el){result[part].push(null);continue;}
      const box=el.getBoundingClientRect(),css=getComputedStyle(el);
      result[part].push({x:(box.x-bounds.x)*scale,y:(box.y-bounds.y)*scale,w:box.width*scale,h:box.height*scale,
        fontSizePt:parseFloat(css.fontSize)*scale*72/25.4,lineHeightPt:parseFloat(css.lineHeight)*scale*72/25.4,
        text:el.textContent??"",rows:[...el.children].map(row=>row.textContent??"")});
    }
    return result;
  }finally{frame.remove();}
}


// Actual editable footer fields and their painted surface at physical A4 size.
export async function measureDossierFooters(preview) {
  const selected=[...preview.querySelectorAll('[data-document="cv"],[data-document="letter"]')];
  if(!selected.length)return {};
  const frame=createA4MeasureFrame();frame.append(...selected.map(page=>page.cloneNode(true)));document.body.append(frame);
  try {
    await settleA4Frame(frame);const result={headers:{cv:[],letter:[]}};
    for(const page of frame.children){
      const part=page.dataset.document,bounds=page.getBoundingClientRect(),scale=210/bounds.width;
      const physical=rect=>({x:(rect.x-bounds.x)*scale,y:(rect.y-bounds.y)*scale,w:rect.width*scale,h:rect.height*scale});
      const measure=e=>{
        const range=document.createRange();range.selectNodeContents(e);const text=physical(range.getBoundingClientRect()),box=physical(e.getBoundingClientRect()),style=getComputedStyle(e);
        const styleOf=s=>({sizePt:parseFloat(s.fontSize)*scale*72/25.4,lineHeightPt:(parseFloat(s.lineHeight)||parseFloat(s.fontSize)*1.15)*scale*72/25.4,font:s.fontFamily,color:s.color,bold:Number(s.fontWeight)>=600,italic:s.fontStyle==="italic"||s.fontStyle==="oblique",underline:s.textDecorationLine.includes("underline")});
        const segments=e.querySelector("[data-dossier-field-id]")?[...e.childNodes].map(n=>({text:n.textContent,fieldId:n.nodeType===Node.ELEMENT_NODE?n.dataset.dossierFieldId:undefined,style:styleOf(n.nodeType===Node.ELEMENT_NODE?getComputedStyle(n):style)})):undefined;
        return {...text,width:Math.max(text.w,box.w),text:e.textContent,fieldId:e.dataset.dossierFieldId,segments,clipped:style.textOverflow==="ellipsis"&&e.scrollWidth>e.clientWidth+1,style:styleOf(style)};
      };
      const edge=el=>{const mark=el?.querySelector("[data-chrome-edge]");return mark?{...physical(mark.getBoundingClientRect()),color:getComputedStyle(mark).backgroundColor}:undefined;};
      const header=page.querySelector(".letter-authored-header");
      if(header){
        const css=getComputedStyle(header),measured=header.dataset.measuredHeader==="true";
        const contact=header.querySelector('[data-letter-block="header"]');
        const leaves=measured?[...contact?.querySelectorAll("*")??[]].filter(e=>!e.childElementCount&&e.textContent.trim()):[];
        const fields=[...header.querySelectorAll("[data-header-field]"),...leaves].map(measure);
        result.headers[part].push({box:physical(header.getBoundingClientRect()),mode:"header",background:css.backgroundColor,gradient:css.backgroundImage,measured,fields,edge:edge(header,"borderBottom")});
      }else result.headers[part].push(null);
      const footer=page.querySelector(".letter-authored-footer"),region=page.querySelector('[data-letter-region="text"]')??page.querySelector('[data-cv-story="main"]');
      if(!result[part])result[part]=[];
      const bodyBottomMm=region?parseFloat(getComputedStyle(region)[part==="letter"?"marginBottom":"paddingBottom"])*scale:undefined;
      if(!footer){result[part].push({box:{x:0,y:297,w:210,h:0},mode:"none",background:"rgba(0, 0, 0, 0)",gradient:"none",fields:[],bodyBottomMm});continue;}
      const css=getComputedStyle(footer);
      const fields=[...footer.querySelectorAll("[data-footer-field]")].filter(e=>e.textContent.trim()).map(measure);
      result[part].push({box:physical(footer.getBoundingClientRect()),mode:footer.dataset.footerMode,background:css.backgroundColor,gradient:css.backgroundImage,fields,
        edge:edge(footer,"borderTop"),bodyBottomMm});
    }
    return result;
  }finally{frame.remove();}
}
