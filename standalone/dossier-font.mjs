// Main's concrete CV and letter font changes are shared between those two
// documents. A cover font is a source for deliberate transfer; loading an
// imported dossier never silently reconciles or replaces independent fonts.
export function applyDossierFont(project,part,font){
 if(!["cover","cv","letter"].includes(part)||!project[part])throw Error("Dossierteil fehlt.");
 if(part==="cover")return {...project,cover:{...project.cover,font}};
 const next={...project};
 if(part==="cv"||font&&project.cv)next.cv={...project.cv,design:{...project.cv.design,font:font??undefined}};
 if(part==="letter"||font&&project.letter){
  const d=project.letter.design,designed=d.template!=="brief";
  next.letter={...project.letter,design:{...d,font:font??"freundlich",...(designed?{fontOverride:font??null}:{fontOverride:null})}};
 }
 return next;
}
export const coverScalePercent=raw=>Math.round(((Number.isFinite(raw)?raw:1.2)/1.2)*100);
export const coverScaleFromPercent=percent=>Number(percent)*1.2/100;
