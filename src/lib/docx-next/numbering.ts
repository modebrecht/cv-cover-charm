import {measuredHobbyNumberingTrack,stockClassicBulletNumberingTrack} from "./cv-measured-hobby-numbering";
import { measuredStockContinuationNumberingTrack } from "./cv-continuation-list-indent";
import { continuationNumberingTrack } from "./cv-continuation-body-origin";
import { walkBlocks, type DossierDocModel, type Paragraph } from "./model";
import { DECL, W, twips } from "./xml";

const LIST_DEFINITIONS = {
  bullet: { abstractId: 0, format: "bullet", text: "•" },
  number: { abstractId: 1, format: "decimal", text: "%1." },
  dash: { abstractId: 2, format: "bullet", text: "–" },
  plus: { abstractId: 3, format: "bullet", text: "+" },
  dot: { abstractId: 4, format: "bullet", text: "·" },
} as const;

/** One central numbering plan: semantic groups own their counters before XML. */
export function planNumbering(model: DossierDocModel) {
  const groups = new Map<string, { id: number; kind: NonNullable<Paragraph["list"]>; tab: number; hanging?: number }>();
  const ids = new Map<string, number>();
  for (const part of [model.cover, model.letter, model.cv]) {
    for (const block of walkBlocks([
      ...part.blocks,
      ...part.header,
      ...(part.firstHeader ?? []),
      ...part.footer,
      ...(part.firstFooter ?? []),
    ])) {
      if (block.kind !== "paragraph" || !block.list) continue;
      if (!LIST_DEFINITIONS[block.list]) throw new Error(`DOCX Next invalid list ${block.id}`);
      if (!block.listGroupId?.trim())
        throw new Error(`DOCX Next missing semantic list group ${block.id}`);
      const key = `${part.id}:${block.listGroupId}`;
      const nativeTrack = part.id==="cv" ? (continuationNumberingTrack(block) ?? measuredStockContinuationNumberingTrack(block) ?? measuredHobbyNumberingTrack(block) ?? stockClassicBulletNumberingTrack(block)) : undefined;
      const tab = nativeTrack?.tab ?? (block.authoredListTabMm === undefined ? 240 : twips(block.authoredListTabMm));
      if (!groups.has(key)) groups.set(key, { id: groups.size + 1, kind: block.list, tab, hanging:nativeTrack?.hanging });
      const group = groups.get(key)!;
      if (group.kind !== block.list) throw new Error(`DOCX Next mixed list kinds in group ${key}`);
      if (group.tab !== tab || group.hanging!==nativeTrack?.hanging) throw new Error(`DOCX Next mixed authored list tabs in group ${key}`);
      ids.set(block.id, group.id);
    }
  }
  const variants = new Map<string, number>();
  const definition = ({ abstractId, format, text, tab, hanging }: {
    abstractId: number; format: string; text: string; tab: number; hanging?: number;
  }) =>
    `<w:abstractNum w:abstractNumId="${abstractId}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${format}"/>${hanging===undefined?"":'<w:suff w:val="tab"/>'}<w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:tabs><w:tab w:val="num" w:pos="${tab}"/></w:tabs><w:ind w:left="${tab}" w:hanging="${hanging??tab}"/></w:pPr></w:lvl></w:abstractNum>`;
  const stock = Object.values(LIST_DEFINITIONS);
  let abstracts = stock.map((d) => definition({ ...d, tab: 240 })).join("");
  const instances = [...groups.values()]
    .map(({ id, kind, tab, hanging }) => {
      const stockDef = LIST_DEFINITIONS[kind];
      let abstractId: number = stockDef.abstractId;
      if (tab !== 240 || hanging!==undefined) {
        const key = hanging===undefined ? `${kind}:${tab}` : `${kind}:${tab}:${hanging}`;
        const existing = variants.get(key);
        if (existing === undefined) {
          abstractId = stock.length + variants.size;
          variants.set(key, abstractId);
          abstracts += definition({ ...stockDef, abstractId, tab, hanging });
        } else abstractId = existing;
      }
      return `<w:num w:numId="${id}"><w:abstractNumId w:val="${abstractId}"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>`;
    })
    .join("");
  return { ids, xml: `${DECL}<w:numbering xmlns:w="${W}">${abstracts}${instances}</w:numbering>` };
}
