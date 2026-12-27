import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { bundleStaticAssets } from "./bundle-static-assets.mjs";

const root = fileURLToPath(new URL("../../",import.meta.url));
const arg = process.argv[2];
if (!arg) throw new Error("Usage: node scripts/standalone/package-static.mjs <new-output-directory>");
const output = resolve(arg);
if (existsSync(output)) throw new Error("Output must not exist: " + output);
mkdirSync(dirname(output),{recursive:true});
const stage = mkdtempSync(join(dirname(output),".cvcc-static-"));
try {
  for(const file of ["app.css","app.mjs","download-names.mjs","device-transfer-lock.mjs","device-backup.mjs","device-backup-view.mjs","pdf-attachments.mjs","pdf-organizer.mjs","pdf-organizer-model.mjs","pdf-organizer.css","attachment-selection.mjs","attachment-fingerprint.mjs","pdf-attachment-preview.mjs","pdf-attachment-library.mjs","pdf-attachment-backup.mjs","export-messages.mjs","home.css","home-stack.mjs","editor.css","editor-view.mjs","free-element-inspector.mjs","free-element-geometry.mjs","field-typography.mjs","project.mjs","local-dossiers.mjs","dossier-history.mjs","dossier-archive.mjs","cover-transfer.mjs","cover-pdf-meta.mjs","dossier-font.mjs","letter-attachments.mjs","cv-rubrics.mjs","template-support.mjs","document-model.mjs","document-view.mjs","authored-cover.mjs","authored-cv.mjs","citrus-cv-rails.mjs","authored-letter.mjs","letter-editor.mjs","paginate-modern-cv.mjs","paginate-modern-letter.mjs","docx.mjs","zip.mjs"])
    copyFileSync(join(root,"standalone",file),join(stage,file));
  const validator=spawnSync(process.execPath,[join(root,"scripts/standalone/build-dossier-validation.mjs"),join(stage,"dossier-validation.mjs")],{cwd:root,stdio:"inherit"});
  if(validator.error||validator.status!==0)throw validator.error??new Error("Failed to build shared import validator.");
  if(!readFileSync(join(stage,"dossier-validation.mjs")).equals(readFileSync(join(root,"standalone/dossier-validation.mjs"))))
    throw new Error("Main import validation changed. Regenerate standalone/dossier-validation.mjs and run unit tests.");
  // Share the original frame, transforms and responsive gates without
  // importing the CSS module runtime or touching the Main component.
  const stackCss=readFileSync(join(root,"src/components/dossier/DossierSheetStack.module.css"),"utf8")
    .replace(/\.(scene|stack|frame|paper|unscaledSheet|left|right|front)(?![\w-])/g,".home-$1");
  writeFileSync(join(stage,"home-sheet-stack.css"),stackCss);
  for (const kind of ["cover","cv","letter"])
    copyFileSync(join(root,"standalone","examples",kind+".svg"),join(stage,"example-"+kind+".svg"));
  copyFileSync(join(root,"src/components/dossier/EditorPanelIntro.css"),join(stage,"editor-panel-intro.css"));
  mkdirSync(join(stage,"fonts"));
  for (const file of ["Cabin-Regular.ttf","Cabin-Bold.ttf","Cabin-Italic.ttf","Cabin-BoldItalic.ttf","Cabin-OFL.txt"])
    copyFileSync(join(root,"public","fonts",file),join(stage,"fonts",file));
  for(const kind of ["Sans","Serif"])for(const style of ["Regular","Bold","Italic","BoldItalic"]){const file="CVCCCompatible"+kind+"-"+style+".woff";copyFileSync(join(root,"standalone","fonts",file),join(stage,"fonts",file));}
  for(const file of ["README.md","compatible-fonts-OFL.txt"])copyFileSync(join(root,"standalone","fonts",file),join(stage,"fonts",file));
  const page = readFileSync(join(root,"standalone","index.html"),"utf8");
  const tag = '<html lang="de-CH">';
  if (!page.includes(tag)) throw new Error("Standalone entry changed: cannot enable native DOCX.");
  writeFileSync(join(stage,"index.html"),page.replace(tag,'<html lang="de-CH" data-native-docx="enabled" data-browser-pdf="enabled">'));
  const built=spawnSync(process.execPath,[join(root,"scripts/standalone/build-native-docx-probe.mjs"),join(stage,"native-docx.mjs")],{cwd:root,stdio:"inherit"});
  if (built.error) throw built.error;
  if(built.status!==0) throw new Error("Failed to build static Word engine.");
  const pdf=spawnSync(process.execPath,[join(root,"scripts/standalone/build-browser-pdf.mjs"),join(stage,"browser-pdf.mjs")],{cwd:root,stdio:"inherit"});
  if (pdf.error) throw pdf.error;
  if (pdf.status!==0) throw new Error("Failed to build static PDF engine.");
  const merge=spawnSync(process.execPath,[join(root,"scripts/standalone/build-pdf-merge.mjs"),join(stage,"pdf-merge.mjs")],{cwd:root,stdio:"inherit"});
  if (merge.error) throw merge.error;
  if (merge.status!==0) throw new Error("Failed to build static PDF attachment engine.");
  // PDF viewing assets are local and loaded only when the user opens a preview.
  const pdfjs=dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"));
  const assets=join(stage,"pdf-preview-assets");mkdirSync(assets);
  for(const f of ["pdf.min.mjs","pdf.worker.min.mjs"])copyFileSync(join(pdfjs,"legacy","build",f),join(assets,f));
  copyFileSync(join(pdfjs,"LICENSE"),join(assets,"LICENSE"));
  for(const folder of ["cmaps","standard_fonts","wasm","iccs"])cpSync(join(pdfjs,folder),join(assets,folder),{recursive:true});
  const bundledPage=bundleStaticAssets(stage,readFileSync(join(stage,"index.html"),"utf8"));
  writeFileSync(join(stage,"index.html"),bundledPage);
  if (existsSync(output)) throw new Error("Output already exists: " + output);
  renameSync(stage,output);
  console.log("Static beta package built: " + output);
} finally {
  rmSync(stage,{recursive:true,force:true});
}
