import type { Paragraph } from "./model";
import { emu, xml } from "./xml";

/** A non-wrapping native rectangle anchored to its editable heading.
 * No text, bitmap, semantic control, or extra paragraph is created. */
export function measuredInlineRuleRun(heading: Paragraph, parentIndentMm: number, id: number) {
  const rule = heading.measuredInlineRule;
  if (!rule) throw Error("DOCX Next missing measured native rule");
  const cx = emu(rule.widthMm), cy = emu(rule.heightMm);
  const x = emu(parentIndentMm + (rule.stockLedgerSideBar ? 0 : (heading.indentMm ?? 0)) + rule.xMm);
  const y = emu(rule.yMm);
  const ns = "http://schemas.microsoft.com/office/word/2010/wordprocessingShape";
  const paint = `<a:solidFill><a:srgbClr val="${xml(rule.color)}"><a:alpha val="${Math.round(rule.opacity * 100000)}"/></a:srgbClr></a:solidFill>`;
  const geometry = `<a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>`;
  const shape = `<a:graphic><a:graphicData uri="${ns}"><wps:wsp xmlns:wps="${ns}"><wps:cNvSpPr/><wps:spPr>${geometry}${paint}<a:ln><a:noFill/></a:ln></wps:spPr><wps:bodyPr/></wps:wsp></a:graphicData></a:graphic>`;
  return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="${rule.standaloneExplicit ? 0 : 1}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="column"><wp:posOffset>${x}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="paragraph"><wp:posOffset>${y}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="${id}" name="${xml(heading.id + ".ink-rule")}"/><wp:cNvGraphicFramePr/>${shape}</wp:anchor></w:drawing></w:r>`;
}
