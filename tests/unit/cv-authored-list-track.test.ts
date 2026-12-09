import { expect, test } from "bun:test";
import { projectAuthoredListTracks } from "../../src/lib/docx-next/cv-authored-list-track";
import type { DossierDocModel, DocumentPart, Paragraph } from "../../src/lib/docx-next/model";
import { planNumbering } from "../../src/lib/docx-next/numbering";
import { paragraph } from "../../src/lib/docx-next/native-text";

const size = 10.5;
function fixture() {
  const texts = ["Jugendriege", "Gitarre im Musikverein", "Mithilfe beim Dorfturnier"];
  const rows: Paragraph[] = texts.map((text, idx) => ({
    kind: "paragraph", id: "cv.entry.hobbys:" + idx, role: "body", align: "left",
    beforeMm: 0, afterMm: .55, lineHeight: 1.35, exactLineHeightPt: 13.15,
    list: "bullet", listGroupId: "hobbies", keepNext: false, keepLines: false,
    runs: [{ id: "row-" + idx, text, style: {
      font: "Trebuchet MS", sizePt: size, color: "111111", bold: false, italic: false, underline: false,
    }}],
  }));
  const blank = { blocks: [], header: [], footer: [] };
  const cv = {
    ...blank, id: "cv", layout: { mode: "classic" }, page: {
      widthMm: 210, heightMm: 297, margins: { left:20, right:20, top:20, bottom:20 },
    }, blocks: [{ kind: "section", id: "cv.section.hobbys", width: "full", startPage: 1, blocks: rows }],
  } as DocumentPart;
  const other: Paragraph = { ...rows[0], id: "letter.bullet1", listGroupId: "letter-list" };
  const doc = { cv, cover: {...blank, id: "cover" }, letter: { ...blank, id: "letter", blocks: [other] } } as DossierDocModel;
  const proof = rows.map((r,i) => ({ id:r.id, text:r.runs[0].text,
    markPt:56.75, textPt:74.96, widthPt:[46.48,90.72,106.46][i], ascentPt:9.75 }));
  return { cv, doc, rows, proof };
}

test("exact authored tab and optical correction keep the list genuinely native", () => {
  const { cv, doc, rows, proof } = fixture();
  projectAuthoredListTracks(cv, proof);
  expect(rows[0].authoredListTabMm).toBeCloseTo(6.44, 2);
  expect(rows[0].runs[0].style.sizePt).toBe(size);
  expect(rows[0].runs[0].style.baselineLiftHalfPt).toBe(2);
  const plan = planNumbering(doc);
  expect(plan.xml).toContain('<w:tab w:val="num" w:pos="365"/>');
  expect(plan.xml).toContain('<w:tab w:val="num" w:pos="240"/>');
  expect(plan.ids.get(rows[0].id)).not.toBe(plan.ids.get("letter.bullet1"));
  const rendered = paragraph(rows[0], "", plan.ids.get(rows[0].id));
  expect(rendered).toContain("Jugendriege");
  expect(rendered.split('<w:position w:val="2"/>')).toHaveLength(2);
});

test("stale positions or incomplete groups leave the original numbering unchanged", () => {
  const f = fixture();
  f.proof[1].text += "!";
  projectAuthoredListTracks(f.cv, f.proof);
  expect(f.rows.every((p) => p.authoredListTabMm === undefined)).toBe(true);
  expect(planNumbering(f.doc).xml).not.toContain('w:pos="365"');
});
