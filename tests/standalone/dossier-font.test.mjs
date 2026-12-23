import test from "node:test";import assert from "node:assert/strict";
import {applyDossierFont,coverScalePercent,coverScaleFromPercent} from "../../standalone/dossier-font.mjs";
test("cover scale is displayed as a human percentage with exact 100% default",()=>{assert.equal(coverScalePercent(1.2),100);assert.equal(coverScalePercent(1.32),110);assert.ok(Math.abs(coverScaleFromPercent(110)-1.32)<1e-10);assert.equal(coverScaleFromPercent(100),1.2);});
test("intentional shared concrete CV and letter fonts do not replace role styles or content",()=>{
 const initial={cover:{font:null,data:{vorname:"Lea"}},cv:{design:{font:"sans"},data:{person:{nameStyle:{font:"serif"}}}},letter:{design:{template:"modern",font:"freundlich",fontOverride:"sans",subjectTypography:{font:"serif"}},data:{text:"Text"}}};
 const selected=applyDossierFont(initial,"cv","times");
 assert.equal(selected.cv.design.font,"times");assert.equal(selected.letter.design.font,"times");assert.equal(selected.letter.design.fontOverride,"times");
 for(const key of ["cv","letter"])assert.deepEqual(selected[key].data,initial[key].data);
 assert.deepEqual(selected.letter.design.subjectTypography,initial.letter.design.subjectTypography);assert.deepEqual(selected.cover,initial.cover);
 const local=applyDossierFont(selected,"cv",null);assert.equal(local.cv.design.font,undefined);assert.equal(local.letter.design.fontOverride,"times");
 const cover=applyDossierFont(initial,"cover","times");assert.deepEqual(cover.cv,initial.cv);assert.deepEqual(cover.letter,initial.letter);
 assert.deepEqual(applyDossierFont({cv:initial.cv},"cv","times"),{cv:{...initial.cv,design:{font:"times"}}});
});
