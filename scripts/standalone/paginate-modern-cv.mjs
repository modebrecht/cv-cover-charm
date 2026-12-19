const mm = value => `${value*100/210}cqw`;
const overflow = () => new Error("Ein Lebenslauf-Abschnitt passt nicht vollständig auf eine A4-Seite. Nutze «Drucken / als PDF speichern».");

// The rail and main content are independent stories, not stripes from one
// tall screenshot. Move each intact entry into the next page of its own story.
export function paginateModernCv(page, pageHeight, pageLimit) {
  const geometry = JSON.parse(page.dataset.cvContinuation);
  const stories = [...page.querySelectorAll(":scope > [data-cv-story]")];
  if (page.querySelector(":scope > .cv-authored-photo") || stories.length !== 2) throw overflow();
  const continuation = page.cloneNode(false);
  const rail = page.querySelector(".cv-authored-rail").cloneNode(false);
  Object.assign(rail.style, {
    left:mm(geometry.rail.leftMm), top:mm(geometry.rail.topMm),
    width:mm(geometry.rail.widthMm), bottom:mm(geometry.rail.bottomMm),
  });
  continuation.append(rail);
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
    if (index === pageLimit)
      throw new Error("Das Dokument überschreitet das Limit von fünf Seiten. Nutze «Drucken / als PDF speichern».");
    if (!pages[index]) {
      pages[index] = continuation.cloneNode(true);
      pages[index-1].after(pages[index]);
    }
    return pages[index];
  };
  const fits = story => story.getBoundingClientRect().height <= pageHeight;
  for (const original of stories) {
    const blocks = [...original.children];
    original.replaceChildren();
    let index = 0;
    let story = original;
    const moveToNext = () => {
      story = at(++index).querySelector(`[data-cv-story="${original.dataset.cvStory}"]`);
    };
    for (const block of blocks) {
      const rows = [...block.children].filter(node => node.classList.contains("paper-row"));
      if (!rows.length) {
        // The name, subtitle and in-flow portrait belong on the first page.
        story.append(block);
        if (!fits(story)) throw overflow();
        continue;
      }
      const heading = block.querySelector(":scope > .paper-label");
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
  return pages;
}
