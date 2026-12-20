import {modernQaFixture} from "./modern-qa-fixture.mjs";

// Identical saved data for the untouched Main reference and static package.
export function citrusQaFixture({mixedOnly=false}={}) {
  const fixture=modernQaFixture();
  const mixed=structuredClone(fixture);
  mixed.cover.template='citrus';
  // Base Citrus QA measures stock geometry, not the source fixture's imported
  // hand-positioned Modern blocks. Legacy layout compatibility is tested separately.
  mixed.cover.layout={};
  mixed.cover.colors.citrus={primary:'#b94a60',secondary:'#efa63a',bg:'#fffdf9'};
  mixed.cover.data.beruf='Citrus Titelblatt Test';
  mixed.letter.design.template='citrus';
  mixed.letter.design.colors={};
  mixed.letter.data.betreff='Citrus Mischdossier Test';
  if (mixedOnly) return mixed;
  const citrus=structuredClone(mixed);
  citrus.cv.design.template='citrus';
  citrus.cv.design.colors={primary:'#b94a60',secondary:'#efa63a',accent:'#914658',ink:'#3f1d2b',bg:'#fffdf9'};
  citrus.cv.data.titel='Citrus Lebenslauf Test';
  citrus.cv.design.showDocumentTitle=true;
  citrus.cv.portableState.layout='classic';
  return citrus;
}
