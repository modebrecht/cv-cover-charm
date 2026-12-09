/** Locate the first rendered baseline of plain fields, excluding controls and
 * rich or fragmented text. The temporary inline marker is removed before the
 * download; reject it as evidence if inserting it moves any text rectangle. */
export function measureVisibleCvText(sheets: Element[]) {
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
      const plainWordsAreStable = id === "cv.section.hobbys.heading"
        // CSS uppercases this label; Range offsets still address the plain node.
        ? plain.data.trim() === plain.data
        : plain.data === text && /^cv\.entry\.erfahrung:[^.]+\.title$/.test(id);
      if (before.length === 2 && plainWordsAreStable && plain.length <= 84) {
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
      fields.push({
        id,
        text,
        family: style.fontFamily,
        weight: style.fontWeight,
        color: style.color,
        sizePt: sizePx * ((210 * 72) / 25.4) / ((sheet as HTMLElement).offsetWidth || page.width),
        toLastOriginPt,
        firstLineWords,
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
      });
    }
    return fields;
  });
}
