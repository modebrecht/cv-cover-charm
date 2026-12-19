// A fixed synthetic sample, not a replacement for the 39-template matrix.
// Prefer short distinct snippets so matches do not depend on line wrapping.
export const MODERN_ANCHORS={
  cover:["Informatikerin EFZ","August 2028","Lea Müller","Dorfstrasse 12","Zeugnis"],
  letter:["Industriestrasse 8","15.11.2026","Guten Tag Herr Weber","Die Informatik begeistert mich","In der Schule arbeite ich","Freundliche Grüsse"],
  cv:["Geburtsdatum","Familie","Schulbildung","Sekundarschule","Primarschule Hubersdorf","Schnupperlehre Informatik",
    "Schnupperlehre Mediamatik","Muttersprache","Volleyball im Verein","Arbeitet gern im Team","Referenzen",
    "Klassenlehrer","079 555 12 34"],
};

function sheetSelectors(side) {
  return side==="main" ? {
    cover:'#root [data-dossier-document="cover"]',
    letter:'#root [data-letter-page]',
    cv:'#root [data-cv-page]',
  } : Object.fromEntries(Object.keys(MODERN_ANCHORS).map(kind=>[kind,`#preview [data-document="${kind}"]`]));
}

export async function screenshotModernWebSheets(page,side,prefix) {
  for (const [kind,selector] of Object.entries(sheetSelectors(side))) {
    const sheets=page.locator(selector);
    if (await sheets.count()!==1) throw new Error("Raster QA requires one Web sheet per document");
    await sheets.screenshot({path:`${prefix}-${kind}.png`,animations:"disabled",scale:"device"});
  }
}

export const CITRUS_ANCHORS={
  cover:["Citrus Titelblatt Test","Dorfstrasse 12","Motivationsschreiben","LM"],
  letter:["Industriestrasse 8","15.11.2026","Guten Tag Herr Weber","begeistert",
    "In der Schule arbeite ich","Freundliche Grüsse"],
  cv:["Citrus Lebenslauf Test","Lea Müller",...MODERN_ANCHORS.cv],
};

export async function captureModernWebAnchors(page,side,anchorList=MODERN_ANCHORS) {
  return page.evaluate(async({selectors,anchors})=>{
    await document.fonts.ready;
    const docs={};
    for (const [kind,keys] of Object.entries(anchors)) {
      const matches=Object.fromEntries(keys.map(key=>[key,[]]));
      const pages=[...document.querySelectorAll(selectors[kind])];
      if (!pages.length) throw new Error("Missing visible "+kind+" page");
      for (const [index,root] of pages.entries()) {
        const bounds=root.getBoundingClientRect();
        if (!bounds.width || !bounds.height) throw new Error("Invalid sheet geometry for "+kind);
        const scale=210/bounds.width;
        const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node=walker.currentNode, el=node.parentElement;
          if (!el || !el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) continue;
          const text=node.textContent.toLocaleLowerCase("de-CH");
          for (const key of keys) {
            const pattern=key.toLocaleLowerCase("de-CH");
            for (let at=text.indexOf(pattern);at>=0;at=text.indexOf(pattern,at+pattern.length)) {
              // Text boxes, not element boxes: leading padding is not an anchor.
              const range=document.createRange();
              range.setStart(node,at);
              range.setEnd(node,at+1);
              const rect=range.getBoundingClientRect();
              // The same name is also in the Citrus header and footer. Treat
              // only the main-text instance as the CV name checkpoint.
              if (kind==="cv" && anchors.cv.includes("Citrus Lebenslauf Test") &&
                  key==="Lea Müller" && ((rect.y-bounds.y)*scale<32 || (rect.y-bounds.y)*scale>120)) continue;
              if (!rect.width || !rect.height || rect.x<bounds.x-1 || rect.y<bounds.y-1 ||
                rect.x>=bounds.right || rect.y>=bounds.bottom) continue;
              range.setEnd(node,at+pattern.length);
              const [line,...rest]=[...range.getClientRects()];
              const box=line && !rest.length && line.width>0 && line.height>0
                ? [(line.left-bounds.left)*scale,(line.top-bounds.top)*scale,line.width*scale,line.height*scale]
                : null;
              matches[key].push({page:index+1,x:(rect.x-bounds.x)*scale,y:(rect.y-bounds.y)*scale,box});
            }
          }
        }
      }
      docs[kind]={pages:pages.length,matches};
    }
    return docs;
  },{selectors:sheetSelectors(side),anchors:anchorList});
}
