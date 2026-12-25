import {standaloneClassicCv} from "./template-support.mjs";
const mm = value => `${value*100/210}cqw`;
export const hasExplicitCvPageBreak=page=>!!page.querySelector('[data-cv-start-page="2"],[data-cv-free-page="2"],[data-cv-photo-page]:not([data-cv-photo-page="1"])');
const overflow = () => new Error("Ein Lebenslauf-Abschnitt passt nicht vollständig auf eine A4-Seite. Kürze den Abschnitt oder passe seine Gestaltung an.");

// The rail and main content are independent stories, not stripes from one
// tall screenshot. Move each intact entry into the next page of its own story.
export function paginateModernCv(page, pageHeight) {
  const free=[...page.querySelectorAll(":scope > [data-cv-free-section]")];
  free.forEach(el=>el.remove());
  const geometry = JSON.parse(page.dataset.cvContinuation);
  const stories = [...page.querySelectorAll(":scope > [data-cv-story]")];
  const classic=standaloneClassicCv(page.dataset.template,page.dataset.cvLayout);
  // Keep a page-owned free portrait out of the text flow. A portrait on a
  // continuation stays on that physical page rather than jumping to page one.
  const laterPhoto=page.querySelector(':scope > [data-cv-photo-page]:not([data-cv-photo-page="1"])');
  if(laterPhoto)laterPhoto.remove();
  if (page.querySelector(":scope > .cv-authored-photo:not([data-cv-photo-free])") || stories.length !== (classic ? 1 : 2)) throw overflow();
  const continuation = page.cloneNode(false);
  const rail = page.querySelector(".cv-authored-rail")?.cloneNode(false);
  if (rail) Object.assign(rail.style, {
    left:mm(geometry.rail.leftMm), top:mm(geometry.rail.topMm),
    width:mm(geometry.rail.widthMm), bottom:mm(geometry.rail.bottomMm),
  });
  const ground=page.querySelector(":scope > [data-cv-portable-ground]");
  if(ground)continuation.append(ground.cloneNode(false));
  if (rail) continuation.append(rail);
  if (page.dataset.template === "citrus" && classic) {
    continuation.classList.add("paper-citrus-cv-next");
    continuation.append(page.querySelector(":scope > .citrus-cv-surface").cloneNode(false));
  }
  const chrome = page.querySelector(":scope > template[data-cv-continuation-chrome]");
  if (chrome) continuation.append(chrome.content.cloneNode(true));
  for (const story of stories) {
    const next = story.cloneNode(false);
    const side = story.dataset.cvStory === "side";
    const box = side ? geometry.sideText : geometry.mainText;
    Object.assign(next.style, {
      marginLeft:mm(box.leftMm), width:mm(box.widthMm), paddingTop:mm(box.topMm),
      paddingBottom:mm(side ? geometry.rail.padding.bottom : geometry.mainText.bottom),
    });
    continuation.append(next);
  }
  const pages = [page];
  const at = index => {
    if (!pages[index]) {
      pages[index] = continuation.cloneNode(true);
      pages[index-1].after(pages[index]);
    }
    return pages[index];
  };
  const fits = story => {
    // Main's Magazin measurement wrappers reserve 0.5 mm per semantic row;
    // this is measurement headroom, not a visible gap or a font reduction.
    const rows=page.dataset.cvVariant==="editorial"&&["forestFlow","monoLuxe","edge","edelDark","neon","diagonal","edel","gallery","horizon","orbit","pastell","serioes","studio2","sunrise","verlauf2","verlauf3","violetPulse","warm2","welle","aurora","blockig","brief","colorful","cove","freundlich","glow","human","klassisch","ledger","prism","ribbon","sonne","studio","terracotta","verlauf"].includes(page.dataset.template)
      ? story.querySelectorAll(":scope > header, :scope > [data-cv-section] > :is(.paper-row,.paper-label,[data-cv-rubric-row])").length : 0;
    return story.getBoundingClientRect().height+rows*.5*page.getBoundingClientRect().width/210 <= pageHeight;
  };
  for (const original of stories) {
    const blocks = [...original.children];
    original.replaceChildren();
    let index = 0;
    let story = original;
    const moveToNext = () => {
      story = at(++index).querySelector(`[data-cv-story="${original.dataset.cvStory}"]`);
    };
    for (const block of blocks) {
      if(block.dataset.cvStartPage==="2"&&index===0)moveToNext();
      if(block.dataset.cvMasonry==="true"){
        // Independent lanes retain ordered complete semantic sections and
        // continue each lane across pages without pulling an orphan heading.
        const lanes=[...block.children].map(lane=>({lane,groups:[...lane.children].map(group=>({group,
          rows:[...group.children].filter(x=>x.classList.contains("paper-row")),
          heading:group.querySelector(":scope > :is(.paper-label,[data-cv-rubric-row])"),offset:0})),index:0}));
        while(lanes.some(l=>l.index<l.groups.length)){
          const fragment=block.cloneNode(false);story.append(fragment);let moved=0;
          for(const lane of lanes){
            const column=lane.lane.cloneNode(false);fragment.append(column);
            while(lane.index<lane.groups.length){
              const entry=lane.groups[lane.index],group=entry.group.cloneNode(false);column.append(group);
              if(entry.offset===0&&entry.heading)group.append(entry.heading);
              let count=0;
              while(entry.offset<entry.rows.length){
                const row=entry.rows[entry.offset];group.append(row);
                if(!fits(story)){row.remove();break;}
                entry.offset++;count++;moved++;
              }
              if(!count)group.remove();
              if(entry.offset<entry.rows.length)break;
              lane.index++;
            }
          }
          if(!moved){fragment.remove();if(!story.children.length)throw overflow();}
          if(lanes.some(l=>l.index<l.groups.length))moveToNext();
        }
        continue;
      }
      if(block.dataset.cvHalfRow==="true"){
        // The two semantic cells advance independently across real A4
        // sheets; do not split a row or leave a heading without its entry.
        const lanes=[...block.children].map(group=>({group,rows:[...group.children].filter(x=>x.classList.contains("paper-row")),
          heading:group.querySelector(":scope > :is(.paper-label,[data-cv-rubric-row])"),offset:0}));
        while(lanes.some(l=>l.offset<l.rows.length)){
          const fragment=block.cloneNode(false);story.append(fragment);let moved=0;
          for(const lane of lanes){
            if(lane.offset>=lane.rows.length)continue;
            const group=lane.group.cloneNode(false);fragment.append(group);
            if(lane.offset===0&&lane.heading)group.append(lane.heading);
            let count=0;
            while(lane.offset<lane.rows.length){
              const row=lane.rows[lane.offset];group.append(row);
              if(!fits(story)){row.remove();break;}
              lane.offset++;count++;moved++;
            }
            if(!count)group.remove();
          }
          if(!moved){
            fragment.remove();
            if(!story.children.length)throw overflow();
          }
          if(lanes.some(l=>l.offset<l.rows.length))moveToNext();
        }
        continue;
      }
      const rows = [...block.children].filter(node => node.classList.contains("paper-row"));
      if (!rows.length) {
        // The name, subtitle and in-flow portrait belong on the first page.
        story.append(block);
        if (!fits(story)) throw overflow();
        continue;
      }
      const heading = block.querySelector(":scope > :is(.paper-label,[data-cv-rubric-row])");
      if(page.dataset.cvVariant==="editorial"&&["forestFlow","monoLuxe","edge","edelDark","diagonal","gallery","horizon","sunrise","verlauf2","verlauf3","violetPulse","blockig","brief","colorful","terracotta"].includes(page.dataset.template)&&
        ["hobbys","staerken"].includes(block.dataset.cvSection)&&rows.length<=3&&story.children.length){
        // Preserve short semantic list groups on the next physical page
        // when the Main editorial headroom would split them.
        story.append(block);
        if(fits(story))continue;
        block.remove();moveToNext();story.append(block);
        if(fits(story))continue;
        block.remove();
      }
      let group;
      for (const [i,row] of rows.entries()) {
        if (!group) {
          group = block.cloneNode(false);
          if (i === 0 && heading) group.append(heading);
          story.append(group);
        }
        group.append(row);
        if (fits(story)) continue;
        row.remove();
        // Move an orphan heading with its first entry, not onto its own page.
        if (!group.querySelector(".paper-row")) group.remove();
        const first = group.parentNode === null && !story.children.length;
        if (first && index > 0) throw overflow();
        moveToNext();
        group = block.cloneNode(false);
        if (i === 0 && heading) group.append(heading);
        group.append(row);
        story.append(group);
        if (!fits(story)) throw overflow();
      }
    }
  }
  for(const el of free)at(Number(el.dataset.cvFreePage??1)-1).append(el);
  if(laterPhoto){const target=pages[Number(laterPhoto.dataset.cvPhotoPage)-1];if(!target)throw Error("Die Fotoseite ist nicht mehr vorhanden. Setze die Fotoposition zurück.");target.append(laterPhoto);}
  layoutFreeRubrics(pages);
  return pages;
}


// Measure independent of phone width or transient preview scale. Export and Web
// use the same A4 frame and the same page break code.
export function createA4MeasureFrame() {
  const frame=document.createElement("div");
  frame.className="pdf-export-frame";
  frame.setAttribute("aria-hidden","true");
  frame.inert=true;
  return frame;
}

// Main's measured packing rule (src/lib/cv-flow-columns.ts): preserve
// source order within each column and prefer a better contiguous split.
export function measuredCvColumns(items,height) {
  const columns=[[],[]],weight=[0,0],sizes=items.map(item=>{
    const h=height(item);if(!Number.isFinite(h)||h<0)throw Error("Ungültige Rubrikenhöhe");
    return Math.max(1,h);
  });
  for(const [i,item] of items.entries()){
    const target=weight[0]<=weight[1]?0:1;columns[target].push(item);weight[target]+=sizes[i];
  }
  const total=weight[0]+weight[1],greedy=Math.max(...weight);let left=0,best=greedy,split=0;
  for(let i=1;i<items.length;i++){left+=sizes[i-1];const h=Math.max(left,total-left);if(h<best){best=h;split=i;}}
  return greedy-best>=.5?[items.slice(0,split),items.slice(split)]:columns;
}
function balanceMasonry(frame){
  for(const row of frame.querySelectorAll('[data-cv-masonry]:not([data-cv-masonry-balanced])')){
    const lanes=[...row.children],page=row.closest('[data-document="cv"]'),scale=210/page.getBoundingClientRect().width;
    if(lanes.length!==2||!Number.isFinite(scale))continue;
    const groups=lanes.flatMap(l=>[...l.children]).sort((a,b)=>Number(a.dataset.cvMasonryOrder)-Number(b.dataset.cvMasonryOrder));
    const columns=measuredCvColumns(groups,g=>g.getBoundingClientRect().height);
    columns.forEach((groups,i)=>lanes[i].replaceChildren(...groups));
    row.dataset.cvMasonryBalanced="true";
  }
}
// Main clamps the saved physical box within the actual page content region.
export function freeRubricBox(requested,box,ordinal=0,contentHeight=0){
  const number=(v,f)=>typeof v==="number"&&Number.isFinite(v)?v:f;
  const available=210-box.left-box.right;
  const widthMm=Math.max(20,Math.min(190,available,number(requested.widthMm,requested.width==="half"?Math.max(20,(available-6)/2):available)));
  const heightMm=Math.max(10,Math.min(277,number(requested.heightMm,0)),contentHeight);
  const minX=box.left,maxX=Math.max(minX,210-box.right-widthMm),minY=box.top,maxY=Math.max(minY,297-box.bottom-heightMm);
  return {x:Math.max(minX,Math.min(maxX,number(requested.x,minX))),y:Math.max(minY,Math.min(maxY,number(requested.y,minY+ordinal*18))),
    widthMm,heightMm,minX,maxX,minY,maxY,pageRight:210-box.right,pageBottom:297-box.bottom};
}
export function layoutFreeRubrics(pages){
  let ordinal=0;
  for(const page of pages){
    const b=page.getBoundingClientRect(),story=page.querySelector(':scope > [data-cv-story="main"]');
    if(!story||!b.width)continue;
    const r=story.getBoundingClientRect(),k=210/b.width,c=getComputedStyle(story),left=(r.left-b.left)*k;
    const box={left,right:210-left-r.width*k,top:(r.top-b.top+parseFloat(c.paddingTop))*k,bottom:parseFloat(c.paddingBottom)*k};
    for(const el of page.querySelectorAll(':scope > [data-cv-free-section]')){
      const requested=JSON.parse(el.dataset.cvFreeRequested),bounds=el.dataset.cvFreeBounds?JSON.parse(el.dataset.cvFreeBounds):box,first=freeRubricBox(requested,bounds,ordinal);
      el.style.width=mm(first.widthMm);el.style.minHeight="0";
      const height=el.firstElementChild.getBoundingClientRect().height*k;
      const actual=freeRubricBox(requested,bounds,ordinal++,height);
      Object.assign(el.style,{left:mm(actual.x),top:mm(actual.y),width:mm(actual.widthMm),minHeight:mm(actual.heightMm)});
      el.dataset.cvFreeBox=JSON.stringify(actual);
    }
  }
}
export async function settleA4Frame(frame) {
  await Promise.all([...frame.querySelectorAll("img")].map(image=>image.decode()));
  await document.fonts.ready;
  balanceMasonry(frame);
  layoutFreeRubrics([...frame.querySelectorAll(':scope > [data-document="cv"]')]);
  const width=Math.round(frame.getBoundingClientRect().width);
  return {width,a4Height:Math.ceil(width*297/210)};
}

// Match Main's measured name-to-last-contact rail. Use A4 coordinates so
// the decorative block is independent of phone/desktop preview scaling.
export function measureStudioCvRail(page) {
  if (page?.dataset.template!=="studio") return;
  const box=page.getBoundingClientRect();
  if (!(box.width>0)) return page.dataset.studioCvRail ? JSON.parse(page.dataset.studioCvRail) : undefined;
  const bound=node=>{
    if (!node?.textContent?.trim()) return;
    const range=document.createRange();
    range.selectNodeContents(node);
    const rect=range.getBoundingClientRect();
    if(rect.height>0) return rect;
  };
  const name=bound(page.querySelector(".citrus-cv-name"));
  if (!name) return;
  const contact=[...page.querySelectorAll(".brief-cv-contact .paper-line")].map(bound).filter(Boolean);
  const bottom=Math.max(name.bottom,...contact.map(rect=>rect.bottom));
  const snap=y=>Math.round((y-box.top)*210/box.width*2)/2;
  const topMm=snap(name.top),heightMm=snap(bottom)-topMm;
  if (topMm<0 || heightMm<=0 || topMm+heightMm>180) return;
  return {topMm,heightMm};
}
function positionStudioCvRail(page,rail) {
  const accent=page.querySelector("[data-studio-cv-accent]");
  if (accent && rail) {
    page.dataset.studioCvRail=JSON.stringify(rail);
    Object.assign(accent.style,{top:mm(rail.topMm),height:mm(rail.heightMm)});
  }
}

export async function paginateVisibleModernCv(cv) {
  const parent=cv.parentElement;
  if (!parent || !cv.dataset.cvContinuation) return;
  cv.dataset.cvPagination="pending";
  const frame=createA4MeasureFrame();
  const clone=cv.cloneNode(true);
  frame.append(clone);
  document.body.append(frame);
  try {
    const {a4Height}=await settleA4Frame(frame);
    if (!cv.isConnected || cv.parentElement!==parent) return;
    const studioRail=measureStudioCvRail(clone);
    positionStudioCvRail(clone,studioRail);
    positionStudioCvRail(cv,studioRail);
    if (Math.ceil(clone.getBoundingClientRect().height)<=a4Height && !hasExplicitCvPageBreak(clone)) {
      const ready=clone.querySelector("[data-cv-masonry],[data-cv-free-section]")?clone:cv;
      ready.dataset.cvPagination="ready";ready.dataset.cvPage="1";
      if(ready!==cv)cv.replaceWith(ready);
      return;
    }
    const pages=paginateModernCv(clone,a4Height);
    for (const [index,page] of pages.entries()) {
      page.dataset.cvPagination="ready";
      page.dataset.cvPage=String(index+1);
      page.setAttribute("aria-label",`Lebenslauf, Seite ${index+1} von ${pages.length}`);
    }
    cv.replaceWith(...pages);
  } catch (error) {
    if (cv.isConnected && cv.parentElement===parent) {
      cv.dataset.cvPagination="unpaged";
      throw error;
    }
  } finally {
    frame.remove();
  }
}

/** Physical opening for an explicitly assigned complete rubric on page two.
 * The same already-paginated authored sheet is used by the PDF renderer.
 * Do not treat natural overflow or partially continued rubrics as a new seam. */
export function measureExplicitCvContinuation(preview){
  const page=preview?.querySelector('[data-document="cv"][data-cv-page="2"]');
  if(!page||!standaloneClassicCv(page.dataset.template,page.dataset.cvLayout))return;
  const story=page.querySelector(':scope > [data-cv-story="main"]');
  const group=story?.firstElementChild;
  if(group?.dataset.cvStartPage!=="2"){
    // Page one already overflowed before the first explicitly assigned
    // rubric. In that case the user's requested minimum page is satisfied
    // by ordinary document flow; do not manufacture a third page in Word.
    if(preview.querySelector('[data-document="cv"] [data-cv-start-page="2"]'))return {natural:true};
    return;
  }
  const heading=group.querySelector(".paper-label");
  const paper=page.getBoundingClientRect();
  if(!heading||!paper.width)return;
  const range=document.createRange();range.selectNodeContents(heading);
  const ink=range.getBoundingClientRect();
  const factor=210/paper.width;
  if(!ink.height||!Number.isFinite(ink.y))return;
  return {key:group.dataset.cvSection,inkTopMm:(ink.y-paper.y)*factor};
}
