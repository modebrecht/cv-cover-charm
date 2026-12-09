import type {Paragraph} from "./model";

export const stockContactInkIds = [
  ["cv.person.address", "cv.person.place"],
  ["cv.person.phone", "cv.person.email"],
  ["cv.person.geburtsdatum.label", "cv.person.geburtsdatum"],
] as const;

export function isStableContactRun(p: Paragraph) {
  const s = p.runs[0]?.style;
  return (p.role === "body" || p.role === "contact") && p.align === "left" &&
    p.runs.length === 1 && p.exactLineHeightPt !== undefined &&
    p.exactLineHeightPt >= 12.1 && p.exactLineHeightPt <= 17.5 &&
    !p.flowSurface && !p.list && !p.fieldControls && !p.controlPlacement &&
    Number.isFinite(s.sizePt) && s.sizePt >= 8 && s.sizePt <= 12 &&
    p.exactLineHeightPt - s.sizePt >= 2.5 &&
    !s.bold && !s.italic && !s.allCaps && !s.trackingPt && !s.backgroundColor &&
    (s.horizontalScalePct === undefined || s.horizontalScalePct >= 92 && s.horizontalScalePct <= 100) &&
    /^(Arial|Trebuchet MS)$/.test(s.font) && !!p.runs[0].text.trim() &&
    !/[\t\r\n]/.test(p.runs[0].text);
}

export function validStockContactRowOptics(p: Paragraph) {
  const halfPoints = p.runs[0]?.style.baselineLiftHalfPt;
  return isStableContactRun(p) && p.stockContactRowOptics === true &&
    stockContactInkIds.some(pair => pair.some(id => id === p.id)) &&
    Number.isInteger(halfPoints) && halfPoints! >= 2 && halfPoints! <= 4;
}
