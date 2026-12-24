/** Verifies the explicit native rule uses its actual bounded floating table.
 * Run with esbuild --bundle --platform=node then node. */
import assert from "node:assert/strict";
import {buildDossierDocModel} from "../../src/lib/docx-next/build-model";
import {validateDossierDocModel} from "../../src/lib/docx-next/validation";
import {briefFixture} from "../../tests/fixtures/docx-next/brief";

const model=buildDossierDocModel(briefFixture("normal"));
const part=model.cv;
assert.equal(part.layout.mode,"classic");
const index=part.blocks.findIndex(b=>b.kind==="section"&&b.id==="cv.section.referenzen");
assert.ok(index>=0);
const section=part.blocks[index];
assert.ok(section.kind==="section"&&section.heading);
const heading=section.heading!;
part.page.margins.left=30;
part.page.margins.right=20;
section.width="full";section.startPage=1;
heading.role="heading";heading.align="left";heading.beforeMm=1;
delete heading.leadingRule;delete heading.bottomRule;delete heading.ruleColor;delete heading.flowSurface;
heading.measuredInlineRule={xMm:30,widthMm:136,yMm:2,heightMm:.4,color:"1F2937",opacity:.5,standaloneExplicit:true};
part.blocks[index]={kind:"table",id:"cv.positioned.referenzen",widthMm:166,widths:[1],
  position:{xMm:22,yMm:150,leadingBoundary:"paragraph"},
  rows:[{cells:[[section]],keepTogether:true}],
  decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0}};
validateDossierDocModel(model);
for(const bad of ["outside-owner","outside-page","wrong-owner","normal-flow"]){
  const clone=structuredClone(model),table=clone.cv.blocks[index];
  assert.ok(table.kind==="table"&&table.position);
  const child=table.rows[0].cells[0][0];
  assert.ok(child.kind==="section"&&child.heading?.measuredInlineRule);
  if(bad==="outside-owner")child.heading.measuredInlineRule.widthMm+=1;
  if(bad==="outside-page")table.position.xMm=60;
  if(bad==="wrong-owner")table.id="cv.positioned.schule";
  if(bad==="normal-flow")clone.cv.blocks[index]=child;
  assert.throws(()=>validateDossierDocModel(clone),undefined,bad+" must not bypass rule bounds");
}
console.log("Native positioned rubric rule: valid physical owner accepted; four invalid variants rejected.");
