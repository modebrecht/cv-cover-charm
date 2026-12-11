/** The letter's existing sender rail is independent from the CV person block. */
export const STUDIO_CONTACT_RAIL = { widthMm: 20, topMm: 24, heightMm: 24 } as const;
export const STUDIO_CV_CONTACT_RAIL = { widthMm: STUDIO_CONTACT_RAIL.widthMm, topMm: 36, heightMm: 25 } as const;
export type StudioCvContactRail = { topMm: number; heightMm: number };

function validRail(rail: StudioCvContactRail | undefined): rail is StudioCvContactRail {
  return !!rail && Number.isFinite(rail.topMm) && Number.isFinite(rail.heightMm) &&
    rail.topMm >= 0 && rail.heightMm > 0 && rail.topMm + rail.heightMm <= 180;
}

export function studioCvContactRail(rail: StudioCvContactRail | undefined) {
  return validRail(rail) ? rail : STUDIO_CV_CONTACT_RAIL;
}

/** Mark the visible person block, without painting alongside the document title. */
export function measureStudioCvContactRail(sheet: HTMLElement): StudioCvContactRail | undefined {
  const page = sheet.getBoundingClientRect();
  if (page.width <= 0) return;
  const scale = 210 / page.width;
  const bounds = (field: string) => {
    const node = sheet.querySelector<HTMLElement>(`[data-cv-main] [data-dossier-field-id="cv.person.${field}"]`);
    if (!node?.textContent?.trim() || !node.getClientRects().length) return;
    const text = sheet.ownerDocument.createRange();
    text.selectNodeContents(node);
    const box = text.getBoundingClientRect();
    return box.height > 0 ? box : undefined;
  };
  const name = bounds("name");
  if (!name) return;
  const date = bounds("geburtsdatum");
  const fallbackEnd = Math.max(name.bottom, ...["address", "place", "phone", "email"]
    .map((field) => bounds(field)?.bottom ?? name.bottom));
  const snap = (y: number) => Math.round((y - page.top) * scale * 2) / 2;
  const topMm = snap(name.top);
  const last = date?.bottom ?? fallbackEnd;
  const result = { topMm, heightMm: snap(last) - topMm };
  return validRail(result) ? result : undefined;
}
