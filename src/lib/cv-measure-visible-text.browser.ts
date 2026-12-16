/** Locate the first rendered baseline of plain fields, excluding controls and
 * rich or fragmented text. The temporary inline marker is removed before the
 * download; reject it as evidence if inserting it moves any text rectangle. */
export function measureVisibleCvText(sheets: Element[], measureWrappedName = false) {
  return sheets.map((sheet) => {
    const page = sheet.getBoundingClientRect();
    const fields = [];
    for (const node of sheet.querySelectorAll<HTMLElement>("[data-dossier-field-id]")) {
      const id = node.dataset.dossierFieldId;
      if (
        !id?.startsWith("cv.") ||
        !node.textContent?.trim() ||
        node.childNodes.length !== 1 ||
        node.firstChild?.nodeType !== Node.TEXT_NODE
      )
        continue;
      const range = document.createRange();
      range.selectNode(node.firstChild);
      const rects = () => [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
      const before = rects();
      if (!before.length || before.some((r) => r.top < page.top - 1 || r.bottom > page.bottom + 1))
        continue;
      const text = node.innerText.trim();
      const style = getComputedStyle(node);
      const leadingPx = parseFloat(style.lineHeight);
      const sizePx = parseFloat(style.fontSize);
      const box = node.getBoundingClientRect();
      const marker = document.createElement("span");
      marker.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
      marker.setAttribute("aria-hidden", "true");
      let baseline: number;
      let placed: DOMRect[];
      try {
        node.prepend(marker);
        baseline = marker.getBoundingClientRect().bottom;
        placed = rects();
      } finally {
        marker.remove();
      }
      if (
        before.length !== placed.length ||
        before.some(
          (r, i) => Math.abs(r.top - placed[i].top) + Math.abs(r.left - placed[i].left) > 0.1,
        )
      )
        continue;
      const yPt = (view: number) => ((view - page.top) / page.height) * ((297 * 72) / 25.4);
      const xPt = (view: number) => ((view - page.left) / page.width) * ((210 * 72) / 25.4);
      const finalCharacter = document.createRange();
      const plain = node.firstChild as Text;
      const finalOffset = plain.length - (plain.data.length - plain.data.trimEnd().length) - 1;
      const toLastOriginPt = finalOffset >= 0 ? (() => {
        finalCharacter.setStart(plain, finalOffset);
        finalCharacter.setEnd(plain, finalOffset + 1);
        const last = finalCharacter.getBoundingClientRect();
        return before.length === 1 ? xPt(last.left) - xPt(before[0].left) : undefined;
      })() : undefined;
      let firstLineWords: number | undefined;
      const schoolProse = /^cv[.]entry[.]schule:[^.]+[.]description$/.test(id);
      const plainWordsAreStable = id === "cv.section.hobbys.heading"
        // CSS uppercases this label; Range offsets still address the plain node.
        ? plain.data.trim() === plain.data
        : plain.data === text && (schoolProse || /^cv\.entry\.erfahrung:[^.]+\.title$/.test(id));
      if (before.length === 2 && plainWordsAreStable && plain.length <= (schoolProse ? 180 : 84)) {
        const words = [...plain.data.matchAll(/\S+/g)], positions = words.map(word => {
          const r=document.createRange();
          r.setStart(plain,word.index!); r.setEnd(plain,word.index!+word[0].length);
          const paints=[...r.getClientRects()].filter(x=>x.width>0);
          if(paints.length!==1) return -1;
          return before.findIndex(line=>Math.abs(line.top-paints[0].top)<.4);
        });
        const split=positions.indexOf(1);
        if(split>0 && positions.slice(0,split).every(k=>k===0) &&
            positions.slice(split).every(k=>k===1)) firstLineWords=split;
      }
      const firstNameLineEnd = measureWrappedName &&
        id === "cv.person.name" && before.length === 2 && plain.data === text && text.length <= 65
        ? (() => {
          for (let i=1;i<plain.data.length;i++) {
            if (/\s/u.test(plain.data[i])) continue;
            const glyph=document.createRange();
            glyph.setStart(plain,i); glyph.setEnd(plain,i+1);
            const rect=glyph.getBoundingClientRect();
            if(rect.width>0 && Math.abs(rect.top-before[1].top) < .5) return i;
          }
        })() : undefined;
      const referenceWordStarts =
        before.length === 1 && plain.data === text && text.length <= 48 &&
        (/^cv[.]entry[.]referenzen:[^.]+[.]name$/.test(id) || id==="cv.person.name") &&
        (style.textAlign === "left" || (style.textAlign === "start" && style.direction === "ltr")) &&
        style.textTransform === "none"
          ? [...text.matchAll(/[^\s]+/gu)].slice(1).map(word => {
              const offset = word.index!;
              const measured = document.createRange();
              measured.setStart(plain, offset);
              measured.setEnd(plain, offset + 1);
              return {offset, advancePt: xPt(measured.getBoundingClientRect().left) - xPt(before[0].left)};
            }) : undefined;
      const rubricInk = id==="cv.section.erfahrung.heading" && before.length===1 &&
        ["none","uppercase"].includes(style.textTransform) && style.direction==="ltr" &&
        ["left","start"].includes(style.textAlign) && Number(style.fontWeight)>=600 &&
        plain.data===plain.data.trim() && !/ {2,}/u.test(plain.data) ? (() => {
        const displayed=style.textTransform==="uppercase"?plain.data.toLocaleUpperCase("de-CH"):plain.data;
        if(displayed.length!==plain.data.length)return;
        const wordOffset=plain.data.lastIndexOf(" ")+1;
        if(wordOffset<5)return;
        const range=document.createRange();range.setStart(plain,wordOffset);range.setEnd(plain,wordOffset+1);
        const q=range.getBoundingClientRect();
        if(!q.width||Math.abs(q.top-before[0].top)>.25)return;
        return {displayed,wordOffset,lastWordOriginPt:xPt(q.left)-xPt(before[0].left),
          widthPt:xPt(before[0].right)-xPt(before[0].left)};
      })():undefined;
      const rubric = id.startsWith("cv.section.") && id.endsWith(".heading")
        ? node.closest<HTMLElement>("[data-cv-section]:not([data-cv-user-section-margin='true'])") : null;
      const margin = rubric ? parseFloat(getComputedStyle(rubric).marginTop) : NaN;
      fields.push({
        ...(Number.isFinite(margin) ? { sectionMarginTopMm: margin * 25.4 / 96 } : {}),
        id,
        ...(referenceWordStarts?.length ? { referenceWordStarts } : {}),
        ...(rubricInk?{rubricInk}:{}),
        text,
        family: style.fontFamily,
        weight: style.fontWeight,
        color: style.color,
        sizePt: sizePx * ((210 * 72) / 25.4) / ((sheet as HTMLElement).offsetWidth || page.width),
        toLastOriginPt,
        firstLineWords,
        ...(schoolProse && firstLineWords ? {
          secondWidthPt: xPt(before[1].right)-xPt(before[1].left),
          authoredLanePt: xPt(box.right)-xPt(box.left),
        } : {}),
        firstWidthPt: xPt(before[0].right) - xPt(before[0].left),
        sizePx,
        leadingPx,
        xPt: xPt(before[0].left),
        baselinePt: yPt(baseline),
        firstTopPt: yPt(before[0].top),
        lastBottomPt: yPt(before.at(-1)!.bottom),
        boxTopPt: yPt(box.top),
        boxBottomPt: yPt(box.bottom),
        lines: before.length,
        ...(firstNameLineEnd !== undefined ? { firstNameLineEnd } : {}),
      });
    }
    return fields;
  });
}
