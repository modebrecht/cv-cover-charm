import { expect, test } from "bun:test";
import type { DecorativeShape } from "../../src/lib/docx-next/model";
import { nativeA4ForestContinuationPaintPhase } from "../../src/lib/docx-next/page-artwork";

const phase = nativeA4ForestContinuationPaintPhase;
const part = {
  id: "cv", layout: { mode: "classic" },
  page: { widthMm: 210, heightMm: 297 },
  pagePaintCoverage: "native-grid",
  blocks: [{ kind: "page-break", id: "cv.classic.page.2", pageBreakBefore: true }],
} as Parameters<typeof phase>[0];
const make = (name: string, patch: Partial<DecorativeShape>): DecorativeShape => ({
  kind: "decorative-shape", id: "cv.compact.header." + name, semanticText: false,
  shape: "rect", xMm: 0, yMm: 0, widthMm: 210, heightMm: 4,
  fill: { color: "1F2937" }, opacity: 1, radiusMm: 0,
  stroke: { color: "000000", widthMm: 0 }, ...patch,
});
const canopy = make("canopy", { shape: "path", opacity: .24 });
const line = make("line", { xMm: 18, yMm: .8, widthMm: 34, heightMm: 1.2, opacity: .9 });
const edge = make("edge", { yMm: 3.65, heightMm: .35, opacity: .6 });
const layers = [canopy, line, edge];

test("only the stock Forest continuation strokes move; editable layout and original shapes stay as authored", () => {
  const selected = phase(part, layers, false);
  expect(selected).toEqual([canopy, {...line,yMm:1.05}, {...edge,yMm:3.9}]);
  expect(selected[0]).toBe(canopy);
  expect(line.yMm).toBe(.8);
  expect(edge.yMm).toBe(3.65);
  expect(phase(part, layers, true)).toBe(layers);
  expect(phase({ ...part, id: "letter" }, layers, false)).toBe(layers);
  expect(phase({ ...part, blocks: [] }, layers, false)).toBe(layers);
  const custom = [canopy, {...line, fill: {color:"AAF000"}}, edge];
  expect(phase(part, custom, false)).toBe(custom);
  const other = [line, edge];
  expect(phase(part, other, false)).toBe(other);
});
