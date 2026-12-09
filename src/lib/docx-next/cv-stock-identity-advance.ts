import type { Paragraph } from "./model";
import { cvPinnedBoldWordAdvance } from "./cv-bold-advance";
import { cvPinnedRegularWordAdvance } from "./cv-regular-advance";

export const stockIdentityRole = /^cv\.entry\.(sprachen:[^.]+\.(name|level)|referenzen:[^.]+\.role)$/;
export type AuthoredRoleAdvance = Readonly<{
  text: string; lines: number; firstWidthPt?: number; laneWidthMm?: number;
}>;

/** Only adjust advance for the same already occupied editable single-line row. */
export function planStockIdentityAdvance(p: Paragraph, authored: AuthoredRoleAdvance) {
  const r=p.runs[0], s=r?.style, pct=s?.horizontalScalePct??100;
  if (!stockIdentityRole.test(p.id) || p.role!=="body" || p.align!=="left" ||
      !p.exactLineHeightPt || p.list || p.flowSurface || p.fieldControls || p.controlPlacement ||
      p.runs.length!==1 || !s || !r || !/^(Arial|Trebuchet MS)$/.test(s.font) ||
      s.italic || s.underline || s.allCaps || s.backgroundColor || s.trackingPt ||
      !Number.isInteger(pct) || pct<90 || pct>120 ||
      authored.lines!==1 || authored.text!==r.text || r.text.trim().length<7 ||
      /[\r\n\t]/u.test(r.text)) return;
  const width=authored.firstWidthPt, lane=authored.laneWidthMm;
  if (width===undefined || lane===undefined || !Number.isFinite(width) || !Number.isFinite(lane) ||
      width<22 || width>115 || lane<14 ||
      p.exactLineHeightPt<10 || p.exactLineHeightPt>18) return;
  const size=Math.round(s.sizePt*2)/2;
  if (!Number.isFinite(size) || size<8 || size>13) return;
  const advance=s.bold ? cvPinnedBoldWordAdvance(r.text,1) : cvPinnedRegularWordAdvance(r.text);
  if (!advance) return;
  const native=advance.map(e=>e.full*size*pct/100);
  if (native.some(x=>!Number.isFinite(x) || x<=0 || x>lane*72/25.4-.35)) return;
  const ratios=native.map(x=>width/x), low=Math.min(...ratios), high=Math.max(...ratios);
  if (high>=.965 || high<.79 || high-low>.16) return;
  const value=Math.max(88, Math.round(pct*Math.min(.98,Math.max(.92,high**.82))));
  return value < pct ? value : undefined;
}
