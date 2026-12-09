import { expect, test } from "bun:test";
import { measuredOpeningReadingExpansionFactor as width } from "../../src/lib/docx-next/cv-native-baseline";

const prose="Ein Bewegungsangebot vorbereitet und die Gruppe beim Spielen begleitet.";
test("expands a one-line, underfilled native description only with two-face headroom",()=>{
  expect(width(prose,10.5,94,375.61,373.36,421)).toBe(104);
  expect(width(prose,10.5,94,375.61,373.36,390)).toBeUndefined();
});
test("preserves descriptions already occupying their authored space and unsupported settings",()=>{
  expect(width(prose,10.5,94,343,341,421)).toBeUndefined();
  expect(width(prose,12,94,375.61,373.36,421)).toBeUndefined();
  expect(width(prose,10.5,100,375.61,373.36,421)).toBeUndefined();
});
