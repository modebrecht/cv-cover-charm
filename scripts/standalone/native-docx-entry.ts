import {projectStandaloneLetterWrap,type LetterWrapWitness} from "./letter-wrap-calibration";
import {projectStandalonePracticeRubric,type CvPracticeRubricWitness} from "./cv-practice-rubric-fit";
export {renderStandaloneFlowWord} from "./word-compatibility";
import { projectStockClassicBulletTrack } from "../../src/lib/docx-next/cv-measured-hobby-numbering";
import {NATIVE_BOUNDARY_HEIGHT_MM} from "../../src/lib/docx-next/flow-boundaries";
import {normalizeDossierFieldTypographyState} from "../../src/lib/dossier-field-typography";
import {bindSavedTypography} from "../../src/lib/docx-next/typography-bindings";
import {letterAttachmentValues} from "../../src/components/letter/attachments";
import {CV_PERSON_FIELD_IDS,semanticListItemIds} from "../../src/lib/dossier-semantic-fields";
import {templateLinearVeilStops} from "../../src/lib/docx-next/template-motifs";
import { PETROL_COVER_FADE_HEIGHT_MM, petrolCoverGradient } from "../../src/lib/petrol-fade";
import {color as nativeHex,compositeTextColor} from "../../src/lib/docx-next/colors";
import {palettesFor,isActive} from "../../src/components/cover/palettes";
import {coverInlinePrefixMetrics,measuredInlineCoverLines} from "../../src/lib/docx-next/cover-inline-wrap";
import {FRAME,DEFAULTS,FONT} from "../../src/default-config";
import {COLORFUL,EDGE,HUMAN,STUDIO_3,nextTemplate,registeredAppCoverProfile,registeredAppCvProfile,registeredAppLetterProfile} from "../../src/lib/docx-next/templates";
import {paintDefaultCompactMasthead,paintOrbitCompactMasthead,paintCoveCompactMasthead,paintCoveCompactFooter,paintGlowCompactMasthead,paintPrismCompactMasthead,paintNeonCompactMasthead} from "../../src/lib/docx-next/compact-masthead";
import {recommendedHeaderPatchForTemplate,resolveTemplateChromeOptions} from "../../src/lib/template-chrome";
import {hasUserStyle,type UserStyledBlock} from "../../src/components/cover/user-style-precedence";
import {fitScaledCitrusAttachmentHeading} from "./citrus-scaled-cover";
import {TEMPLATES,DEMO_DATA,EMPTY_META,DEFAULT_COVER_BEILAGEN,LEHRBERUFE,type TemplateId} from "../../src/components/cover/types";
import {coverTemplateSlots,resolveCoverPalette, ADDITIONAL_TEMPLATE_DEFINITIONS} from "../../src/components/cover/template-slots";
import {citrusDateRailMm,citrusLanguageRailMm} from "../../standalone/citrus-cv-rails.mjs";
import {CITRUS_COVER_CARD,CITRUS_LETTER_HEAD,citrusCvHeadStops} from "../../src/lib/citrus-cv-head";
import {templateSupported,standaloneClassicCv,standaloneSidebarMasonry,standaloneSidebarFree} from "../../standalone/template-support.mjs";
import {buildCvPageFitPlan,cvPageFitSectionWeight} from "../../src/components/cv/page-fit";
import {letterReadiness,printableTextClips} from "../../src/components/letter/preflight";
import {letterDossierSourceFromParts,mergeNonEmptyLetterData} from "../../src/components/letter/dossier-transfer";
/** Isolated native export, with no dependency on React or editor browser state. */
import {captureCoverAnchorFlow,captureCoverTextMetrics,resolveLayout} from "../../src/components/cover/resolve";
import {cvContentBox,cvFrameFor,cvSurface,cvDefaultPageMargins,cvSafePageMarginMinimums} from "../../src/components/cv/archetype";
import {cvSidebarGeometry,cvSidebarPhotoWidthMm} from "../../src/components/cv/sidebar-geometry";
import {resolveDossierChromeSnapshot} from "../../src/lib/dossier-resolved-chrome";
import {resolveCvPalette} from "../../src/components/cv/cv-paper";
import {onColorRoles,readable} from "../../src/components/cv/palette";
import {sidebarPlan,smartNameSize,cvVisualPolicy} from "../../src/components/cv/intelligence";
import {DEMO_CV,emptyCv,DEFAULT_CV_PLACEMENTS,CV_DOC_TITLE_DEFAULTS,normalizeCvStructuredRowLayout,resolveCvHeadingRule,cvSectionLayout,cvSectionOrder,isCustomSectionKey} from "../../src/components/cv/types";
import {resolveCvPhotoPosition} from "../../src/components/cv/photo-place";
import {dossierPhotoRatio,dossierPhotoCropStyle} from "../../src/lib/dossier-photo";
import {dossierContactFromCv} from "../../src/lib/dossier-contact-data";
import {cvBodyData} from "../../src/lib/dossier-body-contact";
import {cvPersonalInfoLines,cvPersonalInfoRows} from "../../src/lib/cv-personal-info";
import {dossierInteriorColors,FRESH_TEMPLATE_REGISTRY} from "../../src/components/cover/fresh-template-registry";
import {defaultCvLayoutForTemplate,normalizeCvSectionGapMm} from "../../src/components/cv/layout";
import {normalizedCoverLabels,coverTextRole,coverTextPresentation,coverTextPresentationForDocx} from "../../src/components/cover/presentation";
import {resolveColor,resetCoverFooterGeometry} from "../../src/components/cover/layouts";
import {FONT_STACKS,FONT_LABELS} from "../../src/components/cover/types";
import { composeSourceLetterFlow, sourceLetterFlowInputIssue } from "../../src/lib/docx-next/letter-source-flow";
import { boundedCoverGradientInkPaper } from "../../src/lib/docx-next/cover-gradient-backdrop";
import { authoredCoverMeasurementBlocks } from "../../src/lib/docx-next/cover-authored";
import { captureCoverBadgeAdvances, captureCoverHeaderRailAdvances, captureUnwrappedCoverInkWidths } from "../../src/lib/docx-next/cover-badges.browser";
import { prepareBriefFontProfile } from "../../src/lib/docx-next/brief-fonts.browser";
import { buildDossierDocModel } from "../../src/lib/docx-next/build-model";
import { alignModernNativeCv } from "./modern-native-cv-spacing";
import { walkBlocks, type DecorativeShape, type DocumentPart, type Paragraph, type DocBlock, type TextRun, type ImageBlock } from "../../src/lib/docx-next/model";
import {halfWidthRubricRow} from "../../src/lib/docx-next/cv-half-width-row";
import { renderDossierDocx } from "../../src/lib/docx-next/renderer";
import {captureStandaloneFreeElements,standaloneFreeNativeBlocks,attachStandaloneInteriorFreeElements,type FreeWitness} from "./free-element-export";
export {captureStandaloneFreeElements};
import { applyFlowPageTops } from "../../src/lib/docx-next/continuation-margin";
import { chromeTextHeight } from "../../src/lib/docx-next/template-composition";
import {
  coverPdfDocumentFromSaved,
  cvPdfDocumentFromSaved,
  letterPdfDocumentFromSaved,
  coverPdfHasContent, cvPdfHasContent,
} from "../../src/lib/dossier-pdf-document";
import { toDossierSource } from "../../src/lib/docx-next/source-adapter";
import { normalizeDossierPageMarginsState,clampDossierPageMarginsToMinimums } from "../../src/lib/dossier-page-margins";
import { DEFAULT_DOSSIER_CHROME_STATE,dossierChromeStateFromLegacyLetter, normalizeDossierChromeState, patchDossierChromeState, setDossierChromeSyncState } from "../../src/lib/dossier-chrome";
import {resolveCvRubricOptions} from "../../src/components/cv/citrus-rubric";
import { normalizeCvPhotoPlacement, DEFAULT_CV_PHOTO_PLACEMENT, CV_PHOTO_MIN_MM, CV_PHOTO_MAX_MM } from "../../src/components/cv/photo-place";
import { normalizeDossierPhotoStyle, dossierPhotoStyleFromBlockStyle, dossierPhotoPatchToBlockStyle, DOSSIER_PHOTO_SHAPES, type DossierPhotoStyle } from "../../src/lib/dossier-photo";
import { cvWordLayout } from "../../src/lib/docx-next/layouts";
import {wordFont} from "../../src/lib/docx-next/fonts";
import type { PortableCvState } from "../../src/components/cv/portable-state";
import type { DossierAppSnapshot } from "../../src/lib/docx-next/source";

import {normalizeDossierCoverLayout} from "../../src/lib/dossier-project";
import {coverDraftFromSaved,coverDraftFingerprint} from "../../src/lib/dossier";

export function migrateStandaloneCoverLayout(project:Parameters<typeof modernSidebarProbeSnapshot>[0]) {
  const raw=project.cover;
  if (!raw || typeof raw!=="object" || Array.isArray(raw)) return project;
  const cover=normalizeDossierCoverLayout(raw as Record<string,unknown>);
  return cover===raw ? project : {...project,cover};
}

const millimetres = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 120
    ? v : undefined;

function standaloneFieldStyles(project:any,scope?:"cv"|"letter"){
 const state=normalizeDossierFieldTypographyState(project?.fieldTypography);
 const {fieldStyles}=bindSavedTypography(scope?{...state,cv:scope==="cv"?state.cv:{},letter:scope==="letter"?state.letter:{}}:state);
 return fieldStyles;
}
function cvContactIdentity(body:any,p:any,design:any){
 const keys=["adresse","plzOrt","telefon","email"] as const;
 const personal=cvPersonalInfoRows(p).map(({key})=>CV_PERSON_FIELD_IDS[key]);
 const pairs=[["adresse","plzOrt"],["telefon","email"]] as const;
 return {bodyContactIds:keys.filter(k=>body[k]?.trim()).map(k=>CV_PERSON_FIELD_IDS[k]),personalInfoIds:personal,
  sharedPersonalTrack:design.personalInfoAligned!==false&&personal.length>1,explicitPersonalInlineTrack:design.personalInfoAligned===false,
  personalInfoParts:cvPersonalInfoRows(p).map(({key,label,value})=>({id:CV_PERSON_FIELD_IDS[key],prefix:label+(design.personalInfoColons===false?" ":": "),value})),
  contactPairIds:[...pairs.filter(row=>row.some(k=>body[k]?.trim())).map(row=>row.map(k=>CV_PERSON_FIELD_IDS[k])),...personal.map(id=>[undefined,id])]};
}
export function modernSidebarProbeSnapshot(project: {
  kind?: unknown; version?: unknown; cover?: unknown; cv?: unknown; letter?: unknown;
  chrome?: unknown; pageMargins?: unknown; fieldTypography?:unknown;
}): DossierAppSnapshot {
  if (project.kind !== "cv-cover-charm-dossier" || project.version !== 1)
    throw new Error("Expected a CVCC dossier v1.");
  const rawCover = coverPdfDocumentFromSaved(project.cover);
  const cover = rawCover && fitScaledCitrusAttachmentHeading(rawCover);
  const cv = cvPdfDocumentFromSaved(project.cv);
  const letter = letterPdfDocumentFromSaved(project.letter);
  if (!cover || !cv || !letter) throw new Error("Expected all three dossier documents.");
  if (!templateSupported("cover",cover.template) || !templateSupported("cv",cv.design.template) ||
      !templateSupported("letter",letter.design.template))
    throw new Error("Eine Vorlage dieses Dossiers ist noch nicht für den Word-Export verfügbar.");
  const rawCv = project.cv as { portableState?: PortableCvState };
  const portable = rawCv.portableState;
  const classicTemplate=standaloneClassicCv(cv.design.template,portable?.layout);
  const layout = portable?.layout ?? (classicTemplate ? "classic" : "modern");
  if (classicTemplate && !classicFlowSupported(cv,portable))
    throw new Error("Diese Vorlage unterstützt in der Beta nur den klassischen Lebenslauf ohne frei platzierte Elemente.");
  if (!["classic", "modern", "executive", "minimal", "timeline", "editorial"].includes(layout))
    throw new Error("Unbekanntes Lebenslauf-Layout.");
  const savedPlacements = Object.entries(portable?.placements ?? {}).filter(
    ([key, location]) => (location === "side" || location === "main") &&
      (["kontakt","schule","erfahrung","sprachen","hobbys","staerken","referenzen"].includes(key) ||
        key.startsWith("custom:")),
  );
  return {
    ...toDossierSource(cover, letter, cv),
    settings: {
      cvLayout: cvWordLayout(layout),
      chrome: normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter)),
      margins: normalizeDossierPageMarginsState(project.pageMargins),
      sidebarSide: (portable?.infoPosition === "mirrored" ||
          (portable?.infoPosition === undefined && portable?.mirrored === true)) ? "right" : "left",
      ...(savedPlacements.length ? { placements: Object.fromEntries(savedPlacements) } : {}),
      cvAlignment: portable?.textAlign === "justify" ? "justify" : "left",
      cvSectionGapMm: millimetres(portable?.sectionGapMm),
      cvDocumentTitleMarginTopPx:millimetres(portable?.documentTitleMarginTopPx),
      cvContinuationTopMarginMm: millimetres(portable?.continuationTopMarginMm ?? portable?.continuationGapMm),
      ...(portable?.photoStyle ? { cvPhotoStyle: normalizeDossierPhotoStyle(portable.photoStyle) } : {}),
      ...(portable?.photoPlacement ? { cvPhotoPlacement: normalizeCvPhotoPlacement(portable.photoPlacement) } : {}),
    },
  };
}

// Standalone only: preserve the original local stack where the browser can
// verify it. Privacy-restricted browsers may refuse every local() FontFace.
// Supply the certified metric-compatible packaged face in that case.
type PackagedBrowserFace = "CVCC Compatible Sans" | "CVCC Compatible Serif";
const packagedBrowserFaces: Partial<Record<"sans"|"times",PackagedBrowserFace>> = {};
let browserFontsReady: Promise<void> | undefined;
export const standaloneBrowserFontProfiles=()=>({...packagedBrowserFaces});
export function prepareStandaloneBrowserFonts(): Promise<void> {
  return browserFontsReady ??= (async()=>{
    if(typeof document==="undefined" || !document.fonts) return;
    for(const key of ["sans","times"] as const){
      try {const profile=await prepareBriefFontProfile([],undefined,{fontKey:key});profile.dispose();continue;} catch { /* local font unavailable or not metric-compatible */ }
      const family=key==="sans"?"CVCC Compatible Sans":"CVCC Compatible Serif";
      const loaded=await Promise.all(["normal","italic"].flatMap(style=>[400,700].map(weight=>document.fonts.load(`${style} ${weight} 48px "${family}"`,"ÄÖÜ MWil 0123456789"))));
      if(loaded.some(faces=>!faces.some(face=>face.status==="loaded")))throw Error("Die mitgelieferte Vorschau-Schrift konnte nicht geladen werden.");
      FONT_STACKS[key]=`"${family}", ${FONT_STACKS[key]}`;
      if(key==="times")FONT_STACKS.serif=`"${family}", ${FONT_STACKS.serif}`;
      packagedBrowserFaces[key]=family;
      await document.fonts.ready;
      const verified=await prepareBriefFontProfile([],undefined,{fontKey:key,packagedFace:family});verified.dispose();
    }
  })();
}
const standaloneEffectiveFont=(template:Parameters<typeof effectiveDossierFont>[0],override:Parameters<typeof effectiveDossierFont>[1])=>{
  const stack=effectiveDossierFont(template,override);
  return !override&&packagedBrowserFaces.sans&&stack.includes("Helvetica Neue")?FONT_STACKS.sans:stack;
};

async function measureSupportedNativeCover(cover:DossierAppSnapshot["cover"]) {
  if (!templateSupported("cover",cover.template) || cover.customFieldIds?.length) return undefined;
  const blocks=normalizedCoverLabels(cover.blocks,cover.data.labelKontakt);
  const measured=authoredCoverMeasurementBlocks(blocks,cover);
  const visible=measured.filter(block=>!block.style.hidden && block.kind==="text" &&
    (cover.data.showBetriebOnCover!==false || !["empfaenger","anTitel"].includes(block.id)) &&
    (cover.data.showBeilagenOnCover!==false || !["beilagen","beilagenTitel"].includes(block.id)));
  try {
    const fonts=await prepareBriefFontProfile(visible,["studio","sonne","pastell","welle","blockig","freundlich","klassisch","edel","edelDark","serioes","human","warm2","warm3","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3"].includes(cover.template)
      ? (cover.template==="neon" ? [300,400,500,600,650,700,800] : [400,500,600,650,700,800]) : [400,600,650,700,800],{allowItalic:cover.template==="human" || ["klassisch","edel","edelDark","monoLuxe"].includes(cover.template),fontKey:visible.every(b=>b.style.font==="times") ? "times" : visible.every(b=>b.style.font==="freundlich") ? "freundlich" : "sans",packagedFace:visible.every(b=>b.style.font==="times")?packagedBrowserFaces.times:packagedBrowserFaces.sans,allowInlineTitle:["freundlich","warm2","warm3","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","verlauf2","verlauf3"].includes(cover.template)});
    try {
      fonts.verify();
      const packet=captureCoverTextMetrics(measured,cover.fontScale,fonts.profile);
      if (cover.template === "studio" || cover.template === "sonne" || cover.template === "pastell" || cover.template === "welle" || cover.template === "blockig" || cover.template === "freundlich" || cover.template === "citrus" || cover.template==="warm2" || cover.template==="warm3" || cover.template==="horizon" || cover.template==="orbit" || cover.template==="diagonal" || cover.template==="violetPulse" || cover.template==="ribbon" || cover.template==="cove" || cover.template==="sunrise" || cover.template==="ledger" || cover.template==="prism" || cover.template==="gallery" || cover.template==="edge" || cover.template==="colorful" || ["studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3"].includes(cover.template)) {
        // Use the same measured anchor flow and effective ink envelopes as Main.
        packet.anchorFlow=captureCoverAnchorFlow(blocks,cover.fontScale);
        const inkBlocks=blocks.map(block=>{
          const {style,paintOpacity}=coverTextPresentationForDocx(block,cover.template,cover.colors);
          return {...block,style:{...style,opacity:style.opacity*paintOpacity}};
        });
        captureUnwrappedCoverInkWidths(inkBlocks,packet,registeredAppCoverProfile(cover.template)?.splitTextBackdrop?.field);
      } else if (cover.template==="human") {
        captureUnwrappedCoverInkWidths(blocks,packet);
      }
      const prefixFormat=registeredAppCoverProfile(cover.template)?.inlineTitlePrefix;
      const title=measured.find(b=>b.id==="beruf" && !b.style.hidden);
      if (prefixFormat && title && title.lines.length===2 && title.lines.some(line=>typeof line!=="string")) {
        // Main measures the first line separately: it is a small uppercase
        // prefix, not another paragraph at the profession's full font size.
        const context=document.createElement("canvas").getContext("2d");
        const sizePt=Math.round(packet.blocks.beruf.sizePt*2)/2;
        const prefix=coverInlinePrefixMetrics(sizePt,prefixFormat);
        const {style}=title;
        const fits=(index:number,pt:number,trackingPt:number,uppercase:boolean)=>
          !!context && measuredInlineCoverLines([title.lines[index]],style.w-3,(text,weight)=>{
            context.font=`${style.italic ? "italic " : ""}${(weight ?? style.weight)>=600 ? 700 : 400} ${pt*96/72}px ${FONT_STACKS[style.font]}`;
            const value=uppercase ? text.toUpperCase() : text;
            return (context.measureText(value).width*25.4)/96+Math.max(0,trackingPt)*value.length*25.4/72;
          })===1;
        if (!fits(0,prefix.sizePt,prefix.trackingPt,true) ||
            !fits(1,sizePt,Math.round(style.tracking*sizePt*20)/20,style.uppercase))
          throw Error("Vorzeile oder Berufstitel passt nicht in die vermessene Word-Zeile.");
        packet.blocks.beruf.lines=2;
      }
      captureCoverBadgeAdvances(blocks,cover.template,cover.colors,packet);
      captureCoverHeaderRailAdvances(blocks,cover.template,packet);
      return packet;
    } finally {
      fonts.dispose();
    }
  } catch {
    // Unsupported font/text combinations keep the existing editable export.
    return undefined;
  }
}

// Keep real A4/overlap failures visible instead of masking them with the
// unrelated renderer gate hit by a diagnostic table fallback.
function explainCoverGeometryFailure(error: unknown): never | void {
  const message=error instanceof Error ? error.message : "";
  const overlap=message.match(/^DOCX Next authored cover overlaps: cover\.([A-Za-z]+) \/ cover\.([A-Za-z]+)$/);
  const overflow=message.match(/^DOCX Next authored cover exceeds A4 bounds: cover\.([A-Za-z]+)$/);
  const labels: Record<string,string> = {
    beruf:"Lehrberuf",lehrbeginn:"Lehrbeginn",name:"Name",beilagenTitel:"Beilagen",
    beilagen:"Beilagen",kontaktTitel:"Kontakt",kontakt:"Kontakt",anTitel:"Betrieb",
    empfaenger:"Betrieb",foto:"Foto",eyebrow:"Kopfzeile",kicker:"Titelzeile",ortDatum:"Ort und Datum",
  };
  if (overlap) {
    const [first,second]=[labels[overlap[1]],labels[overlap[2]]];
    if (first && second && first!==second)
      throw new Error(`Auf dem Word-Titelblatt überschneiden sich «${first}» und «${second}». Verkleinere die Schrift oder kürze den Text.`,{cause:error});
    throw new Error("Zwei Bereiche des Word-Titelblatts überschneiden sich. Prüfe die Schriftgrösse und die Positionen.",{cause:error});
  }
  if (overflow)
    throw new Error("Ein Bereich des Word-Titelblatts liegt ausserhalb der A4-Seite. Prüfe die Schriftgrösse und die Positionen.",{cause:error});
}

// Pack the three stock contact rows without changing reserved body flow.
function groupNativeContactRows(part:DocumentPart,opening:{
  chrome:ReturnType<typeof resolveDossierChromeSnapshot>["letter"]["options"];
  chromeContent:ReturnType<typeof resolveDossierChromeSnapshot>["letter"]["content"];
  headerHeight:number;
},left:number) {
  const {chrome:header,chromeContent,headerHeight}=opening;
  const stories=[part.header,part.firstHeader ?? part.header];
  const scope=part.id;
  if (header.headerDifferentFirstPage || header.headerTextLayout!=="stacked" ||
      header.headerContentOffsetYMm || header.headerFontOverride ||
      header.headerFontSizePt!==14 || headerHeight<25 || headerHeight>(part.id==="letter" && header.resolvedPalette?.template==="freundlich" ? 44 : 42) ||
      chromeContent.headerTitle || chromeContent.headerText ||
      !stories.every(rows=>rows.length===5 && rows.every((row,i)=>
        row.id.replace(/\.first$/,"") === scope+".header."+["name","address","place","phone","email"][i] &&
        row.runs.length===1 && row.runs[0].style.sizePt===14 &&
        row.runs[0].text.length<=52 && !/[\r\n\t]/.test(row.runs[0].text)))) return;
  const inset=7.3+(headerHeight-32)/2;
  // Never shrink authored body area to fit this cosmetic adjustment.
  if (inset+17>part.page.margins.top) return;
  part.page.headerDistanceMm=inset;
  const sep={dot:" · ",icons:" · ",slash:" / ",pipe:" | ",space:"    "}[header.headerInlineSeparator ?? "dot"];
  for (const rows of new Set(stories)) {
    const [name,address,place,phone,email]=rows;
    const pair=(first:Paragraph,second:Paragraph):Paragraph=>({
      ...first,id:first.id+".row",fieldControls:true,controlPlacement:"field-runs",
      runs:[
        {...first.runs[0],fieldId:first.id},
        {id:first.id+".separator",text:sep,style:first.runs[0].style},
        {...second.runs[0],fieldId:second.id},
      ],
    });
    rows.splice(0,rows.length,name,pair(address,place),pair(phone,email));
    rows.forEach((row,index)=>{
      // The ordinary 32-mm CV contact band has three authored lines
      // at the source pitch. Keep the special Mono Luxe, Studio and
      // Terracotta mastheads' separate native geometry unchanged.
      const ordinaryCvContact=scope==="cv"&&headerHeight===32&&!!header.resolvedPalette?.template&&
        !["monoLuxe","studio","terracotta"].includes(header.resolvedPalette.template);
      row.lineHeight=ordinaryCvContact ? .98 :
        scope==="letter" && header.resolvedPalette?.template==="freundlich" &&
        row.runs[0].style.font==="Trebuchet MS" ? .92 : 1.08;
      row.afterMm=index===0 ? .2 : 0;
      row.indentMm=left-part.page.margins.left;
    });
    name.runs[0].style={...name.runs[0].style,bold:true};
  }
}

// Replace legacy full-page letter stationery with the browser's Citrus
// surfaces only. Header fields and body paragraphs stay in their Word stories.
function matchNativeCitrusLetterPaint(part:DocumentPart,letter:NonNullable<ReturnType<typeof modernAuthoredLetter>>,next?:NonNullable<ReturnType<typeof modernAuthoredLetter>>) {
  const {citrusChrome,geometry,chrome}=letter;
  if (!citrusChrome || !["contact","compact"].includes(geometry.effectiveHeaderMode) || chrome.headerDifferentFirstPage&&!next ||
      chrome.borderEnabled || !["compact","none"].includes(geometry.effectiveFooterMode)&&!customFooterGeometry(chrome)) return;
  const hex=(value:string)=>value.replace(/^#/,"").toUpperCase();
  const {widthMm,heightMm}=part.page;
  const rect=(id:string,layer:number,y:number,h:number,fill:NonNullable<DecorativeShape["fill"]>,
    repeat?:DecorativeShape["repeat"]):DecorativeShape=>({
      kind:"decorative-shape",id:"letter.standalone.citrus."+id,semanticText:false,shape:"rect",
      xMm:0,yMm:y,widthMm,heightMm:h,paintLayer:layer,repeat,radiusMm:0,opacity:1,
      stroke:{color:"000000",widthMm:0},fill,
    });
  const {softHead}=citrusChrome;
  const customHeader=chrome.headerBackgroundColor || chrome.headerGradientColor;
  const header=hex(customHeader ? letter.header : citrusChrome.primary);
  const ink=hex(customHeader ? letter.headerInk : chrome.headerTextColor ?? citrusChrome.ink);
  part.firstHeader ??= part.header;
  part.artwork=[];
  part.paintOrder="layer";
  part.pagePaintComposition="single-asset";
  part.headerShapes=[
    rect("paper",0,0,heightMm,{color:hex(letter.paper)}),
    rect("opening",1,0,softHead.heightMm,{color:softHead.start,endColor:softHead.end,angleDeg:softHead.angleDeg},"first"),
    ...((next ? [{model:letter,repeat:"first" as const},{model:next,repeat:"continuation" as const}] : [{model:letter,repeat:undefined}]).flatMap(({model,repeat})=>{
      if(model.geometry.effectiveHeaderMode==="none"||!model.headerHeight)return [];
      return [rect("contact"+(repeat?"."+repeat:""),2,0,model.headerHeight,!customHeader
        ? {color:header,angleDeg:112,stops:[{color:header,offsetPct:0},{color:header,offsetPct:48},{color:hex(citrusChrome.secondary),offsetPct:100}]}
        : {color:header,...(chrome.headerGradientColor ? {endColor:hex(chrome.headerGradientColor),angleDeg:90} : {})},repeat),
        ...(!customHeader ? [{
          ...rect("ring"+(repeat?"."+repeat:""),3,(model.headerHeight-43)/2,43,{color:hex(citrusChrome.paper)},repeat),
          shape:"circle" as const,xMm:widthMm-34,widthMm:43,fill:undefined,opacity:.164,
          clipToPage:true,stroke:{color:hex(citrusChrome.paper),widthMm:3.2},
          clipFrame:{xMm:0,yMm:0,widthMm,heightMm:model.headerHeight,cornerRadiiMm:[0,0,0,0] as const},
        }] : []),
      ];
    })),
  ];
  for (const row of new Set([...part.header,...(part.firstHeader??[])]))
    for (const run of row.runs) run.style={...run.style,color:ink};
  if (geometry.effectiveFooterMode==="compact" && geometry.footer.height>0) {
    const customFooter=chrome.footerBackgroundColor || chrome.footerGradientColor;
    const bottom=heightMm-geometry.footer.height;
    if (!letter.chromeContent.footerTitle?.trim() && !letter.chromeContent.footerText?.trim()) {
      // The browser's empty Citrus footer is only a painted rule.
      part.footer=[];
      if (part.firstFooter) part.firstFooter=[];
    }
    part.headerShapes.push(rect("footer",3,bottom,geometry.footer.height,customFooter
      ? {color:hex(letter.footer),...(chrome.footerGradientColor ?
          {endColor:hex(chrome.footerGradientColor),angleDeg:90} : {})}
      : {color:hex(citrusChrome.secondary),endColor:hex(citrusChrome.primary),angleDeg:90}));
  }
}

// Warm deliberately uses the letter's deeper sun masthead in both interior
// documents. Compact is still a compact (decorative-only) header in the CV;
// contact mode retains its user-selected height and editable fields.
function standaloneWarmHeaderHeight(template:string,chrome:ReturnType<typeof resolveDossierChromeSnapshot>["cv"]["options"],pageIndex:number) {
  return template==="freundlich" && pageIndex===0 && effectiveDossierHeaderModeForOptions(chrome,pageIndex)==="compact"
    ? 52 : dossierHeaderVisualHeightMmForOptions(chrome,pageIndex);
}
function standaloneWarmSun(scope:"cv"|"letter",gold:string,heightMm:number,opacity:number):DecorativeShape[] {
  const clipFrame={xMm:0,yMm:0,widthMm:210,heightMm,cornerRadiiMm:[0,0,0,0] as const};
  return [
    {kind:"decorative-shape",semanticText:false,id:scope+".warm.ring",shape:"circle",xMm:142,yMm:-41,widthMm:92,heightMm:92,paintLayer:6,radiusMm:0,clipToPage:true,clipFrame,opacity:Math.min(.78,opacity*2.4),stroke:{color:gold,widthMm:.8},repeat:"first"},
    {kind:"decorative-shape",semanticText:false,id:scope+".warm.sun",shape:"circle",xMm:151,yMm:-31,widthMm:72,heightMm:72,paintLayer:7,radiusMm:0,clipToPage:true,clipFrame,opacity:Math.min(1,opacity*3.6),fill:{color:gold},stroke:{color:"000000",widthMm:0},repeat:"first"},
  ];
}

// Keep the authored plain stationery bands, without the legacy stationery
// artwork under them. Text remains in the editable Word header and footer.
type PlainStationeryPaint=Pick<NonNullable<ReturnType<typeof modernAuthoredLetter>>,
  "chrome"|"header"|"footer"|"headerHeight"|"headerInk"|"footerInk"|"chromeContent"|"paper"> & {
  diagonalMotifs?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["diagonalMotifs"];
  orbitMasthead?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["orbitMasthead"];
  coveChrome?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["coveChrome"];
  prismChrome?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["prismChrome"];
  ledgerChrome?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["ledgerChrome"];
  galleryChrome?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["galleryChrome"];
  galleryArt?:DecorativeShape[];
  edgeChrome?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["edgeChrome"];
  edgeArt?:DecorativeShape[];
  studioArt?:DecorativeShape[];
  auroraChrome?:ReturnType<typeof dossierChromePaintSlots>;
  auroraFoot?:string;
  glowChrome?:ReturnType<typeof dossierChromePaintSlots> & {opacity:number};
  glowQuietFooter?:boolean;
  kolumneArt?:DecorativeShape[];
  verlaufLetterArt?:DecorativeShape[];
  warmCompactArt?:DecorativeShape[];
  warmCompactContinuationHeight?:number;
  warmCvHead?:DecorativeShape[];
  edelChromeArt?:DecorativeShape[];
  glowCvArt?:DecorativeShape[];
  kolumneCvArt?:DecorativeShape[];
  neonCvArt?:DecorativeShape[];
  verlaufCvArt?:DecorativeShape[];
  neonCvContact?:ReturnType<typeof dossierChromePaintSlots>;
  monoLuxeArt?:DecorativeShape[];
  forestArt?:DecorativeShape[];
  petrolChrome?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["petrolChrome"];
  violetCvFrame?:string;
  sunriseArt?:DecorativeShape[];
  geometry:{effectiveHeaderMode:string;effectiveFooterMode:string;footer:{height:number}};
  humanMasthead?:{secondary:string;paper:string;opacity:number};
  humanMotifs?:NonNullable<ReturnType<typeof modernAuthoredLetter>>["humanMotifs"];
};
function matchNativePlainStationeryPaint(part:DocumentPart,letter:PlainStationeryPaint,allowCompact=false,bandEdges=false,allowNone=false) {
  const {geometry,chrome}=letter;
  if ((geometry.effectiveHeaderMode!=="contact" && !(allowCompact && geometry.effectiveHeaderMode==="compact") && !(allowNone&&geometry.effectiveHeaderMode==="none") && !((letter.edgeChrome || letter.studioArt || letter.forestArt || letter.monoLuxeArt || letter.kolumneCvArt) && geometry.effectiveHeaderMode==="none")) ||
      chrome.headerDifferentFirstPage || (chrome.borderEnabled && !bandEdges) ||
      !["compact","none"].includes(geometry.effectiveFooterMode)) return;
  const hex=(color:string)=>color.replace(/^#/,"").toUpperCase();
  if (![letter.paper,letter.header,letter.footer,chrome.headerGradientColor]
      .filter(Boolean).every(color=>/^#[0-9a-f]{6}$/i.test(color!))) return;
  const {widthMm,heightMm}=part.page;
  const band=(id:string,paintLayer:number,yMm:number,height:number,color:string,end?:string|null):DecorativeShape=>({
    kind:"decorative-shape",id:part.id+".standalone.brief."+id,semanticText:false,shape:"rect",
    xMm:0,yMm,widthMm,heightMm:height,paintLayer,radiusMm:0,opacity:1,
    stroke:{color:"000000",widthMm:0},
    fill:{color:hex(color),...(end ? {endColor:hex(end),angleDeg:90} : {})},
  });
  part.artwork=[];
  part.paintOrder="layer";
  part.pagePaintComposition="single-asset";
  const masthead=band("header",4,0,letter.headerHeight,letter.header,chrome.headerGradientColor);
  const policy=HUMAN.chrome?.sourceCompactBands?.defaultMasthead;
  const cove=letter.coveChrome;
  const ledger=letter.ledgerChrome;
  const petrol=letter.petrolChrome;
  const glow=letter.glowChrome;
  const glowShapes=glow && geometry.effectiveHeaderMode!=="none" && masthead.heightMm>=3
    ? paintGlowCompactMasthead({...masthead,fill:{color:hex(glow.primary)}},glow) : undefined;
  if (glowShapes && glow) {
    const [base,trace]=glowShapes;
    glowShapes.splice(1,0,{...base,id:base.id+".glow",opacity:glow.opacity*.46,
      fill:{color:hex(glow.secondary),radialFade:{innerPct:0,outerPct:100,
        placement:{xMm:widthMm-17,yMm:masthead.heightMm/2,radiusMm:18}}}});
    trace.opacity=glow.opacity;
  }
  const mastheadShapes=glowShapes ?? (letter.neonCvContact && masthead.heightMm>=3 ? paintNeonCompactMasthead(masthead,letter.neonCvContact).map((shape,i,rows)=>
    i===rows.length-1 ? shape : {...shape,heightMm:shape.heightMm+.14}) : letter.auroraChrome
    ? [{...masthead,fill:{color:hex(letter.auroraChrome.primary),angleDeg:100,stops:[
        {offsetPct:0,color:hex(letter.auroraChrome.primary)},
        {offsetPct:56,color:hex(letter.auroraChrome.secondary)},
        {offsetPct:100,color:hex(letter.auroraChrome.accent)},
      ]}}]
    : petrol?.gradient
    ? [{...masthead,fill:{color:hex(petrol.primary),angleDeg:90,stops:[
      {offsetPct:0,color:hex(petrol.primary)},{offsetPct:67,color:hex(petrol.secondary)},
      {offsetPct:100,color:hex(petrol.tertiary)}]}}]
    : letter.edgeChrome?.contactPanel
    ? [{...masthead,xMm:32,widthMm:widthMm-55}]
    : letter.prismChrome
    ? paintPrismCompactMasthead(masthead,letter.prismChrome)
    : ledger && geometry.effectiveHeaderMode==="compact" &&
      !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? [{...masthead,widthMm:9,fill:{color:hex(ledger.secondary)}},
      {...masthead,id:masthead.id+".body",xMm:9,widthMm:widthMm-9,fill:{color:hex(ledger.primary)}}]
    : cove && geometry.effectiveHeaderMode==="compact" &&
      !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? [masthead,...paintCoveCompactMasthead(masthead,cove).slice(1)]
    : cove && geometry.effectiveHeaderMode==="contact" &&
      !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? [masthead,{...masthead,id:part.id+".standalone.cove.cap",xMm:widthMm-54,widthMm:54,
        fill:{color:hex(cove.secondary)},opacity:.94,cornerRadiiMm:[0,0,0,17] as const}]
    : letter.orbitMasthead
    ? paintOrbitCompactMasthead(masthead,letter.orbitMasthead,letter.orbitMasthead.opacity)
    : letter.humanMasthead && policy && !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? paintDefaultCompactMasthead(masthead,policy,{secondary:hex(letter.humanMasthead.secondary),
        paper:hex(letter.humanMasthead.paper)},letter.humanMasthead.opacity)
    : letter.warmCompactContinuationHeight!=null ? [{...masthead,repeat:"first" as const},
        ...(letter.warmCompactContinuationHeight>0?[{...masthead,id:masthead.id+".continuation",heightMm:letter.warmCompactContinuationHeight,repeat:"continuation" as const}]:[])] : [masthead]);
  const petrolCard=petrol && part.id==="cv" ? part.headerShapes?.filter(shape=>shape.id.startsWith("cv.artwork.measured-header.")) : undefined;
  part.headerShapes=[
    band("paper",0,0,heightMm,letter.paper),
    ...(letter.violetCvFrame && /^#[0-9a-f]{6}$/i.test(letter.violetCvFrame) ? [{
      ...band("violet-frame",1,9.74,heightMm-19.48,letter.paper),
      xMm:9.74,widthMm:widthMm-19.48,stroke:{color:hex(letter.violetCvFrame),widthMm:.265},opacity:.12,
    }] : []),
    ...(letter.humanMotifs ?? []).filter(m=>/^#[a-f0-9]{6}$/i.test(m.color??"")).map((m,index):DecorativeShape=>({
      ...band("human-motif-"+index,1+index,m.yMm,m.heightMm,m.color), ...m,
      shape:"circle",clipToPage:true,
    })),
    ...(letter.diagonalMotifs ?? []).map((m,index):DecorativeShape=>({
      ...band("diagonal-corner-"+index,1+index,m.yMm,m.heightMm,m.color),
      xMm:m.xMm,widthMm:m.widthMm,shape:"path",path:m.path,
    })),
    ...(letter.sunriseArt ?? []),
    ...(letter.galleryArt ?? []),
    ...(letter.edgeArt ?? []),
    ...(letter.studioArt ?? []),
    ...(letter.forestArt ?? []),
    ...(letter.monoLuxeArt ?? []),
    ...(letter.kolumneArt ?? []),
    ...(letter.verlaufLetterArt ?? []),
    ...(letter.kolumneCvArt ?? []),
    ...(letter.neonCvArt ?? []),
    ...(letter.verlaufCvArt ?? []),
    ...(letter.kolumneArt && geometry.effectiveHeaderMode==="contact" ? [{
      ...masthead,id:"letter.kolumne.contact",xMm:chrome.headerBackgroundColor||chrome.headerGradientColor?28:0,widthMm:chrome.headerBackgroundColor||chrome.headerGradientColor?widthMm-51:widthMm,
    }] : []),
    ...(letter.glowCvArt ?? []),
    ...(letter.warmCvHead ?? []),
    ...(letter.warmCompactArt ?? []).map(shape=>({...shape,repeat:"first" as const})),
    ...(letter.auroraFoot ? [band("aurora-foot",3,heightMm-3,3,letter.auroraFoot)] : []),
    ...(petrol?.art ?? []),
    ...(petrolCard ?? []).map(shape=>({...shape,paintLayer:6})),
    ...((letter.forestArt || letter.monoLuxeArt) && geometry.effectiveHeaderMode==="contact" &&
      (chrome.headerBackgroundColor || chrome.headerGradientColor) ? [{...masthead,paintLayer:6}]
      : letter.studioArt || letter.forestArt || letter.monoLuxeArt || letter.kolumneArt || letter.galleryChrome?.quietHeader || letter.edgeChrome?.quietHeader || geometry.effectiveHeaderMode==="none" ? [] : !letter.diagonalMotifs || chrome.headerBackgroundColor || chrome.headerGradientColor ? mastheadShapes : []),
  ];
  if (!letter.kolumneCvArt && geometry.footer.height>0 && geometry.effectiveFooterMode==="compact") {
    const quietLedgerFooter=ledger && !chrome.footerBackgroundColor && !chrome.footerGradientColor &&
      !letter.chromeContent.footerTitle?.trim() && !letter.chromeContent.footerText?.trim();
    if (!letter.studioArt && !letter.forestArt && !letter.monoLuxeArt && !letter.kolumneArt && !letter.glowQuietFooter && !quietLedgerFooter && !letter.galleryChrome?.quietFooter && !letter.edgeChrome?.quietFooter && (!letter.diagonalMotifs || chrome.footerBackgroundColor || chrome.footerGradientColor))
      part.headerShapes.push(...(cove && !chrome.footerBackgroundColor && !chrome.footerGradientColor
        ? paintCoveCompactFooter(band("footer",5,heightMm-geometry.footer.height,geometry.footer.height,cove.primary),
          {...cove,bg:cove.paper})
        : [band("footer",5,heightMm-geometry.footer.height,geometry.footer.height,letter.footer,
          letter.diagonalMotifs || cove || ledger || letter.galleryChrome || letter.edgeChrome ? chrome.footerGradientColor : undefined)]));
    if (!letter.chromeContent.footerTitle?.trim() && !letter.chromeContent.footerText?.trim()) {
      part.footer=[];
      if (part.firstFooter) part.firstFooter=[];
    }
  }
  if (bandEdges && chrome.borderEnabled && chrome.borderColor && /^#[0-9a-f]{6}$/i.test(chrome.borderColor)) {
    // Modern uses an accent on the inner edge of its compact bands, not a page border.
    const edge=chrome.borderWidthMm;
    part.headerShapes.push(band("header-edge",7,letter.headerHeight-edge,edge,chrome.borderColor));
    if (geometry.effectiveFooterMode==="compact")
      part.headerShapes.push(band("footer-edge",7,heightMm-geometry.footer.height,edge,chrome.borderColor));
    delete part.chrome.borderColor;
    part.chrome.borderWidthMm=0;
  }
  part.headerShapes.push(...(letter.edelChromeArt ?? []));
  for (const row of new Set([...part.header,...(part.firstHeader ?? [])]))
    for (const run of row.runs) run.style={...run.style,color:hex(letter.headerInk)};
  for (const row of new Set([...part.footer,...(part.firstFooter ?? [])]))
    for (const run of row.runs) run.style={...run.style,color:hex(letter.footerInk)};
}

// Citrus Classic's paint is independent of the editable, paginated CV.
function matchNativeCitrusCvPaint(
  part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"citrus"}>,
  allowMixed=false,
) {
  const [opening,next]=surface.chromePages;
  const {chrome,citrusChrome,geometry}=opening;
  const compact=geometry.effectiveHeaderMode==="compact";
  if ((!citrusChrome&&!allowMixed) || !next || (!chrome.headerDifferentFirstPage && [opening,next].some(page=>page.geometry.effectiveHeaderMode!==(compact ? "compact" : "contact") ||
      (!compact && page.headerHeight!==32 && !customContactHeader(chrome)))) || chrome.borderEnabled ||
      chrome.headerBackgroundColor || chrome.headerGradientColor ||
      (!customFooterGeometry(chrome)&&(chrome.footerBackgroundColor || chrome.footerGradientColor || geometry.effectiveFooterMode!=="compact")) || (!compact && !part.firstHeader)) return;
  const hex=(value:string)=>value.replace(/^#/,"").toUpperCase();
  const {widthMm,heightMm}=part.page, head=opening.headerHeight;
  const {primary,secondary,paper,ink}=citrusChrome??{primary:opening.header,secondary:opening.footer,paper:surface.palette.paper,ink:opening.headerInk};
  const shape=(id:string,layer:number,xMm:number,yMm:number,widthMm:number,heightMm:number,
    fill:DecorativeShape["fill"],extra:Partial<DecorativeShape>={}):DecorativeShape=>({
      kind:"decorative-shape",id:"cv.standalone.citrus."+id,semanticText:false,shape:"rect",
      xMm,yMm,widthMm,heightMm,paintLayer:layer,radiusMm:0,opacity:1,
      stroke:{color:"000000",widthMm:0},fill,...extra,
    });
  const footerHeight=geometry.footer.height;
  const start=surface.softHead.start, end=surface.softHead.end;
  part.artwork=[];
  part.paintOrder="layer";
  part.pagePaintComposition="single-asset";
  part.headerShapes=[
    shape("paper",0,0,0,widthMm,heightMm,{color:surface.explicitPaper?nativeHex(surface.palette.paper,"FFFDF9"):"FFFDF9"}),
    shape("opening",1,0,0,widthMm,46,{color:start,endColor:end,angleDeg:105},
      {repeat:"first"}),
    shape("rose",2,0,46,widthMm,heightMm-46,{color:"FB7185",radialFade:{
      innerPct:0,outerPct:100,placement:{xMm:widthMm*.94,yMm:(heightMm-46)*.08,radiusMm:31},
    }},{repeat:"first",opacity:.64*surface.motifOpacity}),
    shape("gold",2,0,46,widthMm,heightMm-46,{color:"FBBF24",radialFade:{
      innerPct:0,outerPct:100,placement:{xMm:widthMm*.09,yMm:(heightMm-46)*.98,radiusMm:38},
    }},{repeat:"first",opacity:.52*surface.motifOpacity}),
    ...((chrome.headerDifferentFirstPage?[{model:opening,repeat:"first" as const},{model:next,repeat:"continuation" as const}]:[{model:opening,repeat:undefined}]).flatMap(({model,repeat})=>{
      const h=model.headerHeight;if(model.geometry.effectiveHeaderMode==="none"||h<=0)return [];
      const extra=repeat?{repeat}:{};
      if(!citrusChrome)return [shape("masthead",3,0,0,widthMm,h,{color:hex(model.header),...(model.chrome.headerGradientColor?{endColor:hex(model.chrome.headerGradientColor),angleDeg:90}:{})},extra)];
      return [
        shape("masthead"+(repeat?"."+repeat:""),3,0,0,widthMm,h,{color:hex(primary),angleDeg:112,stops:[
          {color:hex(primary),offsetPct:0},{color:hex(primary),offsetPct:48},{color:hex(secondary),offsetPct:100},
        ]},extra),
        shape("ring"+(repeat?"."+repeat:""),4,widthMm-34,(h-43)/2,43,43,undefined,{...extra,shape:"circle",opacity:.164,clipToPage:true,
          stroke:{color:hex(paper),widthMm:3.2},clipFrame:{xMm:0,yMm:0,widthMm,heightMm:h,cornerRadiiMm:[0,0,0,0]}}),
      ];
    })),
    ...(footerHeight>0&&geometry.effectiveFooterMode==="compact"?[
      shape("footer",5,0,heightMm-footerHeight,widthMm,footerHeight,
        citrusChrome?{color:hex(secondary),endColor:hex(primary),angleDeg:90}:{color:hex(opening.footer)}),
      ...(citrusChrome?[shape("footer-edge",6,0,heightMm-footerHeight,widthMm,.35,
        {color:hex(paper)},{opacity:.48})]:[]),
    ]:[]),
  ];
  for (const row of new Set([...part.header,...(part.firstHeader??[])]))
    for (const run of row.runs) run.style={...run.style,color:hex(chrome.headerTextColor ?? ink)};
  if (citrusChrome && !opening.chromeContent.footerTitle?.trim() && !opening.chromeContent.footerText?.trim()) {
    part.footer=[];
    if (part.firstFooter) part.firstFooter=[];
  }
}

// Carry Citrus's casing and tracking as Word formatting. Editing a
// heading still exposes and saves the original mixed-case source string.
function matchCitrusNativeLabels(
  part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"citrus"}>,
  design:ReturnType<typeof modernSidebarProbeSnapshot>["cv"]["design"],
) {
  for (const p of walkBlocks(part.blocks)) {
    if (p.kind!=="paragraph" || p.runs.length!==1 || p.flowSurface ||
        /[\r\n\t]/.test(p.runs[0].text)) continue;
    const run=p.runs[0];
    const title=p.id==="cv.documentTitle";
    const rubric=p.role==="heading" && /^cv\.section\..+\.heading$/.test(p.id);
    if (title) {
      if (run.text.length>32 || design.docTitleFontSizePx!=null || design.docTitleColor ||
          design.docTitleBold!=null || design.docTitleItalic || design.docTitleUnderline) continue;
      run.style={...run.style,allCaps:true,trackingPt:run.style.sizePt*.12,color:"6F3540"};
    } else if (rubric && !surface.rubric.pill && run.text.length<=50) {
      run.style={...run.style,allCaps:surface.headingStyle.uppercase,
        trackingPt:run.style.sizePt*surface.headingStyle.trackingEm};
    }
  }
}

// Reuse the authored Brief grid and label treatment in editable Word
// paragraphs. Guard compact tracks so long values can keep the native fallback.
function matchBriefNativeBody(
  part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"brief"|"modern"}>,
  mirroredBrief=false,
) {
  const context=document.createElement("canvas").getContext("2d");
  if (!context || part.layout.pagination || (surface.photo.src && surface.photo.position!=="right"&&!mirroredBrief)) return;
  const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  const measure=(text:string,font:string)=>{
    context.font=font;
    return context.measureText(text).width*25.4/96;
  };
  for (const block of walkBlocks(part.blocks)) {
    if (block.kind==="paragraph" && !block.flowSurface && block.runs.length===1) {
      const run=block.runs[0], style=run.style;
      if (!run.text.trim() || /[\r\n\t]/.test(run.text) || run.text.length>50) continue;
      if (block.id==="cv.documentTitle" && !surface.docTitleStyle.color &&
          surface.docTitleStyle.bold===undefined && !surface.docTitleStyle.italic &&
          !surface.docTitleStyle.underline && !style.trackingPt) {
        run.style={...style,allCaps:true,trackingPt:style.sizePt*.16};
      } else if (block.role==="heading" && /^cv\.section\..+\.heading$/.test(block.id) &&
                 !surface.rubric.pill && !surface.sectionTitle.sizePx && !style.trackingPt) {
        run.style={...style,allCaps:surface.headingStyle.uppercase,
          trackingPt:style.sizePt*surface.headingStyle.trackingEm};
      }
    } else if (block.kind==="table" && block.id==="cv.person.contact" &&
               surface.personalInfoAligned && surface.contactVisible && !block.position &&
               (!block.indentMm||mirroredBrief) && block.decoration?.paddingXMm===1.25 &&
               block.rows.length===[...surface.briefContactRows,...surface.briefPersonalRows].length &&
               block.rows.every(row=>row.cells.length===2 && row.cells.every(cell=>
                 cell.length===1 && cell[0].kind==="paragraph" && cell[0].runs.length===1 &&
                 cell[0].runs[0].text.length<88 && !/[\r\n\t]/.test(cell[0].runs[0].text)))) {
      const rows=[...surface.briefContactRows,...surface.briefPersonalRows];
      if (rows.some(pair=>!pair[0]?.trim() || !pair[1]?.trim())) continue;
      const font="10.476pt "+surface.font;
      const offset=Math.max(...rows.map(([left])=>measure(left,font)))+2.25;
      const available=surface.photo.src ? Math.min(width,block.widthMm ?? 0) : width;
      if (offset<14 || offset>available*.5 ||
          offset+Math.max(...rows.map(([,right])=>measure(right,font)))*1.17+4>available) continue;
      block.columnWidthsMm=[offset,null];
      block.widthMm=available;
      block.decoration.paddingXMm=0;
      if(mirroredBrief)block.indentMm=surface.photo.width+surface.photo.gapMm;
    } else if (block.kind==="table" && /^cv\.entry\.(schule|erfahrung):.+\.dateRail$/.test(block.id) &&
               !block.position && !block.indentMm && block.decoration?.paddingXMm===0 &&
               block.columnWidthsMm?.[1]===null && block.rows.length===1) {
      const date=block.rows[0].cells[0]?.[0];
      if (date?.kind!=="paragraph" || date.runs.length!==1 || /[\r\n\t]/.test(date.runs[0].text)) continue;
      const description=block.rows[0].cells[1]?.filter(p=>p.kind==="paragraph") ?? [];
      const indent=description[0]?.indentMm ?? 0;
      if (description.length===0 || description.some(p=>(p.indentMm ?? 0)!==indent)) continue;
      // Keep the date column at its original width so editable dates retain
      // their wrapping; correct only the redundant inset of the value column.
      const track=block.columnWidthsMm[0];
      const authoredOffset=citrusDateRailMm.label+citrusDateRailMm.gap;
      if (track===null || track>authoredOffset || track+indent<=authoredOffset ||
          track+indent-authoredOffset>6) continue;
      for (const p of description) p.indentMm=authoredOffset-track;
    }
  }
}

// A native floating portrait does not reserve the height of the Web
// flex masthead. Match the stock right-portrait/contact rhythm while
// retaining growable paragraphs, and leave customised cases to the flow model.
function matchBriefNativePortraitRhythm(
  part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"brief"|"modern"}>,
  mirroredBrief=false,
) {
  if (!surface.photo.src || surface.photo.position!==(mirroredBrief?"left":"right") || surface.photo.shape!=="portrait" ||
      (!mirroredBrief&&surface.photo.borderWidth) || surface.headingScale!==1 || surface.bodyScale!==1 ||
      surface.sectionGap!=null || surface.rubric.pill || surface.sectionTitle.sizePx ||
      surface.sectionTitle.gapPx!=null || !surface.titleVisible || part.layout.pagination ||
      surface.titleSizePx!==CV_DOC_TITLE_DEFAULTS.fontSizePx ||
      surface.titleGapPx!==CV_DOC_TITLE_DEFAULTS.marginBottomPx ||
      surface.briefContactRows.length!==0 || surface.briefPersonalRows.length!==1 ||
      surface.chromePages[0].geometry.effectiveHeaderMode!=="contact" ||
      !surface.personalInfoAligned || !surface.contactVisible || surface.nameStyle?.fontSizePt ||
      surface.mainText.topMm!==part.page.margins.top) return;
  const image=part.blocks.find(b=>b.id==="cv.person.photo");
  const opening=part.blocks.find(b=>b.id==="cv.section.person");
  const title=part.blocks.find(b=>b.id==="cv.documentTitle");
  const name=part.blocks.find(b=>b.id==="cv.person.name");
  const table=opening?.kind==="section" && opening.blocks.length===1 ? opening.blocks[0] : undefined;
  if (image?.kind!=="image" || image.widthMm!==34 || title?.kind!=="paragraph" || name?.kind!=="paragraph" ||
      title.runs.map(r=>r.text).join("").length>32 || name.runs.map(r=>r.text).join("").length>26 ||
      table?.kind!=="table" || table.id!=="cv.person.contact" || table.rows.length!==1 ||
      table.position || (!mirroredBrief&&table.decoration?.paddingXMm!==0) || surface.briefPersonalRows[0][0]!=="Geburtsdatum:") return;

  image.widthMm=surface.photo.width;
  if(mirroredBrief){table.indentMm=surface.photo.width+surface.photo.gapMm;image.verticalWrapGapMm=1;}
  // The contact line remains fixed; only the transition to the actual CV
  // sections is lengthened, so the first heading starts beneath the portrait.
  table.afterMm=11;
  for (const section of part.blocks) {
    if (section.kind!=="section") continue;
    const dated=/^cv\.section\.(schule|erfahrung)(?:$|\.continuation\.)/.test(section.id);
    const bullets=/^cv\.section\.(staerken|hobbys)$/.test(section.id);
    const family=Object.hasOwn(surface.familyLayouts,section.id.slice("cv.section.".length));
    if (!dated && !bullets && !family) continue;
    for (const row of walkBlocks(section.blocks)) {
      if (row.kind!=="paragraph" || row.role==="heading" || row.lineHeight!==1.2 ||
          row.exactLineHeightPt || row.minimumLineHeightPt) continue;
      row.lineHeight=dated ? 1.13 : 1;
      row.afterMm=Math.min(row.afterMm,.315);
    }
  }
}

// The plain classic browser flow reserves the height of a left portrait.
// Keep the first rubric below it in the native flow, with a growable
// contact row in the same two-column grid.
function matchClassicNativePortrait(
  part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"serioes"|"human"|"warm2"|"horizon"|"orbit"|"diagonal"|"violetPulse"|"ribbon"|"cove"|"sunrise"|"ledger"|"prism"|"gallery"|"edge"|"colorful"|"studio3"|"studio2"|"forestFlow"|"aurora"|"monoLuxe"|"glow"|"terracotta"|"neon"|"verlauf"|"verlauf2"|"verlauf3"|"klassisch"|"freundlich"|"edel"|"edelDark"|"blockig"|"welle"|"pastell"|"sonne"|"studio"}>,
  mirroredMeasured=false,
) {
  if (!surface.photo.src || surface.photo.position!==(mirroredMeasured?"right":"left") || surface.photo.shape!=="portrait" ||
      (!mirroredMeasured&&surface.photo.borderWidth) || surface.bodyScale!==1 || surface.sectionGap!=null ||
      !surface.titleVisible || !surface.personalInfoAligned || !surface.contactVisible ||
      surface.briefContactRows.length || surface.briefPersonalRows.length!==1 ||
      surface.briefPersonalRows[0][0]!=="Geburtsdatum:" ||
      surface.chromePages[0].geometry.effectiveHeaderMode!=="contact" || part.layout.pagination) return;
  const photo=part.blocks.find(b=>b.id==="cv.person.photo");
  const opening=part.blocks.find(b=>b.id==="cv.section.person");
  const table=opening?.kind==="section" && opening.blocks.length===1 ? opening.blocks[0] : undefined;
  const title=part.blocks.find(b=>b.id==="cv.documentTitle");
  const name=part.blocks.find(b=>b.id==="cv.person.name");
  if (photo?.kind!=="image" || table?.kind!=="table" || table.id!=="cv.person.contact" ||
      table.position || table.rows.length!==1 || !table.widthMm || !table.decoration ||
      title?.kind!=="paragraph" || name?.kind!=="paragraph" ||
      title.runs.length!==1 || title.runs[0].text.length>32 || name.runs.map(r=>r.text).join("").length>26) return;
  const cells=table.rows[0].cells;
  const rows=cells.flatMap(cell=>cell);
  if (cells.length!==2 || rows.length!==2 || !rows.every(row=>
    row.kind==="paragraph" && row.runs.length===1 && !/[\r\n\t]/.test(row.runs[0].text))) return;
  const context=document.createElement("canvas").getContext("2d");
  if (!context) return;
  context.font=(["gallery","edge","colorful"].includes(surface.template) ? "11.58pt " : "10.476pt ")+surface.font;
  const first=surface.briefPersonalRows[0][0];
  const offset=surface.template==="glow" ? 29.75 : surface.template==="forestFlow" ? 29.5 : context.measureText(first).width*25.4/96+(surface.template==="diagonal" ? 6 : surface.template==="horizon" ? 5.05 : surface.template==="violetPulse" ? 5.2 : surface.template==="sunrise" ? 4.9 : surface.template==="monoLuxe" ? 5.04 : ["ribbon","cove"].includes(surface.template) ? 1.1 : 2.25);
  if (offset<14 || offset+20>=table.widthMm) return;
  table.columnWidthsMm=[offset,null];
  table.decoration.paddingXMm=0;
  table.indentMm=(mirroredMeasured?0:surface.photo.width+surface.photo.gapMm)+(surface.template==="colorful" ? 9.2 : 0);
  photo.gapMm=surface.photo.gapMm;
  photo.verticalWrapGapMm=1;
  // Human's native profile already supplies the portrait/name leading.
  // Bring the birth-date row and first rubric up to the stock Web rhythm.
  const human=surface.template!=="serioes";
  for (const row of rows) if (row.kind==="paragraph") row.beforeMm=surface.template==="sunrise" ? 1.65 : human ? 0 : 4.6;
  table.afterMm=surface.template==="sunrise" ? 8.4 : surface.template==="diagonal" ? 9.85 : surface.template==="horizon" ? 10.0 : surface.template==="violetPulse" ? 8.8 : ["ribbon","cove"].includes(surface.template) ? 6.0 : human ? 8.15 : 7.8;
  if(mirroredMeasured&&["ledger","prism"].includes(surface.template))table.afterMm=Math.max(0,(table.afterMm??0)-1);
  const run=title.runs[0];
  run.style={...run.style,allCaps:true,trackingPt:run.style.sizePt*.16};
}

// Match the same editable two-column contact grid when the compact header
// leaves the person's full contact information in the Classic body.
function matchFramedCompactContact(part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"diagonal"|"sunrise"}>) {
  if (surface.chromePages[0].geometry.effectiveHeaderMode!=="compact" || !surface.personalInfoAligned ||
      surface.bodyScale!==1 || surface.sectionGap!=null || surface.photo.position!=="left" ||
      surface.photo.borderWidth || !surface.photo.src || part.layout.pagination) return;
  const opening=part.blocks.find(b=>b.id==="cv.section.person");
  const table=opening?.kind==="section" && opening.blocks.find(b=>b.id==="cv.person.contact");
  const pairs=[...surface.briefContactRows,...surface.briefPersonalRows];
  if (!table || table.kind!=="table" || !table.widthMm || table.position ||
      pairs.length!==table.rows.length || !table.decoration ||
      !pairs.every(([l,r])=>l && r && l.length<30 && !/[\r\n\t]/.test(l+r))) return;
  const ctx=document.createElement("canvas").getContext("2d");
  if (!ctx) return;
  ctx.font="10.476pt "+surface.font;
  const width=Math.max(...pairs.map(([left])=>ctx.measureText(left).width))*25.4/96+(surface.template==="sunrise" ? 4.9 : 6);
  if (width+25>=table.widthMm) return;
  table.columnWidthsMm=[width,null];
  table.decoration.paddingXMm=0;
  part.page.margins.top-=.75;
}

// Keep the separator with its native heading across automatic Word
// page breaks. Measure the editable label; never use a fixed page anchor.
// Keep the stock Warm 2 CV on the same open, editable rhythm as the Web
// rather than letting Word's default paragraph leading accumulate down-page.
function matchWarm2NativeFlow(part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"warm2"}>,
) {
  if (surface.sectionGap!=null || surface.headingScale!==1 || surface.bodyScale!==1 ||
      surface.rubric.pill || surface.sectionTitle.sizePx!=null || surface.sectionTitle.gapPx!=null ||
      surface.chromePages[0].geometry.effectiveHeaderMode!=="contact" || part.layout.pagination) return;
  const opening=part.blocks.find(b=>b.id==="cv.section.person");
  const contact=opening?.kind==="section" && opening.blocks.find(b=>b.id==="cv.person.contact");
  if (contact && contact.kind==="table" && contact.afterMm===8.15) contact.afterMm=5.85;
  for (const section of part.blocks) {
    if (section.kind!=="section" || section.id==="cv.section.person") continue;
    for (const block of walkBlocks(section.blocks)) {
      if (block.kind==="table" && /\.dateRail$/.test(block.id) &&
          block.columnWidthsMm?.[0]===32) block.columnWidthsMm=[28.8,...block.columnWidthsMm.slice(1)];
      if (block.kind!=="paragraph" || block.position || block.exactLineHeightPt || block.minimumLineHeightPt) continue;
      if (block.role==="heading") {
        block.beforeMm=Math.max(0,(block.beforeMm ?? 0)-.65);
        for (const run of block.runs) run.style={...run.style,allCaps:true};
      } else {
        block.lineHeight=Math.min(block.lineHeight ?? 1.2,1.05);
        block.afterMm=Math.min(block.afterMm,.22);
      }
    }
  }
}

// Orbit keeps the editable native paragraphs but uses the original compact
// Classic pitch. Do not tighten saved spacing, rich text or positioned rows.
function matchOrbitNativeFlow(part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"orbit"}>,
) {
  if (surface.sectionGap!=null || surface.headingScale!==1 || surface.bodyScale!==1 ||
      surface.rubric.pill || surface.sectionTitle.sizePx!=null || surface.sectionTitle.gapPx!=null ||
      surface.chromePages[0].geometry.effectiveHeaderMode!=="contact" || part.layout.pagination) return;
  const opening=part.blocks.find(b=>b.id==="cv.section.person");
  const contact=opening?.kind==="section" && opening.blocks.find(b=>b.id==="cv.person.contact");
  if (contact && contact.kind==="table" && contact.afterMm===8.15) contact.afterMm=4.6;
  for (const section of part.blocks) {
    if (section.kind!=="section" || section.id==="cv.section.person") continue;
    const dated=["cv.section.erfahrung","cv.section.schule"].includes(section.id);
    const bullets=["cv.section.hobbys","cv.section.staerken"].includes(section.id);
    for (const block of walkBlocks(section.blocks)) {
      if (block.kind!=="paragraph" || block.position || block.exactLineHeightPt || block.minimumLineHeightPt) continue;
      if (block.role==="heading") {
        if (surface.headingStyle.uppercase) for (const run of block.runs) run.style={...run.style,allCaps:true};
      } else if (dated || bullets) {
        block.lineHeight=Math.min(block.lineHeight ?? 1.2,1.05);
        block.afterMm=Math.min(block.afterMm,.23);
      } else if (section.id==="cv.section.sprachen") block.afterMm=Math.min(block.afterMm,.30);
    }
  }
}

/** Horizon's open Web cadence uses narrower gaps between native rubrics. */
function matchHorizonNativeRubrics(part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"horizon"}>,
) {
  if (surface.sectionGap!=null || surface.headingScale!==1 || surface.bodyScale!==1 ||
      surface.rubric.pill || surface.sectionTitle.sizePx!=null || surface.sectionTitle.gapPx!=null ||
      !["contact","compact"].includes(surface.chromePages[0].geometry.effectiveHeaderMode) ||
      (part.layout.pagination && surface.chromePages[0].geometry.effectiveHeaderMode!=="compact")) return;
  const compact=surface.chromePages[0].geometry.effectiveHeaderMode==="compact";
  if (compact) {
    // Only calibrate the compact stock grid: address/place, phone/email,
    // and birth label/date. Alternate or long contact data keeps native flow.
    const person=part.blocks.find(b=>b.id==="cv.section.person");
    const grid=person?.kind==="section" ? person.blocks.find(b=>b.id==="cv.person.contact") : undefined;
    const rows=grid?.kind==="table" ? grid.rows.map(row=>row.cells.flat()) : [];
    const firstIds=["cv.person.address","cv.person.phone","cv.person.geburtsdatum.label"];
    const secondIds=["cv.person.place","cv.person.email","cv.person.geburtsdatum"];
    if (grid?.kind==="table" && grid.widthMm && grid.widthMm>70 && !grid.position &&
        rows.length===3 && rows.every((row,i)=>row.length===2 &&
          row[0].id===firstIds[i] && row[1].id===secondIds[i] &&
          row.every(p=>p.kind==="paragraph" && p.runs.length===1 &&
            p.runs[0].text.length<=30 && !/[\r\n\t]/.test(p.runs[0].text)))) {
      grid.columnWidthsMm=[28.15,null];
      for (const row of rows.flat()) if (row.kind==="paragraph") {
        row.beforeMm=0;
        row.afterMm=Math.min(row.afterMm,.4);
      }
    }
  }
  for (const block of walkBlocks(part.blocks)) {
    if (block.kind!=="paragraph" || block.role!=="heading" ||
        !/^cv\.section\..+\.heading$/.test(block.id) || block.id==="cv.section.person.heading") continue;
    block.beforeMm=Math.max(0,(block.beforeMm ?? 0)-(compact ? .75 : .55));
    if (surface.headingStyle.uppercase) {
      for (const run of block.runs) run.style={...run.style,allCaps:true};
    }
  }
}

function addClassicRubricRules(
  part:DocumentPart,
  surface:Extract<NonNullable<ReturnType<typeof supportedAuthoredCv>>,{template:"citrus"|"brief"|"modern"|"serioes"|"human"|"warm2"|"horizon"|"orbit"|"diagonal"|"violetPulse"|"ribbon"|"cove"|"sunrise"|"ledger"|"prism"|"gallery"|"edge"|"colorful"|"studio3"|"studio2"|"forestFlow"|"aurora"|"monoLuxe"|"glow"|"terracotta"|"neon"|"verlauf"|"verlauf2"|"verlauf3"|"klassisch"|"freundlich"|"edel"|"edelDark"|"blockig"|"welle"|"pastell"|"sonne"|"studio"}>,
  allowScaled=false,
) {
  if (surface.headingRule!=="full" || surface.rubric.pill || surface.sectionTitle.italic ||
      surface.sectionTitle.underline || surface.sectionTitle.color || (!allowScaled&&surface.headingScale!==1)) return false;
  const context=document.createElement("canvas").getContext("2d");
  if (!context) return false;
  const color=(["freundlich","sonne"].includes(surface.template) ? "#1f2937" : surface.template==="neon" ? "#a995c4" : surface.template==="forestFlow" ? surface.forestRubricInk : surface.palette.accent).replace(/^#/,"").toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(color)) return false;
  const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
  let added=false;
  for (const block of walkBlocks(part.blocks)) {
    if (block.kind!=="paragraph" || block.role!=="heading" ||
        !/^cv\.section\..+\.heading$/.test(block.id) || block.align!=="left" ||
        block.runs.length!==1 || /[\r\n\t]/.test(block.runs[0].text) ||
        block.list || block.flowSurface || block.leadingRule || block.ruleColor || block.bottomRule ||
        block.measuredInlineRule || block.indentMm || block.rightIndentMm) continue;
    const run=block.runs[0], style=run.style;
    const label=run.text.trim();
    if (!label || label.length>55 || style.sizePt>14) continue;
    context.font=`${style.bold ? "bold " : ""}${style.sizePt}pt "${style.font.replaceAll('"',"")}", Arial`;
    const advance=context.measureText(style.allCaps ? label.toUpperCase() : label).width*25.4/96
      + (style.trackingPt ?? 0)*label.length*25.4/72;
    // Include a small fallback-font allowance, keeping the rule outside
    // the heading ink when Word cannot load the prescribed font.
    const xMm=Math.max(20,advance*1.04+2.2);
    if (width-xMm<45) continue;
    const lead=block.beforeMm>1.5 ? Math.min(4.5,block.beforeMm-.6) : 0;
    block.measuredInlineRule={xMm,yMm:2.35+lead,widthMm:width-xMm,heightMm:["freundlich","welle","pastell"].includes(surface.template) ? .265 : ["forestFlow","monoLuxe","neon","edelDark"].includes(surface.template) ? .3 : .495,color,opacity:["freundlich","welle","pastell"].includes(surface.template) ? .5 : surface.template==="forestFlow" ? .29 : surface.template==="monoLuxe" ? .5 : .72};
    added=true;
  }
  return added;
}

type LetterRoleBox={x:number;y:number;w:number;h:number;lineHeightPt:number;fontSizePt:number;text:string;rule?:{y:number;h:number};children:{x:number;y:number;w:number;h:number;text:string;trailingWordStart?:number;lineStarts?:number[];plainWrap?:LetterWrapWitness}[]};
type LetterRoleWitness={region:{x:number;y:number;w:number;h:number;bottomMm?:number};boxes:Record<string,LetterRoleBox>}[];
type ContactHeaderBox={x:number;y:number;w:number;h:number;fontSizePt:number;lineHeightPt:number;text:string;rows:string[]};
type CvHalfField={id:string;text:string;x:number;y:number;w:number;h:number;pt:number;lh:number;starts:number[];widths:number[]};
type CvMeasuredRow={index:number;title:string;x:number;y:number;w:number;h:number;pitch:number;fields?:CvHalfField[]};
type CvMeasuredRubric={key:string;fields?:CvSidebarField[];photo?:{x:number;y:number;w:number;h:number};headingLead?:number;half:boolean;masonry?:boolean;lane?:number;pair?:number;x:number;y:number;w:number;h:number;rows:CvMeasuredRow[]};
type CvMeasuredStory={left:number;right:number;top:number;bottom:number;rubrics:CvMeasuredRubric[]};
type CvSidebarField={bullet?:boolean;align?:string;id:string;text:string;x:number;y:number;w:number;h:number;pt:number;lh:number;bold:boolean;italic:boolean;color:string;caps:boolean;trackingPt:number;starts?:number[];widths?:number[];inkX?:number};
type CvVariantArt={kind:"axis"|"heading"|"entry"|"header";x:number;y:number;w:number;h:number;color:string;border:number};
type CvMeasuredFlow={footerText?:string;art?:CvVariantArt[];main:CvMeasuredStory|null;side:CvMeasuredStory|null;free?:CvMeasuredRubric[];sidebarFields?:CvSidebarField[];mainFields?:CvSidebarField[];identity?:{x:number;y:number;w:number;h:number;trailing?:number}}[];
type ScaledCitrusField={id:string;text:string;x:number;y:number;w:number;h:number;pt:number;lh:number;bold:boolean;italic:boolean;underline:boolean;color:string;caps:boolean;trackingPt:number;before:number;after:number;lines:number};
type CvRubricRuleWitness={key:string;text:string;x:number;y:number;width:number;height:number;opacity:number;color:string;pt:number;boxHeightPt:number;trackingPt:number;bold:boolean;caps:boolean;fontFallback?:"Times New Roman"};
type SharedPersonalRow={id:string;aligned:boolean;stacked:boolean;label:string;value:string;x:number;y:number;w:number;h:number;track:number;labelX:number;valueX:number;labelY:number;valueY:number;labelH:number;valueH:number;labelPt:number;valuePt:number;labelLh:number;valueLh:number;labelBold:boolean;valueBold:boolean;labelItalic:boolean;valueItalic:boolean;labelColor:string;valueColor:string;pitch:number};
type ContactHeaderWitness=Partial<Record<"cv"|"letter",(ContactHeaderBox|null)[]>> & {cvSharedPersonalRows?:SharedPersonalRow[];cvRubricRules?:CvRubricRuleWitness[];cvCitrusFields?:ScaledCitrusField[];cvSeam?:{key:string;index:number;titles:string[];whole?:boolean;heading?:string};sidebarSeam?:{key:string;lastRow:number;lastEnd:number;nextEnd:number};cvFlow?:CvMeasuredFlow;cvPhoto?:{x:number;y:number;w:number;h:number};letterImages?:{id:string;x:number;y:number;w:number;h:number}[]};
function customHeaderGeometry(o:ReturnType<typeof normalizeDossierChromeState>["shared"]){
  return !!o.headerDifferentFirstPage||!!o.headerContentOffsetYMm||(o.headerMode==="compact"?![4,12].includes(o.headerGapMm??12):(o.headerGapMm??12)!==12)||(o.headerHeightMm!=null&&o.headerHeightMm!==(o.headerMode==="compact"?4:o.headerTextLayout==="inline"?26:32));
}
function customContactHeader(o:ReturnType<typeof normalizeDossierChromeState>["shared"]){
  return (o.headerMode==="contact"||o.headerDifferentFirstPage&&o.headerContinuationMode==="contact") && (customHeaderGeometry(o)||o.headerHeightMm==null||o.headerTextLayout==="inline"||
    !o.headerShowName||!o.headerShowAddress||!o.headerShowPhone||!o.headerShowEmail||
    !["dot","icons",undefined].includes(o.headerInlineSeparator)||!!o.headerBackgroundColor||!!o.headerTextColor||(o.headerFontSizePt!=null&&o.headerFontSizePt!==14));
}
function hasCustomSidebarLayout(project:any):boolean{
  const state=project.cv?.portableState,pct=project.cv?.design?.sidebarPct;
  if(project.cv?.design?.template!=="modern"||standaloneClassicCv("modern",state?.layout))return false;
  return state?.infoPosition==="mirrored"||(state?.infoPosition==null&&state?.mirrored===true)||
    typeof pct==="number"&&Math.abs(pct-.3)>.0001||
    Object.entries(state?.placements??{}).some(([key,value])=>Object.hasOwn(DEFAULT_CV_PLACEMENTS,key)?value!==(DEFAULT_CV_PLACEMENTS as Record<string,unknown>)[key]:value==="side");
}
export function needsStandaloneContactHeaders(project:any):boolean {
  const c=standaloneChromeState(project);
  const raw=project.cv?.portableState;
  const portableImported=project.cv?.design?.template!=="modern"&&["modern","executive"].includes(raw?.layout)&&!standaloneClassicCv(project.cv.design.template,raw?.layout);
  const customAutoSide=portableImported||hasCustomSidebarLayout(project)||raw?.photoPlacement?.mode==="right"||raw?.photoPlacement?.mode==="left"||raw?.infoPosition==="mirrored"||raw?.mirrored===true;
  const scaledCitrus=project.cv?.design?.template==="citrus"&&(
    ["bodyScale","headingScale","titleScale"].some(k=>(project.cv.design[k]??1)!==1)||
    ["untertitel","nationalitaet","geburtsort","heimatort"].some(k=>!!project.cv.data?.person?.[k]?.trim()));
  return project.cv?.design?.personalInfoAligned===false||!!(project.cv?.design?.personalInfoAligned!==false&&["geburtsdatum","geburtsort","heimatort","nationalitaet"].filter(k=>String(project.cv?.data?.person?.[k]??"").trim()).length>1)||((project.cv?.data?.sectionOrder?.[0]??"person")!=="person"&&(project.cv?.data?.sectionLayouts?.person?.positioning??"flow")==="flow")||project.cv?.data?.sectionLayouts?.person?.page===2||["minimal","timeline","editorial"].includes(raw?.layout)||project.cv?.design?.headingRule!=null || Object.values(project.cv?.data?.sectionLayouts??{}).some((v:any)=>v?.width==="half"||v?.positioning==="free") || scaledCitrus || !!project.letter?.data?.images?.some((i:any)=>["left","right","free"].includes(i.placement)) || !!customAutoSide || !!normalizeDossierPageMarginsState(project.pageMargins).cv || project.cv?.portableState?.continuationTopMarginMm!=null || project.cv?.portableState?.continuationGapMm!=null || (c.sync?customContactHeader(c.shared)||customFooterGeometry(c.shared):customContactHeader(c.cv)||customContactHeader(c.letter)||customFooterGeometry(c.cv)||customFooterGeometry(c.letter));
}
function projectCustomContactHeader(part:DocumentPart,opening:any,witnesses:(ContactHeaderBox|null)[]|undefined,force=false) {
  const o=opening.chrome;
  if(!witnesses?.length||(!customContactHeader(o)&&!force)||opening.chromeContent.headerTitle||opening.chromeContent.headerText)return;
  const strip=(value:string)=>value.replace(/\s+/g,"");
  const txt=(row:Paragraph)=>row.runs.map(r=>r.text).join("");
  const separator={dot:" · ",icons:" · ",slash:" / ",pipe:" | ",space:"   "}[o.headerInlineSeparator as "dot"|"icons"|"slash"|"pipe"|"space"]??" · ";
  const candidates=part.firstHeader
    ? [{story:part.firstHeader,witness:witnesses[0],reduced:false},{story:part.header,witness:o.headerDifferentFirstPage?witnesses[1]:witnesses[0],reduced:hasReducedContinuationHeader(o,1)}]
    : [{story:part.header,witness:witnesses[0],reduced:false}];
  const stories=candidates.filter(c=>c.witness&&c.story.length) as {story:Paragraph[];witness:ContactHeaderBox;reduced:boolean}[];
  const proposed:Paragraph[][]=[];
  for(const {story,witness,reduced} of stories){
    let rows=story;
    if(reduced){
      const fields=story.flatMap(p=>p.runs).filter(r=>r.fieldId&&["name","phone","email"].includes(r.fieldId.split(".").at(-1)!));
      if(fields.length)rows=[{...story[0],id:part.id+".header.continuation.contact",fieldControls:true,controlPlacement:"field-runs",
        runs:fields.flatMap((r,i)=>i?[{id:part.id+".header.continuation.separator:"+i,text:separator,style:r.style},r]:[r])}];
    }else if(o.headerTextLayout==="stacked"&&story.length!==witness.rows.length){
      const byKey=new Map(story.map(p=>[p.id.replace(/\.first(?=\.|$)/g,"").split(".").at(-1),p]));
      if(story.every(p=>p.runs.length===1&&["name","address","place","phone","email"].includes(p.id.replace(/\.first(?=\.|$)/g,"").split(".").at(-1)!))){
        rows=[["name"],["address","place"],["phone","email"]].flatMap(keys=>{
          const group=keys.flatMap(k=>byKey.get(k)??[]);
          if(group.length<2)return group;
          const [a,b]=group;
          return [{...a,id:a.id+".row",fieldControls:true,controlPlacement:"field-runs" as const,
            runs:[{...a.runs[0],fieldId:a.runs[0].fieldId??a.id},{id:a.id+".separator",text:separator,style:a.runs[0].style},{...b.runs[0],fieldId:b.runs[0].fieldId??b.id}]}];
        });
      }
    }
    // No field is fabricated or removed. An unfamiliar story remains native.
    if(rows.length!==witness.rows.length||!rows.every((p,i)=>strip(txt(p))===strip(witness.rows[i])))return;
    proposed.push(rows);
  }
  const ink=nativeHex(o.headerTextColor??(opening.citrusChrome&&!o.headerBackgroundColor&&!o.headerGradientColor?opening.citrusChrome.ink:opening.headerInk),"FFFFFF");
  if(!stories.length)return;
  const baseline=(reduced:boolean)=>o.headerTextLayout==="stacked"&&!reduced?1.4:1;
  const distance=Math.max(0,Math.min(...stories.map(({witness,reduced})=>witness.y-baseline(reduced))));
  for(const [i,{story,witness,reduced}] of stories.entries()){
    const inline=reduced||o.headerTextLayout==="inline",lead=baseline(reduced);
    const rows=proposed[i];story.splice(0,story.length,...rows);
    for(const p of story){
      p.beforeMm=0;p.afterMm=0;p.lineHeight=1.08;p.minimumLineHeightPt=witness.lineHeightPt;
      delete p.exactLineHeightPt;delete p.fontLineHeightFactor;
      const rightInset=210-witness.x-witness.w;
      const actualRight=Math.max(part.page.margins.right,rightInset);
      // If Word's body right margin is wider than the header inset, move
      // the left edge equally inward to preserve the Web center.
      p.indentMm=witness.x-part.page.margins.left+(inline?actualRight-rightInset:0);
      p.rightIndentMm=inline?actualRight-part.page.margins.right:0;
      p.align=inline?"center":"left";
      p.keepNext=false;
      for(const r of p.runs){
        // Main's empty separator is 3.5 digit-widths in stacked rows and
        // 5 in inline rows. A normal space is roughly half a digit width.
        if(o.headerInlineSeparator==="space"&&r.id.includes(".separator")&&!r.text.trim())
          r.text=" ".repeat(inline?10:7);
        r.style={...r.style,sizePt:witness.fontSizePt,color:ink,
          ...(r.fieldId?.endsWith(".name")||p.id.replace(/\.first(?=\.|$)/g,"").endsWith(".name")?{bold:true}:{})};
      }
      if(!inline&&p.id.replace(/\.first(?=\.|$)/g,"").endsWith(".name"))p.afterMm=.2;
    }
    if(story.length)story[0].beforeMm=Math.max(0,witness.y-lead-distance);
  }
  // Writer's searchable glyph box starts slightly below the native paragraph.
  part.page.headerDistanceMm=distance;
}

type FooterFieldStyle={sizePt:number;lineHeightPt:number;font:string;color:string;bold:boolean;italic?:boolean;underline?:boolean};
type FooterFieldBox={x:number;y:number;w:number;h:number;width:number;text:string;fieldId?:string;segments?:{text:string;fieldId?:string;style:FooterFieldStyle}[];clipped?:boolean;style:FooterFieldStyle};
function measuredChromeRuns(id:string,f:FooterFieldBox):TextRun[]{
 const segments=f.segments?.length?f.segments:[{text:f.text,fieldId:f.fieldId,style:f.style}];
 return segments.map((seg,i)=>({id:id+(segments.length===1?".run":".run:"+i),text:seg.text,...(seg.fieldId?{fieldId:seg.fieldId}:{}),style:{
  font:footerFont(seg.style.font),sizePt:seg.style.sizePt,color:cssFooterRgb(seg.style.color)??"FFFFFF",bold:seg.style.bold,italic:seg.style.italic===true,underline:seg.style.underline===true}}));
}
type ChromeEdge={x:number;y:number;w:number;h:number;color:string};
type FooterPageWitness={box:{x:number;y:number;w:number;h:number};mode:string;background:string;gradient:string;fields:FooterFieldBox[];bodyBottomMm?:number;edge?:ChromeEdge;measured?:boolean};
type FooterWitness=Partial<Record<"cv"|"letter",(FooterPageWitness|null)[]>> & {headers?:Partial<Record<"cv"|"letter",(FooterPageWitness|null)[]>>};
function customFooterGeometry(o:ReturnType<typeof normalizeDossierChromeState>["shared"]){
  return o.footerMode!=="compact"||(o.footerHeightMm!=null&&o.footerHeightMm!==4)||!!o.footerBackgroundColor||!!o.footerGradientColor||
    !!o.footerTextColor||o.footerFontSizePt!=null||!!o.footerContentOffsetYMm;
}
export function needsStandaloneFooters(project:any){
  const c=standaloneChromeState(project);
  const content=(part:"cv"|"letter")=>project[part]?.design?.chromeContent;
  const custom=(part:"cv"|"letter")=>{const o=c.sync?c.shared:c[part],v=content(part);return customFooterGeometry(o)||!!o.textFont||!!o.borderEnabled||!!o.borderOverride||
    !!(v?.headerTitleEnabled||v?.headerTextEnabled||v?.footerTitleEnabled||v?.footerTextEnabled);};
  return custom("cv")||custom("letter");
}
function cssFooterRgb(value:string){
  const m=/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i.exec(value);
  if(!m||m[4]!==undefined&&+m[4]===0)return undefined;
  return m.slice(1,4).map(v=>Math.max(0,Math.min(255,+v)).toString(16).padStart(2,"0")).join("").toUpperCase();
}
// Transfer only the measured personal-detail grid to normal editable Word
// cells. The existing semantic body/contact fields remain owned by their
// original story. Never split unrecognised paragraphs, or discard text.
function applySharedPersonalTrack(part:DocumentPart,rows:SharedPersonalRow[],measuredCitrus=false){
  if(!rows.length)return;
  const fail=()=>{throw Error("Der gemeinsame Abstand der persönlichen Angaben konnte für Word nicht sicher übernommen werden.");};
  const norm=(v:string)=>v.normalize("NFKC").replace(/\s+/g,"");
  const first=rows[0],aligned=first.aligned,stacked=first.stacked,ids=new Set(rows.map(r=>r.id));
  if(ids.size!==rows.length||rows.some(r=>!/^cv\.person\.(geburtsdatum|geburtsort|heimatort|nationalitaet)$/.test(r.id)||
    ![r.x,r.y,r.w,r.h,r.track,r.pitch,r.labelPt,r.valuePt,r.labelLh,r.valueLh].every(Number.isFinite)||
    r.aligned!==aligned||r.stacked!==stacked||aligned&&!stacked&&(r.track<5||r.w-r.track<5||Math.abs(r.track-first.track)>.5)||stacked&&(r.track<0||r.w-r.track<5)||r.h<=0||r.labelPt<=0||r.valuePt<=0||r.labelLh<=0||r.valueLh<=0||Math.abs(r.w-first.w)>.5))return fail();
  const paragraphs=walkBlocks(part.blocks).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(t=>t.text.trim()));
  const pairs=rows.map(r=>{
    const p=paragraphs.filter(p=>p.id===r.id||(measuredCitrus&&p.id===r.id+".row"&&
      p.runs.some(run=>run.fieldId===r.id)&&p.runs.some(run=>run.fieldId===r.id+".label"))),l=paragraphs.filter(p=>p.id===r.id+".label");
    if(p.length!==1||l.length>1)return fail();
    const value=p[0],label=l[0],old=value.runs.map(t=>t.text).join("");
    if(label?norm(old)!==norm(r.value)||norm(label.runs.map(t=>t.text).join(""))!==norm(r.label):norm(old)!==norm(r.label+r.value))return fail();
    return {r,value,label};
  });
  function paragraph(source:Paragraph,id:string,text:string,r:SharedPersonalRow,kind:"label"|"value"):Paragraph{
    const style={...source.runs[kind==="value"?source.runs.length-1:0].style,
      sizePt:kind==="label"?r.labelPt:r.valuePt,bold:kind==="label"?r.labelBold:r.valueBold,italic:kind==="label"?r.labelItalic:r.valueItalic,
      color:cssFooterRgb(kind==="label"?r.labelColor:r.valueColor)??source.runs[0].style.color};
    if(kind==="label"){style.underline=false;}
    return {kind:"paragraph",id,role:"body",runs:[{id:id+".shared",text,style,...(kind==="value"?{fieldId:id}:{})}],
      align:"left",beforeMm:0,afterMm:0,lineHeight:1,exactLineHeightPt:Math.max(kind==="label"?r.labelPt:r.valuePt,(kind==="label"?r.labelLh:r.valueLh)-1),
      keepNext:false,keepLines:false};
  }
  const nativeRows=pairs.map(({r,value,label})=>{
    const l=paragraph(label??value,r.id+".label",r.label,r,"label"),v=paragraph(value,r.id,r.value,r,"value");
    // Reserve the actual growable row pitch, including wrapping. Word's
    // mandatory cell-end paragraph adds one point of native reading space.
    const pitch=Math.max(r.h,r.pitch);
    if(stacked){
      l.exactLineHeightPt=r.labelLh;l.afterMm=Math.max(0,r.valueY-r.labelY-r.labelH);v.indentMm=r.track;
      return {cells:[[l,v]],keepTogether:true,minimumHeightMm:Math.max(.3,pitch-25.4/72)};
    }
    if(!aligned){
      const labelRun={...l.runs[0],text:r.label+" "};
      // The browser uses Cabin for the friendly family; the editable
      // native equivalent Trebuchet has wider labels. With the shared
      // track OFF there is no stable value column to absorb that change.
      // Compensate the label's character advance, not its point size.
      if(measuredCitrus&&labelRun.style.font==="Trebuchet MS")
        labelRun.style={...labelRun.style,trackingPt:(labelRun.style.trackingPt??0)-r.labelPt*.06};
      const combined={...v,runs:[labelRun,...v.runs]};
      return {cells:[[combined]],keepTogether:true,minimumHeightMm:Math.max(.3,pitch-25.4/72)};
    }
    return {cells:[[l],[v]],keepTogether:true,minimumHeightMm:Math.max(.3,pitch-25.4/72)};
  });
  const makeTable=(base?:Extract<DocBlock,{kind:"table"}>):Extract<DocBlock,{kind:"table"}>=>({
    kind:"table",id:base?.id??"cv.person.shared-contact-track",widths:aligned&&!stacked?[1,1]:[1],...(aligned&&!stacked?{columnWidthsMm:[first.track,null]}:{}),
    ...(part.layout.mode==="classic"?{widthMm:first.w,indentMm:base?.indentMm??Math.max(0,first.x-part.page.margins.left)}:{}),
    ...(base?.afterMm!==undefined?{afterMm:base.afterMm}:{}),
    rows:nativeRows,decoration:{borderColor:base?.decoration?.borderColor??"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0}
  });
  let done=false;
  const visit=(items:DocBlock[])=>{
    if(done)return;
    for(let i=0;i<items.length;i++){
      const b=items[i];
      if(b.kind==="paragraph"&&b===pairs[0].value&&pairs.every(p=>!p.label)){
        const sequence=items.slice(i,i+pairs.length);
        if(sequence.length!==pairs.length||!sequence.every((p,j)=>p===pairs[j].value))return fail();
        const table=makeTable();
        if(measuredCitrus&&pairs.every(p=>p.value.id===p.r.id+".row")){
          // The measured Citrus flow has already reserved the inter-rubric
          // clearance. Keep it when replacing its verified editable runs.
          table.indentMm=pairs[0].value.indentMm??table.indentMm;
          table.afterMm=pairs.at(-1)?.value.afterMm??0;
          // Cabin's longest ordinary detail label is narrower than its
          // native Trebuchet counterpart. Preserve the visible gap without
          // shrinking type: allow a small native-only reserve on roomy
          // single-line aligned identity columns (within the 2 mm budget).
          if(aligned&&!stacked&&first.w-first.track>=35&&rows.every(r=>r.value.length<=24))
            table.columnWidthsMm=[first.track+1.25,null];
        }
        items.splice(i,sequence.length,table);done=true;return;
      }
      if(b.kind==="table"){
        // Classic Citrus already has a distinct native label/value grid.
        // Reuse it only when ALL its cells are the exact semantic rows.
        const fields=walkBlocks([b]).filter((t):t is Paragraph=>t.kind==="paragraph"&&t.runs.some(x=>x.text.trim()));
        if(fields.length===pairs.length*2&&pairs.every(p=>p.label&&fields.includes(p.label)&&fields.includes(p.value))){
          const strict=b.rows.length===pairs.length&&b.rows.every((r,j)=>r.cells.length===2&&r.cells[0].length===1&&r.cells[1].length===1&&r.cells[0][0]===pairs[j].label&&r.cells[1][0]===pairs[j].value);
          if(strict){items.splice(i,1,makeTable(b));done=true;return;}
        }
        for(const row of b.rows)for(const cell of row.cells)visit(cell);
      }else if(b.kind==="section"||b.kind==="entry"||b.kind==="group")visit(b.blocks);
      if(done)return;
    }
  };
  visit(part.blocks);if(!done)return fail();
}
function footerFont(css:string){
  const first=css.split(",")[0].replace(/["']/g,"").trim().toLowerCase();
  return wordFont(first.includes("cabin")||first.includes("trebuchet")?"freundlich":(first.includes("times")||first.includes("compatible serif"))?"times":first.includes("georgia")?"serif":first.includes("verdana")?"humanist":first.includes("courier")?"maschine":first.includes("impact")?"plakativ":first.includes("narrow")?"schmal":"sans","Arial");
}
function footerPaintFill(witness:FooterPageWitness):DecorativeShape["fill"]|undefined{
  const color=cssFooterRgb(witness.background);
  if(!color)return undefined;
  const matches=[...witness.gradient.matchAll(/rgba?\([^)]*\)(?:\s+(\d+(?:\.\d+)?)%)?/g)];
  const angle=Number(/linear-gradient\(([-\d.]+)deg/.exec(witness.gradient)?.[1]??90);
  if(matches.length>=2){
    const stops=matches.map((m,i)=>({color:cssFooterRgb(m[0])??color,offsetPct:m[1]===undefined?i*100/(matches.length-1):Number(m[1])}));
    // CSS permits hard stops (e.g. Cove). The native renderer requires
    // increasing positions. Preserve the edge using a hundredth of a percent.
    for(let i=1;i<stops.length;i++)if(stops[i].offsetPct<=stops[i-1].offsetPct)stops[i].offsetPct=Math.min(100,stops[i-1].offsetPct+.01);
    return {color:stops[0].color,angleDeg:angle,stops};
  }
  return {color};
}
function projectMeasuredFooter(native:DocumentPart,opening:any,pages:(FooterPageWitness|null)[]|undefined,attachments:string[]){
  const o=opening?.chrome;if(!o||!pages?.length)return false;
  const customText=!!(opening.chromeContent.footerTitle||opening.chromeContent.footerText);
  if(!customFooterGeometry(o)&&!customText&&!(o.textFont&&pages.some(p=>p?.fields.length)))return false;
  const scoped=native.id==="letter"&&o.footerMode==="details"&&pages.length>1;
  if(scoped&&!native.footerPageScoped)
    throw Error("Die Beilagen-Fusszeile kann bei diesem mehrseitigen Brief noch nicht sicher in Word platziert werden. Nutze PDF oder einen Brief mit normalen Absätzen.");
  const last=pages.at(-1);
  if(native.id==="letter"&&o.footerMode==="details"&&!opening.chromeContent.footerTitle?.trim()&&!opening.chromeContent.footerText?.trim()){
    const expected=attachments.length?(o.footerTextLayout==="stacked"?["Beilagen",...attachments]:["Beilagen",attachments.join(" · ")]):[];
    const actual=last?.fields.map(f=>f.text)??[];
    if(JSON.stringify(expected)!==JSON.stringify(actual))throw Error("Die Beilagen-Fusszeile entspricht nicht dem gespeicherten Dossier.");
  }
  // A measured native footer owns its surface instead of a reserve-sized
  // legacy band in the header story. Template-independent art remains.
  const legacy=(a:{id:string})=>/\.(?:footer(?:[-.]|$)|compact\.footer(?:[-.]|$))/.test(a.id);
  const ownsSurface=customFooterGeometry(o);
  if(ownsSurface){
    native.artwork=native.artwork.filter(a=>!legacy(a));
    native.headerShapes=native.headerShapes?.filter(a=>!legacy(a));
  }
  native.footer=[];if(native.firstFooter)native.firstFooter=[];
  native.footerFrames=[];native.footerShapes=[];native.page.footerDistanceMm=0;
  native.pagePaintComposition="single-asset";native.paintOrder="layer";
  delete native.firstPageChromePaintOwner;
  const variants=scoped?[{witness:pages[0],pageRole:"earlier" as const},{witness:last,pageRole:"last" as const}]:[{witness:pages[0],pageRole:undefined}];
  for(const {witness,pageRole} of variants){
    if(!witness)continue;
    const suffix=pageRole?"."+pageRole:"",fill=footerPaintFill(witness);
    if(ownsSurface&&fill&&witness.box.h>0.2){
      const h=Math.min(40,witness.box.h);
      native.footerShapes.push({kind:"decorative-shape",id:native.id+".standalone.measured-footer.surface"+suffix,semanticText:false,shape:"rect",
        xMm:0,yMm:297-h,widthMm:210,heightMm:h,fill,radiusMm:0,opacity:1,stroke:{color:"000000",widthMm:0},...(pageRole?{pageRole}:{})});
    }
    for(const [i,f] of witness.fields.entries()){
      if(f.clipped||![f.x,f.y,f.w,f.h,f.width,f.style.sizePt,f.style.lineHeightPt].every(Number.isFinite)||
        f.y<witness.box.y-1.7||f.y+f.h>297+1.7||f.x<0||f.x+f.w>210+.5)
        throw Error("Der Fusszeilentext passt nicht in die gewählte Höhe. Vergrössere die Fusszeile oder verkleinere die Schrift.");
      const id=native.id+".standalone.footer"+suffix+"."+i;
      const row:Paragraph={kind:"paragraph",id:id+".text",role:"contact",runs:measuredChromeRuns(id,f),
        align:"left",beforeMm:0,afterMm:0,lineHeight:1.3,minimumLineHeightPt:f.style.lineHeightPt,keepNext:false,keepLines:true};
      native.footerFrames.push({kind:"paragraph-frame",id,xMm:f.x,yMm:Math.max(0,f.y-.8),widthMm:Math.min(210-f.x,Math.max(f.width,f.w)+1.2),paragraphs:[row],wrapMode:"none",...(pageRole?{pageRole}:{})});
    }
  }
  if(!scoped){
    const bottom=pages[0]?.bodyBottomMm;
    if(bottom!=null&&Number.isFinite(bottom))native.page.margins.bottom=Math.max(bottom,native.id==="cv"?(pages[0]?.box.h??0)+1:0);
    else if(o.footerMode==="none")native.page.margins.bottom=Math.min(native.page.margins.bottom,10);
  }
  if(native.id==="letter"&&o.footerMode==="details")
    native.blocks=native.blocks.filter(b=>b.id!=="letter.attachments-heading"&&!b.id.startsWith("letter.attachment:"));
  return true;
}
function projectMeasuredChromeDetails(native:DocumentPart,opening:any,headers:(FooterPageWitness|null)[]|undefined,footers:(FooterPageWitness|null)[]|undefined){
  const o=opening?.chrome;if(!o)return false;
  let changed=false;
  const measured=headers?.some(h=>h?.measured);
  if(measured&&headers?.length){
    const makeFrame=(f:FooterFieldBox,i:number,repeat:"first"|"continuation")=>{
      if(f.clipped||![f.x,f.y,f.w,f.h,f.width,f.style.sizePt,f.style.lineHeightPt].every(Number.isFinite)||f.x<0||f.x+f.w>210+.5)
        throw Error("Der Kopfzeilentext ist zu lang für die gewählte Breite. Kürze den Text oder verkleinere die Schrift für Word.");
      const id=native.id+".standalone.header-detail."+repeat+"."+i;
      const row:Paragraph={kind:"paragraph",id:id+".text",role:"contact",runs:measuredChromeRuns(id,f),
        align:"left",beforeMm:0,afterMm:0,lineHeight:1.08,minimumLineHeightPt:f.style.lineHeightPt,keepNext:false,keepLines:true};
      return {kind:"paragraph-frame" as const,id,xMm:Math.max(0,f.x),yMm:Math.max(0,f.y-.65),
        widthMm:Math.min(210-f.x,Math.max(f.width,f.w)+1.3),paragraphs:[row],wrapMode:"none" as const,repeat};
    };
    const first=headers[0],follow=o.headerDifferentFirstPage?headers[1]:first;
    native.headerFrames=[];
    if(first?.measured){
      native.headerFrames.push(...first.fields.map((f,i)=>makeFrame(f,i,"first")));
      // Measured editable header frames have explicit first/continuation
      // ownership even when both pages share one visual design.
      native.firstHeader=[];
      native.headerImages=[];
    }
    if(follow?.measured){
      native.headerFrames.push(...follow.fields.map((f,i)=>makeFrame(f,i,"continuation")));
      native.header=[];
    }else if(!o.headerDifferentFirstPage)native.header=[];
    if(o.headerDifferentFirstPage&&native.firstHeader&&headers.length===1){
      // The explicit follow-up mode remains native for future edits; no
      // invented second-page geometry is emitted on a single-sheet dossier.
      if(o.headerContinuationMode==="none")native.header=[];
    }
    native.page.headerDistanceMm=0;
    delete native.firstPageChromePaintOwner;
    changed=true;
  }
  if(o.borderEnabled&&(headers?.some(h=>h?.edge)||footers?.some(f=>f?.edge))){
    // Main has two horizontal lines, never a Word page-border rectangle.
    delete native.chrome.borderColor;
    const oldEdge=(a:{id:string})=>/(?:\.header-edge|\.footer-edge|\.standalone\.measured-edge)/.test(a.id);
    native.headerShapes=native.headerShapes?.filter(a=>!oldEdge(a));
    native.footerShapes=native.footerShapes?.filter(a=>!oldEdge(a));
    native.artwork=native.artwork.filter(a=>!oldEdge(a));
    const line=(edge:ChromeEdge,id:string,extra:Partial<DecorativeShape>={}):DecorativeShape=>({
      kind:"decorative-shape",id:native.id+".standalone.measured-edge."+id,semanticText:false,shape:"rect",
      xMm:Math.max(0,edge.x),yMm:Math.max(0,edge.y),widthMm:Math.min(210-edge.x,edge.w),heightMm:edge.h,
      fill:{color:cssFooterRgb(edge.color)??"64748B"},radiusMm:0,opacity:1,stroke:{color:"000000",widthMm:0},...extra});
    const first=headers?.[0]?.edge,follow=o.headerDifferentFirstPage?headers?.[1]?.edge:first;
    if(o.headerDifferentFirstPage){
      if(first)native.headerShapes=[...(native.headerShapes??[]),line(first,"header-first",{repeat:"first"})];
      if(follow)native.headerShapes=[...(native.headerShapes??[]),line(follow,"header-continuation",{repeat:"continuation"})];
    }else if(first)native.headerShapes=[...(native.headerShapes??[]),line(first,"header")];
    const scoped=native.footerPageScoped&&footers&&footers.length>1;
    if(scoped){
      const earlier=footers?.[0]?.edge,last=footers?.at(-1)?.edge;
      if(earlier)native.footerShapes=[...(native.footerShapes??[]),line(earlier,"footer-earlier",{pageRole:"earlier"})];
      if(last)native.footerShapes=[...(native.footerShapes??[]),line(last,"footer-last",{pageRole:"last"})];
    }else if(footers?.[0]?.edge)native.footerShapes=[...(native.footerShapes??[]),line(footers[0].edge,"footer")];
    native.paintOrder="layer";native.pagePaintComposition="single-asset";delete native.firstPageChromePaintOwner;changed=true;
  }
  return changed;
}
/** Create editable Word sections only at the observed whole-rubric/row
 * boundaries. The saved data is not rewritten, and no screenshot owns text. */
function projectMeasuredCvMargins(part:DocumentPart,flow:CvMeasuredFlow,preserveSidebarContinuationBase=false,reorderMeasuredRubrics=false){
  if(!flow.length||!flow.every(p=>p.main))return false;
  const fail=()=>{throw Error("Die gewählten Folgeseitenränder lassen sich bei dieser Rubrik nicht sicher in Word abbilden. Nutze PDF oder wähle einen kleineren Abstand.");};
  const n=flow.length,normalized=(s:string)=>s.replace(/\s+/g," ").trim();
  const semanticSignature=(blocks:DocBlock[])=>walkBlocks(blocks).flatMap(b=>
    b.kind==="paragraph"&&b.runs.some(r=>r.text.trim())?[b.id+"\t"+b.runs.map(r=>r.text).join("")]:
    b.kind==="image"?[b.id+"\timage"]:[]).sort().join("\n");
  const originalContent=semanticSignature(part.blocks);
  const verify=()=>{if(originalContent!==semanticSignature(part.blocks))return fail();return true;};
  const margin=(i:number)=>{const m=flow[i].main!;return {leftMm:m.left,rightMm:m.right,topMm:m.top,bottomMm:m.bottom};};
  const split=(blocks:DocBlock[],story:"main"|"side"):DocBlock[][]=>{
    const out=Array.from({length:n},()=>[] as DocBlock[]);
    for(const block of blocks){
      if(block.kind==="page-break"||block.id==="cv.firstPageLead")continue;
      if(block.kind==="table"&&/^cv\.sidebar\.(main|side)-story(?:\.continuation)?$/.test(block.id)){
        const row=block.rows[0];if(!row||row.cells.length!==1)return fail();
        split(row.cells[0],story).forEach((items,i)=>{if(items.length)out[i].push({...block,id:i?block.id+".margin."+i:block.id,rows:[{...row,cells:[items]}]});});
        continue;
      }
      if(block.kind!=="section"){out[0].push(block);continue;}
      const key=block.id.replace(/^cv\.section\./,"");
      const appearances=flow.map((p,i)=>({i,r:p[story]?.rubrics.find(r=>r.key===key)})).filter(x=>x.r);
      if(!appearances.length){
        if(key==="person"||key==="kontakt"){out[0].push(block);continue;}
        // Empty/hidden sections can carry no semantic text.
        if(walkBlocks([block]).some(p=>p.kind==="paragraph"&&p.runs.some(r=>r.text.trim())))return fail();
        out[0].push(block);continue;
      }
      if(appearances.length===1){out[appearances[0].i].push({...block,startPage:1});continue;}
      const observed=appearances.flatMap(({i,r})=>r!.rows.map(row=>({...row,page:i})));
      // A deliberately narrow reading rail can also split a full-width list at
      // a complete semantic entry. Apply the same verified row identity rule
      // as Masonry; never split inside or drop an editable item.
      const masonryLists=["hobbys","staerken","sprachen","referenzen"].includes(key)&&
        (appearances.every(x=>x.r?.masonry)||(part.layout.mode==="sidebar"&&story==="side"));
      if((!["schule","erfahrung"].includes(key)&&!masonryLists)||block.blocks.length!==observed.length||
        observed.some((row,i)=>row.index!==i||!walkBlocks([block.blocks[i]]).some(p=>p.kind==="paragraph"&&(masonryLists?normalized(row.title).includes(normalized(p.runs.map(r=>r.text).join(""))):p.id.endsWith(".title")&&normalized(p.runs.map(r=>r.text).join(""))===normalized(row.title)))))return fail();
      for(const {i} of appearances){
        const children=block.blocks.filter((_,j)=>observed[j].page===i);
        if(children.length)out[i].push({...block,id:i===appearances[0].i?block.id:block.id+".margin."+i,heading:i===appearances[0].i?block.heading:undefined,startPage:1,blocks:children});
      }
    }
    if(reorderMeasuredRubrics)for(const [i,blocks] of out.entries()){
      const order=flow[i][story]?.rubrics.map(r=>r.key)??[];
      const rank=(b:DocBlock)=>b.kind==="section"?order.indexOf(b.id.replace(/^cv\.section\./,"").replace(/\.margin\.\d+$/,"")):-1;
      const positions=blocks.map((b,index)=>({b,index})).filter(({b})=>rank(b)>=0);
      const sorted=positions.map(({b})=>b).sort((a,b)=>rank(a)-rank(b));
      positions.forEach(({index},j)=>blocks[index]=sorted[j]);
    }
    return out;
  };
  if(part.layout.mode==="classic"){
    const first=margin(0);
    // Existing native title/grid uses the same physical A4 body inset.
    part.page.margins={top:first.topMm!,left:first.leftMm,right:first.rightMm,bottom:first.bottomMm!};
    // The portrait's editable contact grid may have been constructed using
    // the old template insets. Reflow the grid into the measured new width;
    // retain the rail and all fields rather than overflow the physical page.
    const width=210-first.leftMm-first.rightMm;
    for(const block of walkBlocks(part.blocks)){
      if(block.kind!=="table"||block.position||!["cv.person.contact","cv.person.details"].includes(block.id)||!block.widthMm)continue;
      const available=width-(block.indentMm??0);
      if(available<30)return fail();
      if(block.widthMm>available)block.widthMm=available;
    }
    if(n>1){
      const pages=split(part.blocks,"main");
      if(pages.some((p,i)=>!p.length&&!flow[i].free?.length))return fail();
      part.blocks=pages.flatMap((items,i)=>i?[{kind:"page-break" as const,id:"cv.margin.page."+(i+1),pageBreakBefore:true,continuationMargin:margin(i)},...items]:items);
      delete part.layout.pagination;
    }
    return verify();
  }
  if(part.layout.mode!=="sidebar")return fail();
  if(n===1)return true;
  const table=part.blocks.find(b=>b.kind==="table"&&b.id==="cv.sidebar");
  if(table?.kind!=="table"||table.rows.length!==1)return fail();
  const row=table.rows[0],sideIndex=part.layout.side==="right"?2:0,mainIndex=2-sideIndex;
  const following=part.blocks.filter(b=>b.kind==="table"&&b.id==="cv.sidebar.continuation");
  // The existing explicit page-two model already owns actual semantic
  // sections in another table. Include both stories before re-partitioning.
  // Otherwise a page-margin edit could silently discard assigned rubrics.
  const combined=(index:number)=>{
    const children=[...row.cells[index]];
    for(const next of following){
      if(next.kind!=="table"||next.rows.length!==1||next.rows[0].cells.length!==row.cells.length)return fail();
      for(const child of next.rows[0].cells[index]){
        if(child.kind==="table"&&/\.continuation$/.test(child.id)){
          const prior=children.find(b=>b.kind==="table"&&b.id===child.id.replace(/\.continuation$/,""));
          if(prior?.kind==="table"&&prior.rows.length===1&&child.rows.length===1&&prior.rows[0].cells.length===1&&child.rows[0].cells.length===1){
            prior.rows[0].cells[0]=[...prior.rows[0].cells[0],...child.rows[0].cells[0]];continue;
          }
        }
        children.push(child);
      }
    }
    return children;
  };
  const sides=split(combined(sideIndex),"side"),mains=split(combined(mainIndex),"main");
  const firstTop=flow[0].main!.top;
  const pages=Array.from({length:n},(_,i)=>{
    const cells=[...row.cells];cells[sideIndex]=sides[i];cells[mainIndex]=mains[i];
    if(!cells.some(c=>c.length)&&!flow[i].free?.length)return fail();
    return {...table,id:i?"cv.sidebar.margin."+i:table.id,...(i?{bodyBoundary:undefined,bodyBoundaryLeadByCellMm:undefined,columnRounding:undefined}:{}),rows:[{...row,cells}]};
  });
  const base=part.page.margins;
  const seams=pages.flatMap((p,i)=>i?[{kind:"page-break" as const,id:"cv.sidebar.margin.page."+(i+1),pageBreakBefore:true,
    continuationMargin:{leftMm:base.left,rightMm:base.right,topMm:Math.max(0,base.top+flow[i].main!.top-(preserveSidebarContinuationBase?flow[1].main!.top:firstTop)),bottomMm:Math.max(0,flow[i].main!.bottom)}},p]:[p]);
  const index=part.blocks.indexOf(table);part.blocks=[...part.blocks.slice(0,index).filter(b=>b.kind!=="page-break"),...seams,
    ...part.blocks.slice(index+1).filter(b=>b.kind!=="page-break"&&!(b.kind==="table"&&b.id.startsWith("cv.sidebar.continuation")))];
  delete part.layout.pagination;
  return verify();
}
/** Detach the exact semantic rubrics before measuring the two flowing
 * stories, then attach fully editable page-positioned tables after each
 * physical body. Free tables must not precede the native section-start
 * owner, and an unsafe overlap must fail instead of moving text silently. */
function prepareMeasuredSidebarFree(part:DocumentPart,flow:CvMeasuredFlow,keys:Set<string>,photo?:{x:number;y:number;w:number;h:number}){
  if(part.layout.mode!=="sidebar"||!keys.size||!flow.length)return null;
  // Hidden or empty saved free rubrics remain in the dossier, but have
  // no visible semantic block to move in this particular export.
  keys=new Set([...keys].filter(key=>flow.some(page=>page.free?.some(r=>r.key===key))));
  if(!keys.size)return null;
  type Section=Extract<DocBlock,{kind:"section"}>;
  const fail=()=>{throw Error("Die freie Rubrikposition lässt sich in Word nicht sicher abbilden. Verschiebe die Rubrik oder wähle automatische Positionierung.");};
  const found=new Map<string,Section>();
  const norm=(s:string)=>s.normalize("NFKC").replace(/\s+/g,"").toLocaleLowerCase("de-CH");
  const signature=(blocks:DocBlock[])=>walkBlocks(blocks).flatMap(b=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim())?[b.id+"\t"+norm(b.runs.map(r=>r.text).join(""))]:b.kind==="image"?[b.id+"\timage"]:[]).sort().join("\n");
  const original=signature(part.blocks);
  const remove=(items:DocBlock[])=>items.filter(b=>{
    if(b.kind==="section"&&keys.has(b.id.replace(/^cv\.section\./,""))){
      const key=b.id.replace(/^cv\.section\./,"");
      if(found.has(key))return fail();found.set(key,b);return false;
    }
    if(b.kind==="table")for(const row of b.rows)row.cells=row.cells.map(remove);
    else if(b.kind==="entry"||b.kind==="group")b.blocks=remove(b.blocks);
    return true;
  });
  part.blocks=remove(part.blocks);
  const additions=flow.map((page,i)=>{
    const tables:DocBlock[]=[];
    for(const r of (page.free??[]).filter(r=>keys.has(r.key))){
      const src=found.get(r.key);if(!src||!keys.has(r.key))return fail();found.delete(r.key);
      if(!r.fields?.length||r.x<0||r.y<0||r.w<20||r.x+r.w>210.1||r.y+r.h>297.1)return fail();
      const overlap=(b:{x:number;y:number;w:number;h:number})=>Math.max(0,Math.min(r.x+r.w,b.x+b.w)-Math.max(r.x,b.x))*Math.max(0,Math.min(r.y+r.h,b.y+b.h)-Math.max(r.y,b.y));
      if([...(page.main?.rubrics??[]),...(page.side?.rubrics??[]),...(page.free??[]).filter(v=>v!==r),...(i===0&&photo?[photo]:[]),...(page.mainFields??[]).filter(f=>f.id==="cv.documentTitle"||f.id==="cv.person.name"||f.id==="cv.person.subtitle")].some(v=>overlap(v)>1))return fail();
      const ps=walkBlocks([src]).filter((p):p is Paragraph=>p.kind==="paragraph"&&p.runs.some(t=>t.text.trim()));
      if(ps.length!==r.fields.length||ps.some(p=>p.runs.length!==1))return fail();
      const used=new Set<string>(),pairs=ps.map(p=>{
        const f=r.fields!.find(v=>v.id===p.id&&norm(v.text)===norm(p.runs[0].text))??
          r.fields!.find(v=>!used.has(v.id)&&norm(v.text)===norm(p.runs[0].text));
        if(!f||used.has(f.id))return fail();used.add(f.id);return {p,f};
      });
      const rowOf=(f:CvSidebarField)=>r.rows.find(row=>row.fields?.some(v=>v.id===f.id));
      if(pairs.some(({f},j)=>j>0&&f.y<pairs[j-1].f.y-.1&&rowOf(f)!==rowOf(pairs[j-1].f)))return fail();
      const fieldByParagraph=new Map(pairs.map(({p,f})=>[p,f]));
      for(const [j,{p,f}] of pairs.entries()){
        const run=p.runs[0],color=cssFooterRgb(f.color);
        if(![f.pt,f.lh,f.x,f.y,f.h].every(Number.isFinite)||f.pt<=0||f.lh<=0)return fail();
        run.style={...run.style,sizePt:f.pt,bold:f.bold,italic:f.italic,allCaps:f.caps,trackingPt:f.trackingPt,...(color?{color}:{})};
        p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;delete p.flowSurface;
        p.beforeMm=j===0?Math.max(0,f.y-r.y):0;
        p.afterMm=pairs[j+1]?Math.max(0,pairs[j+1].f.y-f.y-f.h):0;
        delete p.bottomRule;delete p.ruleColor;delete p.leadingRule;
        const ink=f.inkX??f.x;
        if(f.bullet){p.list="bullet";p.listGroupId="cv.section."+r.key+".free-list";p.listIndentMm=Math.max(.5,ink-r.x);p.indentMm=0;}
        else{delete p.list;delete p.listGroupId;delete p.listIndentMm;delete p.listMarkerStyle;p.indentMm=Math.max(0,f.x-r.x);}
        p.align=f.align==="justify"?"justify":f.align==="center"?"center":f.align==="right"?"right":"left";
        if(run.text===f.text&&f.starts.length>1){
          const offsets=[...f.starts,run.text.length];
          run.text=offsets.slice(0,-1).map((a,k)=>run.text.slice(a,offsets[k+1]).trim()).join("\n");
        }
        const natural=Math.max(...f.widths)*Math.round(f.pt*2)/2/f.pt;
        const scale=Math.floor(100*(f.w-.25)/natural);
        if(scale>=96&&scale<100)run.style={...run.style,horizontalScalePct:scale};
      }
      // Move editable dated/language content into the observed row cells.
      // The field positions inside a nested table are relative to its cell,
      // not to the free overlay's page x coordinate.
      for(const entry of src.blocks)if(entry.kind==="entry"&&r.key==="sprachen"){
        const children=entry.blocks.filter((b):b is Paragraph=>b.kind==="paragraph"&&fieldByParagraph.has(b));
        if(children.length===2){
          const a=fieldByParagraph.get(children[0])!,b=fieldByParagraph.get(children[1])!;
          if(b.x-a.x>10&&Math.abs(a.y-b.y)<2){
            entry.blocks=[{kind:"table",id:entry.id+".freeLanguage",widths:[1,1],columnWidthsMm:[b.x-a.x,null],
              rows:[{cells:[[children[0]],[children[1]]],keepTogether:true}],decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0}}];
          }
        }
      }
      for(const table of walkBlocks([src])){
        if(table.kind!=="table"||!/(?:\.dateTrack|\.freeLanguage)$/.test(table.id)||table.rows.length!==1||table.rows[0].cells.length!==2)continue;
        const row=table.rows[0],groups=row.cells.map(c=>walkBlocks(c).filter((p):p is Paragraph=>p.kind==="paragraph"&&fieldByParagraph.has(p)));
        const a=fieldByParagraph.get(groups[0][0]),b=fieldByParagraph.get(groups[1][0]);
        if(!a||!b||b.x-a.x<5||b.x-a.x>r.w-10)return fail();
        const measured=rowOf(a);if(!measured)return fail();
        table.columnWidthsMm=[b.x-a.x,null];table.indentMm=0;table.afterMm=0;
        table.decoration={...(table.decoration??{borderColor:"FFFFFF",borderWidthMm:0,paddingYMm:0}),paddingXMm:0};
        row.minimumHeightMm=Math.max(0,measured.pitch-.35);
        for(const group of groups){
          const origin=fieldByParagraph.get(group[0])!;
          for(const [j,p] of group.entries()){
            const f=fieldByParagraph.get(p)!;
            p.indentMm=Math.max(0,f.x-origin.x);p.beforeMm=j===0?Math.max(0,f.y-measured.y):0;
            const next=group[j+1]&&fieldByParagraph.get(group[j+1]);
            p.afterMm=next?Math.max(0,next.y-f.y-f.h):0;
          }
        }
      }
      // A native Sidebar body is one physical table even where its main
      // cell is empty but the rail contains text. A floating table crossing
      // that body's rectangle can displace it to the next page. In that
      // case keep the same editable text in the exact page-relative frames
      // of its independently measured columns, with no text wrapping
      // around the frames. All original semantic paragraph IDs survive.
      const bodyEnd=Math.max(0,...(page.main?.rubrics??[]).map(b=>b.y+b.h),...(page.side?.rubrics??[]).map(b=>b.y+b.h+(page.side?.bottom??0)));
      const unmodeledColumns=r.key==="referenzen"&&r.fields.some(f=>r.fields!.some(v=>Math.abs(v.y-f.y)<.5&&Math.abs(v.x-f.x)>10));
      if(r.y<bodyEnd||unmodeledColumns){
        const tracks:{x:number;fields:typeof pairs}[]=[];
        for(const pair of pairs){
          const x=pair.p.list?r.x:pair.f.x;
          let track=tracks.find(t=>Math.abs(t.x-x)<.25);
          if(!track){track={x,fields:[]};tracks.push(track);}track.fields.push(pair);
        }
        for(const [j,track] of tracks.entries()){
          track.fields.sort((a,b)=>a.f.y-b.f.y);
          const first=track.fields[0].f;
          const width=Math.min(210-track.x,Math.max(10,...track.fields.map(({f})=>f.w+f.x-track.x)));
          for(const [k,{p,f}] of track.fields.entries()){
            p.indentMm=p.list?0:Math.max(0,f.x-track.x);p.beforeMm=0;
            const following=track.fields[k+1]?.f;p.afterMm=following?Math.max(0,following.y-f.y-f.h):0;
          }
          tables.push({kind:"paragraph-frame",id:"cv.positioned."+r.key+".track."+j,xMm:track.x,yMm:Math.max(0,first.y-.45),widthMm:width,paragraphs:track.fields.map(p=>p.p),wrapMode:"none"});
        }
      }else tables.push({kind:"table",id:"cv.positioned."+r.key,widthMm:r.w,position:{xMm:r.x,yMm:r.y,leadingBoundary:"paragraph"},widths:[1],
        rows:[{cells:[[{...src,width:"full",startPage:1}]],keepTogether:true}],decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0}});
    }
    return tables;
  });
  if(found.size||new Set(flow.flatMap(p=>(p.free??[]).filter(r=>keys.has(r.key)).map(r=>r.key))).size!==keys.size)return fail();
  return ()=>{
    // A positioned table anchored after the flowing body may be moved to
    // the next physical page by Writer even with a page-relative position.
    // Anchor it before that page's body just like the reviewed Classic
    // floating sections, and reserve only its structural 1pt paragraphs.
    const reserve=(i:number)=>additions[i].filter(b=>b.kind==="table").length*2*NATIVE_BOUNDARY_HEIGHT_MM;
    const result:DocBlock[]=[...additions[0]];let i=0;
    part.page.margins.top=Math.max(0,part.page.margins.top-reserve(0));
    for(const block of part.blocks){
      if(block.kind==="page-break"&&block.continuationMargin){
        i++;block.continuationMargin.topMm=Math.max(0,(block.continuationMargin.topMm??part.page.margins.top)-reserve(i));
        result.push(block,...additions[i]);continue;
      }
      result.push(block);
    }
    if(i!==flow.length-1)return fail();
    part.blocks=result;
    if(signature(result)!==original)return fail();
  };
}
/** A free personal block owns the document title, name, optional subtitle,
 * editable contact fields and its automatic portrait as one Web group.
 * Native Word keeps the text in independently editable, physically
 * positioned paragraphs; the automatic portrait is a native page image. */
function prepareMeasuredSidebarPersonFree(part:DocumentPart,flow:CvMeasuredFlow,discardPrivatePortrait=false){
  const person=flow.flatMap((p,i)=>(p.free??[]).filter(r=>r.key==="person").map(r=>({r,i})));
  const fail=()=>{throw Error("Die persönlichen Angaben lassen sich an dieser freien Position nicht sicher in Word abbilden.");};
  if(!["sidebar","classic"].includes(part.layout.mode)||person.length!==1)return fail();
  const {r,i}=person[0],page=flow[i],fields=r.fields??[];
  if(!fields.length||r.x<0||r.y<0||r.x+r.w>210.1||r.y+r.h>297.1)return fail();
  const overlap=(b:{x:number;y:number;w:number;h:number})=>Math.max(0,Math.min(r.x+r.w,b.x+b.w)-Math.max(r.x,b.x))*Math.max(0,Math.min(r.y+r.h,b.y+b.h)-Math.max(r.y,b.y));
  if([...(page.main?.rubrics??[]),...(page.side?.rubrics??[]),...(page.free??[]).filter(v=>v!==r)].some(v=>overlap(v)>1))return fail();
  const norm=(s:string)=>s.normalize("NFKC").replace(/\s+/g,"");
  const ps=new Map<string,Paragraph>();let picture:ImageBlock|undefined;
  const register=(p:Paragraph)=>{if(ps.has(p.id))return fail();ps.set(p.id,p);};
  const remove=(items:DocBlock[]):DocBlock[]=>items.filter(b=>{
    if(b.kind==="section"&&b.id==="cv.section.person"){
      // The sidebar-only decorated Kontakt heading is not part of Main's
      // personal composite. Keep every actual personal field, not that label.
      for(const p of walkBlocks(b.blocks))if(p.kind==="paragraph"&&p.runs.some(t=>t.text.trim()))register(p);
      return false;
    }
    if(b.kind==="paragraph"&&["cv.documentTitle","cv.person.name","cv.person.subtitle"].includes(b.id)){
      if(b.runs.some(t=>t.text.trim()))register(b);return false;
    }
    if(b.kind==="image"&&b.id==="cv.person.photo"&&(r.photo||discardPrivatePortrait)){
      if(picture)return fail();picture=b;return false;
    }
    if(b.kind==="table")for(const row of b.rows)row.cells=row.cells.map(remove);
    else if(b.kind==="entry"||b.kind==="group")b.blocks=remove(b.blocks);
    return true;
  });
  part.blocks=remove(part.blocks);
  // The old opening native row reserved room for the sidebar portrait.
  // The now independent personal block owns that photograph, so the
  // ordinary rail begins at the measured sidebar's true physical top.
  const body=part.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
  if(part.layout.mode==="sidebar"&&body?.bodyBoundaryLeadByCellMm){
    const side=part.layout.side==="right"?2:0;
    if(r.photo)body.bodyBoundaryLeadByCellMm[side]=0;
    body.bodyBoundaryLeadByCellMm[2-side]=0;
  }
  const blocks:DocBlock[]=[];
  const items:{p:Paragraph;f:CvSidebarField}[]=[];
  const labels=new Map(fields.filter(f=>f.id.endsWith(".label")).map(f=>[f.id.slice(0,-6),f]));
  for(const f of fields.filter(f=>!f.id.endsWith(".label"))){
    const p=ps.get(f.id);
    if(!p)return fail();
    ps.delete(f.id);
    let old=p.runs.map(run=>run.text).join("");
    const label=labels.get(f.id);
    const nativeLabel=ps.get(f.id+".label");
    if(!label&&nativeLabel&&norm(nativeLabel.runs.map(run=>run.text).join("")+old)===norm(f.text)){
      p.runs=[...nativeLabel.runs,{...p.runs[0],id:p.id+".label-space",text:" ",fieldId:undefined},...p.runs];ps.delete(nativeLabel.id);old=p.runs.map(run=>run.text).join("");
    }
    if(norm(old)!==norm((label?.text??"")+f.text)&&norm(old)!==norm(f.text))return fail();
    const style=p.runs[0].style;
    if(label){
      const existing=ps.get(f.id+".label");
      if(existing){if(norm(existing.runs.map(run=>run.text).join(""))!==norm(label.text))return fail();ps.delete(f.id+".label");}
      const labelP:Paragraph=existing??{...p,id:f.id+".label",runs:[{id:f.id+".label.value",text:label.text,style:{...style}}]};
      items.push({p:labelP,f:label});
      if(!existing)p.runs=[{...p.runs[0],text:f.text}];
    }
    items.push({p,f});
  }
  if(ps.size)return fail();
  // Group same-x text into independently editable Word tracks. The label
  // and value columns retain actual measured row starts even after a
  // narrow name or address wraps in the source.
  const tracks:{x:number;fields:typeof items}[]=[];
  for(const pair of items){
    const x=pair.f.x;
    // Unaligned adjacent contact values can differ by sub-mm in X.
    // Use a single native reading track for that nearby value column;
    // each paragraph's actual inset remains measured, avoiding Writer
    // moving independently adjacent single-line frames to the page top.
    const contact=pair.f.id.startsWith("cv.person.")&&!["cv.person.name","cv.person.subtitle"].includes(pair.f.id);
    let track=tracks.find(t=>Math.abs(t.x-x)<(contact&&t.fields.every(v=>v.f.id.startsWith("cv.person.")&&!["cv.person.name","cv.person.subtitle"].includes(v.f.id))?1.25:.2));
    if(!track){track={x,fields:[]};tracks.push(track);}else track.x=Math.min(track.x,x);
    track.fields.push(pair);
  }
  for(const [j,track] of tracks.entries()){
    track.fields.sort((a,b)=>a.f.y-b.f.y);
    const first=track.fields[0].f;
    const width=Math.min(210-track.x,Math.max(10,...track.fields.map(({f})=>f.w+f.x-track.x+.6)));
    for(const [k,{p,f}] of track.fields.entries()){
      if(![f.pt,f.lh,f.x,f.y,f.h].every(Number.isFinite)||f.pt<=0||f.lh<=0)return fail();
      const color=cssFooterRgb(f.color);
      for(const run of p.runs)run.style={...run.style,sizePt:f.pt,bold:f.bold,italic:f.italic,allCaps:f.caps,trackingPt:f.trackingPt,...(color?{color}:{})};
      p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;delete p.flowSurface;delete p.bottomRule;delete p.ruleColor;delete p.leadingRule;
      delete p.list;delete p.listIndentMm;delete p.listGroupId;delete p.rightIndentMm;
      p.align="left";p.indentMm=Math.max(0,f.x-track.x);p.beforeMm=0;p.keepNext=false;p.keepLines=false;
      // A CSS grid cell can be stretched to its neighboring field's
      // wrapped-row height. The native paragraph consumes its real lines,
      // not that empty grid reserve; transfer the reserve to after-spacing.
      const lineHeightMm=f.lh*25.4/72,consumed=Math.min(f.h,Math.max(1,f.starts?.length??1)*lineHeightMm);
      const following=track.fields[k+1]?.f;p.afterMm=following?Math.max(0,following.y-f.y-consumed):0;
      if(p.runs.length===1&&p.runs[0].text===f.text&&f.starts?.length>1){
        const offsets=[...f.starts,f.text.length];p.runs[0].text=offsets.slice(0,-1).map((a,k)=>f.text.slice(a,offsets[k+1]).trim()).join("\n");
      }
    }
    blocks.push({kind:"paragraph-frame",id:"cv.positioned.person.track."+j,xMm:track.x,yMm:Math.max(0,first.y-.45),widthMm:width,paragraphs:track.fields.map(v=>v.p),wrapMode:"none"});
  }
  if(r.photo){
    if(!picture)return fail();
    const b=r.photo;
    // Existing standalone page-owned image path creates a one-twip
    // boundary outside the native table, rather than anchoring inside a
    // cell where the importer would add cell-relative offsets.
    const image={...picture,id:"cv.element:custom-person-free-photo",widthMm:b.w,maxHeightMm:b.h,xMm:b.x,yMm:b.y,placement:"free" as const,coordinateOrigin:"page" as const,wrapMode:"none" as const,gapMm:0};
    delete image.nativeOwner;delete image.sourceLayout;delete image.measuredPageAnchor;delete image.standalonePageAnchor;delete image.verticalOrigin;delete image.leftInsetMm;delete image.rightInsetMm;delete image.verticalWrapGapMm;delete image.contentYOffsetMm;
    blocks.unshift(image);
  }
  return ()=>{
    const result:DocBlock[]=[];let current=0;
    if(i===0)result.push(...blocks);
    for(const block of part.blocks){
      if(block.kind==="page-break"&&block.continuationMargin){current++;result.push(block);if(current===i)result.push(...blocks);continue;}
      result.push(block);
    }
    if(current!==flow.length-1||i>current)return fail();
    part.blocks=result;
  };
}
/** Construct a native, growing reading table for the independently placed
 * automatic personal section. Text remains real Word paragraphs and the
 * portrait is an inline image; no page-owned text frame or raster. */
function prepareMeasuredPersonFlow(part:DocumentPart,flow:CvMeasuredFlow,privatePhotoSeed=false){
  const matches=flow.flatMap((p,i)=>(p.main?.rubrics??[]).filter(r=>r.key==="person").map(r=>({r,i})));
  const fail=()=>{throw Error("Die automatische Position der persönlichen Angaben konnte nicht sicher in Word übernommen werden.");};
  if(!["classic","sidebar"].includes(part.layout.mode)||matches.length!==1)return fail();
  const {r,i}=matches[0],fields=r.fields??[];
  if(!fields.length||r.w<20||r.x<0||r.x+r.w>210.1)return fail();
  const norm=(s:string)=>s.normalize("NFKC").replace(/\s+/g,"");
  const ps=new Map<string,Paragraph>();let picture:ImageBlock|undefined;
  const register=(p:Paragraph)=>{if(ps.has(p.id))return fail();ps.set(p.id,p);};
  const remove=(items:DocBlock[]):DocBlock[]=>items.filter(b=>{
    if(b.kind==="section"&&b.id==="cv.section.person"){
      for(const p of walkBlocks(b.blocks))if(p.kind==="paragraph"&&p.runs.some(t=>t.text.trim()))register(p);
      return false;
    }
    if(b.kind==="paragraph"&&["cv.documentTitle","cv.person.name","cv.person.subtitle"].includes(b.id)){if(b.runs.some(t=>t.text.trim()))register(b);return false;}
    if(b.kind==="image"&&b.id==="cv.person.photo"&&(r.photo||privatePhotoSeed)){if(r.photo){if(picture)return fail();picture=b;}return false;}
    if(b.kind==="table")for(const row of b.rows)row.cells=row.cells.map(remove);
    else if(b.kind==="entry"||b.kind==="group")b.blocks=remove(b.blocks);
    return true;
  });
  part.blocks=remove(part.blocks);
  const items:{p:Paragraph;f:CvSidebarField}[]=[];
  const labels=new Map(fields.filter(f=>f.id.endsWith(".label")).map(f=>[f.id.slice(0,-6),f]));
  for(const f of fields.filter(f=>!f.id.endsWith(".label"))){
    const p=ps.get(f.id);if(!p)return fail();ps.delete(f.id);
    let old=p.runs.map(run=>run.text).join("");
    const label=labels.get(f.id),nativeLabel=ps.get(f.id+".label");
    if(!label&&nativeLabel&&norm(nativeLabel.runs.map(run=>run.text).join("")+old)===norm(f.text)){
      p.runs=[...nativeLabel.runs,{...p.runs[0],id:p.id+".label-space",text:" ",fieldId:undefined},...p.runs];ps.delete(nativeLabel.id);old=p.runs.map(run=>run.text).join("");
    }
    if(norm(old)!==norm((label?.text??"")+f.text)&&norm(old)!==norm(f.text))return fail();
    if(label){
      const existing=ps.get(f.id+".label");
      if(existing){if(norm(existing.runs.map(run=>run.text).join(""))!==norm(label.text))return fail();ps.delete(f.id+".label");}
      items.push({p:existing??{...p,id:f.id+".label",runs:[{id:f.id+".label.value",text:label.text,style:{...p.runs[0].style}}]},f:label});
      if(!existing)p.runs=[{...p.runs[0],text:f.text}];
    }
    items.push({p,f});
  }
  if(ps.size)return fail();
  items.sort((a,b)=>a.f.y-b.f.y||a.f.x-b.f.x);
  const identityX=Math.min(...items.map(v=>v.f.x));
  const photo=r.photo,portraitAbove=!!photo&&photo.y+photo.h<=Math.min(...items.map(v=>v.f.y))+.3,portraitLeft=!!photo&&!portraitAbove&&photo.x<identityX;
  const identityEnd=photo&&!portraitLeft&&!portraitAbove?photo.x-7:r.x+r.w;
  const identityWidth=identityEnd-identityX;
  if(identityWidth<18)return fail();
  const paint={borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0};
  for(const {p,f} of items){
    if(![f.pt,f.lh,f.x,f.y,f.h].every(Number.isFinite)||f.pt<=0||f.lh<=0)return fail();
    const color=cssFooterRgb(f.color);
    for(const run of p.runs)run.style={...run.style,sizePt:f.pt,bold:f.bold,italic:f.italic,allCaps:f.caps,trackingPt:f.trackingPt,...(color?{color}:{})};
    p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;delete p.flowSurface;delete p.bottomRule;delete p.ruleColor;delete p.leadingRule;
    delete p.list;delete p.listIndentMm;delete p.listGroupId;delete p.rightIndentMm;
    p.align="left";p.indentMm=0;p.beforeMm=0;p.afterMm=0;p.keepNext=false;p.keepLines=false;
  }
  const rows:{y:number;items:typeof items}[]=[];
  for(const item of items){
    const group=rows.find(v=>Math.abs(v.y-item.f.y)<.2);
    if(group)group.items.push(item);else rows.push({y:item.f.y,items:[item]});
  }
  const text:DocBlock[]=[];
  let contactTable:Extract<DocBlock,{kind:"table"}>|undefined;
  const starts=rows.map(row=>row.y),height=(v:typeof items[number])=>Math.max(v.f.lh*25.4/72,(v.f.starts?.length??1)*v.f.lh*25.4/72);
  for(const [j,row] of rows.entries()){
    row.items.sort((a,b)=>a.f.x-b.f.x);
    // The measured lines belong to the flow. Reserve their actual inter-row
    // appearance using ordinary native paragraph after spacing and inline
    // table cells; a long changed value can grow its cell naturally.
    const pitch=j<rows.length-1?starts[j+1]-row.y:Math.max(...row.items.map(height));
    for(const v of row.items)v.p.afterMm=Math.max(0,pitch-height(v));
    // The native composite’s contact table adds its own structural line.
    // Keep the visible name-to-contact gap from being counted twice.
    for(const v of row.items)if((portraitAbove||part.layout.mode==="classic")&&v.p.id==="cv.person.name")v.p.afterMm=Math.max(0,v.p.afterMm-.9);
    if(row.items.length===1){
      contactTable=undefined;const v=row.items[0];v.p.indentMm=Math.max(0,v.f.x-identityX);text.push(v.p);continue;
    }
    if(row.items.length!==2)return fail();
    const [l,rr]=row.items,track=rr.f.x-identityX;if(track<10||track>=identityWidth-6)return fail();
    l.p.indentMm=Math.max(0,l.f.x-identityX);rr.p.indentMm=0;
    for(const v of row.items)v.p.afterMm=Math.max(0,v.p.afterMm-25.4/72);
    if(!contactTable||Math.abs((contactTable.columnWidthsMm?.[0]??0)-track)>.2){
      contactTable={kind:"table",id:"cv.person.flow.contact."+j,widths:[1,1],columnWidthsMm:[track,null],...(part.layout.mode==="classic"?{widthMm:identityWidth}:{}),rows:[],decoration:paint,afterMm:0};
      text.push(contactTable);
    }
    contactTable.rows.push({cells:[[l.p],[rr.p]],keepTogether:true});
  }
  let body:DocBlock[];
  if(photo){
    if(!picture||photo.w<10)return fail();
    const image:ImageBlock={...picture,widthMm:photo.w,maxHeightMm:photo.h,placement:"inline",align:"left",xMm:0,yMm:0,gapMm:0};
    delete image.nativeOwner;delete image.sourceLayout;delete image.measuredPageAnchor;delete image.standalonePageAnchor;delete image.verticalOrigin;delete image.wrapMode;delete image.coordinateOrigin;delete image.leftInsetMm;delete image.rightInsetMm;delete image.verticalWrapGapMm;delete image.contentYOffsetMm;
    if(portraitAbove){
      image.align=photo.x-r.x>r.w-photo.w-1?"right":"left";
      body=[{kind:"table",id:"cv.person.flow.composite",widths:[1],...(part.layout.mode==="classic"?{widthMm:r.w}:{}),rows:[{cells:[[image,...text]],keepTogether:true}],decoration:paint,afterMm:0}];
    }else{
      const gap=portraitLeft?identityX-photo.x-photo.w:photo.x-identityEnd;
      if(gap<0||gap>30)return fail();
      const cells:DocBlock[][]=portraitLeft?[[image],[],text]:[text,[],[image]];
      const widths=portraitLeft?[photo.w,Math.max(.2,gap),identityWidth]:[identityWidth,Math.max(.2,gap),photo.w];
      body=[{kind:"table",id:"cv.person.flow.composite",widths:[1,1,1],columnWidthsMm:part.layout.mode==="sidebar"?portraitLeft?[widths[0],widths[1],null]:[null,widths[1],widths[2]]:widths,...(part.layout.mode==="classic"?{widthMm:widths.reduce((a,v)=>a+v,0)}:{}),rows:[{cells,keepTogether:true}],decoration:paint,afterMm:0}];
    }
  }else body=[{kind:"group",id:"cv.person.flow.no-photo",blocks:text}];
  // A normal semantic section participates in the same document flow as
  // school/work; page assignment and pairing use the actual Web witness.
  const section:Extract<DocBlock,{kind:"section"}>={kind:"section",id:"cv.section.person",blocks:body,placement:"main",width:r.half?"half":"full",startPage:i===0?1:2};
  let story=part.blocks;
  if(part.layout.mode==="sidebar"){
    const table=part.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    if(!table)return fail();
    const side=part.layout.side==="right"?2:0,cell=table.rows[0].cells[2-side];
    const wrapped=cell.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar.main-story");
    story=wrapped?.rows[0]?.cells[0]??cell;
    if(table.bodyBoundaryLeadByCellMm){table.bodyBoundaryLeadByCellMm[side]=0;table.bodyBoundaryLeadByCellMm[2-side]=0;}
  }
  const witnessOrder=flow[i].main?.rubrics.map(r=>r.key)??[],personIndex=witnessOrder.indexOf("person");
  const after=personIndex>=0?witnessOrder.slice(personIndex+1).map(key=>story.findIndex(b=>b.kind==="section"&&b.id==="cv.section."+key)).find(index=>index>=0):undefined;
  const before=personIndex>0?[...witnessOrder.slice(0,personIndex)].reverse().map(key=>story.findIndex(b=>b.kind==="section"&&b.id==="cv.section."+key)).find(index=>index>=0):undefined;
  const first=story.findIndex(b=>b.kind==="section");
  story.splice(personIndex>0?(after??(before===undefined?story.length:before+1)):(first<0?story.length:first),0,section);
  return true;
}

/** A custom sidebar can contain different semantic rubrics from the
 * default. Align actual measured plain rail paragraphs, not template-specific
 * guesses about headers, bullets and reference spacing. */
function projectMeasuredCustomSidebar(part:DocumentPart,flow:CvMeasuredFlow,keepRule=false,portableMeasured=false,portableCard=false,portableReference=false,portableHalfPrefix=false,portableDateWidthCorrection=false,portableMainHalfInkOverhang=false,portableNarrowDateTrack=false,portableNarrowRailWrap=false,portableCompactStudio=false,portableMasonrySideLead=0,portableMirrorNoRightSpare=false,portableExplicitWidth=false){
  if(part.layout.mode!=="sidebar"||!flow.length)return false;
  const tables=part.blocks.filter((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&/^cv\.sidebar(?:\.continuation|\.margin\.\d+)?$/.test(b.id));
  const half=flow.some(p=>[p.main,p.side].some(story=>story?.rubrics.some(r=>r.half)));
  const oneFlowingTable=half&&tables.length===1&&flow.length>1&&flow.slice(1).every(p=>p.main&&p.side);
  const masonryOnlySide=portableMeasured&&flow.some(p=>p.side?.rubrics.some(r=>r.masonry))&&!flow.some(p=>p.main?.rubrics.some(r=>r.half));
  const masonryOnlyMain=portableMeasured&&flow.some(p=>p.main?.rubrics.some(r=>r.masonry))&&!flow.some(p=>p.side?.rubrics.some(r=>r.half));
  if((tables.length!==flow.length&&!oneFlowingTable)||tables.some(t=>t.rows.length!==1))return false;
  const index=part.layout.side==="right"?2:0;
  if((half||flow.some(p=>p.free?.length))&&tables[0].bodyBoundary==="section-start"&&tables[0].bodyBoundaryLeadByCellMm&&part.page.margins.top>=5&&[...part.header,...(part.firstHeader??[])].every(p=>p.runs.every(r=>!r.text.trim()))){
    // The native opening title and name acquire the fixed section-start
    // paragraph and the font's ink lead. Keep the measured sidebar start,
    // while reserving the calibrated opening advance in the main lane.
    part.page.headerDistanceMm=0;
    part.page.margins.top-=1.2;
    if(part.layout.pagination)part.layout.pagination.firstTopMarginMm-=1.2;
    // A freely placed personal composite removes the automatic rail
    // portrait/identity reserve. Its first remaining rubric uses the
    // measured story start, not the ordinary 2.2 mm rail compensation.
    if(!flow.some(p=>p.free?.some(r=>r.key==="person")))tables[0].bodyBoundaryLeadByCellMm[index]+=2.2+(masonryOnlyMain?portableMasonrySideLead:0);
  }
  const norm=(s:string)=>s.normalize("NFKC").replace(/\s+/g," ").trim().toLocaleLowerCase("de-CH");
  function apply(side:Paragraph[],fields:CvSidebarField[],initialLead?:number){
    if(!fields.length||side.length!==fields.length)return false;
    const pairs=side.map(p=>({p,f:fields.find(f=>f.id===p.id||p.id==="cv.section.person.heading"&&f.id==="cv.section.kontakt.heading")}));
    if(pairs.some(({p,f})=>!f||p.runs.length!==1||norm(p.runs[0].text)!==norm(f.text)||![f.pt,f.lh,f.y,f.h].every(Number.isFinite)))return false;
    if(pairs.some(({f},i)=>i>0&&f!.y<pairs[i-1].f!.y-.1))return false;
    for(const [i,{p,f:maybe}] of pairs.entries()){
      const f=maybe!,r=p.runs[0],next=pairs[i+1]?.f;
      const color=cssFooterRgb(f.color);
      r.style={...r.style,sizePt:f.pt,bold:f.bold,italic:f.italic,allCaps:f.caps,trackingPt:f.trackingPt,...(color?{color}:{})};
      // Exact line box height comes from the browser role, with remaining
      // in-flow gap stored as native paragraph after-space.
      p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;
      if(r.text===f.text&&f.starts&&f.starts.length>1){
        const masonryHeading=p.role==="heading"&&flow.some(pg=>[pg.main,pg.side].some(st=>st?.rubrics.some(q=>q.masonry&&p.id==="cv.section."+q.key+".heading")));
        const keepWordBreak=masonryHeading||portableNarrowRailWrap&&p.role==="heading";
        const points=half&&!keepWordBreak?f.starts.slice(1).filter(v=>v>0&&/\s/.test(r.text[v-1])):f.starts.slice(1);
        if(points.length&&points.every(v=>v>0&&(keepWordBreak||/\s/.test(r.text[v-1])))){
          const bounds=[0,...points,r.text.length];
          r.text=bounds.slice(0,-1).map((v,j)=>r.text.slice(v,bounds[j+1]).trim()).join("\n");
        }
      }
      if(portableExplicitWidth&&f.widths?.length&&f.w>0&&f.pt>0){
        const natural=Math.max(...f.widths)*Math.round(r.style.sizePt*2)/2/f.pt;
        const ratio=Math.floor(100*(f.w-.35)/natural);
        if(ratio>=96&&ratio<100)r.style={...r.style,horizontalScalePct:ratio};
      }
      if(i>0)p.beforeMm=0;else if(initialLead!==undefined)p.beforeMm=initialLead;
      if(next)p.afterMm=Math.max(0,next.y-f.y-f.h);
      if(!keepRule){delete p.bottomRule;delete p.ruleColor;delete p.leadingRule;}
    }
    return true;
  }
  let modified=false;
  for(const [page,table] of tables.entries()){
    if(portableHalfPrefix){
      const title=walkBlocks(table.rows[0].cells[2-index]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.documentTitle");
      const witness=flow[page].mainFields?.find(f=>f.id==="cv.documentTitle");
      if(title?.runs.length===1&&witness){
        const run=title.runs[0],color=cssFooterRgb(witness.color);
        run.style={...run.style,allCaps:witness.caps,trackingPt:witness.trackingPt,bold:witness.bold,italic:witness.italic,...(color?{color}:{})};
      }
    }
    const side=walkBlocks(table.rows[0].cells[index]).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));
    const lead=(fields:CvSidebarField[],story:CvMeasuredStory|null)=>{
      const f=fields[0];
      return page>0&&f?.id.includes(".heading")&&story&&Math.abs(story.top-part.page.margins.top)<.1?Math.max(0,f.y-story.top):undefined;
    };
    const sideFields=flow[page].sidebarFields??[];
    modified=apply(side,sideFields,lead(sideFields,flow[page].side))||modified;
    if((portableCard||portableHalfPrefix||flow[page].side?.rubrics.some(r=>r.masonry))&&half&&flow[page].side){
      // The contact and language rubrics form one ordered full-width prefix.
      // Its measured inter-rubric gaps must survive the later two-lane pair.
      const prefix=flow[page].side!.rubrics.filter(r=>!r.half&&["kontakt","sprachen"].includes(r.key));
      const keys=new Set(prefix.map(r=>r.key));
      const matches=(id:string)=>keys.has("kontakt")&&(id.startsWith("cv.person.")||id==="cv.section.person.heading"||id==="cv.section.kontakt.heading")||keys.has("sprachen")&&(id.startsWith("cv.entry.sprachen:")||id==="cv.section.sprachen.heading");
      const rows=side.filter(p=>matches(p.id)),fields=sideFields.filter(f=>matches(f.id));
      if(apply(rows,fields,undefined)&&rows.length){
        const last=fields.at(-1)!;rows.at(-1)!.afterMm=Math.max(0,Math.max(...prefix.map(r=>r.y+r.h))-last.y-last.h);
      }
    }
    // A half-width pair has two independent vertical sequences. Match native
    // semantic paragraphs to their own lane, never flatten across two columns.
    for(const [story,cell,fields] of [[flow[page].side,table.rows[0].cells[index],sideFields],[flow[page].main,table.rows[0].cells[2-index],flow[page].mainFields??[]]] as const){
      if(!story?.rubrics.some(r=>r.half))continue;
      for(const r of story.rubrics.filter(r=>r.half)){
        const section=walkBlocks(cell).find(b=>b.kind==="section"&&(b.id==="cv.section."+r.key||r.masonry&&b.id.replace(/\.margin\.\d+$/,"")==="cv.section."+r.key));
        if(section?.kind!=="section")continue;
        const found=fields.filter(f=>f.id==="cv.section."+r.key+".heading"||f.id.startsWith("cv.entry."+r.key+":"));
        const allFound=oneFlowingTable&&story===flow[page].main?
          [...found,...flow.slice(1).flatMap(p=>(p.mainFields??[]).filter(f=>f.id.startsWith("cv.entry."+r.key+":")))]:found;
        if(story===flow[page].side){
          const flattenDates=(items:DocBlock[]):DocBlock[]=>items.flatMap(b=>{
            if(b.kind==="table"&&b.id.endsWith(".dateTrack"))return b.rows.flatMap(row=>row.cells.flat());
            if(b.kind==="entry"||b.kind==="group")return [{...b,blocks:flattenDates(b.blocks)}];
            return [b];
          });
          section.blocks=flattenDates(section.blocks);
        }
        if(story===flow[page].main&&r.key==="sprachen"){
          for(const entry of section.blocks){
            if(entry.kind!=="entry")continue;
            const a=entry.blocks.find((p):p is Paragraph=>p.kind==="paragraph"&&p.id.endsWith(".name"));
            const b=entry.blocks.find((p):p is Paragraph=>p.kind==="paragraph"&&p.id.endsWith(".level"));
            const wa=found.find(f=>f.id===a?.id),wb=found.find(f=>f.id===b?.id);
            if(a&&b&&wa&&wb&&wb.x-wa.x>10){
              apply([a],[wa],0);apply([b],[wb],0);a.afterMm=b.afterMm=0;
              const mr=r.rows.find(row=>row.fields?.some(f=>f.id===a.id));
              entry.blocks=[{kind:"table",id:entry.id+".halfLanguage",widths:[1,1],columnWidthsMm:[wb.x-wa.x,null],
                decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0},rows:[{cells:[[a],[b]],keepTogether:true,...(mr?{minimumHeightMm:Math.max(0,mr.pitch-.35)}:{})}]}];
            }
          }
        }
        const paragraphs=walkBlocks([section]).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(t=>t.text.trim()));
        if(story===flow[page].main&&["hobbys","staerken"].includes(r.key))for(const p of paragraphs){
          if(p.id.startsWith("cv.entry."+r.key+":")&&!p.list){p.list="bullet";p.listGroupId="cv.section."+r.key+".list";p.listIndentMm=3.66;}
        }
        if(keepRule&&section.heading){const h=found.find(f=>f.id===section.heading!.id);if(h&&h.w<r.w-.25&&h.starts&&h.starts.length>1)section.heading.rightIndentMm=(section.heading.rightIndentMm??0)+r.w-h.w+.65;}
        if(!section.blocks.some(b=>walkBlocks([b]).some(t=>t.kind==="table"))) {
          const dateInSide=story===flow[page].side&&["schule","erfahrung"].includes(r.key);
          modified=apply(paragraphs,found,dateInSide?Math.max(0,r.headingLead??0):undefined)||modified;
          if(dateInSide&&paragraphs.length){
            const last=found.at(-1);if(last)paragraphs[paragraphs.length-1].afterMm=Math.max(0,r.y+r.h-last.y-last.h);
          }
        }
        for(const row of walkBlocks([section])){
          if(row.kind!=="table"||!row.id.endsWith(".dateTrack")||row.rows[0]?.cells.length!==2)continue;
          const date=row.rows[0].cells[0].find(b=>b.kind==="paragraph");
          const body=row.rows[0].cells[1].find(b=>b.kind==="paragraph");
          const a=allFound.find(f=>f.id===date?.id),b=allFound.find(f=>f.id===body?.id);
          if(a&&b&&b.x-a.x>5&&b.x-a.x<r.w-10)row.columnWidthsMm=[b.x-a.x,null];
          if((page>0||portableCard||portableHalfPrefix||r.masonry)&&!oneFlowingTable){
            row.indentMm=0;row.afterMm=0;row.decoration={...(row.decoration??{borderColor:"FFFFFF",borderWidthMm:0,paddingYMm:0}),paddingXMm:0};
            for(const c of row.rows[0].cells){
              const paragraphs=c.filter((p):p is Paragraph=>p.kind==="paragraph"&&p.runs.some(t=>t.text.trim()));
              apply(paragraphs,paragraphs.map(p=>found.find(f=>f.id===p.id)!).filter(Boolean),0);if(paragraphs.length)paragraphs[paragraphs.length-1].afterMm=0;
            }
            const measured=r.rows.find(v=>v.fields?.some(f=>f.id===date?.id));
            if(measured)row.rows[0].minimumHeightMm=Math.max(0,measured.pitch-.35);
            if((portableCard||portableHalfPrefix||r.masonry)&&measured)for(const c of row.rows[0].cells)for(const p of c){
              if(p.kind!=="paragraph"||p.runs.length!==1)continue;
              const f=measured.fields?.find(f=>f.id===p.id),run=p.runs[0];
              if(!f||!f.widths.length||!f.w)continue;
              // Half-point font quantization may wrap a near-fit word in a
              // narrow semantic column. Preserve the original point size and
              // source line width, allowing at most 4% glyph-width correction.
              const rounded=Math.round(run.style.sizePt*2)/2;
              const natural=Math.max(...f.widths)*rounded/f.pt;
              const cap=portableNarrowDateTrack&&story===flow[page].main&&a&&b&&c===row.rows[0].cells[1]&&f.widths.length===1?Math.min(f.w,r.w-(b.x-a.x))-.65:f.w-.15;
              const widthScale=Math.floor(100*cap/natural);
              if(widthScale>=96&&widthScale<100)run.style={...run.style,horizontalScalePct:widthScale};
            }
          }
        }
        if((page>0||portableCard||portableHalfPrefix||r.masonry)&&!oneFlowingTable&&section.heading){
          const h=found.find(f=>f.id===section.heading!.id),first=found.find(f=>f.id!==section.heading!.id);
          if(h){
            // A witnessed narrow heading may already have an intra-word
            // line break from apply(). Its text remains the same even when
            // normalized whitespace differs. Restore exact measured lead
            // rather than retaining the inherited continuation heading gap.
            const lead=Math.max(0,h.y-r.y);
            const applied=apply([section.heading],[h],lead);
            if(!applied&&r.masonry&&section.heading.runs.length===1&&
              norm(section.heading.runs[0].text).replace(/\s/g,"")===norm(h.text).replace(/\s/g,""))section.heading.beforeMm=lead;
            if(first)section.heading.afterMm=Math.max(0,first.y-h.y-h.h);
            if(portableHalfPrefix&&section.heading.runs.length===1&&h.widths?.length===1){
              const run=section.heading.runs[0],rounded=Math.round(run.style.sizePt*2)/2;
              const natural=h.widths[0]*rounded/h.pt;
              const widthScale=Math.floor(100*(h.w-.2)/natural);
              if(widthScale>=96&&widthScale<100)run.style={...run.style,horizontalScalePct:widthScale};
            }
          }
          if(story===flow[page].side&&r.key==="staerken")for(const p of paragraphs){
            if(p.id.startsWith("cv.entry.staerken:")&&!p.list){p.list="bullet";p.listGroupId="cv.section.staerken.list";p.listIndentMm=3.18;}
          }
        }
      }
      // Where the browser's next full-width rubric follows a half pair,
      // preserve the complete measured lane height in the growable table.
      // An almost-full single text line may need a fraction of the empty
      // inter-column gap for Word's half-point font rounding, with the next
      // lane's x retained and no change to the actual font.
      if((story===flow[page].side||flow.length===1||(!oneFlowingTable&&story.rubrics.some(r=>r.masonry)))&&(!oneFlowingTable||page===0)){
        const packing=(items:DocBlock[])=>{
          for(let j=0;j<items.length;j++){
            const block=items[j];
            if(block.kind==="table"&&/^cv\.sidebar\.(main|side)-story/.test(block.id)){
              for(const row of block.rows)for(const c of row.cells)packing(c);
              continue;
            }
            if(block.kind!=="section"||block.width!=="half")continue;
            const sectionKey=block.id.replace(/^cv\.section\./,"");
            const r=story.rubrics.find(r=>r.key===sectionKey||r.masonry&&r.key===sectionKey.replace(/\.margin\.\d+$/,""));
            if(!r||r.pair===undefined)continue;
            if(r.masonry){
              const lanes=story.rubrics.filter(v=>v.masonry&&v.pair===r.pair);
              const selected=items.slice(j,j+lanes.length);
              const keys=new Set(lanes.map(v=>"cv.section."+v.key));
              if(selected.length!==lanes.length||selected.some(v=>v.kind!=="section"||!keys.has(v.id.replace(/\.margin\.\d+$/,""))))
                throw Error("Die gemessenen Sidebar-Spalten enthalten keine zusammenhängenden Rubriken.");
              const cells=[[],[]] as DocBlock[][];
              for(const lane of [...lanes].sort((a,b)=>a.y-b.y)){
                const section=selected.find(v=>v.kind==="section"&&v.id.replace(/\.margin\.\d+$/,"")==="cv.section."+lane.key);
                if(section?.kind!=="section"||!lane.lane||lane.lane>2)throw Error("Die gemessene Sidebar-Rubrik fehlt.");
                const cell=cells[lane.lane-1],previous=cell.at(-1);
                if(previous?.kind==="section"&&section.heading){
                  const tail=walkBlocks([previous]).filter((b):b is Paragraph=>b.kind==="paragraph").at(-1);
                  // Adjacent Word paragraphs collapse their spaces; the
                  // measured Masonry boxes retain both inter-rubric gaps.
                  // Transfer the previous native tail gap to the next heading.
                  if(tail&&tail.afterMm>0){section.heading.beforeMm+=tail.afterMm;tail.afterMm=0;}
                }
                cell.push({...section,width:"full",startPage:1});
              }
              const l=lanes.find(v=>v.lane===1),right=lanes.find(v=>v.lane===2);
              const temp=halfWidthRubricRow(block.id+".masonry-half-row",cells[0],cells[1],{sidebar:story===flow[page].side});
              if(l&&right){
                const gap=right.x-l.x-l.w;
                // Preserve the same one-glyph overhang into the unoccupied
                // side gap as the ordinary half-row renderer, without
                // shifting the adjoining lane or reducing any point size.
                const ink=(lane:number)=>Math.max(0,...lanes.filter(v=>v.lane===lane).flatMap(v=>v.rows.flatMap(row=>(row.fields??[]).filter(f=>f.widths?.length===1).map(f=>f.widths[0]))));
                const overhang=(lane:number)=>Math.max(0,...lanes.filter(v=>v.lane===lane).flatMap(v=>v.rows.flatMap(row=>(row.fields??[]).flatMap(f=>f.widths.map(w=>w*Math.round(f.pt*2)/2/f.pt-f.w+.2)))));
                const spare=story===flow[page].side&&ink(1)>l.w-.65?Math.min(Math.max(.65,ink(1)-l.w+.55),Math.max(0,gap-.9)):Math.min(overhang(1),Math.max(0,gap-1.5));
                const spareRight=portableMirrorNoRightSpare&&part.layout.side==="right"&&story===flow[page].main?0:story===flow[page].side&&ink(2)>right.w-.65?Math.min(Math.max(.65,ink(2)-right.w+.55),Math.max(0,gap-spare-.9)):Math.min(overhang(2),Math.max(0,gap-spare-1.5));
                temp.columnWidthsMm=[l.w+spare,gap-spare-spareRight,null];
                for(const section of cells[0])if(section.kind==="section"&&section.heading)section.heading.rightIndentMm=(section.heading.rightIndentMm??0)+spare;
                for(const section of cells[1])if(section.kind==="section"&&section.heading)section.heading.rightIndentMm=(section.heading.rightIndentMm??0)+spareRight;
              }else if(l||right){
                const lane=(l??right)!;const width=210-story.left-story.right,gap=width-2*lane.w;
                if(gap>0){
                  // A single left lane does not lose its browser ink
                  // overhang just because its neighboring lane is empty.
                  const overhang=Math.max(0,...lanes.flatMap(v=>v.rows.flatMap(row=>(row.fields??[]).flatMap(f=>f.widths.map(w=>w*Math.round(f.pt*2)/2/f.pt-f.w+.2)))));
                  const spare=l?Math.min(overhang,Math.max(0,gap-1.5)):0;
                  temp.columnWidthsMm=[lane.w+spare,gap-spare,null];
                  if(l)for(const section of cells[0])if(section.kind==="section"&&section.heading)section.heading.rightIndentMm=(section.heading.rightIndentMm??0)+spare;
                }
              }
              const top=Math.min(...lanes.map(v=>v.y)),bottom=Math.max(...lanes.map(v=>v.y+v.h));
              if(story.rubrics.some(v=>v.y>=bottom-.1&&!lanes.includes(v)))temp.rows[0].minimumHeightMm=bottom-top;
              items.splice(j,selected.length,temp);continue;
            }
            if(r.lane!==1)continue;
            const lanes=story.rubrics.filter(v=>v.half&&v.pair===r.pair),right=items[j+1];
            const other=lanes.find(v=>v.lane===2);
            if(other&&(right?.kind!=="section"||right.id!=="cv.section."+other.key||right.width!=="half"))continue;
            const following=story.rubrics.some(v=>v.y>r.y+.1);
            const inlineWidth=(rubric:CvMeasuredRubric)=>Math.max(0,...rubric.rows.flatMap(row=>(row.fields??[]).filter(f=>f.widths?.length===1).map(f=>f.widths![0])));
            const headingWidth=(rubric:CvMeasuredRubric)=>fields.find(f=>f.id==="cv.section."+rubric.key+".heading")?.widths?.[0]??0;
            const overhang=(rubric:CvMeasuredRubric)=>portableMainHalfInkOverhang&&story===flow[page].main?Math.max(0,...rubric.rows.flatMap(row=>(row.fields??[]).flatMap(f=>f.widths.map(w=>w*Math.round(f.pt*2)/2/f.pt-f.w+.2)))):0;
            const close=overhang(r)>0||story===flow[page].side&&inlineWidth(r)>r.w-.65&&(r.w>=35||r.key==="sprachen")||portableHalfPrefix&&story===flow[page].main&&headingWidth(r)>r.w-.9;
            const otherClose=!!other&&(overhang(other)>0||story===flow[page].side&&inlineWidth(other)>other.w-.65&&(other.w>=35||other.key==="sprachen")||portableHalfPrefix&&story===flow[page].main&&headingWidth(other)>other.w-.9);
            if(!following&&!close&&!otherClose)continue;
            const temp=halfWidthRubricRow(block.id+".half-row",[{...block,width:"full"}],other&&right?.kind==="section"?[{...right,width:"full"}]:[],{sidebar:story===flow[page].side});
            const gap=other?other.x-r.x-r.w:2.2;
            const spare=close?Math.min(Math.max(.65,overhang(r),inlineWidth(r)-r.w+.55,portableHalfPrefix?headingWidth(r)-r.w+.9:0),Math.max(0,gap-.9)):0;
            if(other&&gap>0&&spare>0){
              temp.columnWidthsMm=[r.w+spare,gap-spare,null];
              if(block.heading)block.heading.rightIndentMm=(block.heading.rightIndentMm??0)+spare;
            }
            if(other&&otherClose&&right?.kind==="section"){
              const rightSpare=Math.min(Math.max(.65,overhang(other),inlineWidth(other)-other.w+.55,portableHalfPrefix?headingWidth(other)-other.w+.9:0),Math.max(0,gap-spare-.9));
              if(rightSpare>0){
                temp.columnWidthsMm=[r.w+spare,gap-spare-rightSpare,null];
                if(right.heading)right.heading.rightIndentMm=(right.heading.rightIndentMm??0)+rightSpare;
              }
            }
            if(following)temp.rows[0].minimumHeightMm=Math.max(...lanes.map(v=>v.h));
            items.splice(j,other?2:1,temp);
          }
        };
        packing(cell);
      }
    }
    if(portableMeasured&&(!half||masonryOnlySide)&&flow[page].main){
      // Preserve measured editable date rows, using each column's original
      // line box and the semantic row's pitch rather than accumulating Word's
      // auto-leading differences at a witnessed page boundary.
      const mainFields=flow[page].mainFields??[],mainBlocks=walkBlocks(table.rows[0].cells[2-index]);
      for(const rubric of flow[page].main!.rubrics.filter(r=>["schule","erfahrung"].includes(r.key))){
        const section=mainBlocks.find(b=>b.kind==="section"&&b.id.replace(/\.margin\.\d+$/,"")==="cv.section."+rubric.key);
        if(section?.kind!=="section")continue;
        const h=section.heading&&mainFields.find(f=>f.id===section.heading!.id);
        if(h&&section.heading&&rubric.rows[0]){
          const before=section.heading.beforeMm;
          apply([section.heading],[h],before);
          section.heading.afterMm=Math.max(0,rubric.rows[0].y-h.y-h.h);
        }
        for(const row of walkBlocks([section])){
          if(row.kind!=="table"||!row.id.endsWith(".dateTrack")||row.rows[0]?.cells.length!==2)continue;
          const date=row.rows[0].cells[0].find(b=>b.kind==="paragraph");
          const title=row.rows[0].cells[1].find(b=>b.kind==="paragraph");
          const first=mainFields.find(f=>f.id===date?.id),second=mainFields.find(f=>f.id===title?.id);
          if(!first||!second||second.x-first.x<5)continue;
          const measured=rubric.rows.find(r=>r.y<=second.y+.2&&r.y+r.h>=second.y+second.h-.2);
          if(!measured)continue;
          row.columnWidthsMm=[second.x-first.x,null];
          for(const cell of row.rows[0].cells){
            const ps=cell.filter((p):p is Paragraph=>p.kind==="paragraph"&&p.runs.some(r=>r.text.trim()));
            const fs=ps.map(p=>mainFields.find(f=>f.id===p.id)!).filter(Boolean);
            if(ps.length&&fs.length===ps.length&&apply(ps,fs,Math.max(0,fs[0].y-measured.y))){
              ps.at(-1)!.afterMm=0;
              // A browser line that just fits at fractional point size can
              // wrap after rounding to Word's half-point font size. Preserve
              // its measured line box with the same bounded glyph scaling
              // used in editable half tracks, never by shrinking the font.
              if(portableDateWidthCorrection)for(const [i,p] of ps.entries()){
                const f=fs[i],run=p.runs[0];
                if(p.runs.length!==1||!f.widths.length||!f.w)continue;
                const natural=Math.max(...f.widths)*Math.round(run.style.sizePt*2)/2/f.pt;
                const scale=Math.floor(100*(f.w-.25)/natural);
                if(scale>=96&&scale<100)run.style={...run.style,horizontalScalePct:scale};
              }
            }
          }
          row.afterMm=Math.max(0,measured.pitch-measured.h-(portableCard&&flow.length===1?0:2*NATIVE_BOUNDARY_HEIGHT_MM))+(portableCompactStudio?.42:0);
          if(portableCard)row.rows[0].minimumHeightMm=Math.max(0,measured.h-.1);
        }
      }
    }
    // In the main track languages are actually two stacked semantic lines.
    // Keep their own measured gaps if the user moves them out of the rail.
    const language=walkBlocks(table.rows[0].cells[2-index]).find(b=>b.kind==="section"&&b.id==="cv.section.sprachen");
    if(language?.kind==="section"){
      const rows=walkBlocks([language]).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));
      const fields=(flow[page].mainFields??[]).filter(f=>f.id==="cv.section.sprachen.heading"||f.id.startsWith("cv.entry.sprachen:"));
      apply(rows,fields,fields[0]===flow[page].mainFields?.[0]?lead(fields,flow[page].main):undefined);
    }
    // References are a distinct semantic stack. In the original layout
    // the reference name inherits the measured line height, not the
    // default native paragraph keep-next reserve.
    if(portableReference){
      const ref=walkBlocks(table.rows[0].cells[2-index]).find(b=>b.kind==="section"&&b.id==="cv.section.referenzen");
      const measured=flow[page].main?.rubrics.find(r=>r.key==="referenzen"&&!r.half);
      if(ref?.kind==="section"&&measured){
        const rows=walkBlocks([ref]).filter((p):p is Paragraph=>p.kind==="paragraph"&&p.runs.some(r=>r.text.trim()));
        const fields=(flow[page].mainFields??[]).filter(f=>f.id==="cv.section.referenzen.heading"||f.id.startsWith("cv.entry.referenzen:"));
        if(fields.every(f=>Math.abs(f.x-fields[0].x)<2))apply(rows,fields,undefined);
      }
    }
    const family=walkBlocks(table.rows[0].cells[2-index]).find(b=>b.kind==="section"&&b.id==="cv.section.custom:familie");
    if(family?.kind==="section"){
      const rows=walkBlocks([family]).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));
      const fields=(flow[page].mainFields??[]).filter(f=>f.id==="cv.section.custom:familie.heading"||f.id.startsWith("cv.entry.custom:familie:"));
      if(fields.every(f=>Math.abs(f.x-fields[0].x)<2))apply(rows,fields,fields[0]===flow[page].mainFields?.[0]?lead(fields,flow[page].main):undefined);
    }
  }
  return modified;
}
// A native flow table may otherwise move the entire paired section to its
// next page. Use the measured semantic row identities, not a visual snapshot,
// and retain the original editable entries in each witnessed page/lane.
function projectMeasuredHalfRows(part:DocumentPart,flow:CvMeasuredFlow,keys:Set<string>,template:string,freeKeys=new Set<string>(),variant?:string,variantRules?:ContactHeaderWitness["cvRubricRules"],variantPhoto?:ContactHeaderWitness["cvPhoto"]){
  if(part.layout.mode!=="classic"||!flow.length||!flow.every(p=>p.main))return false;
  const norm=(v:string)=>v.normalize("NFKC").replace(/\s+/g," ").trim();
  const fail=()=>{throw Error("Die individuell platzierte Rubrik lässt sich in Word nicht sicher abbilden. Nutze PDF oder wähle automatische Positionierung.");};
  const signature=(blocks:DocBlock[])=>walkBlocks(blocks).flatMap(b=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim())?[b.id+"\t"+norm(b.runs.map(r=>r.text).join(""))]:b.kind==="image"?[b.id+"\timage"]:[]).sort().join("\n");
  const original=signature(part.blocks),n=flow.length;
  const pages=Array.from({length:n},()=>[] as DocBlock[]);
  type Section=Extract<DocBlock,{kind:"section"}>;
  const sources=new Map<string,Section>();
  for(const b of part.blocks){
    if(b.kind==="section"){
      const key=b.id.replace(/^cv\.section\./,"").replace(/\.continuation(?:\.\d+)?$/,"");
      const prior=sources.get(key);
      if(prior)prior.blocks=[...prior.blocks,...b.blocks];
      else sources.set(key,{...b,blocks:[...b.blocks]});
    }
  }
  // Ignore dormant hidden layout settings; no phantom section is created.
  keys=new Set([...keys].filter(key=>flow.some(page=>page.main!.rubrics.some(r=>r.half&&r.key===key))));
  freeKeys=new Set([...freeKeys].filter(key=>flow.some(page=>page.free?.some(r=>r.key===key))));
  const variantKeys=new Set(variant?flow.flatMap(p=>p.main!.rubrics.filter(r=>!r.half).map(r=>r.key)):[]);
  if(!keys.size&&!freeKeys.size&&!variantKeys.size)return false;
  const rowMap=new Map<string,Map<number,DocBlock>>();
  const spanning=new Set([...sources.keys()].filter(key=>flow.filter(p=>p.main!.rubrics.some(r=>r.key===key)).length>1));
  const softWrap=(p:Paragraph,f:CvHalfField)=>{
    if(p.runs.length!==1||p.runs[0].text!==f.text||f.starts.length<=1)return;
    const run=p.runs[0],starts=f.starts.slice(1).filter(i=>i>0&&/\s/.test(run.text[i-1]));
    if(starts.length!==f.starts.length-1)return;
    const ends=[0,...starts,run.text.length];
    run.text=ends.slice(0,-1).map((v,j)=>run.text.slice(v,ends[j+1]).trim()).join("\n");
  };
  const preserveMeasuredWrap=(p:Paragraph,f:CvHalfField,available?:number)=>{
    if(p.runs.length!==1)return;
    const run=p.runs[0],style=run.style;
    const ctx=document.createElement("canvas").getContext("2d");
    if(!ctx||!Number.isFinite(f.w)||f.w<10)return;
    const rounded=Math.round(style.sizePt*2)/2;
    ctx.font=`${style.italic?"italic ":""}${style.bold?"bold ":""}${rounded}pt "${style.font.replaceAll('"',"")}", Arial`;
    const lengths=run.text.split("\n").map(line=>ctx.measureText(line).width*25.4/96+(style.trackingPt??0)*line.length*25.4/72);
    // Source-sized metrics may differ by the native half-point rounding.
    // Keep the same point size, and only compensate a witnessed near-fit
    // within the existing native horizontal-scale safety bounds.
    const actual=Math.max(...lengths,...f.widths.map(v=>v*rounded/f.pt));
    const scale=Math.floor(100*((available??f.w)-.45)/actual);
    if(scale>=90&&scale<100&&run.text.split("\n").length===Math.max(1,f.starts.length))
      run.style={...style,horizontalScalePct:Math.min(style.horizontalScalePct??100,scale)};
  };
  for(const key of new Set([...keys,...spanning,...freeKeys,...variantKeys])){
    const sec=sources.get(key);if(!sec)return fail();
    const rows=flow.flatMap((p,page)=>[...p.main!.rubrics,...(p.free??[])].filter(r=>r.key===key).flatMap(r=>r.rows.map(row=>({...row,page}))));
    if(rows.length!==sec.blocks.length||new Set(rows.map(r=>r.index)).size!==rows.length)return fail();
    const map=new Map<number,DocBlock>();
    rows.sort((a,b)=>a.index-b.index).forEach((r,i)=>{
      const child=sec.blocks[i],ps=walkBlocks([child]).filter((p):p is Paragraph=>p.kind==="paragraph");
      if(!r.fields?.length||r.fields.some(f=>!ps.some(p=>norm(p.runs.map(v=>v.text).join(""))===norm(f.text))))return fail();
      map.set(r.index,child);
      if(key==="person"||!keys.has(key)&&!freeKeys.has(key)&&!variantKeys.has(key)&&!(r.page>0&&["schule","erfahrung"].includes(key)))return;
      const isList=child.kind==="paragraph"&&!!child.list;
      if(isList&&r.fields.length===1){
        const f=r.fields[0],p=child;
        if(f.lh>0&&f.pt>0){
          p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;
          p.beforeMm=0;p.afterMm=Math.max(0,r.pitch-f.h);
          p.listIndentMm=Math.max(0,f.x-r.x);delete p.tabStopsMm;
          if(p.runs.length===1)p.runs[0].style={...p.runs[0].style,sizePt:f.pt};
          softWrap(p,f);
          preserveMeasuredWrap(p,f);
        }
      }
      const nativeAvailable=new Map<string,number>();
      if(child.kind==="entry"){
        for(const table of walkBlocks([child]))if(table.kind==="table"&&/\.(dateRail|languageRow)$/.test(table.id)&&table.rows.length===1){
          const isLanguage=table.id.endsWith(".languageRow");
          const date=r.fields.find(f=>f.id.endsWith(isLanguage?".name":".date")),body=r.fields.find(f=>f.id.endsWith(isLanguage?".level":".title"));
          if(date&&body&&body.x-date.x>=12&&body.x-date.x<r.w-15){
            const cols=table.columnWidthsMm;
            if(cols?.length===2){
              const bodyCell=table.rows[0].cells[1],first=walkBlocks(bodyCell).find((b):b is Paragraph=>b.kind==="paragraph");
              const pad=table.decoration?.paddingXMm??0,indent=first?.indentMm??0;
              let left=body.x-date.x-indent-pad*2;
              if(left>=10&&left<r.w-15){
                // The two native cells together own the authored rail+gap.
                // When a witnessed one-line language label is close to its
                // boundary, use up to 1.5 mm of the available gutter without
                // moving the actual level column. No font-size reduction.
                if(isLanguage&&date.starts.length===1&&date.text.length>=8&&first&&indent>.75){
                  const grow=Math.min(1.5,indent-.75);
                  left+=grow;first.indentMm=indent-grow;
                }
                table.columnWidthsMm=[left,null];
                // The native label cell owns part of the actual inter-rail
                // gap. Use its real available width when compensating font
                // rounding, not the narrower CSS label element alone.
                for(const p of walkBlocks(table.rows[0].cells[0]))if(isLanguage&&p.kind==="paragraph")
                  nativeAvailable.set(p.id,left-2*pad-(p.indentMm??0)-(p.rightIndentMm??0));
              }
            }
          }
        }
      }
      if(child.kind==="entry"||(freeKeys.has(key)||variantKeys.has(key))&&child.kind==="table")for(const p of ps){
        const f=r.fields.find(f=>norm(f.text)===norm(p.runs.map(v=>v.text).join("")));
        if(!f||p.runs.length!==1||!Number.isFinite(f.lh)||f.lh<=0)continue;
        p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;
        const run=p.runs[0];run.style={...run.style,sizePt:f.pt};
        softWrap(p,f);
        preserveMeasuredWrap(p,f,nativeAvailable.get(p.id));
        // Native paragraph still owns original field text. Measured spacing
        // between role lines is represented as paragraph leading, not blank rows.
        const next=r.fields.find(v=>v.y>f.y+.2&&Math.abs(v.x-f.x)<2);
        p.beforeMm=0;p.afterMm=next?Math.max(0,next.y-f.y-f.h):Math.max(0,r.y+r.pitch-f.y-f.h);
      }
    });
    rowMap.set(key,map);
  }
  // Use actual page and lane ownership for pairs. The opening's calibrated
  // first-page margins and header remain unchanged.
  const consumed=new Set<string>();
  for(let i=0;i<n;i++){
    const story=flow[i].main!;
    if(i===0)for(const b of part.blocks){
      if(b.kind==="section"){if(b.id==="cv.section.person"&&!flow.some(p=>p.main?.rubrics.some(r=>r.key==="person"))){pages[0].push(b);consumed.add("person");}if(b.id!=="cv.section.person")break;}
      else if(b.kind!=="page-break")pages[0].push(b);
    }
    for(const r of flow[i].free??[]){
      // The independently editable personal composite is projected after
      // ordinary free rubrics, and never consumed as a rubric row/table.
      if(r.key==="person")continue;
      const src=sources.get(r.key),map=rowMap.get(r.key);if(!src||!map||!freeKeys.has(r.key)||consumed.has(r.key))return fail();
      if(r.x<0||r.y<0||r.w<20||r.x+r.w>210.1||r.y+r.h>297.1)return fail();
      // Floating native tables must not displace other editable body text.
      // Refuse the unsafe overlap rather than silently changing page geometry.
      const overlap=(b:{x:number;y:number;w:number;h:number})=>Math.max(0,Math.min(r.x+r.w,b.x+b.w)-Math.max(r.x,b.x))*Math.max(0,Math.min(r.y+r.h,b.y+b.h)-Math.max(r.y,b.y));
      if([...story.rubrics,...(flow[i].free??[]).filter(p=>p!==r),...(flow[i].identity?[flow[i].identity!]:[])].some(b=>overlap(b)>1))return fail();
      const children=r.rows.map(row=>map.get(row.index));if(children.some(b=>!b))return fail();
      if(src.heading){
        const before=src.heading.beforeMm??0,lead=Math.max(0,r.headingLead??0);
        src.heading.beforeMm=lead;
        if(src.heading.measuredInlineRule)src.heading.measuredInlineRule.yMm=Math.max(0,src.heading.measuredInlineRule.yMm+lead-before);
      }
      consumed.add(r.key);
      pages[i].unshift({kind:"table",id:"cv.positioned."+r.key,widthMm:r.w,
        position:{xMm:r.x,yMm:r.y,leadingBoundary:"paragraph"},widths:[1],
        rows:[{cells:[[{...src,width:"full",startPage:1,blocks:children as DocBlock[]}]],keepTogether:true}],
        decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0}});
    }
    const usedPairs=new Set<number>();
    for(const r of story.rubrics){
      if(r.half&&keys.has(r.key)){
        if(r.pair===undefined||usedPairs.has(r.pair))continue;usedPairs.add(r.pair);
        const cells:DocBlock[][]=[[],[]];const pairId=r.key;
        const firstHeading=sources.get(r.key)?.heading;
        const firstLead=firstHeading?.beforeMm;
        for(const lane of story.rubrics.filter(v=>v.half&&v.pair===r.pair)){
          const src=sources.get(lane.key),map=rowMap.get(lane.key);
          if(!src||!map||![1,2].includes(lane.lane??0))return fail();
          const first=!consumed.has(lane.key);consumed.add(lane.key);
          const children=lane.rows.map(row=>map.get(row.index));if(children.some(b=>!b))return fail();
          // A real page break needs a native structural paragraph after the
          // table. Reserve at most 1.5 mm from existing inter-row whitespace
          // only where the measured fragment reaches the physical boundary.
          if(["modern","edge","gallery","terracotta"].includes(template)&&i<n-1&&lane.y+lane.h>297-story.bottom-2){
            const paragraphs=walkBlocks(children as DocBlock[]).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.afterMm>0);
            const sum=paragraphs.reduce((a,p)=>a+p.afterMm,0);
            const reserve=Math.min(1.5,sum);
            if(sum>0)for(const p of paragraphs)p.afterMm-=reserve*p.afterMm/sum;
          }
          if(first&&src.heading&&Number.isFinite(lane.headingLead)&&lane.headingLead!>=0&&lane.headingLead!<=15){
            const before=src.heading.beforeMm??0;
            // A later sibling in a half row has no preceding full rubric.
            // Reuse the opening lane's reviewed lead when the DOM corroborates
            // the same heading start. Studio 2's narrow asymmetric track uses
            // its actual authored lead instead of the full-width optical lead.
            const priorInLane=story.rubrics.some(v=>v!==lane&&v.pair===lane.pair&&v.lane===lane.lane&&v.y<lane.y-.1);
            let lead=lane.masonry&&priorInLane?(["glow","neon"].includes(template)?lane.headingLead!:Math.min(before,lane.headingLead!)):r.key==="custom:familie"&&template==="studio2"?(firstLead??before):
              r.key==="custom:familie"&&template==="modern"?Math.max(0,(firstLead??before)-.95):
              template==="studio2"?lane.headingLead!:
              lane.key!==r.key&&firstLead!==undefined&&Math.abs((r.headingLead??0)-lane.headingLead!)<.1?firstLead:before;
            if(lane.masonry&&priorInLane&&["glow","neon"].includes(template)){
              // Native adjacent paragraphs collapse the preceding list's
              // after-space into the next heading's before-space. These
              // two authored layouts retain that spacing inside a lane.
              const previous=story.rubrics.filter(v=>v.pair===lane.pair&&v.lane===lane.lane&&v.y<lane.y-.1).sort((a,b)=>b.y-a.y)[0];
              const tailRow=previous?.rows.at(-1),tailBlock=tailRow&&rowMap.get(previous.key)?.get(tailRow.index);
              const tail=tailBlock&&walkBlocks([tailBlock]).filter((b):b is Paragraph=>b.kind==="paragraph").at(-1);
              if(tail?.list)lead+=Math.min(1.5,Math.max(0,tail.afterMm));
            }
            if(variant==="minimal"&&lane.masonry&&!priorInLane){
              // The compact legacy rail has a different first-lane heading
              // clearance from the native full-width profile; use the
              // reviewed measured lead without changing the lane height.
              const delta:Record<string,number>={modern:2.5,aurora:3,blockig:4.3,brief:4.3,colorful:3.3,cove:2.7,diagonal:3.6,edelDark:3,edge:2.9,forestFlow:2.6,freundlich:2.2,gallery:3.6,glow:-1.2,horizon:3.5,human:3.7,klassisch:3.6,neon:3.6,orbit:3.3,prism:2.5,ribbon:3.4,serioes:3.7,sonne:3.2,studio:3.2,sunrise:5.5,terracotta:3,verlauf2:2.8,verlauf3:2.8,violetPulse:2.8,warm2:3.2,welle:3.7};
              lead=Math.max(0,lead+(delta[template]??0));
            }else if((variant==="timeline"||variant==="editorial")&&lane.masonry&&!priorInLane){
              const delta:Record<string,number>=variant==="timeline"?{"cove":-1.6,"edel":-2.5,"freundlich":-2.2,"glow":-2.6,"ledger":-2.5,"monoLuxe":-3.7,"pastell":-2.5,"prism":-1.7,"verlauf":-2.6}:{"aurora":4.3,"blockig":5.7,"brief":5.6,"colorful":4.6,"cove":4.0,"diagonal":4.9,"edel":3.2,"edelDark":4.2,"edge":4.2,"forestFlow":3.9,"freundlich":3.6,"gallery":4.9,"glow":-2.4,"horizon":4.8,"human":5.0,"klassisch":5.0,"ledger":3.0,"modern":4.4,"monoLuxe":1.7,"neon":4.7,"orbit":4.6,"pastell":3.2,"prism":3.8,"ribbon":4.7,"serioes":5.0,"sonne":4.5,"studio":4.5,"sunrise":7.3,"terracotta":4.2,"verlauf":2.9,"verlauf2":4.1,"verlauf3":4.1,"violetPulse":4.1,"warm2":4.6,"welle":5.0};
              lead=Math.max(0,lead+(delta[template]??0));
            }
            src.heading.beforeMm=lead;
            if(src.heading.measuredInlineRule)src.heading.measuredInlineRule.yMm=Math.max(0,src.heading.measuredInlineRule.yMm+lead-before);
          }
          cells[lane.lane!-1].push({...src,id:first?src.id:src.id+".half.continuation."+i,heading:first?src.heading:undefined,width:"full",startPage:1,blocks:children as DocBlock[]});
        }
        const table=halfWidthRubricRow("cv.section."+pairId+".half-page-table."+i,cells[0],cells[1]);
        table.compactReadingBoundaries="one-twip";
        const measuredHeight=Math.max(...story.rubrics.filter(v=>v.half&&v.pair===r.pair).map(v=>v.h));
        // A native table is growable. For an ordinary one-page half pair,
        // preserve the measured complete lane height before following rubrics.
        if(n===1&&measuredHeight>0&&measuredHeight<297-part.page.margins.top-part.page.margins.bottom)
          table.rows[0].minimumHeightMm=measuredHeight;
        pages[i].push(table);
      }else if(variantKeys.has(r.key)){
        const src=sources.get(r.key),map=rowMap.get(r.key);if(!src||!map)return fail();
        const first=!consumed.has(r.key);consumed.add(r.key);
        const children=r.rows.map(row=>map.get(row.index));if(children.some(b=>!b))return fail();
        if(first&&src.heading){
          const h=flow[i].mainFields?.find(f=>f.id===src.heading!.id),row=r.rows[0];
          // Heading lead is inside the measured group, independent of the
          // stock template's native paragraph spacing.
          if(h&&row){
            const before=src.heading.beforeMm??0;
            let lead=Math.max(0,h.y-r.y);
            // Native adjacent paragraphs collapse before/after spacing,
            // unlike the authored separate section boxes. Preserve the
            // measured last-row margin before the next heading.
            const lastFlowParagraph=(b:DocBlock|undefined):Paragraph|undefined=>{
              if(b?.kind==="paragraph")return b;
              if(b?.kind==="entry"||b?.kind==="section"||b?.kind==="group")return lastFlowParagraph(b.blocks.at(-1));
              return undefined;
            };
            const prev=pages[i].at(-1);
            if(prev?.kind==="section"&&prev.id!=="cv.section.person"){
              lead+=lastFlowParagraph(prev)?.afterMm??0;
              const prevGroup=story.rubrics[story.rubrics.indexOf(r)-1],tail=prevGroup?.rows.at(-1);
              if(tail)lead+=Math.max(0,prevGroup.y+prevGroup.h-tail.y-tail.pitch);
            }
            if(i===0&&r===story.rubrics[0]&&flow[0].identity){
              const identity=flow[0].identity;
              lead+=Math.max(0,r.y-identity.y-identity.h)+(identity.trailing??0)-.7;
              const contact=(flow[0].mainFields??[]).filter(f=>f.id.startsWith("cv.person.")||f.id==="cv.documentTitle");
              const hasBodyAddress=contact.some(f=>f.id==="cv.person.address");
              const gap=contact.length?Math.max(0,identity.y+identity.h-(identity.trailing??0)-Math.max(...contact.map(f=>f.y+f.h))):0;
              if(template==="studio3"){
                const clearance=pages[0].filter(b=>b.kind==="spacer"&&b.id.endsWith(".opening-clearance")).reduce((sum,b)=>sum+(b.kind==="spacer"?b.heightMm:0),0);
                lead+=Math.max(0,gap-clearance-1.8);
              }else if(!hasBodyAddress&&contact.some(f=>f.id==="cv.person.geburtsdatum")&&gap>3){
                // The native contact header already accounts for a template-specific
                // portion of the witnessed image-to-last-field clearance. Add
                // only the remaining gap, measured from actual native exports.
                const optical:Record<string,number>={edelDark:1.1,edge:1,forestFlow:1.7,monoLuxe:-1.6,neon:.3,
                  edel:1.4,pastell:1.4,welle:1.4,gallery:1,orbit:.25,serioes:1.4,studio2:13.1,
                  sunrise:1,verlauf2:.58,verlauf3:.58,warm2:2.2,diagonal:.3,horizon:-.45,violetPulse:-.2,
                  aurora:1.89,blockig:1.89,brief:1.72,colorful:.72,cove:1.87,freundlich:1.47,glow:-.57,
                  human:2.09,klassisch:.16,ledger:2.2,prism:.97,ribbon:1.87,sonne:1.43,studio:.55,verlauf:1.4};
                if(Object.hasOwn(optical,template))lead+=Math.max(0,gap-optical[template]);
              }
              if(template==="edelDark"&&hasBodyAddress)lead=Math.max(0,lead-.6);
              if(hasBodyAddress&&variantPhoto){
                // Native compact photo/header advance differs from the
                // actual legacy first-body origin; preserve all text metrics.
                const compactLead:Record<string,number>={blockig:3.4,glow:3.2,aurora:.4,prism:.65,terracotta:.85,verlauf:.6};
                lead=Math.max(0,lead-(compactLead[template]??0));
              }
            }
            if(i===0&&r!==story.rubrics[0]&&(variantPhoto||template==="terracotta")&&flow[0].mainFields?.some(f=>f.id==="cv.person.address")){
              // Adjacent native row/heading whitespace is slightly larger in
              // these measured compact flows; correct only the witnessed lead.
              if(template==="terracotta")lead=Math.max(0,lead-.55);
              if(template==="human"&&["erfahrung","sprachen"].includes(r.key))lead=Math.max(0,lead-.75);
            }
            if(i>0&&template==="terracotta"&&story.rubrics[0]?.key==="erfahrung"&&r!==story.rubrics[0])
              lead=Math.max(0,lead-.55);
            // The Neon native heading's optical advance and table exit differ
            // from the exact Web line box. Keep its measured typography and
            // restore the actual inter-group gap, not additional content.
            if(template==="neon"&&r!==story.rubrics[0])lead+=1.4;
            const rule=variantRules?.find(v=>v.key===r.key);
            if(rule&&lead+rule.y+rule.height>19.9&&lead>12){
              // A large witnessed lead belongs to the flow. Keep the native
              // inline-rule anchor inside its validated 20mm local surface.
              pages[i].push({kind:"spacer",id:"cv.legacy.lead."+i+"."+r.key,heightMm:lead-12});
              lead=12;
            }
            src.heading.beforeMm=Math.max(0,lead);
            src.heading.exactLineHeightPt=h.lh;delete src.heading.minimumLineHeightPt;
            src.heading.afterMm=Math.max(0,row.y-h.y-h.h)+(template==="neon"?.75:0);
            if(src.heading.runs.length===1)src.heading.runs[0].style={...src.heading.runs[0].style,sizePt:h.pt,bold:h.bold,allCaps:h.caps,trackingPt:h.trackingPt};
            delete src.heading.measuredInlineRule;delete src.heading.bottomRule;delete src.heading.ruleColor;delete src.heading.leadingRule;
            if(src.heading.flowSurface?.variant==="rule")delete src.heading.flowSurface;
            const color=rule&&cssFooterRgb(rule.color);
            if(rule&&color&&rule.width>=.5&&rule.height>=.1&&rule.height<=.8&&rule.opacity>=.1)
              src.heading.measuredInlineRule={xMm:rule.x,yMm:Math.max(0,rule.y+lead),widthMm:rule.width,heightMm:rule.height,color,opacity:rule.opacity,standaloneExplicit:true};
          }
        }
        pages[i].push({...src,id:first?src.id:src.id+".variant.flow."+i,heading:first?src.heading:undefined,width:"full",startPage:1,blocks:children as DocBlock[]});
      }else if(spanning.has(r.key)){
        const src=sources.get(r.key),map=rowMap.get(r.key);if(!src||!map)return fail();
        const first=!consumed.has(r.key);consumed.add(r.key);
        const children=r.rows.map(row=>map.get(row.index));if(children.some(b=>!b))return fail();
        pages[i].push({...src,id:first?src.id:src.id+".half.flow."+i,heading:first?src.heading:undefined,startPage:1,blocks:children as DocBlock[]});
      }else if(!consumed.has(r.key)){
        const src=sources.get(r.key);if(!src)continue;
        pages[i].push({...src,startPage:1});consumed.add(r.key);
      }
    }
  }
  for(const [key,src] of sources)if(!consumed.has(key)){
    if(signature([src]))return fail();
  }
  if(variant&&flow[0].identity&&flow[0].main!.rubrics.length){
    const header=walkBlocks(pages[0]).find(b=>b.kind==="table"&&b.id==="cv.person.contact");
    if(header?.kind==="table"){
      header.afterMm=0;
      if(template==="citrus"){
        const fields=flow[0].mainFields??[],a=fields.find(f=>f.id==="cv.person.address"),b=fields.find(f=>f.id==="cv.person.place"),c=fields.find(f=>f.id==="cv.person.phone"),d=fields.find(f=>f.id==="cv.person.email");
        const native=walkBlocks([header]).filter((p):p is Paragraph=>p.kind==="paragraph");
        if(a&&b&&c&&d&&Math.abs(a.y-b.y)<.1&&Math.abs(c.y-d.y)<.1&&native.length===4&&native.map(p=>p.id).join(",")===[a,b,c,d].map(f=>f.id).join(",")){
          const track=b.x-a.x,available=part.page.widthMm-part.page.margins.left-part.page.margins.right-(header.indentMm??0);
          if(track>10&&track<available-15){
            header.widthMm=Math.min(header.widthMm??available,available);header.widths=[1,1];header.columnWidthsMm=[track,null];
            header.rows=[0,2].map(i=>({cells:[[native[i]],[native[i+1]]],keepTogether:true}));
            if(header.decoration)header.decoration.paddingXMm=0;
            for(const [i,p] of native.entries()){
              const f=[a,b,c,d][i];p.beforeMm=0;p.afterMm=0;p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;
              for(const run of p.runs)run.style={...run.style,sizePt:f.pt};
            }
            // The existing stacked-body opening had a larger name-to-
            // contact lead than this paired import. Keep the content and
            // use the measured physical photo-to-contact track.
            const name=pages[0].find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.person.name");
            if(name)name.afterMm=Math.max(0,name.afterMm-1.8);
            const photo=pages[0].find((b):b is ImageBlock=>b.kind==="image"&&b.id==="cv.person.photo");
            const title=fields.find(f=>f.id==="cv.documentTitle"),birth=fields.find(f=>f.id==="cv.person.geburtsdatum");
            const details=walkBlocks(pages[0]).find(b=>b.kind==="table"&&b.id==="cv.person.details");
            if(photo?.placement==="left"&&variantPhoto&&title){
              const gap=title.x-variantPhoto.x-variantPhoto.w;
              if(gap>=0&&gap<=15){
                photo.gapMm=gap;
                const indent=a.x-variantPhoto.x;
                header.indentMm=indent;
                header.widthMm=Math.min(header.widthMm??available,part.page.widthMm-part.page.margins.left-part.page.margins.right-indent);
                if(details?.kind==="table"){
                  details.indentMm=indent;
                  details.widthMm=Math.min(details.widthMm??available,part.page.widthMm-part.page.margins.left-part.page.margins.right-indent);
                  if(birth&&birth.x-a.x>10&&birth.x-a.x<50)details.columnWidthsMm=[birth.x-a.x,null];
                }
              }
            }
          }
        }
      }
    }
    if(template==="citrus"&&!header){
      const fields=flow[0].mainFields??[],birth=fields.find(f=>f.id==="cv.person.geburtsdatum"),title=fields.find(f=>f.id==="cv.documentTitle");
      const details=walkBlocks(pages[0]).find(b=>b.kind==="table"&&b.id==="cv.person.details");
      const name=pages[0].find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.person.name");
      const photo=pages[0].find((b):b is ImageBlock=>b.kind==="image"&&b.id==="cv.person.photo");
      if(birth&&title&&details?.kind==="table"&&name&&photo?.placement==="left"&&variantPhoto&&details.rows.length===1&&details.rows[0].cells.length===2){
        const indent=title.x-variantPhoto.x,track=birth.x-title.x,available=part.page.widthMm-part.page.margins.left-part.page.margins.right-indent;
        if(track>10&&track<available-15&&indent>0&&indent<60){
          const gap=title.x-variantPhoto.x-variantPhoto.w;
          if(gap>=0&&gap<15){
            photo.gapMm=gap;details.indentMm=indent;details.widthMm=Math.min(details.widthMm??available,available);
            details.columnWidthsMm=[track,null];
            name.afterMm=Math.max(0,name.afterMm-2.8);
            // Keep the following actual rubric's position unchanged, while
            // moving the single paired birth line above it.
            const first=pages[0].find(b=>b.kind==="section"&&b.id!=="cv.section.person");
            if(first?.kind==="section"&&first.heading){
              first.heading.beforeMm+=2.8;
              if(first.heading.measuredInlineRule)first.heading.measuredInlineRule.yMm+=2.8;
            }
          }
        }
      }
    }
    if(template==="horizon"&&variant==="editorial"&&variantPhoto&&!flow[0].mainFields?.some(f=>f.id==="cv.person.address")){
      const birth=flow[0].mainFields?.find(f=>f.id==="cv.person.geburtsdatum");
      const details=walkBlocks(pages[0]).find(b=>b.kind==="table"&&["cv.person.details","cv.person.contact"].includes(b.id)&&walkBlocks([b]).some(p=>p.kind==="paragraph"&&p.id==="cv.person.geburtsdatum"));
      if(birth&&details?.kind==="table"&&details.rows.length===1&&details.rows[0].cells.length===2){
        // The widened Magazin portrait gap changes the measured start of
        // the existing paired birth row. Keep its native editable cells.
        const track=birth.x-part.page.margins.left-(details.indentMm??0);
        const available=details.widthMm??part.page.widthMm-part.page.margins.left-part.page.margins.right-(details.indentMm??0);
        if(track>10&&track<available-15)details.columnWidthsMm=[track,null];
      }
    }
    // A compact physical footer with no authored text must not insert a
    // phantom candidate-name line in the native story.
    if(flow.every(p=>p.footerText==="")&&!part.footerFrames?.length){
      part.footer=[];if(part.firstHeader)part.firstFooter=[];else delete part.firstFooter;part.page.footerDistanceMm=0;
    }
    if(variant==="timeline"){
      const heading=flow[0].mainFields?.find(f=>f.id.startsWith("cv.section.")&&f.id.endsWith(".heading"));
      if(heading){
        const shift=heading.x-flow[0].main!.left;
        if(shift>0&&shift<15){
          part.page.margins.left+=shift;
          // Timeline offsets apply to single-run rubrics, not the paired
          // half-width grid. Its measured lanes start at the unshifted
          // story edge and occupy the full measured width. Restore the
          // physical text track, not a clipped decorative rule.
          for(const [idx,blocks] of pages.entries()){
            const witness=flow[idx],story=witness.main!;
            const measuredHeading=witness.mainFields?.find(f=>f.id.startsWith("cv.section.")&&f.id.endsWith(".heading"));
            const inset=idx===0?shift:Math.max(0,(measuredHeading?.x??story.left)-story.left);
            for(const table of blocks)if(table.kind==="table"&&/\.half-page-table\.\d+$/.test(table.id)){
              const key=table.id.replace(/^cv\.section\./,"").replace(/\.half-page-table\.\d+$/,"");
              const group=story.rubrics.find(r=>r.key===key&&r.half);
              const lanes=group&&story.rubrics.filter(r=>r.half&&r.pair===group.pair);
              if(lanes?.length&&Math.abs(Math.min(...lanes.map(r=>r.x))-story.left)<.5&&inset>0){
                // The native validator permits a negative, physically
                // bounded table indent only with a real body paragraph.
                table.indentMm=-inset;table.bodyBoundary="paragraph";table.bodyBoundaryKeepNext=false;
              }
            }
          }
          const available=part.page.widthMm-part.page.margins.left-part.page.margins.right;
          for(const table of walkBlocks(pages[0]))if(table.kind==="table"&&["cv.person.contact","cv.person.details"].includes(table.id)&&table.widthMm)
            table.widthMm=Math.min(table.widthMm,available-(table.indentMm??0));
          // Native chrome uses the section's page margins. Timeline only
          // indents the CV body; the header/footer keep their original X.
          for(const p of new Set([...part.header,...(part.firstHeader??[]),...part.footer,...(part.firstFooter??[])]))
            p.indentMm=(p.indentMm??0)-shift;
        }
      }
    }
    if(variantPhoto&&flow[0].mainFields?.some(f=>f.id==="cv.person.address")){
      const title=pages[0].find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.documentTitle");
      const name=pages[0].find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.person.name");
      if(title&&name&&["freundlich","klassisch","sonne","human"].includes(template)){
        const move=Math.min(.65,Math.max(0,title.afterMm??0));title.afterMm-=move;name.afterMm+=move;
      }
      if(name&&template==="studio")name.afterMm+=.75;
    }
    if(template==="colorful"&&variant==="timeline"&&variantPhoto){
      const fields=flow[0].mainFields??[],titleF=fields.find(f=>f.id==="cv.documentTitle"),a=fields.find(f=>f.id==="cv.person.address"),birth=fields.find(f=>f.id==="cv.person.geburtsdatum");
      const photo=pages[0].find((b):b is ImageBlock=>b.kind==="image"&&b.id==="cv.person.photo");
      if(photo?.placement==="left"&&titleF&&header?.kind==="table"){
        const x=a?.x??titleF.x,gap=titleF.x-variantPhoto.x-variantPhoto.w,indent=x-part.page.margins.left;
        if(gap>=0&&gap<=20&&indent>=0&&indent<65){
          photo.gapMm=gap;photo.leftInsetMm=Math.max(0,variantPhoto.x-part.page.margins.left);header.indentMm=indent;
          header.widthMm=Math.min(header.widthMm??210,part.page.widthMm-part.page.margins.left-part.page.margins.right-indent);
          if(birth&&birth.x-x>10&&birth.x-x<50)header.columnWidthsMm=[birth.x-x,null];
        }
      }
    }
    if(template!=="modern"&&!walkBlocks(pages[0]).some(b=>b.kind==="image"&&b.id==="cv.person.photo")&&header?.kind==="table"){
      // Without a portrait the old native template-specific wrap/grid seed
      // is not a reliable identity surface. Rebuild only the fully witnessed
      // simple paired contact story from its existing editable paragraphs.
      const fields=flow[0].mainFields??[],get=(id:string)=>fields.find(f=>f.id===id);
      const titleF=get("cv.documentTitle"),nameF=get("cv.person.name"),a=get("cv.person.address"),b=get("cv.person.place"),c=get("cv.person.phone"),d=get("cv.person.email"),birth=get("cv.person.geburtsdatum");
      const title=pages[0].find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.documentTitle"),name=pages[0].find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.person.name");
      const person=pages[0].find(b=>b.kind==="section"&&b.id==="cv.section.person");
      if(titleF&&nameF&&a&&b&&c&&d&&birth&&title&&name&&person?.kind==="section"&&person.blocks.every(x=>x.kind==="table"&&["cv.person.contact","cv.person.details"].includes(x.id))){
        const old=walkBlocks(person.blocks).filter((p):p is Paragraph=>p.kind==="paragraph"),ids=[a.id,b.id,c.id,d.id,"cv.person.geburtsdatum.label",birth.id],p=ids.map(id=>old.find(x=>x.id===id));
        const track=b.x-a.x,available=part.page.widthMm-part.page.margins.left-part.page.margins.right;
        if(old.length===6&&p.every(x=>x?.runs.length===1)&&title.runs.length===1&&norm(name.runs.map(r=>r.text).join(""))===norm(nameF.text)&&
          Math.abs(a.x-part.page.margins.left)<(template==="colorful"?12:1)&&Math.abs(a.y-b.y)<.1&&Math.abs(c.y-d.y)<.1&&Math.abs(d.x-b.x)<.1&&Math.abs(birth.x-b.x)<.1&&track>10&&track<available-20){
          const exact=(x:Paragraph,f:CvSidebarField)=>{
            x.beforeMm=0;x.afterMm=0;x.exactLineHeightPt=f.lh;delete x.minimumLineHeightPt;delete x.fontLineHeightFactor;
            for(const run of x.runs)run.style={...run.style,sizePt:f.pt,bold:f.bold,italic:f.italic,allCaps:f.caps,trackingPt:f.trackingPt};
          };
          part.page.margins.top=flow[0].main!.top;
          pages[0]=pages[0].filter(x=>!(x.kind==="spacer"&&(x.id==="cv.firstPageLead"||x.id.endsWith(".opening-clearance"))));
          exact(title,titleF);exact(name,nameF);
          title.beforeMm=Math.max(0,titleF.y-part.page.margins.top);
          title.afterMm=Math.max(0,nameF.y-titleF.y-titleF.h);name.afterMm=Math.max(0,a.y-nameF.y-nameF.h);
          // The actual native no-photo text ascent was measured separately
          // for these two stock presentations; maintain all source sizes.
          if(template==="citrus"){title.afterMm=Math.max(0,title.afterMm-2.5);name.afterMm=Math.max(0,name.afterMm-.5);}
          if(template==="edelDark"){title.afterMm=Math.max(0,title.afterMm-1);name.afterMm=Math.max(0,name.afterMm-.55);}
          if(["edel","pastell","klassisch"].includes(template)){title.afterMm=Math.max(0,title.afterMm-1.5);name.afterMm=Math.max(0,name.afterMm-.8);}
          if(template==="brief"){title.afterMm=Math.max(0,title.afterMm-.7);name.afterMm=Math.max(0,name.afterMm-.8);}
          if(["verlauf2","verlauf3"].includes(template)){title.afterMm=Math.max(0,title.afterMm-2.7);name.afterMm=Math.max(0,name.afterMm-.8);}
          title.indentMm=titleF.x-part.page.margins.left;name.indentMm=nameF.x-part.page.margins.left;
          const browser=[a,b,c,d,birth,birth];
          for(const [i,para] of p.entries()){
            const f=browser[i];exact(para!,f);
            const next=i<2?c:i<4?birth:undefined;
            if(next)para!.afterMm=Math.max(0,next.y-f.y-f.h);
            para!.indentMm=0;
          }
          header.rows=[0,2,4].map(i=>({cells:[[p[i]!],[p[i+1]!]],keepTogether:true}));
          header.indentMm=template==="colorful"?Math.max(0,a.x-part.page.margins.left):0;header.widthMm=available-header.indentMm;header.widths=[1,1];header.columnWidthsMm=[track,null];header.afterMm=0;
          if(header.decoration){header.decoration.paddingXMm=0;header.decoration.paddingYMm=0;}
          person.blocks=[header];
          const first=pages[0].find(x=>x.kind==="section"&&x.id!=="cv.section.person");
          const firstGroup=flow[0].main!.rubrics[0];
          if(first?.kind==="section"&&first.heading&&firstGroup){
            const hf=get(first.heading.id),before=first.heading.beforeMm;
            if(hf){
              const physicalGap=hf.y-birth.y-birth.h;
              const spacer=pages[0].filter(x=>x.kind==="spacer"&&x.id.startsWith("cv.legacy.lead.")).reduce((sum,x)=>sum+(x.kind==="spacer"?x.heightMm:0),0);
              first.heading.beforeMm=Math.max(0,physicalGap-spacer-.7);
              if(first.heading.measuredInlineRule){
                const rule=first.heading.measuredInlineRule;
                rule.yMm=Math.max(0,rule.yMm+first.heading.beforeMm-before);
                if(rule.yMm+rule.heightMm>19.9&&first.heading.beforeMm>12){
                  const extra=first.heading.beforeMm-12;
                  pages[0].splice(pages[0].indexOf(first),0,{kind:"spacer",id:"cv.legacy.no-photo.lead."+firstGroup.key,heightMm:extra});
                  first.heading.beforeMm-=extra;rule.yMm-=extra;
                }
              }
            }
          }
        }
      }
    }
    if(template==="modern"&&!walkBlocks(pages[0]).some(b=>b.kind==="image"&&b.id==="cv.person.photo")&&header?.kind==="table"){
      const name=pages[0].find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.person.name");
      const fields=flow[0].mainFields??[];
      const addr=fields.find(f=>f.id==="cv.person.address"),phone=fields.find(f=>f.id==="cv.person.phone"),birth=fields.find(f=>f.id==="cv.person.geburtsdatum");
      const rows=header.rows.map(r=>r.cells.flat());
      if(name&&addr&&phone&&birth&&rows.length===3&&rows.every(r=>r.length===2&&r.every(p=>p.kind==="paragraph"&&p.runs.length===1))){
        // Without the photo's wrap anchor Word has a different default
        // contact-cell ascent. Keep the witnessed row pitch and reserve the
        // measured lead after the name in the editable body.
        name.afterMm+=2.4;
        for(const [i,row] of rows.entries())for(const p of row)if(p.kind==="paragraph"){
          p.exactLineHeightPt=[addr,phone,birth][i].lh;delete p.minimumLineHeightPt;
          p.beforeMm=0;p.afterMm=0;
        }
        const first=pages[0].find(b=>b.kind==="section"&&b.id!=="cv.section.person");
        if(first?.kind==="section"&&first.heading)first.heading.beforeMm=Math.max(0,first.heading.beforeMm-1);
      }
    }
  }
  if(pages.some((p,i)=>!p.length&&!flow[i].free?.some(r=>r.key==="person"))||original!==signature(pages.flat()))return fail();
  if(variant)for(const [i,page] of flow.entries()){
    const shapes:DecorativeShape[]=[];
    for(const [j,a] of (page.art??[]).entries()){
      const color=cssFooterRgb(a.color);
      if(!color||![a.x,a.y,a.w,a.h].every(Number.isFinite)||a.x<0||a.y<0||a.w<=0||a.h<=0||a.x+a.w>210.05||a.y+a.h>297.05)continue;
      const add=(suffix:string,x:number,y:number,w:number,h:number,fill:string,opacity:number,strokeWidth=0,strokeColor=fill)=>{
        if(w<=0||h<=0||x<0||y<0||x+w>210.05||y+h>297.05)return;
        shapes.push({kind:"decorative-shape",id:"cv.legacy."+variant+"."+i+"."+j+"."+suffix,
          semanticText:false,shape:a.kind==="axis"||a.kind==="header"?"rect":"circle",xMm:x,yMm:y,widthMm:w,heightMm:h,
          radiusMm:0,opacity,fill:{color:fill},stroke:{color:strokeColor,widthMm:strokeWidth},paintLayer:20+shapes.length});
      };
      if(a.kind==="axis"||a.kind==="header")add(a.kind,a.x,a.y,a.w,a.h,color,a.kind==="axis"?.13:.12);
      else if(a.kind==="heading"){
        add("white",a.x,a.y,a.w,a.h,"FFFFFF",1);
        add("outline",a.x+a.border/2,a.y+a.border/2,a.w-a.border,a.h-a.border,"FFFFFF",.5,a.border,color);
      }else {
        add("rim",a.x-.225,a.y-.225,a.w+.45,a.h+.45,color,.16);
        add("white",a.x,a.y,a.w,a.h,"FFFFFF",1);
        add("dot",a.x+a.border,a.y+a.border,a.w-2*a.border,a.h-2*a.border,color,.43);
      }
    }
    if(i===0&&shapes.length){
      // Scoped first-page art requires an explicit first-page header. Preserve
      // the existing default header text if it was shared by both pages.
      if(!part.firstHeader)part.firstHeader=part.header.map(p=>({...p,id:p.id+".legacy-first",runs:p.runs.map(r=>({...r,id:r.id+".legacy-first"}))}));
      part.headerShapes=[...(part.headerShapes??[]),...shapes.map(a=>({...a,repeat:"first" as const}))];
    }
    else if(shapes.length)pages[i].unshift(...shapes);
  }
  // Native stock long-CV footer reserve may be larger than the actual
  // A4 story bottom. When the first masonry fragment demonstrably occupies
  // that reserved region, keep the real measured padding rather than let
  // Word relocate the complete editable table to another sheet.
  if(variant){
    const lastStory=flow.at(-1)!.main!,last=lastStory.rubrics.at(-1),tail=last?.rows.at(-1),child=tail&&last&&rowMap.get(last.key)?.get(tail.index);
    if(n===1&&tail&&tail.y+tail.h>297-part.page.margins.bottom-.5&&tail.y+tail.h<=297-lastStory.bottom+.2)
      part.page.margins.bottom=Math.min(part.page.margins.bottom,lastStory.bottom);
    if(tail&&tail.y+tail.h>297-lastStory.bottom-5){
      const trailing=child&&walkBlocks([child]).filter((b):b is Paragraph=>b.kind==="paragraph").at(-1);
      if(trailing)trailing.afterMm=0;
      if(n===1)part.page.margins.bottom=Math.min(part.page.margins.bottom,lastStory.bottom);
    }
  }
  if(variant&&n>1){
    const story=flow[0].main!,last=story.rubrics.at(-1),tail=last?.rows.at(-1);
    if(tail&&tail.y+tail.h>297-part.page.margins.bottom-(template==="terracotta"?3:.5)&&tail.y+tail.h<=297-story.bottom+.2)
      part.page.margins.bottom=Math.min(part.page.margins.bottom,story.bottom);
    const timelineSeam=variant==="timeline"&&["freundlich","human","terracotta"].includes(template)&&last?.key==="erfahrung";
    if(tail&&tail.y+tail.h>297-story.bottom-(timelineSeam?6:4)){
      part.page.margins.bottom=Math.min(part.page.margins.bottom,story.bottom);
      const child=last&&rowMap.get(last.key)?.get(tail.index);
      const paragraphs=child?walkBlocks([child]).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.afterMm>0):[];
      // Only the witnessed trailing whitespace on the explicit final
      // row may become the structural page-break reserve.
      if(paragraphs.length)paragraphs.at(-1)!.afterMm=Math.max(0,paragraphs.at(-1)!.afterMm-(timelineSeam?2.7:1.1));
    }
  }
  if(n>1&&flow[0].main!.rubrics.some(r=>r.masonry)){
    const first=flow[0].main!,end=Math.max(...first.rubrics.map(r=>r.y+r.h));
    if(Number.isFinite(first.bottom)&&first.bottom>=1&&end>297-part.page.margins.bottom+.1&&
      end<=297-first.bottom+.5&&first.bottom<part.page.margins.bottom)
      part.page.margins.bottom=first.bottom;
    // Writer also reserves the footer distance even for an empty native
    // footer story. An empty footer has no semantic/paint ownership to
    // move, so keep its anchor inside the measured page padding.
    const emptyFooter=[...part.footer,...(part.firstFooter??[])].every(p=>p.runs.every(r=>!r.text.trim()))&&
      !part.footerFrames?.length&&!part.footerShapes?.length;
    const measuredBottom=Math.min(...flow.map(p=>p.main!.bottom));
    if(emptyFooter&&measuredBottom>=1&&part.page.footerDistanceMm>measuredBottom-1)
      part.page.footerDistanceMm=Math.max(0,measuredBottom-1);
  }
  // Timeline's reading inset belongs to ordinary/full-width sections. An
  // automatically placed personal half-row starts at the unshifted lane;
  // a full-width personal-only continuation starts at its witnessed ink/picture
  // edge. This also handles a moved identity, where no stock header exists.
  const timelinePageInset=(i:number)=>{
    if(variant!=="timeline")return 0;
    const witness=flow[i],story=witness.main!;
    const heading=witness.mainFields?.find(f=>f.id.startsWith("cv.section.")&&f.id.endsWith(".heading"));
    const person=story.rubrics.find(r=>r.key==="person"&&!r.half);
    const bodyStart=heading?.x??(person?Math.min(...(person.fields??[]).map(f=>f.x),person.photo?.x??Infinity):story.left);
    const delta=bodyStart-story.left;
    return Number.isFinite(delta)&&delta>=0&&delta<15?delta:0;
  };
  if(variant==="timeline"&&!flow[0].identity){
    const shift=timelinePageInset(0),target=flow[0].main!.left+shift;
    const difference=target-part.page.margins.left;
    if(Math.abs(difference)<15){
      part.page.margins.left=target;
      for(const p of new Set([...part.header,...(part.firstHeader??[]),...part.footer,...(part.firstFooter??[])]))p.indentMm=(p.indentMm??0)-difference;
    }
    for(const [idx,blocks] of pages.entries()){
      const story=flow[idx].main!,inset=timelinePageInset(idx);
      for(const table of blocks)if(table.kind==="table"&&/\.half-page-table\.\d+$/.test(table.id)){
        const key=table.id.replace(/^cv\.section\./,"").replace(/\.half-page-table\.\d+$/,"");
        const group=story.rubrics.find(r=>r.key===key&&r.half),lanes=group&&story.rubrics.filter(r=>r.half&&r.pair===group.pair);
        if(lanes?.length&&Math.abs(Math.min(...lanes.map(r=>r.x))-story.left)<.5&&inset>0){
          table.indentMm=-inset;table.bodyBoundary="paragraph";table.bodyBoundaryKeepNext=false;
        }
      }
    }
  }
  // The two structural 1pt paragraphs for each floating table still occupy
  // native story space although the editable table itself is page anchored.
  // Reserve exactly that space, not arbitrary font/anchor calibration.
  const freeBoundaryMm=(i:number)=>(flow[i].free?.length??0)*2*25.4/72;
  if(freeKeys.size)part.page.margins.top=Math.max(0,part.page.margins.top-freeBoundaryMm(0));
  part.blocks=pages.flatMap((b,i)=>i?[{kind:"page-break" as const,id:"cv.margin.page."+(i+1),pageBreakBefore:true,
    continuationMargin:{leftMm:flow[i].main!.left+timelinePageInset(i),rightMm:flow[i].main!.right,topMm:Math.max(0,flow[i].main!.top-freeBoundaryMm(i)),bottomMm:flow[i].main!.bottom}},...b]:b);
  delete part.layout.pagination;
  return true;
}
export function needsStandalonePlainLetterWrap(project:any):boolean {
  const data=project?.letter?.data;
  return !!data?.text?.trim()&&!data.richTextHtml?.trim()&&!data.images?.length;
}
export function needsStandaloneLetterRoleFlow(project:any):boolean {
  const d=project?.letter?.design;if(!d)return false;
  const c=normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter));
  const scope=c.sync?c.shared:c.letter;
  const modernClassicContact=d.template==="modern"&&project.cv?.design?.template==="modern"&&standaloneClassicCv("modern",project.cv?.portableState?.layout)&&scope.headerMode==="contact";
  const modernFloats=d.template==="modern"&&scope.headerMode==="contact"&&
    project.letter.data?.images?.some((image:any)=>["left","right"].includes(image.placement));
  return !!modernFloats || !project.letter.data?.images?.length && (modernClassicContact||
    [d.senderTypography,d.recipientTypography,d.subjectTypography,d.bodyFont,d.bodyFontSizePt,d.dateFont,d.dateFontSizePt,d.attachmentsFont,d.attachmentsFontSizePt].some(v=>v!=null)||
    [d.senderAlign,d.recipientAlign,d.dateAlign].includes("right")||
    [d.ruleAfterSender,d.ruleAfterRecipient,d.ruleAfterSubject].some(Boolean)||!!scope.letterRecipientOffsetYMm||customHeaderGeometry(scope)||customContactHeader(scope)||customFooterGeometry(scope)||!!d.chromeContent?.headerTitleEnabled||!!d.chromeContent?.headerTextEnabled||
    !!normalizeDossierPageMarginsState(project.pageMargins).letter||d.continuationTopMarginMm!=null
  );
}
export async function renderModernSidebarProbe(project: Parameters<typeof modernSidebarProbeSnapshot>[0],studioRail?:{topMm:number;heightMm:number},part?:DocumentPart["id"],explicitContinuation?:{key?:string;inkTopMm?:number;natural?:true},letterColumns?:{count:number;strings:string[];gapMm:number}[],letterRoleWitness?:LetterRoleWitness,contactHeaderWitness?:ContactHeaderWitness,footerWitness?:FooterWitness,freeWitness?:FreeWitness[],compatibilityWarnings?:string[],practiceRubricWitness?:CvPracticeRubricWitness) {
  const issues: string[] = [];
  const originalCv=cvPdfDocumentFromSaved(project.cv);
  const rawLegacy=(project.cv as any)?.portableState;
  const legacyVariant=originalCv&&legacyClassicFlowSupported(originalCv,rawLegacy)?rawLegacy.layout:undefined;
  // Import the old layout ID without rewriting it. The private Classic
  // native seed is projected onto the actual measured legacy browser flow.
  if(legacyVariant){
    if((!part||part==="cv")&&!contactHeaderWitness?.cvFlow?.length)
      throw Error("Dieser ältere Lebenslaufaufbau muss vor dem Word-Export vollständig geprüft werden.");
    const cv=project.cv as any;project={...project,cv:{...cv,portableState:{...cv.portableState,layout:"classic"}}};
  }
  // A choice of horizontal line or rubric typography must not disable the
  // reviewed native body/contact/photo geometry. Keep the user's raw design
  // untouched; apply their actual heading treatment after the baseline.
  const requestedRubric=(project.cv as any)?.design;
  const explicitRule=requestedRubric?.headingRule;
  const measuredRuleChoice=["full","short","none"].includes(explicitRule)&&!!contactHeaderWitness?.cvRubricRules;
  const requestedRubricSurface=measuredRuleChoice?supportedAuthoredCv(project):null;
  if(measuredRuleChoice){
    const design={...requestedRubric};
    for(const key of ["headingRule","sectionTitleFontSizePx","sectionTitleColor","sectionTitleBold","sectionTitleItalic","sectionTitleUnderline","sectionTitleMarginBottomPx"])delete design[key];
    project={...project,cv:{...(project.cv as any),design}};
  }
  // Keep the reviewed native stock body geometry for ordinary half-row
  // stories, then apply actual paired widths to semantic sections late.
  const originalHalfLayouts=Object.entries((project.cv as any)?.data?.sectionLayouts??{}).filter(([key,v]:any)=>key!=="person"&&v?.width==="half"&&v.positioning!=="free");
  const originalFreeLayouts=Object.entries((project.cv as any)?.data?.sectionLayouts??{}).filter(([key,v]:any)=>key!=="person"&&v?.positioning==="free");
  const originalPersonFree=(project.cv as any)?.data?.sectionLayouts?.person?.positioning==="free"&&standaloneSidebarFree((project.cv as any)?.design?.template,"person");
  const originalPersonLayout={page:1,width:"full",positioning:"flow",packing:"rows",...(project.cv as any)?.data?.sectionLayouts?.person};
  const originalPersonReordered=((project.cv as any)?.data?.sectionOrder?.[0]??"person")!=="person";
  const originalPersonFlow=originalPersonLayout?.positioning==="flow"&&(originalPersonLayout.page===2||originalPersonLayout.width==="half"||originalPersonReordered);

  // A relocated Classic personal composite leaves exactly the same reading
  // story whether or not it has a portrait. The older no-photo native
  // profiles were calibrated for the ordinary combined header and inflate
  // that independent story. Use a private transparent image solely to pick
  // the reviewed body profile; it is discarded before serialization.
  const privateFreePersonPhotoSeed=originalPersonFree&&standaloneClassicCv((project.cv as any)?.design?.template,(project.cv as any)?.portableState?.layout)&&!(project.cv as any)?.data?.person?.foto;
  const privateAutoPersonPhotoSeed=originalPersonFlow&&standaloneClassicCv((project.cv as any)?.design?.template,(project.cv as any)?.portableState?.layout)&&!(project.cv as any)?.data?.person?.foto;
  const originalFreePortraitPosition=originalPersonFree&&standaloneClassicCv((project.cv as any)?.design?.template,(project.cv as any)?.portableState?.layout)?standaloneCvPhotoPlacementSettings(project):null;
  const separatePersonPortrait=originalFreePortraitPosition?.position==="free"&&(project.cv as any)?.data?.person?.foto?
    {source:(project.cv as any).data.person.foto,...originalFreePortraitPosition,style:standalonePhotoSettings(project,"cv")!}:null;
  if((originalPersonFree||privateAutoPersonPhotoSeed)&&standaloneClassicCv((project.cv as any)?.design?.template,(project.cv as any)?.portableState?.layout)){
    const cv=project.cv as any;
    // The relocated composite is measured from the actual Web layout.
    // The private normal-header seed must not switch the independent
    // body to a different no-photo / unaligned or right-portrait profile.
    project={...project,cv:{...cv,design:{...cv.design,personalInfoAligned:true},
      data:(privateFreePersonPhotoSeed||privateAutoPersonPhotoSeed)?{...cv.data,person:{...cv.data.person,foto:"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgYAAAAAMAASsJTYQAAAAASUVORK5CYII="}}:cv.data,
      portableState:{...cv.portableState,photoPlacement:{...cv.portableState?.photoPlacement,mode:"auto"}}}};
  }


  if((!part||part==="cv")&&!standaloneSidebarMasonry((project.cv as any)?.design?.template)&&!standaloneClassicCv((project.cv as any)?.design?.template,(project.cv as any)?.portableState?.layout)&&originalHalfLayouts.some(([,v]:any)=>v?.packing==="masonry"))
    throw Error("Die kompakte Spaltenanordnung wird im Sidebar-Aufbau noch nicht unterstützt. Wähle Nebeneinander in Zeilen.");
  if((!part||part==="cv")&&(originalFreeLayouts.length||originalPersonFree||originalPersonFlow)&&!contactHeaderWitness?.cvFlow?.length)
    throw Error("Die freie Rubrikposition konnte für Word nicht vermessen werden.");
  // The legacy Ribbon side story is only 25 mm wide. Compact half lanes
  // need a readable physical rail; derive it from the original choice
  // before the internal Word seed is converted to full-width rubrics.
  const originalRibbonSideMasonry=(project.cv as any)?.design?.template==="ribbon"&&
    originalHalfLayouts.some(([key,v]:any)=>v?.packing==="masonry"&&
      (((project.cv as any).portableState?.placements?.[key]??(["kontakt","sprachen","hobbys","staerken"].includes(key)?"side":"main"))==="side"));
  if(originalRibbonSideMasonry)project={...project,cv:{...(project.cv as any),portableState:{...(project.cv as any).portableState,standaloneMasonryRail:true}}};
  if((originalHalfLayouts.length||originalFreeLayouts.length||originalPersonFree||originalPersonFlow)&&contactHeaderWitness?.cvRubricRules){
    const data={...(project.cv as any).data},sectionLayouts={...data.sectionLayouts};
    for(const [key,v] of originalHalfLayouts)sectionLayouts[key]={...(v as any),width:"full",packing:"rows"};
    for(const [key,v] of originalFreeLayouts)sectionLayouts[key]={...(v as any),width:"full",packing:"rows",positioning:"flow"};
    if(originalPersonFree||originalPersonFlow){
      sectionLayouts.person={...sectionLayouts.person,width:"full",packing:"rows",positioning:"flow",page:1};
      if(Array.isArray(data.sectionOrder))data.sectionOrder=["person",...data.sectionOrder.filter((key:string)=>key!=="person")];
    }
    data.sectionLayouts=sectionLayouts;
    // Main keeps reference cards stacked inside a half-width rubric.
    // Preserve the saved toggle for when the user returns to full width.
    if([...originalHalfLayouts,...originalFreeLayouts.filter(([,v]:any)=>v.width==="half")].some(([key])=>key==="referenzen"))data.referencesSideBySide=false;
    project={...project,cv:{...(project.cv as any),data}};
  }
  // When the genuine Web page witness shows one sheet, "no header from
  // page 2" must not disturb the already calibrated first-page native flow.
  // Retain a separate empty continuation story for future editing in Word.
  const explicitCvTop=millimetres(project.cv?.portableState?.continuationTopMarginMm??project.cv?.portableState?.continuationGapMm);
  const originalCvMargins=normalizeDossierPageMarginsState(project.pageMargins).cv;
  const explicitLetterTop=millimetres(project.letter?.design?.continuationTopMarginMm);
  const originalLetterMargins=normalizeDossierPageMarginsState(project.pageMargins).letter;
  const projectCvFlow=part!=="letter"&&part!=="cover"&&!!(originalCvMargins||explicitCvTop!==undefined)&&!!contactHeaderWitness?.cvFlow?.length;
  // For bounded Classic half-row margin edits, keep the template's
  // calibrated editable body as a private seed and then use the actual A4
  // witness to change only the physical insets. The imported/saved margin
  // values are never modified.
  const halfMarginSeed=(originalHalfLayouts.length+originalFreeLayouts.length)>0&&originalCvMargins&&projectCvFlow&&
    contactHeaderWitness?.cvFlow?.[0]?.main;
  if(halfMarginSeed){
    project={...project,pageMargins:{...(project.pageMargins as Record<string,unknown>),cv:null}};
  }
  const seedCv=halfMarginSeed?supportedAuthoredCv(project):null;
  if(projectCvFlow&&explicitCvTop!==undefined){
    const portableState={...project.cv.portableState,continuationTopMarginMm:null};delete portableState.continuationGapMm;
    project={...project,cv:{...project.cv,portableState}};
  }
  const savedChrome=standaloneChromeState(project),scopes=(part==="cover"?[]:part?[part]:["cv","letter"]) as ("cv"|"letter")[];
  const oneSheetNone=scopes.filter(scope=>{
    const o=savedChrome.sync?savedChrome.shared:savedChrome[scope];
    return contactHeaderWitness?.[scope]?.length===1&&o.headerDifferentFirstPage&&o.headerMode==="contact"&&o.headerContinuationMode==="none";
  });
  const projectedScopes=savedChrome.sync&&oneSheetNone.length!==scopes.length?[]:oneSheetNone;
  if(projectedScopes.length){
    let chrome=savedChrome;
    for(const scope of projectedScopes)chrome=patchDossierChromeState(chrome,scope,{headerDifferentFirstPage:false});
    project={...project,chrome};
  }
  const source = modernSidebarProbeSnapshot(project);
  // Field-level B/I/U must not disable the measured stock geometry paths.
  // Apply them after calibration, keeping every native semantic run intact.
  const explicitFieldStyles=part==="cover"?{}:standaloneFieldStyles(project,part);
  const freeCover=(!part||part==="cover")&&source.cover.customFieldIds?.length?modernAuthoredCover(project.cover):null;
  const freeCv=(!part||part==="cv")&&source.cv.design.useElements&&source.cv.elements.length?standaloneInteriorFreeElements(project,"cv"):null;
  const freeLetter=(!part||part==="letter")&&source.letter.design.freeElements?.items.length?standaloneInteriorFreeElements(project,"letter"):null;
  if(source.cv.design.useElements)source.cv={...source.cv,design:{...source.cv.design,useElements:false},elements:[],elementStyles:{}};
  if(source.letter.design.freeElements?.items.length)source.letter={...source.letter,design:{...source.letter.design,freeElements:undefined}};

  if(source.cover.customFieldIds?.length){
    const custom=new Set(source.cover.customFieldIds);
    if(source.cover.blocks.some(b=>!custom.has(b.id)&&(custom.has(b.style.follows??"")||custom.has(b.style.above??""))))
      throw Error("Ein Vorlagenelement ist an ein eigenes Element gebunden. Löse die Verknüpfung für Word oder nutze PDF.");
    source.cover={...source.cover,blocks:source.cover.blocks.filter(b=>!custom.has(b.id)),customFieldIds:[]};
  }

  // A free portrait overlays the page, not the text track. Build the same
  // editable text flow as an opening without an inline photo, then attach
  // the original native picture exactly once at its authored physical point.
  const photoPosition=standaloneCvPhotoPlacementSettings(project);
  const freeCvPhoto=separatePersonPortrait??(photoPosition?.position==="free"&&source.cv.data.person.foto
    ? {source:source.cv.data.person.foto,...photoPosition,style:standalonePhotoSettings(project,"cv")!}:null);
  if(freeCvPhoto&&!separatePersonPortrait){
    source.cv.data={...source.cv.data,person:{...source.cv.data.person,foto:null}};
  }
  if(part!=="cover"){
    const state=standaloneChromeState(project);
    for(const scope of (part?[part]:["cv","letter"]) as ("cv"|"letter")[]){
      const o=state.sync?state.shared:state[scope];
      if(o.headerDifferentFirstPage&&o.headerMode!=="contact"&&o.headerContinuationMode==="contact")
        throw Error("Eine grössere Kontakt-Kopfzeile ab Seite 2 ist im Word-Export noch nicht verfügbar. Nutze PDF oder wähle den Kontakt-Header auch auf Seite 1.");
    }
  }
  // Imported files may list rubric order independently of physical pages.
  // Keep the native export snapshot in the same stable page order as Web.
  if(cvSectionOrder(source.cv.data).some(key=>cvSectionLayout(source.cv.data,key).page===2)){
    const d=source.cv.data;
    source.cv.data={...d,sectionOrder:cvSectionOrder(d).sort((a,b)=>cvSectionLayout(d,a).page-cvSectionLayout(d,b).page)};
  }
  if (source.cover.colors.coverPaper) {
    // Main paints paper through both the page and the template's background
    // slot. Only the isolated native export snapshot receives this alias.
    source.cover={...source.cover,colors:{...source.cover.colors,bg:source.cover.colors.coverPaper}};
  }
  if (source.cover.colors.coverInk) {
    const ink=source.cover.colors.coverInk;
    source.cover={...source.cover,blocks:source.cover.blocks.map(block=>coverTextRole(block,source.cover.template)&&!hasUserStyle(block,"color")
      ? {...block,style:{...block.style,color:ink},userStyleKeys:[...new Set([...((block as UserStyledBlock).userStyleKeys??[]),"color"])]} as UserStyledBlock : block)};
  }
  if (["klassisch","edel","edelDark"].includes(source.cover.template)) {
    // Original CSS uppercases the two footer labels, even for an imported font.
    source.cover={...source.cover,blocks:source.cover.blocks.map(block=>
      ["kontaktTitel","beilagenTitel"].includes(block.id) ? {...block,style:{...block.style,uppercase:true,tracking:0}} : block)};
  }
  if (String(source.cover.template)==="edelDark") {
    // The app registers the legacy authored profile, but its shared CSS still
    // applies semantic type roles. Resolve those roles on the native copy.
    const cover=source.cover;
    source.cover={...cover,blocks:cover.blocks.map(block=>{
      if (block.kind!=="text") return block;
      const {style,paintOpacity}=coverTextPresentation(block,cover.template,cover.colors);
      return {...block,style:{...style,opacity:style.opacity*paintOpacity},
        userStyleKeys:[...new Set([...((block as UserStyledBlock).userStyleKeys ?? []),
          "weight","tracking","lineHeight","uppercase","opacity"])]} as UserStyledBlock;
    })};
  }
  if (["verlauf2","verlauf3"].includes(source.cover.template) && !source.cover.colors.coverInk) {
    // Main's template CSS makes every descendant of the hero text white,
    // including the authored rich-text profession run. Paint only the export
    // snapshot; preserve the saved JSON and independent native text.
    source.cover={...source.cover,blocks:source.cover.blocks.map(block=>
      block.kind==="text" && ["eyebrow","ortDatum","kicker","beruf","name","anTitel","empfaenger"].includes(block.id)
        ? {...block,lines:block.lines.map(line=>typeof line==="string" ? line :
            line.map(segment=>({...segment,color:"#ffffff"})))} : block)};
  }
  const mixed = new Set([source.cover.template,source.letter.design.template,source.cv.design.template]).size > 1;
  const authored = modernAuthoredCv(project);
  const profiledClassicSurface=!authored?.template&&(source.cv.design.template!=="modern" || source.settings.cvLayout==="classic") && ["modern","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(source.cv.design.template) ? supportedAuthoredCv(project) : null;
  const geometry = authored?.geometry;
  const data = source.cv.data;
  const ordinaryFlow = cvSectionOrder(data).every(key => {
    const section = cvSectionLayout(data,key);
    return (section.page===1||key!=="person") && section.positioning === "flow" &&
      section.width === "full" && section.packing === "rows";
  });
  const explicitSidebarPages=source.settings.cvLayout==="sidebar"&&cvSectionOrder(data).some(key=>cvSectionLayout(data,key).page===2);
  const sharedSidebar = ordinaryFlow && !!geometry && source.settings.cvLayout === "sidebar" &&
    source.settings.cvContinuationTopMarginMm === undefined && (source.settings.cvPhotoPlacement?.mode !== "frei"||!!freeCvPhoto);
  const cvDesign=source.cv.design;
  const alignNativeCv=sharedSidebar && (cvDesign.font==="sans" || !!authored?.template&&["edelDark","edel","welle","pastell","klassisch","monoLuxe"].includes(authored.template)&&cvDesign.font==="times") && !cvDesign.useElements &&
    !cvDesign.sectionTitlePill && !cvDesign.sectionTitleOffsetMm && !cvDesign.sectionContentIndentMm &&
    !cvDesign.sectionTitleFontSizePx && cvDesign.sectionTitleMarginBottomPx===undefined &&
    !Object.keys(source.cv.elementStyles ?? {}).length &&
    !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv."));
  const letter=modernAuthoredLetter(project);
  if(letter)source.letter.data={...source.letter.data,images:letter.images.map(image=>{
    const box=image.box;return {...image,widthMm:box.widthMm,topMm:box.topMm,gapMm:box.gapMm,side:box.side,xMm:box.placement==="free"?box.xMm:undefined};
  })};
  const ordinaryContactLetter=letter?.geometry.effectiveHeaderMode==="contact" &&
    !letter.chrome.letterRecipientOffsetYMm && !letter.chrome.headerContentOffsetYMm &&
    !letter.chromeContent.headerTitle && !letter.chromeContent.headerText &&
    letter.chrome.headerDifferentFirstPage===false;
  const sharedLetter=ordinaryContactLetter && !sourceLetterFlowInputIssue(source,"modern");
  const sharedCitrusLetter=ordinaryContactLetter && source.letter.design.template==="citrus" &&
    !source.settings.margins?.letter && !source.letter.design.freeElements?.items.length &&
    !source.letter.design.ruleAfterSender && !source.letter.design.ruleAfterRecipient &&
    !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("letter."));
  if (sharedLetter && letter) {
    // The contact group already reserves the Web header zone. A native
    // paragraph has its own ink lead, so no second recipient inset is needed.
    const top=letter.geometry.content.top;
    source.settings.flowPageTops={letter:{firstMm:top,continuationMm:top}};
  }
  let coverMetrics=await measureSupportedNativeCover(source.cover);
  // The plain-JS preview uses its resolved CSS font stack. The legacy
  // Word badge advance used the shared template font instead; at 600 weight
  // the painted pill was too narrow. Measure the actual preview text
  // advance before validating the native authored frame.
  if(source.cover.template==="modern"&&coverMetrics?.blocks.lehrbeginn?.badgeAdvanceMm){
    const visual=modernAuthoredCover(project.cover)?.blocks.find(b=>b.id==="lehrbeginn");
    const block=source.cover.blocks.find(b=>b.id==="lehrbeginn");
    const ctx=document.createElement("canvas").getContext("2d");
    if(ctx&&visual?.kind==="text"&&block?.kind==="text"&&visual.style.bg&&visual.lines.length===1&&
       !["font","size","weight","tracking","align"].some(k=>hasUserStyle(block,k as "font"))){
      const value=visual.lines[0].map(run=>run.t).join("");
      const st=visual.style;
      ctx.font=`${st.italic?"italic ":""}${st.weight} ${visual.size}pt ${st.fontFamily}`;
      const width=ctx.measureText(st.uppercase?value.toUpperCase():value).width*25.4/96+
        value.length*st.tracking*visual.size*25.4/72;
      if(Number.isFinite(width)&&width>0&&width+2*st.padX<=st.w)
        coverMetrics.blocks.lehrbeginn.badgeAdvanceMm=width;
    }
  }
  const compactModernSidebar=sharedSidebar && letter?.design.template==="modern" && letter.geometry.effectiveHeaderMode==="compact" && !source.letter.design.freeElements?.items.length;
  const nativeOptions={
    ...(sharedSidebar ? {cvSidebarComposition:"shared-body-stories" as const,...((authored?.portableStudio||authored?.portableLedger||authored?.portablePhysicalRail||authored?.template==="freundlich"&&authored.chromePages[0].geometry.effectiveHeaderMode==="compact"||(authored?.fullRail&&authored?.template&&Math.abs(((project.cv as any)?.design?.sidebarPct??.3)-.3)>.0001))?{cvSidebarStandaloneGeometry:[authored.geometry,authored.continuationGeometry] as const,...((authored?.portablePhysicalRail||(authored?.fullRail&&authored?.template&&Math.abs(((project.cv as any)?.design?.sidebarPct??.3)-.3)>.0001))?{cvSidebarStandalonePhotoWidth:authored.photo.width,cvSidebarStandaloneRailPicture:authored.template==="ribbon"}:{})}:{}),...(explicitSidebarPages?{cvExplicitPageStarts:true as const}:{})} : {}),
    ...(alignNativeCv && authored?.photo.position==="sidebar" ? {cvPhotoComposition:"ordinary-picture" as const} : {}),
    ...(sharedLetter ? {letterFlowComposition:"source-lines-with-recipient-guard" as const} : {}),
  };
  const model = await (async () => {
    if (mixed || compactModernSidebar || standaloneClassicCv(source.cv.design.template,source.settings.cvLayout) || authored&&source.cv.design.template!=="modern") {
      // Main composes each mixed dossier part natively. Reuse the Modern
      // cover/CV options and apply the same CV spacing below.
      const authoredCover=(input:typeof source, metrics:Awaited<ReturnType<typeof measureSupportedNativeCover>>)=>buildDossierDocModel(input,{
        exportPart:"cover",...(metrics ? {
          coverComposition:"authored-frames" as const,coverTextMetrics:metrics,
          ...(!["serioes","human"].includes(input.cover.template) ? {coverBadgePlacement:"body" as const} : {}),
        } : {}),
      });
      let cover;
      try {
        cover=authoredCover(source,coverMetrics);
      } catch (firstError) {
        let error=firstError;
        // Main's Warm 2/3 date can straddle the teal/amber seam. Editable Word
        // text has no reliable backdrop alpha across that seam. Retry with
        // opaque ink only for a stock date, without moving it or editing JSON.
        if (["warm2","warm3"].includes(source.cover.template) && String(error).includes(
            "translucent header text no longer fits its stationery region: cover.ortDatum")) {
          const date=source.cover.blocks.find(b=>b.id==="ortDatum");
          if (date && !hasUserStyle(date,"opacity")) {
            const exactDate:UserStyledBlock={...date,style:{...date.style,opacity:1},
              userStyleKeys:[...((date as UserStyledBlock).userStyleKeys ?? []),"opacity"]};
            const adjusted={...source,cover:{...source.cover,blocks:source.cover.blocks.map(b=>b===date ? exactDate : b)}};
            try {
              const metrics=await measureSupportedNativeCover(adjusted.cover);
              if (metrics) cover=authoredCover(adjusted,metrics);
            } catch (retryError) {error=retryError;}
          }
        }
        if (["verlauf2","verlauf3"].includes(source.cover.template) && String(error).includes(
            "Zu starker Farbwechsel hinter Titelblatttext: cover.ortDatum")) {
          // Stock date is translucent over the gradient and the soft
          // white disk. Word uses solid editable text; sample its midpoint
          // instead of falling back to the unrelated generic chapter layout.
          const input=source.cover;
          const date=input.blocks.find(b=>b.id==="ortDatum");
          const advance=coverMetrics?.blocks.ortDatum?.unwrappedInkWidthMm;
          const [base,...overlays]=registeredAppCoverProfile(input.template)?.structuralMotifs ?? [];
          if (date?.kind==="text" && advance && date.style.align==="right" &&
              !["x","y","w","align","opacity","color"].some(key=>hasUserStyle(date,key as keyof typeof date.style)) &&
              base?.gradientStops && base.angleDeg!==undefined) {
            const {style,paintOpacity}=coverTextPresentationForDocx(date,input.template,input.colors);
            const palette=["primary","secondary","accent"].map(slot=>resolveColor(slot,input.colors));
            if (palette.every(value=>/^#[0-9a-f]{6}$/i.test(value))) {
              const [start,mid,end]=palette.map(value=>value.slice(1));
              const warm=input.template==="verlauf3";
              const stops=[{offsetPct:warm ? 0 : 2,color:start},{offsetPct:warm ? 72 : 68,color:mid},
                {offsetPct:100,color:compositeTextColor(mid,end,warm ? .4717 : .36)}];
              const x=style.x+style.w-advance/2,y=style.y+1.3;
              const lights=overlays.map(m=>({x:m.xFraction*210,y:m.topMm,width:m.widthFraction*210,
                height:m.heightMm!,opacity:m.opacity ?? 1,fill:m.fillColor ?? "FFFFFF",blurMm:m.blurMm}));
              const paper=boundedCoverGradientInkPaper({width:210,height:297,angle:base.angleDeg,start,end:stops[2].color,stops},
                {left:x,right:x,top:y,bottom:y},lights,1);
              const ink=resolveColor(style.color,input.colors);
              if (paper && /^#[0-9a-f]{6}$/i.test(ink)) {
                const solidDate:UserStyledBlock={...date,style:{...date.style,opacity:1,
                  color:"#"+compositeTextColor(ink.slice(1),paper,style.opacity*paintOpacity)},
                  userStyleKeys:[...((date as UserStyledBlock).userStyleKeys ?? []),"opacity","color"]};
                const adjusted={...source,cover:{...input,blocks:input.blocks.map(b=>b===date ? solidDate : b)}};
                try {
                  const metrics=await measureSupportedNativeCover(adjusted.cover);
                  if (metrics) cover=authoredCover(adjusted,metrics);
                } catch (retryError) {error=retryError;}
              }
            }
          }
        }
        if (source.cover.template==="glow" && String(error).endsWith(
            "Die Farbe hinter diesem Titelbandtext wechselt zu stark: cover.ortDatum")) {
          const input=source.cover;
          const date=input.blocks.find(b=>b.id==="ortDatum");
          const inkWidth=coverMetrics?.blocks.ortDatum?.unwrappedInkWidthMm;
          // Word text cannot blend over the cyan capsule and the gradient
          // underneath it. Approximate the stock date's ink at its midpoint
          // without changing either the editable field or the saved design.
          if (date?.kind==="text" && inkWidth && date.style.align==="right" &&
              !["x","y","w","align","opacity","color"].some(key=>hasUserStyle(date,key as keyof typeof date.style))) {
            const {style,paintOpacity}=coverTextPresentationForDocx(date,input.template,input.colors);
            const colors=["primary","secondary",style.color].map(slot=>resolveColor(slot,input.colors));
            const [base,end,ink]=colors.map(value=>value.slice(1));
            if (colors.every(value=>/^#[0-9a-f]{6}$/i.test(value))) {
              const right=style.x+style.w, center=right-inkWidth/2, y=style.y+1.3;
              const paper=boundedCoverGradientInkPaper({width:210,height:30,angle:100,start:base,end},
                {left:center,right:center,top:y,bottom:y},
                [{x:150,y:4,width:48,height:18,opacity:.28,fill:end,roundedRectRadius:9}],1);
              if (paper) {
                const solidDate:UserStyledBlock={...date,style:{...date.style,opacity:1,
                  color:"#"+compositeTextColor(ink,paper,style.opacity*paintOpacity)},
                  userStyleKeys:[...((date as UserStyledBlock).userStyleKeys ?? []),"opacity","color"]};
                const adjusted={...source,cover:{...input,blocks:input.blocks.map(b=>b===date ? solidDate : b)}};
                try {
                  const metrics=await measureSupportedNativeCover(adjusted.cover);
                  if (metrics) cover=authoredCover(adjusted,metrics);
                } catch (retryError) {error=retryError;}
              }
            }
          }
        }
        if (["studio3","studio2"].includes(source.cover.template) && String(error).includes(
            "translucent header text no longer fits its stationery region: cover.ortDatum")) {
          const date=source.cover.blocks.find(b=>b.id==="ortDatum");
          if (date && !hasUserStyle(date,"opacity") && !hasUserStyle(date,"color")) {
            // Stock date tracking may brush the canopy seam. Match the ink
            // against its dominant signal field without moving the Word text.
            const {style,paintOpacity}=coverTextPresentationForDocx(date,source.cover.template,source.cover.colors);
            const ink=resolveColor(style.color,source.cover.colors);
            const surface=resolveColor("secondary",source.cover.colors);
            if ([ink,surface].every(color=>/^#[0-9a-f]{6}$/i.test(color))) {
              const adjustedDate:UserStyledBlock={...date,style:{...date.style,opacity:1,
                color:"#"+compositeTextColor(ink.slice(1),surface.slice(1),style.opacity*paintOpacity)},
                userStyleKeys:[...((date as UserStyledBlock).userStyleKeys ?? []),"opacity","color"]};
              const adjusted={...source,cover:{...source.cover,blocks:source.cover.blocks.map(b=>b===date ? adjustedDate : b)}};
              try {
                const metrics=await measureSupportedNativeCover(adjusted.cover);
                if (metrics) cover=authoredCover(adjusted,metrics);
              } catch (retryError) {
                error=retryError;
              }
            }
          }
        }
        if (source.cover.template==="diagonal" && String(error).includes(
            "translucent cover text over artwork needs separate acceptance: cover.ortDatum")) {
          // A legacy date may just reach the diagonal seam. Native DOCX
          // cannot blend text across two paints. Keep its position and use
          // the blue field's blended ink only for the untouched date/triangle.
          const date=source.cover.blocks.find(b=>b.id==="ortDatum");
          const triangle=source.cover.blocks.find(b=>b.id==="decor-diagonal-top");
          if (date?.kind==="text" && triangle?.kind==="shape" && triangle.style.fill &&
              !(date as UserStyledBlock).userStyleKeys?.length && !(triangle as UserStyledBlock).userStyleKeys?.length &&
              date.style.x===126 && date.style.w===56 && date.style.y===18) {
            const ink=resolveColor(date.style.color,source.cover.colors);
            const paint=resolveColor(triangle.style.fill,source.cover.colors);
            if ([ink,paint].every(c=>/^#[a-f0-9]{6}$/i.test(c))) {
              const exactDate:UserStyledBlock={...date,style:{...date.style,opacity:1,
                color:"#"+compositeTextColor(ink.slice(1),paint.slice(1),date.style.opacity)},
                userStyleKeys:["color","opacity"]};
              const adjusted={...source,cover:{...source.cover,blocks:source.cover.blocks.map(b=>b===date ? exactDate : b)}};
              try {
                const metrics=await measureSupportedNativeCover(adjusted.cover);
                if (metrics) cover=authoredCover(adjusted,metrics);
              } catch (retryError) {
                error=retryError;
              }
            }
          }
        }
        if (!cover) {
          coverMetrics=undefined;
          if(!part||part==="cover"){
            explainCoverGeometryFailure(error);
            cover=authoredCover(source,undefined);
          }
          // An invalid unrelated cover must not block a requested Word letter
          // or CV. The selected model below still receives original contact,
          // palette and chrome source data; only cover composition is omitted.
        }
      }
      let nativeLetter=buildDossierDocModel(source,{exportPart:"letter"});
      const plainStationery=["brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(letter?.design.template ?? "");
      if (ordinaryContactLetter && plainStationery && letter) {
        const part=nativeLetter.letter;
        const top=letter.geometry.content.top;
        const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
        const inset=letter.chrome.headerTextLayout==="stacked"
          ? Math.min(part.page.headerDistanceMm,2.5) : part.page.headerDistanceMm;
        const headerEnd=inset+Math.max(...[part.header,part.firstHeader ?? []]
          .map(rows=>chromeTextHeight(rows,width,1.3)));
        if (headerEnd+2<=top) {
          const openingSource={...source,settings:{...source.settings,
            flowPageTops:{...source.settings.flowPageTops,letter:{firstMm:top,continuationMm:top}},
          }};
          nativeLetter=buildDossierDocModel(openingSource,{exportPart:"letter"});
          nativeLetter.letter.page.headerDistanceMm=inset;
          composeSourceLetterFlow(nativeLetter.letter,openingSource,letter.design.template,true,false,false,true);
          // Aurora's first-page recipient is separated from its contact header
          // by 16 mm instead of the standard 1 mm.
          if (letter.design.template==="aurora") nativeLetter.letter.blocks.unshift({
            id:"letter.aurora.recipient-clearance",kind:"spacer",heightMm:15,
          });
          groupNativeContactRows(nativeLetter.letter,letter,letter.citrusContactLeft);
          if (letter.monoLuxeArt && nativeLetter.letter.header.length===3)
            nativeLetter.letter.page.headerDistanceMm+=2.1;
        }
      }
      if (sharedCitrusLetter && letter) {
        const part=nativeLetter.letter;
        const top=letter.geometry.content.top;
        const width=part.page.widthMm-part.page.margins.left-part.page.margins.right;
        const inset=letter.chrome.headerTextLayout==="stacked"
          ? Math.min(part.page.headerDistanceMm,2.5) : part.page.headerDistanceMm;
        const headerEnd=inset+Math.max(...[part.header,part.firstHeader ?? []]
          .map(rows=>chromeTextHeight(rows,width,1.3)));
        // Reuse the browser origin only when it leaves room for the
        // editable header; a long contact retains the adaptive native flow.
        if (headerEnd+2<=top) {
          const openingSource={...source,settings:{...source.settings,
            flowPageTops:{...source.settings.flowPageTops,letter:{firstMm:top,continuationMm:top}},
          }};
          nativeLetter=buildDossierDocModel(openingSource,{exportPart:"letter"});
          nativeLetter.letter.page.headerDistanceMm=inset;
          // Plain Citrus letters share the browser's growable source spacing.
          // Rich text or customised typography still use the native adaptive flow.
          composeSourceLetterFlow(nativeLetter.letter,openingSource,"citrus",true,false,false,true);
          groupNativeContactRows(nativeLetter.letter,letter,letter.citrusContactLeft);
        }
      }
      if (letter) {
        matchNativeCitrusLetterPaint(nativeLetter.letter,letter);
        const hideCompactFooter=letter.design.template==="horizon" && letter.geometry.effectiveFooterMode==="compact";
        const stationeryPaint=letter.design.template==="horizon" ? {
          ...letter, chrome:{...letter.chrome,headerGradientColor:letter.horizonMasthead ?? letter.chrome.headerGradientColor},
          geometry:hideCompactFooter ? {...letter.geometry,effectiveFooterMode:"none"} : letter.geometry,
        } : letter;
        const compactStationery=(letter.design.template==="modern" && (profiledClassicSurface?.template==="modern" || compactModernSidebar) || ["brief","citrus","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(letter.design.template)) &&
          letter.geometry.effectiveHeaderMode==="compact" &&
          ["compact","none"].includes(letter.geometry.effectiveFooterMode) &&
          (!letter.chrome.headerDifferentFirstPage || compactModernSidebar && effectiveDossierHeaderModeForOptions(letter.chrome,1)==="compact") && (!letter.chrome.borderEnabled || letter.design.template==="modern" && (profiledClassicSurface?.template==="modern" || compactModernSidebar)) &&
          !letter.chrome.headerContentOffsetYMm && !letter.chrome.letterRecipientOffsetYMm &&
          !letter.chromeContent.headerTitle && !letter.chromeContent.headerText &&
          !sourceLetterFlowInputIssue(source,letter.design.template,["monoLuxe","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(letter.design.template));
        if (compactStationery) {
          const top=letter.geometry.content.top;
          const openingSource={...source,settings:{...source.settings,
            flowPageTops:{...source.settings.flowPageTops,letter:{firstMm:top,continuationMm:top}},
          }};
          nativeLetter=buildDossierDocModel(openingSource,{exportPart:"letter"});
          if (letter.warmCompactArt) {
            // The legacy masthead is a table in body flow. Restore its
            // editable paragraphs before moving them to the first-page frame.
            nativeLetter.letter.blocks=nativeLetter.letter.blocks.flatMap(block=>
              block.id==="letter.sender.masthead" && block.kind==="table" ? block.rows.flatMap(row=>row.cells.flat()) :
              block.id==="letter.sender.mastheadLead" ? [] : [block]);
          }
          const modernFooter=letter.design.template==="modern" ? nativeLetter.letter.footer.map(row=>({...row,afterMm:0,lineHeight:1})) : undefined;
          if (letter.design.template==="citrus") matchNativeCitrusLetterPaint(nativeLetter.letter,letter);
          else matchNativePlainStationeryPaint(nativeLetter.letter,compactModernSidebar ? {...stationeryPaint,chrome:{...stationeryPaint.chrome,headerDifferentFirstPage:false}} : stationeryPaint,true,letter.design.template==="modern");
          if (letter.design.template==="modern") {
            if(!nativeLetter.letter.layout.pagination)nativeLetter.letter.page.margins.top=top;
            nativeLetter.letter.page.margins.bottom=letter.geometry.content.bottom;
            nativeLetter.letter.page.footerDistanceMm=0;
            if(modernFooter)nativeLetter.letter.footer=modernFooter;
          }
          composeSourceLetterFlow(nativeLetter.letter,openingSource,letter.design.template,true,false,true,["monoLuxe","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(letter.design.template));
        } else if (plainStationery) matchNativePlainStationeryPaint(nativeLetter.letter,stationeryPaint);
        if (["verlauf2","verlauf3","klassisch","freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(letter.design.template) && !sourceLetterFlowInputIssue(source,letter.design.template,true)) {
          // Main renders plain-text body lines left-aligned. Preserve native
          // rich-text alignment when authored, but do not justify the plain
          // fallback into visibly stretched word spaces for this stationery.
          for (const paragraph of walkBlocks(nativeLetter.letter.blocks))
            if (paragraph.kind==="paragraph" && paragraph.id.startsWith("letter.body.paragraph:"))
              paragraph.align="left";
        }
        if ((letter.design.template==="aurora" || letter.kolumneArt || letter.neonStockContact) && letter.geometry.effectiveHeaderMode==="contact") {
          const ink=letter.headerInk.replace(/^#/,"").toUpperCase();
          for (const rows of new Set([nativeLetter.letter.header,nativeLetter.letter.firstHeader ?? []]))
            for (const row of rows) for (const run of row.runs)
              run.style={...run.style,color:ink};
        }
        if (letter.glowQuietFooter || letter.kolumneArt && letter.geometry.effectiveFooterMode==="compact" || letter.forestArt && letter.geometry.effectiveFooterMode==="compact" ||
            hideCompactFooter && !letter.chromeContent.footerTitle && !letter.chromeContent.footerText) {
          nativeLetter.letter.footer=[]; nativeLetter.letter.firstFooter=[];
        }
      }
      const cvChrome=(profiledClassicSurface?.template==="terracotta"||authored?.template==="terracotta") && source.settings.chrome
        ? {...source.settings.chrome,sync:false,cv:{
            ...(source.settings.chrome.sync ? source.settings.chrome.shared : source.settings.chrome.cv),
            headerShowAddress:false,headerShowPhone:false,headerShowEmail:false,
          }} : source.settings.chrome;
      const cv=buildDossierDocModel({...source,settings:{...source.settings,chrome:cvChrome}},{exportPart:"cv",
        ...(source.cv.design.template==="brief"&&source.settings.cvLayout==="classic" ? {
          cvContentComposition:"reading-rows" as const,
          cvReadingRhythm:"brief-preview" as const,
          cvContactComposition:"compact-grid" as const,
          compactCvReadingBoundaries:true,
        } : {}),
        ...(profiledClassicSurface?.template==="modern" ? {
          cvContentComposition:"reading-rows" as const,
          cvAutoPhotoWidthMm:profiledClassicSurface.photo.src ? profiledClassicSurface.photo.width : undefined,
          cvContactComposition:"compact-grid" as const,
          compactCvReadingBoundaries:true,
        } : {}),
        ...(profiledClassicSurface?.template==="serioes" || profiledClassicSurface?.template==="human" || profiledClassicSurface?.template==="warm2" || profiledClassicSurface?.template==="horizon" || profiledClassicSurface?.template==="orbit" || profiledClassicSurface?.template==="diagonal" || profiledClassicSurface?.template==="violetPulse" || profiledClassicSurface?.template==="ribbon" || profiledClassicSurface?.template==="cove" || profiledClassicSurface?.template==="sunrise" || profiledClassicSurface?.template==="ledger" || profiledClassicSurface?.template==="prism" || profiledClassicSurface?.template==="gallery" || profiledClassicSurface?.template==="edge" || profiledClassicSurface?.template==="colorful" || profiledClassicSurface?.template==="studio3" || profiledClassicSurface?.template==="studio2" || profiledClassicSurface?.template==="forestFlow" || profiledClassicSurface?.template==="aurora" || profiledClassicSurface?.template==="monoLuxe" || profiledClassicSurface?.template==="glow" || profiledClassicSurface?.template==="terracotta" || (profiledClassicSurface?.template==="neon" || profiledClassicSurface?.template==="verlauf" || profiledClassicSurface?.template==="verlauf2" || profiledClassicSurface?.template==="verlauf3" || profiledClassicSurface?.template==="klassisch" || profiledClassicSurface?.template==="freundlich" || profiledClassicSurface?.template==="edel" || profiledClassicSurface?.template==="edelDark" || profiledClassicSurface?.template==="blockig" || profiledClassicSurface?.template==="welle" || profiledClassicSurface?.template==="pastell" || profiledClassicSurface?.template==="sonne" || profiledClassicSurface?.template==="studio") ? {
          cvContentComposition:"reading-rows" as const,
          ...(["warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","aurora","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"].includes(profiledClassicSurface.template) ? {
            standaloneAuthoredClassic:true,
            cvClassicBodyMetrics:{
              firstTopMm:profiledClassicSurface.mainText.topMm,
              headerHeightMm:["studio3","studio2"].includes(profiledClassicSurface.template) ? 42 : profiledClassicSurface.template==="colorful"
                ? (profiledClassicSurface.photo.src ? profiledClassicSurface.photo.width*profiledClassicSurface.photo.ratio : 28)+4
                : profiledClassicSurface.photo.src ? profiledClassicSurface.photo.width / profiledClassicSurface.photo.ratio : 18,
              ...(profiledClassicSurface.template==="colorful" ? {leftPhotoInsetMm:9.2,rightPhotoInsetMm:6} : {}),
              headerContentInsetLeftMm:profiledClassicSurface.template==="colorful" ? 9.2 : 0,
              headerContentInsetRightMm:profiledClassicSurface.template==="colorful" ? 6 : 0,
              leftMm:profiledClassicSurface.mainText.leftMm,
              rightMm:210-profiledClassicSurface.mainText.leftMm-profiledClassicSurface.mainText.widthMm,
            },
          } : {}),
          cvReadingRhythm:profiledClassicSurface.template!=="serioes" ? "template-app-classic" as const : "serioes-regular" as const,
          cvAutoPhotoWidthMm:profiledClassicSurface.photo.src ? profiledClassicSurface.photo.width : undefined,
          cvContactComposition:"compact-grid" as const,
          compactCvReadingBoundaries:true,
        } : {}),
        ...(source.cv.design.template==="citrus"&&source.settings.cvLayout==="classic" && cvSectionOrder(data)[0]==="person" ? {
          cvContentComposition:"reading-rows" as const,
          compactCvReadingBoundaries:true,
        } : {}),
        ...(sharedSidebar ? {cvSidebarComposition:"shared-body-stories" as const,...((authored?.portableStudio||authored?.portableLedger||authored?.portablePhysicalRail||authored?.template==="freundlich"&&authored.chromePages[0].geometry.effectiveHeaderMode==="compact"||(authored?.fullRail&&authored?.template&&Math.abs(((project.cv as any)?.design?.sidebarPct??.3)-.3)>.0001))?{cvSidebarStandaloneGeometry:[authored.geometry,authored.continuationGeometry] as const,...((authored?.portablePhysicalRail||(authored?.fullRail&&authored?.template&&Math.abs(((project.cv as any)?.design?.sidebarPct??.3)-.3)>.0001))?{cvSidebarStandalonePhotoWidth:authored.photo.width,cvSidebarStandaloneRailPicture:authored.template==="ribbon"}:{})}:{}),...(explicitSidebarPages?{cvExplicitPageStarts:true as const}:{})} : {}),
        ...(alignNativeCv && authored?.photo.position==="sidebar" ? {cvPhotoComposition:"ordinary-picture" as const} : {}),
      });
      const {exportPart: _selectedOnly,...base}=cover??nativeLetter;
      const built=[...(cover?[cover]:[]),nativeLetter,cv];
      return {
        ...base,metadata:{...base.metadata,title:"Bewerbungsdossier"},
        letter:nativeLetter.letter,cv:cv.cv,
        fonts:{...base.fonts,selections:[...new Map(built.flatMap(model=>
          model.fonts.selections.map(selection=>[selection.requested,selection] as const))).values()]},
        issues:built.flatMap(model=>model.issues),
      };
    }

    if (coverMetrics) {
      try {
        return buildDossierDocModel(source,{...nativeOptions,coverComposition:"authored-frames",
          coverBadgePlacement:"body",coverTextMetrics:coverMetrics});
      } catch (error) {
        explainCoverGeometryFailure(error);
        // Authored frames reject unsupported combinations before writing.
        coverMetrics=undefined;
      }
    }
    return buildDossierDocModel(source,nativeOptions);
  })();
  // Modern plain letters share the browser's line rhythm. Imported legacy
  // letters still have separate greeting/closing fields; preserve those.
  // Restrict the extra measured float path to supported native stationery.
  const modernFloat=letter?.design.template==="modern" && ordinaryContactLetter &&
    letter.images.some(image=>["left","right"].includes(image.placement??"")) &&
    !customFooterGeometry(letter.chrome) && !freeLetter &&
    !source.letter.design.recipientTypography && !source.letter.design.subjectTypography &&
    !source.letter.design.ruleAfterRecipient && !source.letter.design.ruleAfterSubject;
  const modernLegacyFloat=modernFloat&&!!letter&&!letter.complete;
  const modernPlainFlow=letter?.design.template==="modern" && (letter.complete || modernLegacyFloat) &&
    !source.letter.data.richTextHtml?.trim() && !source.letter.design.freeElements?.items.length &&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("letter."));
  if (modernPlainFlow && letter) {
    const part=model.letter;
    if(letter.images.length && letter.complete) {
      const bodies=walkBlocks(part.blocks).filter((p):p is Paragraph=>p.kind==="paragraph"&&p.id.startsWith("letter.body.paragraph:"));
      const tail=bodies.slice(-2);
      if(tail.length===2 && tail.every(p=>{const t=p.runs.map(r=>r.text).join("").trim();return t&&t.length<=100;}))
        for(const p of tail)p.keepNext=true;
    }
    for (const p of walkBlocks(part.blocks)) {
      if(p.kind!=="paragraph")continue;
      if(p.id.startsWith("letter.body.paragraph:")) {
        p.afterMm=0;p.beforeMm=0;p.lineHeight=1.55;
        const size=Math.max(source.letter.design.bodyFontSizePt??10.5,...p.runs.map(r=>r.style.sizePt));
        p.minimumLineHeightPt=size*1.55;
      } else if(modernLegacyFloat && ["letter.salutation","letter.closing","letter.signature"].includes(p.id)) {
        const size=p.runs.length?Math.max(...p.runs.map(r=>r.style.sizePt)):10.5;
        p.lineHeight=1.48;p.minimumLineHeightPt=size*1.48;
        p.beforeMm=p.id==="letter.closing"?letter.closingGap:p.id==="letter.signature"?letter.signatureGap:0;
        p.afterMm=p.id==="letter.salutation"?5:0;
      } else if(p.id==="letter.attachments-heading") {
        p.beforeMm=9;p.afterMm=0;p.lineHeight=1.45;p.minimumLineHeightPt=(source.letter.design.attachmentsFontSizePt??10)*1.45;
      } else if(p.id.startsWith("letter.attachment:")) {p.afterMm=0;p.beforeMm=0;p.lineHeight=1.45;p.minimumLineHeightPt=(source.letter.design.attachmentsFontSizePt??10)*1.45;}
    }
  }
  // The compact Modern attachment list has a smaller source gap than
  // the legacy generic Word list. Retain the actual text and font geometry.
  if(letter?.design.template==="modern"&&letter.geometry.effectiveHeaderMode==="compact"&&
      !letter.chrome.headerDifferentFirstPage&&!letter.images.length&&!freeLetter&&
      !source.settings.margins?.letter&&!source.letter.design.attachmentsFontSizePt&&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("letter."))) {
    const heading=walkBlocks(model.letter.blocks).find(b=>b.id==="letter.attachments-heading");
    if(heading?.kind==="paragraph")heading.afterMm=Math.max(0,heading.afterMm-.55);
  }
  // Body attachment rows follow their heading directly in the authored
  // Web block. The old source composition added a 1.5 mm paragraph gap
  // on top of that physical line pitch. Match that gap for ordinary flows
  // only; measured/custom lists and footer attachments keep their geometry.
  if(letter&&letter.design.template!=="modern"&&!letter.chrome.headerDifferentFirstPage&&
      ["compact","contact"].includes(letter.geometry.effectiveHeaderMode)&&
      letter.geometry.requestedFooterMode!=="attachments"&&!letter.images.length&&!freeLetter&&
      !source.settings.margins?.letter&&!source.letter.design.attachmentsFontSizePt&&
      !source.letter.design.attachmentsFont&&!source.letter.data.richTextHtml?.trim()&&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("letter."))) {
    const heading=walkBlocks(model.letter.blocks).find(b=>b.id==="letter.attachments-heading");
    if(heading?.kind==="paragraph"&&Math.abs(heading.afterMm-1.5)<.02)
      heading.afterMm=.4;
  }
  // The ordinary Freundlich contact letter has a slightly higher native
  // bold subject baseline. Recover the physical offset from the date lead
  // and return it to the next gap, keeping body and page seams unchanged.
  if(letter?.design.template==="freundlich"&&letter.geometry.effectiveHeaderMode==="contact"&&
      !letter.chrome.headerDifferentFirstPage&&!customContactHeader(letter.chrome)&&
      !customFooterGeometry(letter.chrome)&&!source.settings.margins?.letter&&!letter.images.length&&!freeLetter&&
      !source.letter.design.subjectTypography&&!source.letter.design.ruleAfterSubject&&
      !source.letter.data.richTextHtml?.trim()&&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("letter."))) {
    const rows=walkBlocks(model.letter.blocks);
    const date=rows.find(b=>b.id==="letter.date"), subject=rows.find(b=>b.id==="letter.subject");
    if(date?.kind==="paragraph"&&subject?.kind==="paragraph"&&subject.afterMm>=.3){
      date.afterMm+=.3;subject.afterMm-=.3;
    }
  }
  const unexpected=model.issues.filter(issue=>!sharedLetter || issue.code!=="letter-source-flow-unaccepted");
  if ((sharedLetter || sharedSidebar || coverMetrics) && unexpected.length)
    throw new Error("DOCX Next: " + unexpected.map(issue=>issue.message).join(" "));
  if (sharedLetter && letter && letter.geometry.effectiveFooterMode==="compact" &&
      !letter.chrome.footerContentOffsetYMm && !letter.chrome.footerHeightMm &&
      !letter.chrome.footerFontSizePt && !letter.chromeContent.footerTitle && !letter.chromeContent.footerText) {
    const part=model.letter;
    const footerStories=[part.footer,part.firstFooter ?? []];
    const isDefaultIdentity=footerStories.every(rows=>rows.length<=1 &&
      rows.every(row=>row.id==="letter.footer.content" && row.runs.length===1 &&
        row.runs[0].text===letter.contact.name && row.runs[0].text.length<=60 &&
        !/[\r\n\t]/.test(row.runs[0].text)));
    if (isDefaultIdentity) {
      // Put the editable short identity next to the paper edge, as in the
      // browser. Reserve sufficient space for its native line above it.
      const inset=1;
      const reserve=Math.max(...footerStories.map(rows=>
        chromeTextHeight(rows,letter.geometry.content.width,1.4)));
      part.page.footerDistanceMm=inset;
      part.page.margins.bottom=Math.max(letter.geometry.content.bottom,
        letter.geometry.footer.height + 1,inset + reserve + 1);
    }
  }
  if (source.cover.template==="modern" && coverMetrics) {
    const visual=modernAuthoredCover(project.cover);
    const line=visual?.blocks.find(b=>b.id==="trenner" && b.kind==="shape" && b.shape==="line");
    // Modern's original Web separator is visible; the historical native
    // template descriptor suppressed it. Restore only decoration, never text.
    if(line && !line.style.hidden && !model.cover.headerShapes?.some(s=>s.id==="cover.trenner")) {
      const st=line.style;
      model.cover.headerShapes=[...model.cover.headerShapes??[],{
        kind:"decorative-shape",id:"cover.trenner",semanticText:false,shape:"line",
        xMm:st.x,yMm:line.y,widthMm:st.w,heightMm:Math.max(st.strokeWidth??.8,.2),
        radiusMm:0,opacity:st.opacity,fill:{color:nativeHex(st.color,"111827")},
        stroke:{color:nativeHex(st.color,"111827"),widthMm:0},repeat:"first",
      }];
    }
    if (!source.cover.data.foto) for(const shape of model.cover.headerShapes??[])
      if(shape.id==="cover.photo.placeholder-paint")shape.stroke.widthMm=0;
    const profession=source.cover.blocks.find(b=>b.id==="beruf");
    const professionFrame=model.cover.blocks.find(b=>b.id==="cover.profession.frame");
    if(profession?.kind==="text" && professionFrame?.kind==="paragraph-frame" &&
      !["y","size","lineHeight"].some(k=>hasUserStyle(profession,k as "y")))
      professionFrame.yMm-=1.15; // stock Word glyph box sits lower than the same Web line

    // These authored headings have no CSS transformation in the Modern
    // standalone painter. Where the native frame is already one line, copy
    // its actual typography, including the lower-case Beilagen label.
    for(const id of ["kicker","kontaktTitel","beilagenTitel","lehrbeginn"]) {
      const authored=visual?.blocks.find(b=>b.id===id);
      const frame=model.cover.blocks.find(b=>b.id==="cover."+id+".frame");
      if(!authored || frame?.kind!=="paragraph-frame" || coverMetrics.blocks[id]?.lines!==1 ||
         frame.paragraphs.length!==1 || frame.paragraphs[0].runs.length!==1)continue;
      const run=frame.paragraphs[0].runs[0];
      run.style={...run.style,allCaps:authored.style.uppercase,
        trackingPt:authored.style.tracking*run.style.sizePt,bold:authored.style.weight>=600};
    }
  }
  if (source.cover.template==="citrus" && coverMetrics?.blocks.beruf?.lines===1) {
    const title=source.cover.blocks.find(block=>block.id==="beruf");
    const frame=model.cover.blocks.find(block=>block.id==="cover.profession.frame");
    if (title?.kind==="text" && title.style.align==="center" && !title.style.bg &&
        frame?.kind==="paragraph-frame" && frame.paragraphs.length===1 &&
        frame.paragraphs[0].align==="center" && frame.paragraphs[0].runs.length===1) {
      const run=frame.paragraphs[0].runs[0];
      const authoredTracking=title.style.tracking*run.style.sizePt;
      // The typed cover painter uses the saved tracking; the native role had
      // widened it. Restore the narrower source spacing only in a measured
      // single-line frame so neither the reserved height nor wrapping grows.
      if (Number.isFinite(authoredTracking) && authoredTracking<(run.style.trackingPt ?? 0))
        run.style.trackingPt=authoredTracking;
      // CSS ink is slightly wider than Word’s single-line centered Arial.
      const stockOptical=project.cover.font==="sans"&&run.style.font==="Arial"&&
        !["x","y","w","align","size","font","weight","tracking","lineHeight","follows","gap"].some(k=>hasUserStyle(title,k as "y"));
      if (!hasUserStyle(title,"tracking") && run.style.font==="Arial") run.style.trackingPt=(run.style.trackingPt??0)+(stockOptical?.72:.32);
      if(stockOptical)frame.yMm-=.55;
    }
  }
  if(source.cover.template==="pastell"&&project.cover.font==="times"&&coverMetrics?.blocks.beruf?.lines===1){
    const profession=source.cover.blocks.find(b=>b.id==="beruf");
    const frame=model.cover.blocks.find(b=>b.id==="cover.profession.frame");
    if(profession?.kind==="text"&&frame?.kind==="paragraph-frame"&&frame.paragraphs.length===1&&
       !["x","y","w","align","size","font","weight","tracking","lineHeight"].some(k=>hasUserStyle(profession,k as "y")))
      frame.yMm-=.65;
  }
  if (source.cover.template==="brief" && coverMetrics?.blocks.beruf?.lines===1) {
    const title=source.cover.blocks.find(b=>b.id==="beruf");
    const frame=model.cover.blocks.find(b=>b.id==="cover.profession.frame");
    if(title?.kind==="text" && !hasUserStyle(title,"y") && !hasUserStyle(title,"size") &&
       frame?.kind==="paragraph-frame" && frame.paragraphs.length===1)
      frame.yMm-=1.1;
  }
  if(source.cover.template==="brief"&&project.cover.font==="sans"&&coverMetrics){
    const profession=source.cover.blocks.find(b=>b.id==="beruf");
    const frame=model.cover.blocks.find(b=>b.id==="cover.profession.frame");
    if(profession?.kind==="text"&&frame?.kind==="paragraph-frame"&&
       !["y","size","lineHeight","font","weight","tracking"].some(k=>hasUserStyle(profession,k as "y"))){
      if(frame.paragraphs.length===1)frame.yMm-=.7;
      else if(frame.paragraphs.length===2)frame.paragraphs[0].afterMm=Math.max(0,frame.paragraphs[0].afterMm-.8);
    }
    const field=source.cover.blocks.find(b=>b.id==="lehrbeginn");
    const date=model.cover.blocks.find(b=>b.id==="cover.lehrbeginn.frame");
    if(field?.kind==="text"&&date?.kind==="paragraph-frame"&&date.paragraphs.length===1&&
       !["x","y","w","align","size","font","weight","tracking","lineHeight"].some(k=>hasUserStyle(field,k as "y"))){
      const runs=date.paragraphs[0].runs;
      if(runs.length>=1)runs[0].style.trackingPt=(runs[0].style.trackingPt??0)+.4;
      date.yMm-=.25;
    }
  }
  // The shared right-aligned cover attachment block uses a slightly
  // lower native text box origin than the Web renderer. Move the native
  // frame to its optical source baseline, without changing the text
  // tracking, layout, or user-specified position. The other optical
  // profiles already own a distinct vertical origin.
  if (coverMetrics && !["modern","diagonal","edelDark","forestFlow","ribbon","studio"].includes(source.cover.template)) {
    const list=source.cover.blocks.find(b=>b.id==="beilagen");
    const frame=model.cover.blocks.find(b=>b.id==="cover.beilagen.frame");
    if(list?.kind==="text"&&frame?.kind==="paragraph-frame"&&
       !["x","y","w","align","size","font","weight","tracking","lineHeight","follows","gap"].some(k=>hasUserStyle(list,k as "y"))&&
       frame.paragraphs.length>0&&frame.paragraphs.every(p=>p.align==="right"&&!p.list)&&
       frame.yMm>=1)
      frame.yMm-=.45;
  }
  // Preserve the physical title/name separation: the native bounding
  // box ascent in the standard large cover name sits below CSS's origin.
  // Respect the profiles with their own name anchor and all user edits.
  if (coverMetrics && !["modern","brief","warm2"].includes(source.cover.template)) {
    const name=source.cover.blocks.find(b=>b.id==="name");
    const frame=model.cover.blocks.find(b=>b.id==="cover.fullName.frame");
    if(name?.kind==="text"&&frame?.kind==="paragraph-frame"&&
       !["x","y","w","align","size","font","weight","tracking","lineHeight","follows","gap"].some(k=>hasUserStyle(name,k as "y"))&&
       coverMetrics.blocks.name?.lines===1&&frame.paragraphs.length===1&&
       frame.paragraphs[0].runs.length===1&&frame.yMm>=1)
      frame.yMm-=.75;
  }
  if(source.cover.template==="warm2"&&coverMetrics){
    for(const [id,frameId] of [["name","fullName"],["lehrbeginn","lehrbeginn"]]){
      const field=source.cover.blocks.find(b=>b.id===id);
      const frame=model.cover.blocks.find(b=>b.id==="cover."+frameId+".frame");
      if(field?.kind!=="text"||frame?.kind!=="paragraph-frame"||frame.paragraphs.length!==1||
        frame.paragraphs[0].align!=="center"||coverMetrics.blocks[id]?.lines!==1||
        ["x","y","w","align","size","font","weight","tracking","lineHeight","follows","gap"].some(k=>hasUserStyle(field,k as "y")))continue;
      const runs=frame.paragraphs[0].runs;
      // Native centered text is a little narrower than the browser's
      // typeface. Restore advance width rather than translating the date.
      if(id==="name"&&runs.length===1)runs[0].style.trackingPt=(runs[0].style.trackingPt??0)+.65;
      if(id==="lehrbeginn"&&runs.length>=1){
        for(const run of runs)run.style.trackingPt=(run.style.trackingPt??0)+.44;
        frame.yMm-=.3;
      }
    }
  }
  if((source.cover.template==="terracotta"||source.cover.template==="brief"&&project.cover.font==="sans")&&coverMetrics){
    const field=source.cover.blocks.find(b=>b.id==="kontakt");
    const frame=model.cover.blocks.find(b=>b.id==="cover.kontakt.frame");
    if(field?.kind==="text"&&frame?.kind==="paragraph-frame"&&
      !["x","y","w","align","size","font","weight","tracking","lineHeight","follows","gap"].some(k=>hasUserStyle(field,k as "y")))
      frame.yMm-=source.cover.template==="brief"?.45:.3;
  }
  // Stock Ribbon and Freundlich cover frames have different native ascent.
  if(["ribbon","freundlich"].includes(source.cover.template)&&project.cover.font==="sans"&&coverMetrics){
    for(const id of source.cover.template==="ribbon"?["lehrbeginn","kontakt"]:["lehrbeginn"]){
      const field=source.cover.blocks.find(b=>b.id===id);
      const frame=model.cover.blocks.find(b=>b.id==="cover."+id+".frame");
      if(field?.kind==="text"&&frame?.kind==="paragraph-frame"&&
        !["x","y","w","align","size","font","weight","tracking","lineHeight","follows","gap"].some(k=>hasUserStyle(field,k as "y")))
        frame.yMm-=id==="kontakt"?.4:source.cover.template==="ribbon"?.7:.45;
    }
  }
  if(source.cover.template==="forestFlow"&&coverMetrics?.blocks.lehrbeginn?.lines===1){
    const field=source.cover.blocks.find(b=>b.id==="lehrbeginn");
    const frame=model.cover.blocks.find(b=>b.id==="cover.lehrbeginn.frame");
    if(field?.kind==="text"&&frame?.kind==="paragraph-frame"&&frame.paragraphs.length===1&&
      !["y","size","lineHeight","font","weight","tracking","follows","gap"].some(k=>hasUserStyle(field,k as "y")))
      frame.yMm-=.25;
  }
  if (source.cover.template==="studio" && coverMetrics) {
    // Studio's native default attachment widths are narrower than Main's
    // saved right-aligned fields. Keep the measured browser bottom anchors,
    // including when the list changes, instead of the rounded Word heights.
    const positions=resolveLayout(normalizedCoverLabels(source.cover.blocks,source.cover.data.labelKontakt),source.cover.fontScale);
    for (const field of ["beilagenTitel","beilagen"]) {
      const block=source.cover.blocks.find(b=>b.id===field);
      const frame=model.cover.blocks.find(b=>b.id==="cover."+field+".frame");
      if (block?.kind==="text" && frame?.kind==="paragraph-frame" &&
          !["x","y","w","align"].some(key=>hasUserStyle(block,key as "x"|"y"|"w"|"align")) &&
          positions[field] && frame.paragraphs.every(p=>p.align==="right")) {
        frame.yMm=positions[field].y;
      }
    }
  }
  if (source.cover.template==="welle" && coverMetrics?.blocks.beruf?.lines===2) {
    const title=source.cover.blocks.find(block=>block.id==="beruf");
    const frame=model.cover.blocks.find(block=>block.id==="cover.profession.frame");
    if (title?.kind==="text" && title.lines.length===1 && typeof title.lines[0]==="string" &&
        frame?.kind==="paragraph-frame" && frame.paragraphs.length===1 && frame.paragraphs[0].runs.length===1) {
      // Main balances the two-line profession headline. Capture that browser
      // line break, rather than allowing Word's greedy wrapping to move a word.
      const run=frame.paragraphs[0].runs[0], value=title.lines[0];
      const st=coverTextPresentation(title,"welle",source.cover.colors).style;
      if (run.text===value && !/[\r\n\t]/.test(value)) {
        const probe=document.createElement("div");
        Object.assign(probe.style,{position:"absolute",visibility:"hidden",left:"-10000px",
          width:st.w+"mm",fontFamily:FONT_STACKS[st.font],fontSize:coverMetrics.blocks.beruf.sizePt+"pt",
          fontWeight:String(st.weight),fontStyle:st.italic?"italic":"normal",letterSpacing:st.tracking+"em",
          lineHeight:String(st.lineHeight),textWrap:"balance",whiteSpace:"pre-wrap",textTransform:st.uppercase?"uppercase":"none"});
        probe.textContent=value; document.body.append(probe);
        try {
          const range=document.createRange(), node=probe.firstChild!;
          let firstY:number|undefined;
          for(const match of value.matchAll(/\S+/g)) {
            const start=match.index!;
            range.setStart(node,start);range.setEnd(node,start+match[0].length);
            const y=range.getBoundingClientRect().y;
            if(firstY===undefined) firstY=y;
            else if(y>firstY+1) {
              run.text=value.slice(0,start).trimEnd()+"\n"+value.slice(start);
              break;
            }
          }
        } finally {probe.remove();}
      }
    }
  }
  const cv = model.cv;
  const plainCv=source.cv.design.template==="brief"&&source.settings.cvLayout==="classic" ? supportedAuthoredCv(project) : profiledClassicSurface;
  const mirroredClassicContact=!!plainCv&&source.settings.sidebarSide==="right"&&contactHeaderWitness?.cvFlow?.length===1&&
    plainCv.chromePages[0].geometry.effectiveHeaderMode==="contact"&&normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto"&&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."))&&!source.cv.design.useElements;

  // An explicit but ordinary first-page inset does not change the authored
  // contact/body rhythm. Use the actual measured surface, never a stock seed.
  const boundedClassicMargins=!!plainCv&&plainCv.template!=="edelDark"&&!!source.settings.margins?.cv&&projectCvFlow&&ordinaryFlow&&
    contactHeaderWitness?.cvFlow?.length===1&&plainCv.mainText.widthMm>=(plainCv.template==="terracotta"?100:130)&&
    plainCv.chromePages[0].geometry.effectiveHeaderMode==="contact"&&
    normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto"&&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."))&&
    !Object.keys(source.cv.elementStyles??{}).length&&!source.cv.design.useElements&&
    plainCv.bodyScale===1&&plainCv.headingScale===1&&plainCv.sectionGap==null&&
    !plainCv.rubric.pill&&!plainCv.rubric.horizontalOverride&&!plainCv.rubric.contentIndentOverride&&
    !Object.values(plainCv.sectionTitle).some(value=>value!=null)&&
    !Object.values(plainCv.docTitleStyle).some(value=>value!=null)&&!Object.keys(plainCv.nameStyle??{}).length;
  let briefRubricRules=false;
  if (plainCv?.template==="brief" || plainCv?.template==="modern" || plainCv?.template==="serioes" || plainCv?.template==="human" || plainCv?.template==="warm2" || plainCv?.template==="horizon" || plainCv?.template==="orbit" || plainCv?.template==="diagonal" || plainCv?.template==="violetPulse" || plainCv?.template==="ribbon" || plainCv?.template==="cove" || plainCv?.template==="sunrise" || plainCv?.template==="ledger" || plainCv?.template==="prism" || plainCv?.template==="gallery" || plainCv?.template==="edge" || plainCv?.template==="colorful" || plainCv?.template==="studio3" || plainCv?.template==="studio2" || plainCv?.template==="forestFlow" || plainCv?.template==="aurora" || plainCv?.template==="monoLuxe" || plainCv?.template==="glow" || plainCv?.template==="terracotta" || plainCv?.template==="neon" || plainCv?.template==="verlauf" || plainCv?.template==="verlauf2" || plainCv?.template==="verlauf3" || plainCv?.template==="klassisch" || plainCv?.template==="freundlich" || plainCv?.template==="edel" || plainCv?.template==="edelDark" || plainCv?.template==="blockig" || plainCv?.template==="welle" || plainCv?.template==="pastell" || plainCv?.template==="sonne" || plainCv?.template==="studio") {
    const opening=plainCv.chromePages[0];
    const stockContact=opening.geometry.effectiveHeaderMode==="contact"&&!customContactHeader(opening.chrome)&&!customFooterGeometry(opening.chrome)&&!opening.chromeContent.headerTitle&&!opening.chromeContent.headerText;
    if (["modern","brief"].includes(plainCv.template) && (opening.geometry.effectiveHeaderMode==="compact"||plainCv.template==="modern"&&opening.geometry.effectiveHeaderMode==="contact"&&(stockContact||customFooterGeometry(opening.chrome))) &&
        !opening.chrome.headerDifferentFirstPage && !cv.layout.pagination) {
      const originalFooter=cv.footer.map(row=>({...row,afterMm:0,lineHeight:1}));
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true,plainCv.template==="modern");
      if(plainCv.template==="modern") cv.footer=originalFooter;
      cv.page.margins={...cv.page.margins,top:plainCv.mainText.topMm,left:plainCv.mainText.leftMm,
        right:210-plainCv.mainText.leftMm-plainCv.mainText.widthMm,bottom:plainCv.mainText.bottom};
      cv.page.footerDistanceMm=0;
      const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
      const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
      const name=cv.blocks.find(b=>b.id==="cv.person.name");
      const grid=Array.from(walkBlocks(cv.blocks)).find(b=>b.kind==="table" && b.id==="cv.person.contact");
      // A mirrored Modern Classic portrait and ordinary custom margins keep
      // the same body typography/rhythm. Reuse that calibrated editable flow
      // only when the corresponding physical story has enough width.
      if (plainCv.bodyScale===1 && plainCv.headingScale===1 && plainCv.sectionGap==null &&
          source.cv.design.font==="sans" && !plainCv.rubric.pill && !plainCv.rubric.horizontalOverride &&
          !plainCv.rubric.contentIndentOverride && (!source.settings.margins?.cv ||
            plainCv.template==="modern"&&projectCvFlow&&contactHeaderWitness?.cvFlow?.length===1&&plainCv.mainText.widthMm>=130) &&
          !Object.values(plainCv.sectionTitle).some(value=>value!=null) &&
          !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
          !source.cv.design.useElements && portrait?.kind==="image" &&
          (portrait.placement===(plainCv.template==="brief"?"right":"left") ||
            plainCv.template==="modern"&&portrait.placement==="right"&&source.settings.sidebarSide==="right"&&contactHeaderWitness?.cvFlow?.length===1) &&
          plainCv.photo.shape==="portrait" && (!plainCv.photo.borderWidth || plainCv.template==="modern"&&portrait.placement==="right"&&source.settings.sidebarSide==="right") &&
          plainCv.personalInfoAligned && grid?.kind==="table" &&
          grid.rows.length===plainCv.briefContactRows.length+plainCv.briefPersonalRows.length && !grid.position) {
        portrait.gapMm=plainCv.photo.gapMm;
        if(plainCv.template==="brief")portrait.widthMm=plainCv.photo.width;
        portrait.verticalWrapGapMm=.8;
        if(title?.kind==="paragraph" && !plainCv.docTitleStyle.color && !plainCv.docTitleStyle.italic &&
           !plainCv.docTitleStyle.underline && plainCv.titleSizePx===CV_DOC_TITLE_DEFAULTS.fontSizePx &&
           plainCv.titleGapPx===CV_DOC_TITLE_DEFAULTS.marginBottomPx) {
          for(const run of title.runs) run.style={...run.style,sizePt:plainCv.template==="brief"?13.43:12.15,color:plainCv.template==="brief"?"757575":"777777",allCaps:true,trackingPt:1.9};
          title.lineHeight=plainCv.template==="brief"?.94:1;title.afterMm=plainCv.template==="brief"?1.5:2.4;
        }
        if(name?.kind==="paragraph" && !Object.keys(plainCv.nameStyle??{}).length) {
          for(const run of name.runs)run.style={...run.style,sizePt:plainCv.namePt*(plainCv.template==="brief"?.995:.9),color:nativeHex(plainCv.palette.ink,"111111"),trackingPt:-.02*plainCv.namePt*.9};
          name.lineHeight=1.02;name.afterMm=plainCv.template==="brief"?1.1:opening.geometry.effectiveHeaderMode==="compact"?2.1:2.3;
        }
        const ctx=document.createElement("canvas").getContext("2d");
        if(ctx && grid.decoration && grid.widthMm) {
          ctx.font="10.476pt "+plainCv.font;
          const rows=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
          const track=Math.max(...rows.map(([left])=>ctx.measureText(left).width*25.4/96))+2.25;
          if(track>12 && track<grid.widthMm*.5) {
            grid.columnWidthsMm=[track,null];grid.decoration.paddingXMm=0;
            grid.indentMm=portrait.placement==="right"?0:plainCv.photo.width+plainCv.photo.gapMm;
          }
        }
        for(const row of walkBlocks([grid])) if(row.kind==="paragraph") {
          row.beforeMm=0;row.afterMm=0;row.lineHeight=1.15;
        }
        // Align the opening of the ordinary Modern rubric flow to the
        // authored rail. The contact card keeps its existing editable rows.
        grid.afterMm=plainCv.template==="modern"?(opening.geometry.effectiveHeaderMode==="compact"?2.4:2.2):3.2;
        if(plainCv.template==="modern"&&stockContact&&plainCv.briefContactRows.length===0&&plainCv.briefPersonalRows.length===1){
          const first=cv.blocks.find(b=>b.kind==="section"&&b.id!=="cv.section.person");
          if(first)cv.blocks.splice(cv.blocks.indexOf(first),0,{kind:"spacer",id:"cv.modern.contact.portrait-clearance",heightMm:7});
        }
        for(const section of cv.blocks) {
          if(section.kind!=="section" || section.id==="cv.section.person")continue;
          for(const row of walkBlocks([section])) {
            if(row.kind==="table" && !row.position && row.rows.length===1 && row.columnWidthsMm?.[1]===null &&
               (row.id.endsWith(".dateRail")||row.id.endsWith(".languageRow"))) {
              const rail=row.id.endsWith(".languageRow")?citrusLanguageRailMm:citrusDateRailMm;
              row.columnWidthsMm=[rail.label,null];
              for(const p of row.rows[0].cells[1]??[])if(p.kind==="paragraph")p.indentMm=rail.gap;
            }
            if(row.kind!=="paragraph" || row.position || row.exactLineHeightPt || row.minimumLineHeightPt)continue;
            if(row.role==="heading" && !plainCv.sectionTitle.sizePx && !plainCv.sectionTitle.italic && !plainCv.sectionTitle.underline) {
              for(const run of row.runs)run.style={...run.style,sizePt:10.2,color:nativeHex(plainCv.palette.accent,"1F2937"),allCaps:true,trackingPt:1.12};
              row.lineHeight=1.02;row.beforeMm=plainCv.template==="brief" ? (["cv.section.hobbys","cv.section.staerken","cv.section.referenzen"].includes(section.id) ? .75 : 1.55) : ["cv.section.hobbys","cv.section.staerken","cv.section.referenzen"].includes(section.id) ? .45 : 1.1;if(plainCv.template==="modern"&&stockContact&&["cv.section.staerken","cv.section.referenzen"].includes(section.id))row.beforeMm+=.65;
              if(plainCv.template==="modern"&&opening.geometry.effectiveHeaderMode==="compact"&&section.id==="cv.section.referenzen")row.beforeMm+=1.25;
              row.afterMm=.45;delete row.bottomRule;delete row.ruleColor;
            }else{
              row.lineHeight=plainCv.template==="brief" ? (["cv.section.sprachen","cv.section.hobbys","cv.section.staerken"].includes(section.id)?1.05:1.13) : ["cv.section.hobbys","cv.section.staerken"].includes(section.id) ? 1.0 : 1.08;
              row.afterMm=plainCv.template==="brief" ? Math.max(.315,Math.min(.55,row.afterMm)) : Math.min(.35,row.afterMm);
              if(row.id.endsWith(".date"))for(const run of row.runs)run.style={...run.style,italic:false};
            }
          }
        }
      }
    }
    if (plainCv.template==="studio" && studioRail && Number.isFinite(studioRail.topMm) && Number.isFinite(studioRail.heightMm) && studioRail.topMm>=0 && studioRail.heightMm>0 && studioRail.topMm+studioRail.heightMm<=180) {
      const accent=opening.verlaufCvArt?.find(shape=>shape.id==="cv.studio.accent");
      if (accent) {accent.yMm=studioRail.topMm;accent.heightMm=studioRail.heightMm;}
    }
    if (opening.geometry.effectiveHeaderMode==="contact" &&
        plainCv.chromePages[1].geometry.effectiveHeaderMode==="contact" &&
        !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled) {
      const width=cv.page.widthMm-cv.page.margins.left-cv.page.margins.right;
      const inset=opening.chrome.headerTextLayout==="stacked"
        ? Math.min(cv.page.headerDistanceMm,2.5) : cv.page.headerDistanceMm;
      const headerEnd=inset+Math.max(...[cv.header,cv.firstHeader ?? []].map(rows=>chromeTextHeight(rows,width,1.3)));
      if (headerEnd+2<=plainCv.mainText.topMm && !cv.layout.pagination) {
        cv.page.margins.top=plainCv.mainText.topMm;
        cv.page.headerDistanceMm=inset;
        groupNativeContactRows(cv,opening,opening.citrusContactLeft);
      }
      const hideCompactFooter=["horizon","forestFlow"].includes(plainCv.template) && opening.geometry.effectiveFooterMode==="compact";
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper,humanMotifs:plainCv.humanMotifs,sunriseArt:opening.sunriseArt,
        violetCvFrame:plainCv.template==="violetPulse" ? plainCv.palette.accent : undefined,
        chrome:plainCv.template==="horizon"
          ? {...opening.chrome,headerGradientColor:opening.horizonMasthead ?? opening.chrome.headerGradientColor}
          : opening.chrome,
        geometry:hideCompactFooter && plainCv.template!=="forestFlow"
          ? {...opening.geometry,effectiveFooterMode:"none"} : opening.geometry});
      if (hideCompactFooter) {
        cv.footer=[]; cv.firstFooter=[];
      }
      if (!opening.chromeContent.footerTitle && !opening.chromeContent.footerText && !cv.layout.pagination) {
        cv.page.margins.bottom=plainCv.mainText.bottom;
        cv.page.footerDistanceMm=0;
      }
    }
    if ((plainCv.template==="horizon" || plainCv.template==="diagonal") && opening.geometry.effectiveHeaderMode==="compact" &&
        plainCv.chromePages[1].geometry.effectiveHeaderMode==="compact" &&
        !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled &&
        !opening.chromeContent.headerTitle && !opening.chromeContent.headerText &&
        !opening.chromeContent.footerTitle && !opening.chromeContent.footerText &&
        !opening.chrome.headerContentOffsetYMm) {
      // Horizon and Diagonal have invisible stock compact footers. Keep
      // the body reserve without adding an editable placeholder name.
      if (opening.geometry.effectiveFooterMode==="compact") {
        cv.footer=[]; cv.firstFooter=[];
        cv.page.footerDistanceMm=0;
        cv.page.margins.bottom=Math.max(plainCv.mainText.bottom,plainCv.continuationGeometry.mainText.bottom);
      }
      const headerEnd=cv.page.headerDistanceMm+Math.max(...[cv.header,cv.firstHeader ?? []]
        .map(rows=>chromeTextHeight(rows,plainCv.mainText.widthMm,1.3)));
      if (headerEnd+2<=plainCv.mainText.topMm && !cv.layout.pagination)
        cv.page.margins.top=plainCv.mainText.topMm;
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper,
        chrome:{...opening.chrome,headerGradientColor:opening.horizonMasthead ?? opening.chrome.headerGradientColor},
        geometry:opening.geometry.effectiveFooterMode==="compact"
          ? {...opening.geometry,effectiveFooterMode:"none"} : opening.geometry},true);
    }
    if (plainCv.template==="violetPulse") {
      if (opening.geometry.effectiveHeaderMode==="compact" &&
          plainCv.chromePages[1].geometry.effectiveHeaderMode==="compact" &&
          !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled &&
          !opening.chromeContent.headerTitle && !opening.chromeContent.headerText &&
          !opening.chromeContent.footerTitle && !opening.chromeContent.footerText &&
          !opening.chrome.headerContentOffsetYMm && !cv.layout.pagination &&
          ["compact","none"].includes(opening.geometry.effectiveFooterMode)) {
        matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper,
          violetCvFrame:plainCv.palette.accent},true);
        cv.page.margins.bottom=plainCv.mainText.bottom;
        cv.page.footerDistanceMm=0;
        cv.page.margins.top=Math.max(plainCv.mainText.topMm,cv.page.margins.top-2.3);
        // Remove only surplus leading between the stock contact grid and
        // following rubrics; the editable birth-date row stays put.
        let surplus=1.7;
        for (const row of walkBlocks(cv.blocks)) {
          if (row.kind!=="paragraph" || row.role!=="heading" ||
              !/^cv\.section\.(?!person\.).+\.heading$/.test(row.id)) continue;
          const correction=Math.min(surplus,row.beforeMm);
          row.beforeMm-=correction;
          surplus-=correction;
          if (surplus<=0) break;
        }
        const person=cv.blocks.find(b=>b.id==="cv.section.person");
        const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
        if (grid?.kind==="table" && grid.widthMm && !grid.position && grid.decoration &&
            plainCv.personalInfoAligned && plainCv.bodyScale===1) {
          const ctx=document.createElement("canvas").getContext("2d");
          if (ctx) {
            ctx.font="10.476pt "+plainCv.font;
            const pairs=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
            const offset=Math.max(...pairs.map(([l])=>ctx.measureText(l).width))*25.4/96+5.2;
            if (pairs.length===grid.rows.length && offset>=14 && offset+25<grid.widthMm) {
              grid.columnWidthsMm=[offset,null]; grid.decoration.paddingXMm=0;
            }
          }
        }
      }
      if (plainCv.sectionGap==null && plainCv.headingScale===1 && plainCv.bodyScale===1 &&
          !plainCv.rubric.pill && plainCv.sectionTitle.sizePx==null && !cv.layout.pagination) {
        for (const section of cv.blocks) {
          if (section.kind!=="section" || !["cv.section.schule","cv.section.erfahrung","cv.section.hobbys","cv.section.staerken"].includes(section.id)) continue;
          for (const row of walkBlocks(section.blocks)) {
            if (row.kind==="paragraph" && row.role!=="heading" && !row.position &&
                !row.exactLineHeightPt && !row.minimumLineHeightPt) row.afterMm=Math.max(0,row.afterMm-(opening.geometry.effectiveHeaderMode==="compact" ? .36 : .27));
          }
        }
      }
    }
    if (plainCv.template==="colorful" && opening.geometry.effectiveHeaderMode==="compact") {
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
      if (!opening.chromeContent.footerText && !opening.chromeContent.footerTitle && !cv.layout.pagination) {
        cv.page.margins.bottom=plainCv.mainText.bottom;
        cv.page.footerDistanceMm=0;
      }
    }
    if ((plainCv.template==="aurora" || plainCv.template==="monoLuxe" || plainCv.template==="glow") && opening.geometry.effectiveHeaderMode==="compact")
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
    if (plainCv.template==="forestFlow" && opening.forestArt && !cv.layout.pagination &&
        !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      if (compact) matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
      if (opening.geometry.effectiveFooterMode==="compact") {
        cv.footer=[]; cv.firstFooter=[];
        cv.page.footerDistanceMm=0;
        cv.page.margins.bottom=plainCv.mainText.bottom;
      }
      if (plainCv.sectionGap==null && plainCv.bodyScale===1 && plainCv.headingScale===1) {
        const person=cv.blocks.find(b=>b.id==="cv.section.person");
        const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
        if (grid?.kind==="table" && grid.decoration && grid.widthMm && !grid.position &&
            plainCv.photo.src && plainCv.photo.position==="left" && plainCv.personalInfoAligned &&
            (compact ? grid.rows.length===3 : grid.rows.length===1) &&
            grid.rows.every(row=>row.cells.length===2 && row.cells.flat().some(b=>b.id==="cv.person.geburtsdatum") ||
              row.cells.flat().every(b=>b.kind==="paragraph" && /^(cv[.]person[.])(address|place|phone|email)$/.test(b.id)))) {
          grid.columnWidthsMm=[29.5,null];
          grid.decoration.paddingXMm=0;
          if (compact) for (const row of walkBlocks([grid]))
            if (row.kind==="paragraph") row.afterMm=Math.max(0,row.afterMm-.5);
        }
        for (const row of walkBlocks(cv.blocks)) {
          if (row.kind!=="paragraph" || row.role!=="heading" || !/^cv[.]section[.]/.test(row.id)) continue;
          const adjustment=compact ? (row.id==="cv.section.sprachen.heading" ? 1.15 : .52)
            : ({"cv.section.schule.heading":.35,"cv.section.erfahrung.heading":.6,"cv.section.sprachen.heading":.9}[row.id] ?? 0);
          row.beforeMm=Math.max(0,row.beforeMm-adjustment);
        }
      }
      briefRubricRules=addClassicRubricRules(cv,plainCv) || briefRubricRules;
    }
    // Neon calibrates its own portrait/contact flow below. The generic
    // two-field helper would overwrite the stock contact rhythm.
    if (["verlauf2","verlauf3","klassisch"].includes(plainCv.template) && !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled) {
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
      if (plainCv.template!=="klassisch" && opening.geometry.effectiveHeaderMode==="contact" && !opening.chrome.headerContentOffsetYMm) cv.page.headerDistanceMm+=2;
    }
    if (["freundlich","edel","edelDark","blockig","welle","pastell","sonne","studio"].includes(plainCv.template) && !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled)
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.edelOuterPaper ?? plainCv.palette.paper},true);
    if (plainCv.template==="verlauf" && !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled) {
      matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper,
        verlaufCvArt:[...(opening.verlaufCvArt??[]),...(plainCv.chromePages[1].verlaufCvArt??[]).filter(s=>s.repeat==="continuation")]},true);
      if (plainCv.sectionGap==null && plainCv.bodyScale===1 && plainCv.headingScale===1 && (!source.settings.margins?.cv||boundedClassicMargins)) {
        cv.page.margins.bottom=plainCv.mainText.bottom;
        cv.page.footerDistanceMm=0;
        const compact=opening.geometry.effectiveHeaderMode==="compact";
        const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
        if (title?.kind==="paragraph" && !source.settings.fieldStyles?.[title.id] && source.cv.design.docTitleColor==null)
          for (const run of title.runs) run.style={...run.style,color:nativeHex(plainCv.verlaufInk?.title,"111827"),allCaps:true,trackingPt:run.style.sizePt*.12};
        const name=cv.blocks.find(b=>b.id==="cv.person.name");
        if (name?.kind==="paragraph" && !source.settings.fieldStyles?.[name.id])
          for (const run of name.runs) run.style={...run.style,color:nativeHex(plainCv.verlaufInk?.name,"111827")};
        const grid=Array.from(walkBlocks(cv.blocks)).find(row=>row.kind==="table" && row.widthMm &&
          row.rows.some(r=>r.cells.length===2 && r.cells[0].some(b=>b.kind==="paragraph" &&
            b.runs.some(run=>run.text.startsWith("Geburtsdatum")))));
        if (grid?.kind==="table" && !grid.position && plainCv.personalInfoAligned &&
            plainCv.photo.src && (plainCv.photo.position==="left"||mirroredClassicContact&&plainCv.photo.position==="right")) {
          grid.columnWidthsMm=[26.0,null];
          grid.indentMm=plainCv.photo.position==="right"?0:plainCv.photo.width+plainCv.photo.gapMm;
          if (grid.decoration) grid.decoration.paddingXMm=0;
          if (compact && grid.rows.length===3) for (const row of walkBlocks([grid]))
            if (row.kind==="paragraph") {
              row.beforeMm=Math.max(0,row.beforeMm-.45);
              row.afterMm=Math.max(0,row.afterMm-.45);
            }
          grid.afterMm=(grid.afterMm??0)+(compact?6.5:13.0);
        }
        if (!plainCv.rubric.pill && plainCv.headingRule==="none" && !plainCv.sectionTitle.italic &&
            !plainCv.sectionTitle.underline && !Number.isFinite(plainCv.sectionTitle.sizePx)) {
          for (const section of cv.blocks) {
            if (section.kind!=="section" || section.id==="cv.section.person") continue;
            const h=section.heading;
            if (h?.kind==="paragraph" && h.runs.every(r=>r.style.font==="Arial") && !source.settings.fieldStyles?.[h.id]) {
              const ink=nativeHex(plainCv.sectionTitle.color??plainCv.palette.accent,"1F2937");
              for (const run of h.runs) run.style={...run.style,color:ink,allCaps:true,trackingPt:run.style.sizePt*.08};
              h.flowSurface={widthMm:94.5,rowWidthMm:plainCv.mainText.widthMm,heightMm:5.8,
                paddingXMm:3.06,paddingYMm:1.08,ink,outlineMm:0,outlineOpacity:0,radiusMm:2.9,
                gradientFill:[{offsetPct:0,color:compositeTextColor(ink,plainCv.palette.paper.slice(1),.14)},
                  {offsetPct:62,color:compositeTextColor(ink,plainCv.palette.paper.slice(1),.04)},{offsetPct:100,color:plainCv.palette.paper.slice(1).toUpperCase()}]};
              // The leading wash occupies existing heading whitespace.
              h.afterMm=Math.max(0,h.afterMm-1.25);
              h.beforeMm=Math.max(0,h.beforeMm-.8);
            }
            const dated=section.id==="cv.section.schule" || section.id==="cv.section.erfahrung";
            const bullets=section.id==="cv.section.hobbys" || section.id==="cv.section.staerken";
            for (const row of walkBlocks(section.blocks)) {
              if (row.kind==="table" && !row.position && row.rows.length===1 &&
                  row.columnWidthsMm?.[1]===null && (row.id.endsWith(".dateRail") || row.id.endsWith(".languageRow"))) {
                const rail=row.id.endsWith(".languageRow") ? citrusLanguageRailMm : citrusDateRailMm;
                row.columnWidthsMm=[rail.label,null];
                for (const field of row.rows[0].cells[1]??[]) if (field.kind==="paragraph") field.indentMm=rail.gap;
                if (dated) for (const field of row.rows[0].cells[0]??[]) if (field.kind==="paragraph") {
                  field.indentMm=1.35;
                  for (const run of field.runs) run.style={...run.style,italic:false,bold:true};
                }
              }
              if (row.kind==="paragraph" && !row.exactLineHeightPt && !row.minimumLineHeightPt && !row.position && row.role!=="heading") {
                if (dated) {row.lineHeight=Math.min(row.lineHeight,1.10);row.afterMm=Math.max(0,row.afterMm-.12);}
                if (bullets) row.lineHeight=Math.min(row.lineHeight,1.04);
              }
            }
          }
        }
      }
    }
    if (plainCv.template==="neon" && !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      if (compact) matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
      if (plainCv.sectionGap==null && plainCv.bodyScale===1 && plainCv.headingScale===1 &&
          (!source.settings.margins?.cv||boundedClassicMargins)) {
        if (source.settings.cvContinuationTopMarginMm===undefined && compact) {
          cv.page.margins.bottom=plainCv.mainText.bottom;
          cv.page.footerDistanceMm=0;
        }
        const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
        if (portrait?.kind==="image" && (portrait.placement==="left"||mirroredClassicContact&&portrait.placement==="right")) portrait.verticalWrapGapMm=1;
        const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
        if (title?.kind==="paragraph" && source.cv.design.docTitleColor==null && !source.settings.fieldStyles?.["cv.documentTitle"])
          for (const run of title.runs) run.style={...run.style,color:NEON_INTERIOR.violet.slice(1),
            allCaps:true,...(title.runs.length===1 && run.text.length<=32 ? {trackingPt:run.style.sizePt*.12} : {})};
        const grid=Array.from(walkBlocks(cv.blocks)).find(row=>row.kind==="table" && row.widthMm &&
          row.rows.some(r=>r.cells.length===2 && r.cells[0].some(b=>b.kind==="paragraph" &&
            b.runs.some(run=>run.text.startsWith("Geburtsdatum")))));
        if (grid?.kind==="table" && !grid.position && plainCv.personalInfoAligned &&
            plainCv.photo.src && (plainCv.photo.position==="left"||mirroredClassicContact&&plainCv.photo.position==="right")) {
          grid.columnWidthsMm=[26.75,null];
          grid.indentMm=plainCv.photo.position==="right"?0:plainCv.photo.width+plainCv.photo.gapMm;
          if (grid.decoration) grid.decoration.paddingXMm=0;
          if (compact && grid.rows.length===3) {
            for (const row of walkBlocks([grid])) if (row.kind==="paragraph") {
              row.beforeMm=Math.max(0,(row.beforeMm ?? 0)-.6);
              row.afterMm=Math.max(0,(row.afterMm ?? 0)-.65);
            }
          }
          grid.afterMm=(grid.afterMm ?? 0)+(compact ? 7.1 : 12.7);
        }
        for (const section of cv.blocks) {
          if (section.kind!=="section" || section.id==="cv.section.person") continue;
          const h=section.heading;
          if (h?.kind==="paragraph" && plainCv.sectionTitle.color==null && !source.settings.fieldStyles?.[h.id]) {
            for (const run of h.runs) run.style={...run.style,
              color:"364152",allCaps:true,trackingPt:run.style.sizePt*.12};
          }
          if (h?.kind==="paragraph" && section.id==="cv.section.sprachen")
            h.beforeMm=Math.max(0,(h.beforeMm ?? 0)-(compact ? 1.3 : .9));
          if (h?.kind==="paragraph" && section.id==="cv.section.referenzen")
            h.beforeMm=Math.max(0,(h.beforeMm ?? 0)-(compact ? 1.1 : 2.5));
          if (compact && h?.kind==="paragraph" && section.id==="cv.section.hobbys")
            h.beforeMm=(h.beforeMm ?? 0)+.55;
          for (const row of walkBlocks(section.blocks)) if (row.kind==="table" &&
              !row.position && row.rows.length===1 && row.columnWidthsMm?.[0]===27 &&
              row.columnWidthsMm[1]===null) {
            const rail=section.id==="cv.section.sprachen" ? citrusLanguageRailMm : citrusDateRailMm;
            const fields=row.rows[0].cells[1];
            if (fields?.every(field=>field.kind==="paragraph" && field.indentMm===5)) {
              row.columnWidthsMm=[rail.label,null];
              for (const field of fields) if (field.kind==="paragraph") field.indentMm=rail.gap;
            }
          }
        }
      }
    }
    if (plainCv.template==="terracotta" && !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      if (compact) {
        matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper,
          geometry:{...opening.geometry,effectiveHeaderMode:"none"}});
        if (!opening.chromeContent.headerTitle && !opening.chromeContent.headerText)
          cv.header=cv.firstHeader=[];
      }
      if (opening.geometry.effectiveFooterMode==="compact" &&
          !opening.chromeContent.footerTitle && !opening.chromeContent.footerText)
        cv.footer=cv.firstFooter=[];
      if (plainCv.sectionGap==null && plainCv.bodyScale===1 && plainCv.headingScale===1 &&
          (!source.settings.margins?.cv||boundedClassicMargins)) {
        const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
        if (title?.kind==="paragraph" && !source.settings.fieldStyles?.["cv.documentTitle"])
          for (const run of title.runs)
            run.style={...run.style,trackingPt:.7};
        const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
        if (portrait?.kind==="image" && portrait.placement==="left") portrait.verticalWrapGapMm=1;
        const grid=Array.from(walkBlocks(cv.blocks)).find(row=>row.kind==="table" && row.widthMm &&
          row.rows.some(r=>r.cells.length===2 && r.cells[0].some(b=>b.kind==="paragraph" &&
            b.runs.some(run=>run.text.startsWith("Geburtsdatum")))));
        if (grid?.kind==="table" && !grid.position && grid.rows.length===3 &&
            plainCv.personalInfoAligned && plainCv.photo.src && (plainCv.photo.position==="left"||mirroredClassicContact&&plainCv.photo.position==="right")) {
          grid.columnWidthsMm=[29.0,null];
          grid.indentMm=plainCv.photo.position==="right"?0:plainCv.photo.width+plainCv.photo.gapMm;
          if (grid.decoration) grid.decoration.paddingXMm=0;
          if(boundedClassicMargins)grid.afterMm=(grid.afterMm??0)+2.5;
        }
        for (const section of cv.blocks) {
          if (section.kind!=="section") continue;
          const heading=section.heading;
          if (heading?.kind==="paragraph") {
            const lead=section.id==="cv.section.referenzen" ? (compact ? -.55 : -1.8)
              : compact ? 0 : section.id==="cv.section.custom:familie" ? 1.7
                : section.id==="cv.section.sprachen" ? .65 : 0;
            heading.beforeMm=Math.max(0,(heading.beforeMm ?? 0)+lead);
          }
          if (!compact && section.id==="cv.section.sprachen") for (const row of walkBlocks(section.blocks)) {
            if (row.kind!=="table" || !row.id.endsWith(".languageRow") || row.position || row.rows.length!==1) continue;
            row.columnWidthsMm=[citrusLanguageRailMm.label,null];
            for (const field of row.rows[0].cells[1] ?? []) if (field.kind==="paragraph")
              field.indentMm=citrusLanguageRailMm.gap;
          }
        }
        if (compact && !cv.layout.pagination) cv.page.margins.top=plainCv.mainText.topMm;
        const stories=new Set([cv.header,cv.firstHeader ?? []]);
        const singleName=opening.geometry.effectiveHeaderMode==="contact" &&
          !opening.chrome.headerContentOffsetYMm && !opening.chromeContent.headerTitle &&
          !opening.chromeContent.headerText && [...stories].every(rows=>rows.length<=1 &&
            rows.every(row=>row.runs.length===1 && row.runs[0].text===opening.contact.name));
        if (singleName) cv.page.headerDistanceMm=12.3;
        for (const rows of stories) for (const row of rows) {
          if (singleName) row.indentMm=24-cv.page.margins.left;
          for (const run of row.runs)
            run.style={...run.style,...(singleName ? {bold:true} : {}),color:nativeHex(opening.headerInk,"FFFFFF")};
        }
      }
    }
    if (plainCv.template==="glow" && (opening.glowQuietFooter || opening.geometry.effectiveFooterMode==="none") &&
        !opening.chromeContent.footerTitle && !opening.chromeContent.footerText &&
        source.settings.cvContinuationTopMarginMm===undefined) {
      cv.footer=[]; cv.firstFooter=[]; cv.page.footerDistanceMm=0;
      // The stock transparent footer needs no native text reserve.
      cv.page.margins.bottom=source.settings.margins?.cv?.bottom ?? 8;
    }
    if (plainCv.template==="brief" || plainCv.template==="modern") {
      matchBriefNativeBody(cv,plainCv,mirroredClassicContact&&plainCv.template==="brief"&&plainCv.photo.position==="left");
      matchBriefNativePortraitRhythm(cv,plainCv,mirroredClassicContact&&plainCv.template==="brief"&&plainCv.photo.position==="left");
    } else if (!["neon","verlauf"].includes(plainCv.template)) matchClassicNativePortrait(cv,plainCv,mirroredClassicContact&&plainCv.photo.position==="right");
    if (plainCv.template==="glow" && plainCv.bodyScale===1 && plainCv.headingScale===1 &&
        plainCv.sectionGap==null && source.settings.cvContinuationTopMarginMm===undefined) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
      if (portrait?.kind==="image" && (portrait.placement==="left"||portrait.placement==="right"&&!compact&&source.settings.sidebarSide==="right"&&contactHeaderWitness?.cvFlow?.length===1)) portrait.verticalWrapGapMm=1;
      const grid=Array.from(walkBlocks(cv.blocks)).find(row=>row.kind==="table" && row.widthMm &&
        row.rows.some(r=>r.cells.length===2 && r.cells[0].some(b=>b.kind==="paragraph" &&
          b.runs.some(run=>run.text.startsWith("Geburtsdatum")))));
      if (grid?.kind==="table" && grid.widthMm && !grid.position &&
          plainCv.personalInfoAligned && plainCv.photo.src && (plainCv.photo.position==="left"||plainCv.photo.position==="right"&&!compact&&source.settings.sidebarSide==="right"&&contactHeaderWitness?.cvFlow?.length===1)) {
        grid.columnWidthsMm=[compact ? 27.95 : 29.75,null];
        if (grid.decoration) grid.decoration.paddingXMm=0;
        if (compact) grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm;
        else grid.afterMm=(grid.afterMm ?? 0)+3.6;
      }
      for (const section of cv.blocks) {
        if (section.kind!=="section" || section.id==="cv.section.person") continue;
        for (const row of walkBlocks([section])) {
          if (row.kind!=="paragraph" || row.position) continue;
          if (row.role==="heading" && plainCv.headingRule==="none") {
            row.bottomRule=undefined; row.ruleColor=undefined;
            const extra:Record<string,number>={
              "cv.section.schule":1.1,
              "cv.section.erfahrung":1.1,
              "cv.section.sprachen":.8,
              "cv.section.hobbys":3,
              "cv.section.staerken":1.8,
              "cv.section.referenzen":2.3,
            };
            row.beforeMm=(row.beforeMm ?? 0)+(extra[section.id] ?? 0);
            for (const run of row.runs) run.style={...run.style,allCaps:true,trackingPt:.65};
          }
          if (row.exactLineHeightPt || row.minimumLineHeightPt) continue;
          if (section.id==="cv.section.referenzen" && row.role!=="heading") {
            row.afterMm=0; row.lineHeight=Math.min(row.lineHeight ?? 1.2,1.08);
          }
        }
      }
    }
    if (plainCv.template==="monoLuxe" && plainCv.bodyScale===1 && plainCv.headingScale===1 &&
        plainCv.sectionGap==null && !cv.layout.pagination) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      cv.page.margins.bottom=plainCv.mainText.bottom;
      cv.page.footerDistanceMm=0;
      const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
      if (portrait?.kind==="image" && portrait.placement==="left") portrait.verticalWrapGapMm=1;
      const person=cv.blocks.find(b=>b.id==="cv.section.person");
      const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
      if (grid?.kind==="table" && grid.decoration && grid.widthMm && !grid.position &&
          plainCv.personalInfoAligned && plainCv.photo.src && (plainCv.photo.position==="left"||plainCv.photo.position==="right"&&!compact&&source.settings.sidebarSide==="right"&&contactHeaderWitness?.cvFlow?.length===1)) {
        grid.columnWidthsMm=[stockContact&&source.cv.design.font==="times"&&(!source.settings.margins?.cv||boundedClassicMargins)?27:29.5,null];
        grid.decoration.paddingXMm=0;
        // Keep the next heading below the floating portrait in both modes.
        grid.afterMm=(grid.afterMm ?? 0)+(compact ? .9 : 2.7);
      }
      for (const section of cv.blocks) {
        if (section.kind!=="section" || section.id==="cv.section.person") continue;
        for (const row of walkBlocks([section])) {
          if (row.kind==="table" && row.rows.length===1 && row.columnWidthsMm?.[0]===27 &&
              row.columnWidthsMm[1]===null && row.rows[0].cells[1]?.every(field=>field.kind==="paragraph" && field.indentMm===5)) {
            const rail=section.id==="cv.section.sprachen" ? citrusLanguageRailMm : citrusDateRailMm;
            row.columnWidthsMm=[rail.label,null];
            for (const field of row.rows[0].cells[1]) if (field.kind==="paragraph") field.indentMm=rail.gap;
          }
          if (row.kind!=="paragraph" || row.position) continue;
          if (row.role==="heading" && plainCv.sectionTitle.sizePx==null) {
            for (const run of row.runs) run.style={...run.style,font:"Georgia",sizePt:10.5};
            const leadTrim=section.id==="cv.section.schule" ? (stockContact&&source.cv.design.font==="times"&&(!source.settings.margins?.cv||boundedClassicMargins)?1.37:.82) : section.id==="cv.section.sprachen" ? .4 : 0;
            row.beforeMm=Math.max(0,row.beforeMm-leadTrim);
            row.afterMm=Math.max(0,row.afterMm-(section.id.startsWith("cv.section.custom:") ? .25 : stockContact&&source.cv.design.font==="times"&&!source.settings.margins?.cv&&section.id==="cv.section.erfahrung"?.45:.15));
          }
          else if (row.exactLineHeightPt || row.minimumLineHeightPt) continue;
          else if (!row.list) {
            row.lineHeight=Math.min(row.lineHeight ?? 1.2,1.15);
          } else row.afterMm=Math.max(0,row.afterMm-.33);
        }
      }
    }
    if (plainCv.template==="aurora" && plainCv.bodyScale===1 && plainCv.headingScale===1 &&
        plainCv.sectionGap==null && plainCv.sectionTitle.sizePx==null && plainCv.sectionTitle.gapPx==null &&
        !plainCv.rubric.pill && !cv.layout.pagination) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      for (const section of cv.blocks) {
        if (section.kind!=="section") continue;
        const dated=/^cv[.]section[.](schule|erfahrung)$/.test(section.id);
        const language=section.id==="cv.section.sprachen";
        const experience=section.id==="cv.section.erfahrung";
        const family=section.id==="cv.section.custom:familie";
        const bullets=/^cv[.]section[.](hobbys|staerken)$/.test(section.id);
        for (const row of walkBlocks(section.blocks)) {
          if (row.kind==="table" && !row.position && row.decoration && row.rows.length===1 &&
              row.columnWidthsMm?.[0]===27 && row.columnWidthsMm[1]===null) {
            const rail=dated ? citrusDateRailMm : language ? citrusLanguageRailMm : undefined;
            const fields=row.rows[0].cells[1];
            if (rail && fields?.every(field=>field.kind==="paragraph" && field.indentMm===5)) {
              row.columnWidthsMm=[rail.label,null];
              for (const field of fields) if (field.kind==="paragraph") field.indentMm=rail.gap;
            }
          }
          if (row.kind!=="paragraph" || row.position || row.exactLineHeightPt || row.minimumLineHeightPt) continue;
          if (row.role==="heading") {
            const hobbyLead=compact && row.id==="cv.section.hobbys.heading" ? .45 : 0;
            row.beforeMm=Math.max(0,row.beforeMm-.7-hobbyLead);
          }
          else if (dated || language || bullets || family) {
            row.lineHeight=Math.min(row.lineHeight,experience ? 1.09 : dated ? 1.047 : family ? 1.05 : 1.035);
            row.afterMm=Math.min(row.afterMm,dated ? .30 : family ? .12 : .24);
          }
        }
      }
      if (compact && plainCv.personalInfoAligned && plainCv.photo.src && plainCv.photo.position==="left") {
        const person=cv.blocks.find(b=>b.id==="cv.section.person");
        const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
        if (grid?.kind==="table" && grid.decoration && grid.widthMm && !grid.position && grid.rows.length===3 &&
            grid.rows.every(row=>row.cells.flat().every(b=>b.kind==="paragraph" && b.runs.length===1 && b.runs[0].text.length<40))) {
          grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm;
          grid.columnWidthsMm=[26.65,null];
          grid.decoration.paddingXMm=0;
          grid.afterMm=Math.max(0,(grid.afterMm ?? 0)-1);
          for (const row of walkBlocks([grid])) if (row.kind==="paragraph") {
            row.beforeMm=0; row.afterMm=.1; row.lineHeight=1.15;
          }
        }
      }
    }

    if (plainCv.template==="diagonal") matchFramedCompactContact(cv,plainCv);
    if (plainCv.template==="warm2") matchWarm2NativeFlow(cv,plainCv);
    if (plainCv.template==="orbit") matchOrbitNativeFlow(cv,plainCv);
    if (plainCv.template==="horizon") matchHorizonNativeRubrics(cv,plainCv);
    if (["ledger","prism","gallery","edge","colorful"].includes(plainCv.template)) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      if (compact) matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
      const prism=plainCv.template!=="ledger";
      if (prism && !source.settings.margins?.cv && source.settings.cvContinuationTopMarginMm===undefined &&
          ["contact","compact"].includes(opening.geometry.effectiveHeaderMode) &&
          opening.geometry.effectiveHeaderMode===plainCv.chromePages[1].geometry.effectiveHeaderMode &&
          !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled &&
          !opening.chromeContent.headerTitle && !opening.chromeContent.headerText &&
          !opening.chrome.headerContentOffsetYMm) {
        const first=plainCv.mainText.topMm-(["gallery","edge","colorful"].includes(plainCv.template) ? (compact && plainCv.template!=="colorful" ? 2.2 : 0) : compact ? 2.65 : 1.25);
        const continuation=Math.min(first,plainCv.continuationGeometry.mainText.topMm);
        const reserve=cv.page.headerDistanceMm+Math.max(...[cv.header,cv.firstHeader ?? []]
          .map(rows=>chromeTextHeight(rows,plainCv.mainText.widthMm,1.3)));
        if (continuation>=Math.max(opening.headerHeight,reserve)+2)
          applyFlowPageTops(cv,{firstMm:first,continuationMm:continuation});
      }
      if (plainCv.sectionGap==null && plainCv.headingScale===1 && plainCv.bodyScale===1 &&
          !plainCv.rubric.pill && plainCv.sectionTitle.sizePx==null && plainCv.sectionTitle.gapPx==null) {
        if (compact && plainCv.photo.src && plainCv.photo.position==="left" && !plainCv.photo.borderWidth) {
          const person=cv.blocks.find(b=>b.id==="cv.section.person");
          const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
          const pairs=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
          const ctx=document.createElement("canvas").getContext("2d");
          if (ctx && grid?.kind==="table" && grid.widthMm && !grid.position && grid.decoration &&
              plainCv.personalInfoAligned && pairs.length===grid.rows.length &&
              pairs.every(([l,r])=>l && r && l.length<=30 && r.length<=40)) {
            ctx.font=(["gallery","edge","colorful"].includes(plainCv.template) ? "11.58pt " : "10.476pt ")+plainCv.font;
            const width=Math.max(...pairs.map(([label])=>ctx.measureText(label).width))*25.4/96+2.25;
            if (width>=14 && width+25<grid.widthMm) {
              grid.columnWidthsMm=[width,null];
              grid.decoration.paddingXMm=0;
              grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm+(plainCv.template==="colorful" ? 9.2 : 0);
              if (["gallery","edge","colorful"].includes(plainCv.template)) grid.afterMm=Math.max(0,(grid.afterMm ?? 0)-.65);
              for (const row of walkBlocks([grid])) if (row.kind==="paragraph") {
                row.lineHeight=["gallery","edge","colorful"].includes(plainCv.template) ? 1.12 : 1.07;
                row.afterMm=["gallery","edge","colorful"].includes(plainCv.template) ? .38 : .27;
              }
            }
          }
        }
        if (!compact && plainCv.photo.src && plainCv.photo.position==="left" && !plainCv.photo.borderWidth) {
          const person=cv.blocks.find(b=>b.id==="cv.section.person");
          const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
          if (grid?.kind==="table" && !grid.position && grid.rows.length===1)
            grid.afterMm=Math.max(0,(grid.afterMm ?? 0)-.95-(boundedClassicMargins&&plainCv.template==="prism"?1.15:0));
        }
        // Match the standard unruled Classic story without fixing any row
        // to a page coordinate. Long and edited rows can still grow.
        for (const section of cv.blocks) {
          if (section.kind!=="section" || section.id==="cv.section.person") continue;
          const dated=/^cv\.section\.(schule|erfahrung)$/.test(section.id);
          const bullet=/^cv\.section\.(hobbys|staerken)$/.test(section.id);
          for (const row of walkBlocks(section.blocks)) {
            if (row.kind==="table" && !row.position && row.rows.length===1 &&
                row.columnWidthsMm?.[0]===27 && row.columnWidthsMm[1]===null &&
                row.decoration?.paddingXMm===0) {
              const rail=/^cv\.entry\.(schule|erfahrung):.+\.dateRail$/.test(row.id) ? citrusDateRailMm
                : /^cv\.entry\.sprachen:.+\.languageRow$/.test(row.id) ? (["gallery","edge","colorful"].includes(plainCv.template) ? {label:26.5,gap:2.3} : citrusLanguageRailMm) : undefined;
              const fields=row.rows[0].cells[1];
              if (rail && fields?.length && fields.every(field=>field.kind==="paragraph" && field.indentMm===5)) {
                row.columnWidthsMm=[rail.label,null];
                for (const field of fields) if (field.kind==="paragraph") field.indentMm=rail.gap;
              }
            }
            if (row.kind!=="paragraph" || row.position) continue;
            if (["gallery","edge","colorful"].includes(plainCv.template)) {
              const language=section.id==="cv.section.sprachen";
              const family=section.id.includes("custom:familie") || section.id.includes("famil");
              const role=row.id.split(".").at(-1);
              if (row.role==="heading") {
                for (const run of row.runs) run.style={...run.style,sizePt:10.5,allCaps:["edge","colorful"].includes(plainCv.template),trackingPt:plainCv.template==="edge" ? .8 : plainCv.template==="colorful" ? .5 : .35};
                row.exactLineHeightPt=undefined;
                row.minimumLineHeightPt=undefined;
                row.lineHeight=1.07;
                row.beforeMm=1.1;
                row.afterMm=.42;
              } else {
                const size=dated ? role==="title" ? 13.6 : role==="date" ? 11.1 : role==="place" ? 11.58 : 11.82 : 11.82;
                for (const run of row.runs) run.style={...run.style,sizePt:size};
                if (row.minimumLineHeightPt || row.exactLineHeightPt) continue;
                row.lineHeight=dated ? 1.00 : bullet ? 1.04 : language ? 1.02 : 1.06;
                row.afterMm=dated || family ? .28 : .31;
              }
              continue;
            }
            if (row.exactLineHeightPt || row.minimumLineHeightPt) continue;
            if (row.role==="heading") row.beforeMm=Math.max(0,row.beforeMm-(prism ? .93 : .75));
            else {
              row.lineHeight=Math.min(row.lineHeight ?? 1.2,dated ? (prism ? 1.023 : 1.035) : bullet ? 1.03 : 1.10);
              row.afterMm=Math.min(row.afterMm,dated ? .26 : bullet ? .18 : .38);
            }
          }
        }
      }
    }
    if (["gallery","edge","colorful"].includes(plainCv.template) && plainCv.bodyScale===1 && plainCv.sectionGap==null &&
        plainCv.personalInfoAligned && !plainCv.nameStyle?.fontSizePt) {
      const name=cv.blocks.find(b=>b.id==="cv.person.name");
      if (name?.kind==="paragraph") {
        name.afterMm=Math.max(0,name.afterMm-1.4);
        name.lineHeight=1.13;
        for (const run of name.runs) run.style={...run.style,sizePt:Math.round(plainCv.namePt*.995*2)/2};
      }
      const person=cv.blocks.find(b=>b.id==="cv.section.person");
      if (person?.kind==="section") for (const row of walkBlocks(person.blocks))
        if (row.kind==="paragraph" && row.id.startsWith("cv.person.")) {
          for(const run of row.runs) run.style={...run.style,sizePt:11.5};
        }
    }
    if (plainCv.template==="sunrise") {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      if (compact) matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
      if (plainCv.sectionGap==null && plainCv.headingScale===1 && plainCv.bodyScale===1 &&
          !plainCv.rubric.pill && plainCv.sectionTitle.sizePx==null && plainCv.sectionTitle.gapPx==null) {
        if (compact) {
          matchFramedCompactContact(cv,plainCv);
          const person=cv.blocks.find(b=>b.id==="cv.section.person");
          const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
          const rows=grid?.kind==="table" ? grid.rows.map(row=>row.cells.flat()) : [];
          const ids=["cv.person.address","cv.person.place","cv.person.phone","cv.person.email",
            "cv.person.geburtsdatum.label","cv.person.geburtsdatum"];
          if (grid?.kind==="table" && grid.widthMm && grid.widthMm>70 && !grid.position && grid.decoration &&
              rows.length===3 && rows.every((row,i)=>row.length===2 && row.every((field,j)=>
                field.kind==="paragraph" && field.id===ids[i*2+j] && field.runs.length===1 &&
                field.runs[0].text.length<=30 && !/[\r\n\t]/.test(field.runs[0].text)))) {
            grid.columnWidthsMm=[29.3,null];
            grid.decoration.paddingXMm=0;
            for (const field of rows.flat()) if (field.kind==="paragraph") {
              field.lineHeight=1.06;
              field.afterMm=Math.min(field.afterMm,.30);
            }
            grid.afterMm=Math.max(0,(grid.afterMm ?? 0)-.9);
          }
        }
        for (const section of cv.blocks) {
          if (section.kind!=="section" || section.id==="cv.section.person") continue;
          if (section.heading && !section.heading.position)
            section.heading.beforeMm=Math.max(0,section.heading.beforeMm-.24);
          for (const row of walkBlocks(section.blocks)) {
            if (row.kind!=="paragraph" || row.position || row.exactLineHeightPt || row.minimumLineHeightPt) continue;
            if (row.id.includes(".bullet") || /cv\.(hobbys|staerken)\./.test(row.id)) row.afterMm+=.7;
          }
        }
      }
    }
    if (plainCv.template==="ribbon" || plainCv.template==="cove") {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      if (compact) matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
      if (plainCv.sectionGap==null && plainCv.headingScale===1 && plainCv.bodyScale===1 &&
          !plainCv.rubric.pill && plainCv.sectionTitle.sizePx==null && plainCv.sectionTitle.gapPx==null) {
        if (compact && plainCv.personalInfoAligned && plainCv.photo.position==="left" && !plainCv.photo.borderWidth) {
          const person=cv.blocks.find(b=>b.id==="cv.section.person");
          const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
          const pairs=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
          const ctx=document.createElement("canvas").getContext("2d");
          if (ctx && grid?.kind==="table" && grid.widthMm && !grid.position && grid.decoration &&
              pairs.length===grid.rows.length && pairs.every(([l,r])=>l && r && l.length<=30 && r.length<=40)) {
            ctx.font="10.476pt "+plainCv.font;
            const width=Math.max(...pairs.map(([label])=>ctx.measureText(label).width))*25.4/96+1.6;
            if (width>=14 && width+25<grid.widthMm) {
              grid.columnWidthsMm=[width,null];
              grid.decoration.paddingXMm=0;
              for (const row of walkBlocks([grid])) if (row.kind==="paragraph") {
                row.lineHeight=1.03;
                row.afterMm=0;
              }
            }
          }
        }
        for (const section of cv.blocks) {
          if (section.kind!=="section" || section.id==="cv.section.person") continue;
          for (const row of walkBlocks(section.blocks)) {
            if (row.kind!=="paragraph" || row.position || row.exactLineHeightPt || row.minimumLineHeightPt) continue;
            if (row.role==="heading") row.beforeMm=Math.max(0,row.beforeMm-(compact ? 1.3 : .75));
            else {
              row.lineHeight=Math.min(row.lineHeight ?? 1.2,compact ? 1.025 : 1.035);
              row.afterMm=Math.min(row.afterMm,compact ? .18 : .30);
            }
          }
        }
      }
    }
    if (["verlauf2","verlauf3"].includes(plainCv.template) && !cv.layout.pagination && plainCv.sectionGap==null &&
        plainCv.bodyScale===1 && plainCv.headingScale===1 && (!source.settings.margins?.cv||boundedClassicMargins)) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
      if (portrait?.kind==="image" && (portrait.placement==="left"||mirroredClassicContact&&portrait.placement==="right")) portrait.verticalWrapGapMm=0;
      const person=cv.blocks.find(b=>b.id==="cv.section.person");
      const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
      if (grid?.kind==="table" && grid.decoration && grid.widthMm && !grid.position &&
          plainCv.personalInfoAligned && plainCv.photo.src && (plainCv.photo.position==="left"||mirroredClassicContact&&plainCv.photo.position==="right")) {
        grid.indentMm=plainCv.photo.position==="right"?0:plainCv.photo.width+plainCv.photo.gapMm;
        grid.columnWidthsMm=[compact ? 29.4 : 28.3,null];
        grid.decoration.paddingXMm=0;
        if (compact) for (const row of walkBlocks([grid])) if (row.kind==="paragraph") {
          row.beforeMm=Math.max(0,row.beforeMm-.3);
          row.afterMm=Math.max(0,row.afterMm-.2);
        }
        grid.afterMm=(grid.afterMm??0)+(compact?1.3:2.7);
      }
      cv.page.margins.bottom=plainCv.mainText.bottom;
      cv.page.footerDistanceMm=0;
      const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
      if (title?.kind==="paragraph" && !source.settings.fieldStyles?.[title.id] && source.cv.design.docTitleColor==null)
        for (const run of title.runs) run.style={...run.style,color:"777777",allCaps:true,trackingPt:run.style.sizePt*.16};
      const name=cv.blocks.find(b=>b.id==="cv.person.name");
      if (name?.kind==="paragraph" && !source.settings.fieldStyles?.[name.id] && !plainCv.nameStyle?.fontSizePt) {
        for (const run of name.runs) run.style={...run.style,sizePt:plainCv.namePt*.995,trackingPt:-.02*plainCv.namePt};
        name.afterMm+=1.4;
        name.lineHeight=.82;
      }
      const ctx=document.createElement("canvas").getContext("2d");
      for (const section of cv.blocks) {
        if (section.kind!=="section" || section.id==="cv.section.person") continue;
        const h=section.heading;
        if (h?.kind==="paragraph" && ctx && !plainCv.rubric.pill && !plainCv.sectionTitle.italic &&
            !plainCv.sectionTitle.underline && !Number.isFinite(plainCv.sectionTitle.sizePx) && h.runs.length===1 &&
            h.runs[0].style.font==="Arial" &&
            !source.settings.fieldStyles?.[h.id]) {
          const run=h.runs[0], ink=nativeHex(plainCv.sectionTitle.color??plainCv.palette.accent,"1F2937");
          const size=9.45;
          run.style={...run.style,sizePt:size,bold:true,allCaps:true,trackingPt:size*.12,color:ink};
          ctx.font="bold "+size+"pt "+plainCv.font;
          const label=run.text.toUpperCase();
          const width=ctx.measureText(label).width*25.4/96+label.length*size*.12*25.4/72+4.8;
          delete h.ruleColor; delete h.bottomRule; delete h.measuredInlineRule;
          h.flowSurface={widthMm:width,rowWidthMm:plainCv.mainText.widthMm,heightMm:4.0,
            paddingXMm:2.4,paddingYMm:0,ink,fillOpacity:.09,outlineMm:0,outlineOpacity:0,radiusMm:2,
            ...(plainCv.headingRule==="full" ? {rule:{gapMm:3,heightMm:.495,color:ink,opacity:.72}} : {})};
          h.afterMm=Math.max(0,h.afterMm+.8);
          h.beforeMm=Math.max(0,h.beforeMm-(section.id==="cv.section.familie" ? 1.2 : 0)+(["cv.section.hobbys","cv.section.staerken"].includes(section.id)?1.2:0));
        }
        for (const row of walkBlocks(section.blocks)) {
          if (row.kind!=="paragraph" || row.role==="heading" || row.position || source.settings.fieldStyles?.[row.id]) continue;
          const kind=row.id.split(".").at(-1);
          const dated=section.id==="cv.section.schule" || section.id==="cv.section.erfahrung";
          for (const run of row.runs) {
            const size=dated ? (kind==="title"?13.6:kind==="date"?11.1:kind==="place"?11.58:11.82) :
              section.id==="cv.section.referenzen" ? (run.style.bold?12.89:11.58) : 11.99;
            const old=run.style.sizePt;
            if (row.runs[0]===run && !row.exactLineHeightPt && !row.minimumLineHeightPt) {
              row.lineHeight=(row.lineHeight??1.2)*(old/size)*1.025;
              if (dated) row.afterMm=Math.max(0,row.afterMm-.15);
            }
            run.style={...run.style,sizePt:size,...(dated && kind==="date"?{italic:false}: {})};
          }
        }
      }
    }
    if (["freundlich","edel","welle","pastell","sonne","studio"].includes(plainCv.template) && plainCv.sectionGap==null &&
        plainCv.bodyScale===1 && plainCv.headingScale===1 && (!source.settings.margins?.cv||boundedClassicMargins) &&
        source.settings.cvContinuationTopMarginMm===undefined && !opening.chrome.headerDifferentFirstPage &&
        (!opening.chrome.borderEnabled||footerWitness?.headers?.cv?.some(h=>h?.measured))) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      const cabin=source.cv.design.font==="freundlich";
      const edel=["edel","welle","pastell","sonne","studio"].includes(plainCv.template);
      // Warm's legacy 52-mm CV masthead used a synthetic opening spacer.
      // Main's actual Classic body is the same 52-mm origin on both pages.
      if (compact && cv.layout.pagination && plainCv.mainText.topMm===plainCv.continuationGeometry.mainText.topMm) {
        cv.blocks=cv.blocks.filter(b=>b.id!=="cv.firstPageLead");
        delete cv.layout.pagination;
      }
      if (!cv.layout.pagination) {
        cv.page.margins.top=plainCv.mainText.topMm;
        cv.page.margins.bottom=plainCv.mainText.bottom;
        cv.page.footerDistanceMm=0;
        const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
        if (portrait?.kind==="image" && portrait.placement==="left") portrait.verticalWrapGapMm=0;
        const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
        if (title?.kind==="paragraph" && !source.settings.fieldStyles?.[title.id] && source.cv.design.docTitleColor==null) {
          for (const run of title.runs) run.style={...run.style,sizePt:plainCv.titleSizePx*.9*.75,color:"777777",allCaps:true,trackingPt:plainCv.titleSizePx*.9*.75*.16};
          title.afterMm=plainCv.titleGapPx*.9*25.4/96;
          if(cabin) title.exactLineHeightPt=15;
        }
        const name=cv.blocks.find(b=>b.id==="cv.person.name");
        if (name?.kind==="paragraph" && !plainCv.nameStyle?.fontSizePt && !source.settings.fieldStyles?.[name.id]) {
          for (const run of name.runs) run.style={...run.style,sizePt:plainCv.namePt*.9,color:"111111"};
          name.lineHeight=1.08;name.afterMm=compact?1.2:.2;
          if(cabin) name.exactLineHeightPt=30;
        }
        const person=cv.blocks.find(b=>b.id==="cv.section.person");
        const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
        if (grid?.kind==="table" && grid.decoration && grid.widthMm && !grid.position &&
            plainCv.personalInfoAligned && plainCv.photo.src && plainCv.photo.position==="left") {
          grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm;
          const ctx=document.createElement("canvas").getContext("2d");
          if (ctx) {
            ctx.font="10.476pt "+plainCv.font;
            grid.columnWidthsMm=[Math.max(...[...plainCv.briefContactRows,...plainCv.briefPersonalRows].map(([l])=>ctx.measureText(l).width))*25.4/96+1,null];
          }
          grid.decoration.paddingXMm=0;
          for (const row of walkBlocks([grid])) if (row.kind==="paragraph") {
            row.beforeMm=0;row.afterMm=compact?.18:.4;row.lineHeight=1.18;
            if(cabin) row.exactLineHeightPt=13.4;
            for (const run of row.runs) run.style={...run.style,sizePt:10.476,color:(!edel || ["sonne","studio"].includes(plainCv.template)) && row.id.includes("geburtsdatum")?"555555":"111111"};
          }
          grid.afterMm=compact?(cabin?3.4:.5):(cabin?11.5:8.5);
        }
        for (const section of cv.blocks) {
          if (section.kind!=="section" || section.id==="cv.section.person") continue;
          const h=section.heading;
          if (h?.kind==="paragraph" && !source.settings.fieldStyles?.[h.id] &&
              plainCv.sectionTitle.sizePx==null && plainCv.sectionTitle.gapPx==null && !plainCv.rubric.pill) {
            delete h.ruleColor;delete h.bottomRule;
            h.beforeMm=compact && section.id.includes("familie") ? .18 : compact && section.id==="cv.section.schule" ? 1.08 : 1.98;h.afterMm=.44;h.lineHeight=1.08;
            if(edel && compact && !["sonne","studio"].includes(plainCv.template)) h.beforeMm+=section.id.includes("familie")?.4:section.id==="cv.section.schule"?.65:section.id==="cv.section.sprachen"?.65:.28;
            if(["sonne","studio"].includes(plainCv.template) && !section.id.includes("familie")) h.beforeMm=Math.max(0,h.beforeMm-.85);
            if(cabin) {h.exactLineHeightPt=11.1;if(!section.id.includes("familie") && section.id!=="cv.section.schule") h.beforeMm=Math.max(0,h.beforeMm-.35);}
            for (const run of h.runs) run.style={...run.style,sizePt:9.45,color:plainCv.template==="studio" ? nativeHex(plainCv.palette.accent,"1F2937") : "1F2937",trackingPt:["sonne","studio"].includes(plainCv.template) ? 1.13 : edel?.38:0,allCaps:["sonne","studio"].includes(plainCv.template)};
          }
          for (const row of walkBlocks(section.blocks)) {
            if (row.kind==="table" && row.rows.length===1 && !row.position &&
                row.columnWidthsMm?.[1]===null && (row.id.endsWith(".dateRail") || row.id.endsWith(".languageRow"))) {
              const rail=row.id.endsWith(".languageRow") ? citrusLanguageRailMm : citrusDateRailMm;
              row.columnWidthsMm=[rail.label,null];
              if (row.id.endsWith(".dateRail") && row.rows[0].cells.flat().every(p=>p.kind==="paragraph" && p.runs.map(run=>run.text).join("").length<100))
                row.rows[0].keepTogether=true;
              for (const field of row.rows[0].cells[1]??[]) if (field.kind==="paragraph") field.indentMm=rail.gap;
            }
            if (row.kind!=="paragraph" || row.role==="heading" || row.position || source.settings.fieldStyles?.[row.id] || row.minimumLineHeightPt || row.exactLineHeightPt) continue;
            const dated=section.id==="cv.section.schule" || section.id==="cv.section.erfahrung";
            const kind=row.id.split(".").at(-1);
            for (const run of row.runs) {
              const size=dated?(kind==="title"?12.312:kind==="date"?10.044:kind==="place"?10.476:10.692):
                section.id==="cv.section.referenzen"?(run.style.bold?11.664:10.476):10.7;
              const old=run.style.sizePt;
              if (row.runs[0]===run) {
                row.lineHeight=(row.lineHeight??1)*(old/size);
                if(edel && compact && !["sonne","studio"].includes(plainCv.template) && dated && kind!=="date") row.afterMm+=.33;
                if(["sonne","studio"].includes(plainCv.template) && !row.runs.some(r=>r.style.sizePt>15)) {
                  if(dated) row.exactLineHeightPt=kind==="title"?13.35:kind==="date"?12.8:kind==="place"?12.7:12.9;
                  else if(section.id!=="cv.section.sprachen") row.exactLineHeightPt=section.id==="cv.section.referenzen" && run.style.bold?13.5:12.7;
                }
                if(cabin) {
                  row.exactLineHeightPt=dated ? (kind==="title"?13.9:kind==="date"?12.8:kind==="place"?12.5:13.3) : section.id==="cv.section.referenzen" ? (run.style.bold?13.4:12.5) : 12.8;
                  if(dated || ["cv.section.hobbys","cv.section.staerken","cv.section.sprachen"].includes(section.id))
                    row.afterMm=Math.max(0,row.afterMm-(dated?.28:.22));
                }
              }
              run.style={...run.style,sizePt:size,...(dated && (kind==="date" || kind==="place")?{italic:false,color:"555555"}:{})};
            }
          }
        }
      }
    }
    if (plainCv.template==="blockig" && plainCv.sectionGap==null && plainCv.bodyScale===1 && plainCv.headingScale===1 &&
        (!source.settings.margins?.cv||boundedClassicMargins) && !opening.chrome.headerDifferentFirstPage && (!opening.chrome.borderEnabled||footerWitness?.headers?.cv?.some(h=>h?.measured)) &&
        source.settings.cvContinuationTopMarginMm===undefined) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      if (compact && cv.layout.pagination && plainCv.mainText.topMm===plainCv.continuationGeometry.mainText.topMm) {
        cv.blocks=cv.blocks.filter(b=>b.id!=="cv.firstPageLead");
        delete cv.layout.pagination;
      }
      if(!cv.layout.pagination) {
        cv.page.margins.top=plainCv.mainText.topMm-(compact?1.5:0);
        cv.page.margins.bottom=plainCv.mainText.bottom;
        cv.page.footerDistanceMm=0;
        const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
        if(portrait?.kind==="image" && portrait.placement==="left") portrait.verticalWrapGapMm=0;
        const person=cv.blocks.find(b=>b.id==="cv.section.person");
        const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
        if(grid?.kind==="table" && grid.decoration && grid.widthMm && !grid.position && plainCv.personalInfoAligned && plainCv.photo.src && plainCv.photo.position==="left") {
          grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm;
          grid.columnWidthsMm=[compact?28.85:28,null];
          grid.decoration.paddingXMm=0;
          grid.afterMm=Math.max(0,(grid.afterMm??0)-(compact?4.0:.4));
          const name=cv.blocks.find(b=>b.id==="cv.person.name");
          if(compact && name?.kind==="paragraph" && !source.settings.fieldStyles?.[name.id]) name.afterMm=Math.max(0,name.afterMm-.5);
          for(const row of walkBlocks([grid])) if(row.kind==="paragraph") {
            for(const run of row.runs) run.style={...run.style,sizePt:11.04,color:"555555"};
          }
        }
        for(const section of cv.blocks) {
          if(section.kind!=="section" || section.id==="cv.section.person") continue;
          const h=section.heading;
          if(h?.kind==="paragraph" && !source.settings.fieldStyles?.[h.id] && plainCv.sectionTitle.sizePx==null && !plainCv.rubric.pill) {
            delete h.measuredInlineRule;delete h.ruleColor;delete h.bottomRule;
            h.afterMm=Math.max(0,h.afterMm-.45);
            h.beforeMm=Math.max(0,h.beforeMm-.12);
            if(section.id.includes("familie") || section.id==="cv.section.schule") h.afterMm+=.5;
            if(["cv.section.erfahrung","cv.section.sprachen"].includes(section.id)) h.beforeMm+=.45;
            for (const run of h.runs) run.style={...run.style,sizePt:10.45,allCaps:true,trackingPt:1.25,color:"1F2937"};
          }
          for(const row of walkBlocks(section.blocks)) {
            if(row.kind==="table" && row.rows.length===1 && !row.position && row.columnWidthsMm?.[1]===null && (row.id.endsWith(".dateRail") || row.id.endsWith(".languageRow"))) {
              row.columnWidthsMm=[27,null];
              for(const field of row.rows[0].cells[1]??[]) if(field.kind==="paragraph") field.indentMm=5;
              if(row.id.endsWith(".dateRail") && row.rows[0].cells.flat().every(p=>p.kind==="paragraph" && p.runs.map(r=>r.text).join("").length<100)) row.rows[0].keepTogether=true;
              if(row.id.endsWith(".languageRow")) for(const field of row.rows[0].cells.flat()) if(field.kind==="paragraph") field.afterMm+=.65;
            }
            if(row.kind==="paragraph" && row.role!=="heading" && ["cv.section.hobbys","cv.section.staerken"].includes(section.id) && !source.settings.fieldStyles?.[row.id]) {
              row.afterMm+=.4;
            }
          }
        }
      }
    }
    if (plainCv.template==="klassisch" && !cv.layout.pagination && plainCv.sectionGap==null &&
        plainCv.bodyScale===1 && plainCv.headingScale===1 && (!source.settings.margins?.cv||boundedClassicMargins)) {
      const compact=opening.geometry.effectiveHeaderMode==="compact";
      const portrait=cv.blocks.find(b=>b.id==="cv.person.photo");
      if (portrait?.kind==="image" && portrait.placement==="left") portrait.verticalWrapGapMm=0;
      const person=cv.blocks.find(b=>b.id==="cv.section.person");
      const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
      if (grid?.kind==="table" && grid.decoration && grid.widthMm && !grid.position &&
          plainCv.personalInfoAligned && plainCv.photo.src && plainCv.photo.position==="left") {
        grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm;
        grid.columnWidthsMm=[source.cv.design.font==="times" ? 22.9 : 25.4,null];
        grid.decoration.paddingXMm=0;
        if (!compact) grid.afterMm=(grid.afterMm??0)+1.3;
        else if (source.cv.design.font==="times") cv.page.margins.top-=.4;
      }
      cv.page.margins.bottom=plainCv.mainText.bottom;
      cv.page.footerDistanceMm=0;
      const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
      if (title?.kind==="paragraph" && !source.settings.fieldStyles?.[title.id] && source.cv.design.docTitleColor==null)
        for (const run of title.runs) run.style={...run.style,color:"777777",allCaps:true,trackingPt:run.style.sizePt*.16};
      for (const section of cv.blocks) {
        if (section.kind!=="section" || section.id==="cv.section.person") continue;
        const h=section.heading;
        if (h?.kind==="paragraph" && !source.settings.fieldStyles?.[h.id]) {
          if (section.id.includes("familie")) h.beforeMm+=compact ? .1 : 1;
          if (section.id==="cv.section.erfahrung") h.beforeMm+=compact?1.8:.7;
          if (section.id==="cv.section.sprachen") h.beforeMm+=compact?2.1:1;
        }
        for (const row of walkBlocks(section.blocks)) {
          if (row.kind==="table" && row.rows.length===1 && !row.position &&
              row.columnWidthsMm?.[1]===null && (row.id.endsWith(".dateRail") || row.id.endsWith(".languageRow"))) {
            const rail=row.id.endsWith(".languageRow") ? citrusLanguageRailMm : citrusDateRailMm;
            row.columnWidthsMm=[rail.label,null];
            for (const field of row.rows[0].cells[1]??[]) if (field.kind==="paragraph") field.indentMm=rail.gap;
          }
        }
      }
    }
    if (plainCv.template==="edelDark" && plainCv.bodyScale===1 && plainCv.headingScale===1 &&
        plainCv.sectionGap==null && (!source.settings.margins?.cv||boundedClassicMargins) &&
        !opening.chrome.headerDifferentFirstPage && !opening.chrome.borderEnabled && !cv.layout.pagination) {
      // Dark Edel uses the unzoomed Main flow, not light Edel's 90% reset.
      // Preserve the existing growable paragraph advances while matching ink.
      cv.page.margins.bottom=plainCv.mainText.bottom;cv.page.footerDistanceMm=0;
      const ink=nativeHex(plainCv.palette.ink,"F3EEE5"), muted=nativeHex(plainCv.palette.muted,"B5B5B4"),
        accent=nativeHex(plainCv.palette.accent,"C7A35A");
      const resize=(row:Paragraph,size:number,color:string,italic?:boolean)=>{
        if(!row.runs.length || source.settings.fieldStyles?.[row.id]) return;
        const before=row.runs[0].style.sizePt;
        if(!row.exactLineHeightPt) row.lineHeight=(row.lineHeight??1)*(before/size);
        for(const run of row.runs) run.style={...run.style,sizePt:size,color,...(italic===undefined ? {}:{italic})};
      };
      const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
      if(title?.kind==="paragraph" && !plainCv.docTitleStyle.color) resize(title,plainCv.titleSizePx*.75, muted);
      const name=cv.blocks.find(b=>b.id==="cv.person.name");
      if(name?.kind==="paragraph" && !plainCv.nameStyle?.fontSizePt) resize(name,plainCv.namePt,ink);
      const person=cv.blocks.find(b=>b.id==="cv.section.person");
      const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
      if(grid?.kind==="table") {
        for(const row of walkBlocks([grid])) if(row.kind==="paragraph") resize(row,11.04,muted);
        if(grid.widthMm && grid.decoration && plainCv.personalInfoAligned) {
          const ctx=document.createElement("canvas").getContext("2d");
          if(ctx) {
            ctx.font="11.04pt "+plainCv.font;
            grid.columnWidthsMm=[Math.max(...[...plainCv.briefContactRows,...plainCv.briefPersonalRows].map(([label])=>ctx.measureText(label).width))*25.4/96+
              (opening.geometry.effectiveHeaderMode==="compact" ? 3.4 : 2.1),null];
          }
          if(grid.decoration) grid.decoration.paddingXMm=0;
        }
        if(opening.geometry.effectiveHeaderMode==="compact") {
          for(const row of walkBlocks([grid])) if(row.kind==="paragraph") row.afterMm=Math.max(0,row.afterMm-.38);
          grid.afterMm=Math.max(0,(grid.afterMm??0)-.8);
        }
      }
      for(const section of cv.blocks) {
        if(section.kind!=="section" || section.id==="cv.section.person") continue;
        const h=section.heading;
        if(h?.kind==="paragraph" && !plainCv.sectionTitle.sizePx && !plainCv.sectionTitle.color && !plainCv.rubric.pill) {
          resize(h,10.5,accent);
          for(const run of h.runs) run.style={...run.style,trackingPt:.5775};
          delete h.ruleColor;delete h.bottomRule;
          if(section.id==="cv.section.sprachen") h.beforeMm+=1.4;
          if(section.id==="cv.section.referenzen") h.beforeMm+=.6;
          if(stockContact){
            if(section.id==="cv.section.schule")h.beforeMm+=1.2;
            if(section.id==="cv.section.erfahrung")h.beforeMm+=.3;
            if(section.id==="cv.section.referenzen")h.beforeMm+=.4;
          }
        }
        for(const row of walkBlocks(section.blocks)) {
          if(row.kind!=="paragraph" || row.role==="heading" || row.position || source.settings.fieldStyles?.[row.id]) continue;
          const kind=row.id.split(".").at(-1);
          const dated=["cv.section.schule","cv.section.erfahrung"].includes(section.id);
          const size=dated ? kind==="title" ? 13.68 : kind==="date" ? 11.16 : kind==="place" ? 11.64 : 11.88 :
            section.id==="cv.section.referenzen" ? (row.runs[0]?.style.bold ? 12.96 : 11.64) :
            section.id==="cv.section.sprachen" ? 12.24 : 11.88;
          const quiet=dated && ["date","place"].includes(kind??"") || section.id==="cv.section.sprachen" && !row.runs[0]?.style.bold ||
            section.id==="cv.section.referenzen" && kind==="role" || row.id.includes(".description") && section.id.includes("familie");
          resize(row,size,quiet ? muted : ink,dated && kind==="date" ? false : undefined);
          if(section.id==="cv.section.sprachen" && !row.runs[0]?.style.bold) row.afterMm+=1.0;
          if(stockContact&&dated)row.afterMm+=.4;
          if(["cv.section.hobbys","cv.section.staerken"].includes(section.id)) {row.afterMm+=.12;if(row.list)row.listMarkerStyle={color:accent,bold:false};}
        }
      }
    }
    briefRubricRules=addClassicRubricRules(cv,plainCv);
  }
  const scaledCitrusFields=source.cv.design.template==="citrus"&&
    ([cvDesign.bodyScale,cvDesign.headingScale,cvDesign.titleScale].some(v=>(v??1)!==1)||
      [data.person.untertitel,data.person.nationalitaet,data.person.geburtsort,data.person.heimatort].some(v=>!!v?.trim())||
      (source.settings.sidebarSide==="right"||source.settings.margins?.cv&&projectCvFlow)&&contactHeaderWitness?.cvFlow?.length===1)&&
    (!source.settings.margins?.cv||projectCvFlow&&contactHeaderWitness?.cvFlow?.length===1)&&!freeCv&&!source.cv.design.useElements&&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."))&&
    contactHeaderWitness?.cvCitrusFields?.every(f=>f.lines===1&&Number.isFinite(f.lh)&&Number.isFinite(f.pt))?
      contactHeaderWitness.cvCitrusFields:undefined;
  let citrusMeasured=false;
  let citrusRubricSurface:Parameters<typeof addCitrusRubricRules>[1] | undefined;
  if (source.cv.design.template==="citrus"&&source.settings.cvLayout==="classic" && cvSectionOrder(data)[0]==="person") {
    const surface=supportedAuthoredCv(project);
    const useAuthoredWidth=surface && "template" in surface && !source.settings.margins?.cv;
    if (useAuthoredWidth) {
      // Use the same page-relative text edges as the standalone Citrus CV.
      const box=surface.mainText;
      cv.page.margins.left=box.leftMm;
      cv.page.margins.right=cv.page.widthMm-box.leftMm-box.widthMm;
      const {chrome,chromeContent,contact,geometry}=surface.chromePages[0];
      const footerStories=[cv.footer,cv.firstFooter ?? []];
      if (geometry.effectiveFooterMode==="compact" && chrome.footerHeightMm==null &&
          chrome.footerFontSizePt==null && !chrome.footerContentOffsetYMm &&
          !chromeContent.footerTitle && !chromeContent.footerText &&
          footerStories.every(rows=>rows.length<=1 && rows.every(row=>
            row.runs.length===1 && row.runs[0].text===contact.name &&
            contact.name.length<=60 && !/[\r\n\t]/.test(contact.name)))) {
        // A short editable identity fits beside the painted footer; use the
        // authored body reserve, plus a guard for the native footer line.
        const inset=1;
        const height=Math.max(...footerStories.map(rows=>chromeTextHeight(rows,box.widthMm,1.4)));
        cv.page.footerDistanceMm=inset;
        cv.page.margins.bottom=Math.max(box.bottom,surface.continuationGeometry.mainText.bottom,
          geometry.footer.height+1,inset+height+1);
      }
    }
    let citrusOpeningLift=0;
    if (useAuthoredWidth && source.settings.cvContinuationTopMarginMm===undefined &&
        surface.chromePages[0].geometry.effectiveHeaderMode==="contact") {
      // The Web surface has already reserved the contact band. Reuse its
      // physical origin without double-counting the template's native reserve.
      // Keep enough room for native header text (including any long lines).
      const width=cv.page.widthMm-cv.page.margins.left-cv.page.margins.right;
      const opening=surface.chromePages[0];
      const header=opening.chrome;
      // Default stacked contact is vertically centered in the browser band.
      // Do not override any authored position or custom heading; measure the saved font size.
      if (!header.headerDifferentFirstPage && header.headerTextLayout==="stacked" &&
          !header.headerContentOffsetYMm &&
          !opening.chromeContent.headerTitle && !opening.chromeContent.headerText &&
          cv.header.length>0) {
        const textHeight=chromeTextHeight(cv.header,width);
        cv.page.headerDistanceMm=Math.min(cv.page.headerDistanceMm,
          Math.max(1,(opening.headerHeight-textHeight)/2));
      }
      const reserve=(rows:typeof cv.header)=>cv.page.headerDistanceMm+
        chromeTextHeight(rows,width,1.4)+(header.headerGapMm ?? 4);
      const ungroupedFirst=Math.min(cv.page.margins.top,
        Math.max(surface.mainText.topMm,reserve(cv.firstHeader ?? cv.header)));
      // Reserve only the actual three rendered rows, not the precursor's
      // five separate lines. The browser positions the portrait at this edge.
      const canGroup=opening.headerHeight===32 &&
        (!scaledCitrusFields||contactHeaderWitness?.cv?.[0]?.rows.length===3) &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv."));
      const calibratePortrait=canGroup && surface.tighterHeader && !!data.person.foto &&
        !surface.bodyContact.length && surface.personalInfo.length===1 &&
        !data.person.untertitel && !surface.nameStyle?.fontSizePt &&
        surface.photo.position==="left" && surface.photo.borderWidth===0 &&
        normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto";
      // A user-shaped portrait still shares the three physical header rows.
      // Reserve their actual height before placing the editable photo instead
      // of reserving the old five-line precursor (which pushed the photo 5 mm).
      const groupedBefore=canGroup&&(calibratePortrait||!!data.person.foto&&
        (surface.photo.shape!=="portrait"||surface.photo.borderWidth>0||surface.photo.crop.width!=="100%"));
      if (groupedBefore) groupNativeContactRows(cv,opening,24);
      const continuation=Math.max(surface.continuationGeometry.mainText.topMm,reserve(cv.header));
      const first=Math.max(surface.mainText.topMm,reserve(cv.firstHeader ?? cv.header));
      if (first>=continuation && first<cv.page.margins.top) {
        applyFlowPageTops(cv,{firstMm:first,continuationMm:continuation});
        if (calibratePortrait) citrusOpeningLift=Math.max(0,ungroupedFirst-first);
      }
      if (canGroup && !groupedBefore) groupNativeContactRows(cv,opening,24);
    }
    if (useAuthoredWidth) matchNativeCitrusCvPaint(cv,surface);
    const stockBody=surface && (useAuthoredWidth||projectCvFlow) && (cvDesign.bodyScale ?? 1)===1 &&
        (cvDesign.headingScale ?? 1)===1 &&
        cvDesign.sectionTitleFontSizePx===undefined && cvDesign.sectionTitleMarginBottomPx===undefined &&
        source.settings.cvSectionGapMm===undefined && !Object.keys(source.cv.elementStyles ?? {}).length &&
        !Object.keys(source.settings.fieldStyles ?? {}).some(id=>id.startsWith("cv."));
    if (stockBody) {
      citrusRubricSurface=surface;
      for (const row of walkBlocks(cv.blocks)) {
        if (row.kind==="table" && row.rows.length===1 && row.columnWidthsMm?.length===2 &&
            row.columnWidthsMm[0]===27 && row.columnWidthsMm[1]===null &&
            row.decoration?.paddingXMm===0) {
          const rail=/^cv\.entry\.(schule|erfahrung):.+\.dateRail$/.test(row.id) ? citrusDateRailMm
            : /^cv\.entry\.sprachen:.+\.languageRow$/.test(row.id) ? citrusLanguageRailMm : undefined;
          const fields=row.rows[0].cells[1];
          if (rail && fields.length && fields.every(field=>field.kind==="paragraph" && field.indentMm===5)) {
            row.columnWidthsMm=[rail.label,null];
            for (const field of fields) if (field.kind==="paragraph") field.indentMm=rail.gap;
            // Browsers paginate a dated CV entry as one unit. Give normal
            // short rows the same behavior in Word; preserve splittable
            // native flow for exceptionally long descriptions.
            if (/\.dateRail$/.test(row.id) &&
                fields.length<=4 && fields.every(field=>field.kind==="paragraph" &&
                  field.runs.every(run=>run.style.sizePt<=14) &&
                  field.runs.map(run=>run.text).join("").length<=450 &&
                  field.runs.map(run=>run.text).join("").split(/\r?\n/).length<=8))
              row.rows[0].keepTogether=true;
          }
        }
        if (row.kind!=="paragraph" || row.exactLineHeightPt!==undefined ||
            row.minimumLineHeightPt!==undefined || row.lineHeight!==1.2) continue;
        // The browser body uses roughly 4.5–5 mm rows. Use relative Word
        // leading, never a fixed height, so larger glyphs and wraps still fit.
        if (/^cv\.section\.(schule|erfahrung|sprachen|hobbys|staerken|referenzen)\.heading$/.test(row.id)) {
          row.lineHeight=1.03;
          // Match the Web's default lead between ordinary body sections.
          if (row.id!=="cv.section.schule.heading" && row.beforeMm===1.2) {
            // At the end of a Citrus CV the browser uses the tighter list
            // rhythm. Do not carry the dated-entry heading gap into the lists.
            const followsCompactRows=/^cv\.section\.(hobbys|staerken|referenzen)\.heading$/.test(row.id);
            row.beforeMm=followsCompactRows ? .15 : .73;
            if (followsCompactRows && row.afterMm===.5) row.afterMm=0;
            if (row.id==="cv.section.erfahrung.heading" && row.afterMm===.5) row.afterMm=.35;
          }
        } else if (/^cv\.entry\.(sprachen|hobbys|staerken|referenzen):/.test(row.id) ||
                 row.listGroupId==="cv.section.hobbys.list" || row.listGroupId==="cv.section.staerken.list") {
          row.lineHeight=/^cv\.entry\.sprachen:/.test(row.id) ? .98 : 1.02;
          if ((/^cv\.entry\.sprachen:/.test(row.id) || row.listGroupId==="cv.section.hobbys.list" ||
               row.listGroupId==="cv.section.staerken.list") && row.afterMm===.6) row.afterMm=.315;
        } else if (/^cv\.entry\.(schule|erfahrung):/.test(row.id)) {
          row.lineHeight=1;
          if (row.afterMm===.6) row.afterMm=.315;
        }
      }
    }
    const photo=cv.blocks.find(block=>block.kind==="image" && block.id==="cv.person.photo");
    const personal=cv.blocks.find(block=>block.kind==="section" && block.id==="cv.section.person");
    if (photo?.kind==="image" && personal?.kind==="section" &&
        (photo.placement==="left" || photo.placement==="right")) {
      if ((useAuthoredWidth||projectCvFlow&&surface) && normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto") {
        photo.widthMm=surface.photo.width;
        // Preserve the shorter native vertical clearance; widen only the
        // horizontal gutter so the portrait cannot indent more body rows.
        photo.verticalWrapGapMm=photo.verticalWrapGapMm ?? photo.gapMm ?? 0;
        photo.gapMm=surface.photo.gapMm;
        const opening=cv.blocks.find(block=>block.kind==="section" && block!==personal);
        if (stockBody && surface.tighterHeader && photo.placement==="left" &&
            photo.frame?.borderWidthMm===0 &&
            opening?.kind==="section" && opening.heading &&
            opening.id.startsWith("cv.section.custom:") &&
            surface.familyLayouts[opening.id.slice("cv.section.".length)]) {
          // In the Web flex header the first rubric starts below the photo.
          // Move the default float's vertical clearance into the rubric lead,
          // keeping square wrapping for the physical photo and the side gutter.
          const clearance=photo.verticalWrapGapMm;
          photo.verticalWrapGapMm=0;
          opening.heading.beforeMm+=clearance;
          for (const field of [opening.heading,...walkBlocks(opening.blocks)]) {
            if (field.kind==="paragraph" && field.lineHeight===1.2 &&
                field.exactLineHeightPt===undefined && field.minimumLineHeightPt===undefined)
              field.lineHeight=1.02;
          }
          const next=cv.blocks[cv.blocks.indexOf(opening)+1];
          if (next?.kind==="section" && next.id==="cv.section.schule" &&
              next.heading?.beforeMm===1.2)
            next.heading.beforeMm=.6;
        }
      }
      // Word's floating portrait wraps paragraphs but not inline tables.
      // Reserve the same portrait rail for the editable personal details.
      const inset=photo.placement==="left" ? photo.leftInsetMm : photo.rightInsetMm;
      const rail=photo.widthMm+(photo.gapMm ?? 0)+(inset ?? 0)+(photo.frame?.borderWidthMm ?? 0)/2;
      const textWidth=cv.page.widthMm-cv.page.margins.left-cv.page.margins.right-
        (personal.contentIndentMm ?? 0)-rail;
      if (textWidth>=45) {
        for (const block of personal.blocks) {
          if (block.kind!=="table" || !["cv.person.contact","cv.person.details"].includes(block.id)) continue;
          block.widthMm=textWidth;
          block.indentMm=photo.placement==="left" ? rail : 0;
          if (stockBody && surface?.tighterHeader && !surface.bodyContact.length &&
              block.id==="cv.person.details" && block.rows.length===1 &&
              block.rows[0].cells.length===2 && block.rows[0].cells.every(cell=>cell.length===1) &&
              block.decoration && normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto") {
            const [[label],[value]]=block.rows[0].cells;
            if (label.kind==="paragraph" && label.id==="cv.person.geburtsdatum.label" &&
                value.kind==="paragraph" && value.id==="cv.person.geburtsdatum" &&
                label.runs.length===1 && value.runs.length===1 &&
                /^\d{1,2}\.\d{1,2}\.\d{4}$/.test(value.runs[0].text.trim())) {
              const sizePt=10.7;
              const canvas=document.createElement("canvas").getContext("2d");
              if (canvas) {
                canvas.font=`400 ${sizePt}pt ${FONT_STACKS[surface.font]}`;
                // Allow native font substitution without splitting the label.
                const labelMm=canvas.measureText(label.runs[0].text+" ").width*25.4/96+2;
                if (labelMm>5 && labelMm<textWidth-18) {
                  // Keep both editable fields, but make the single birth date
                  // read as a contact line rather than a distant value column.
                  block.columnWidthsMm=[labelMm,null];
                  block.decoration={...block.decoration,paddingXMm:0};
                  const name=cv.blocks.find(item=>item.id==="cv.person.name");
                  const transfer=name?.kind==="paragraph" && name.afterMm===1.5 &&
                    !surface.nameStyle?.fontSizePt && !source.cv.data.person.untertitel ? .75 : 0;
                  if (name?.kind==="paragraph") name.afterMm-=transfer;
                  if (name?.kind==="paragraph" && transfer>0 && citrusOpeningLift>0 && citrusOpeningLift<=7 &&
                      surface.tighterHeader && photo.placement==="left" && photo.frame?.borderWidthMm===0) {
                    // The Browser's contact lines start below the lifted title
                    // and name. Reassign the spare space to the identity block.
                    name.afterMm+=citrusOpeningLift;

                  }
                  for (const paragraph of [label,value]) {
                    paragraph.runs[0].style.sizePt=sizePt;
                    // Transfer gap beneath the row, preserving the following
                    // rubrics' start and the clearance under the portrait.
                    paragraph.afterMm+=transfer;
                  }
                }
              }
            }
          }
        }
      }
    }

    // Compact Citrus uses a stacked contact list, not the legacy two-column
    // contact table. Keep each field editable and the birth date as one line.
    if (stockBody && surface.chromePages[0].geometry.effectiveHeaderMode==="compact" &&
        !surface.chromePages[0].chrome.headerDifferentFirstPage && !cv.layout.pagination &&
        source.cv.design.font==="sans" && surface.tighterHeader && !data.person.untertitel &&
        !Object.keys(surface.nameStyle??{}).length && !source.cv.design.useElements &&
        !Object.values(surface.sectionTitle).some(v=>v!=null) && photo?.kind==="image" && photo.placement==="left" &&
        personal?.kind==="section" && surface.bodyContact.length>0) {
      const contact=personal.blocks.find(b=>b.id==="cv.person.contact");
      const details=personal.blocks.find(b=>b.id==="cv.person.details");
      const name=cv.blocks.find(b=>b.id==="cv.person.name");
      const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
      if(contact?.kind==="table" && details?.kind==="table" && !contact.position && !details.position &&
         contact.rows.every(r=>r.cells.every(c=>c.length===1 && c[0].kind==="paragraph")) &&
         details.rows.length===1 && details.rows[0].cells.length===2 &&
         details.rows[0].cells.every(c=>c.length===1 && c[0].kind==="paragraph") &&
         contact.widthMm && contact.decoration && details.decoration) {
        cv.page.margins.top=surface.mainText.topMm;
        const paragraphs=contact.rows.flatMap(r=>r.cells.flat());
        contact.rows=paragraphs.map(p=>({cells:[[p]],keepTogether:false}));
        contact.widths=[1];contact.columnWidthsMm=[null];contact.decoration.paddingXMm=0;
        details.decoration.paddingXMm=0;details.columnWidthsMm=[26,null];
        for(const p of [...paragraphs,...details.rows[0].cells.flat()]) if(p.kind==="paragraph") {
          p.beforeMm=0;p.afterMm=0;p.lineHeight=1.15;
          for(const run of p.runs)run.style={...run.style,sizePt:10.7,color:nativeHex(surface.palette.ink,"3F1D2B")};
        }
        if(title?.kind==="paragraph" && surface.titleSizePx===CV_DOC_TITLE_DEFAULTS.fontSizePx && surface.titleGapPx===CV_DOC_TITLE_DEFAULTS.marginBottomPx) {title.lineHeight=1;title.afterMm=.7;}
        if(name?.kind==="paragraph"){
          for(const run of name.runs)run.style={...run.style,sizePt:surface.namePt*.9,color:nativeHex(surface.palette.ink,"3F1D2B"),trackingPt:-.025*surface.namePt*.9};
          name.lineHeight=1.02;name.afterMm=5.8;
        }
        details.afterMm=1.2;
        if (!surface.sectionTitle.color && !surface.rubric.pill && !source.cv.design.useElements) {
          for(const section of cv.blocks) {
            if(section.kind!=="section" || section===personal) continue;
            for(const row of walkBlocks([section])) {
              if(row.kind!=="paragraph" || row.position) continue;
              const heading=row.role==="heading", date=row.id.endsWith(".date"),
                quiet=row.id.endsWith(".place") && !row.id.includes("custom:") || row.id.endsWith(".role");
              for(const run of row.runs) {
                run.style={...run.style,color:nativeHex(heading?surface.palette.accent:date||quiet?surface.palette.muted:surface.palette.ink,"3F1D2B"),
                  ...(date?{bold:true,italic:false}:{})};
              }
              if(heading && row.runs.length===1 && row.runs[0].style.sizePt===12) {
                row.runs[0].style.sizePt=11.016;
                row.lineHeight=(row.lineHeight??1)*12/11.016;
              }
              if(row.list)row.listMarkerStyle={color:nativeHex(surface.palette.accent,"974450"),bold:false};
            }
          }
        }
      }
    }
  }
  // A customised Classic Citrus with extra identity rows must not fall
  // back to the generic Word paragraph rhythm. Use the actual one-page
  // browser fields only when each semantic field is mapped exactly once and
  // every field fits a single source line. Other flows remain adaptive.
  if(scaledCitrusFields?.length&&cv.layout.mode==="classic"&&(!part||part==="cv")){
    const surf=supportedAuthoredCv(project);
    const fields=new Map(scaledCitrusFields.map(f=>[f.id,f]));
    const paragraph=(id:string)=>walkBlocks(cv.blocks).find((p):p is Paragraph=>p.kind==="paragraph"&&p.id===id);
    const photo=cv.blocks.find((b):b is ImageBlock=>b.kind==="image"&&b.id==="cv.person.photo"),person=cv.blocks.find(b=>b.kind==="section"&&b.id==="cv.section.person");
    const title=paragraph("cv.documentTitle"),name=paragraph("cv.person.name"),subtitle=paragraph("cv.person.subtitle");
    const identity=[title,name,subtitle].filter((p):p is Paragraph=>!!p),detail=person?.kind==="section"?person.blocks.find(b=>b.kind==="table"&&b.id==="cv.person.details"):undefined;
    const norm=(v:string)=>v.replace(/\s+/g,"").trim();
    const matches=(p:Paragraph,f:ScaledCitrusField)=>norm(p.runs.map(r=>r.text).join(""))===norm(f.text);
    const pairs=detail?.kind==="table"?detail.rows.map(row=>{
      if(row.cells.length!==2||row.cells.some(cell=>cell.length!==1))return null;
      const [left,right]=row.cells.flat();return left?.kind==="paragraph"&&right?.kind==="paragraph"&&fields.has(right.id)&&
        norm(left.runs.map(r=>r.text).join("")+" "+right.runs.map(r=>r.text).join(""))===norm(fields.get(right.id)!.text)?{left,right,f:fields.get(right.id)!}:null;
    }):source.cv.design.personalInfoAligned===false&&person?.kind==="section"?
      person.blocks.map(block=>{
        if(block.kind!=="paragraph"||!fields.has(block.id)||!matches(block,fields.get(block.id)!))return null;
        const row=contactHeaderWitness?.cvSharedPersonalRows?.find(r=>r.id===block.id&&!r.aligned);
        if(!row||norm(row.label+" "+row.value)!==norm(fields.get(block.id)!.text)||block.runs.length!==1)return null;
        // The original native inline row is already a verified single
        // paragraph. Split its exact label/value for the measured step.
        const left:Paragraph={...block,id:block.id+".label",runs:[{...block.runs[0],text:row.label}]};
        const right:Paragraph={...block,runs:[{...block.runs[0],text:row.value}]};
        return {left,right,f:fields.get(block.id)!};
      }):[];
    const textFields=walkBlocks(cv.blocks).filter((b):b is Paragraph=>b.kind==="paragraph"&&!b.id.startsWith("cv.person."));
    const accounted=new Set([...textFields,...identity,...pairs.flatMap(pair=>pair?[pair.right]:[])].map(p=>p.id));
    const regular=!!surf&&"mainText" in surf&&surf.template==="citrus"&&
      surf.chromePages[0].geometry.effectiveHeaderMode==="contact"&&
      !customContactHeader(surf.chromePages[0].chrome)&&!customFooterGeometry(surf.chromePages[0].chrome)&&
      !surf.chromePages[0].chromeContent.headerTitle&&!surf.chromePages[0].chromeContent.headerText&&
      !surf.chromePages[0].chromeContent.footerTitle&&!surf.chromePages[0].chromeContent.footerText&&
      !surf.rubric.pill&&!surf.rubric.horizontalMm&&!surf.rubric.contentIndentMm&&surf.sectionGap==null&&
      !Object.values(surf.sectionTitle).some(v=>v!=null)&&normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto";
    const valid=regular&&!!photo&&(photo.placement==="left"||photo.placement==="right"&&source.settings.sidebarSide==="right")&&person?.kind==="section"&&
      pairs.length>0&&pairs.every(Boolean)&&(detail?person.blocks.length===1:person.blocks.length===pairs.length)&&
      !!title&&!!name&&identity.every(p=>fields.has(p.id)&&matches(p,fields.get(p.id)!))&&
      textFields.every(p=>fields.has(p.id)&&matches(p,fields.get(p.id)!))&&
      fields.size===scaledCitrusFields.length&&fields.size===accounted.size&&
      [...fields.keys()].every(id=>accounted.has(id));
    if(valid&&surf&&"mainText" in surf&&person?.kind==="section"&&photo&&title&&name){
      const set=(p:Paragraph,f:ScaledCitrusField)=>{
        p.beforeMm=f.before;p.afterMm=f.after;p.lineHeight=1;
        // Same physical font and line pitch as Web, not a smaller font.
        p.exactLineHeightPt=Math.max(f.lh,f.pt);delete p.minimumLineHeightPt;delete p.fontLineHeightFactor;
        for(const r of p.runs)r.style={...r.style,sizePt:f.pt,bold:f.bold,italic:f.italic,underline:f.underline,color:cssFooterRgb(f.color)??r.style.color,allCaps:f.caps,trackingPt:f.trackingPt};
        if(p.list){p.listIndentMm=3.66;p.listMarkerStyle={color:nativeHex(surf.palette.accent,"974450"),bold:false};}
      };
      for(const p of textFields)set(p,fields.get(p.id)!);
      for(const p of identity)set(p,fields.get(p.id)!);
      // Rebuild the legacy two-column labels as real editable field runs,
      // matching Citrus's stacked contact lines without a separate block.
      const details=pairs.map(pair=>{
        const {left,right,f}=pair!;
        const p:Paragraph={...right,id:right.id+".row",runs:[
          ...left.runs.map(r=>({...r,fieldId:left.id})),{id:right.id+".space",text:" ",style:right.runs[0].style},
          ...right.runs.map(r=>({...r,fieldId:right.id}))]};
        set(p,f);return p;
      });
      person.blocks=details;
      const allIdentity=[...identity,...details];
      for(let i=0;i<allIdentity.length;i++){
        const p=allIdentity[i],f=fields.get(p.id.replace(/\.row$/,""))!;
        const next=allIdentity[i+1],n=next?fields.get(next.id.replace(/\.row$/,"")):undefined;
        if(n)p.afterMm=Math.max(0,n.y-f.y-p.exactLineHeightPt!*25.4/72);
        else{
          const first=textFields.find(q=>q.role==="heading"&&q.id!=="cv.documentTitle");
          if(first){const target=fields.get(first.id)!;p.afterMm=Math.max(0,target.y-f.y-p.exactLineHeightPt!*25.4/72-first.beforeMm);}
        }
      }
      // The centred portrait begins at the body top, while the compact
      // title is lifted relative to it in the browser.
      cv.page.margins.top=Math.max(0,fields.get(title.id)!.y);
      delete cv.layout.pagination;
      photo.yMm=Math.max(0,(contactHeaderWitness?.cvPhoto?.y??surf.mainText.topMm)-cv.page.margins.top);
      photo.gapMm=Math.max(0,surf.photo.gapMm-(photo.frame?.borderWidthMm??0));
      for(const p of details)p.indentMm=Math.max(0,fields.get(p.id.replace(/\.row$/,""))!.x-cv.page.margins.left-(projectCvFlow&&photo.placement==="left"?photo.widthMm+photo.gapMm:0));
      for(const row of walkBlocks(cv.blocks))if(row.kind==="table"&&row.rows.length===1&&row.columnWidthsMm?.length===2){
        const rail=row.id.endsWith(".dateRail")?citrusDateRailMm:row.id.endsWith(".languageRow")?{label:citrusLanguageRailMm.label+3.5,gap:citrusLanguageRailMm.gap-3.5}:undefined;
        if(rail){row.columnWidthsMm=[rail.label,null];for(const field of row.rows[0].cells[1])if(field.kind==="paragraph")field.indentMm=rail.gap;}
      }
      // The one-reference row already fills the width; avoid redundant
      // native table boundary paragraphs.
      for(const section of cv.blocks)if(section.kind==="section"&&section.id==="cv.section.referenzen")
        section.blocks=section.blocks.flatMap(b=>b.kind==="table"&&b.rows.length===1&&b.rows[0].cells.length===1?b.rows[0].cells[0]:[b]);
      matchNativeCitrusCvPaint(cv,surf,true);
      if(!surf.chromePages[0].citrusChrome){
        cv.page.footerDistanceMm=0;
        for(const rows of new Set([cv.footer,cv.firstFooter??[]]))for(const p of rows){
          p.beforeMm=0;p.afterMm=0;p.exactLineHeightPt=9;p.lineHeight=1;
          for(const r of p.runs)r.style.color=nativeHex(surf.chromePages[0].footerInk,"FFFFFF");
        }
      }
      citrusMeasured=true;
      citrusRubricSurface=surf;
    }
  }
  if(sharedSidebar) {
    const plan = sidebarPlan(data);
    const sidebar = cv.blocks.find(block=>block.kind==="table" && block.id==="cv.sidebar");
    if (sidebar?.kind==="table") {
      const row = sidebar.rows[0];
      const sideIndex = cv.layout.side === "right" ? 2 : 0;
      const side = walkBlocks(row.cells[sideIndex]);
      for (const field of side) {
        if (field.kind!=="paragraph") continue;
        if (/^cv\.section\.(sprachen|hobbys|staerken)\.heading$/.test(field.id)) {
          field.beforeMm=plan.veryCompact?3.2:plan.compact?4.1:5.2;
          if (source.cv.design.sectionTitleMarginBottomPx === undefined)
            field.afterMm=plan.veryCompact ? 1.2 : plan.compact ? 1.5 : 1.9;
        }
        if (/^cv\.entry\.sprachen:.*\.name$/.test(field.id) && field.keepNext) field.afterMm=.2;
        if (/^cv\.entry\.sprachen:.*\.level$/.test(field.id))
          field.afterMm=plan.veryCompact?1.1:plan.compact?1.5:1.9;
        if (field.id.startsWith("cv.entry.hobbys:"))
          field.afterMm=plan.veryCompact ? .8 : plan.compact ? 1.05 : 1.35;
        if (field.id.startsWith("cv.entry.staerken:"))
          field.afterMm=plan.veryCompact ? .9 : plan.compact ? 1.15 : 1.45;
      }
      for (const section of walkBlocks(row.cells[2-sideIndex])) {
        if(section.kind!=="section" || section.id!=="cv.section.referenzen") continue;
        section.blocks=section.blocks.flatMap(block=>{
          if(block.kind!=="table" || !block.id.startsWith("cv.section.referenzen.pair:") ||
            block.rows.length!==1 || block.rows[0].cells.length!==1) return [block];
          // A single reference is already full width. Do not emit a nested
          // table and its two mandatory blank Word paragraphs for one card.
          return block.rows[0].cells[0];
        });
      }
      const main=walkBlocks(row.cells[2-sideIndex]);
      const referencesAtEnd=main.filter(block=>block.kind==="section").at(-1)?.id==="cv.section.referenzen";
      const lastReference=main.filter(block=>block.kind==="entry" && block.id.startsWith("cv.entry.referenzen:")).at(-1);
      for (const entry of main) {
        if (entry.kind!=="entry" || !entry.id.startsWith("cv.entry.referenzen:") ||
          !entry.blocks.every(block=>block.kind==="paragraph")) continue;
        for (const [i,field] of entry.blocks.entries()) {
          if (field.kind!=="paragraph") continue;
          // Keep spacing between cards, but not after the last body line.
          field.afterMm=i===entry.blocks.length-1
            ? (referencesAtEnd && lastReference===entry ? 0 : 2.1)
            : field.id.endsWith(".name") ? .3 : field.id.endsWith(".role") ? .35 : 0;
          field.keepNext=i<entry.blocks.length-1;
        }
      }
    }
    const footer = authored?.chromePages[0];
    if (footer?.chrome.footerMode==="compact" && footer.chrome.footerHeightMm === null &&
      footer.chrome.footerFontSizePt === null && !footer.chromeContent.footerTitle && !footer.chromeContent.footerText &&
      !footer.chrome.footerContentOffsetYMm && cv.footer.length===1) {
      // Native compact identity text belongs next to the paper edge, just as
      // its browser band does; the legacy 12 mm inset steals body space.
      cv.page.footerDistanceMm=2;
    }
    for (const entry of walkBlocks(cv.blocks)) {
      if (entry.kind !== "entry" || !/^cv\.entry\.(schule|erfahrung):/.test(entry.id)) continue;
      // Short dated entries should not lose their opening date across a page.
      // A long description still needs to flow rather than force an oversized row.
      const lines = entry.blocks.filter(b=>b.kind==="paragraph");
      const content = lines.flatMap(line=>line.runs.map(run=>run.text)).join(" ");
      if (lines.length < 2 || lines.length !== entry.blocks.length || content.length > 300 ||
        /[\r\n]/.test(content) || (source.settings.cvAlignment!=="justify"&&lines.some(line=>line.align!==lines[0].align))) continue;
      const [date, ...body] = lines;
      // The date remains left-aligned when the description is justified.
      // Mixed paragraph alignment is safe inside independent native cells;
      // it must not force the date above the body and add a whole extra line.
      if (!date.id.endsWith(".date") || !body[0].id.endsWith(".title")) continue;
      entry.blocks = [{
        kind:"table", id:entry.id+".dateTrack", widths:[1,1], columnWidthsMm:[27,null],
        rows:[{cells:[[date],body.map((field,i) => i===body.length-1
          ? {...field,afterMm:2.4} : field)],keepTogether:true}],
      }];
    }
  }
  if (alignNativeCv && authored) alignModernNativeCv(cv,authored);
  if (alignNativeCv && authored && authored.chromePages.every(p=>p.geometry.effectiveHeaderMode===authored.chromePages[0].geometry.effectiveHeaderMode) &&
      ["compact","contact"].includes(authored.chromePages[0].geometry.effectiveHeaderMode) &&
      (authored.chromePages[0].headerHeight===authored.chromePages[1].headerHeight ||
        authored.template==="freundlich"&&authored.chromePages[0].warmCompactContinuationHeight!=null) &&
      !authored.chromePages[0].chromeContent.headerTitle && !authored.chromePages[0].chromeContent.headerText &&
      ["compact","none"].includes(authored.chromePages[0].geometry.effectiveFooterMode)) {
    const opening=authored.chromePages[0];
    const footer=cv.footer.map(row=>({...row,afterMm:0,lineHeight:1}));
    const firstFooter=cv.firstFooter?.map(row=>({...row,afterMm:0,lineHeight:1}));
    // Horizon's stock compact footer is intentionally absent in the Web
    // preview. Keep explicit footer customization, but do not paint a dark
    // full-width band or create a placeholder footer in the native Sidebar.
    const hideQuietFooter=authored.template==="horizon"&&opening.geometry.effectiveFooterMode==="compact"&&
      !opening.chrome.footerBackgroundColor&&!opening.chrome.footerGradientColor&&!opening.chrome.footerTextColor&&
      !opening.chromeContent.footerTitle&&!opening.chromeContent.footerText&&opening.chrome.footerFontSizePt==null&&
      !opening.chrome.footerContentOffsetYMm&&(opening.chrome.footerHeightMm==null||opening.chrome.footerHeightMm===4)&&!opening.chrome.borderEnabled;
    matchNativePlainStationeryPaint(cv,{...opening,paper:authored.palette.paper,
      geometry:hideQuietFooter?{...opening.geometry,effectiveFooterMode:"none"}:opening.geometry,
      chrome:{...opening.chrome,headerDifferentFirstPage:false}},true,true);
    const r=authored.geometry.rail;
    cv.headerShapes!.push({
      kind:"decorative-shape",id:"cv.standalone.modern.sidebar",semanticText:false,shape:"rect",
      xMm:r.leftMm,yMm:r.topMm,widthMm:r.widthMm,heightMm:297-r.topMm-r.bottomMm,
      paintLayer:authored.portableRailPaint?6:2,radiusMm:0,opacity:authored.fullRail||authored.portableRailPaint?1:authored.tint,
      fill:{color:nativeHex(authored.portableRailPaint??(authored.fullRail?authored.railColors.bg:authored.palette.accent),"FFFFFF")},
      stroke:{color:"000000",widthMm:0}
    });
    cv.footer=hideQuietFooter?[]:footer;if(firstFooter)cv.firstFooter=hideQuietFooter?[]:firstFooter;
    cv.page.footerDistanceMm=0;
    if(authored.template&&[...cv.header,...(cv.firstHeader??[])].every(p=>p.runs.every(r=>!r.text.trim())))cv.page.headerDistanceMm=0;
    if(authored.portableCard){
      const body=cv.blocks.find(b=>b.kind==="table"&&b.id==="cv.sidebar");
      if(body?.kind==="table"&&body.bodyBoundaryLeadByCellMm){
        const index=cv.layout.side==="right"?2:0;body.bodyBoundaryLeadByCellMm[index]+=1;
      }
      const card=authored.portableCard, color=(c:string)=>nativeHex(c,"FFFFFF");
      const base=color(authored.palette.paper),start=compositeTextColor(color(card.start),base,card.opacity),end=compositeTextColor(color(card.end),base,card.opacity);
      const rect=(id:string,y:number,h:number,layer:number,fill:DecorativeShape["fill"],extra:Partial<DecorativeShape>={}):DecorativeShape=>({kind:"decorative-shape",id:"cv.portable.citrus."+id,semanticText:false,shape:"rect",xMm:0,yMm:y,widthMm:210,heightMm:h,paintLayer:layer,radiusMm:0,opacity:1,stroke:{color:"000000",widthMm:0},fill,...extra});
      cv.headerShapes!.push(rect("ground",0,297,1,{color:start,endColor:end,angleDeg:160}),rect("reading",46,251,2,{color:color(card.paper)},{cornerRadiiMm:[16,0,0,0],repeat:"first"}));
      const citrus=opening.citrusChrome;
      if(citrus&&!opening.chrome.headerBackgroundColor&&!opening.chrome.headerGradientColor){
        const h=cv.headerShapes!.find(s=>s.id.endsWith(".header"));
        if(h)h.fill={color:color(citrus.primary),endColor:color(citrus.secondary),angleDeg:90};
      }
      if(citrus&&!opening.chrome.footerBackgroundColor&&!opening.chrome.footerGradientColor){
        const f=cv.headerShapes!.find(s=>s.id.endsWith(".footer"));
        if(f)f.fill={color:color(citrus.secondary),endColor:color(citrus.primary),angleDeg:90};
        if(!opening.chromeContent.footerTitle&&!opening.chromeContent.footerText){cv.footer=[];if(cv.firstFooter)cv.firstFooter=[];}
      }
      const rail=cv.headerShapes!.find(s=>s.id==="cv.standalone.modern.sidebar");if(rail)rail.paintLayer=3;
    }
    if(opening.geometry.effectiveHeaderMode==="compact") {
      // The sidebar owns a full-width body, but footer identity follows the
      // Web content inset rather than the zero left margin of the rail.
      for(const rows of [cv.footer,cv.firstFooter??[]])for(const row of rows)
        if(row.id.replace(/\.first$/,"")==="cv.footer.content")
          row.indentMm=Math.max(0,opening.geometry.content.left-cv.page.margins.left);
      if(authored.bodyScale===1 && authored.headingScale===1 && authored.sectionGap==null&&!authored.portableCard) {
        const table=cv.blocks.find(b=>b.kind==="table"&&b.id==="cv.sidebar");
        if(table?.kind==="table") {
          const index=cv.layout.side==="right"?0:2;
          for(const row of walkBlocks(table.rows[0].cells[index]))if(row.kind==="paragraph") {
            if(row.role==="heading")row.afterMm=Math.max(0,row.afterMm-.18);
            if(/^cv\.entry\.(schule|erfahrung):/.test(row.id) && !row.id.endsWith(".date")) {
              row.afterMm=Math.max(0,row.afterMm-.11);
              if(row.minimumLineHeightPt)row.minimumLineHeightPt*=.98;
              row.lineHeight*=.98;
            }
          }
        }
      }
    }
    if (alignNativeCv && authored.headingStyle.uppercase) {
      for (const row of walkBlocks(cv.blocks)) {
        if(row.kind!=="paragraph")continue;
        if(/^cv\.section\..+\.heading$/.test(row.id)) {
          const contact=opening.geometry.effectiveHeaderMode==="contact";
          const oldRule=row.bottomRule;
          // Preserve the already-accepted contact flow when removing its
          // decorative border. The old paragraph reserve was 0.88mm.
          if(contact && !authored.template && (oldRule || row.ruleColor))row.afterMm+=oldRule ? oldRule.heightMm+oldRule.gapMm : .88;
          delete row.bottomRule; delete row.ruleColor; delete row.leadingRule;
          for(const run of row.runs)run.style={...run.style,allCaps:true,bold:true,
            trackingPt:run.style.sizePt*authored.headingStyle.trackingEm,
            color:nativeHex(authored.palette.accent,"111111")};
          if(contact && row.id==="cv.section.hobbys.heading" && row.runs.length===1) {
            const run=row.runs[0],ctx=document.createElement("canvas").getContext("2d");
            if(ctx) {
              ctx.font=`bold ${run.style.sizePt}pt "${run.style.font}"`;
              const width=ctx.measureText(run.text.toUpperCase()).width*25.4/96+
                (run.style.trackingPt??0)*run.text.length*25.4/72;
              if(width>authored.geometry.sideText.widthMm)
                row.afterMm=Math.max(0,row.afterMm-run.style.sizePt*authored.headingStyle.lineHeight*25.4/72);
            }
          }
        } else if(/^cv\.person\.(address|place|phone|email)$/.test(row.id)) {
          row.beforeMm=0;row.afterMm=0;row.lineHeight=authored.sideLine;
          row.minimumLineHeightPt=authored.sideBody*authored.sideLine;
          for(const run of row.runs)run.style={...run.style,sizePt:authored.sideBody,color:nativeHex(authored.railColors.ink,"111111")};
        } else if(row.id==="cv.documentTitle") {
          for(const run of row.runs)run.style={...run.style,allCaps:true,
            trackingPt:run.style.sizePt*.16,color:nativeHex(authored.docTitle.color??authored.palette.muted,"111111")};
        }
      }
    }
  }

  // Align the Modern sidebar's body to the authored page, not the older
  // template's base margins plus a second reserve for the same chrome.
  // Leave alternate layouts, explicit continuation leads and free photos on
  // the original native path until their coordinate handling is verified.
  if (geometry && source.settings.cvContinuationTopMarginMm === undefined &&
    !cv.layout.pagination && source.settings.cvPhotoPlacement?.mode !== "frei") {
    const {margins, footerDistanceMm, widthMm} = cv.page;
    const width = widthMm - margins.left - margins.right;
    const body = geometry.mainText;
    const reserve = (rows: typeof cv.header, inset: number) =>
      rows.some(row=>row.runs.some(run=>run.text.trim()))
        ? Math.max(0,inset) + chromeTextHeight(rows,width,1.4) + 2 : 0;
    // Native footers may wrap differently from Web. Keep their own reserve
    // but do not add it to the already-resolved Web bottom margin.
    margins.top = body.topMm;
    margins.bottom = Math.max(body.bottomMm,reserve(cv.footer,footerDistanceMm),
      reserve(cv.firstFooter ?? [],footerDistanceMm));
  }
  if (citrusRubricSurface) matchCitrusNativeLabels(cv,citrusRubricSurface,cvDesign);
  const citrusRubricRules=citrusRubricSurface ? addClassicRubricRules(cv,citrusRubricSurface,citrusMeasured) : false;
  if (["studio3","studio2"].includes(source.cover.template) && coverMetrics) {
    const shapes=model.cover.headerShapes ?? [];
    const frame=shapes.filter(shape=>["cover.photo.mat","cover.photo.placeholder-paint"].includes(shape.id));
    // The portrait rim and initials disk belong above both canopy shapes.
    model.cover.headerShapes=[...shapes.filter(shape=>!frame.includes(shape)),...frame];
    if (source.cover.template==="studio2") {
      for (const shape of shapes) {
        if (shape.id.startsWith("cover.artwork.motif.") && shape.fill?.stops && shape.heightMm===96)
          shape.fill.stops=studio2CoverStops(shape.fill.color,shape.xMm>0);
      }
    }
  }
  if (source.cover.template==="sunrise" && coverMetrics) {
    // The registered ellipse already has Main's position and opacity; the
    // standalone export also needs the CSS blur at its un-clipped edge.
    const art=[...(model.cover.headerShapes ?? []),...model.cover.artwork];
    const peach=art.find(shape=>shape.id==="cover.artwork.motif.first:1" && shape.shape==="circle");
    if (peach) peach.blurMm=11;
    const footer=art.find(shape=>shape.id==="cover.artwork.motif.first:2" && shape.shape==="path");
    if (footer?.fill?.stops) {
      const base=footer.fill.color;
      footer.fill.stops=[{offsetPct:0,color:compositeTextColor("FFFFFF",base,.08)},
        {offsetPct:48,color:base},{offsetPct:100,color:compositeTextColor("FFFFFF",base,.2)}];
    }
  }
  if (plainCv?.template==="studio3" || plainCv?.template==="studio2") {
    const opening=plainCv.chromePages[0];
    matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper},true);
    if (cv.headerShapes?.some(shape=>shape.id===`cv.${plainCv.template}.0`) &&
        plainCv.headingRule==="full" && !plainCv.rubric.pill && !plainCv.sectionTitle.italic && !plainCv.sectionTitle.underline) {
      const ctx=document.createElement("canvas").getContext("2d");
      const width=cv.page.widthMm-cv.page.margins.left-cv.page.margins.right;
      if (ctx) for (const row of walkBlocks(cv.blocks)) {
        if (row.kind!=="paragraph" || row.role!=="heading" || row.align!=="left" ||
            row.runs.length!==1 || row.flowSurface || row.bottomRule || row.ruleColor ||
            row.measuredInlineRule || row.list || row.leadingRule?.color!==(plainCv.template==="studio2" ? "F2C84B" : "5EC6B6")) continue;
        const {style,text}=row.runs[0];
        if (!text || /[\r\n\t]/.test(text)) continue;
        ctx.font=`${style.bold ? "bold " : ""}${style.sizePt}pt "${style.font.replaceAll('"',"")}", Arial`;
        const label=style.allCaps ? text.toUpperCase() : text;
        const x=Math.max(16,ctx.measureText(label).width*25.4/96+
          (style.trackingPt ?? 0)*label.length*25.4/72+3);
        const span=width-(row.indentMm ?? 0)-(row.rightIndentMm ?? 0)-x;
        if (span<45) continue;
        row.measuredInlineRule={xMm:x,yMm:2.55,widthMm:span,heightMm:.55,
          color:"1F2937",opacity:.72,pairedStudioLeading:true};
        briefRubricRules=true;
      }
    }
    cv.footer=[]; cv.firstFooter=[];
    if ((!source.settings.margins?.cv||boundedClassicMargins) && source.settings.cvContinuationTopMarginMm===undefined &&
        !opening.chrome.headerDifferentFirstPage && !opening.chrome.headerContentOffsetYMm) {
      cv.page.margins.bottom=plainCv.mainText.bottom;
      cv.page.footerDistanceMm=0;
      applyFlowPageTops(cv,{firstMm:plainCv.mainText.topMm,continuationMm:plainCv.continuationGeometry.mainText.topMm});
      if (plainCv.bodyScale===1 && plainCv.headingScale===1 && plainCv.sectionGap==null &&
          plainCv.photo.src && plainCv.photo.shape==="portrait" && (plainCv.photo.position==="left"||mirroredClassicContact&&plainCv.photo.position==="right") &&
          (!plainCv.photo.borderWidth||mirroredClassicContact) && plainCv.personalInfoAligned && plainCv.contactVisible &&
          ["contact","compact"].includes(opening.geometry.effectiveHeaderMode)) {
        const compact=opening.geometry.effectiveHeaderMode==="compact";
        const person=cv.blocks.find(b=>b.id==="cv.section.person");
        const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
        const pairs=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
        const ctx=document.createElement("canvas").getContext("2d");
        if (ctx && grid?.kind==="table" && grid.widthMm && !grid.position && grid.decoration &&
            pairs.length===grid.rows.length && pairs.every(([l,r])=>l && r && l.length<=30 && r.length<=40)) {
          ctx.font="10.5pt "+plainCv.font;
          const left=Math.max(...pairs.map(([label])=>ctx.measureText(label).width))*25.4/96+5.13;
          if (left+25<grid.widthMm) {
            grid.columnWidthsMm=[left,null]; grid.decoration.paddingXMm=0;
            grid.indentMm=plainCv.photo.position==="right"?0:plainCv.photo.width+plainCv.photo.gapMm;
            for (const row of walkBlocks([grid])) if (row.kind==="paragraph") {
              row.beforeMm=0;
              row.lineHeight=compact ? 1.18 : 1.12;
            }
          }
        }
        if (plainCv.template==="studio2") {
          const title=[...walkBlocks(cv.blocks)].find(b=>b.id==="cv.documentTitle");
          if (title?.kind==="paragraph" && title.runs.length===1 && plainCv.titleSizePx===CV_DOC_TITLE_DEFAULTS.fontSizePx) {
            title.runs[0].style={...title.runs[0].style,sizePt:9,trackingPt:1.035};
            title.lineHeight=1.5;
            title.afterMm=0;
          }
        }
        const name=cv.blocks.find(b=>b.id==="cv.person.name");
        if ((!compact || plainCv.template==="studio2") && name?.kind==="paragraph" && !plainCv.nameStyle?.fontSizePt) {
          for (const run of name.runs) run.style={...run.style,sizePt:25};
          name.lineHeight=.98; name.afterMm=plainCv.template==="studio2" ? 3.35 : 0;
        }
        const sections=cv.blocks.filter(b=>b.kind==="section" && b.id!=="cv.section.person");
        const first=sections[0];
        if (first) cv.blocks.splice(cv.blocks.indexOf(first),0,{
          kind:"spacer",id:`cv.${plainCv.template}.opening-clearance`,heightMm:plainCv.template==="studio2" && compact ? 6.15 : compact ? .9 : 12.9,
        });
        for (const section of sections) {
          if (plainCv.template==="studio2" && section.kind==="section") {
            const heading=section.blocks.find(row=>row.kind==="paragraph" && row.role==="heading");
            if (heading?.kind==="paragraph") heading.beforeMm+=.55;
            if (compact && section.id==="cv.section.hobbys") cv.blocks.splice(cv.blocks.indexOf(section),0,{
              kind:"spacer",id:"cv.studio2.language-to-interests",heightMm:1.55,
            });
          }
          if (section.kind!=="section" || !["cv.section.schule","cv.section.erfahrung"].includes(section.id)) continue;
          for (const row of walkBlocks(section.blocks)) {
            if (row.kind!=="paragraph" || row.role==="heading" || row.exactLineHeightPt || row.minimumLineHeightPt) continue;
            const trim=plainCv.template==="studio2" ? .025 : compact ? .025 : .115;
            row.lineHeight=Math.max(1,(row.lineHeight ?? 1.2)-trim);
            row.afterMm=Math.max(0,row.afterMm-(compact || plainCv.template==="studio2" ? .1 : .35));
          }
        }
      }

    }
  }
  if (plainCv?.template==="colorful" && (!source.settings.margins?.cv||boundedClassicMargins) && source.settings.cvContinuationTopMarginMm===undefined) {
    const chrome=plainCv.chromePages[0];
    const compact=chrome.geometry.effectiveHeaderMode==="compact";
    const {primary,secondary,tertiary,accent,ink}=plainCv.colors;
    const palette=chrome.petrolChrome;
    const base=primary ?? palette?.primary ?? accent ?? ink ?? "#152d49";
    const rail=secondary ?? palette?.secondary ?? accent ?? base;
    const middle=tertiary ?? palette?.tertiary ?? accent ?? rail;
    const hex=(v:string)=>v.replace(/^#/,"").toUpperCase();
    for (const shape of cv.headerShapes ?? []) {
      if (shape.id==="cv.artwork.measured-header.rail" && /^#[0-9a-f]{6}$/i.test(rail))
        shape.fill={color:hex(rail)};
      if (shape.id==="cv.artwork.measured-header.paint" && shape.fill?.stops?.length===3 &&
          [base,middle].every(color=>/^#[0-9a-f]{6}$/i.test(color))) {
        shape.fill.color=compositeTextColor(hex(base),"FFFFFF",.10);
        shape.fill.stops[0].color=shape.fill.color;
        shape.fill.stops[1].color=compositeTextColor(hex(middle),"FFFFFF",.07);
      }
    }
    const picture=cv.blocks.find(b=>b.id==="cv.person.photo");
    if (picture?.kind==="image" && ["left","right"].includes(picture.placement))
      picture.contentYOffsetMm=2;
    if (compact && chrome.geometry.effectiveFooterMode==="compact" &&
        !chrome.chromeContent.footerText && !chrome.chromeContent.footerTitle) {
      cv.page.margins.bottom=plainCv.mainText.bottom;
      cv.page.footerDistanceMm=0;
      cv.footer=[]; cv.firstFooter=[];
    }
    if (!compact && plainCv.bodyScale===1 && plainCv.sectionGap==null &&
        plainCv.photo.src && (plainCv.photo.position==="left"||mirroredClassicContact&&plainCv.photo.position==="right") && plainCv.briefContactRows.length===0 &&
        plainCv.briefPersonalRows.length===1 && plainCv.personalInfoAligned) {
      const person=cv.blocks.find(b=>b.id==="cv.section.person");
      const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
      if (grid?.kind==="table" && grid.rows.length===1 && !grid.position) {
        for (const row of walkBlocks([grid])) if (row.kind==="paragraph") row.beforeMm+=1.75;
        grid.afterMm+=mirroredClassicContact?3.4:4.4;
      }
    }
  }
  // The first line of Warm 2's centered hero is regular-weight text;
  // only the occupation on the second line is bold in the browser.
  if(source.cover.template==="warm2" && coverMetrics?.blocks.beruf?.lines===2) {
    const title=source.cover.blocks.find(b=>b.id==="beruf");
    const frame=model.cover.blocks.find(b=>b.id==="cover.profession.frame");
    if(title?.kind==="text" && title.lines.length===2 && typeof title.lines[0]==="string" &&
        !hasUserStyle(title,"weight") && !hasUserStyle(title,"tracking") &&
        frame?.kind==="paragraph-frame" && frame.paragraphs.length===1) {
      const run=frame.paragraphs[0].runs[0];
      if(run?.text===title.lines[0] && frame.paragraphs[0].align==="center")
        run.style={...run.style,bold:title.style.weight>=600,trackingPt:title.style.tracking*run.style.sizePt};
    }
  }
  // Stock compact Classic profiles share a left portrait and a browser
  // contact grid. Their former contact masthead reserves must not survive
  // in the compact native story. Keep the continuation in ordinary Word flow.
  if (plainCv && ["warm2","serioes","human","aurora","freundlich","orbit","sonne"].includes(plainCv.template) &&
      plainCv.chromePages[0].geometry.effectiveHeaderMode==="compact" &&
      plainCv.chromePages[1].geometry.effectiveHeaderMode==="compact" &&
      ["compact","none"].includes(plainCv.chromePages[0].geometry.effectiveFooterMode) &&
      plainCv.mainText.topMm>=plainCv.continuationGeometry.mainText.topMm &&
      !plainCv.chromePages[0].chrome.headerDifferentFirstPage && !plainCv.chromePages[0].chrome.borderEnabled &&
      !plainCv.chromePages[0].chromeContent.headerTitle && !plainCv.chromePages[0].chromeContent.headerText &&
      !plainCv.chromePages[0].chromeContent.footerTitle && !plainCv.chromePages[0].chromeContent.footerText &&
      !source.settings.margins?.cv && source.settings.cvContinuationTopMarginMm===undefined &&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) && !Object.keys(source.cv.elementStyles??{}).length) {
    const opening=plainCv.chromePages[0];
    const frame=plainCv.template==="warm2" ? cv.headerShapes?.filter(shape=>shape.id.startsWith("cv.artwork.motif.") && shape.heightMm>250) : undefined;
    matchNativePlainStationeryPaint(cv,{...opening,paper:plainCv.palette.paper,humanMotifs:plainCv.humanMotifs},true);
    if(frame?.length) cv.headerShapes?.push(...frame.map(shape=>({...shape,paintLayer:2})));
    cv.page.margins.bottom=plainCv.mainText.bottom;
    cv.page.footerDistanceMm=0;
    applyFlowPageTops(cv,{firstMm:plainCv.mainText.topMm,continuationMm:plainCv.continuationGeometry.mainText.topMm});
    const photo=cv.blocks.find(b=>b.id==="cv.person.photo");
    const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
    const name=cv.blocks.find(b=>b.id==="cv.person.name");
    const person=cv.blocks.find(b=>b.id==="cv.section.person");
    const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
    const pairs=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
    const ctx=document.createElement("canvas").getContext("2d");
    if (plainCv.bodyScale===1 && plainCv.headingScale===1 && plainCv.sectionGap==null &&
        source.cv.design.font==="sans" && !plainCv.rubric.pill && !plainCv.rubric.horizontalOverride &&
        !plainCv.rubric.contentIndentOverride && !Object.values(plainCv.sectionTitle).some(v=>v!=null) &&
        !source.cv.design.useElements && plainCv.personalInfoAligned && plainCv.contactVisible &&
        !source.cv.data.person.untertitel && photo?.kind==="image" && photo.placement==="left" &&
        plainCv.photo.shape==="portrait" && !plainCv.photo.borderWidth && grid?.kind==="table" &&
        grid.widthMm && grid.decoration && !grid.position && ctx && pairs.length===grid.rows.length &&
        pairs.every(([l,r])=>l && r && l.length<40 && r.length<60 && !/[\r\n\t]/.test(l+r))) {
      photo.widthMm=plainCv.photo.width;photo.gapMm=plainCv.photo.gapMm;photo.verticalWrapGapMm=.6;
      const faceDensity=["aurora","orbit"].includes(plainCv.template)?.995:.9;
      if(title?.kind==="paragraph" && !Object.values(plainCv.docTitleStyle??{}).some(v=>v!=null) &&
          plainCv.titleSizePx===CV_DOC_TITLE_DEFAULTS.fontSizePx && plainCv.titleGapPx===CV_DOC_TITLE_DEFAULTS.marginBottomPx) {
        const size=plainCv.titleSizePx*.75*faceDensity;
        const oldSize=title.runs[0]?.style.sizePt??size;
        // Keep the measured native paragraph advance while matching the
        // source title's grey uppercase role and tracking.
        for(const run of title.runs)run.style={...run.style,sizePt:size,color:"777777",allCaps:true,trackingPt:size*.16};
        title.lineHeight=(title.lineHeight??1)*oldSize/size;
      }
      if(name?.kind==="paragraph" && !Object.keys(plainCv.nameStyle??{}).length) {
        for(const run of name.runs)run.style={...run.style,sizePt:plainCv.namePt*faceDensity,color:nativeHex(plainCv.palette.ink,"111111"),trackingPt:-.02*plainCv.namePt*faceDensity};
        name.lineHeight=1.02;name.afterMm=plainCv.template==="aurora"?.2:plainCv.template==="human"?.05:plainCv.template==="warm2"?.65:plainCv.template==="orbit"?1.2:plainCv.template==="sonne"?2.1:1.7;
      }
      ctx.font="10.476pt "+plainCv.font;
      const track=Math.max(...pairs.map(([left])=>ctx.measureText(left).width*25.4/96))+
        (["freundlich","sonne"].includes(plainCv.template)?.95:2.25);
      if(track>12 && track<grid.widthMm*.5) {
        grid.columnWidthsMm=[track,null];grid.decoration.paddingXMm=0;
        grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm;
      }
      for(const row of walkBlocks([grid]))if(row.kind==="paragraph"){
        row.beforeMm=0;row.afterMm=0;row.lineHeight=1.15;
      }
      grid.afterMm=plainCv.template==="serioes"?3.5:["freundlich","sonne"].includes(plainCv.template)?1.1:plainCv.template==="human"?0:.55;
      for(const section of cv.blocks) {
        if(section.kind!=="section"||section===person)continue;
        for(const row of walkBlocks([section])) {
          if(row.kind==="table" && !row.position && row.rows.length===1 && row.columnWidthsMm?.[1]===null &&
             (row.id.endsWith(".dateRail")||row.id.endsWith(".languageRow"))) {
            const rail=row.id.endsWith(".languageRow")?citrusLanguageRailMm:citrusDateRailMm;
            row.columnWidthsMm=[rail.label,null];
            for(const p of row.rows[0].cells[1]??[])if(p.kind==="paragraph")p.indentMm=rail.gap;
            if(row.id.endsWith(".dateRail") && row.rows[0].cells[1]?.length<=4 &&
                row.rows[0].cells.flat().every(p=>p.kind==="paragraph" && p.runs.every(r=>r.style.sizePt<=14) &&
                  p.runs.map(r=>r.text).join("").length<=450 && p.runs.map(r=>r.text).join("").split(/\r?\n/).length<=8))
              row.rows[0].keepTogether=true;
          }
          if(row.kind!=="paragraph"||row.position||row.exactLineHeightPt||row.minimumLineHeightPt)continue;
          if(row.role==="heading"){
            const size=["freundlich","sonne"].includes(plainCv.template)?9.45:11.016;
            for(const run of row.runs)run.style={...run.style,sizePt:size,color:nativeHex(plainCv.palette.accent,"1F2937"),allCaps:plainCv.headingStyle.uppercase,trackingPt:plainCv.template==="freundlich"?0:plainCv.template==="orbit"?.045*size:plainCv.headingStyle.trackingEm*size};
            row.lineHeight=1.02;
            row.beforeMm=["cv.section.hobbys","cv.section.staerken","cv.section.referenzen"].includes(section.id)?
              (["serioes","freundlich","sonne"].includes(plainCv.template)?1.05:.65):1.1;
            row.afterMm=.45;delete row.bottomRule;delete row.ruleColor;delete row.measuredInlineRule;
          }else{
            const dated=["cv.section.schule","cv.section.erfahrung"].includes(section.id);
            row.lineHeight=dated?(plainCv.template==="serioes"?1.095:1.08):
              ["cv.section.hobbys","cv.section.staerken"].includes(section.id)?1.12:1.08;
            row.afterMm=Math.min(.35,row.afterMm);
            if(row.id.endsWith(".date"))for(const run of row.runs)run.style={...run.style,italic:false,color:nativeHex(plainCv.palette.muted,"5D5D5D")};
          }
        }
      }
      briefRubricRules=addClassicRubricRules(cv,plainCv)||briefRubricRules;
    }
  }
  // Compact variants use the same editable flow as their browser header:
  // reserve a measured contact column rather than a half-width Word table,
  // and keep the birth date on the regular contact-row baseline.
  if (plainCv && ["welle","klassisch","prism","verlauf2","verlauf3","horizon","diagonal","violetPulse","edelDark"].includes(plainCv.template) &&
      plainCv.chromePages[0].geometry.effectiveHeaderMode==="compact" &&
      plainCv.chromePages[1].geometry.effectiveHeaderMode==="compact" &&
      ["compact","none"].includes(plainCv.chromePages[0].geometry.effectiveFooterMode) &&
      !plainCv.chromePages[0].chromeContent.headerTitle && !plainCv.chromePages[0].chromeContent.headerText &&
      !plainCv.chromePages[0].chromeContent.footerTitle && !plainCv.chromePages[0].chromeContent.footerText &&
      normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto" &&
      !plainCv.chromePages[0].chrome.headerDifferentFirstPage && !plainCv.chromePages[0].chrome.borderEnabled &&
      !source.settings.margins?.cv && source.settings.cvContinuationTopMarginMm===undefined &&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) && !Object.keys(source.cv.elementStyles??{}).length &&
      plainCv.bodyScale===1 && plainCv.headingScale===1 && plainCv.sectionGap==null &&
      !plainCv.rubric.pill && !plainCv.rubric.horizontalOverride && !plainCv.rubric.contentIndentOverride &&
      !Object.values(plainCv.sectionTitle).some(v=>v!=null) && !source.cv.design.useElements &&
      !Object.values(plainCv.docTitleStyle).some(v=>v!=null) && !Object.keys(plainCv.nameStyle??{}).length &&
      plainCv.titleSizePx===CV_DOC_TITLE_DEFAULTS.fontSizePx && plainCv.titleGapPx===CV_DOC_TITLE_DEFAULTS.marginBottomPx &&
      plainCv.personalInfoAligned && plainCv.contactVisible && !source.cv.data.person.untertitel &&
      Array.from([source.cv.data.person.vorname,source.cv.data.person.nachname].filter(Boolean).join(" ")).length<=27) {
    const t=plainCv.template;
    const serif=["welle","klassisch","edelDark"].includes(t);
    const small=["welle","klassisch","prism"].includes(t);
    const gradient=["verlauf2","verlauf3"].includes(t);
    const photo=cv.blocks.find(b=>b.id==="cv.person.photo");
    const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
    const name=cv.blocks.find(b=>b.id==="cv.person.name");
    const person=cv.blocks.find(b=>b.id==="cv.section.person");
    const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
    const pairs=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
    const ctx=document.createElement("canvas").getContext("2d");
    if (photo?.kind==="image" && photo.placement==="left" && plainCv.photo.shape==="portrait" &&
        !plainCv.photo.borderWidth && grid?.kind==="table" && grid.widthMm && grid.decoration && !grid.position &&
        ctx && pairs.length===grid.rows.length && pairs.every(([l,r])=>l && r && l.length<40 && r.length<60 && !/[\r\n\t]/.test(l+r)) &&
        ((serif && source.cv.design.font==="times") || (!serif && source.cv.design.font==="sans"))) {
      photo.widthMm=plainCv.photo.width;photo.gapMm=plainCv.photo.gapMm;photo.verticalWrapGapMm=0;
      if(t==="welle" || t==="prism" || t==="horizon"){
        cv.page.margins.bottom=plainCv.mainText.bottom;cv.page.footerDistanceMm=0;
        if(plainCv.mainText.topMm>=plainCv.continuationGeometry.mainText.topMm)
          applyFlowPageTops(cv,{firstMm:plainCv.mainText.topMm,continuationMm:plainCv.continuationGeometry.mainText.topMm});
      }
      const contactPt=t==="edelDark"?11.04:small?10.476:10.5;
      ctx.font=contactPt+"pt "+plainCv.font;
      const gap=t==="welle"||t==="klassisch"?1:gradient?4.9:t==="horizon"?5.05:t==="diagonal"?6:t==="violetPulse"?5.2:t==="edelDark"?3.4:2.25;
      const track=Math.max(...pairs.map(([l])=>ctx.measureText(l).width*25.4/96))+gap;
      if(track>12&&track<grid.widthMm*.5){grid.columnWidthsMm=[track,null];grid.indentMm=plainCv.photo.width+plainCv.photo.gapMm;grid.decoration.paddingXMm=0;}
      // Keep each contact row at the source pitch; no birth-date-only gap.
      for(const row of walkBlocks([grid]))if(row.kind==="paragraph"){
        row.beforeMm=0;
        row.afterMm=0;
        row.lineHeight=1.15;
        for(const run of row.runs)run.style={...run.style,sizePt:contactPt};
      }
      if(title?.kind==="paragraph" && (t==="welle"||t==="klassisch"||gradient||t==="edelDark")){
        title.afterMm=Math.max(0,title.afterMm-(t==="welle"?1.1:t==="klassisch"?2.1:gradient?1.7:2.1));
      }
      if(name?.kind==="paragraph"){
        if(t==="klassisch"){
          const size=plainCv.namePt*.9;
          for(const run of name.runs)run.style={...run.style,sizePt:size,trackingPt:-.02*size};
          name.lineHeight=1.02;
          name.afterMm=1.5;
        }else if(t==="welle")name.afterMm=Math.max(0,name.afterMm-1);
        else if(gradient)name.afterMm+=1.5;
        else if(t==="diagonal"||t==="violetPulse"||t==="horizon")name.afterMm+=t==="horizon"?1:2.4;
        else if(t==="edelDark")name.afterMm+=2;
      }
      grid.afterMm=t==="welle"?0:t==="klassisch"?0:t==="prism"?0:gradient?.5:t==="edelDark"?0:1.1;
      for(const section of cv.blocks){
        if(section.kind!=="section"||section===person)continue;
        const first=section.id.startsWith("cv.section.custom:");
        const dated=["cv.section.schule","cv.section.erfahrung"].includes(section.id);
        const heading=section.heading;
        if(heading?.kind==="paragraph"){
          if(first && ["horizon","violetPulse","diagonal","edelDark"].includes(t))heading.beforeMm+=.8;
          if(t==="prism")heading.beforeMm=Math.max(0,heading.beforeMm-(first?.3:.45));
          if(t==="welle"||t==="klassisch")heading.beforeMm=Math.max(0,heading.beforeMm-.45);
          if(gradient)heading.beforeMm=Math.max(0,heading.beforeMm-.12);
          if(t==="horizon" && section.id==="cv.section.schule")heading.beforeMm=Math.max(0,heading.beforeMm-.3);
        }
        for(const row of walkBlocks(section.blocks)){
          if(row.kind==="table" && !row.position && row.rows.length===1 && row.columnWidthsMm?.[1]===null &&
             (row.id.endsWith(".dateRail")||row.id.endsWith(".languageRow"))){
            if(["welle","horizon","violetPulse"].includes(t)){
              const rail=row.id.endsWith(".languageRow")?citrusLanguageRailMm:citrusDateRailMm;
              row.columnWidthsMm=[rail.label,null];
              for(const field of row.rows[0].cells[1]??[])if(field.kind==="paragraph")field.indentMm=rail.gap;
            }
            if(row.id.endsWith(".dateRail") && row.rows[0].cells.flat().every(p=>p.kind==="paragraph" && p.runs.map(r=>r.text).join("").length<=450 && p.runs.every(r=>r.style.sizePt<=14)))row.rows[0].keepTogether=true;
          }
          if(row.kind!=="paragraph"||row.position||row.exactLineHeightPt||row.minimumLineHeightPt)continue;
          if(t==="prism"||t==="welle"||t==="klassisch") {
            if(dated && row.id.endsWith(".title"))row.lineHeight=Math.max(1,row.lineHeight-.14);
            else if(!dated)row.lineHeight=Math.max(1,row.lineHeight-.08);
          }
          if(t==="edelDark" && dated)row.afterMm+=.4;
          if(t==="welle" && dated)row.afterMm+=.34;
          if(t==="welle" && section.id==="cv.section.sprachen")row.afterMm+=.34;
          if(gradient && section.id==="cv.section.sprachen")row.afterMm+=.45;
          if(t==="horizon" && dated)row.afterMm=Math.max(0,row.afterMm-.18);
        }
      }
    }
  }
  // The remaining stock Classic profiles use two distinct header rhythms,
  // but share the authored date track. Avoid touching explicit placements,
  // custom typography or manual margins.
  if (plainCv && ordinaryFlow && (!source.settings.margins?.cv||boundedClassicMargins) &&
      source.settings.cvContinuationTopMarginMm===undefined &&
      normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto" &&
      !plainCv.chromePages[0].chrome.headerDifferentFirstPage &&
      ((!plainCv.chromePages[0].chrome.borderEnabled&&!plainCv.chromePages[0].chromeContent.headerTitle&&!plainCv.chromePages[0].chromeContent.headerText)||
        (plainCv.template==="serioes"&&footerWitness?.headers?.cv?.some(h=>h?.measured))) &&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles??{}).length && !source.cv.design.useElements &&
      plainCv.bodyScale===1 && plainCv.headingScale===1 && plainCv.sectionGap==null &&
      !plainCv.rubric.pill && !plainCv.rubric.horizontalOverride && !plainCv.rubric.contentIndentOverride &&
      !Object.values(plainCv.sectionTitle).some(v=>v!=null) &&
      !Object.values(plainCv.docTitleStyle).some(v=>v!=null) && !Object.keys(plainCv.nameStyle??{}).length &&
      plainCv.titleSizePx===CV_DOC_TITLE_DEFAULTS.fontSizePx && plainCv.titleGapPx===CV_DOC_TITLE_DEFAULTS.marginBottomPx &&
      plainCv.personalInfoAligned && plainCv.contactVisible && !source.cv.data.person.untertitel &&
      Array.from([source.cv.data.person.vorname,source.cv.data.person.nachname].filter(Boolean).join(" ")).length<=27) {
    const t=plainCv.template;
    const compact=plainCv.chromePages[0].geometry.effectiveHeaderMode==="compact";
    const contact=plainCv.chromePages[0].geometry.effectiveHeaderMode==="contact";
    if (compact && ["edge","gallery"].includes(t) &&
        plainCv.chromePages[1].geometry.effectiveHeaderMode==="compact" &&
        plainCv.mainText.topMm===plainCv.continuationGeometry.mainText.topMm &&
        plainCv.mainText.topMm<=21 && plainCv.chromePages[0].headerHeight<=8) {
      // Both pages use the original 20 mm opening instead of the old
      // contact reserve. Keep Word's editable flow aligned to the browser.
      applyFlowPageTops(cv,{firstMm:plainCv.mainText.topMm-2.2,continuationMm:plainCv.mainText.topMm-2.2});
    }
    const photo=cv.blocks.find(b=>b.id==="cv.person.photo");
    const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
    const name=cv.blocks.find(b=>b.id==="cv.person.name");
    const person=cv.blocks.find(b=>b.id==="cv.section.person");
    const grid=person?.kind==="section" && person.blocks.find(b=>b.id==="cv.person.contact");
    const pairs=[...plainCv.briefContactRows,...plainCv.briefPersonalRows];
    const mirroredShortGrid=mirroredClassicContact&&["cove","ribbon","sunrise","horizon","human","orbit","warm2","violetPulse","serioes"].includes(t)&&photo?.kind==="image"&&photo.placement==="right";
    const shortGrid=photo?.kind==="image" && (photo.placement==="left"||mirroredShortGrid) && plainCv.photo.shape==="portrait" && (!plainCv.photo.borderWidth||mirroredShortGrid) &&
      grid?.kind==="table" && grid.decoration && !grid.position && pairs.length===grid.rows.length &&
      pairs.every(([l,r])=>l && r && l.length<40 && r.length<60 && !/[\r\n\t]/.test(l+r));
    if(shortGrid && (compact||contact)) {
      if(compact && ["edge","gallery","monoLuxe","studio2","studio3"].includes(t)) {
        // A short experience entry must not leave its description alone on
        // the next page. Very long entries remain free to flow in Word.
        for(const row of walkBlocks(cv.blocks))if(row.kind==="table" && row.id.endsWith(".dateRail") && !row.position &&
          row.rows.length===1 && row.rows[0].cells.flat().every(p=>p.kind==="paragraph" &&
            p.runs.every(r=>r.style.sizePt<=14) && p.runs.map(r=>r.text).join("").length<=450))
          row.rows[0].keepTogether=true;
      }
      // Browser and Word use the same physical date column instead of
      // retaining the older 27+5 mm offset on the affected profiles.
      if((compact && ["cove","ribbon","sunrise"].includes(t)) ||
          (contact && ["cove","ribbon","sunrise","horizon","human","orbit","warm2","violetPulse","serioes"].includes(t))) {
        for(const row of walkBlocks(cv.blocks))if(row.kind==="table" && row.id.endsWith(".dateRail") && !row.position &&
          row.rows.length===1 && row.columnWidthsMm?.[1]===null){
          row.columnWidthsMm=[citrusDateRailMm.label,null];
          for(const field of row.rows[0].cells[1]??[])if(field.kind==="paragraph")field.indentMm=citrusDateRailMm.gap;
          if(row.rows[0].cells.flat().every(p=>p.kind==="paragraph" && p.runs.every(r=>r.style.sizePt<=14) &&
              p.runs.map(r=>r.text).join("").length<=450))row.rows[0].keepTogether=true;
        }
      }
      if(compact && ["edel","pastell"].includes(t) && source.cv.design.font==="times" && title?.kind==="paragraph")
        title.afterMm=Math.max(0,title.afterMm-1.6);
      if(compact && ["monoLuxe","glow","sunrise","blockig","colorful","gallery","edge"].includes(t) &&
         name?.kind==="paragraph" && (source.cv.design.font==="sans" || (t==="monoLuxe" && source.cv.design.font==="times"))) {
        const lift=t==="edge"?.6:0;
        if(lift && title?.kind==="paragraph")title.afterMm+=lift;
        name.afterMm+=t==="blockig"?2.7:t==="colorful"||t==="glow"?1.65:t==="gallery"?1.25:t==="edge"?.75:t==="sunrise"?2:1.5;
        for(const row of walkBlocks([grid]))if(row.kind==="paragraph"){
          if(t!=="sunrise")row.beforeMm=0;
          if(["monoLuxe","blockig","glow"].includes(t))row.afterMm=Math.max(0,row.afterMm-.5);
          if(t==="sunrise" && row.beforeMm>0) row.beforeMm=0;
        }
        const ctx=document.createElement("canvas").getContext("2d");
        if(ctx && grid.widthMm && ["monoLuxe","glow"].includes(t)){
          ctx.font="10.476pt "+plainCv.font;
          grid.columnWidthsMm=[Math.max(...pairs.map(([l])=>ctx.measureText(l).width*25.4/96))+(t==="glow"?4.8:5.04),null];
          grid.decoration.paddingXMm=0;
        }
        if(t==="blockig")grid.afterMm=Math.max(0,(grid.afterMm??0)-.7);
        if(t==="glow"){
          grid.afterMm=(grid.afterMm??0)+2.3;
          for(const row of walkBlocks(cv.blocks))if(row.kind==="paragraph"&&row.id.startsWith("cv.entry.sprachen:"))row.afterMm+=.3;
        }
        if(t==="monoLuxe"||t==="gallery")for(const section of cv.blocks){
          if(section.kind!=="section")continue;
          if(section.heading && section.id==="cv.section.schule")section.heading.beforeMm=Math.max(0,section.heading.beforeMm-.45);
          for(const row of walkBlocks(section.blocks))if(row.kind==="paragraph" && /cv\.entry\.(schule|erfahrung):.*\.title$/.test(row.id))
            row.lineHeight=Math.max(1,row.lineHeight-.05);
        }
      }
      if(compact && ["ribbon","cove"].includes(t) && source.cv.design.font==="sans"){
        for(const row of walkBlocks([grid]))if(row.kind==="paragraph")row.beforeMm=0;
        photo.verticalWrapGapMm=0;
        for(const section of cv.blocks)if(section.kind==="section"&&section.id==="cv.section.schule"&&section.heading)
          section.heading.beforeMm=Math.max(0,section.heading.beforeMm-.4);
      }
      if(contact && ["orbit","warm2","violetPulse"].includes(t)){
        photo.verticalWrapGapMm=0;
        if(t==="violetPulse")grid.afterMm=(grid.afterMm??0)+.9;
      }
      if(contact && t==="human")grid.afterMm=Math.max(0,(grid.afterMm??0)-1.0);
      if((compact && ["cove","ribbon","monoLuxe","glow"].includes(t)) || (contact && t==="human"))
        for(const section of cv.blocks)if(section.kind==="section"&&section.heading&&section.id==="cv.section.sprachen")
          section.heading.beforeMm+=contact?1.4:t==="glow"?.6:.8;
      if(t==="sunrise")for(const section of cv.blocks)if(section.kind==="section"&&["cv.section.schule","cv.section.erfahrung"].includes(section.id))
        for(const row of walkBlocks(section.blocks))if(row.kind==="paragraph"&&!row.id.endsWith(".date"))
          row.afterMm=Math.max(0,row.afterMm-(compact?.13:.065));
      if(contact && t==="orbit"){
        grid.afterMm=(grid.afterMm??0)+1.15;
        const school=cv.blocks.find(b=>b.id==="cv.section.schule");
        if(school?.kind==="section"&&school.heading)school.heading.beforeMm=Math.max(0,school.heading.beforeMm-1.2);
      }
      if(contact && t==="monoLuxe" && source.cv.design.font==="sans"){
        for(const section of cv.blocks)if(section.kind==="section"){
          if(section.heading && ["cv.section.schule","cv.section.erfahrung"].includes(section.id))section.heading.beforeMm=Math.max(0,section.heading.beforeMm-.3);
          if(section.heading && section.id==="cv.section.sprachen")section.heading.beforeMm=Math.max(0,section.heading.beforeMm-.35);
        }
      }
      if(contact && t==="serioes")for(const section of cv.blocks)if(section.kind==="section"){
        if(section.heading && ["cv.section.hobbys","cv.section.staerken","cv.section.referenzen"].includes(section.id))
          section.heading.beforeMm=Math.max(0,section.heading.beforeMm-.45);
        for(const row of walkBlocks(section.blocks))if(row.kind==="paragraph" && row.id.startsWith("cv.entry.staerken:"))
          row.afterMm=Math.max(0,row.afterMm-.32);
      }
      if(contact && ["horizon","sunrise"].includes(t))for(const section of cv.blocks)if(section.kind==="section"&&section.heading&&section.id==="cv.section.sprachen")
        section.heading.beforeMm=Math.max(0,section.heading.beforeMm-.8);
      if((compact && t==="ledger") || (contact && ["edge","gallery"].includes(t))){
        photo.verticalWrapGapMm=0;grid.afterMm=(grid.afterMm??0)+(compact?.8:1.25);
      }
    }
    if(contact && ["monoLuxe","studio"].includes(t) && cv.header.length===3 &&
        cv.header.every(r=>r.runs.every(run=>run.style.sizePt===14)))cv.page.headerDistanceMm+=t==="monoLuxe"?1.0:.55;
    if(compact && t==="klassisch" && title?.kind==="paragraph")title.afterMm=Math.max(0,title.afterMm-.2);
    for(const section of cv.blocks){
      if(section.kind!=="section"||!section.heading)continue;
      const heading=section.heading;
      if(contact && ["citrus","ledger","forestFlow","monoLuxe"].includes(t) &&
         ["cv.section.schule","cv.section.erfahrung"].includes(section.id))
        heading.afterMm=Math.max(0,heading.afterMm-.28);
      if(contact && ["prism","terracotta","orbit"].includes(t) && ["cv.section.hobbys","cv.section.staerken","cv.section.referenzen"].includes(section.id))
        heading.afterMm=Math.max(0,heading.afterMm-.32);
      // Match the remaining stock contact-mode rhythm without moving
      // the header itself or changing custom section styles.
      // The native serif contact-mode practice heading starts slightly
      // below its authored rhythm. Trim only its stock leading gap;
      // custom headings, compact stationery and other templates are untouched.
      if(contact && t==="monoLuxe" && source.cv.design.font==="times" && section.id==="cv.section.erfahrung")
        heading.beforeMm=Math.max(0,heading.beforeMm-.45);
      if(contact && t==="monoLuxe" && section.id==="cv.section.schule") {
        const prior=cv.blocks[cv.blocks.indexOf(section)-1];
        if(heading.beforeMm>=.42)heading.beforeMm-=.42;
        else if(prior?.kind==="section" && prior.id==="cv.section.custom:familie"){
          const tail=[...walkBlocks(prior.blocks)].reverse().find(b=>b.kind==="paragraph");
          if(tail?.kind==="paragraph" && tail.afterMm>=.42)tail.afterMm-=.42;
        }
      }
      if(contact && t==="prism" && section.id==="cv.section.hobbys")
        heading.beforeMm=Math.max(0,heading.beforeMm-.5);
      if(contact && t==="orbit" && section.id==="cv.section.referenzen")
        heading.beforeMm=Math.max(0,heading.beforeMm-.36);
      if(contact && t==="forestFlow" && section.id==="cv.section.referenzen")
        heading.beforeMm+=.48;
      if(t==="terracotta"&&section.id==="cv.section.referenzen")heading.beforeMm=Math.max(0,heading.beforeMm-.55);
      if(compact&&t==="neon"&&section.id==="cv.section.hobbys")heading.beforeMm+=.5;
      if(contact&&t==="neon"&&section.id==="cv.section.erfahrung")heading.beforeMm=Math.max(0,heading.beforeMm-.5);
      if(contact&&["verlauf2","verlauf3"].includes(t)&&section.id==="cv.section.sprachen")
        for(const row of walkBlocks(section.blocks))if(row.kind==="paragraph")row.afterMm+=.16;
    }
  }
  // Modern's full-width contact band is deliberately five stacked rows,
  // unlike the grouped three-row headers. Keep its editable lines inside
  // the 32mm band and use the actual browser rail inset for the CV.
  const modernHeader=(part:DocumentPart,chrome:NonNullable<typeof letter>["chrome"],content:NonNullable<typeof letter>["chromeContent"],left:number,ink:string,headerColor:string,footerColor:string,footerHeight:number)=>{
    if(chrome.headerMode!=="contact" || chrome.headerHeightMm!==32 || chrome.headerFontSizePt!==14 ||
       chrome.headerDifferentFirstPage || chrome.headerTextLayout!=="stacked" || chrome.headerContentOffsetYMm ||
       chrome.headerFontOverride || content.headerTitle || content.headerText) return;
    const stories=[part.header,part.firstHeader??part.header];
    if(!stories.every(rows=>rows.length===5 && rows.every((row,i)=>row.id.replace(/\.first$/,"")===part.id+".header."+["name","address","place","phone","email"][i] &&
        row.runs.length===1 && row.runs[0].style.sizePt===14 && row.runs[0].text.length<52 && !/[\r\n\t]/.test(row.runs[0].text))))return;
    groupNativeContactRows(part,{chrome,chromeContent:content,headerHeight:32},left);
    // Native Modern sidebar/letter omitted the paint surfaces entirely.
    // Keep the existing body artwork and add only the authored chrome.
    const band=(id:string,yMm:number,heightMm:number,color:string,end?:string|null):DecorativeShape=>({
      kind:"decorative-shape",id:part.id+".standalone.modern."+id,semanticText:false,shape:"rect",
      xMm:0,yMm,widthMm:part.page.widthMm,heightMm,paintLayer:10,radiusMm:0,opacity:1,
      fill:{color:nativeHex(color,"1F2937"),...(end?{endColor:nativeHex(end,"1F2937"),angleDeg:90}:{})},
      stroke:{color:"000000",widthMm:0}
    });
    if(!part.headerShapes?.some(shape=>shape.id==="cv.standalone.modern.sidebar"))part.headerShapes=[...(part.headerShapes??[]),band("contact-band",0,32,headerColor,chrome.headerGradientColor),
      ...(chrome.footerMode==="compact"&&footerHeight>0?[band("footer",part.page.heightMm-footerHeight,footerHeight,footerColor,chrome.footerGradientColor)]:[])];
    for(const art of part.artwork)art.paintLayer=0;
    if(chrome.footerMode==="compact"&&!content.footerText&&!content.footerTitle){part.footer=[];if(part.firstFooter)part.firstFooter=[];}
    part.paintOrder="layer";part.pagePaintComposition="single-asset";
    for(const rows of new Set(stories))for(const row of rows){
      for(const run of row.runs)run.style={...run.style,color:nativeHex(ink,"FFFFFF")};
    }
  };
  // Custom text margins do not remove the physical full-width chrome.
  // Preserve its paint even when the native role/float flow owns the margins.
  if(source.letter.design.template==="modern" && letter && (!source.settings.margins?.letter||ordinaryContactLetter) &&
     !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("letter.header.")))
    modernHeader(model.letter,letter.chrome,letter.chromeContent,letter.geometry.content.left,letter.headerInk,letter.header,letter.footer,letter.geometry.footer.height);
  if(modernPlainFlow && letter) {
    const part=model.letter;
    // The Web float occupies its margin-box from the body opening. A Word
    // floating photo ordinarily wraps only around the visible rectangle.
    // Use an explicit top wrap distance; the image remains a native picture.
    if(letter.images.length===1) {
      const input=letter.images[0],box=input.box;
      const picture=part.blocks.find(b=>b.kind==="image" && b.id==="letter.image:"+input.id);
      if(picture?.kind==="image" && ["left","right"].includes(box.placement) &&
          picture.placement===box.placement && box.topMm>0 && box.widthMm+6<letter.geometry.content.width) {
        picture.letterWrapTopMm=box.topMm;
        picture.gapMm=3;
        if(box.placement==="right")picture.rightInsetMm=3;
        else picture.leftInsetMm=3;
      }
    }
    const customBody=!!source.letter.design.bodyFontSizePt || !!source.letter.data.images?.length;
    const contact=letter.geometry.effectiveHeaderMode==="contact";
    if(customBody && contact && !letter.chrome.headerDifferentFirstPage &&
       !letter.chrome.headerContentOffsetYMm && !letter.chrome.letterRecipientOffsetYMm &&
       !letter.chromeContent.headerTitle && !letter.chromeContent.headerText) {
      const top=letter.geometry.content.top;
      const width=letter.geometry.content.width;
      const headerReserve=part.page.headerDistanceMm+Math.max(...[part.header,part.firstHeader??[]].map(rows=>chromeTextHeight(rows,width,1.3)));
      if(headerReserve+2<=top) {
        applyFlowPageTops(part,{firstMm:top,continuationMm:top});
        part.page.margins.left=letter.geometry.content.left;part.page.margins.right=letter.geometry.content.right;
        part.page.margins.bottom=letter.geometry.content.bottom;
        if(![...part.footer,...part.firstFooter??[]].some(p=>p.runs.some(r=>r.text.trim())))part.page.footerDistanceMm=0;
        part.blocks=part.blocks.filter(b=>b.id!=="letter.recipient.gap");
        const recipients=walkBlocks(part.blocks).filter((p):p is Paragraph=>p.kind==="paragraph"&&p.id.startsWith("letter.recipient."));
        const defaultRecipient=!source.letter.design.recipientTypography && recipients.every(p=>p.runs.every(r=>r.text.length<52&&!/[\r\n\t]/.test(r.text)));
        for(const p of walkBlocks(part.blocks)) {
          if(p.kind!=="paragraph")continue;
          if(p.id.startsWith("letter.recipient.")) {
            p.beforeMm=0;p.afterMm=0;p.lineHeight=1.45;
            if(defaultRecipient) {for(const r of p.runs)r.style.sizePt=10;p.minimumLineHeightPt=14.5;}
          } else if(p.id==="letter.date") {
            p.beforeMm=4;p.afterMm=7;p.lineHeight=1.45;
            const size=source.letter.design.dateFontSizePt??9.5;
            for(const r of p.runs) {r.style.sizePt=size;r.style.color=nativeHex(letter.palette.muted,"666666");}
            p.minimumLineHeightPt=size*1.45;
          } else if(p.id==="letter.subject") {
            p.beforeMm=0;p.afterMm=7.2;p.lineHeight=1.25;
            if(!source.letter.design.subjectTypography){for(const r of p.runs)r.style.sizePt=12;p.minimumLineHeightPt=15;}
          }
        }
        // The recipient region is a growable 24mm minimum in the Web.
        if(defaultRecipient && recipients.length)
          // Word collapses adjacent paragraph spacing; combine the recipient
          // minimum-block remainder with the separate CSS date gap.
          recipients.at(-1)!.afterMm=4+Math.max(0,24-recipients.length*14.5*25.4/72);
      }
    }
  }
  if(source.cv.design.template==="modern" && alignNativeCv && authored &&
      authored.chromePages[0].geometry.effectiveHeaderMode==="contact" &&
      !source.settings.margins?.cv && ((authored.bodyScale===1 && authored.headingScale===1)||(authored.bodyScale<1 && authored.headingScale<=1 && authored.titleScale<=1)) && authored.sectionGap==null &&
      !authored.nameStyle?.fontSizePt) {
    const opening=authored.chromePages[0];
    modernHeader(cv,opening.chrome,opening.chromeContent,opening.geometry.content.left,opening.headerInk,opening.header,opening.footer,opening.geometry.footer.height);
    const table=cv.blocks.find(b=>b.kind==="table"&&b.id==="cv.sidebar");
    if(table?.kind==="table"){
      const idx=cv.layout.side==="right"?2:0;
      for(const row of walkBlocks(table.rows[0].cells[idx]))if(row.kind==="paragraph"){
        if(row.id==="cv.section.hobbys.heading") {
          const run=row.runs.length===1?row.runs[0]:undefined;
          const upgraded=cv.headerShapes?.some(shape=>shape.id==="cv.standalone.modern.sidebar");
          const ctx=run&&upgraded?document.createElement("canvas").getContext("2d"):null;
          if(ctx && run)ctx.font=`bold ${run.style.sizePt}pt "${run.style.font}"`;
          const wraps=ctx&&run&&(ctx.measureText(run.text.toUpperCase()).width*25.4/96+
            (run.style.trackingPt??0)*run.text.length*25.4/72)>authored.geometry.sideText.widthMm;
          if(!wraps)row.afterMm+=2.7;
        }
        if(row.id.startsWith("cv.entry.hobbys:"))row.afterMm+=.38;
      }
      for(const row of walkBlocks(table.rows[0].cells[2-idx]))if(row.kind==="paragraph"){
        if(row.id==="cv.person.name")row.afterMm=Math.max(0,row.afterMm-.9);
        if(row.role==="heading")row.afterMm=Math.max(0,row.afterMm-.35);
        if(/^cv\.entry\.(schule|erfahrung):/.test(row.id) && !row.id.endsWith(".date")) {
          // The unscaled stock contact rhythm needs the full 3% adjustment.
          // Already-reduced page-fit typography has less native overhead;
          // applying the stock correction again accumulated negative drift.
          const compactScale=authored.bodyScale<1;
          row.afterMm=Math.max(0,row.afterMm-(compactScale ? .05 : .13));
          if(row.minimumLineHeightPt)row.minimumLineHeightPt*=compactScale ? .99 : .97;
          row.lineHeight*=compactScale ? .99 : .97;
        }
      }
    }
  }
  if(source.cover.template==="ribbon" && coverMetrics) {
    const title=source.cover.blocks.find(b=>b.id==="beruf");
    const frame=model.cover.blocks.find(b=>b.id==="cover.profession.frame");
    const visual=modernAuthoredCover(project.cover)?.blocks.find(b=>b.id==="beruf");
    if(title?.kind==="text" && visual?.kind==="text" && frame?.kind==="paragraph-frame" &&
       !["x","w","align","size","font","tracking","weight"].some(k=>hasUserStyle(title,k as "x")) &&
       frame.paragraphs.length===1 && frame.paragraphs[0].runs.length===2 && visual.lines[0]?.length===1 &&
       frame.paragraphs[0].align==="center"){
      const run=frame.paragraphs[0].runs[0],value=visual.lines[0][0].t,st=visual.style;
      if(run.text===value && !/[\r\n\t]/.test(value)){
        const probe=document.createElement("div");
        Object.assign(probe.style,{position:"absolute",visibility:"hidden",left:"-10000px",
          width:st.w+"mm",fontFamily:st.fontFamily,fontSize:visual.size+"pt",fontWeight:String(st.weight),
          letterSpacing:st.tracking+"em",lineHeight:String(st.lineHeight),textWrap:"balance",whiteSpace:"pre-wrap"});
        probe.textContent=value;document.body.append(probe);
        try {
          const range=document.createRange(),node=probe.firstChild!;
          let y:number|undefined;const breaks:number[]=[];
          for(const match of value.matchAll(/\S+/g)){
            range.setStart(node,match.index!);range.setEnd(node,match.index!+match[0].length);
            const next=range.getBoundingClientRect().y;
            if(y!==undefined&&next>y+1)breaks.push(match.index!);
            y=next;
          }
          if(breaks.length===1)run.text=value.slice(0,breaks[0]).trimEnd()+"\n"+value.slice(breaks[0]);
        }finally{probe.remove();}
      }
    }
  }
  // Citrus has its own Classic path. Leave the contact masthead and
  // body origin intact; tighten the default school rubric lead slightly.
  if (citrusRubricSurface && !citrusMeasured && citrusRubricSurface.chromePages[0].geometry.effectiveHeaderMode==="contact" &&
      !citrusRubricSurface.chromePages[0].chrome.headerDifferentFirstPage &&
      !citrusRubricSurface.rubric.pill && !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."))) {
    const school=cv.blocks.find(b=>b.kind==="section" && b.id==="cv.section.schule");
    if(school?.kind==="section" && school.heading && !school.heading.position)
      school.heading.afterMm=Math.max(0,school.heading.afterMm-.42);
  }
  if(citrusRubricSurface&&!citrusMeasured&&source.cv.design.font==="sans"&&
      !source.settings.margins?.cv&&!source.cv.design.useElements&&
      source.settings.cvSectionGapMm===undefined&&
      normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto"&&
      source.settings.cvContinuationTopMarginMm===undefined&&
      (cvDesign.bodyScale??1)===1&&(cvDesign.headingScale??1)===1&&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv."))&&
      !Object.keys(source.cv.elementStyles??{}).length&&
      !Object.values(citrusRubricSurface.sectionTitle).some(v=>v!=null)&&
      !Object.keys(citrusRubricSurface.nameStyle??{}).length&&
      !citrusRubricSurface.rubric.pill&&!citrusRubricSurface.rubric.horizontalOverride&&
      !citrusRubricSurface.chromePages[0].chrome.headerDifferentFirstPage&&
      cvSectionOrder(data).every(key=>cvSectionLayout(data,key).page===1)&&
      (!contactHeaderWitness?.cvFlow||contactHeaderWitness.cvFlow.length===1)){
    const mode=citrusRubricSurface.chromePages[0].geometry.effectiveHeaderMode;
    const name=cv.blocks.find(b=>b.id==="cv.person.name");
    const person=cv.blocks.find(b=>b.kind==="section"&&b.id==="cv.section.person");
    const details=person?.kind==="section"?person.blocks.find(b=>b.id==="cv.person.details"):undefined;
    const adjustHeading=(key:string,lead:number,pitch:number)=>{
      const b=cv.blocks.find(b=>b.kind==="section"&&b.id==="cv.section."+key);
      if(b?.kind==="section"&&b.heading&&!b.heading.position){
        b.heading.beforeMm=Math.max(0,b.heading.beforeMm+lead);
        b.heading.lineHeight=Math.max(.9,b.heading.lineHeight+pitch);
      }
    };
    if(mode==="compact"){
      if(name?.kind==="paragraph")name.afterMm+=1;
      adjustHeading("custom:familie",-.65,0);
      adjustHeading("schule",-.45,-.08);
      const school=cv.blocks.find(b=>b.kind==="section"&&b.id==="cv.section.schule");
      if(school?.kind==="section"&&school.heading&&!school.heading.position)
        school.heading.afterMm=Math.max(0,school.heading.afterMm-.35);
      adjustHeading("sprachen",.55,0);
    }else if(mode==="contact"){
      if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.85);
      if(details?.kind==="table")details.afterMm=(details.afterMm??0)+.4;
      adjustHeading("schule",-.25,-.08);
      adjustHeading("erfahrung",.45,-.08);
      adjustHeading("sprachen",.5,0);
      adjustHeading("staerken",-.25,0);
      adjustHeading("referenzen",-.25,0);
    }
  }
  // Standalone CV rubric defaults are calm and left-aligned for ALL
  // templates: remove decorative leading vertical bars after native profile
  // projection (retaining font, colour, horizontal rule and custom offsets).
  // This is intentionally confined to semantic section headings, not list
  // bullets, side rails, user artwork or the letter/cover.
  for (const heading of walkBlocks(cv.blocks)) {
    if (heading.kind!=="paragraph" || heading.role!=="heading" ||
        !/^cv\.section\..+\.heading$/.test(heading.id) || !heading.leadingRule) continue;
    const reserved=heading.leadingRule.widthMm+heading.leadingRule.gapMm;
    heading.indentMm=(heading.indentMm??0)-reserved;
    delete heading.leadingRule;
    if (heading.flowSurface?.variant==="rule")
      heading.flowSurface.rowWidthMm+=reserved;
    if (heading.measuredInlineRule) {
      const r=heading.measuredInlineRule;
      const oldEnd=r.xMm+r.widthMm;
      delete r.pairedStudioLeading;
      delete r.pairedForestLeading;
      delete r.stockLedgerSideBar;
      // Keep the horizontal line reaching the right edge as its label
      // moves to the left. Respect the existing native validation bounds.
      r.xMm=Math.max(r.masonryTrackWidthMm!==undefined?14:20,r.xMm);
      r.widthMm=oldEnd+reserved-r.xMm;
      if (r.masonryTrackWidthMm!==undefined) r.masonryTrackWidthMm+=reserved;
    }
  }
  // The browser's default Classic bullet group uses a 3.66-mm text
  // inset rather than the native numbering fallback of 4.23 mm. Keep
  // the marker at the rubric origin and align wrapped editable lines.
  if (plainCv && ordinaryFlow && !source.settings.margins?.cv &&
      !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("cv.")) &&
      !Object.keys(source.cv.elementStyles??{}).length && !source.cv.design.useElements &&
      plainCv.bodyScale===1 && plainCv.headingScale===1 && plainCv.sectionGap==null &&
      !plainCv.rubric.pill && !plainCv.rubric.horizontalOverride && !plainCv.rubric.contentIndentOverride &&
      !Object.values(plainCv.sectionTitle).some(v=>v!=null) &&
      plainCv.template!=="modern") {
    const lists=new Map<string,Paragraph[]>();
    for(const p of walkBlocks(cv.blocks))if(p.kind==="paragraph"&&p.list&&p.listGroupId){
      const group=lists.get(p.listGroupId)??[];group.push(p);lists.set(p.listGroupId,group);
    }
    const mm=plainCv.template==="blockig"?4.0:plainCv.template==="edelDark"?4.05:
      ["edge","gallery","colorful","verlauf2","verlauf3"].includes(plainCv.template)?3.8:3.66;
    for(const group of lists.values())projectStockClassicBulletTrack(group,mm);
    // The stock Classic header has independent name/contact and rubric
    // leading gaps. Redistribute the space locally instead of shifting
    // the entire story, which would also move already-correct contact text.
    if((!contactHeaderWitness?.cvFlow||contactHeaderWitness.cvFlow.length===1) &&
        cvSectionOrder(data).every(key=>cvSectionLayout(data,key).page===1) &&
        !plainCv.chromePages[0].chrome.headerDifferentFirstPage &&
        !plainCv.chromePages[0].chrome.headerContentOffsetYMm &&
        !plainCv.chromePages[0].chromeContent.headerTitle && !plainCv.chromePages[0].chromeContent.headerText &&
        !plainCv.chromePages[0].chromeContent.footerTitle && !plainCv.chromePages[0].chromeContent.footerText &&
        normalizeCvPhotoPlacement(source.settings.cvPhotoPlacement).mode==="auto" &&
        source.settings.cvContinuationTopMarginMm===undefined && plainCv.personalInfoAligned && plainCv.contactVisible &&
        !Object.values(plainCv.docTitleStyle??{}).some(v=>v!=null) && !Object.keys(plainCv.nameStyle??{}).length &&
        plainCv.photo.shape==="portrait" && plainCv.photo.position===(plainCv.template==="brief"?"right":"left")) {
      const compact=plainCv.chromePages[0].geometry.effectiveHeaderMode==="compact";
      const contact=plainCv.chromePages[0].geometry.effectiveHeaderMode==="contact";
      const section=(key:string)=>cv.blocks.find((b):b is Section=>b.kind==="section"&&b.id==="cv.section."+key);
      const heading=(key:string)=>section(key)?.heading;
      const lead=(key:string,mm:number)=>{const h=heading(key);if(h&&!h.position)h.beforeMm=Math.max(0,h.beforeMm+mm);};
      const after=(key:string,mm:number)=>{const h=heading(key);if(h&&!h.position)h.afterMm=Math.max(0,h.afterMm+mm);};
      const title=cv.blocks.find(b=>b.id==="cv.documentTitle");
      const name=cv.blocks.find(b=>b.id==="cv.person.name");
      const alignName=(mm:number)=>{
        if(title?.kind==="paragraph"&&name?.kind==="paragraph"&&title.afterMm>=mm&&
          !Object.values(plainCv.docTitleStyle??{}).some(v=>v!=null)&&!Object.keys(plainCv.nameStyle??{}).length){
          title.afterMm-=mm;name.afterMm+=mm;
        }
      };
      if(compact&&["sonne","human","forestFlow"].includes(plainCv.template))alignName(plainCv.template==="forestFlow"?.85:1.2);
      const person=section("person"),grid=person?.blocks.find(b=>b.id==="cv.person.contact");
      if(compact&&plainCv.template==="sonne"){
        lead("custom:familie",-.65);
        if(grid?.kind==="table")grid.afterMm=Math.max(0,(grid.afterMm??0)-.65);
        lead("schule",.6);
      }
      if(contact&&["aurora","human","forestFlow"].includes(plainCv.template)&&name?.kind==="paragraph"){
        name.afterMm=Math.max(0,name.afterMm-(plainCv.template==="human"||plainCv.template==="forestFlow"?.65:.5));
      }
      if(contact&&plainCv.template==="sonne")lead("sprachen",-.25);
      if(compact&&plainCv.template==="aurora"){
        lead("custom:familie",-.95);
        const person=section("person"),grid=person?.blocks.find(b=>b.id==="cv.person.contact");
        if(grid?.kind==="table"&&grid.afterMm>=.35)grid.afterMm-=.35;
      }
      if(compact&&plainCv.template==="human"){
        lead("custom:familie",-.55);lead("schule",.25);lead("erfahrung",-.65);lead("sprachen",-.4);
      }
      if(contact&&plainCv.template==="human"){
        lead("custom:familie",-.45);lead("schule",.5);
        lead("erfahrung",.55);lead("sprachen",.30);
        const practice=section("erfahrung");
        if(practice)for(const entry of practice.blocks.slice(0,-1)){
          if(entry.kind!=="entry")continue;
          const rail=entry.blocks.find(b=>b.kind==="table"&&b.id.endsWith(".dateRail"));
          if(rail?.kind==="table"&&!rail.position)rail.afterMm=(rail.afterMm??0)+.5;
        }
        after("hobbys",-.45);
        lead("hobbys",-.75);lead("staerken",.45);
      }
      // Ledger's tighter dated-entry pitch and Orbit's longer section
      // rhythm need distinct stock contact/compact spacing.
      if(plainCv.template==="ledger"&&(compact||contact)){
        if(grid?.kind==="table")for(const p of walkBlocks([grid]))if(p.kind==="paragraph"&&
            /cv\.person\.geburtsdatum(?:\.label)?$/.test(p.id)&&!p.position)
          p.beforeMm=Math.max(0,p.beforeMm-(compact?1.05:1.15));
        if(compact){
          after("schule",-.25);
          lead("erfahrung",.3);
          lead("sprachen",.95);
          lead("hobbys",-1.0);
        }else{
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-1.1);
          // Restore the space between independent chronological entries,
          // rather than inflating the lines of a wrapped description.
          for(const key of ["schule","erfahrung"]){
            const dated=section(key);
            if(dated)for(const entry of dated.blocks.slice(0,-1)){
              if(entry.kind!=="entry")continue;
              const rail=entry.blocks.find(b=>b.kind==="table"&&b.id.endsWith(".dateRail"));
              if(rail?.kind==="table"&&!rail.position)rail.afterMm=(rail.afterMm??0)+.85;
            }
          }
          lead("sprachen",.75);
          lead("hobbys",-.45);
          lead("referenzen",.25);
        }
      }
      if(plainCv.template==="orbit"&&(compact||contact)){
        if(compact){
          lead("erfahrung",-.45);
          lead("sprachen",-.65);
          lead("staerken",-.15);
          lead("referenzen",-.15);
        }else{
          lead("custom:familie",-.55);
          const family=section("custom:familie");
          const tail=family&&[...walkBlocks(family.blocks)].reverse().find(p=>p.kind==="paragraph");
          if(tail?.kind==="paragraph"&&!tail.position)tail.afterMm=Math.max(0,tail.afterMm-.25);
          if(family)for(const p of walkBlocks(family.blocks))if(p.kind==="paragraph"&&!p.position&&!p.exactLineHeightPt&&!p.minimumLineHeightPt)
            p.lineHeight=Math.max(1,p.lineHeight-.07);
          lead("erfahrung",-.3);
          lead("sprachen",.25);
          lead("staerken",-.2);
        }
      }
      if(plainCv.template==="warm2"&&(compact||contact)){
        if(compact){
          lead("custom:familie",-.25);
          lead("erfahrung",-.15);
          lead("sprachen",-.4);
          lead("referenzen",-.15);
        }else{
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.65);
          lead("custom:familie",.65);
          lead("erfahrung",.55);
          lead("sprachen",.55);
        }
      }
      if(plainCv.template==="terracotta"&&(compact||contact)){
        if(grid?.kind==="table")for(const p of walkBlocks([grid]))if(p.kind==="paragraph"&&
            /cv\.person\.geburtsdatum(?:\.label)?$/.test(p.id)&&!p.position)
          p.beforeMm=Math.max(0,p.beforeMm-.95);
        if(compact){
          alignName(1.0);
          lead("erfahrung",.65);
          lead("sprachen",1.0);
          lead("staerken",-1.25);
          lead("referenzen",-.25);
          after("staerken",-.6);
        }else{
          const stories=[cv.header,cv.firstHeader??cv.header];
          if(stories.every(rows=>rows.length<=1&&rows.every(p=>p.runs.length===1&&p.runs[0].text===plainCv.chromePages[0].contact.name)))
            cv.page.headerDistanceMm+=1.25;
          lead("custom:familie",.7);
          lead("erfahrung",.45);
          lead("hobbys",-.65);
          lead("staerken",-.5);
        }
      }
      if(plainCv.template==="edelDark"&&(compact||contact)){
        if(compact){
          if(title?.kind==="paragraph")title.afterMm=Math.max(0,title.afterMm-1.2);
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.25);
          lead("custom:familie",.75);
        }else{
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.75);
          if(grid?.kind==="table")grid.afterMm=(grid.afterMm??0)+.9;
          lead("custom:familie",.85);
        }
        lead("schule",compact?.35:0);
        for(const key of ["schule","erfahrung"]){
          const dated=section(key);
          if(dated)for(const entry of dated.blocks.slice(0,-1)){
            if(entry.kind!=="entry")continue;
            const rail=entry.blocks.find(b=>b.kind==="table"&&b.id.endsWith(".dateRail"));
            if(rail?.kind==="table"&&!rail.position)rail.afterMm=(rail.afterMm??0)+.55;
          }
        }
        lead("sprachen",-1.4);
        if(compact)lead("referenzen",-.85);
        else {lead("staerken",.75);lead("referenzen",.45);}
      }
      // Match stock Classic optical headings and the flowing native
      // date/list tracks independently; never reposition editable text.
      const datePitch=(key:string,mm:number)=>{
        const dated=section(key);
        if(dated)for(const entry of dated.blocks.slice(0,-1)){
          if(entry.kind!=="entry")continue;
          const rail=entry.blocks.find(b=>b.kind==="table"&&b.id.endsWith(".dateRail"));
          if(rail?.kind==="table"&&!rail.position)rail.afterMm=Math.max(0,(rail.afterMm??0)+mm);
        }
      };
      const birthLead=(mm:number)=>{
        if(name?.kind==="paragraph")name.afterMm+=mm;
        if(grid?.kind==="table")grid.afterMm=Math.max(0,(grid.afterMm??0)-mm);
      };
      // Stock Classic profiles: align the actual flow leads of identity,
      // date rails and list rows independently, preserving editable runs.
      const headingPitch=(key:string,delta:number)=>{
        const h=heading(key);
        if(h&&!h.position&&!h.exactLineHeightPt&&!h.minimumLineHeightPt)
          h.lineHeight=Math.max(.85,h.lineHeight+delta);
      };
      // Match the stock heading-to-entry separation without changing the
      // editable text or any authored paragraph/field styles.
      const birthGap=(mm:number)=>{
        if(grid?.kind==="table")for(const p of walkBlocks([grid]))if(p.kind==="paragraph"&&
          /cv\.person\.geburtsdatum(?:\.label)?$/.test(p.id)&&!p.position)p.beforeMm=Math.max(0,p.beforeMm+mm);
      };
      const datedLinePitch=(key:string,delta:number)=>{
        const rubric=section(key);
        if(rubric)for(const p of walkBlocks(rubric.blocks))if(p.kind==="paragraph"&&!p.position&&!p.exactLineHeightPt&&!p.minimumLineHeightPt)
          p.lineHeight=Math.max(1,p.lineHeight+delta);
      };
      // A flowing Gallery continuation with wrapped bullet rows needs
      // the established multi-line rhythm rather than compact-list tuning.
      const galleryWrappedLists=plainCv.template==="gallery"&&(()=>{
        const ctx=document.createElement("canvas").getContext("2d");
        if(!ctx)return true;
        return [...lists.values()].flat().some(p=>{
          if(p.runs.some(r=>/[\r\n\t]/.test(r.text)))return true;
          let width=0;
          for(const r of p.runs){
            ctx.font=`${r.style.bold?"bold ":""}${r.style.sizePt}pt "${r.style.font}"`;
            width+=ctx.measureText(r.text).width*25.4/96;
          }
          return width>plainCv.mainText.widthMm-3.8;
        });
      })();
      if(["colorful","gallery"].includes(plainCv.template)&&source.cv.design.font==="sans"&&(compact||contact)&&!galleryWrappedLists&&
          (plainCv.template!=="gallery"||(contactHeaderWitness?.cv?.length??1)===1)){
        if(compact){
          const gallery=plainCv.template==="gallery";
          if(gallery&&title?.kind==="paragraph")title.afterMm+=.55;
          if(gallery)lead("custom:familie",-.65);
          for(const k of ["schule","erfahrung"]){
            lead(k,gallery?-.55:-.6);headingPitch(k,-.14);after(k,-.45);datePitch(k,.8);
          }
          lead("schule",gallery?.45:0);lead("erfahrung",gallery?.15:.5);
          lead("sprachen",gallery?.4:.7);lead("hobbys",.2);
          lead("staerken",gallery?0:.45);lead("referenzen",gallery?-.55:-.1);
        }else{
          for(const k of ["schule","erfahrung"]){
            lead(k,-.35);headingPitch(k,-.13);datePitch(k,.65);
          }
          lead("sprachen",.65);headingPitch("hobbys",-.1);lead("staerken",.35);
          lead("referenzen",-.85);
        }
      }
      if(plainCv.template==="cove"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.65);
          lead("custom:familie",-.4);lead("schule",.6);
          datePitch("schule",.75);datePitch("erfahrung",.8);
          lead("erfahrung",.3);lead("sprachen",.1);
          lead("hobbys",-1.3);
        }else{
          birthLead(-.55);
          datePitch("schule",.45);datePitch("erfahrung",.45);
          lead("sprachen",.1);lead("hobbys",-.75);lead("referenzen",-.65);
        }
      }
      if(["edel","pastell","welle"].includes(plainCv.template)&&source.cv.design.font==="times"&&(compact||contact)){
        if(compact){
          const welle=plainCv.template==="welle";
          if(welle)alignName(.7);
          else if(title?.kind==="paragraph")title.lineHeight=Math.max(.85,title.lineHeight-.23);
          if(name?.kind==="paragraph")name.afterMm+=welle?.8:1.55;
          if(welle){
            lead("custom:familie",-.65);
            for(const k of ["schule","erfahrung"]){headingPitch(k,-.12);datePitch(k,.3);}
            lead("schule",.28);lead("erfahrung",.3);
            headingPitch("sprachen",-.12);lead("sprachen",.4);
            headingPitch("hobbys",-.14);after("hobbys",-.2);
            lead("staerken",.15);lead("referenzen",-.2);
          }else{
            lead("custom:familie",-.45);
            datePitch("schule",.65);datePitch("erfahrung",.45);
            lead("erfahrung",-.95);lead("sprachen",-.85);lead("hobbys",-.45);
          }
        }else{
          datePitch("schule",.5);datePitch("erfahrung",.5);
        }
      }
      if(plainCv.template==="diagonal"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          lead("erfahrung",-.65);lead("sprachen",-.1);
          lead("hobbys",1.35);lead("referenzen",-.55);
        }else{
          if(grid?.kind==="table")grid.afterMm=(grid.afterMm??0)+1.1;
          lead("schule",-.9);lead("sprachen",-.35);lead("hobbys",.6);lead("referenzen",-1.0);
        }
      }
      if(plainCv.template==="serioes"&&source.cv.design.font==="sans"&&contact){
        if(grid?.kind==="table")grid.afterMm=(grid.afterMm??0)+1.0;
        lead("schule",.15);lead("erfahrung",-.5);
        lead("sprachen",-.5);lead("hobbys",-.7);lead("staerken",-.95);
        lead("referenzen",-.4);
      }
      if(plainCv.template==="sunrise"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          alignName(.85);lead("erfahrung",-.65);lead("sprachen",.3);
          lead("hobbys",.65);lead("staerken",.1);lead("referenzen",-.25);
        }else{
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.55);
          lead("schule",-.75);lead("erfahrung",-.15);
          lead("sprachen",.85);lead("hobbys",.25);
        }
      }
      if(["verlauf2","verlauf3"].includes(plainCv.template)&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          lead("custom:familie",.45);lead("schule",.2);lead("sprachen",.2);
          lead("hobbys",-.2);lead("staerken",-.65);lead("referenzen",-.3);
        }else{
          lead("sprachen",.95);lead("hobbys",-.35);lead("staerken",-.85);lead("referenzen",-.35);
        }
      }
      if(plainCv.template==="violetPulse"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          alignName(.8);lead("schule",-.5);lead("erfahrung",-.1);
          lead("referenzen",-.45);
        }else{
          birthGap(.4);lead("custom:familie",.7);lead("schule",-1.3);
        }
      }
      if(plainCv.template==="edge"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact&&title?.kind==="paragraph"&&name?.kind==="paragraph"){
          title.afterMm+=1.0;name.afterMm=Math.max(0,name.afterMm-.9);
        }
        for(const k of ["schule","erfahrung"]){
          lead(k,-.35);headingPitch(k,-.13);datePitch(k,.65);
        }
        lead("sprachen",.65);headingPitch("hobbys",-.1);lead("staerken",.35);
        lead("referenzen",-.85);
      }
      if(plainCv.template==="neon"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(title?.kind==="paragraph"&&name?.kind==="paragraph"){
            title.afterMm=Math.max(0,title.afterMm-.75);name.afterMm+=1.35;
          }
          birthGap(-.85);
          if(grid?.kind==="table")grid.afterMm=(grid.afterMm??0)+.3;
          lead("schule",.6);datedLinePitch("schule",-.05);
          lead("erfahrung",.7);datedLinePitch("erfahrung",-.05);
          lead("sprachen",1.45);lead("hobbys",.85);lead("staerken",-.6);after("referenzen",-.25);
        }else{
          datedLinePitch("erfahrung",-.06);
          lead("sprachen",.1);lead("hobbys",.8);lead("staerken",-.55);
        }
      }
      if(plainCv.template==="studio2"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(title?.kind==="paragraph"&&name?.kind==="paragraph"){
            title.lineHeight+=.16;name.afterMm=Math.max(0,name.afterMm-.8);
          }
          lead("schule",.55);
          lead("hobbys",.75);lead("staerken",.25);
        }else{
          lead("schule",.7);
          datedLinePitch("schule",-.04);datedLinePitch("erfahrung",-.05);
          lead("sprachen",.2);
          lead("hobbys",.65);
        }
      }
      if(plainCv.template==="studio3"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.45);
          lead("custom:familie",1.7);lead("schule",-.45);lead("erfahrung",-.4);
          lead("sprachen",-.3);lead("hobbys",.85);lead("staerken",-.65);lead("referenzen",-.85);after("referenzen",-.25);
        }else{
          lead("schule",-1.35);after("schule",-.2);lead("erfahrung",.55);lead("sprachen",.75);
          lead("hobbys",.7);lead("staerken",-.75);after("staerken",-.25);lead("referenzen",-.95);after("referenzen",-.3);
        }
      }
      if(plainCv.template==="verlauf"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(title?.kind==="paragraph"&&name?.kind==="paragraph"){
            title.afterMm=Math.max(0,title.afterMm-.75);name.afterMm+=1.2;
          }
          birthGap(-.85);
          if(grid?.kind==="table")grid.afterMm=(grid.afterMm??0)+.25;
          lead("schule",-.55);lead("referenzen",.45);
        }else{
          lead("erfahrung",-.45);lead("sprachen",-.35);
        }
      }
      if(plainCv.template==="blockig"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          lead("custom:familie",-1);lead("schule",-.35);
          lead("sprachen",.9);lead("hobbys",1.55);lead("staerken",.45);lead("referenzen",.25);
        }else{
          birthLead(-.5);
          if(grid?.kind==="table")grid.afterMm=Math.max(0,(grid.afterMm??0)-.35);
          lead("custom:familie",-.65);
          lead("hobbys",.75);lead("staerken",.55);
          lead("referenzen",.25);
        }
      }
      if(plainCv.template==="prism"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(title?.kind==="paragraph")title.afterMm=Math.max(0,title.afterMm-.85);
          headingPitch("schule",-.12);
          datePitch("schule",.65);
          lead("erfahrung",.55);
          lead("sprachen",1.45);
          lead("hobbys",-.7);lead("staerken",.5);
        }else{
          headingPitch("custom:familie",-.12);
          lead("schule",-.3);headingPitch("schule",-.15);
          datePitch("schule",.8);
          lead("erfahrung",.55);headingPitch("erfahrung",-.15);datePitch("erfahrung",.65);
          lead("sprachen",.35);
          headingPitch("hobbys",-.13);
          headingPitch("staerken",-.1);
          headingPitch("referenzen",-.1);lead("referenzen",.45);
        }
      }
      if(plainCv.template==="ribbon"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          lead("custom:familie",-.35);
          datePitch("schule",.75);datePitch("erfahrung",.65);
          lead("sprachen",.4);lead("hobbys",-.6);lead("referenzen",-.55);
        }else{
          birthLead(-.55);
          datePitch("schule",.45);datePitch("erfahrung",.45);
          lead("sprachen",.1);lead("hobbys",-.75);lead("referenzen",-.65);
        }
      }
      if(plainCv.template==="freundlich"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(title?.kind==="paragraph")title.afterMm=Math.max(0,title.afterMm-1.5);
          datePitch("schule",.65);datePitch("erfahrung",.6);
        }else{
          datePitch("schule",.65);datePitch("erfahrung",.65);
          lead("erfahrung",-.35);lead("sprachen",-.6);lead("hobbys",-.25);
        }
      }
      if(plainCv.template==="glow"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(grid?.kind==="table")grid.afterMm=(grid.afterMm??0)+.55;
          lead("custom:familie",.65);lead("schule",-1.2);
          lead("erfahrung",1.05);lead("sprachen",.6);lead("hobbys",-.9);
        }else{
          birthLead(1.0);
          lead("sprachen",1.05);lead("hobbys",-.35);lead("staerken",.65);
        }
      }
      if(plainCv.template==="horizon"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          alignName(1.0);
          if(grid?.kind==="table")grid.afterMm=Math.max(0,(grid.afterMm??0)-.55);
          lead("schule",-.85);lead("hobbys",.65);
          const family=section("custom:familie");
          const tail=family&&[...walkBlocks(family.blocks)].reverse().find(p=>p.kind==="paragraph");
          if(tail?.kind==="paragraph"&&!tail.position)tail.afterMm=Math.max(0,tail.afterMm-.4);
        }else{
          birthLead(1.0);
          if(grid?.kind==="table")grid.afterMm=Math.max(0,(grid.afterMm??0)-.5);
          lead("schule",-.35);lead("erfahrung",-.65);lead("hobbys",.75);
        }
      }
      if(plainCv.template==="klassisch"&&source.cv.design.font==="times"&&(compact||contact)){
        if(compact){
          if(title?.kind==="paragraph"&&name?.kind==="paragraph"){
            const lift=Math.min(.3,title.afterMm);
            title.afterMm-=lift;title.lineHeight=Math.max(.9,title.lineHeight-.23);
            name.afterMm+=lift+1.8;
          }
          lead("custom:familie",-.45);lead("schule",-.7);
          datePitch("schule",.7);lead("erfahrung",-.3);
          datePitch("erfahrung",.65);
          lead("hobbys",.25);lead("referenzen",-.15);
        }else{
          birthLead(.45);
          if(grid?.kind==="table")grid.afterMm=Math.max(0,(grid.afterMm??0)-.35);
          lead("custom:familie",-.25);
          lead("schule",-.45);datePitch("schule",.4);
          lead("erfahrung",-.4);datePitch("erfahrung",.4);
          lead("hobbys",-.85);
          // Longer stock serif list lines need their browser line pitch,
          // not just the compact native numbering lead. Preserve natural
          // wrapping; compensate additional lines only, measured in the
          // actual available text width with the native run font.
          const ctx=document.createElement("canvas").getContext("2d");
          if(ctx)for(const key of ["hobbys","staerken"]){
            const rubric=section(key);
            if(!rubric)continue;
            for(const p of walkBlocks(rubric.blocks)){
              if(p.kind!=="paragraph"||!p.list||p.position||p.runs.length!==1||p.exactLineHeightPt||p.minimumLineHeightPt)continue;
              const run=p.runs[0],width=plainCv.mainText.widthMm-3.66;
              if(width<=30||/[\r\n\t]/.test(run.text))continue;
              ctx.font=`${run.style.bold?"bold ":""}${run.style.sizePt}pt "${run.style.font}"`;
              const words=run.text.trim().split(/\s+/);let line="",lines=1;
              for(const word of words){
                const proposed=line?line+" "+word:word;
                if(line&&ctx.measureText(proposed).width*25.4/96>width){lines++;line=word;}
                else line=proposed;
              }
              if(lines>1)p.afterMm+=(lines-1)*.5;
            }
          }
        }
      }
      if(plainCv.template==="monoLuxe"&&source.cv.design.font==="times"&&(compact||contact)){
        if(compact){
          alignName(.65);lead("custom:familie",.65);
          const family=section("custom:familie");
          const tail=family&&[...walkBlocks(family.blocks)].reverse().find(p=>p.kind==="paragraph");
          if(tail?.kind==="paragraph"&&!tail.position)tail.afterMm=Math.max(0,tail.afterMm-.15);
          if(family)for(const p of walkBlocks(family.blocks))if(p.kind==="paragraph"&&!p.position&&!p.exactLineHeightPt&&!p.minimumLineHeightPt)
            p.lineHeight=Math.max(1,p.lineHeight-.07);
          lead("schule",.8);
          const schoolHeading=heading("schule");
          if(schoolHeading&&!schoolHeading.position&&!schoolHeading.exactLineHeightPt&&!schoolHeading.minimumLineHeightPt)
            schoolHeading.lineHeight=Math.max(.9,schoolHeading.lineHeight-.1);
          lead("erfahrung",.95);lead("sprachen",.25);
          lead("hobbys",-.95);lead("staerken",.15);lead("referenzen",.25);
        }else{
          birthLead(1.15);
          if(grid?.kind==="table")grid.afterMm=Math.max(0,(grid.afterMm??0)-.7);
          const family=section("custom:familie");
          const tail=family&&[...walkBlocks(family.blocks)].reverse().find(p=>p.kind==="paragraph");
          if(tail?.kind==="paragraph"&&!tail.position)tail.afterMm=Math.max(0,tail.afterMm-.35);
          const first=family&&[...walkBlocks(family.blocks)].find(p=>p.kind==="paragraph");
          if(first?.kind==="paragraph"&&!first.position)first.afterMm=Math.max(0,first.afterMm-.15);
          lead("custom:familie",-.35);lead("schule",-.75);
          lead("erfahrung",.25);lead("sprachen",.15);lead("hobbys",.4);lead("staerken",.15);lead("referenzen",-.15);
        }
      }
      if(plainCv.template==="studio"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(name?.kind==="paragraph")name.afterMm+=1.2;
          lead("custom:familie",-.55);lead("schule",.3);
        }else lead("schule",.6);
      }
      if(contact&&((plainCv.template==="monoLuxe"&&source.cv.design.font==="times")||(plainCv.template==="studio"&&source.cv.design.font==="sans"))){
        const stories=[...new Set([cv.header,cv.firstHeader??cv.header])];
        if(stories.every(rows=>rows.length===3&&rows.every(r=>r.runs.every(run=>run.style.sizePt===14)))){
          cv.page.headerDistanceMm+=1.25;
          for(const rows of stories)for(const row of rows)row.lineHeight=.98;
        }
      }
      if(plainCv.template==="brief"&&source.cv.design.font==="sans"&&(compact||contact)){
        if(compact){
          if(name?.kind==="paragraph")name.afterMm+=.55;
          lead("custom:familie",.45);lead("erfahrung",-.4);
          lead("sprachen",-.55);lead("staerken",.75);lead("referenzen",.65);
        }else{
          lead("sprachen",-.35);lead("hobbys",-.7);
        }
      }
      if(plainCv.template==="forestFlow"&&(compact||contact)){
        // Forest's browser inserts a distinct lead before the list rubrics.
        // Keep the dated entries' tighter text lead independent of that gap.
        if(compact){
          lead("custom:familie",1.35);
          if(name?.kind==="paragraph")name.afterMm=Math.max(0,name.afterMm-.25);
          if(grid?.kind==="table")for(const p of walkBlocks([grid]))if(p.kind==="paragraph"){
            if(/cv\.person\.geburtsdatum(?:\.label)?$/.test(p.id))p.beforeMm=Math.max(0,p.beforeMm-.4);
            if(/^cv\.person\.(address|place)$/.test(p.id))p.lineHeight=Math.max(1,p.lineHeight-.06);
          }
        }
        lead("erfahrung",compact?-.75:0);
        if(compact)lead("sprachen",.2);
        after("schule",contact?-.18:-.4);
        after("erfahrung",-.35);
        after("sprachen",-.35);
        lead("hobbys",compact?1.5:2.3);
        lead("staerken",.25);
        lead("referenzen",compact?.4:.25);
      }
    }
  }
  // The family editor uses the actual Main-compatible rowLayout fields.
  // Leave calibrated legacy entries without a relation or explicit settings
  // untouched; make authored relation/value rows natively editable.
  for(const family of data.customSections??[]) {
    if(family.preset!=="familie" && family.id!=="familie")continue;
    const layout=normalizeCvStructuredRowLayout(family.rowLayout);
    const key="custom:"+family.id;
    for(const item of family.entries??[]) {
      if(item.zeit?.trim())continue;
      const id="cv.entry."+key+":"+item.id;
      const entry=walkBlocks(cv.blocks).find(b=>b.kind==="entry"&&b.id===id);
      if(entry?.kind!=="entry")continue;
      const fields=walkBlocks(entry.blocks).filter((b):b is Paragraph=>b.kind==="paragraph");
      const relation=fields.find(p=>p.id===id+".title"),value=fields.find(p=>p.id===id+".place"),extra=fields.find(p=>p.id===id+".description");
      if(!relation||!value){
        if(family.rowLayout?.rowGapMm!==undefined&&fields.length)fields.at(-1)!.afterMm=layout.rowGapMm;
        continue;
      }
      if(layout.showColons&&relation.runs.length&&!relation.runs.at(-1)!.text.endsWith(":"))
        relation.runs.at(-1)!.text+=":";
      const template=source.cv.design.template,density=template==="edelDark"?1:["gallery","edge","colorful","blockig","verlauf2","verlauf3"].includes(template)?.995:.9;
      const scale=source.cv.design.bodyScale??1,point=9.9*1.2*scale*density;
      const track=layout.aligned?20*density:Math.max(10,Math.min(45,(()=>{
        const c=document.createElement("canvas").getContext("2d");if(!c)return 18;
        const run=relation.runs[0];c.font=`bold ${point}pt "${run.style.font}"`;
        return c.measureText(relation.runs.map(r=>r.text).join("")).width*25.4/96+1;
      })()));
      for(const p of [relation,value]) {
        p.beforeMm=0;p.afterMm=0;p.lineHeight=1.35;p.minimumLineHeightPt=point*1.35;p.keepNext=false;
        for(const run of p.runs)run.style={...run.style,sizePt:point,bold:p===relation};
      }
      const gap=layout.columnGapMm*density;
      entry.blocks=[{
        kind:"table",id:id+".familyRow",
        widths:gap>0?[1,1,1]:[1,1],columnWidthsMm:gap>0?[track,gap,null]:[track,null],
        rows:[{cells:gap>0?[[relation],[],[value]]:[[relation],[value]],keepTogether:true}],
        decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0},afterMm:extra?0:layout.rowGapMm*density,
      },...(extra?[{...extra,afterMm:layout.rowGapMm*density}]:[])];
    }
  }
  // Document-specific CV colours are independent of cover/template slots.
  // Explicit field/name/rubric overrides remain the last, most specific choice.
  const cvPalette=resolveCvPalette(cvDesign);
  const customRoles=cvDesign.colors;
  if(customRoles.cvInk||customRoles.cvMuted||customRoles.cvHeading||cvDesign.paperColor){
    for(const p of walkBlocks(cv.blocks)){
      if(p.kind!=="paragraph"||source.settings.fieldStyles?.[p.id])continue;
      const isHeading=/^cv\.section\..+\.heading$/.test(p.id);
      const isName=p.id==="cv.person.name",isTitle=p.id==="cv.documentTitle";
      const muted=/\.(date|place|level|role)$/.test(p.id)||p.id.includes("custom:familie")&&p.id.endsWith(".description");
      const color=isHeading?(customRoles.cvHeading||cvDesign.paperColor?cvPalette.accent:undefined):
        isTitle?(customRoles.cvMuted||cvDesign.paperColor?cvPalette.muted:undefined):
        muted?(customRoles.cvMuted||cvDesign.paperColor?cvPalette.muted:undefined):
        customRoles.cvInk||cvDesign.paperColor?cvPalette.ink:undefined;
      if(color&&!(isName&&data.person.nameStyle?.color)&&!(isTitle&&cvDesign.docTitleColor)&&!(isHeading&&cvDesign.sectionTitleColor))
        for(const run of p.runs)run.style.color=nativeHex(color,run.style.color??"111111");
    }
  }
  // Template calibrations only own defaults. Reapply explicit document-level
  // typography to real editable native runs and paragraphs, after the
  // template-specific projection. Individual semantic overrides still win.
  const rubricDesign=measuredRuleChoice?requestedRubric:cvDesign;
  for(const paragraph of walkBlocks(cv.blocks)) {
    if(paragraph.kind!=="paragraph"||source.settings.fieldStyles?.[paragraph.id])continue;
    const name=paragraph.id==="cv.person.name",title=paragraph.id==="cv.documentTitle";
    const heading=paragraph.role==="heading"&&/^cv\.section\..+\.heading$/.test(paragraph.id);
    if(!name&&!title&&!heading)continue;
    const style=name?data.person.nameStyle:title?{
      fontSizePt:cvDesign.docTitleFontSizePx==null?undefined:cvDesign.docTitleFontSizePx*.75,
      color:cvDesign.docTitleColor,bold:cvDesign.docTitleBold,italic:cvDesign.docTitleItalic,underline:cvDesign.docTitleUnderline
    }:{
      fontSizePt:rubricDesign.sectionTitleFontSizePx==null?undefined:rubricDesign.sectionTitleFontSizePx*.75,
      color:rubricDesign.sectionTitleColor,bold:rubricDesign.sectionTitleBold,italic:rubricDesign.sectionTitleItalic,underline:rubricDesign.sectionTitleUnderline
    };
    if(style)for(const run of paragraph.runs) {
      if(style.fontSizePt!==undefined)run.style.sizePt=style.fontSizePt;
      if(name&&data.person.nameStyle?.font)run.style.font=wordFont(data.person.nameStyle.font,run.style.font);
      if(style.color)run.style.color=nativeHex(style.color,run.style.color??"111111");
      if(style.bold!==undefined)run.style.bold=style.bold;
      if(style.italic!==undefined)run.style.italic=style.italic;
      if(style.underline!==undefined)run.style.underline=style.underline;
    }
    const gap=title?cvDesign.docTitleMarginBottomPx:heading?rubricDesign.sectionTitleMarginBottomPx:undefined;
    if(gap!==undefined)paragraph.afterMm=gap*25.4/96;
    if(title&&source.settings.cvDocumentTitleMarginTopPx!==undefined)paragraph.beforeMm+=Math.max(0,Math.min(100,source.settings.cvDocumentTitleMarginTopPx))*25.4/96;
    if(heading&&source.settings.cvSectionGapMm!==undefined)paragraph.beforeMm=Math.max(0,Math.min(12,source.settings.cvSectionGapMm));
  }
  // Explicit page assignments own a minimal native page boundary. The
  // generic break paragraph can consume a full font line on the new page.
  if(cv.layout.mode==="classic"){
    const start=cv.blocks.findIndex(b=>b.kind==="section"&&b.startPage===2);
    if(start>0&&explicitContinuation?.natural){
      for(const block of cv.blocks)if(block.kind==="section"&&block.startPage===2)block.startPage=1;
    }else if(start>0){
      const nextBox=(plainCv??supportedAuthoredCv(project))?.continuationGeometry.mainText;
      const nextRight=nextBox?cv.page.widthMm-nextBox.leftMm-nextBox.widthMm:0;
      const first=cv.blocks[start];
      const heading=first.kind==="section"?first.heading:undefined;
      // Align the opening with the actually rendered authored rubric. The
      // native first paragraph owns its normal editable font and line height;
      // the section margin owns the physical whitespace, not a fake spacer.
      let topMm=nextBox?.topMm;
      if(heading&&explicitContinuation?.key&&first.id==="cv.section."+explicitContinuation.key&&typeof explicitContinuation.inkTopMm==="number"&&Number.isFinite(explicitContinuation.inkTopMm)){
        const padding=heading.flowSurface&&!heading.flowSurface.spacingOwner?heading.flowSurface.paddingYMm:0;
        const before=heading.beforeMm+padding;
        const opticalLead=heading.flowSurface && heading.flowSurface.variant!=="rule" ? 1.4 : .6;
        topMm=Math.max(0,explicitContinuation.inkTopMm-before-opticalLead);
      }
      const margin=nextBox&&Math.min(nextRight,nextBox.leftMm)>=15&&topMm!==undefined
        ?{leftMm:nextBox.leftMm,rightMm:nextRight,topMm,bottomMm:nextBox.bottom}:undefined;
      cv.blocks.splice(start,0,{kind:"page-break",id:"cv.explicit.page.2",pageBreakBefore:true,...(margin?{continuationMargin:margin}:{})});
      for(const block of cv.blocks)if(block.kind==="section"&&block.startPage===2)block.startPage=1;
    }
  }
  // A formatted Modern letter must not accidentally select the historical
  // 80-mm opening used by the generic native fallback. Calibrate the same
  // contact/recipient/subject/attachment geometry as a plain Modern letter,
  // then restore every original editable rich body block and its inline runs.
  if((!part||part==="letter")&&ordinaryContactLetter&&letter?.design.template==="modern"&&letter.complete&&source.letter.data.richTextHtml?.trim()){
    const plainSource={...source,letter:{...source.letter,data:{...source.letter.data,richTextHtml:""}},settings:{...source.settings,flowPageTops:{...source.settings.flowPageTops,letter:{firstMm:letter.geometry.content.top,continuationMm:letter.geometry.content.top}}}};
    if(!sourceLetterFlowInputIssue(plainSource,"modern")){
      const reference=buildDossierDocModel(plainSource,{exportPart:"letter"}).letter;
      composeSourceLetterFlow(reference,plainSource,"modern",true,false,false,true);
      const rich=model.letter.blocks.filter(b=>b.id.startsWith("letter.body.paragraph:"));
      const first=reference.blocks.findIndex(b=>b.id.startsWith("letter.body.paragraph:"));
      const old=reference.blocks.filter(b=>b.id.startsWith("letter.body.paragraph:"));
      if(first>=0&&rich.length&&old.length){
        for(const b of walkBlocks(rich)){
          if(b.kind!=="paragraph")continue;
          b.afterMm=0;b.beforeMm=0;b.lineHeight=1.55;
          b.minimumLineHeightPt=Math.max(source.letter.design.bodyFontSizePt??10.5,...b.runs.map(r=>r.style.sizePt))*1.55;
          if(b.runs.length===1&&b.runs[0].text==="\n")b.runs[0].text="";
        }
        const calibrated=reference.blocks.flatMap((b,i)=>i===first?rich:b.id.startsWith("letter.body.paragraph:")?[]:[b]);
        const heading=calibrated.find(b=>b.id==="letter.attachments-heading");
        if(heading?.kind==="paragraph")heading.beforeMm=9;
        model.letter.blocks=calibrated;
        model.letter.page.margins={...reference.page.margins,bottom:Math.max(letter.geometry.content.bottom,letter.geometry.footer.height+1)};
        model.letter.page.footerDistanceMm=1;
      }
    }
  }
  // Native custom-role flow uses the same measured opening as Web/PDF.
  // Keep every paragraph/run editable, and avoid legacy double header gaps.
  if((!part||part==="letter")&&letter&&letterRoleWitness?.length&&!letter.images.length&&needsStandaloneLetterRoleFlow(project)){
    const native=model.letter,first=letterRoleWitness[0],boxes=first.boxes;
    if(customFooterGeometry(letter.chrome)||letter.design.template==="modern"&&source.settings.cvLayout==="classic"&&letter.geometry.effectiveHeaderMode==="contact"){
      // The stock source-line composition stores the recipient guard in a
      // single-cell minimum-height table. The measured role flow already
      // owns that same guard; preserve the real paragraphs, not both reserves.
      native.blocks=native.blocks.flatMap(b=>{
        if(b.kind!=="table"||b.id!=="letter.recipient.minimum-block")return [b];
        const fields=walkBlocks([b]).filter(c=>c.kind==="paragraph");
        return fields.length&&fields.every(p=>p.id.startsWith("letter.recipient."))?fields:[b];
      });
    }
    const left=first.region.x,right=210-left-first.region.w;
    const groups=(key:string)=>native.blocks.filter((b):b is Paragraph=>b.kind==="paragraph"&&
      (b.id==="letter."+key||b.id.startsWith("letter."+key+".")));
    const nativeSender=groups("sender"),sender=customContactHeader(letter.chrome)&&letter.geometry.effectiveHeaderMode==="contact"&&!boxes.sender?[]:nativeSender;
    const recipient=groups("recipient"),date=groups("date"),subject=groups("subject");
    const body=native.blocks.filter(b=>b.id.startsWith("letter.body.paragraph:"));
    const salutation=groups("salutation"),closing=groups("closing"),signature=groups("signature");
    const attachments=native.blocks.filter((b):b is Paragraph=>b.kind==="paragraph"&&(b.id==="letter.attachments-heading"||b.id.startsWith("letter.attachment:")));
    // Only reconstruct a fully recognised flow. Preserve complex/foreign
    // blocks and attachments instead of silently dropping their content.
    const known=new Set([...nativeSender,...recipient,...date,...subject,...body,...salutation,...closing,...signature,...attachments]);
    const supported=native.blocks.every(b=>b.kind==="spacer"||known.has(b))&&
      (!attachments.length||letterRoleWitness.some(w=>w.boxes.attachments)||letter.geometry.requestedFooterMode==="attachments");
    const normalize=(v:string)=>v.replace(/\s+/g," ").trim();
    const bodyWitness=letterRoleWitness.flatMap((page,pageIndex)=>(page.boxes.body?.children??[]).map(child=>({...child,pageIndex})));
    const exactBody=body.length===bodyWitness.length&&body.every((b,i)=>b.kind==="paragraph"&&!b.list&&normalize(b.runs.map(r=>r.text).join(""))===normalize(bodyWitness[i].text));

    if(supported&&recipient.length&&body.length&&boxes.recipient&&boxes.body&&(!sender.length||boxes.sender)){
      const next:DocBlock[]=[];
      const set=(p:Paragraph,lineHeight:number,size?:number)=>{
        p.beforeMm=0;p.afterMm=0;p.lineHeight=1.45;
        if(size!==undefined)for(const r of p.runs)r.style.sizePt=size;
        p.minimumLineHeightPt=lineHeight;delete p.exactLineHeightPt;delete p.fontLineHeightFactor;
      };
      const addSpace=(id:string,mm:number)=>{if(mm>.05)next.push({kind:"spacer",id,heightMm:mm});};
      const roleGroups=[["sender",sender],["recipient",recipient],["date",date],["subject",subject],["salutation",salutation]] as const;
      let origin=boxes.sender?.y??boxes.recipient.y;
      // A larger first-page header physically reserves its full height in Word.
      // Separate the measured first/continuation body only at an actual paragraph
      // seam; otherwise a shared margin plus spacer double-counts the header.
      const footerScoped=letter.chrome.footerMode==="details"&&exactBody&&letterRoleWitness.length>1;
      const marginScoped=(!!originalLetterMargins||explicitLetterTop!==undefined)&&exactBody&&letterRoleWitness.length>1;
      const separated=(!!letter.chrome.headerDifferentFirstPage||footerScoped||marginScoped)&&exactBody&&letterRoleWitness.length>1;
      if(footerScoped)native.footerPageScoped=true;
      const initialTop=separated?origin:Math.min(origin,...letterRoleWitness.map(w=>w.region.y));
      const ordinaryModernOpening=letter.design.template==="modern"&&source.settings.cvLayout==="classic"&&
        letter.geometry.effectiveHeaderMode==="contact"&&ordinaryContactLetter&&letterRoleWitness.length===1&&
        exactBody&&!originalLetterMargins&&explicitLetterTop===undefined&&!customFooterGeometry(letter.chrome);
      // The single-page stock Modern roles use the measured physical
      // opening with a smaller native ascent reserve.
      native.page.margins={...native.page.margins,top:Math.max(0,initialTop-(ordinaryModernOpening?1:2.5)),left,right,bottom:first.region.bottomMm??letter.geometry.content.bottom};
      delete native.layout.pagination;
      if([...native.header,...native.firstHeader??[]].every(p=>p.runs.every(r=>!r.text.trim())))native.page.headerDistanceMm=0;
      if(boxes.footer)native.page.footerDistanceMm=Math.max(0,297-boxes.footer.y-boxes.footer.h);
      if(!boxes.footer&&!letterRoleWitness.some(w=>w.boxes.footer||w.boxes.attachments&&letter.geometry.requestedFooterMode==="attachments")){
        native.footer=[];if(native.firstFooter)native.firstFooter=[];native.page.footerDistanceMm=0;
      }
      for(const story of new Set([native.header,native.firstHeader??[]]))for(const p of story)for(const r of p.runs)
        if(source.letter.design.senderTypography?.font)r.style.font=wordFont(source.letter.design.senderTypography.font,r.style.font);
      for(const story of new Set([native.footer,native.firstFooter??[]]))for(const p of story)for(const r of p.runs)
        if(source.letter.design.attachmentsFont&&letter.geometry.requestedFooterMode==="attachments")r.style.font=wordFont(source.letter.design.attachmentsFont,r.style.font);
      if(boxes.header&&letter.geometry.effectiveHeaderMode==="contact"&&!letter.chrome.headerDifferentFirstPage){
        const h=boxes.header,stories=new Set([native.header,native.firstHeader??[]]);
        for(const story of stories){
          if(story.length===5&&h.children.length===3&&story.every(p=>p.runs.length===1)){
            const [name,address,place,phone,email]=story;
            const separator={dot:" · ",icons:" · ",slash:" / ",pipe:" | ",space:"    "}[letter.chrome.headerInlineSeparator??"dot"];
            const pair=(a:Paragraph,b:Paragraph)=>({...a,id:a.id+".row",fieldControls:true,controlPlacement:"field-runs" as const,
              runs:[{...a.runs[0],fieldId:a.id},{id:a.id+".sep",text:separator,style:a.runs[0].style},{...b.runs[0],fieldId:b.id}]});
            story.splice(0,story.length,name,pair(address,place),pair(phone,email));
          }
          for(const [i,p] of story.entries()){
            set(p,h.lineHeightPt,h.fontSizePt);p.indentMm=h.x-left;p.align="left";
            if(i===0&&story.length===3){p.afterMm=.2;for(const r of p.runs)r.style.bold=true;}
          }
        }
        native.page.headerDistanceMm=Math.max(0,h.y);
      }
      // Text-layer baseline of Word differs from the browser's line box.
      // Start the editable flow slightly above the measured line-box origin.
      addSpace("letter.role-gap.opening",origin-initialTop);
      for(const [key,rows] of roleGroups){
        const box=boxes[key];if(!box||!rows.length)continue;
        // The bold subject's native font ascent is around two millimetres
        // above its measured Web line box in the editable footer flow.
        // Shift just the default unruled subject, recovering the same amount
        // from the next gap so body/closing and page seams remain unchanged.
        const subjectLead=key==="subject"&&(customFooterGeometry(letter.chrome)||!!originalLetterMargins&&letterRoleWitness.length===1&&exactBody||letter.design.template==="modern"&&source.settings.cvLayout==="classic"&&letter.geometry.effectiveHeaderMode==="contact")&&
          !source.letter.design.subjectTypography&&!rows.some(p=>p.ruleColor)?1:0;
        addSpace("letter.role-gap."+key,box.y-origin+subjectLead);
        const lh=box.lineHeightPt;
        for(const p of rows){
          set(p,lh,box.fontSizePt);p.keepNext=false;
          const role=key==="sender"?source.letter.design.senderTypography:key==="recipient"?source.letter.design.recipientTypography:key==="subject"?source.letter.design.subjectTypography:undefined;
          if(key==="date")for(const r of p.runs)r.style.color=nativeHex(letter.palette.muted,"666666");
          if(role?.color)for(const r of p.runs)r.style.color=nativeHex(role.color,"111111");
        }
        const height=box.children.length?box.children.reduce((sum,c)=>sum+c.h,0):rows.length*lh*25.4/72;
        origin=Math.max(origin,box.y)+height+subjectLead;
        const last=rows.at(-1)!;
        if(last.ruleColor){
          const color=last.ruleColor;delete last.ruleColor;
          const heightMm=box.rule?.h??.265;
          const gapMm=box.rule?Math.max(0,Math.min(10,box.rule.y-(box.y+height))):4;
          last.bottomRule={color:compositeTextColor(color,letter.paper.slice(1),.72),gapMm,heightMm};
          origin+=gapMm+heightMm;
        }
        next.push(...rows);
      }
      addSpace("letter.role-gap.body",boxes.body.y-origin);
      const bodySize=source.letter.design.bodyFontSizePt??10.5;
      for(const b of walkBlocks(body))if(b.kind==="paragraph"){
        b.beforeMm=0;b.afterMm=0;b.lineHeight=1.55;
        b.minimumLineHeightPt=Math.max(bodySize,...b.runs.map(r=>r.style.sizePt))*1.55;
        delete b.exactLineHeightPt;delete b.fontLineHeightFactor;
        if(b.runs.length===1&&b.runs[0].text==="\n")b.runs[0].text="";
        b.keepLines=true;b.keepNext=false;
      }
      if(exactBody&&letter.geometry.effectiveHeaderMode==="contact"){
        // Browser and Word may differ by one final word on a narrow line.
        // Keep the measured orphan line as a native editable soft break,
        // but never rewrite rich runs, lists, fields or the saved dossier.
        for(const [i,b] of body.entries()){
          const witness=bodyWitness[i],at=witness.trailingWordStart;
          if(b.kind==="paragraph"&&b.runs.length===1&&at&&b.runs[0].text===witness.text)
            b.runs[0].text=witness.text.slice(0,at)+"\n"+witness.text.slice(at);
        }
      }
      if(exactBody&&letterRoleWitness.length>1){
        for(const [i,b] of body.entries()){
          if(i>0&&bodyWitness[i].pageIndex!==bodyWitness[i-1].pageIndex){
            const pageIndex=bodyWitness[i].pageIndex;
            const seam=footerScoped||marginScoped||separated&&pageIndex===1;
            next.push({kind:"page-break",id:footerScoped?"letter.role.footer.page."+pageIndex:marginScoped?"letter.margin.page."+(pageIndex+1):seam?"letter.role.page.2":"letter.role-page:"+pageIndex,pageBreakBefore:true,
              ...(seam?{continuationMargin:{leftMm:left,rightMm:right,topMm:Math.max(0,letterRoleWitness[pageIndex].region.y-2.5),bottomMm:letterRoleWitness[pageIndex].region.bottomMm??letter.geometry.content.bottom}}:{})});
            if(!separated)addSpace("letter.role-continuation-gap:"+i,Math.max(0,letterRoleWitness[pageIndex].region.y-initialTop));
          }
          next.push(b);
        }
      }else next.push(...body);
      for(const [key,rows,gap] of [["closing",closing,letter.closingGap],["signature",signature,letter.signatureGap],["attachments",attachments,9]] as const){
        if(!rows.length)continue;
        const box=letterRoleWitness.find(w=>w.boxes[key])?.boxes[key];
        if(!box){if(key!=="attachments"||letter.geometry.requestedFooterMode!=="attachments")next.push(...rows);continue;}
        for(const [i,p] of rows.entries()){set(p,box.lineHeightPt,box.fontSizePt);p.beforeMm=i===0?gap:0;p.keepNext=i<rows.length-1;}
        next.push(...rows);
      }
      native.blocks=next;
    }
  }
  // A distinct continuation margin cannot be represented by the opening
  // section's single margin. Insert native section seams only where the
  // measured browser paragraphs map exactly; keep floats on the opening.
  // No saved legacy fields are combined or migrated.
  if(modernFloat&&modernPlainFlow&&letter&&letterRoleWitness?.length&&(!part||part==="letter")){
    const native=model.letter;
    const body=native.blocks.filter((b):b is Paragraph=>b.kind==="paragraph"&&b.id.startsWith("letter.body.paragraph:"));
    const witness=letterRoleWitness.flatMap((p,pageIndex)=>(p.boxes.body?.children??[]).map(c=>({...c,pageIndex})));
    const norm=(s:string)=>s.replace(/\s+/g," ").trim();
    if(body.length===witness.length&&body.every((b,i)=>norm(b.runs.map(r=>r.text).join(""))===norm(witness[i].text))){
      // Word's fallback font packs more words beside the two floats.
      // Preserve measured wraps only where the browser text shares the
      // opening image band and remains a single plain editable run.
      const floatIds=new Set(letter.images.filter(i=>i.box.placement!=="free").map(i=>i.id));
      const maxImageEnd=Math.max(...(contactHeaderWitness?.letterImages??[]).filter(i=>floatIds.has(i.id)).map(i=>i.y+i.h),0)+10;
      for(const [idx,b] of body.entries()){
        const w=witness[idx];
        if(w.pageIndex!==0||w.y>=maxImageEnd||b.runs.length!==1||b.runs[0].text!==w.text||!w.lineStarts?.length)continue;
        let text=w.text;
        for(const at of [...w.lineStarts].reverse()){
          if(at>0&&/\s/.test(text[at-1]))text=text.slice(0,at-1)+"\n"+text.slice(at);
        }
        b.runs[0].text=text;
      }
      const seams=new Map<DocBlock,DocBlock>();
      for(let i=1;i<body.length;i++){
        const page=witness[i].pageIndex;
        if(page===witness[i-1].pageIndex)continue;
        const r=letterRoleWitness[page].region;
        seams.set(body[i],{kind:"page-break",id:"letter.margin.page."+(page+1),pageBreakBefore:true,
          continuationMargin:{leftMm:r.x,rightMm:210-r.x-r.w,topMm:Math.max(0,r.y-2.5),bottomMm:r.bottomMm??letter.geometry.content.bottom}});
      }
      if(seams.size>0&&seams.size===letterRoleWitness.length-1){
        native.blocks=native.blocks.flatMap(b=>seams.has(b)?[seams.get(b)!,b]:[b]);
        delete native.layout.pagination;
      }
    }
  }
  const chromeOpening=profiledClassicSurface?.chromePages[0]??supportedAuthoredCv(project)?.chromePages[0]??authored?.chromePages[0];
  if(contactHeaderWitness){
    const opening=chromeOpening;
    if((!part||part==="cv")&&opening){
      projectCustomContactHeader(model.cv,opening,contactHeaderWitness.cv,projectCvFlow||citrusMeasured||!!authored?.template);
      if(citrusMeasured&&contactHeaderWitness.cv?.[0]){
        const h=contactHeaderWitness.cv[0];
        for(const rows of new Set([model.cv.header,model.cv.firstHeader??[]]))for(const p of rows){
          p.exactLineHeightPt=h.lineHeightPt;delete p.minimumLineHeightPt;p.beforeMm=0;p.afterMm=0;
        }
        model.cv.page.headerDistanceMm=Math.max(0,h.y);
      }
      // Word expands a small recurring top margin to fit the opening header.
      // The first-only lead must not reserve that same physical height twice.
      const first=contactHeaderWitness.cv?.[0],native=model.cv;
      if(opening.chrome.headerDifferentFirstPage&&opening.design?.template==="modern"&&opening.chrome.headerMode==="contact"&&
        (opening.chrome.headerHeightMm??32)===32&&opening.chrome.headerFontSizePt===14&&opening.chrome.footerMode==="compact"&&
        !opening.chromeContent.footerTitle&&!opening.chromeContent.footerText){
        // The compact stock band has no label. It must not steal a native
        // line of footer clearance simply because the next header differs.
        native.footer=[];if(native.firstFooter)native.firstFooter=[];native.page.footerDistanceMm=0;
        if(native.layout.mode==="sidebar"&&hasReducedContinuationHeader(opening.chrome,1))
          // The editable nested date table owns a closing boundary; its 2mm
          // guard must not displace a complete final row above the empty band.
          native.page.margins.bottom=Math.max(3,native.page.margins.bottom-2);
      }
      const classic=profiledClassicSurface??supportedAuthoredCv(project);
      if(footerWitness?.headers?.cv?.some(h=>h?.measured)&&native.layout.mode==="classic"&&classic&&"mainText" in classic&&
        !source.settings.margins?.cv&&!opening.chrome.headerDifferentFirstPage&&contactHeaderWitness.cv?.length===1&&
        native.page.margins.top>classic.mainText.topMm+3){
        // The existing flow includes a header reserve which has already
        // been measured and is now page-anchored. Use the authored body origin.
        native.page.margins.top=classic.mainText.topMm;
      }
      if(!projectCvFlow&&(customHeaderGeometry(opening.chrome)||customFooterGeometry(opening.chrome))&&native.layout.mode==="classic"&&classic&&"mainText" in classic&&!native.blocks.some(b=>b.kind==="page-break"&&b.continuationMargin)){
        const seam=contactHeaderWitness.cvSeam;
        const blockIndex=seam?native.blocks.findIndex(b=>b.kind==="section"&&b.id==="cv.section."+seam.key):-1;
        const section=native.blocks[blockIndex];
        const norm=(v:string)=>v.replace(/\s+/g," ").trim();
        const whole=seam?.whole&&section?.kind==="section"&&!!section.heading&&
          norm(section.heading.runs.map(r=>r.text).join("")).toLowerCase()===norm(seam.heading??"").toLowerCase();
        const split=seam&&section?.kind==="section"&&seam.index>0&&seam.index<section.blocks.length&&section.blocks.length===seam.titles.length&&
          section.blocks.every((entry,i)=>entry.kind==="entry"&&walkBlocks([entry]).some(p=>p.kind==="paragraph"&&p.id.endsWith(".title")&&norm(p.runs.map(r=>r.text).join(""))===norm(seam.titles[i])));
        if(seam&&section?.kind==="section"&&(whole||split)){
          const firstBox=classic.mainText,nextBox=classic.continuationGeometry.mainText;
          const rightMm=210-nextBox.leftMm-nextBox.widthMm;
          if(Math.min(nextBox.leftMm,rightMm)>=15){
            // Exact source-entry boundary witnessed in the actual Web CV.
            // A new native section owns its continuation margin, preserving
            // the editable row and avoiding a duplicate heading.
            const pageBreak:DocBlock={kind:"page-break",id:"cv.measured.chrome.page.2",pageBreakBefore:true,continuationMargin:{
              leftMm:nextBox.leftMm,rightMm,topMm:nextBox.topMm,bottomMm:nextBox.bottom}};
            if(whole)native.blocks.splice(blockIndex,0,pageBreak);
            else{
              const firstSection={...section,blocks:section.blocks.slice(0,seam.index)};
              const continuation={...section,id:section.id+".continuation",heading:undefined,startPage:1 as const,blocks:section.blocks.slice(seam.index)};
              native.blocks.splice(blockIndex,1,firstSection,pageBreak,continuation);
            }
            native.blocks=native.blocks.filter(b=>b.id!=="cv.firstPageLead");
            delete native.layout.pagination;
            native.page.margins.top=firstBox.topMm;
            native.page.margins.bottom=firstBox.bottom;
          }
        }else if(opening.chrome.headerDifferentFirstPage&&first&&classic.template==="citrus"&&hasReducedContinuationHeader(opening.chrome,1)){
          const firstMm=classic.mainText.topMm,continuationMm=classic.continuationGeometry.mainText.topMm;
          if(firstMm>=continuationMm){
            applyFlowPageTops(native,{firstMm,continuationMm});
            native.page.margins.bottom=Math.max(classic.mainText.bottom,classic.continuationGeometry.mainText.bottom);
          }
        }
      }
      if(customFooterGeometry(opening.chrome)&&native.layout.mode==="classic"&&classic&&"mainText" in classic&&classic.template==="monoLuxe"&&contactHeaderWitness.cv?.length===1){
        // Stock contact headings had a measured +1.8mm lead in Writer.
        // Match the one-sheet reference before reserving the taller footer.
        native.page.margins.top=Math.max(0,classic.mainText.topMm-1.5);
        for(const row of walkBlocks(native.blocks))if(row.kind==="paragraph"&&/^cv\.section\..+\.heading$/.test(row.id))
          row.beforeMm=Math.max(0,row.beforeMm-.2);
        const references=native.blocks.find(b=>b.kind==="section"&&b.id==="cv.section.referenzen");
        if(references?.kind==="section")for(const row of walkBlocks(references.blocks))if(row.kind==="paragraph"){row.afterMm=0;row.beforeMm=0;row.lineHeight=Math.min(row.lineHeight,1.08);}
      }
      if(opening.chrome.headerDifferentFirstPage&&first){
        const duplicate=Math.max(0,first.y+first.h+.4-native.page.margins.top);
        const table=native.blocks.find(b=>b.kind==="table"&&b.id==="cv.sidebar");
        if(duplicate>0&&table?.kind==="table"&&table.bodyBoundaryLeadByCellMm)
          table.bodyBoundaryLeadByCellMm=table.bodyBoundaryLeadByCellMm.map((lead,index)=>index===1?lead:Math.max(0,lead-duplicate));
        else if(duplicate>0){
          const lead=native.blocks.find(b=>b.kind==="spacer"&&b.id==="cv.firstPageLead");
          if(lead?.kind==="spacer")lead.heightMm=Math.max(0,lead.heightMm-duplicate);
        }
      }
    }
    if((!part||part==="letter")&&letter){
      if(letter.design.template==="modern"&&customContactHeader(letter.chrome)&&!letter.chrome.headerDifferentFirstPage&&contactHeaderWitness.letter?.[0]){
        const foot=model.letter.footer,firstFoot=model.letter.firstFooter;
        matchNativePlainStationeryPaint(model.letter,letter,true,true);
        if(letterRoleWitness?.some(w=>w.boxes.footer)){model.letter.footer=foot;if(firstFoot)model.letter.firstFooter=firstFoot;}
      }
      projectCustomContactHeader(model.letter,letter,contactHeaderWitness.letter,!!originalLetterMargins||explicitLetterTop!==undefined);
    }
  }
  if((!part||part==="letter")&&letter?.design.template==="citrus"&&(letter.chrome.headerDifferentFirstPage||customFooterGeometry(letter.chrome))&&!letter.chrome.headerBackgroundColor){
    const continuation=letter.chrome.headerDifferentFirstPage?modernAuthoredLetter(project,1):undefined;
    matchNativeCitrusLetterPaint(model.letter,letter,continuation);
  }
  // Two stock surfaces share the authored page paint, not a guessed
  // reserve-sized native band. Reuse the accepted per-template vector
  // renderer for both stories; text remains in the original Word stories.
  const pageSpecificStockPaint=(target:DocumentPart,first:any,follow:any)=>{
    if(!first||!follow||!first.chrome.headerDifferentFirstPage||first.chrome.headerBackgroundColor||
      !["compact","none"].includes(first.geometry.effectiveFooterMode)||
      ["modern","human","citrus"].includes(first.design?.template))return;
    const paints:DecorativeShape[]=[];
    for(const [model,repeat] of [[first,"first"],[follow,"continuation"]] as const){
      const copy=structuredClone(target),previous=copy.headerShapes;
      matchNativePlainStationeryPaint(copy,{...model,paper:model.paper??model.palette?.paper??"#ffffff",
        chrome:{...model.chrome,headerDifferentFirstPage:false}},true,true,true);
      if(copy.headerShapes===previous||!copy.headerShapes?.length)return;
      paints.push(...copy.headerShapes.filter(a=>!a.repeat||a.repeat===repeat).map(a=>({...a,id:a.id+"."+repeat,repeat})));
    }
    target.artwork=[];target.headerShapes=paints;target.paintOrder="layer";target.pagePaintComposition="single-asset";
    if(target.firstHeader)for(const p of target.firstHeader)for(const r of p.runs)r.style.color=nativeHex(first.headerInk,"FFFFFF");
    for(const p of target.header)for(const r of p.runs)r.style.color=nativeHex(follow.headerInk,"FFFFFF");
  };
  if(!part||part==="letter")pageSpecificStockPaint(model.letter,letter,letter?.chrome.headerDifferentFirstPage?modernAuthoredLetter(project,1):null);
  if(!part||part==="cv"){
    const surface=profiledClassicSurface??supportedAuthoredCv(project)??authored;
    if(surface?.layout==="classic"||surface&&"mainText" in surface)
      pageSpecificStockPaint(model.cv,chromeOpening,surface.chromePages[1]);
  }
  // The explicit surface is the user's choice, not an additional visual
  // motif. Place it above stock artwork but keep all native header text.
  const customAppearance=(native:DocumentPart,opening:any,continuation:any)=>{
    if(!opening)return;
    const o=opening.chrome;
    const stockFlat=o.headerDifferentFirstPage&&!o.headerBackgroundColor&&["modern","human"].includes(opening.design?.template);
    if(o.headerBackgroundColor||stockFlat){
      if(customHeaderGeometry(o)){
        // Legacy native reserve-sized header is not the painted surface. In
        // a different-first-page section it also leaks onto later pages.
        native.artwork=native.artwork.filter(a=>a.id!==native.id+".artwork.header"&&!a.id.startsWith(native.id+".artwork.band."));
        native.headerShapes=native.headerShapes?.filter(a=>!a.id.startsWith(native.id+".standalone.brief.header"));
      }
      const surfaces=o.headerDifferentFirstPage
        ? [{model:opening,repeat:"first" as const},{model:continuation,repeat:"continuation" as const}]
        : [{model:opening,repeat:undefined}];
      for(const {model,repeat} of surfaces){
        if(!model||model.geometry.effectiveHeaderMode==="none"||model.headerHeight<=0)continue;
        const band:DecorativeShape={kind:"decorative-shape",id:native.id+".standalone.explicit-header-color"+(repeat?"."+repeat:""),semanticText:false,shape:"rect",
          xMm:0,yMm:0,widthMm:210,heightMm:model.headerHeight,radiusMm:0,opacity:1,...(repeat?{repeat}:{}),
          fill:{color:nativeHex(o.headerBackgroundColor??model.header,"334155"),...(o.headerGradientColor?{endColor:nativeHex(o.headerGradientColor,"FFFFFF"),angleDeg:90}:{})},stroke:{color:"000000",widthMm:0}};
        native.headerShapes=[...(native.headerShapes??[]),band];
        native.paintOrder="layer";native.pagePaintComposition="single-asset";
      }
    }
    if(o.headerBackgroundColor||o.headerTextColor||stockFlat){
      const story=native.firstHeader;
      if(story)for(const row of story)for(const run of row.runs)run.style.color=nativeHex(opening.headerInk,"FFFFFF");
      for(const row of native.header)for(const run of row.runs)run.style.color=nativeHex(continuation?.headerInk??opening.headerInk,"FFFFFF");
    }
  };
  if(!part||part==="letter")customAppearance(model.letter,letter,letter?.chrome.headerDifferentFirstPage?modernAuthoredLetter(project,1):letter);
  if(!part||part==="cv")customAppearance(model.cv,chromeOpening,(profiledClassicSurface??supportedAuthoredCv(project)??authored)?.chromePages[1]);
  // The Web witness gives editable column tracks, avoiding inconsistent
  // balancing of a single rich paragraph in Word-compatible editors.
  if(!part||part==="letter"){
    let witnessIndex=0;
    const projectLetterColumns=(blocks:DocBlock[]):DocBlock[]=>blocks.map(block=>{
      if(block.kind==="column-flow"){
        const witness=letterColumns?.[witnessIndex++],paragraph=block.blocks[0];
        if(!witness||witness.count!==block.count||paragraph?.kind!=="paragraph"||block.blocks.length!==1)
          throw Error("Die Briefspalten konnten nicht sicher in Word übernommen werden. PDF bleibt verfügbar.");
        const original=paragraph.runs.map(r=>r.text).join("");
        if(witness.strings.join("")!==original)
          throw Error("Die Briefspalten stimmen nicht mit dem gespeicherten Text überein. PDF bleibt verfügbar.");
        const width=model.letter.page.widthMm-model.letter.page.margins.left-model.letter.page.margins.right;
        const gap=witness.gapMm;
        const track=(width-gap*(block.count-1))/block.count;
        if(!Number.isFinite(track)||track<20||gap<0)
          throw Error("Die Briefspalten sind zu schmal für Word.");
        const cells:DocBlock[][]=[],widths:number[]=[];
        let offset=0;
        for(const [index,text] of witness.strings.entries()){
          const end=offset+text.length;
          let position=0;const runs:TextRun[]=[];
          for(const run of paragraph.runs){
            const start=position;position+=run.text.length;
            if(position>offset&&start<end)runs.push({...run,id:run.id+".col"+index,text:run.text.slice(Math.max(0,offset-start),Math.min(run.text.length,end-start))});
          }
          const flow:Paragraph={...paragraph,id:paragraph.id+".col"+index,runs,afterMm:0,align:"left",...(index>0?{list:undefined,listGroupId:undefined}:{})};
          if(index>0){cells.push([]);widths.push(gap);}
          cells.push(runs.length?[flow]:[]);widths.push(track);offset=end;
        }
        return {kind:"table",id:block.id,widths:widths.map(v=>v/width),columnWidthsMm:widths,rows:[{cells,keepTogether:true}],decoration:{borderColor:"FFFFFF",borderWidthMm:0,paddingXMm:0,paddingYMm:0},afterMm:paragraph.afterMm};
      }
      if(block.kind==="group")return {...block,blocks:projectLetterColumns(block.blocks)};
      if(block.kind==="table"&&block.id.startsWith("letter.body.paragraph:")){
        const size=source.letter.design.bodyFontSizePt??10.5,ink=(letter?.design.textColor??"#111111").replace(/^#/,"");
        return {...block,decoration:{borderColor:compositeTextColor(ink,"FFFFFF",.38),borderWidthMm:.265,paddingXMm:size*25.4/72*.42,paddingYMm:size*25.4/72*.28},innerBorders:true,afterMm:size*25.4/72*.75,rows:block.rows.map(row=>({...row,minimumHeightMm:size*25.4/72*2}))};
      }
      return block;
    });
    model.letter.blocks=projectLetterColumns(model.letter.blocks);
    if(witnessIndex!==(letterColumns?.length??0))throw Error("Die Briefspalten konnten nicht vollständig in Word übernommen werden.");
  }
  for(const scope of projectedScopes){
    const native=model[scope];
    native.firstHeader??=structuredClone(native.header);
    native.header=[];
    const keepFirstOnly=(paint:{id:string;yMm:number;heightMm:number;repeat?:"first"|"continuation"})=>
      /(?:artwork\.(?:header|band\.)|(?:compact|brief)\.header|standalone\.explicit-header|\.masthead(?:$|\.)|citrus\.(?:contact|ring)(?:$|\.))/.test(paint.id);
    // Keep the reviewed first sheet's paint unchanged. Only the header
    // surface is first-only; full-sheet rails, paper and footer still repeat.
    const separate=<T extends {id:string;yMm:number;heightMm:number;repeat?:"first"|"continuation"}>(items:T[])=>items.flatMap(item=>
      keepFirstOnly(item)?item.repeat==="continuation"?[]:[{...item,repeat:"first" as const}]:[item]);
    native.artwork=separate(native.artwork);
    if(native.headerShapes)native.headerShapes=separate(native.headerShapes);
  }
  let footerMeasured=false;
  if(footerWitness){
    if((!part||part==="cv")&&chromeOpening)footerMeasured=projectMeasuredFooter(model.cv,chromeOpening,footerWitness.cv,[])||footerMeasured;
    if((!part||part==="letter")&&letter)footerMeasured=projectMeasuredFooter(model.letter,letter,footerWitness.letter,letter.attachments)||footerMeasured;
    if((!part||part==="cv")&&chromeOpening)footerMeasured=projectMeasuredChromeDetails(model.cv,chromeOpening,footerWitness.headers?.cv,footerWitness.cv)||footerMeasured;
    if((!part||part==="letter")&&letter)footerMeasured=projectMeasuredChromeDetails(model.letter,letter,footerWitness.headers?.letter,footerWitness.letter)||footerMeasured;
    const seam=contactHeaderWitness?.sidebarSeam;
    if((!part||part==="cv")&&model.cv.layout.mode==="sidebar"&&footerWitness.headers?.cv?.some(h=>h?.measured)&&
        chromeOpening?.chrome.footerMode==="details"&&seam&&!source.settings.margins?.cv&&seam.nextEnd<235&&
        Number.isFinite(seam.lastEnd)&&seam.lastEnd>235){
      // The full measured first-page row must remain together. A narrow
      // rounding difference in the continuous native table can otherwise
      // leave one additional dated row on page 1. Reserve from its measured
      // actual boundary, only when page 2 has ample remaining space.
      const desired=297-(seam.lastEnd+2);
      model.cv.page.margins.bottom=Math.max(model.cv.page.margins.bottom,Math.min(model.cv.page.margins.bottom+12,desired));
    }
  }
  if(projectCvFlow&&contactHeaderWitness?.cvFlow){
    const seedTop=model.cv.page.margins.top;
    footerMeasured=projectMeasuredCvMargins(model.cv,(originalHalfLayouts.length||originalFreeLayouts.length||originalPersonFree||originalPersonFlow)?[contactHeaderWitness.cvFlow[0]]:contactHeaderWitness.cvFlow)||footerMeasured;
    if(citrusMeasured&&contactHeaderWitness.cvFlow.length===1)model.cv.page.margins.top=seedTop;
    if(halfMarginSeed&&seedCv&&"mainText" in seedCv&&model.cv.layout.mode==="classic"){
      const delta=halfMarginSeed.top-seedCv.mainText.topMm;
      if(Number.isFinite(delta))model.cv.page.margins.top=Math.max(0,seedTop+delta);
    }
  }
  if(!freeCvPhoto&&(!part||part==="cv")&&model.cv.layout.mode==="classic"&&contactHeaderWitness?.cvPhoto&&
      (source.settings.sidebarSide==="right"||source.settings.cvPhotoPlacement?.mode==="right"||source.settings.cvPhotoPlacement?.mode==="left")){
    const photo=model.cv.blocks.find(b=>b.kind==="image"&&b.id==="cv.person.photo");
    const measured=contactHeaderWitness.cvPhoto,body=model.cv.page.margins;
    if(photo?.kind==="image"&&(photo.placement==="right"||photo.placement==="left")&&Math.abs(measured.w-photo.widthMm)<=8&&measured.w>=15&&measured.w<=60){
      // Some artistic identity rows are narrower than the document body.
      // Keep the editable picture aligned with the authored browser header.
      const inset=photo.placement==="right"?210-body.right-measured.x-measured.w:measured.x-body.left;
      if(inset>=-.05&&inset<=95){
        photo.widthMm=measured.w;
        if(photo.placement==="right")photo.rightInsetMm=Math.max(0,inset);
        else photo.leftInsetMm=Math.max(0,inset);
      }
    }
  }

  if(letter&&(!part||part==="letter")){
    for(const input of letter.images){
      const box=input.box,explicit=["left","right","free"].includes((input as any).placement);
      const picture=walkBlocks(model.letter.blocks).find(b=>b.kind==="image"&&b.id==="letter.image:"+input.id);
      if(picture?.kind!=="image"||!explicit)continue;
      if(box.placement==="free"){
        const measured=contactHeaderWitness?.letterImages?.find(i=>i.id===input.id);
        if(!measured||measured.x<0||measured.y<0||measured.x+measured.w>210.1||measured.y+measured.h>297.1)
          throw Error("Das frei platzierte Bild liegt nicht vollständig auf der ersten Briefseite. Verschiebe es auf das Blatt.");
        Object.assign(picture,{placement:"free",coordinateOrigin:"page",wrapMode:"none",xMm:measured.x,yMm:measured.y,widthMm:measured.w,maxHeightMm:297,gapMm:0});
        delete picture.leftInsetMm;delete picture.rightInsetMm;delete picture.letterWrapTopMm;
      }else{
        // Explicit image controls own both the horizontal text gutter and
        // the top reserve; the historic outer 3 mm remains unchanged.
        picture.placement=box.placement;picture.widthMm=box.widthMm;picture.gapMm=box.gapMm;picture.letterWrapTopMm=box.topMm;
        if(modernFloat&&modernPlainFlow){
          // CSS float margin starts at the body line-box; native drawing
          // offsets are relative to the preceding text baseline instead.
          picture.yMm=box.topMm+1.5;picture.letterWrapTopMm=box.topMm+1.5;
        }
        if(box.placement==="left"){picture.leftInsetMm=3;delete picture.rightInsetMm;}
        else{picture.rightInsetMm=3;delete picture.leftInsetMm;}
      }
    }
  }
  let laterFreeCvPhoto:ImageBlock|undefined;
  if(freeCvPhoto&&(!part||part==="cv")){
    if(separatePersonPortrait){
      // Remove the temporary auto-portrait used for body calibration;
      // the actual user's separate portrait is inserted once below.
      const strip=(items:DocBlock[]):DocBlock[]=>items.filter(b=>{
        if(b.kind==="image"&&b.id==="cv.person.photo")return false;
        if(b.kind==="table")for(const row of b.rows)row.cells=row.cells.map(strip);
        else if(b.kind==="entry"||b.kind==="section"||b.kind==="group")b.blocks=strip(b.blocks);
        return true;
      });
      model.cv.blocks=strip(model.cv.blocks);
    }
    const {style,physicalX,place,source:imageSource}=freeCvPhoto;
    const box={x:physicalX,y:place.yMm,w:place.widthMm,h:place.widthMm*style.ratio};
    const border=style.style.borderWidth;
    if(box.x-border<-.01||box.y-border<-.01||box.x+box.w+border>210.01||box.y+box.h+border>297.01)
      throw Error("Das frei platzierte CV-Foto liegt teilweise ausserhalb der A4-Seite. Verschiebe es für Word vollständig aufs Blatt.");
    const image:ImageBlock={kind:"image",id:"cv.person.photo",source:imageSource,alt:"Bewerbungsfoto",
      widthMm:box.w,maxHeightMm:297,placement:"free",coordinateOrigin:"page",wrapMode:"none",
      xMm:box.x,yMm:box.y,gapMm:0,frame:{heightRatio:style.ratio,radiusMm:style.style.shape==="circle"?999:1.5,
      zoom:style.style.zoom,xPct:style.style.x,yPct:style.style.y,borderWidthMm:border,borderColor:nativeHex(style.color,"000000")}};
    // Anchor outside the first continuous sidebar row, avoiding Writer's
    // cell-relative offset. Classic uses the first real text paragraph.
    if(freeCvPhoto.page>1){laterFreeCvPhoto=image;}
    else if(model.cv.layout.mode==="sidebar"){
      image.nativeOwner="page-picture";image.standalonePageAnchor=true;image.standaloneFreeOverlay=true;
      image.measuredPageAnchor=true;image.verticalOrigin="margin";
      image.sourceLayout={xMm:box.x,yMm:box.y,widthMm:box.w,minimumHeightMm:box.h};
      const firstTable=model.cv.blocks.findIndex(b=>b.kind==="table"&&b.bodyBoundary==="section-start");
      if(firstTable<0)throw Error("Die freie CV-Fotoposition benötigt einen unterstützten Seitenaufbau.");
      model.cv.blocks.splice(firstTable,0,image);
    }else model.cv.blocks.unshift(image);
  }
  if(freeCover){
    const custom=freeCover.blocks.filter(b=>b.custom);
    model.cover.blocks.push(...standaloneFreeNativeBlocks(model.cover,custom as any,freeWitness??[],freeCover.colors.bg,1,compatibilityWarnings));
  }
  if(freeCv)attachStandaloneInteriorFreeElements(model.cv,freeCv.blocks as any,freeWitness??[],freeCv.colors.bg,compatibilityWarnings);
  if(freeLetter)attachStandaloneInteriorFreeElements(model.letter,freeLetter.blocks as any,freeWitness??[],freeLetter.colors.bg,compatibilityWarnings);
  // The explicit choice is independent of template default painting. Do this
  // after native calibration so a stock profile cannot restore an old border.
  const halfKeys=new Set([...originalHalfLayouts,...originalFreeLayouts].map(([key])=>"cv.section."+key+".heading"));
  if(halfKeys.size&&contactHeaderWitness?.cvRubricRules){
    for(const section of walkBlocks(model.cv.blocks))if(section.kind==="section"&&section.heading&&halfKeys.has(section.heading.id)){
      const free=contactHeaderWitness?.cvFlow?.flatMap(p=>p.free??[]).find(r=>section.heading!.id==="cv.section."+r.key+".heading");
      section.width=free?"full":"half";
      if(section.heading.flowSurface){
        const lane=free?.w??(model.cv.page.widthMm-model.cv.page.margins.left-model.cv.page.margins.right-6)/2;
        section.heading.flowSurface.rowWidthMm=lane;
        section.heading.flowSurface.widthMm=Math.min(section.heading.flowSurface.widthMm,lane);
      }
    }
  }
  const halfMeasured=halfKeys.size>0&&!!contactHeaderWitness?.cvRubricRules;
  if(halfMarginSeed){
    // The seed's default full-width decoration must never overrun the
    // user's revised text track. The real authored stroke is the authority.
    for(const h of walkBlocks(model.cv.blocks)){
      if(h.kind!=="paragraph"||h.role!=="heading"||halfKeys.has(h.id)||!/^cv[.]section[.].+[.]heading$/.test(h.id))continue;
      const w=contactHeaderWitness?.cvRubricRules?.find(w=>h.id==="cv.section."+w.key+".heading");
      if(!w)continue;
      if(h.measuredInlineRule){
        const prior=h.measuredInlineRule;delete h.measuredInlineRule;
        if(w.width>=.5&&!h.leadingRule&&!h.ruleColor&&!h.bottomRule){
          const color=w.color.match(/\d+(?:\.\d+)?/g)?.slice(0,3).map(x=>Math.round(Number(x)).toString(16).padStart(2,"0")).join("").toUpperCase();
          if(color?.length===6)h.measuredInlineRule={xMm:w.x,yMm:w.y+(h.beforeMm??0),widthMm:w.width,heightMm:w.height,color,opacity:w.opacity,standaloneExplicit:true};
        }
      }
      if(h.flowSurface){
        const width=210-model.cv.page.margins.left-model.cv.page.margins.right;
        h.flowSurface.rowWidthMm=Math.min(h.flowSurface.rowWidthMm??width,width);
        h.flowSurface.widthMm=Math.min(h.flowSurface.widthMm,width);
      }
    }
  }
  if((!part||part==="cv")&&(explicitRule==="none"||measuredRuleChoice||halfMeasured)){
    const witnesses=contactHeaderWitness?.cvRubricRules??[];
    const normalized=(v:string)=>v.trim().toLocaleLowerCase("de-CH");
    const rgb=(v:string)=>{const a=v.match(/\d+(?:\.\d+)?/g);return a&&a.length>=3?a.slice(0,3).map(x=>Math.round(Number(x)).toString(16).padStart(2,"0")).join("").toUpperCase():null;};
    for(const h of walkBlocks(model.cv.blocks)){
      if(h.kind!=="paragraph"||h.role!=="heading"||!/^cv[.]section[.].+[.]heading$/.test(h.id))continue;
      if(!measuredRuleChoice&&explicitRule!=="none"&&!halfKeys.has(h.id))continue;
      // Removing a visible paragraph border must not remove its previously
      // calibrated line/paragraph advance as well. Transfer only its actual
      // physical spacing; the replacement is non-wrapping paint.
      const borderAdvance=h.bottomRule?h.bottomRule.gapMm+h.bottomRule.heightMm:h.ruleColor?2.5*25.4/72:0;
      h.afterMm+=borderAdvance;
      delete h.ruleColor;delete h.bottomRule;delete h.measuredInlineRule;
      if(h.flowSurface?.variant==="rule")delete h.flowSurface;
      if(h.flowSurface){
        delete h.flowSurface.rule;
        if(requestedRubricSurface&&"verlaufInk" in requestedRubricSurface&&requestedRubricSurface.verlaufInk&&h.flowSurface.gradientFill){
          const {rubricStart,rubricMid,rubricPaper}=requestedRubricSurface.verlaufInk;
          h.flowSurface.gradientFill=[{color:nativeHex(rubricStart,"FFFFFF"),offsetPct:0},{color:nativeHex(rubricMid,"FFFFFF"),offsetPct:62},{color:nativeHex(rubricPaper,"FFFFFF"),offsetPct:100}];
        }
      }
      if(h.runs.length!==1||h.list||h.leadingRule)continue;
      const matches=witnesses.filter(w=>h.id==="cv.section."+(w.key==="kontakt"?"person":w.key)+".heading"&&normalized(w.text)===normalized(h.runs[0].text));
      if(matches.length!==1)continue;
      const w=matches[0],color=rgb(w.color);
      if(!color||![w.x,w.y,w.width,w.height,w.opacity].every(Number.isFinite))continue;
      // Use the actual authored heading font metrics before adding the
      // parallel stroke. Preserve the native calibrated paragraph line box.
      const r=h.runs[0],s=r.style;
      if(Number.isFinite(w.pt)&&w.pt>=6&&w.pt<=30&&Number.isFinite(w.trackingPt)){
        const old=s.sizePt;
        // Auto leading uses font ascent/descent, not just nominal point size.
        // Preserve that calibrated advance when aligning a stock heading's ink
        // with its actual Web size or browser fallback. No text is clipped.
        if(!h.exactLineHeightPt){
          const ctx=document.createElement("canvas").getContext("2d");
          let oldHeight=old*h.lineHeight;
          if(ctx){
            const font=s.font==="Georgia"&&w.fontFallback==="Times New Roman"?'"Noto Serif", Georgia, serif':`"${s.font.replaceAll('"',"")}", Arial`;
            ctx.font=`${s.italic?"italic ":""}${s.bold?"bold ":""}${old}pt ${font}`;
            const m=ctx.measureText("Hgj");
            if(m.fontBoundingBoxAscent>0&&m.fontBoundingBoxDescent>=0)
              oldHeight=(m.fontBoundingBoxAscent+m.fontBoundingBoxDescent)*.75*h.lineHeight;
          }
          if(requestedRubric?.sectionTitleFontSizePx!==undefined)
            oldHeight=Math.max(oldHeight,w.boxHeightPt??0);
          h.minimumLineHeightPt=Math.max(h.minimumLineHeightPt??0,oldHeight);
        }
        r.style={...s,sizePt:w.pt,trackingPt:w.trackingPt,bold:source.settings.fieldStyles?.[h.id]?.bold??w.bold,allCaps:w.caps,...(s.font==="Georgia"&&w.fontFallback==="Times New Roman"?{font:w.fontFallback}:{})};
      }
      if(explicitRule!=="none"&&w.width>=.5)h.measuredInlineRule={xMm:w.x,yMm:Math.max(0,w.y+(h.beforeMm??0)),widthMm:w.width,heightMm:w.height,color,opacity:w.opacity,standaloneExplicit:true,...(halfKeys.has(h.id)?{standaloneHalfTrack:true as const}:{})};
    }
  }
  const personFlowPrepared=(!part||part==="cv")&&originalPersonFlow&&contactHeaderWitness?.cvFlow?.length?prepareMeasuredPersonFlow(model.cv,contactHeaderWitness.cvFlow,privateAutoPersonPhotoSeed):false;
  if(personFlowPrepared&&model.cv.layout.mode==="classic"&&contactHeaderWitness?.cvFlow?.length&&(legacyVariant||contactHeaderWitness.cvFlow.some(p=>p.main?.rubrics.some(r=>r.key==="person"&&r.half)))){
    footerMeasured=projectMeasuredHalfRows(model.cv,contactHeaderWitness.cvFlow,new Set(["person",...originalHalfLayouts.map(([key])=>key)]),String((project.cv as any).design?.template),new Set(originalFreeLayouts.map(([key])=>key)),legacyVariant,contactHeaderWitness.cvRubricRules,contactHeaderWitness.cvPhoto)||footerMeasured;
  }else if(personFlowPrepared&&contactHeaderWitness?.cvFlow?.length){
    footerMeasured=projectMeasuredCvMargins(model.cv,contactHeaderWitness.cvFlow,false,originalPersonReordered)||footerMeasured;
  }else if(legacyVariant&&["minimal","timeline","editorial"].includes(legacyVariant)&&(!part||part==="cv")&&contactHeaderWitness?.cvFlow?.length){
    footerMeasured=projectMeasuredHalfRows(model.cv,contactHeaderWitness.cvFlow,new Set(originalHalfLayouts.map(([key])=>key)),String((project.cv as any).design?.template),new Set(originalFreeLayouts.map(([key])=>key)),legacyVariant,contactHeaderWitness.cvRubricRules,contactHeaderWitness.cvPhoto)||footerMeasured;
  }else if(halfMeasured&&contactHeaderWitness?.cvFlow?.length)
    footerMeasured=projectMeasuredHalfRows(model.cv,contactHeaderWitness.cvFlow,new Set(originalHalfLayouts.map(([key])=>key)),String((project.cv as any)?.design?.template),new Set(originalFreeLayouts.map(([key])=>key)))||footerMeasured;
  const measuredSidebarHalf=model.cv.layout.mode==="sidebar"&&(originalHalfLayouts.length>0||personFlowPrepared&&originalPersonLayout.width==="half");
  const measuredSidebarFlow=contactHeaderWitness?.cvFlow;
  const measuredPersonFree=(!part||part==="cv")&&originalPersonFree&&measuredSidebarFlow?.length
    ?prepareMeasuredSidebarPersonFree(model.cv,measuredSidebarFlow,privateFreePersonPhotoSeed):null;
  const measuredSidebarFree=(!part||part==="cv")&&model.cv.layout.mode==="sidebar"&&originalFreeLayouts.length&&measuredSidebarFlow?.length
    ?prepareMeasuredSidebarFree(model.cv,measuredSidebarFlow,new Set(originalFreeLayouts.map(([key])=>key)),contactHeaderWitness?.cvPhoto):null;
  if((measuredSidebarFree||measuredPersonFree)&&measuredSidebarFlow!.length>1&&!legacyVariant){
    // A mixed Classic document has already been partitioned by the
    // measured half/free-row builder. Do not reassign a native positioned
    // table to page one; the person frame is inserted into that real seam.
    const existingSeams=model.cv.blocks.filter(b=>b.kind==="page-break"&&b.continuationMargin).length;
    if(!(measuredPersonFree&&model.cv.layout.mode==="classic"&&halfMeasured&&existingSeams===measuredSidebarFlow!.length-1))
      footerMeasured=projectMeasuredCvMargins(model.cv,measuredSidebarFlow!)||footerMeasured;
  }
  const measuredMasonry=measuredSidebarHalf&&measuredSidebarFlow?.some(p=>[p.main,p.side].some(s=>s?.rubrics.some(r=>r.masonry)));
  if(measuredMasonry&&(!part||part==="cv")&&measuredSidebarFlow&&measuredSidebarFlow.length>1&&
    !model.cv.blocks.some(b=>b.kind==="page-break"&&b.continuationMargin)){
    footerMeasured=projectMeasuredCvMargins(model.cv,measuredSidebarFlow)||footerMeasured;
  }
  if(measuredSidebarHalf&&(!part||part==="cv")&&measuredSidebarFlow&&measuredSidebarFlow.length>1&&
    model.cv.blocks.filter(b=>b.kind==="table"&&/^cv\.sidebar(?:\.continuation|\.margin\.\d+)?$/.test(b.id)).length===1&&
    measuredSidebarFlow.slice(1).some(p=>p.side?.rubrics.length)&&
    ["main","side"].every(story=>{const keys=measuredSidebarFlow.flatMap(p=>p[story as "main"|"side"]?.rubrics.map(r=>r.key)??[]);return new Set(keys).size===keys.length;})){
    footerMeasured=projectMeasuredCvMargins(model.cv,measuredSidebarFlow)||footerMeasured;
    const opening=model.cv.blocks.find(b=>b.kind==="table"&&b.id==="cv.sidebar");
    if(opening?.kind==="table"){
      // Word needs a structural paragraph for this explicit page seam.
      // Reserve it in the otherwise empty sidebar bottom padding, never
      // by shrinking text or removing a rubric.
      for(const b of walkBlocks([opening]))if(b.kind==="table"&&b.id==="cv.sidebar.side-story"){
        for(const r of b.rows)for(const c of r.cellDecorations??[])if(c?.paddingBottomMm)c.paddingBottomMm=Math.max(0,c.paddingBottomMm-3);
      }
    }
  }
  const portableSidebarFlow=(authored?.template||(contactHeaderWitness?.cvFlow?.length??0)>2)&&model.cv.layout.mode==="sidebar"&&!measuredSidebarHalf&&(!part||part==="cv")?contactHeaderWitness?.cvFlow:undefined;
  if(portableSidebarFlow&&portableSidebarFlow.length>1&&!model.cv.blocks.some(b=>b.kind==="page-break"&&b.continuationMargin)){
    // The deep Warm masthead is an opening-only table lead. Keep the
    // independently resolved continuation margin when partitioning the stories.
    const warmOpening=authored?.template==="freundlich"&&authored.chromePages[0].warmCompactContinuationHeight!=null;
    footerMeasured=projectMeasuredCvMargins(model.cv,portableSidebarFlow,!!authored?.portableStudio||warmOpening)||footerMeasured;
    if(!authored?.template&&portableSidebarFlow.length>2&&portableSidebarFlow[0].main)model.cv.page.margins.bottom=Math.max(0,portableSidebarFlow[0].main.bottom);
  }
  // For a restored Sidebar the physical rail can start below the main
  // story (e.g. Edge or Citrus). Its measured automatic picture is owned
  // by the first native body row, while the editable contact already has
  // the correct independent reserve. Anchor the picture to its actual A4
  // rectangle instead of incorrectly inheriting the main story's origin.
  if(authored?.template&&["edge","glow","violetPulse","citrus","sonne","freundlich","edelDark","edel","welle","pastell","klassisch","monoLuxe","terracotta","colorful","studio3","cove","prism","ledger","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(authored.template)&&authored.photo.position==="sidebar"&&(!part||part==="cv")&&contactHeaderWitness?.cvPhoto){
    const witness=contactHeaderWitness.cvPhoto;
    const image=walkBlocks(model.cv.blocks).find((b):b is ImageBlock=>b.kind==="image"&&b.id==="cv.person.photo"&&b.nativeOwner==="page-picture");
    const rail=authored.geometry.rail,border=image?.frame?.borderWidthMm??0;
    // The narrow Studio2 portrait is exactly on the page-margin line. The
    // DOM's fractional pixel conversion can put it 0.002 mm above that line.
    // Snap this measured equality to the legal origin (not a relaxed guard).
    const onMargin=!!authored.template&&Math.abs(((project.cv as any)?.design?.sidebarPct??.3)-.3)>.0001&&Math.abs(witness.y-model.cv.page.margins.top)<.03;
    if(image&&[witness.x,witness.y,witness.w,witness.h].every(Number.isFinite)&&
       witness.x>=rail.leftMm&&witness.x+witness.w+border<=rail.leftMm+rail.widthMm+.1&&
       (witness.y>=model.cv.page.margins.top||onMargin)&&witness.y+witness.h+border<=297&&
       Math.abs(witness.w-image.widthMm)<1&&Math.abs(witness.h-image.widthMm*(image.frame?.heightRatio??1))<1){
      image.xMm=witness.x;image.yMm=onMargin?Math.max(witness.y,model.cv.page.margins.top):witness.y;image.widthMm=witness.w;
      image.verticalOrigin="margin";image.measuredPageAnchor=true;image.wrapMode="none";
      if(model.cv.layout.side==="left")image.standalonePageAnchor=true;
      image.sourceLayout={xMm:witness.x,yMm:image.yMm,widthMm:witness.w,minimumHeightMm:witness.h};
    }
  }
  const customSidebar=hasCustomSidebarLayout(project)||!!personFlowPrepared||measuredSidebarHalf||!!measuredSidebarFree||!!measuredPersonFree||!!(authored?.template&&model.cv.layout.mode==="sidebar");
  if(customSidebar&&(explicitRule==null||measuredSidebarHalf)&&(!part||part==="cv")&&contactHeaderWitness?.cvFlow?.length)projectMeasuredCustomSidebar(model.cv,contactHeaderWitness.cvFlow,explicitRule!=null,originalPersonReordered&&personFlowPrepared&&(project.cv as any).design?.template==="modern"||["aurora","citrus","sonne","freundlich","edelDark","edel","welle","pastell","klassisch","monoLuxe","terracotta","colorful","studio3","cove","prism","ledger","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(authored?.template??"")||authored?.template==="brief"&&originalHalfLayouts.some(([,v]:any)=>v?.packing==="masonry")||["brief","edge","glow","violetPulse"].includes(authored?.template??"")&&((project.cv as any)?.design?.sidebarPct??.3)>=.45,!!authored?.portableCard,["klassisch","studio3","gallery","studio2","ribbon"].includes(authored?.template??""),["freundlich","edelDark","edel","welle","pastell","klassisch","monoLuxe","terracotta","colorful","studio3","cove","prism","ledger","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(authored?.template??""),authored?.template==="monoLuxe",["cove","prism","ledger","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(authored?.template??""),authored?.template==="ledger",authored?.template==="ribbon",authored?.template==="studio2",["cove","ledger"].includes(authored?.template??"")?.8:["blockig", "colorful", "diagonal", "forestFlow", "freundlich", "gallery", "horizon", "klassisch", "monoLuxe", "neon", "orbit", "prism", "studio", "studio2", "sunrise", "verlauf", "verlauf2", "verlauf3", "warm2"].includes(authored?.template??"")?.6:0,["neon","studio2"].includes(authored?.template??""),!!authored?.template&&Math.abs(((project.cv as any)?.design?.sidebarPct??.3)-.3)>.0001);
  // A separated, page-owned free rubric leaves the first story with native
  // date-row boundary paragraphs. The browser story retains its full lead
  // and pitch; restore those on the editable native flow, not the free frame.
  if(measuredSidebarFree&&!originalHalfLayouts.length&&["brief","citrus"].includes(authored?.template??"")&&model.cv.layout.mode==="sidebar"){
    const body=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const lane=model.cv.layout.side==="right"?0:2;
    if(body){
      const main=body.rows[0].cells[lane];
      const first=walkBlocks(main).find(b=>b.kind==="paragraph"&&/^cv\.section\..*\.heading$/.test(b.id));
      if(first?.kind==="paragraph")first.beforeMm=(first.beforeMm??0)+(authored?.template==="brief"?1.5:1.2);
      for(const row of walkBlocks(main))if(row.kind==="table"&&row.id.endsWith(".dateTrack"))row.afterMm=(row.afterMm??0)+.45;
      if(authored?.template==="brief"&&originalFreeLayouts.some(([key])=>key==="hobbys")){
        const ref=walkBlocks(main).find(b=>b.kind==="section"&&b.id==="cv.section.referenzen");
        if(ref?.kind==="section"&&ref.heading)ref.heading.beforeMm=(ref.heading.beforeMm??0)+.4;
      }
    }
  }
  if((authored?.portablePetrol||authored?.portableStudio||authored?.portableStudio2||authored?.portableCardIdentity)&&model.cv.layout.mode==="sidebar"&&(!part||part==="cv")&&contactHeaderWitness?.cvFlow?.[0]?.identity){
    const pg=contactHeaderWitness.cvFlow[0],box=pg.identity!,main=pg.main,colors=authored.portablePetrol;
    const i=model.cv.layout.side==="right"?0:2;
    const body=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const rows=body?walkBlocks(body.rows[0].cells[i]).filter((b):b is Paragraph=>b.kind==="paragraph"&&["cv.documentTitle","cv.person.name","cv.person.subtitle"].includes(b.id)):[];
    const fields=(pg.mainFields??[]).filter(f=>rows.some(p=>p.id===f.id));
    for(const [n,p] of rows.entries()){
      const f=fields.find(f=>f.id===p.id);if(!f||!main)continue;
      const color=cssFooterRgb(f.color),next=fields[n+1];
      p.indentMm=Math.max(0,f.x-main.left);
      p.rightIndentMm=Math.max(0,210-main.right-f.x-f.w);
      for(const run of p.runs)run.style={...run.style,sizePt:f.pt,bold:f.bold,italic:f.italic,trackingPt:f.trackingPt,allCaps:f.caps,...(color?{color}:{})};
      p.exactLineHeightPt=f.lh;delete p.minimumLineHeightPt;
      if(n===0)p.beforeMm=(p.beforeMm??0)+Math.max(0,f.y-main.top);
      else p.beforeMm=0;
      if(next)p.afterMm=Math.max(0,next.y-f.y-f.h);
      else{const firstRubric=main.rubrics[0],heading=body&&walkBlocks(body.rows[0].cells[i]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section."+firstRubric?.key+".heading");
        if(firstRubric)p.afterMm=Math.max(0,firstRubric.y-f.y-f.h-(heading?.beforeMm??0))+(box.trailing??2)+.8+(authored.portableCardIdentity?(measuredSidebarHalf?.85:.45):0)+(authored.portableStudio2?1.3:0);}
    }
    if(authored.portableStudio2&&body?.bodyBoundaryLeadByCellMm){
      const side=model.cv.layout.side==="right"?2:0;
      body.bodyBoundaryLeadByCellMm[side]+=.9;
      const firstRubric=walkBlocks(body.rows[0].cells[2-side]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.schule.heading");
      if(firstRubric)firstRubric.beforeMm+=.9;
    }
    if(authored.portableStudio){
      const side=model.cv.layout.side==="right"?2:0;
      if(body?.bodyBoundaryLeadByCellMm){
        body.bodyBoundaryLeadByCellMm[side]+=.7;
        const title=rows.find(p=>p.id==="cv.documentTitle");
        // The title's native font ink lead is a little deeper than the
        // browser range. Advance only that editable line, not the name,
        // rubric flow, image or physical card.
        body.bodyBoundaryLeadByCellMm[2-side]+=title?.runs.length ? .5 : 1.1;
        if(title?.runs.length)title.afterMm=(title.afterMm??0)+.6;
      }
    }
    const stationery=authored.chromePages[0];
    if(stationery.geometry.effectiveFooterMode==="compact"&&!stationery.chromeContent.footerText&&!stationery.chromeContent.footerTitle){model.cv.footer=[];model.cv.firstFooter=[];}
    if(colors){
    const hex=(value:string)=>nativeHex(value,"111111"),base=compositeTextColor(hex(colors.base),"FFFFFF",.10),middle=compositeTextColor(hex(colors.middle),"FFFFFF",.07);
    const paint=(id:string,xMm:number,widthMm:number,fill:DecorativeShape["fill"],layer:number):DecorativeShape=>({id,kind:"decorative-shape",semanticText:false,shape:"rect",xMm,yMm:box.y,widthMm,heightMm:box.h,radiusMm:0,opacity:1,stroke:{color:"000000",widthMm:0},fill,paintLayer:layer,repeat:"first"});
    (model.cv.headerShapes??=[]).push(paint("cv.portable.petrol.card",box.x,box.w,{color:base,angleDeg:100,stops:[{offsetPct:0,color:base},{offsetPct:72,color:middle},{offsetPct:100,color:"FFFFFF"}]},2),paint("cv.portable.petrol.rail",box.x,2.2,{color:hex(colors.rail)},3));
    }
  }
  if(authored?.template==="terracotta"&&model.cv.layout.mode==="sidebar"&&(!part||part==="cv")&&contactHeaderWitness?.cvFlow?.length){
    // Main's dark reading rail has one additional millimetre of opening
    // text clearance after the positioned portrait. Match the actual
    // native rail baseline without moving the independent image or main story.
    const table=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const i=model.cv.layout.side==="right"?2:0;
    if(table?.bodyBoundaryLeadByCellMm)table.bodyBoundaryLeadByCellMm[i]+=1;
    else if(table){
      const first=walkBlocks(table.rows[0].cells[i]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));
      if(first)first.beforeMm=(first.beforeMm??0)+1;
    }
  }
  // A main story with intact full-width rows needs its independent opening
  // advance when the side track uses measured Masonry. This restores the
  // editable paragraph lead without changing the two short side columns.
  if(authored?.template&&["human","serioes","neon","verlauf","studio2","studio3"].includes(authored.template)&&
    model.cv.layout.mode==="sidebar"&&(measuredSidebarFree||contactHeaderWitness?.cvFlow?.some(p=>p.side?.rubrics.some(r=>r.masonry)))&&
    !contactHeaderWitness?.cvFlow?.some(p=>p.main?.rubrics.some(r=>r.half))){
    const table=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const main=model.cv.layout.side==="right"?0:2;
    if(table?.bodyBoundaryLeadByCellMm)table.bodyBoundaryLeadByCellMm[main]+=(measuredSidebarFree&&authored.template==="studio2"&&originalFreeLayouts.some(([key])=>key==="schule"))?1.6:1.2;
    else if(table){const first=walkBlocks(table.rows[0].cells[main]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));if(first)first.beforeMm=(first.beforeMm??0)+1.2;}
  }
  if(authored?.template==="citrus"&&model.cv.layout.mode==="sidebar"&&
    contactHeaderWitness?.cvFlow?.length>1&&contactHeaderWitness.cvFlow.slice(1).some(p=>p.side?.rubrics.some(r=>r.masonry))&&
    !contactHeaderWitness.cvFlow.some(p=>p.main?.rubrics.some(r=>r.half))){
    const table=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const main=model.cv.layout.side==="right"?0:2;
    if(table){if(table.bodyBoundaryLeadByCellMm)table.bodyBoundaryLeadByCellMm[main]+=1.2;
      for(const row of walkBlocks(table.rows[0].cells[main]))if(row.kind==="table"&&row.id.endsWith(".dateTrack"))row.afterMm=(row.afterMm??0)+.45;}
  }
  // Reserve the native table-ending and next-section structural paragraphs
  // on an almost full measured intermediate Masonry page. They carry no
  // content; retain the authored final row, footer and exact page seam.
  if(model.cv.layout.mode==="sidebar"&&contactHeaderWitness?.cvFlow?.length>2){
    const flow=contactHeaderWitness.cvFlow;let page=0;
    for(const block of model.cv.blocks){
      if(block.kind!=="page-break"||!block.continuationMargin)continue;
      page++;const witness=flow[page];
      if(page>=flow.length-1||!witness?.main?.rubrics.some(r=>r.masonry))continue;
      const bottom=block.continuationMargin.bottomMm??witness.main.bottom;
      const end=Math.max(0,...[...(witness.main.rubrics??[]),...(witness.side?.rubrics??[])].map(r=>r.y+r.h));
      if(end>=297-bottom-5)block.continuationMargin.bottomMm=Math.max(0,bottom-2);
    }
  }
  // Narrow long side lists carry an additional native cell/table closing
  // line. Make room for that non-content line at the measured section seam;
  // keep all actual printed list lines and their physical Y coordinates.
  if(model.cv.layout.mode==="sidebar"&&contactHeaderWitness?.cvFlow?.length>1){
    const flow=contactHeaderWitness.cvFlow;
    const needsClosingRoom=(p:CvMeasuredFlow[number],bottom:number)=>{
      const packed=p.side?.rubrics.filter(r=>r.masonry)??[];
      return packed.reduce((n,r)=>n+r.rows.length,0)>=7&&Math.max(0,...packed.map(r=>r.y+r.h))>=297-bottom-20;
    };
    if(needsClosingRoom(flow[0],model.cv.page.margins.bottom))model.cv.page.margins.bottom=Math.max(0,model.cv.page.margins.bottom-(["blockig","studio2"].includes(authored?.template??"")?6:4));
    let page=0;
    for(const block of model.cv.blocks){
      if(block.kind!=="page-break"||!block.continuationMargin)continue;
      page++;const witness=flow[page];if(!witness)continue;
      const bottom=block.continuationMargin.bottomMm??witness.main?.bottom??model.cv.page.margins.bottom;
      if(needsClosingRoom(witness,bottom))block.continuationMargin.bottomMm=Math.max(0,bottom-4);
    }
  }
  if(authored?.template==="studio3"&&model.cv.layout.mode==="sidebar"&&((project.cv as any)?.design?.sidebarPct??.3)<.3&&
    contactHeaderWitness?.cvFlow?.length===1){
    const side=contactHeaderWitness.cvFlow[0].side;
    if(side&&Math.max(0,...side.rubrics.map(r=>r.y+r.h))>=297-model.cv.page.margins.bottom-20)
      model.cv.page.margins.bottom=Math.max(0,model.cv.page.margins.bottom-4);
  }
  if(model.cv.layout.mode==="sidebar"&&((project.cv as any)?.design?.sidebarPct??.3)<.3&&!originalHalfLayouts.length){
    const table=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const main=model.cv.layout.side==="right"?0:2;
    if(table&&authored?.template==="citrus"&&contactHeaderWitness?.cvFlow?.length>1)
      for(const row of walkBlocks(table.rows[0].cells[main]))if(row.kind==="table"&&row.id.endsWith(".dateTrack"))row.afterMm=(row.afterMm??0)+.4;
  }
  if(model.cv.layout.mode==="sidebar"&&(project.cv as any)?.design?.template==="modern"&&
    Math.abs(((project.cv as any)?.design?.sidebarPct??.3)-.3)>.0001&&!originalHalfLayouts.length&&!originalFreeLayouts.length&&!originalPersonFree&&
    !normalizeDossierPageMarginsState(project.pageMargins).cv&&contactHeaderWitness?.cvFlow?.length===1){
    // The raw Modern header is followed by the family rubric. The native
    // opening structural paragraph advances the editable story by 0.6 mm
    // at non-default rails. Recover that space without changing line sizes.
    const family=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.custom:familie.heading");
    const tt=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const main=model.cv.layout.side==="right"?0:2;
    const first=contactHeaderWitness.cvFlow[0].main?.rubrics[0];
    if(family&&tt&&first?.key==="custom:familie"){
      const name=walkBlocks(tt.rows[0].cells[main]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.person.name");
      if(name)name.afterMm=Math.max(0,(name.afterMm??0)-1);
    }
    model.cv.page.margins.top=Math.max(0,model.cv.page.margins.top-.65);
  }
  if(measuredSidebarFree)measuredSidebarFree();
  // Once the native personal composite has moved out of the story, opening
  // rail offsets must be derived from the actual surviving measured ink.
  // In particular decorated imported layouts must not reuse their portrait
  // lead or collapse an intentionally lower reading rail.
  if(measuredPersonFree&&authored?.template&&model.cv.layout.mode==="sidebar"&&contactHeaderWitness?.cvFlow?.[0]){
    const witness=contactHeaderWitness.cvFlow[0],body=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    const side=model.cv.layout.side==="right"?2:0;
    if(body){
      for(const [lane,fields] of [[side,witness.sidebarFields??[]],[2-side,witness.mainFields??[]]] as const){
        const first=walkBlocks(body.rows[0].cells[lane]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));
        const field=fields.find(f=>first&&(f.id===first.id||first.id==="cv.section.person.heading"&&f.id==="cv.section.kontakt.heading"));
        if(first&&field&&!(lane===side&&authored.template==="edge")){
          if(body.bodyBoundaryLeadByCellMm)body.bodyBoundaryLeadByCellMm[lane]=0;
          first.beforeMm=Math.max(0,field.y-model.cv.page.margins.top-1.55+(lane===side&&["edel","edelDark","pastell"].includes(authored.template)?-6:lane===side&&["studio3","cove","diagonal","forestFlow","gallery","glow","horizon","klassisch","ledger","monoLuxe","orbit","prism","ribbon","sunrise","verlauf2","verlauf3","violetPulse","warm2"].includes(authored.template)?-5:lane===2-side&&["brief","citrus"].includes(authored.template)?(authored.template==="citrus"&&witness.free?.some(r=>r.key==="person")?.4:1.2):lane===2-side&&["gallery","glow","ledger","ribbon","studio","terracotta","violetPulse"].includes(authored.template)?1:0));
        }
      }
      if(["brief","citrus","edge","human","serioes"].includes(authored.template))for(const row of walkBlocks(body.rows[0].cells[2-side]))
        if(row.kind==="table"&&row.id.endsWith(".dateTrack"))row.afterMm=(row.afterMm??0)+.5;

    }
  }
  if((measuredPersonFree||personFlowPrepared&&originalPersonLayout.page===2)&&model.cv.layout.mode==="classic"&&contactHeaderWitness?.cvFlow?.[0]){
    const template=String((project.cv as any)?.design?.template);
    const opening=contactHeaderWitness.cvFlow[0];
    // Moving identity out of the Classic story changes the native opening
    // ink lead; preserve the separate page-owned personal block.
    // Calibrated opening lead for the native Classic text engine after
    // identity moves to an independent page. These are fixed layout-role
    // corrections, independent of the actual saved text or portrait.
    const lead:Record<string,number>={citrus:-3.3,blockig:2.3,colorful:-1.75,cove:1.9,edel:-.9,edelDark:-.7,freundlich:1.6,glow:1.05,klassisch:-1.6,ledger:1,neon:2.1,pastell:-.9,prism:1.7,ribbon:1.65,serioes:1.45,sonne:1.8,studio2:-8.45,studio3:-8.1,sunrise:2.25,terracotta:-.6,verlauf:1.8,verlauf2:-2.1,verlauf3:-2.1};
    const onOpening=opening.free?.some(r=>r.key==="person");
    const openingAdjustment:Record<string,number>={blockig:1.4,colorful:-.6,cove:-.35,diagonal:1.3,edge:2.1,forestFlow:.3,gallery:2.05,studio:1.8,studio3:.7,terracotta:-.6};
    const openingFrameLead=onOpening?(template==="modern"?0:template==="brief"?-1.5:template==="citrus"?-1.1:-.8)+(openingAdjustment[template]??0):0;
    if((lead[template]??0)+openingFrameLead)
      model.cv.page.margins.top=Math.max(0,model.cv.page.margins.top+(lead[template]??0)+openingFrameLead);
    // Page-anchored stationery uses an empty native header paragraph.
    // Its default distance can force the body below the requested top
    // margin. Move only that invisible paragraph; preserve header shapes.
    if(["edel","pastell","edelDark","klassisch","verlauf2","verlauf3"].includes(template)&&
      [...model.cv.header,...(model.cv.firstHeader??[])].every(h=>h.runs.every(r=>!r.text.trim())))
      model.cv.page.headerDistanceMm=Math.max(0,(model.cv.page.headerDistanceMm??0)-Math.abs(lead[template]??0)-(onOpening ? .8 : 0));
    if(onOpening&&template==="brief"&&[...model.cv.header,...(model.cv.firstHeader??[])].every(h=>h.runs.every(r=>!r.text.trim())))
      model.cv.page.headerDistanceMm=Math.max(0,(model.cv.page.headerDistanceMm??0)-1.5);
    if(legacyVariant==="timeline"&&opening.main){
      const h=opening.mainFields?.find(f=>f.id.startsWith("cv.section.")&&f.id.endsWith(".heading"));
      if(h&&Math.abs(h.x-model.cv.page.margins.left)<15&&h.x>model.cv.page.margins.left)
        model.cv.page.margins.left=h.x;
    }
    if(legacyVariant&&template==="citrus")model.cv.page.margins.top+=3.9;
    if(legacyVariant&&template==="studio2")model.cv.page.margins.top+=1.8;
    // The legacy measured story includes different opening clearance.
    // Keep its native editable body independently calibrated from the
    // default Classic person composite. Scope corrections to actual
    // template / variant where the opening ink lead differs.
    if(["minimal","timeline","editorial"].includes(legacyVariant??"")){
      const delta:Record<string,number>={colorful:2.1,diagonal:2.8,edge:2.8,gallery:2.8,freundlich:-1.8,human:-1.1,monoLuxe:1.15,prism:-2.1,serioes:-1.4,sonne:-1.9,studio3:6.5};
      if(delta[template]){
        model.cv.page.margins.top=Math.max(0,model.cv.page.margins.top+delta[template]);
        if(delta[template]<0&&[...model.cv.header,...(model.cv.firstHeader??[])].every(h=>h.runs.every(r=>!r.text.trim())))
          model.cv.page.headerDistanceMm=Math.max(0,(model.cv.page.headerDistanceMm??0)+delta[template]);
      }
    }
    if(separatePersonPortrait){
      // The independent page picture adds a structural opening paragraph;
      // reserve its actual measured lead without moving the image anchor.
      const photoLead:Record<string,number>={brief:-1.8,citrus:-1.8,edel:-.7,verlauf2:-.9,verlauf3:-.9};
      if(photoLead[template]){
        model.cv.page.margins.top=Math.max(0,model.cv.page.margins.top+photoLead[template]);
        if([...model.cv.header,...(model.cv.firstHeader??[])].every(h=>h.runs.every(r=>!r.text.trim())))
          model.cv.page.headerDistanceMm=Math.max(0,(model.cv.page.headerDistanceMm??0)+photoLead[template]);
      }
    }
    if(template==="edel"&&originalHalfLayouts.length){
      const ref=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.referenzen.heading");
      if(ref)ref.beforeMm=Math.max(0,(ref.beforeMm??0)-.7);
    }
    if(template==="studio2"&&originalFreeLayouts.some(([key])=>key==="referenzen")&&measuredSidebarFlow?.[0]?.main?.rubrics.some(r=>r.key==="hobbys")){
      const hobby=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.hobbys.heading");
      if(hobby)hobby.beforeMm+=.8;
    }
    if(template==="modern"&&!opening.free?.some(r=>r.key==="person")){
      const ref=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.referenzen.heading");
      if(ref)ref.beforeMm=(ref.beforeMm??0)+1.25;
    }
  }
  if(measuredPersonFree)measuredPersonFree();
  // Citrus's separate automatic identity leaves the measured dated story
  // with a small cumulative native row-boundary deficit.
  if(personFlowPrepared&&model.cv.layout.mode==="sidebar"&&(project.cv as any).design?.template==="citrus")
    for(const row of walkBlocks(model.cv.blocks))if(row.kind==="table"&&row.id.endsWith(".dateTrack"))row.afterMm=(row.afterMm??0)+.5;
  if(personFlowPrepared&&model.cv.layout.mode==="sidebar"&&originalPersonLayout.page===2&&originalPersonLayout.width==="full"){
    const template=String((project.cv as any).design?.template);
    if(["ledger","ribbon","studio3"].includes(template)){
      const table=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
      const side=model.cv.layout.side==="right"?2:0;
      const lead=(lane:number,mm:number)=>{
        if(!table)return;
        const first=walkBlocks(table.rows[0].cells[lane]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));
        if(first)first.beforeMm=(first.beforeMm??0)+mm;
      };
      if(template==="studio3"){
        // The independent Studio 3 rail starts under its tall decorative
        // band; the reading story has a separate, shorter physical inset.
        lead(side,48.9);lead(2-side,12.6);
        const seam=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"page-break"}>=>b.kind==="page-break"&&!!b.continuationMargin);
        if(seam?.continuationMargin)seam.continuationMargin.topMm=(seam.continuationMargin.topMm??model.cv.page.margins.top)+10.5;
      }else lead(side,5.4);
    }
  }
  if(personFlowPrepared&&model.cv.layout.mode==="sidebar"&&originalPersonLayout.page===2){
    if((project.cv as any).design?.template==="modern"){
      for(const id of ["cv.section.sprachen.heading","cv.section.custom:familie.heading"]){const h=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id===id);if(h)h.beforeMm=Math.max(0,(h.beforeMm??0)-.45);}
    }
    if((project.cv as any).design?.template==="studio2"){const ref=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.referenzen.heading");if(ref)ref.beforeMm+=.5;}
  }
  if(personFlowPrepared&&model.cv.layout.mode==="sidebar"&&originalPersonLayout.width==="half"&&originalPersonLayout.page===1){
    const template=String((project.cv as any).design?.template),flow=contactHeaderWitness?.cvFlow?.[0];
    const table=model.cv.blocks.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar");
    if(table&&flow&&["studio3","ribbon","ledger"].includes(template)){
      const side=model.cv.layout.side==="right"?2:0;
      const first=walkBlocks(table.rows[0].cells[side]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.runs.some(r=>r.text.trim()));
      // Imported template rails begin at a different physical Y than the
      // new automatic identity. Keep both stories' independent clearance.
      if(first)first.beforeMm=(first.beforeMm??0)+(template==="studio3"?48:4.6);
      if(template==="studio3"&&flow.main){
        const lane=table.rows[0].cells[2-side],nested=lane.find((b):b is Extract<DocBlock,{kind:"table"}>=>b.kind==="table"&&b.id==="cv.sidebar.main-story");
        const story=nested?.rows[0]?.cells[0]??lane;
        story.unshift({kind:"spacer",id:"cv.person.flow.automatic-opening-clearance",heightMm:Math.max(0,flow.main.top-model.cv.page.margins.top-.8)});
      }
    }
    if(template==="studio3"){
      // Correct the measured accumulating lead after the new in-flow
      // personal table; do not touch font sizes or the independent rail.
      for(const b of walkBlocks(model.cv.blocks)){
        if(b.kind==="table"&&b.id.endsWith(".dateTrack"))b.afterMm=Math.max(0,(b.afterMm??0)-.35);
        if(b.kind==="paragraph"&&b.id==="cv.section.erfahrung.heading")b.beforeMm=Math.max(0,(b.beforeMm??0)-.7);
        if(b.kind==="paragraph"&&b.id==="cv.section.referenzen.heading")b.beforeMm=Math.max(0,(b.beforeMm??0)-1);
      }
    }
    if(["ribbon","ledger"].includes(template)){
      const h=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.hobbys.heading");
      if(h)h.beforeMm=(h.beforeMm??0)+1.2;
    }
    if(["blockig","brief","colorful","diagonal","edge","forestFlow","glow","horizon","human","serioes","sunrise","verlauf2","verlauf3","violetPulse"].includes(template)){
      const h=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.referenzen.heading");
      if(h)h.beforeMm=(h.beforeMm??0)+.7;
    }
  }
  if(personFlowPrepared&&model.cv.layout.mode==="sidebar"&&originalPersonLayout.width==="half"&&originalPersonLayout.page===1){
    const t=String((project.cv as any).design?.template);
    if(t==="brief")for(const row of walkBlocks(model.cv.blocks))if(row.kind==="table"&&row.id.endsWith(".dateTrack"))row.afterMm=(row.afterMm??0)+.35;
    if(t==="studio2"){const ref=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.referenzen.heading");if(ref)ref.beforeMm=Math.max(0,(ref.beforeMm??0)-.8);}
    if(t==="modern"){const h=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.staerken.heading");if(h)h.beforeMm=Math.max(0,(h.beforeMm??0)-.4);}
  }
  if(personFlowPrepared&&model.cv.layout.mode==="classic"&&originalPersonLayout.width==="half"&&originalPersonLayout.page===2&&["blockig","studio2"].includes(String((project.cv as any).design?.template))){
    const hobby=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.hobbys.heading");
    if(hobby){
      const before=hobby.beforeMm??0;
      hobby.beforeMm=Math.max(0,before+(legacyVariant&&String((project.cv as any).design?.template)==="studio2"?-1:2.2));
      if(hobby.measuredInlineRule)hobby.measuredInlineRule.yMm=Math.max(0,hobby.measuredInlineRule.yMm+hobby.beforeMm-before);
    }
  }
  if(personFlowPrepared&&model.cv.layout.mode==="classic"&&originalPersonLayout.width==="half"&&originalPersonLayout.page===1){
    const template=String((project.cv as any).design?.template);
    const measured=contactHeaderWitness?.cvFlow,opening=measured?.[0]?.main;
    const adjustHeading=(key:string,delta:number)=>{
      const heading=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section."+key+".heading");
      if(heading){
        const previous=heading.beforeMm??0;
        heading.beforeMm=Math.max(0,previous+delta);
        if(heading.measuredInlineRule)heading.measuredInlineRule.yMm=Math.max(0,heading.measuredInlineRule.yMm+heading.beforeMm-previous);
      }
    };
    // A half-width personal table already contains its measured trailing
    // clearance. Do not repeat the stock full-person opening lead.
    const familyDelta:Record<string,number>={colorful:-3.4,studio3:-6.5,diagonal:-.8,klassisch:-2.4,neon:2.6,sunrise:3,verlauf:2.3,edel:-.8,pastell:-.8};
    if(familyDelta[template])adjustHeading("custom:familie",familyDelta[template]);
    if(["colorful","studio3","forestFlow","diagonal"].includes(template)&&measured?.length===1&&opening){
      const tail=opening.rubrics.at(-1);
      if(tail&&tail.y+tail.h>=297-opening.bottom-4){
        // A measured one-page tail near its boundary must not create a
        // new Word page solely because of native paragraph trailing space.
        adjustHeading("referenzen",-1.1);
        const section=model.cv.blocks.find(b=>b.kind==="section"&&b.id==="cv.section.referenzen");
        const last=section&&walkBlocks([section]).filter((b):b is Paragraph=>b.kind==="paragraph").at(-1);
        if(last)last.afterMm=0;
      }
      if(template==="studio3")adjustHeading("schule",-.7);
      if(template==="diagonal"){adjustHeading("schule",-.5);adjustHeading("erfahrung",-.4);adjustHeading("sprachen",-.4);}
    }
    if(template==="terracotta"&&measured&&measured.length>1&&opening){
      const end=Math.max(...opening.rubrics.map(r=>r.y+r.h));
      if(end>297-model.cv.page.margins.bottom+.1&&end<=297-opening.bottom+.5){
        model.cv.page.margins.bottom=opening.bottom;
        if([...model.cv.footer,...(model.cv.firstFooter??[])].every(p=>p.runs.every(r=>!r.text.trim()))&&!model.cv.footerFrames?.length&&!model.cv.footerShapes?.length)
          model.cv.page.footerDistanceMm=Math.min(model.cv.page.footerDistanceMm,Math.max(0,opening.bottom-1));
      }
    }
    if(["edge","gallery","diagonal","verlauf2","verlauf3"].includes(template)){
      const shift=["verlauf2","verlauf3"].includes(template)?-2.5:template==="diagonal"?2.2:2.6;
      model.cv.page.margins.top=Math.max(0,model.cv.page.margins.top+shift);
      if(shift<0&&[...model.cv.header,...(model.cv.firstHeader??[])].every(h=>h.runs.every(r=>!r.text.trim())))model.cv.page.headerDistanceMm=Math.max(0,(model.cv.page.headerDistanceMm??0)+shift);
    }
    if(template==="blockig")adjustHeading("sprachen",.8);
    if(template==="studio2")adjustHeading("hobbys",1.1);
    if(template==="studio2"&&legacyVariant==="editorial")adjustHeading("custom:familie",1);
    if(template==="studio2"||template==="blockig"){
      // The compact identity table owns its own opening clearance; the
      // ordinary Classic header lead is not part of the half-width story.
      const shift=template==="studio2"?-7.5:2.4;
      model.cv.page.margins.top=Math.max(0,model.cv.page.margins.top+shift);
      if(shift<0&&[...model.cv.header,...(model.cv.firstHeader??[])].every(h=>h.runs.every(r=>!r.text.trim())))
        model.cv.page.headerDistanceMm=Math.max(0,(model.cv.page.headerDistanceMm??0)+shift);
      if(template==="blockig"){
        const hobby=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section.hobbys.heading");
        if(hobby)hobby.beforeMm=(hobby.beforeMm??0)+2.4;
      }
    }
  }
  if(personFlowPrepared&&model.cv.layout.mode==="classic"&&originalPersonLayout.width==="half"&&originalPersonLayout.page===1&&["brief","citrus"].includes(String((project.cv as any).design?.template))){
    const first=model.cv.blocks.findIndex(b=>b.kind==="table"&&b.id.startsWith("cv.section.person.half-page-table."));
    const following=first>=0?model.cv.blocks.slice(first+1).find(b=>b.kind==="section"):undefined;
    // The native personal table already owns the opening row clearance.
    // The stock full-width name/contact profile must not add it again.
    if(following?.kind==="section"&&following.heading)following.heading.beforeMm=0;
  }
  if(personFlowPrepared&&originalPersonReordered&&model.cv.layout.mode==="sidebar"&&(project.cv as any).design?.template==="modern"&&contactHeaderWitness?.cvFlow?.length){
    const flow=contactHeaderWitness.cvFlow;
    for(const [i,page] of flow.entries()){
      if(i===0||!page.main?.rubrics.some(r=>r.key==="person"))continue;
      const first=page.main.rubrics[0];
      if(!first||first.key==="person")continue;
      const table=model.cv.blocks.find(b=>b.kind==="table"&&b.id==="cv.sidebar.margin."+i);
      if(table?.kind!=="table")continue;
      const lane=model.cv.layout.side==="right"?0:2;
      const heading=walkBlocks(table.rows[0].cells[lane]).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section."+first.key+".heading");
      const measured=page.mainFields?.find(f=>f.id===heading?.id);
      if(heading&&measured)heading.beforeMm=Math.max(0,measured.y-page.main.top);
    }
  }
  // Relocating the complete masthead removes its opening
  // portrait clearance. The measured legacy rubric lead already represents
  // the new first rubric; retaining the old 7 mm spacer double-counts it
  // and can move the last editable section to a spurious third CV page.
  if(personFlowPrepared&&originalPersonReordered&&String((project.cv as any)?.design?.template)==="modern"&&model.cv.layout.mode==="classic"&&
    contactHeaderWitness?.cvFlow?.[0]?.main?.rubrics[0]?.key!=="person"&&!contactHeaderWitness?.cvFlow?.[0]?.identity){
    model.cv.blocks=model.cv.blocks.filter(b=>b.id!=="cv.modern.contact.portrait-clearance");
  }
  // The original masthead reserve is obsolete when an ordinary Classic
  // personal block is deliberately placed below another rubric. The first
  // heading's actual A4 witness now owns the clearance, not the old portrait.
  if(personFlowPrepared&&originalPersonReordered&&!legacyVariant&&model.cv.layout.mode==="classic"&&contactHeaderWitness?.cvFlow?.[0]&&!contactHeaderWitness.cvFlow[0].identity){
    const opening=contactHeaderWitness.cvFlow[0],first=opening.main?.rubrics[0];
    if(first&&first.key!=="person"){
      const h=walkBlocks(model.cv.blocks).find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.section."+first.key+".heading");
      const measured=opening.mainFields?.find(f=>f.id===h?.id);
      // Classic witness exposes section box/heading offset even when the
      // plain first-page field list is not required by another operation.
      if(h){
        model.cv.blocks=model.cv.blocks.filter(b=>b.kind!=="spacer"||!["cv.firstPageLead","cv.modern.contact.portrait-clearance"].includes(b.id)&&!b.id.endsWith(".opening-clearance"));
        const lead=measured?.y??first.y+(first.headingLead??0);
        h.beforeMm=Math.max(0,lead-model.cv.page.margins.top+.25);
      }
    }
  }
  if((!part||part==="cv")&&contactHeaderWitness?.cvSharedPersonalRows?.length){
    applySharedPersonalTrack(model.cv,contactHeaderWitness.cvSharedPersonalRows,citrusMeasured);
    // Citrus's original title/name profile reserves additional vertical
    // space before a wrapping portrait contact paragraph. The measured
    // native contact table owns its own boundary; recover a bounded part
    // of the redundant gap only for this explicit contact composition.
    if(!citrusMeasured&&model.cv.layout.mode==="classic"&&(project.cv as any)?.design?.template==="citrus"&&
      !legacyVariant&&model.cv.blocks.some(b=>b.kind==="image"&&b.id==="cv.person.photo"&&b.placement==="left")){
      const name=model.cv.blocks.find((b):b is Paragraph=>b.kind==="paragraph"&&b.id==="cv.person.name");
      if(name)name.afterMm=Math.max(0,name.afterMm-.9);
    }
  }
  // Template-specific calibration must never overwrite an explicit field toggle.
  const fieldStyles=explicitFieldStyles;
  if(Object.keys(fieldStyles).length)for(const target of [model.cv,model.letter]){
    const paragraphs=[...walkBlocks(target.blocks),...target.header,...(target.firstHeader??[]),...target.footer,
      ...(target.firstFooter??[]),...(target.headerFrames??[]).flatMap(f=>f.paragraphs),...(target.footerFrames??[]).flatMap(f=>f.paragraphs)];
    for(const p of paragraphs)if(p.kind==="paragraph")for(const run of p.runs){
      const base=fieldStyles[p.id]??(p.id.startsWith("letter.body")?fieldStyles["letter.body"]:undefined),direct=fieldStyles[run.fieldId??""];
      if(base||direct)run.style={...run.style,...base,...direct};
    }
  }
  if(laterFreeCvPhoto&&freeCvPhoto){
    const seams=model.cv.blocks.flatMap((b,i)=>b.kind==="page-break"&&b.pageBreakBefore?[i]:[]);
    const seam=seams[freeCvPhoto.page-2];
    if(seam===undefined)throw Error("Die Fotoposition auf dieser Folgeseite konnte für Word nicht sicher übernommen werden. PDF bleibt verfügbar.");
    model.cv.blocks.splice(seam+1,0,laterFreeCvPhoto);
  }
  // Convert only the actual picture asset, not a page screenshot. Word
  // receives a normal editable picture with transparent pixels. The stored
  // photo and the author's geometry remain untouched.
  if(compatibilityWarnings)for(const target of [model.cover,model.letter,model.cv]){
    if(part&&target.id!==part)continue;
    for(const image of walkBlocks(target.blocks)){
      if(image.kind!=="image"||image.opacity===undefined||image.opacity===1)continue;
      const decoded=new Image();decoded.src=image.source;await decoded.decode();
      const canvas=document.createElement("canvas");canvas.width=decoded.naturalWidth;canvas.height=decoded.naturalHeight;
      const ctx=canvas.getContext("2d");if(!ctx)throw Error("Das Bild konnte nicht für Word vorbereitet werden.");
      ctx.globalAlpha=image.opacity;ctx.drawImage(decoded,0,0);image.source=canvas.toDataURL("image/png");delete image.opacity;canvas.width=canvas.height=0;
    }
  }
  if ((!part || part==="cover") && ["edel","edelDark"].includes(source.cover.template)) {
    // The title page has no configurable document header; carry exactly the
    // same decorative signature as the other two parts, behind editable text.
    model.cover.headerShapes=[...(model.cover.headerShapes??[]),
      ...edelSignatureBand(source.cover.colors.accent).map(mark=>({...mark,id:"cover."+mark.id,repeat:"first" as const}))];
  }
  if(!part||part==="cv")projectStandalonePracticeRubric(model.cv,practiceRubricWitness);
  // The plain, image-free letter remains native and freely reflowable. A
  // separate exact-text witness allows a tiny, bounded run advance correction
  // without changing the preview, PDF, authored styles or paragraph contents.
  if((!part||part==="letter")&&needsStandalonePlainLetterWrap(project)&&letterRoleWitness?.length&&
    !Object.keys(source.settings.fieldStyles??{}).some(id=>id.startsWith("letter.body"))){
    const p=model.letter;
    const width=p.page.widthMm-p.page.margins.left-p.page.margins.right;
    const rows=walkBlocks(p.blocks).filter((b):b is Paragraph=>b.kind==="paragraph"&&b.id.startsWith("letter.body.paragraph:"));
    const measured=letterRoleWitness.flatMap(page=>page.boxes.body?.children??[]);
    for(const row of rows){
      const text=row.runs.map(r=>r.text).join("");
      const matches=measured.filter(c=>c.text===text&&c.plainWrap);
      if(matches.length===1)projectStandaloneLetterWrap(row,matches[0].plainWrap!,width-(row.indentMm??0)-(row.rightIndentMm??0));
    }
  }
  const blob = await renderDossierDocx(model, {
    ...(part ? {part} : {}),
    allowUnacceptedModelIssues:sharedSidebar || sharedLetter || !!coverMetrics || citrusRubricRules || briefRubricRules || footerMeasured,
    onDecorationFailure: (id) => issues.push(id),
  });
  if (issues.length) throw new Error("Failed dossier decoration: " + issues.join(", "));
  return blob;
}

/** Match the original footer realignment, retaining explicit visibility.
 * Other template overrides, typography and all dossier fields stay untouched. */
/** The cover keeps Main's per-template photo block; CV keeps its portable
 * photo style and independent placement/frame colour. Neither mutates a
 * photo's original image bytes or the sibling document. */
export function standalonePhotoSettings(project:any,part:"cover"|"cv"){
  if(part==="cover"){
    const cover=coverPdfDocumentFromSaved(project.cover);
    const block=cover?.blocks.find(b=>b.id==="foto");
    if(!cover||!block)return null;
    const style=dossierPhotoStyleFromBlockStyle(block.style),override=project.cover.layout?.[cover.template]?.foto??{};
    return {style,ratio:dossierPhotoRatio(style.shape),crop:dossierPhotoCropStyle(style),src:cover.data.foto,
      color:resolveColor(block.style.borderColor??"accent",cover.colors),explicitColor:override.borderColor??null,shapes:DOSSIER_PHOTO_SHAPES,
      custom:["ratio","radius","imgZoom","imgX","imgY","borderWidth","borderColor"].some(k=>Object.hasOwn(override,k))};
  }
  const cv=cvPdfDocumentFromSaved(project.cv);if(!cv)return null;
  const raw=project.cv.portableState??{},style=normalizeDossierPhotoStyle(raw.photoStyle),place=normalizeCvPhotoPlacement(raw.photoPlacement);
  return {style,ratio:dossierPhotoRatio(style.shape),crop:dossierPhotoCropStyle(style),src:cv.data.person.foto,
    color:place.frameColor??resolveCvPalette(cv.design).accent,explicitColor:place.frameColor,shapes:DOSSIER_PHOTO_SHAPES,
    custom:!!raw.photoStyle||!!place.frameColor};
}
function patchCoverPhotoBlock(project:any,patch:Record<string,unknown>,remove:string[]=[]){
  const cover=coverPdfDocumentFromSaved(project.cover);if(!cover)return project;
  const layout=project.cover.layout??{},template=layout[cover.template]??{},photo={...template.foto,...patch};
  for(const key of remove)delete photo[key];
  return {...project,cover:{...project.cover,layout:{...layout,[cover.template]:{...template,foto:photo}}}};
}
export function patchStandalonePhotoStyle(project:any,part:"cover"|"cv",patch:Partial<DossierPhotoStyle>){
  const current=standalonePhotoSettings(project,part);if(!current)return project;
  if(part==="cover")return patchCoverPhotoBlock(project,dossierPhotoPatchToBlockStyle(patch,current.style));
  return {...project,cv:{...project.cv,portableState:{...project.cv.portableState,photoStyle:normalizeDossierPhotoStyle({...current.style,...patch})}}};
}
export function patchStandalonePhotoFrameColor(project:any,part:"cover"|"cv",color:string|null){
  if(color!==null&&!/^#[0-9a-f]{6}$/i.test(color))return project;
  if(part==="cover")return color?patchCoverPhotoBlock(project,{borderColor:color}):patchCoverPhotoBlock(project,{},["borderColor"]);
  const place=normalizeCvPhotoPlacement(project.cv.portableState?.photoPlacement);
  return {...project,cv:{...project.cv,portableState:{...project.cv.portableState,photoPlacement:{...project.cv.portableState?.photoPlacement,...place,frameColor:color}}}};
}
export function standaloneCvPhotoPlacementSettings(project:any){
  const cv=cvPdfDocumentFromSaved(project.cv);if(!cv)return null;
  const raw=project.cv.portableState??{},place=normalizeCvPhotoPlacement(raw.photoPlacement);
  const layout=raw.layout==="modern"||raw.layout==="executive"?"modern":"classic",
    mirrored=raw.infoPosition==="mirrored"||(raw.infoPosition===undefined&&raw.mirrored===true),
    position=resolveCvPhotoPosition(place,{template:cv.design.template,layout,legacyMirrored:mirrored}),
    style=normalizeDossierPhotoStyle(raw.photoStyle),physicalX=position==="free"&&layout==="modern"&&mirrored?210-place.xMm-place.widthMm:place.xMm;
  return {place,page:Math.max(1,Number.isSafeInteger(raw.photoPlacement?.page)?raw.photoPlacement.page:1),layout,mirrored,position,physicalX,ratio:dossierPhotoRatio(style.shape),border:style.borderWidth,min:CV_PHOTO_MIN_MM,max:CV_PHOTO_MAX_MM};
}
export function patchStandaloneCvPhotoPlacement(project:any,patch:{mode?:"auto"|"frei";x?:number;y?:number;width?:number;mirrored?:boolean;page?:number}){
  const current=standaloneCvPhotoPlacementSettings(project);if(!current)return project;
  const {place,ratio,border,layout}=current,raw={...project.cv.portableState};
  if(patch.mirrored!==undefined){raw.infoPosition=patch.mirrored?"mirrored":"standard";raw.mirrored=patch.mirrored;}
  if(patch.mode==="auto"){raw.photoPlacement={...place,mode:"auto"};return {...project,cv:{...project.cv,portableState:raw}};}
  if(patch.mode==="frei"||current.position==="free"&&[patch.x,patch.y,patch.width].some(v=>typeof v==="number")){
    const finite=(v:unknown,f:number)=>typeof v==="number"&&Number.isFinite(v)?v:f;
    const half=(v:number)=>Math.round(v*2)/2;
    const width=half(Math.max(CV_PHOTO_MIN_MM,Math.min(CV_PHOTO_MAX_MM,finite(patch.width,place.widthMm))));
    const min=Math.ceil(border*2)/2,xMax=Math.floor((210-width-border)*2)/2,yMax=Math.floor((297-width*ratio-border)*2)/2;
    const x=half(Math.min(xMax,Math.max(min,finite(patch.x,current.physicalX)))),y=half(Math.min(yMax,Math.max(min,finite(patch.y,place.yMm))));
    const logicalX=layout==="modern"&&(patch.mirrored??current.mirrored)?210-x-width:x;
    const page=Math.max(1,Number.isSafeInteger(patch.page)?patch.page!:current.page);
    raw.photoPlacement={...normalizeCvPhotoPlacement({...place,mode:"frei",xMm:logicalX,yMm:y,widthMm:width}),...(page>1?{page}:{})};
  }
  return {...project,cv:{...project.cv,portableState:raw}};
}
export function resetStandaloneCvPhotoPlacement(project:any){
  const current=standaloneCvPhotoPlacementSettings(project);if(!current)return project;
  const place={...DEFAULT_CV_PHOTO_PLACEMENT,frameColor:current.place.frameColor};
  return {...project,cv:{...project.cv,portableState:{...project.cv.portableState,photoPlacement:place}}};
}

export function resetStandalonePhotoStyle(project:any,part:"cover"|"cv"){
  if(part==="cover")return patchCoverPhotoBlock(project,{},["ratio","radius","imgZoom","imgX","imgY","borderWidth","borderColor"]);
  const raw={...project.cv.portableState};delete raw.photoStyle;
  if(raw.photoPlacement)raw.photoPlacement={...raw.photoPlacement,frameColor:null};
  return {...project,cv:{...project.cv,portableState:raw}};
}

export function realignStandaloneCoverFooter(project:any) {
  const cover=project.cover;if(!cover)throw Error("Das Titelblatt fehlt.");
  const migrated:any=migrateStandaloneCoverLayout(project);
  const active=migrated.cover.template;
  const layout=migrated.cover.layout??{};
  const previous=layout[active]??{};
  const reset=resetCoverFooterGeometry(previous);
  for(const id of ["kontaktTitel","kontakt","beilagenTitel","beilagen"]){
    if(previous[id]?.hidden!==undefined)reset[id]={...reset[id],hidden:previous[id].hidden};
  }
  return {...migrated,cover:{...migrated.cover,layout:{...layout,[active]:reset}}};
}
export const standaloneProfessionSuggestions = LEHRBERUFE;
export const standaloneReadable = readable;

export const standaloneTemplateChoices = [...new Map([...TEMPLATES,...FRESH_TEMPLATE_REGISTRY,...ADDITIONAL_TEMPLATE_DEFINITIONS].map(t=>[t.id,t])).values()]
  .filter(({id})=>!["warm3","warm4","warm5"].includes(id))
  .map(({id,name,description})=>{
    const slots=coverTemplateSlots(id);
    const ordered=[...slots.filter(s=>s.key==="bg"),...slots.filter(s=>s.key!=="bg")];
    return {id,name,description,swatch:ordered.map(s=>({key:s.key,color:s.default}))};
  })
  .sort((a,b)=>a.name.localeCompare(b.name,"de",{sensitivity:"base"}));

// Main's 12 coordinated palettes are shared by every editor.
export function standalonePaletteModel(project:any,part:"cover"|"cv"|"letter") {
  const doc=project[part],template=part==="cover"?doc.template:doc.design.template;
  const slots=coverTemplateSlots(template);
  const saved=part==="cover"?(doc.colors?.[template]??{}):(doc.design.colors??{});
  const defaults=part==="letter"?defaultLetterColors(template):resolveCoverPalette(template);
  const colors={...defaults,...saved};
  return {slots,colors,palettes:part==="letter"&&template==="brief"?[]:palettesFor(slots),isActive};
}

// Original Main examples, without replacing other documents or media.
export function replaceStandaloneContent(project:any,part:"cover"|"cv"|"letter",mode:"demo"|"clear") {
  const current=project?.[part];
  if(!current || !["demo","clear"].includes(mode))throw new Error("Dieses Dokument ist nicht verfügbar.");
  const demo=mode==="demo";
  let data:any;
  if(part==="cover"){
    const blank={meta:{...EMPTY_META},hideDefaultEyebrow:true,kicker:"",eyebrow:"",beruf:"",lehrbeginn:"",
      vorname:"",nachname:"",adresse:"",plzOrt:"",telefon:"",email:"",geburtsdatum:"",
      lehrbetrieb:"",ansprechperson:"",betriebAdresse:"",ort:"",datum:"",labelKontakt:"",labelEmpfaenger:""};
    data={...structuredClone(demo?DEMO_DATA:blank),kicker:DEFAULTS.KICKER,
      showBetriebOnCover:current.data.showBetriebOnCover===true,showBeilagenOnCover:current.data.showBeilagenOnCover!==false,
      beilagen:[...DEFAULT_COVER_BEILAGEN],foto:current.data.foto??null};
  }else if(part==="cv"){
    data=structuredClone(demo?DEMO_CV:emptyCv);
    data.person={...data.person,foto:current.data.person?.foto??null};
    // Keep the document's chosen presentation; reset content-created rubrics.
    if(current.data.person?.nameStyle!==undefined)data.person.nameStyle=structuredClone(current.data.person.nameStyle);
    for(const key of ["sectionLayouts","referencesSideBySide"])if(current.data[key]!==undefined)data[key]=structuredClone(current.data[key]);
  }else{
    data={...structuredClone(demo?DEMO_LETTER:EMPTY_LETTER),
      ...(demo?{text:completeLetterEditorValue({...DEMO_LETTER,bodyMode:"imported-unified-v1"}).text}:{}),
      bodyMode:"unified-v1",anrede:"",gruss:"",unterschrift:"",
      images:structuredClone(current.data.images??[]),beilagen:[...DEFAULT_LETTER_BEILAGEN]};
  }
  return {...project,[part]:{...current,data}};
}

// Pure portable equivalents of the Main editor's typography controls and
// reset actions. Never clear input text, photos, custom-element contents, or
// the selected template. Keep shared stationery when resetting a single part.
export const standaloneFontChoices = Object.entries(FONT_LABELS);
export function resetStandaloneDesign(project:any,part:"cover"|"cv"|"letter") {
  const current=project[part];
  if (!current) return project;
  if (part==="cover") return {...project,cover:{...current,colors:{},layout:{},
    font:DEFAULTS.DOCUMENT_FONT,fontScale:FONT.DEFAULT_SCALE}};
  const previousChrome=normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter));
  const chrome=!previousChrome.sync ? {...previousChrome,[part]:{...DEFAULT_DOSSIER_CHROME_STATE[part]}}
    : part==="letter" ? {...previousChrome,shared:{...previousChrome.shared,letterRecipientOffsetYMm:0},
        letter:{...previousChrome.letter,letterRecipientOffsetYMm:0}} : previousChrome;
  const pageMargins={...project.pageMargins};delete pageMargins[part];
  const fieldTypography=project.fieldTypography ? {...project.fieldTypography,[part]:{}} : undefined;
  const shared={...project,chrome,pageMargins,...(fieldTypography?{fieldTypography}:{})};
  const template=current.design.template;
  if (part==="cv") {
    const data={...current.data,person:{...current.data.person},sectionLayouts:{}};
    delete data.person.nameStyle;delete data.sectionOrder;delete data.referencesSideBySide;
    const portableState={...current.portableState,layout:standaloneClassicCv(template)?"classic":"modern"};
    for (const key of ["mirrored","infoPosition","placements","sectionGapMm","documentTitleMarginTopPx","continuationTopMarginMm","continuationGapMm","photoStyle","photoPlacement","textAlign"]) delete portableState[key];
    return {...shared,cv:{...current,data,portableState,elementStyles:{},design:{template,
      colors:Object.fromEntries(coverTemplateSlots(template).map(s=>[s.key,s.default])),
      paperColor:null,font:DEFAULTS.DOCUMENT_FONT,bgOpacity:.25,useElements:false,
      chromeContent:current.design.chromeContent}}};
  }
  const data={...current.data,richTextHtml:resetLetterRichTypography(current.data.richTextHtml),
    importedBody:current.data.importedBody?{...current.data.importedBody,
      richTextHtml:resetLetterRichTypography(current.data.importedBody.richTextHtml)}:undefined,
    images:current.data.images?.map((image:any,index:number)=>({...image,side:"right",
      topMm:Math.min(LETTER_IMAGE_MAX_TOP_MM,LETTER_IMAGE_DEFAULT_TOP_MM+index*(LETTER_IMAGE_DEFAULT_WIDTH_MM+LETTER_IMAGE_DEFAULT_GAP_MM)),
      widthMm:LETTER_IMAGE_DEFAULT_WIDTH_MM,gapMm:LETTER_IMAGE_DEFAULT_GAP_MM}))};
  return {...shared,letter:{...current,data,design:{...emptyLetterDesign(),template,
    colors:defaultLetterColors(template),continuationTopMarginMm:null,
    chromeContent:current.design.chromeContent,
    freeElements:current.design.freeElements?{items:current.design.freeElements.items,styles:{}}:undefined}}};
}

// Use the same saved-project normalization and text measurements as Main.
// The DOM painter remains independent of React.
// CSS gradients from Main's studio-rework.css, resolved against dossier colours.
function studio2CoverStops(base: string, signal: boolean) {
  return templateLinearVeilStops({tint:"FFFFFF",stops:[
    {offsetPct:0,opacity:signal ? .18 : .055},
    {offsetPct:signal ? 60 : 58,opacity:0},{offsetPct:100,opacity:0},
  ]},base);
}

export function modernAuthoredCover(raw: unknown) {
  const original = coverPdfDocumentFromSaved(raw);
  const cover = original && fitScaledCitrusAttachmentHeading(original);
  if (!cover || !templateSupported("cover",cover.template)) return null;
  const colors = cover.colors.coverPaper
    ? {...cover.colors,bg:cover.colors.coverPaper} : cover.colors;
  const blocks = normalizedCoverLabels(cover.blocks, cover.data.labelKontakt);
  const metrics = resolveLayout(blocks,cover.fontScale);
  return {
    template:cover.template, colors, photo:cover.data.foto, fontScale:cover.fontScale,
    edelSignatureArt:["edel","edelDark"].includes(cover.template) ? edelSignatureBand(colors.accent) : undefined,
    photoFrameExplicit:["borderWidth","borderColor"].some(k=>Object.hasOwn((raw as any)?.layout?.[cover.template]?.foto??{},k)),
    designControls:{slots:coverTemplateSlots(cover.template),templates:standaloneTemplateChoices.filter(({id})=>templateSupported("cover",id))},
    citrusCard:cover.template==="citrus" ? CITRUS_COVER_CARD : null,
    ledgerMotifs:cover.template==="ledger" ? registeredAppCoverProfile("ledger")?.structuralMotifs
      ?.filter(motif=>motif.shape==="rect" && motif.fillSlot)
      .map(motif=>({xMm:motif.xFraction*210,yMm:motif.topMm,wMm:motif.widthFraction*210,
        hMm:motif.heightMm,opacity:motif.opacity ?? 1,color:resolveColor(motif.fillSlot!,colors)})) : undefined,
    studio3Motifs:String(cover.template)==="studio3" ? STUDIO_3.cover.motifs?.map(motif=>({
      x:motif.xFraction*210,y:motif.topMm,w:motif.widthFraction*210,h:motif.heightMm!,
      path:motif.path,radius:motif.cornerRadiiMm?.[3],angle:motif.angleDeg,
      tint:motif.gradientTint,opacity:motif.opacity ?? 1,
      color:resolveColor(motif.fillSlot ?? "primary",colors),
    })) : undefined,
    studio2Motifs:cover.template==="studio2" ? registeredAppCoverProfile("studio2")?.structuralMotifs?.map(motif=>{
      const base=resolveColor(motif.fillSlot ?? "primary",colors);
      return {x:motif.xFraction*210,y:motif.topMm,w:motif.widthFraction*210,h:motif.heightMm!,
        radius:motif.cornerRadiiMm?.[3] ?? 0,angle:motif.angleDeg ?? 0,base,
        stops:studio2CoverStops(base.slice(1),motif.xFraction!==0)};
    }) : undefined,
    verlaufGradient:cover.template==="verlauf" ? registeredAppCoverProfile(cover.template)?.structuralMotifs?.[0]?.angleDeg : undefined,
    verlauf2Motifs:["verlauf2","verlauf3"].includes(cover.template) ? registeredAppCoverProfile(cover.template)?.structuralMotifs : undefined,
    petrolFade:cover.template==="colorful" ? {heightMm:PETROL_COVER_FADE_HEIGHT_MM,background:petrolCoverGradient(colors)} : null,
    edgeMotifs:cover.template==="edge" ? EDGE.cover.motifs?.map(motif=>({
      xMm:motif.xFraction*210,yMm:motif.topMm,wMm:motif.widthFraction*210,hMm:motif.heightMm,
      path:motif.path,color:resolveColor(motif.fillSlot ?? "primary",colors),
      end:motif.endSlot ? resolveColor(motif.endSlot,colors) : undefined,
    })) : undefined,
    paperMotifs:["pastell","gallery","forestFlow","aurora","monoLuxe","glow"].includes(cover.template) ? (["forestFlow","monoLuxe"].includes(cover.template) ? nextTemplate(cover.template).cover.motifs : registeredAppCoverProfile(cover.template)?.structuralMotifs)
      ?.filter(motif=>motif.shape==="rect" && motif.fillSlot)
      .map(motif=>({xMm:motif.xFraction*210,yMm:motif.topMm,wMm:motif.widthFraction*210,
        hMm:motif.heightMm,radii:motif.cornerRadiiMm,opacity:motif.opacity ?? 1,
        end:motif.endSlot ? resolveColor(motif.endSlot,colors) : undefined,angle:motif.angleDeg,
        color:resolveColor(motif.fillSlot!,colors)})) : undefined,
    prismMotifs:cover.template==="prism" ? registeredAppCoverProfile("prism")?.structuralMotifs
      ?.filter(motif=>motif.shape==="path" && motif.path && motif.fillSlot)
      .map(motif=>({xMm:motif.xFraction*210,yMm:motif.topMm,wMm:motif.widthFraction*210,
        hMm:motif.heightMm,path:motif.path!,color:resolveColor(motif.fillSlot!,colors)})) : undefined,
    photoFrame:["warm3","studio","sonne","pastell","welle","blockig","freundlich","klassisch","edel","edelDark","horizon","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3"].includes(cover.template) ? {
      gapMm:FRAME.GAP_PX*25.4/96*(cover.template==="warm3" || cover.template==="sunrise" || String(cover.template)==="studio3" ? .8 : cover.template==="ledger" ? .78 : ["prism","studio2"].includes(cover.template) ? .82 : ["monoLuxe","glow","verlauf2","verlauf3"].includes(cover.template) ? (registeredAppCoverProfile(cover.template)?.photoTransform?.scale ?? 1) : 1),
      widthMm:FRAME.PHOTO_WIDTH*(cover.template==="warm3" || cover.template==="sunrise" || String(cover.template)==="studio3" ? .8 : cover.template==="ledger" ? .78 : ["prism","studio2"].includes(cover.template) ? .82 : cover.template==="verlauf2" ? .8 : cover.template==="verlauf3" ? .81 : 1),
    } : null,
    initials:[cover.data.vorname,cover.data.nachname].map(v=>v?.[0] ?? "").join("").toUpperCase(),
    blocks:blocks.filter(block=>cover.template!=="neon" || block.id!=="trenner").map(block=>{
      const {y:baseY,size} = metrics[block.id];
      const horizon=cover.template==="horizon";
      const visualProfile=["warm3","sonne","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","studio3","studio2","forestFlow","aurora","monoLuxe","glow","verlauf2","verlauf3"].includes(cover.template) ? registeredAppCoverProfile(cover.template) : undefined;
      const textTransform=block.kind==="text" ? visualProfile?.textTransforms?.[block.id] : undefined;
      const t=textTransform?.onlyDefaultGeometry && ["x","w","align"].some(key=>hasUserStyle(block,key as "x"|"w"|"align"))
        ? undefined : textTransform;
      const photo=block.kind==="photo" ? visualProfile?.photoTransform : undefined;
      const y=baseY+(horizon ? (block.id==="name" ? -10 : ["beruf","lehrbeginn"].includes(block.id) ? -8 : 0) : t?.yMm ?? photo?.yMm ?? 0);
      const role = cover.template === "citrus" ? coverTextRole(block) : undefined;
      const cssText=["studio","sonne","pastell","welle","blockig","freundlich","edel","edelDark","colorful","forestFlow","terracotta","neon","verlauf","verlauf2","verlauf3"].includes(cover.template) && block.kind==="text"
        ? (["edelDark","studio","colorful","blockig","welle","pastell","sonne"].includes(cover.template) ? coverTextPresentation : coverTextPresentationForDocx)(block,cover.template,colors) : undefined;
      const st = cssText
        ? {...cssText.style,opacity:cssText.style.opacity*cssText.paintOpacity}
        : (horizon || cover.template==="orbit" || cover.template==="diagonal" || visualProfile) && block.kind==="text"
        ? {...coverTextPresentationForDocx(block,cover.template,colors).style}
        : {...block.style};
      if (t) { st.x+=t.xMm; if ((["ledger","prism","gallery","edge","studio3"].includes(cover.template) && block.id!=="eyebrow" || cover.template==="studio2" || cover.template==="ribbon" && !hasUserStyle(block,"w")) && t.widthMm) st.w=cover.template==="studio2" && block.id==="eyebrow" ? 90 : t.widthMm; }
      if (t && ["prism","studio2","studio3"].includes(cover.template) && ["name","beruf","lehrbeginn"].includes(block.id)) st.align="left";
      if (photo) {
        st.x+=photo.xMm; st.w*=photo.scale;
        if (["warm3","sunrise","ledger","prism","gallery","edge","studio3","studio2","forestFlow","aurora","monoLuxe","glow","verlauf2","verlauf3"].includes(cover.template)) {
          if (st.radius && st.radius<999) st.radius*=photo.scale;
          if (st.borderWidth!=null) st.borderWidth*=photo.scale;
        }
      }
      if (["verlauf2","verlauf3"].includes(cover.template) && block.kind==="text" && ["eyebrow","ortDatum","kicker","beruf","name","anTitel","empfaenger"].includes(block.id)) st.color="#ffffff";
      if (["klassisch","edel","edelDark"].includes(cover.template) && ["kontaktTitel","beilagenTitel"].includes(block.id)) {st.uppercase=true;st.tracking=0;}
      if ((horizon || cover.template==="forestFlow") && block.id==="lehrbeginn" && st.bg) st.bgRadius=9999;
      let textWrap: "balance" | "pretty" | undefined;
      let whiteSpace: "pre-line" | undefined;
      let overflowWrap: "anywhere" | undefined;
      if (cover.template==="ribbon" || cover.template==="cove" || cover.template==="sunrise" || cover.template==="ledger" || cover.template==="prism" || cover.template==="gallery" || cover.template==="edge" || cover.template==="colorful" || ["studio","sonne","pastell","blockig","welle"].includes(cover.template) || ["studio2","studio3"].includes(cover.template)) {
        const cssRole=coverTextRole(block,cover.template);
        if (cssRole==="name" || cssRole==="subtitle" || cssRole==="heading") textWrap="balance";
        else if (cssRole==="body") { textWrap="pretty"; whiteSpace="pre-line"; }
        if (block.id==="kontakt" || block.id==="beilagen") overflowWrap="anywhere";
      }
      if (role) {
        // The role CSS in Main is applied after the authored geometry is
        // measured. Port only the presentation, without mutating the draft.
        const {typography:t,headingStyle:h,accentTreatment:a}=dossierThemeFor(cover.template);
        const set=<K extends keyof typeof st>(key:K,value:typeof st[K])=>{
          if (!hasUserStyle(block,key)) st[key]=value;
        };
        if (role==="name" || role==="subtitle") {
          const name=role==="name";
          set("weight",name ? t.nameWeight : t.subtitleWeight);
          set("tracking",name ? t.nameTrackingEm : t.subtitleTrackingEm);
          set("lineHeight",name ? t.nameLineHeight : t.subtitleLineHeight);
          textWrap="balance";
        } else if (role==="heading") {
          const quiet=block.id==="kontaktTitel" || block.id==="beilagenTitel";
          set("weight",h.weight);
          set("tracking",quiet ? 0 : h.trackingEm);
          set("lineHeight",h.lineHeight);
          set("uppercase",quiet || h.uppercase);
          if (!hasUserStyle(block,"opacity")) st.opacity*=a.opacity;
          textWrap="balance";
        } else if (role==="body" || role==="muted") {
          set("weight",t.bodyWeight);
          set("lineHeight",t.bodyLineHeight);
          if (role==="muted") set("opacity",t.mutedOpacity);
          else {
            textWrap="pretty";
            whiteSpace="pre-line";
            if (block.id==="kontakt" || block.id==="beilagen") overflowWrap="anywhere";
          }
        }
        if (block.id==="lehrbeginn") st.bgRadius=9999;
      }
      const documentInk=colors.coverInk && coverTextRole(block,cover.template) && !hasUserStyle(block,"color");
      if (documentInk) st.color=colors.coverInk;
      return {
        ...block,y,size:cover.template==="forestFlow" && block.id==="ortDatum" && !hasUserStyle(block,"size") ? st.size : size,
        inlinePrefix:block.id==="beruf" && block.lines.length===2 && block.lines.some(line=>typeof line!=="string")
          ? registeredAppCoverProfile(cover.template)?.inlineTitlePrefix : undefined,
        style:{...st,textWrap,whiteSpace,overflowWrap,
          fontFamily:cover.template==="forestFlow" && ["eyebrow","ortDatum"].includes(block.id) && !hasUserStyle(block,"font")
            ? '"Helvetica Neue", Helvetica, Arial, ui-sans-serif, system-ui, sans-serif' : FONT_STACKS[st.font],
          color:resolveColor(st.color,colors),
          bg:st.bg ? resolveColor(st.bg,colors) : null, fill:st.fill ? resolveColor(st.fill,colors) : null,
          borderColor:resolveColor(st.borderColor ?? st.color,colors),
          gradFrom:st.gradFrom ? resolveColor(st.gradFrom,colors) : null,
          gradTo:st.gradFrom ? resolveColor(st.gradTo ?? st.gradFrom,colors) : null},
        lines:block.lines.map(line=>typeof line === "string" ? [{t:line}]
          : line.map(seg=>({...seg,color:documentInk ? colors.coverInk : ["verlauf2","verlauf3"].includes(cover.template) && ["eyebrow","ortDatum","kicker","beruf","name","anTitel","empfaenger"].includes(block.id) ? "#ffffff" : seg.color ? resolveColor(seg.color,colors) : undefined}))),
      };
    }),
  };
}

// One A4 coordinate system for the standalone CV and Main, with no React store.
export function modernAuthoredCv(project: Parameters<typeof modernSidebarProbeSnapshot>[0] | null) {
  if (!project) return null;
  const cv = cvPdfDocumentFromSaved(project.cv);
  if (!cv||!["modern","brief","aurora","citrus","human","serioes","edge","glow","violetPulse","sonne","freundlich","edelDark","edel","welle","pastell","klassisch","monoLuxe","terracotta","colorful","studio3","cove","prism","ledger","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(cv.design.template)) return null;
  const template=cv.design.template;
  const state = (project.cv as {portableState?:PortableCvState}).portableState;
  const layout = state?.layout ?? defaultCvLayoutForTemplate(template);
  if (layout !== "modern" && layout !== "executive") return null;
  if(Object.entries(cv.data.sectionLayouts??{}).some(([key,v])=>v?.positioning==="free"&&
    !standaloneSidebarFree(template,key)))return null;
  const mirrored = state?.infoPosition === "mirrored" ||
    (state?.infoPosition === undefined && state?.mirrored === true);
  const side = mirrored ? "right" : "left";
  const frame = cvFrameFor(template);
  const {options:chrome,contact,content:chromeContent} = resolveDossierChromeSnapshot({
    cv, cover:coverPdfDocumentFromSaved(project.cover), letter:letterPdfDocumentFromSaved(project.letter),
  },normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter))).cv;
  const savedMargins = normalizeDossierPageMarginsState(project.pageMargins);
  const design = {...cv.design,colors:dossierInteriorColors(template,cv.design.colors)};
  const p = cv.data.person;
  const person = cvSectionLayout(cv.data,"person");
  const custom = cvSectionOrder(cv.data)[0] !== "person" ||
    person.page !== 1 || person.width !== "full" || person.positioning !== "flow" || person.packing !== "rows";
  const place = normalizeCvPhotoPlacement(state?.photoPlacement);
  const position = resolveCvPhotoPosition(place,{template,layout:"modern",legacyMirrored:mirrored});
  const sidebarPhoto = !!p.foto && !custom && position === side;
  const shape = normalizeDossierPhotoStyle(state?.photoStyle);
  const sidebar = sidebarPlan(cv.data);
  const palette = resolveCvPalette(design);
  const tint = ["cove","prism","ledger","orbit","gallery","warm2","ribbon","studio2"].includes(template)&&design.bgOpacity===.25?0:cvVisualPolicy(template,"modern",design.bgOpacity).sidebarTint;
  const area = template==="terracotta" ? (cv.design.colors.primary || cv.design.colors.accent || "#1b1b1b") : design.colors.primary || design.colors.accent || palette.accent;
  const safeNarrowRail=["blockig","studio"].includes(template);
  const railColors = frame.id === "column" ? onColorRoles(safeNarrowRail? (template==="blockig"?"#1b1b1b":"#111111"):area,design.colors.accent) :
    {...palette,bg:palette.paper};
  const placements = {...DEFAULT_CV_PLACEMENTS};
  for (const [key,value] of Object.entries(state?.placements ?? {})) {
    if ((value === "side" || value === "main") && (Object.hasOwn(placements,key) || isCustomSectionKey(key)))
      Object.assign(placements,{[key]:value});
  }
  const {person:bodyPerson}=cvBodyData(cv.data,template==="terracotta"?{...chrome,headerShowAddress:false,headerShowPhone:false,headerShowEmail:false}:chrome);
  const localContact=dossierContactFromCv(cv.data);
  const cvContact={...contact};
  for (const key of ["name","address","place","phone","email"] as const) {
    if (localContact[key]) cvContact[key]=localContact[key];
  }
  const defaults=dossierChromePaletteDefaults(template,design.colors);
  const header=chrome.headerBackgroundColor ?? (chrome.headerMode==="contact" ? (chrome.resolvedPalette?.colors ?? design.colors).primary ?? defaults.header : defaults.header);
  const footer=chrome.footerBackgroundColor ?? defaults.footer;
  const chromePage=(index:number)=>({
    chrome,contact:cvContact,chromeContent,header,footer,fonts:FONT_STACKS,palette,design:{template},fieldStyles:standaloneFieldStyles(project,"cv"),scope:"cv",footerInsetLeft:savedMargins.cv?.left??24,footerInsetRight:savedMargins.cv?.right??23,
    font:FONT_STACKS[design.font ?? "sans"],
    headerInk:chrome.headerTextColor ?? onColorRoles(header,chrome.headerGradientColor??header).ink,
    footerInk:chrome.footerTextColor ?? onColorRoles(footer,chrome.footerGradientColor??footer).ink,
    headerHeight:dossierHeaderVisualHeightMmForOptions(chrome,index),
    reducedContact:hasReducedContinuationHeader(chrome,index),
    geometry:{
      effectiveHeaderMode:effectiveDossierHeaderModeForOptions(chrome,index),
      effectiveFooterMode:chrome.footerMode,
      content:{left:savedMargins.cv?.left ?? 14,right:savedMargins.cv?.right ?? 14},
      footer:{height:dossierFooterVisualHeightMmForOptions(chrome),showAttachments:false},
    },
  });
  // A freely positioned personal composite does not change the stationery.
  // The Classic chrome supplier does not render that special personal layout,
  // so take only its paint/header/footer via a private, flowing semantic seed.
  // Keep the actual saved person and its independent geometry untouched.
  const chromeSeed=person.positioning==="free"?{...project,cv:{...(project.cv as any),data:{...(project.cv as any).data,sectionLayouts:{...(project.cv as any).data.sectionLayouts,person:{...person,positioning:"flow",width:"full",page:1,packing:"rows"}}}}}:project;
  const portableChrome=template!=="modern"?supportedAuthoredCv({...chromeSeed,cv:{...(chromeSeed.cv as any),portableState:{...state,layout:"classic"}}})?.chromePages?.map(page=>{
    if(template==="aurora")return {...page,auroraChrome:undefined};
    return page;
  }):undefined;
  const density=template==="freundlich"?.895:["edelDark","studio3","diagonal"].includes(template)?1:["brief","edge","glow","violetPulse","monoLuxe","colorful","horizon","sunrise","gallery","forestFlow","verlauf2","verlauf3","blockig"].includes(template)?.995:.9;
  const typography=template!=="modern"?dossierThemeFor(template).typography:undefined;
  const portableCitrus=template==="citrus";
  const rawColors=cv.design.colors;
  const motifColor=(keys:string[])=>keys.map(k=>rawColors[k]).find(c=>/^#[\da-f]{6}$/i.test(c??""))??"#111111";
  const motifOpacity=normalizeLetterMotifOpacity(design.bgOpacity);
  const cardPaper=design.paperColor??"#fffdf9";
  const portableCard=portableCitrus?{
    start:motifColor(["primary","accent","secondary","ink"]),end:motifColor(["secondary","accent","primary","ink"]),
    opacity:motifOpacity,paper:cardPaper
  }:undefined;
  const pageGeometry=(index:number)=>{
    const result=cvSidebarGeometry(frame,index,design.sidebarPct,chrome,
      {pageMargins:savedMargins.cv ?? null,continuationTopMarginMm:index?millimetres(state?.continuationTopMarginMm ?? state?.continuationGapMm)??null:null},
      side,index?false:sidebarPhoto,custom);
    if(template==="studio3"&&!savedMargins.cv){
      const old=result.rail.widthMm,next=58;
      result.rail.widthMm=next;result.rail.leftMm=mirrored?210-next:0;
      const l=mirrored?210-next+10:10;
      result.sideText.leftMm=l;result.sideText.widthMm=next-18;result.rail.padding.left=10;result.rail.padding.right=8;result.rail.bottomMm=0;
      result.mainText.leftMm=mirrored?20:next+8;
      result.mainText.widthMm=mirrored?210-next-8-20:210-(next+8)-20;
      result.rail.topMm=index?4:60;
      result.mainText.bottomMm=Math.max(8,result.mainText.bottomMm);
      Object.assign(result.mainText,{bottom:result.mainText.bottomMm});
      if(!index){
        const h=dossierHeaderVisualHeightMmForOptions(chrome,index);
        const contactMode=effectiveDossierHeaderModeForOptions(chrome,index)==="contact";
        // Main's rail portrait begins independently of the contact masthead;
        // only the title/reading story moves below the selected header.
        result.sideText.topMm=Math.max(71,h+(chrome.headerGapMm??4)+3);
        result.mainText.topMm=25+h+(contactMode?8:0);
      }
    }
    if(["ribbon","studio2","blockig","studio"].includes(template)){
      const ribbon=template==="ribbon",studio2=template==="studio2";
      // Old fixed 19/20 mm decorative rails are too narrow for a reading
      // story. Restore the actual ribbon/studio2 grid, and provide a safe
      // readable legacy rail for the two unusably narrow column templates.
      const ribbonMasonry=ribbon&&((state as any)?.standaloneMasonryRail||Object.entries(cv.data.sectionLayouts??{}).some(([key,v])=>v?.width==="half"&&v.packing==="masonry"&&(placements[key as keyof typeof placements]??"main")==="side"));
      const next=ribbon?(ribbonMasonry?58:36):studio2?58:58,left=ribbon?7:studio2?9:10,right=ribbon?4:studio2?9:9;
      result.rail.leftMm=mirrored?210-next:0;result.rail.widthMm=next;
      result.rail.padding.left=left;result.rail.padding.right=right;
      result.sideText.leftMm=result.rail.leftMm+left;result.sideText.widthMm=next-left-right;
      const contentLeft=mirrored?20:next+8;result.mainText.leftMm=contentLeft;result.mainText.widthMm=210-next-8-20;
      result.mainText.bottomMm=Math.max(8,result.mainText.bottomMm);Object.assign(result.mainText,{bottom:result.mainText.bottomMm});
      if(!index){const h=dossierHeaderVisualHeightMmForOptions(chrome,index),contactMode=effectiveDossierHeaderModeForOptions(chrome,index)==="contact";
        result.sideText.topMm=ribbon? (sidebarPhoto?34.5:27.5)+(contactMode?h-4:0):studio2?(sidebarPhoto?14:14)+(contactMode?h-4:0):Math.max(18,h+4);
        if(studio2)result.mainText.topMm=Math.max(15,h+11);
        result.rail.padding.top=Math.max(0,result.sideText.topMm-result.rail.topMm);
      }
      if(index&&studio2&&!savedMargins.cv){const h=dossierHeaderVisualHeightMmForOptions(chrome,index);const isContact=effectiveDossierHeaderModeForOptions(chrome,index)==="contact";result.mainText.topMm=Math.min(result.mainText.topMm,isContact?h+11:15);result.sideText.topMm=Math.min(result.sideText.topMm,isContact?h+10:14);result.rail.padding.top=Math.max(0,result.sideText.topMm-result.rail.topMm);}
      if(savedMargins.cv){const m=savedMargins.cv;result.mainText.leftMm=Math.max(result.mainText.leftMm,m.left??0);result.mainText.widthMm=Math.max(25,Math.min(result.mainText.widthMm,210-result.mainText.leftMm-(m.right??0)));}
    }
    if(template==="ledger"&&!savedMargins.cv){
      const next=46;
      result.rail.widthMm=next;result.rail.leftMm=mirrored?210-next:0;
      result.sideText.leftMm=mirrored?172:8;result.sideText.widthMm=30.5;result.rail.padding.left=8;result.rail.padding.right=7.5;
      result.mainText.leftMm=mirrored?20:54;result.mainText.widthMm=136;
      result.mainText.bottomMm=Math.max(8,result.mainText.bottomMm);Object.assign(result.mainText,{bottom:result.mainText.bottomMm});
      if(!index){const contactMode=effectiveDossierHeaderModeForOptions(chrome,index)==="contact";result.sideText.topMm=sidebarPhoto?(contactMode?38:30):(contactMode?35:27.5);result.rail.padding.top=result.sideText.topMm-result.rail.topMm;}
    }
    // Imported column templates keep their readable reviewed automatic rail
    // at the default ratio. A non-default user value is a deliberate width
    // adjustment, including for layouts whose original decorative frame was
    // fixed. Preserve padding/physical outside margins and move both stories.
    const requested=design.sidebarPct??.3;
    if(template!=="modern"&&Math.abs(requested-.3)>.0001){
      const width=Math.round(210*Math.max(.22,Math.min(.5,requested)));
      const oldRail=result.rail.widthMm;
      if(Math.abs(width-oldRail)>.1){
        const delta=width-oldRail;
        result.rail.widthMm=width;result.rail.leftMm+=mirrored?-delta:0;
        result.sideText.leftMm+=mirrored?-delta:0;result.sideText.widthMm=Math.max(10,result.sideText.widthMm+delta);
        if(!mirrored)result.mainText.leftMm+=delta;
        result.mainText.widthMm=Math.max(25,result.mainText.widthMm-delta);
      }
    }
    if(["cove","prism","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(template)){result.mainText.bottomMm=Math.max(8,result.mainText.bottomMm);Object.assign(result.mainText,{bottom:result.mainText.bottomMm});}
    if(portableCitrus){result.mainText.bottomMm=Math.max(15,result.mainText.bottomMm);Object.assign(result.mainText,{bottom:result.mainText.bottomMm});}
    if(["aurora","sonne","freundlich","klassisch","colorful"].includes(template)){
      // Reserve the real stationery footer before page packing, including
      // a small native table-end clearance. No entry may touch the band.
      result.mainText.bottomMm=Math.max(result.mainText.bottomMm,dossierFooterVisualHeightMmForOptions(chrome)+2);
      Object.assign(result.mainText,{bottom:result.mainText.bottomMm});
    }
    if(customFooterGeometry(chrome)){
      const reserve=dossierFooterVisualHeightMmForOptions(chrome)+1;
      result.mainText.bottomMm=Math.max(result.mainText.bottomMm,reserve);
      // Standalone's authored story consumes the Classic-compatible bottom
      // key; keep the original stock layout unchanged and reserve explicit
      // footer space on both Sidebar stories and both physical pages.
      Object.assign(result.mainText,{bottom:result.mainText.bottomMm});
      result.rail.padding.bottom=Math.max(result.rail.padding.bottom,reserve);
    }
    if(template==="freundlich"&&index===0&&effectiveDossierHeaderModeForOptions(chrome,index)==="compact"){
      const top=standaloneWarmHeaderHeight(template,chrome,index)+(chrome.headerGapMm??4);
      result.mainText.topMm=Math.max(result.mainText.topMm,top);
      result.sideText.topMm=Math.max(result.sideText.topMm,top);
      result.rail.padding.top=Math.max(0,result.sideText.topMm-result.rail.topMm);
    }
    if(template==="studio2"&&effectiveDossierHeaderModeForOptions(chrome,index)==="compact"&&hasStockHeaderSurface(template,design.colors,chrome)){
      // Studio 2's stationery signal extends to 40 mm on both documents.
      const top=40+(chrome.headerGapMm??4);
      result.mainText.topMm=Math.max(result.mainText.topMm,top);
      result.sideText.topMm=Math.max(result.sideText.topMm,top);
      result.rail.padding.top=Math.max(0,result.sideText.topMm-result.rail.topMm);
    }
    if(savedMargins.cv||state?.continuationTopMarginMm!=null||state?.continuationGapMm!=null)
      Object.assign(result.mainText,{bottom:result.mainText.bottomMm});
    return result;
  };
  return {
    ...(template!=="modern"?{template,layout,mainDensity:density,typography,portableCard,portableStudio:template==="studio3",portableLedger:template==="ledger",portablePhysicalRail:["ribbon","studio2","blockig","studio"].includes(template),portableStudio2:template==="studio2",portableCardIdentity:["neon","verlauf"].includes(template),portableRailPaint:template==="forestFlow"?"#"+compositeTextColor(nativeHex(palette.accent,"111111"),nativeHex(palette.paper,"FFFFFF"),tint):undefined,portablePetrol:template==="colorful"?{base:cv.design.colors.primary??"#111111",rail:cv.design.colors.secondary??"#111111",middle:cv.design.colors.tertiary??"#111111"}:undefined,sideHobbyGapMm:["terracotta","gallery"].includes(template)?0:template==="ledger"?.8:2.6,portableGeneric:!["brief","aurora","citrus"].includes(template)}:{}),geometry:pageGeometry(0),continuationGeometry:pageGeometry(1),fieldStyles:standaloneFieldStyles(project,"cv"),...cvContactIdentity(bodyPerson,p,design),
    chromePages:portableChrome??[chromePage(0),chromePage(1)],
    bodyContact:[bodyPerson.adresse,bodyPerson.plzOrt,bodyPerson.telefon,bodyPerson.email].map(value=>value.trim()).filter(Boolean),
    personFree:standaloneSidebarFree(template,"person")&&person.positioning==="free"?{...person,personalInfoAligned:design.personalInfoAligned!==false,
      photoSide:position,contactPairs:[[bodyPerson.adresse,bodyPerson.plzOrt],[bodyPerson.telefon,bodyPerson.email]],
      birthWithContact:true}:undefined,
    personFlow:custom&&person.positioning==="flow"?{...person,precedingKeys:cvSectionOrder(cv.data).slice(0,cvSectionOrder(cv.data).indexOf("person")),personalInfoAligned:design.personalInfoAligned!==false,photoSide:position,contactPairs:[[bodyPerson.adresse,bodyPerson.plzOrt],[bodyPerson.telefon,bodyPerson.email]],birthWithContact:true}:undefined,
    placements, palette, explicitPaper:design.paperColor, documentColors:{ink:design.colors.cvInk,muted:design.colors.cvMuted,heading:design.colors.cvHeading},railColors, tint, fullRail:frame.id === "column",
    headingStyle:template==="terracotta"?{...dossierThemeFor(template).headingStyle,uppercase:false,trackingEm:.015,weight:700,lineHeight:1.1}:template==="gallery"?{...dossierThemeFor(template).headingStyle,uppercase:false,trackingEm:.035}:dossierThemeFor(template).headingStyle,
    explicitHeadingRule:design.headingRule, headingRule:design.headingRule==="short"?"full":design.headingRule,
    sectionTitle:{sizePx:design.sectionTitleFontSizePx,gapPx:design.sectionTitleMarginBottomPx,
      bold:design.sectionTitleBold,italic:design.sectionTitleItalic,underline:design.sectionTitleUnderline,
      color:design.sectionTitleColor},
    docTitle:{visible:design.showDocumentTitle!==false,
      sizePx:Math.max(10,Math.min(48,design.docTitleFontSizePx ?? CV_DOC_TITLE_DEFAULTS.fontSizePx)),
      gapPx:Math.max(0,Math.min(100,design.docTitleMarginBottomPx ?? CV_DOC_TITLE_DEFAULTS.marginBottomPx)),
      bold:design.docTitleBold ?? CV_DOC_TITLE_DEFAULTS.bold,italic:design.docTitleItalic,
      underline:design.docTitleUnderline,color:design.docTitleColor??(portableCitrus?"#6f3540":undefined)},
    namePt:p.nameStyle?.fontSizePt ?? smartNameSize([p.vorname,p.nachname].filter(Boolean).join(" "), "modern")*1.2*(design.titleScale ?? 1),
    nameStyle:p.nameStyle,portableNameInk:portableCitrus&&!p.nameStyle?.color&&!design.colors.cvInk?"#3f1d2b":undefined,
    explicitDocTitle:{sizePx:design.docTitleFontSizePx,color:design.docTitleColor,bold:design.docTitleBold,italic:design.docTitleItalic,underline:design.docTitleUnderline,gapPx:design.docTitleMarginBottomPx,topPx:millimetres(state?.documentTitleMarginTopPx)},
    familyLayouts:Object.fromEntries((cv.data.customSections ?? []).filter(section=>section.preset==="familie"||section.id==="familie")
      .map(section=>["custom:"+section.id,normalizeCvStructuredRowLayout(section.rowLayout)])),
    languages:cv.data.sprachen.filter(row=>row.name.trim()||row.niveau.trim()).map(row=>({name:row.name.trim(),level:row.niveau.trim()}))
      .filter(row=>row.name || row.level),
    fonts:FONT_STACKS,font: FONT_STACKS[design.font ?? "sans"], headingScale:design.headingScale ?? 1,
    rubric:resolveCvRubricOptions(design),
    bodyScale:design.bodyScale ?? 1, titleScale:design.titleScale ?? 1,
    sideBody:(sidebar.veryCompact ? 8.7 : sidebar.compact ? 9.1 : 9.5)*1.2*(design.bodyScale ?? 1),
    sideLine:1.23,sideCompact:sidebar.compact,
    sideHeadingPt:(sidebar.veryCompact ? 8.4 : sidebar.compact ? 8.8 : 9.2)*1.2*(design.headingScale ?? 1),
    sideSmall:(sidebar.veryCompact ? 8.2 : sidebar.compact ? 8.6 : 9.1)*1.2*(design.bodyScale ?? 1),
    sectionGap:normalizeCvSectionGapMm(state?.sectionGapMm), alignment:state?.textAlign === "justify" ? "justify" : "left",
    personalInfo:cvPersonalInfoLines(p,design),
    photo:{position:sidebarPhoto ? "sidebar" : position === "free" ? "free" : "main",page:state?.photoPlacement?.page??1,
      src:p.foto,shape:shape.shape,ratio:dossierPhotoRatio(shape.shape),crop:dossierPhotoCropStyle(shape),
      width:sidebarPhoto ? Math.min((["ribbon","studio2","blockig","studio"].includes(template)?(sidebar.veryCompact?25:28):cvSidebarPhotoWidthMm(frame,design.sidebarPct,sidebar.veryCompact)),template!=="modern"&&Math.abs((design.sidebarPct??.3)-.3)>.0001?pageGeometry(0).sideText.widthMm:Infinity) : place.widthMm,
      sideGap:sidebar.compact ? 3.8 : 5.3,
      x:position==="free"&&mirrored?210-place.xMm-place.widthMm:place.xMm,y:place.yMm,borderWidth:shape.borderWidth,borderColor:place.frameColor,frameExplicit:state?.photoStyle?.borderWidth!=null||!!place.frameColor},
  };
}

import {NEON_INTERIOR} from "../../src/lib/neon-interior";
import {letterPageGeometry,visibleLetterAttachments,letterDefaultPageMargins,letterSafePageMarginMinimums} from "../../src/components/letter/layout-system";
import {letterRichHtml,resetLetterRichTypography,sanitizeLetterRichHtml,richHtmlToPlainText,plainTextToRichHtml} from "../../src/components/letter/rich-text";
import {usesCompleteLetterFlow,usesCompleteLetterEditor,completeLetterEditorValue} from "../../src/components/letter/complete-body";
// The standalone editor uses the same persisted representation and whitelist
// as Main. Imported split roles stay intact until the user actually edits.
export {sanitizeLetterRichHtml,plainTextToRichHtml};
export function standaloneLetterEditorValue(project:any) {
  const data=project.letter.data;
  // All Standalone forms use one complete body. Retain the original split
  // layout as the export source until the first deliberate text edit.
  const normalized=data.bodyMode==="unified-v1" || data.bodyMode==="imported-unified-v1" ? data
    : {...data,bodyMode:"imported-unified-v1",unterschrift:data.unterschrift || (data.gruss?data.absenderName:"")};
  const complete=usesCompleteLetterEditor(normalized);
  const value=completeLetterEditorValue(normalized);
  return {complete,html:letterRichHtml(value.richTextHtml,value.text??"")};
}
export function editStandaloneLetterBody(project:any,html:string) {
  const current=standaloneLetterEditorValue(project);
  const richTextHtml=sanitizeLetterRichHtml(html);
  if (richTextHtml===current.html) return project;
  const text=richHtmlToPlainText(richTextHtml,true);
  // Keep Main's plain-text path when the complete editor has no formatting.
  const persistedHtml=richTextHtml.replace(/\u00a0/g," ")===plainTextToRichHtml(text) ? "" : richTextHtml;
  const data={...project.letter.data,text,richTextHtml:persistedHtml,
    ...(current.complete?{bodyMode:"unified-v1",anrede:"",gruss:"",unterschrift:"",importedBody:undefined}:{})};
  return {...project,letter:{...project.letter,data}};
}
import {normalizeLetterPaperColor,resolveLetterPalette,resolveLetterPaperColor} from "../../src/components/letter/letter-paper";
import {dossierThemeFor,effectiveDossierFont} from "../../src/lib/dossier-theme";
import {dossierChromePaletteDefaults,dossierChromePaintSlots} from "../../src/lib/dossier-chrome-colors";
import {dossierHeaderVisualHeightMmForOptions,dossierFooterVisualHeightMmForOptions,effectiveDossierHeaderModeForOptions,hasReducedContinuationHeader} from "../../src/lib/dossier-chrome";
import {
  DEMO_LETTER,EMPTY_LETTER,DEFAULT_LETTER_BEILAGEN,defaultLetterColors,emptyLetterDesign,normalizeLetterMotifOpacity,normalizeLetterSpacingMm,DEFAULT_LETTER_CLOSING_GAP_MM,DEFAULT_LETTER_SIGNATURE_GAP_MM,
} from "../../src/components/letter/types";
import {normalizeLetterImageGeometry,letterImagePlacementPatch,LETTER_IMAGE_MIN_WIDTH_MM,LETTER_IMAGE_MAX_WIDTH_MM,LETTER_IMAGE_MAX_TOP_MM,LETTER_IMAGE_DEFAULT_TOP_MM,LETTER_IMAGE_DEFAULT_WIDTH_MM,LETTER_IMAGE_DEFAULT_GAP_MM} from "../../src/components/letter/letter-image-geometry";

/** Reuse Main's palette and chrome recommendation. Only choose layouts supported here. */
export function switchStandaloneCvTemplate(
  project: Parameters<typeof modernSidebarProbeSnapshot>[0] & {
    cv?: {design?:Record<string,unknown>;portableState?:PortableCvState;[key:string]:unknown}
  },
  template:TemplateId,
) {
  const cv=project.cv;
  const target=TEMPLATES.find(item=>item.id===template);
  if (!cv || !target || !templateSupported("cv",template) || cv.design?.template===template) return project;
  const state=cv.portableState;
  const layout=standaloneClassicCv(template) ? "classic" : state?.layout==="executive" ? "executive" : "modern";
  const patch=recommendedHeaderPatchForTemplate(template);
  const chrome=patch ? patchDossierChromeState(
    normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter)),"cv",patch) : undefined;
  return {...project,...(chrome ? {chrome} : {}),cv:{...cv,
    design:{...cv.design,template,colors:{...Object.fromEntries(target.slots.map(slot=>[slot.key,slot.default])),...Object.fromEntries(Object.entries((cv.design?.colors??{}) as Record<string,string>).filter(([k])=>["cvInk","cvMuted","cvHeading"].includes(k))) }},
    portableState:{...state,layout}}};
}

type CvTransferChoice = "template"|"colors"|"typography"|"photo"|"person";
type CvTransferProject = Parameters<typeof switchStandaloneCvTemplate>[0] & {cv?:{data?:{person?:Record<string,unknown>;[key:string]:unknown};design?:Record<string,unknown>;portableState?:PortableCvState;[key:string]:unknown}};
export function standaloneCvTransferSource(project:CvTransferProject) {
  if(!project.cover || !project.cv?.data?.person)return null;
  const draft=coverDraftFromSaved(project.cover as Parameters<typeof coverDraftFromSaved>[0]);
  if(!draft)return null;
  const source=Object.fromEntries(["vorname","nachname","adresse","plzOrt","telefon","email","geburtsdatum"].flatMap(key=>{
    const value=draft.person[key as keyof typeof draft.person];return typeof value==="string"&&value.trim()?[[key,value]]:[];
  }));
  return {draft,source,templateLabel:TEMPLATES.find(t=>t.id===draft.template)?.name??draft.template,
    available:{template:templateSupported("cv",draft.template),colors:true,typography:true,photo:!!draft.person.foto,person:Object.keys(source).length>0}};
}
export function transferStandaloneCv(project:CvTransferProject,requested:CvTransferChoice[]) {
  const transfer=standaloneCvTransferSource(project);if(!transfer||!project.cv?.data?.person)throw Error("Es gibt kein Titelblatt zum Übernehmen.");
  const {draft,source,available}=transfer;
  const keys=new Set(requested.filter(k=>available[k]===true));
  if(!keys.size)throw Error("Nichts zum Übernehmen ausgewählt.");
  let target=project;
  if(keys.has("template"))target={...project,cv:switchStandaloneCvTemplate(project,draft.template).cv};
  const cv=target.cv!;
  const design={...cv.design};
  if(keys.has("colors"))design.colors={...draft.colors};
  else if(keys.has("template"))design.colors=project.cv.design?.colors;
  if(keys.has("typography"))Object.assign(design,{font:draft.font??undefined,titleScale:draft.fontScale,headingScale:draft.fontScale,bodyScale:draft.fontScale});
  const person={...project.cv.data.person,...(keys.has("person")?source:{}),...(keys.has("photo")?{foto:draft.person.foto}:{})};
  const portableState={...cv.portableState,...(keys.has("photo")?{photoStyle:draft.photoStyle}:{})};
  const next={...project,cv:{...cv,design,portableState,data:{...cv.data,person},coverFingerprint:coverDraftFingerprint(draft)}};
  if(!supportedAuthoredCv(next))throw Error("Die gewählte Vorlage ist mit dem aktuellen Lebenslauf-Layout noch nicht kompatibel. Deine Daten bleiben erhalten.");
  return next;
}
/** Keep the original portable image format and its measured content width. */
export function standaloneLetterImageSettings(project:any){
  const letter=modernAuthoredLetter(project);
  if(!letter)return null;
  return {width:letter.geometry.content.width,images:letter.images,min:LETTER_IMAGE_MIN_WIDTH_MM,max:LETTER_IMAGE_MAX_WIDTH_MM,maxTop:LETTER_IMAGE_MAX_TOP_MM};
}
export function editStandaloneLetterImage(project:any,action:any){
  const settings=standaloneLetterImageSettings(project);if(!settings||!project.letter?.data)throw Error("Das Motivationsschreiben fehlt.");
  const original=project.letter.data.images??[],width=settings.width;
  const validSource=(src:unknown)=>typeof src==="string"&&/^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/]+=*$/i.test(src);
  let images=original;
  if(action.type==="add"){
    if(typeof action.id!=="string"||!action.id||original.some((i:any)=>i.id===action.id)||!validSource(action.src))throw Error("Dieses Bild konnte nicht gespeichert werden.");
    images=[...original,{id:action.id,src:action.src,placement:"right",side:"right",widthMm:LETTER_IMAGE_DEFAULT_WIDTH_MM,topMm:LETTER_IMAGE_DEFAULT_TOP_MM,gapMm:LETTER_IMAGE_DEFAULT_GAP_MM}];
  }else{
    const old=original.find((i:any)=>i.id===action.id);
    if(!old)throw Error("Dieses Bild ist nicht mehr vorhanden.");
    if(action.type==="remove")images=original.filter((i:any)=>i.id!==action.id);
    else if(action.type==="replace"){
      if(!validSource(action.src))throw Error("Dieses Bild konnte nicht gespeichert werden.");
      images=original.map((i:any)=>i.id===action.id?{...i,src:action.src}:i);
    }else if(action.type==="geometry"){
      const p=action.patch??{},current=normalizeLetterImageGeometry(old,width);
      let next={...old,...letterImagePlacementPatch(old,["left","right","free"].includes(p.placement)?p.placement:current.placement,width)};
      for(const key of ["xMm","topMm","widthMm","gapMm"])if(typeof p[key]==="number"&&Number.isFinite(p[key]))next[key]=p[key];
      const g=normalizeLetterImageGeometry(next,width);
      next={...next,side:g.side,placement:g.placement,widthMm:g.widthMm,topMm:g.topMm,gapMm:g.gapMm,xMm:g.placement==="free"?g.xMm:undefined};
      images=original.map((i:any)=>i.id===action.id?next:i);
    }else throw Error("Unbekannte Bildaktion.");
  }
  return {...project,letter:{...project.letter,data:{...project.letter.data,images}}};
}
/** Main's exact pure transfer rules, applied to the selected local dossier.
 * The standalone catalogue includes all supported migrated template families. */
export function standaloneLetterReadiness(project:any) {
  const data={...EMPTY_LETTER,...project?.letter?.data};
  if(data.bodyMode==="imported-unified-v1"&&typeof data.importedBody?.text==="string")data.text=data.importedBody.text;
  return letterReadiness(data);
}
/** Main's page-fit planner is used as an action on a private project copy.
 * Keep unsupported manual layouts intact rather than silently dropping them.
 * Trials are subsequently measured in the same A4 browser paginator. */
export function standaloneCvPageFitCandidates(project:any,mode:"one"|"two",measured?:Record<string,number>){
  const cv=cvPdfDocumentFromSaved(project.cv);if(!cv)return [];
  const data=cv.data,order=cvSectionOrder(data);
  if(order.some(key=>{const l=cvSectionLayout(data,key);return l.positioning!=="flow"||l.width!=="full"||l.packing!=="rows";}))
    throw Error("Frei platzierte oder individuell gepackte Rubriken bleiben unverändert. Diese zuerst auf eine normale Rubrik zurückstellen.");
  const free=standaloneInteriorFreeElements(project,"cv");
  if(mode==="one"&&free?.blocks.some(b=>!b.style.hidden&&b.page>1))throw Error("Frei platzierte Inhalte auf Seite 2 bleiben erhalten. Verschiebe sie zuerst auf Seite 1.");
  const design=project.cv.design;
  const withPages=(pages:Record<string,number>,reduction:number)=>{
    const sectionLayouts={...project.cv.data.sectionLayouts};let changed=false;
    for(const key of order){
      const l=cvSectionLayout(data,key),page=pages[key]??1;
      if(l.page!==page){sectionLayouts[key]={...l,page};changed=true;}
    }
    if(!changed&&!reduction)return project;
    const nextDesign={...design};
    if(reduction)for(const [key,minimum] of [["titleScale",.9],["headingScale",.86],["bodyScale",.82]] as const)
      nextDesign[key]=Math.max(.75,(design[key]??1)*Math.max(minimum,1-reduction/100));
    return {...project,cv:{...project.cv,data:{...project.cv.data,sectionLayouts},design:nextDesign}};
  };
  if(mode==="one"){
    const pages=Object.fromEntries(order.map(k=>[k,1]));
    return Array.from({length:19},(_,i)=>withPages(pages,i));
  }
  const plan=buildCvPageFitPlan(data,"two",{allowHalfWidth:false,measuredSectionHeightsPx:measured});
  const sidebar=(project.cv.portableState?.layout==="modern"||project.cv.portableState?.layout==="executive")&&project.cv.design.template==="modern";
  const sideKeys=new Set(sidebar?order.filter(key=>key!=="person"&&(project.cv.portableState?.placements?.[key]??( ["sprachen","hobbys","staerken","kontakt"].includes(key)?"side":"main"))==="side"):[]);
  const active=order.filter(key=>key!=="person"&&!sideKeys.has(key)&&cvPageFitSectionWeight(data,key)>0);
  const preferred=active.findIndex(key=>plan.pageBySection[key]===2);
  const candidates=active.map((key,i)=>({key,i})).sort((a,b)=>Math.abs(a.i-preferred)-Math.abs(b.i-preferred));
  const twoPages=candidates.map(({key})=>Object.fromEntries(order.map((k,i)=>[k,k==="person"||sideKeys.has(k)||i<order.indexOf(key)?1:2])));
  return twoPages.map(pages=>withPages(pages,0));
}
// Only inspect real overflowing story boxes. Main’s ink-based check
// distinguishes clipping from internal scrollHeight and font descent.
export function standaloneCvStoryTextClips(story:HTMLElement) {
  return printableTextClips(story);
}
/** Content readiness is separate from a renderer’s technical availability.
 * Reuse Main’s normalized content predicates and exact letter requirements. */
export function standaloneDossierReadiness(project:any) {
  const cover=coverPdfDocumentFromSaved(project?.cover),cv=cvPdfDocumentFromSaved(project?.cv);
  const letter=standaloneLetterReadiness(project);
  const content={cover:!!cover&&coverPdfHasContent(cover.data,project?.cover?.customs??[]),
    cv:!!cv&&cvPdfHasContent(cv.data),letter:!!project?.letter?.data&&letter.started};
  const fingerprint=project?.cv?.coverFingerprint;
  const current=typeof fingerprint==="string"&&cover?coverDraftFingerprint(coverDraftFromSaved(project.cover)):null;
  return {content,letter,complete:content.cover&&content.cv&&content.letter&&letter.readyToSend,
    coverChanged:!!current&&current!==fingerprint};
}
export function standaloneLetterTransferSource(project:any) {
  return letterDossierSourceFromParts(project.cover,project.cv,
    (value:unknown)=>typeof value==="string"&&templateSupported("letter",value)?value as TemplateId:null,{template:"modern",font:"sans"});
}
export function transferStandaloneLetter(project:any,requested:string[]) {
  if(!project?.letter?.data)throw Error("Das Motivationsschreiben fehlt.");
  const source=standaloneLetterTransferSource(project),keys=new Set(requested);
  let data={...project.letter.data},design={...project.letter.design};
  if(keys.has("personal")&&source.hasPersonal)data=mergeNonEmptyLetterData(data,source.personalData);
  if(keys.has("application")&&source.hasApplication)data=mergeNonEmptyLetterData(data,source.applicationData);
  if(keys.has("design")&&source.design)design={...design,...source.design};
  // No mutation of unified imported body, attachments, cross-document data or chrome.
  const next={...project,letter:{...project.letter,data,design}};
  if(!modernAuthoredLetter(next))throw Error("Diese Gestaltung ist mit dem vorhandenen Motivationsschreiben noch nicht kompatibel.");
  return next;
}
/** Apply Main's sync-aware stationery patch without touching Main's store. */
/** Main's physical page-margin defaults and minima, without the React or
 * global localStorage state. The portable project is the only authority. */
export function standalonePageMarginSettings(project:any,scope:"cv"|"letter"){
  const cv=cvPdfDocumentFromSaved(project.cv),letter=letterPdfDocumentFromSaved(project.letter);
  const chrome=resolveDossierChromeSnapshot({cv,letter,cover:coverPdfDocumentFromSaved(project.cover)},standaloneChromeState(project))[scope].options;
  const margins=normalizeDossierPageMarginsState(project.pageMargins)[scope]??null;
  const clamp=(defaults:any,minimums:any)=>clampDossierPageMarginsToMinimums(defaults,minimums)??defaults;
  if(scope==="cv"&&cv){
    const raw=project.cv.portableState??{},choice=raw.layout??defaultCvLayoutForTemplate(cv.design.template);
    const layout=choice==="modern"||choice==="executive"?"modern":"classic",frame=cvFrameFor(cv.design.template),pct=cv.design.sidebarPct;
    const minimums={...cvSafePageMarginMinimums(frame,0,layout,pct,chrome),bottom:1};
    const defaults=clamp({...cvDefaultPageMargins(frame,0,layout,pct,chrome),bottom:1},minimums);
    const values=margins?clamp(margins,minimums):defaults;
    const continuation=millimetres(raw.continuationTopMarginMm??raw.continuationGapMm)??null;
    const context={pageMargins:margins,continuationTopMarginMm:continuation};
    const geometry=cvContentBox(frame,0,layout,pct,chrome,context);
    const continuationDefault=cvContentBox(frame,1,layout,pct,chrome,{pageMargins:margins,continuationTopMarginMm:null}).top;
    const effectiveTop=cvContentBox(frame,1,layout,pct,chrome,context).top;
    return {scope,defaults,minimums,values,custom:!!margins,continuation,continuationDefault,effectiveTop,geometry};
  }
  if(scope==="letter"&&letter){
    const design={...letter.design,colors:dossierInteriorColors(letter.design.template,letter.design.colors)},context={chromeOptions:chrome,pageMargins:margins};
    const minimums={...letterSafePageMarginMinimums(letter.data,design,context),bottom:1};
    const defaults=clamp(letterDefaultPageMargins(letter.data,design,context),minimums);
    const values=margins?clamp(margins,minimums):defaults;
    const continuation=millimetres(design.continuationTopMarginMm)??null;
    const continuationDefault=letterPageGeometry(letter.data,{...design,continuationTopMarginMm:null},{...context,pageIndex:1}).content.top;
    const effectiveTop=letterPageGeometry(letter.data,design,{...context,pageIndex:1}).content.top;
    const geometry=letterPageGeometry(letter.data,design,context).content;
    return {scope,defaults,minimums,values,custom:!!margins,continuation,continuationDefault,effectiveTop,geometry};
  }
  return null;
}
export function patchStandalonePageMargin(project:any,scope:"cv"|"letter",side:"top"|"right"|"bottom"|"left",raw:number){
  const state=standalonePageMarginSettings(project,scope);
  if(!state||!Number.isFinite(raw)||(scope==="cv"&&side==="bottom"))return project;
  const max=state.minimums[side]>80?120:80;
  const values=clampDossierPageMarginsToMinimums({...state.values,[side]:Math.min(max,raw)},state.minimums);
  return values?{...project,pageMargins:{...project.pageMargins,[scope]:values}}:project;
}
export function resetStandalonePageMargins(project:any,scope:"cv"|"letter"){
  const pageMargins={...project.pageMargins};delete pageMargins[scope];return {...project,pageMargins};
}
export function patchStandaloneContinuationMargin(project:any,scope:"cv"|"letter",value:number|null){
  const next=value===null?null:Math.max(0,Math.min(120,Math.round(value*2)/2));
  if(next!==null&&!Number.isFinite(next))return project;
  if(scope==="cv"){
    const portableState={...project.cv.portableState,continuationTopMarginMm:next};
    // Remove the legacy alias on reset; otherwise it would reappear through ??.
    delete portableState.continuationGapMm;
    return {...project,cv:{...project.cv,portableState}};
  }
  return {...project,letter:{...project.letter,design:{...project.letter.design,continuationTopMarginMm:next}}};
}
export function standaloneChromeState(project:any) {
  return normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter));
}
export function patchStandaloneChrome(project:any,scope:"cv"|"letter",patch:Parameters<typeof patchDossierChromeState>[2]) {
  return {...project,chrome:patchDossierChromeState(standaloneChromeState(project),scope,patch)};
}
export function setStandaloneChromeSync(project:any,scope:"cv"|"letter",sync:boolean) {
  return {...project,chrome:setDossierChromeSyncState(standaloneChromeState(project),scope,sync)};
}
export function patchStandaloneLetterChrome(project:any,patch:Parameters<typeof patchDossierChromeState>[2]) {
  return patchStandaloneChrome(project,"letter",patch);
}
/** Same deliberate switch as the letter editor, without writing Main's store. */
export function switchStandaloneLetterTemplate(
  project: Parameters<typeof modernSidebarProbeSnapshot>[0] & {letter?:{design?:Record<string,unknown>;[key:string]:unknown}},
  template:TemplateId,
) {
  if (!project.letter || !templateSupported("letter",template) || project.letter.design?.template===template) return project;
  const patch=recommendedHeaderPatchForTemplate(template);
  const chrome=patch ? patchDossierChromeState(
    normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter)),"letter",patch) : undefined;
  return {...project,...(chrome ? {chrome} : {}),letter:{...project.letter,
    design:{...project.letter.design,template,colors:defaultLetterColors(template)}}};
}

function diagonalCornerPaint(motifs:NonNullable<ReturnType<typeof registeredAppLetterProfile>>["baseMotifs"],
  primary:string,paper:string) {
  const cornerColor=[primary,paper].every(c=>/^#[a-f0-9]{6}$/i.test(c))
    ? (opacity:number)=>"#"+compositeTextColor(primary.slice(1),paper.slice(1),opacity)
    : ()=>"#276c8c";
  return (motifs ?? []).filter(motif=>motif.shape==="path" && motif.path)
    .map(motif=>({xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,
      heightMm:motif.heightMm,path:motif.path!,color:cornerColor(motif.opacity??1)}));
}

// A contact header carries resolved preset colours even when the user has
// not chosen a custom surface. Compare to the preset, as Main does.
function hasStockHeaderSurface(template:string,colors:Record<string,string>,
  chrome:ReturnType<typeof resolveDossierChromeSnapshot>["cv"]["options"]) {
  const stock=resolveTemplateChromeOptions(template,colors,{
    ...chrome,headerBackgroundColor:null,headerGradientColor:null,
  });
  const same=(a:string|null,b:string|null)=>a?.trim().toLowerCase()===b?.trim().toLowerCase();
  return same(chrome.headerBackgroundColor,stock.headerBackgroundColor) &&
    same(chrome.headerGradientColor,stock.headerGradientColor);
}

function auroraStationerySlots(slots:ReturnType<typeof dossierChromePaintSlots>,mode:string,customInk:string|null) {
  if(mode!=="contact" || customInk) return slots;
  const readableStop=(value:string)=>{
    for(let i=0;i<12 && !readable("#ffffff",value,4.5);i++)
      value="#"+compositeTextColor("000000",nativeHex(value,"0EA5E9"),.1);
    return value;
  };
  return {...slots,primary:readableStop(slots.primary),secondary:readableStop(slots.secondary),accent:readableStop(slots.accent)};
}

// Forest Flow's contact artwork is shared by the writing sheets. Keep it
// independent of body imagery so contact options never move editable text.
function forestContactHeaderArt(scope:"cv"|"letter",slots:ReturnType<typeof dossierChromePaintSlots>,h:number):DecorativeShape[] {
  if(h<23)return [];
  const hex=(c:string)=>nativeHex(c,"111111");
  const primary=hex(slots.primary),secondary=hex(slots.secondary),accent=hex(slots.accent),paper=hex(slots.paper);
  const rect=(id:string,xMm:number,yMm:number,widthMm:number,heightMm:number,color:string,opacity=1):DecorativeShape=>({
    kind:"decorative-shape",id:scope+".forestFlow."+id,semanticText:false,shape:"rect",xMm,yMm,
    widthMm,heightMm,opacity,radiusMm:0,stroke:{color:"000000",widthMm:0},fill:{color},
  });
  return [
    {...rect("header",0,0,210,h,paper),fill:{color:paper,angleDeg:90,stops:[
      {offsetPct:0,color:compositeTextColor(primary,paper,.11)},
      {offsetPct:34,color:compositeTextColor(secondary,paper,.07)},
      {offsetPct:72,color:paper},{offsetPct:100,color:paper},
    ]}},
    {...rect("canopy",-7,-9,42,32,secondary,.24),shape:"circle",clipToPage:true},
    {...rect("flow-line",18,h-3.2,34,1.2,accent,.9),cornerRadiiMm:[0,.6,.6,0] as const},
    rect("header-edge",0,h-.35,210,.35,accent,.6),
  ].map((shape,i)=>({...shape,paintLayer:i+4}));
}

// The understated Mono Luxe contact paper uses the same unobtrusive frame on
// both writing sheets. Put the top rule below the contact text, not through it.
function monoContactArt(scope:"cv"|"letter",accent:string,paper:string,headerHeight:number):DecorativeShape[] {
  const line=(id:string,xMm:number,yMm:number,widthMm:number,color:string):DecorativeShape=>({
    kind:"decorative-shape",id:scope+".monoLuxe."+id,semanticText:false,shape:"rect",
    xMm,yMm,widthMm,heightMm:.27,radiusMm:0,opacity:1,paintLayer:2,
    fill:{color:nativeHex(color,"EEEEEE")},stroke:{color:"000000",widthMm:0},
  });
  const top=Math.min(270,Math.max(16.73,headerHeight+.5));
  return [
    {...line("frame",10,10,190,"#ffffff"),heightMm:277,fill:undefined,paintLayer:1,
      stroke:{color:compositeTextColor(nativeHex(accent,"111111"),nativeHex(paper,"FFFFFF"),.08),widthMm:.265}},
    line("top",27,top,156,"#eeeeee"),line("bottom",27,281,38,"#eeeeee"),
  ];
}

function prismChromeFor(template:string,colors:Record<string,string>,
  chrome:ReturnType<typeof resolveDossierChromeSnapshot>["cv"]["options"]) {
  if ((chrome.resolvedPalette?.template ?? template)==="prism" && hasStockHeaderSurface(template,colors,chrome))
    return dossierChromePaintSlots("prism",chrome.resolvedPalette?.colors ?? colors);
}

function prismMastheadFor(heightMm:number,prismChrome?:ReturnType<typeof dossierChromePaintSlots>):DecorativeShape[]|undefined {
  return prismChrome && heightMm>0
    ? paintPrismCompactMasthead({
        kind:"decorative-shape",id:"prism.header",semanticText:false,shape:"rect",
        xMm:0,yMm:0,widthMm:210,heightMm,opacity:1,radiusMm:0,stroke:{color:"000000",widthMm:0},
      },prismChrome) : undefined;
}

// Original Edel gold hairlines and centered lozenge, independent of text
// and shared between preview/PDF and the native document paint.
/** Shared Edel signature: a quiet brushed-gold ribbon with an inset
 * white lozenge. It does not consume or change any text/layout space. */
function edelSignatureBand(accent:string,yMm=0,heightMm=4):DecorativeShape[] {
  const gold=nativeHex(accent,"8D6B2D");
  const base=compositeTextColor("E8C77A",gold,.34);
  const highlight=compositeTextColor("FFF4CD",base,.48);
  const shadow=compositeTextColor("443315",base,.26);
  const mark=(id:string,xMm:number,y:number,widthMm:number,height:number,fill:string,layer=7):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:"edel.signature."+id,shape:"rect",
    xMm,yMm:y,widthMm,heightMm:height,paintLayer:layer,opacity:1,radiusMm:0,
    fill:{color:fill},stroke:{color:"000000",widthMm:0},
  });
  const edge=Math.min(.24,heightMm*.075);
  const size=Math.min(3.05,heightMm*.8);
  return [
    mark("band",0,yMm,210,heightMm,base),
    mark("highlight",0,yMm,210,edge,highlight,8),
    mark("shadow",0,yMm+heightMm-edge,210,edge,shadow,8),
    {...mark("diamond",(210-size)/2,yMm+(heightMm-size)/2,size,size,"FFFFFF",9),
      shape:"path",path:"M 50 5 L 95 50 L 50 95 L 5 50 L 50 5"},
  ];
}

function edelStationeryArt(slots:ReturnType<typeof dossierChromePaintSlots>,
  headerMode:string,headerHeight:number,footerMode:string,footerHeight:number,chrome:ReturnType<typeof resolveDossierChromeSnapshot>["letter"]["options"],contactOnPaper=false,customHeaderContent=false):DecorativeShape[] {
  const gold=nativeHex(slots.accent,"8D6B2D"),paper=nativeHex(slots.paper,"FCFBF8");
  const marks:DecorativeShape[]=[];
  const rect=(id:string,yMm:number,h:number):DecorativeShape=>({kind:"decorative-shape",semanticText:false,id:"edel.chrome."+id,
    shape:"rect",xMm:0,yMm,widthMm:210,heightMm:h,paintLayer:7,opacity:1,radiusMm:0,fill:{color:gold},stroke:{color:"000000",widthMm:0}});
  const diamond=(id:string,center:number,contact=false):DecorativeShape=>{
    const d=2.2*Math.SQRT2-.28;
    return {kind:"decorative-shape",semanticText:false,id:"edel.chrome."+id,shape:"path",
      path:"M 50 5 L 95 50 L 50 95 L 5 50 L 50 5",
      xMm:105-d/2,yMm:center-d/2,widthMm:d,heightMm:d,
      paintLayer:contact?3:8,opacity:1,radiusMm:0,fill:{color:paper},stroke:{color:gold,widthMm:.265}};
  };
  if(headerMode!=="none" && headerHeight>=2) {
    // Preserve explicitly selected surfaces, positioned/custom content, and
    // borders. The stock header is the same top-edge signature on both pages.
    const stock=!chrome.headerBackgroundColor && !chrome.headerGradientColor &&
      !chrome.headerContentOffsetYMm && !chrome.borderEnabled && !customHeaderContent;
    if(stock) marks.push(...edelSignatureBand(slots.accent,0,Math.min(4,headerHeight)));
    else if(headerMode==="contact" && !contactOnPaper) marks.push(diamond("header-seal",headerHeight-.45,true));
    else {
      if(!chrome.headerBackgroundColor && !chrome.headerGradientColor) marks.push(rect("header-edge",headerHeight-.28,.28),rect("header-inner",headerHeight-1.8,.27));
      marks.push(diamond("header-seal",headerHeight-.45));
    }
  }
  if(footerMode==="compact" && footerHeight>=2) {
    const y=297-footerHeight;
    if(!chrome.footerBackgroundColor && !chrome.footerGradientColor) marks.push(rect("footer-edge",y,.28),rect("footer-inner",y+1.53,.27));
    marks.push(diamond("footer-seal",y+.45));
  }
  return marks;
}

function monoCompactStationeryArt(scope:"cv"|"letter",slots:ReturnType<typeof dossierChromePaintSlots>):DecorativeShape[] {
  const band=(id:string,xMm:number,yMm:number,widthMm:number,heightMm:number,color:string,paintLayer:number,opacity=1):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:scope+".monoLuxe."+id,shape:"rect",
    xMm,yMm,widthMm,heightMm,paintLayer,radiusMm:0,opacity,
    fill:{color:nativeHex(color,"171717")},stroke:{color:"000000",widthMm:0},
  });
  return [band("masthead",0,0,210,8.73,slots.primary,1),band("brass",20,8.73,170,.55,slots.secondary ?? slots.accent,2,.82)];
}

// The Studio 3 signal is shared across CV and letter. Its compact variant
// never paints over sender text, and contact mode always reserves its dark
// band for the contact information rather than a competing decorative shape.
function studio3StationeryArt(scope:"cv"|"letter",mode:string,height:number,index:number,slots:ReturnType<typeof dossierChromePaintSlots>):DecorativeShape[] {
  if(mode!=="compact"&&mode!=="contact")return [];
  const primary=nativeHex(slots.primary,"173D3A"),signal=nativeHex(slots.secondary,"5EC6B6");
  const rect=(id:string,xMm:number,yMm:number,widthMm:number,heightMm:number,color:string,paintLayer:number):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:scope+".studio3."+id,shape:"rect",
    xMm,yMm,widthMm,heightMm,paintLayer,radiusMm:0,opacity:1,
    fill:{color},stroke:{color:"000000",widthMm:0},
  });
  const band=mode==="contact"?[rect("contact-band",0,0,210,height,primary,5)]:[];
  if(index!==0)return band;
  const y=mode==="contact"?height:0,h=mode==="contact"?18:35;
  const fill=mode==="contact"?compositeTextColor(signal,"FFFFFF",.27):signal;
  return [...band,{...rect("signal",140,y,70,h,fill,6),cornerRadiiMm:[0,0,0,Math.min(20,h)],
    fill:{color:fill,angleDeg:130,stops:[{offsetPct:0,color:compositeTextColor("FFFFFF",fill,.2)},
      {offsetPct:70,color:fill},{offsetPct:100,color:fill}]}}];
}

export function modernAuthoredLetter(project: Parameters<typeof modernSidebarProbeSnapshot>[0] | null, pageIndex=0, finalPage=true) {
  if (!project) return null;
  const letter=letterPdfDocumentFromSaved(project.letter);
  if (!letter || !templateSupported("letter",letter.design.template)) return null;
  const {data}=letter;
  const template=letter.design.template;
  const design={...letter.design,colors:dossierInteriorColors(template,letter.design.colors)};
  const {options:chrome,contact,content:chromeContent}=resolveDossierChromeSnapshot({
    letter,cover:coverPdfDocumentFromSaved(project.cover),cv:cvPdfDocumentFromSaved(project.cv),
  },normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter))).letter;
  const geometry=letterPageGeometry(data,design,{
    pageMargins:normalizeDossierPageMarginsState(project.pageMargins).letter ?? null,
    chromeOptions:chrome,pageIndex,finalPage,
  });
  if(template==="studio2"&&geometry.effectiveHeaderMode==="compact"&&hasStockHeaderSurface(template,design.colors,chrome)){
    // The sender remains on light paper, not underneath the 22 mm navy band.
    const top=Math.max(geometry.content.top,26-Math.min(0,chrome.headerContentOffsetYMm??0));
    geometry.content.height-=top-geometry.content.top;
    geometry.content.top=top;
  }
  const defaults=dossierChromePaletteDefaults(template,design.colors);
  const letterPalette=resolveLetterPalette(design);
  const horizonPrimary=design.colors.primary ?? design.colors.accent ?? letterPalette.ink;
  const horizonMasthead=template==="horizon" && geometry.effectiveHeaderMode==="contact" &&
    !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? design.colors.secondary ?? design.colors.accent ?? letterPalette.ink : undefined;
  const chromeTemplate=chrome.resolvedPalette?.template ?? template;
  const chromeSlots=dossierChromePaintSlots(chromeTemplate,chrome.resolvedPalette?.colors ?? design.colors);
  const orbitMasthead=template==="orbit" && chromeTemplate==="orbit" && ["compact","contact"].includes(geometry.effectiveHeaderMode) &&
    [chromeSlots.primary,chromeSlots.secondary,chromeSlots.accent].every(color=>/^#[a-f0-9]{6}$/i.test(color)) &&
    !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? {...chromeSlots,opacity:normalizeLetterMotifOpacity(design.bgOpacity)} : undefined;
  const auroraChrome=chromeTemplate==="aurora" && ["compact","contact"].includes(geometry.effectiveHeaderMode) &&
    hasStockHeaderSurface(template,design.colors,chrome) ? auroraStationerySlots(chromeSlots,geometry.effectiveHeaderMode,chrome.headerTextColor) : undefined;
  const glowChrome=template==="glow" && chromeTemplate==="glow" &&
    ["compact","contact"].includes(geometry.effectiveHeaderMode) && hasStockHeaderSurface(template,design.colors,chrome)
    ? {...chromeSlots,opacity:normalizeLetterMotifOpacity(design.bgOpacity)} : undefined;
  const glowQuietFooter=template==="glow" && geometry.effectiveFooterMode==="compact";
  const auroraFoot=template==="aurora" ? dossierChromePaintSlots(template,design.colors).accent : undefined;
  const coveChrome=chromeTemplate==="cove" ? chromeSlots : undefined;
  const prismChrome=prismChromeFor(template,design.colors,chrome);
  const galleryChrome=template==="gallery" && chromeTemplate==="gallery" ? {
    ink:chromeSlots.ink,
    stockHeader:hasStockHeaderSurface(template,design.colors,chrome),
    // A stock Gallery contact strip stays on paper like the CV; dark ink
    // must never sit on the preset dark plum masthead. Custom surfaces stay intact.
    quietHeader:["compact","contact"].includes(geometry.effectiveHeaderMode) && hasStockHeaderSurface(template,design.colors,chrome),
    quietFooter:!chrome.footerBackgroundColor && !chrome.footerGradientColor,
  } : undefined;
  const galleryArt=template==="gallery"
    ? (registeredAppLetterProfile(template)?.motifs ?? []).map((motif,i):DecorativeShape=>{
        const color=(motif.fillSlot ? design.colors[motif.fillSlot] : motif.fillColor) ?? "#4b2f40";
        return {
          kind:"decorative-shape",id:"interior.gallery."+i,semanticText:false,shape:"rect",
          xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
          paintLayer:motif.paintLayer,cornerRadiiMm:motif.cornerRadiiMm,
          fill:{color:color.replace(/^#/,"").toUpperCase()},stroke:{widthMm:0,color:"000000"},
          radiusMm:0,opacity:(motif.opacity ?? 1)*normalizeLetterMotifOpacity(design.bgOpacity),
        };
      }) : undefined;
  const petrolProfile=template==="colorful" ? registeredAppLetterProfile(template) : undefined;
  const petrolChrome=petrolProfile ? {
    primary:chromeSlots.primary,secondary:chromeSlots.secondary,tertiary:(chrome.resolvedPalette?.colors ?? design.colors).tertiary ?? chromeSlots.secondary,
    gradient:geometry.effectiveHeaderMode==="compact" && !chrome.borderEnabled &&
      hasStockHeaderSurface(template,design.colors,chrome),
    art:(petrolProfile.baseMotifs ?? []).map((motif,i):DecorativeShape=>({
      kind:"decorative-shape",id:"letter.petrol."+i,semanticText:false,shape:"rect",
      xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
      paintLayer:1+i,opacity:normalizeLetterMotifOpacity(design.bgOpacity),radiusMm:0,
      fill:{color:resolveColor(motif.fillSlot ?? "primary",design.colors).slice(1).toUpperCase()},
      stroke:{widthMm:0,color:"000000"},
    })),
  } : undefined;
  const edgeChrome=template==="edge" ? {
    ink:design.colors.ink ?? "#18202a",
    contactPanel:false,
    quietHeader:hasStockHeaderSurface(template,design.colors,chrome),
    quietFooter:!chrome.footerBackgroundColor && !chrome.footerGradientColor,
  } : undefined;
  const edgeProfile=template==="edge" ? registeredAppLetterProfile(template) : undefined;
  const edgeArt=edgeProfile && hasStockHeaderSurface(template,design.colors,chrome) && ["compact","contact"].includes(geometry.effectiveHeaderMode) ? [] : edgeProfile ? [...(edgeProfile.baseMotifs ?? []),...(edgeProfile.motifs ?? [])].map((motif,i):DecorativeShape=>({
    kind:"decorative-shape",id:"letter.edge."+i,semanticText:false,shape:"rect",
    xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
    paintLayer:1+i,opacity:i===0 ? 1 : normalizeLetterMotifOpacity(design.bgOpacity),
    fill:{color:(design.colors[motif.fillSlot ?? "primary"] ?? "#182433").replace(/^#/,"").toUpperCase()},
    radiusMm:0,stroke:{widthMm:0,color:"000000"},
  })) : undefined;
  const warmCompact=pageIndex===0 && template==="freundlich" && geometry.effectiveHeaderMode==="compact";
  const headerHeight=standaloneWarmHeaderHeight(template,chrome,pageIndex);
  const warmArt=template==="freundlich" && pageIndex===0 && geometry.effectiveHeaderMode!=="none" &&
    !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? standaloneWarmSun("letter",nativeHex(chromeSlots.secondary,"F59E0B"),headerHeight,normalizeLetterMotifOpacity(design.bgOpacity)) : undefined;
  // The letter-only sender placement is distinct from the shared paint.
  // Keep the sender in the deep compact masthead, including custom colours.
  const warmCompactArt=warmCompact ? warmArt??[] : undefined;
  const warmCompactContinuationHeight=warmCompact ? standaloneWarmHeaderHeight(template,chrome,1) : undefined;
  const kolumneArt=template==="terracotta" ? registeredAppLetterProfile(template)?.baseMotifs?.map((motif,i):DecorativeShape=>({
    kind:"decorative-shape",id:"letter.kolumne.rail."+i,semanticText:false,shape:"rect",
    xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
    paintLayer:1+i,opacity:1,radiusMm:0,
    fill:{color:resolveColor(motif.fillSlot ?? "primary",design.colors).slice(1).toUpperCase()},
    stroke:{widthMm:0,color:"000000"},
  })) : undefined;
  const forestProfile=template==="forestFlow" ? registeredAppLetterProfile(template) : undefined;
  const forestContact=!!forestProfile && geometry.effectiveHeaderMode==="contact";
  const stockForestContact=forestContact && hasStockHeaderSurface(template,design.colors,chrome);
  const forestArt=forestProfile ? [
    ...[...(forestProfile.baseMotifs ?? []),...(forestProfile.motifs ?? [])]
      .map((motif,i):DecorativeShape=>({
        kind:"decorative-shape",id:"letter.forestFlow."+i,semanticText:false,shape:motif.shape,
        xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
        paintLayer:1+i,radiusMm:0,opacity:motif.shape==="circle"
          ? (motif.opacity ?? 1)*normalizeLetterMotifOpacity(design.bgOpacity) : motif.opacity ?? 1,
        fill:{color:resolveColor(motif.fillSlot ?? "primary",design.colors).slice(1).toUpperCase()},
        stroke:{widthMm:0,color:"000000"},
      })),
    ...(stockForestContact ? forestContactHeaderArt("letter",chromeSlots,headerHeight) : forestContact ? [{
      kind:"decorative-shape",id:"letter.forestFlow.contact-panel",semanticText:false,shape:"rect",
      xMm:34,yMm:0,widthMm:153,heightMm:headerHeight,paintLayer:4,opacity:1,radiusMm:0,
      fill:{color:resolveColor("primary",design.colors).slice(1).toUpperCase()},
      stroke:{widthMm:0,color:"000000"},
    } satisfies DecorativeShape] : []),
  ] : undefined;
  // Retain the existing compact stationery, but use the same quiet paper
  // contact area as the CV when the user has not chosen a custom surface.
  const monoLuxeProfile=template==="monoLuxe" ? registeredAppLetterProfile(template) : undefined;
  const stockMonoContact=!!monoLuxeProfile && geometry.effectiveHeaderMode==="contact" && hasStockHeaderSurface(template,design.colors,chrome);
  const monoLuxeArt=stockMonoContact ? monoContactArt("letter",design.colors.accent,letterPalette.paper,headerHeight) : monoLuxeProfile &&
    geometry.effectiveHeaderMode==="compact" && hasStockHeaderSurface(template,design.colors,chrome) ? monoCompactStationeryArt("letter",chromeSlots) : monoLuxeProfile ? [
    ...[...(monoLuxeProfile.baseMotifs ?? []),...(monoLuxeProfile.motifs ?? [])]
      .map((motif,i):DecorativeShape=>({
        kind:"decorative-shape",id:"letter.monoLuxe."+i,semanticText:false,shape:"rect",
        xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
        paintLayer:1+i,radiusMm:0,opacity:i===0 ? 1 : (motif.opacity ?? 1)*normalizeLetterMotifOpacity(design.bgOpacity),
        fill:{color:resolveColor(motif.fillSlot ?? "primary",design.colors).slice(1).toUpperCase()},
        stroke:{widthMm:0,color:"000000"},
      })),
    ...(geometry.effectiveHeaderMode==="contact" ? [{
      kind:"decorative-shape",id:"letter.monoLuxe.contact-panel",semanticText:false,shape:"rect",
      xMm:27,yMm:0,widthMm:156,heightMm:headerHeight,paintLayer:4,opacity:1,radiusMm:0,
      fill:{color:resolveColor("primary",design.colors).slice(1).toUpperCase()},
      stroke:{widthMm:0,color:"000000"},
    } satisfies DecorativeShape] : []),
  ] : undefined;
  const studioLetterProfile=["studio2","studio3"].includes(template) ? registeredAppLetterProfile(template) : undefined;
  const studioContact=geometry.effectiveHeaderMode==="contact";
  const studioPrimary=resolveColor("primary",design.colors).slice(1);
  const paper=template==="edel" && !normalizeLetterPaperColor(design.paperColor) ? "#fffdfa" : resolveLetterPaperColor(design);
  const studioArt=template==="studio3" && hasStockHeaderSurface(template,design.colors,chrome) && ["compact","contact"].includes(geometry.effectiveHeaderMode)
    ? studio3StationeryArt("letter",geometry.effectiveHeaderMode,headerHeight,pageIndex,chromeSlots)
    : studioLetterProfile ? [
    ...(studioLetterProfile.baseMotifs ?? []).map(motif=>({
      x:motif.xFraction*210,y:motif.topMm,w:motif.widthFraction*210,
      h:studioContact ? headerHeight : motif.heightMm ?? 0,fill:studioPrimary,
    })),
    ...(studioLetterProfile.motifs ?? []).flatMap(motif=>{
      const signal=resolveColor(motif.fillSlot ?? "secondary",design.colors).slice(1);
      const x=motif.xFraction*210,w=motif.widthFraction*210;
      const y=motif.topMm,h=motif.heightMm ?? 0;
      if (template!=="studio2") return studioContact ? [] : [
        {x,y,w,h,fill:compositeTextColor(signal,studioPrimary,.25)},
      ];
      // Studio 2's signal spans the masthead edge at y=18–40 mm. A
      // full contact band covers the upper overlap; compact leaves it visible.
      const edge=studioContact ? headerHeight : studioLetterProfile.baseMotifs?.[0]?.heightMm ?? 22;
      const mid=Math.min(y+h,Math.max(y,edge));
      return [
        ...(!studioContact && mid>y ? [{x,y,w,h:mid-y,fill:compositeTextColor(signal,studioPrimary,.25)}] : []),
        ...(y+h>mid ? [{x,y:mid,w,h:y+h-mid,fill:compositeTextColor(signal,paper.slice(1),.25)}] : []),
      ];
    }),
  ].map(({x,y,w,h,fill},i):DecorativeShape=>({
    kind:"decorative-shape",id:"letter."+template+"."+i,semanticText:false,shape:"rect",
    xMm:x,yMm:y,widthMm:w,heightMm:h,paintLayer:1+i,opacity:1,radiusMm:0,
    fill:{color:fill.toUpperCase()},stroke:{widthMm:0,color:"000000"},
  })) : undefined;
  const verlauf2Stock=["verlauf2","verlauf3"].includes(template) && chromeTemplate===template;
  const verlauf2Gradient=verlauf2Stock && geometry.effectiveHeaderMode==="contact" &&
    !chrome.headerBackgroundColor && !chrome.headerGradientColor ? chromeSlots.secondary : undefined;
  const savedLetterColors=(project.letter as {design?:{colors?:Record<string,string>}})?.design?.colors;
  const modernContactHeader=template==="modern"&&geometry.effectiveHeaderMode==="contact"&&
    !chrome.headerBackgroundColor&&!chrome.headerGradientColor
    ? savedLetterColors?.primary ?? "#1f2937" : undefined;
  const header=chrome.headerBackgroundColor ?? modernContactHeader ?? (coveChrome && !chrome.headerGradientColor ? coveChrome.primary : undefined) ?? orbitMasthead?.primary ?? (verlauf2Stock ? chromeSlots.primary : undefined) ?? (template==="diagonal" ? design.colors.primary ?? "#156082" : horizonMasthead ? horizonPrimary : defaults.header);
  const modernContactFooter=template==="modern"&&geometry.effectiveHeaderMode==="contact"&&geometry.effectiveFooterMode==="compact"&&
    !chrome.footerBackgroundColor&&!chrome.footerGradientColor
    ? savedLetterColors?.primary ?? "#1f2937" : undefined;
  const footer=chrome.footerBackgroundColor ?? modernContactFooter ?? (verlauf2Stock ? chromeSlots.accent : defaults.footer);
  const neonStock=chromeTemplate==="neon" && hasStockHeaderSurface(template,design.colors,chrome);
  const neonStockContact=neonStock && geometry.effectiveHeaderMode==="contact";
  const neonFooter=chromeTemplate==="neon" && geometry.effectiveFooterMode==="compact" &&
    !chrome.footerBackgroundColor && !chrome.footerGradientColor;
  const verlaufLetterArt=template==="verlauf" ? registeredAppLetterProfile(template)?.baseMotifs?.map((motif,index):DecorativeShape=>{
    const hex=(slot:string)=>resolveColor(slot,design.colors).slice(1).toUpperCase();
    const blend=(color:string)=>compositeTextColor(color,paper.slice(1),normalizeLetterMotifOpacity(design.bgOpacity));
    return {
      kind:"decorative-shape",id:"letter.verlauf."+index,semanticText:false,shape:"rect",
      xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,heightMm:motif.heightMm ?? 297,
      paintLayer:motif.paintLayer,opacity:1,radiusMm:0,cornerRadiiMm:motif.cornerRadiiMm,
      fill:motif.endSlot ? {color:blend(hex(motif.fillSlot ?? "primary")),endColor:blend(hex(motif.endSlot)),angleDeg:motif.angleDeg} : {color:paper.slice(1).toUpperCase()},
      stroke:{widthMm:0,color:"000000"},
    };
  }) : undefined;
  const verlauf2Art=["verlauf2","verlauf3"].includes(template) && geometry.effectiveHeaderMode==="none"
    ? [...(registeredAppLetterProfile(template)?.baseMotifs ?? []),...(registeredAppLetterProfile(template)?.motifs ?? [])].map((motif,i):DecorativeShape=>({
        kind:"decorative-shape",semanticText:false,id:"letter."+template+"."+i,shape:"rect",
        xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,heightMm:motif.heightMm ?? 0,
        radiusMm:0,paintLayer:1+i,cornerRadiiMm:motif.cornerRadiiMm,
        opacity:(motif.opacity ?? 1)*normalizeLetterMotifOpacity(design.bgOpacity),
        fill:{color:resolveColor(motif.fillSlot ?? "primary",design.colors).slice(1),
          ...(motif.endSlot ? {endColor:resolveColor(motif.endSlot,design.colors).slice(1),angleDeg:motif.angleDeg}: {})},
        stroke:{widthMm:0,color:"000000"},
      })) : undefined;
  // Legacy Studio has a full-height blue rail and a translucent accent
  // beneath the shared header/footer, unlike Studio 2/3 masthead artwork.
  const legacyStudioArt=template==="studio" ? [
    ...(registeredAppLetterProfile(template)?.baseMotifs ?? []),
    ...(registeredAppLetterProfile(template)?.motifs ?? []),
  ].map((motif,i):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:"letter.studio.rail."+i,shape:"rect",
    xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm??297,
    paintLayer:1+i,radiusMm:0,opacity:1,repeat:motif.repeat,
    fill:{color:i===0 ? resolveColor("primary",design.colors).slice(1).toUpperCase() :
      compositeTextColor(resolveColor("accent",design.colors).slice(1),resolveColor("primary",design.colors).slice(1),normalizeLetterMotifOpacity(design.bgOpacity))},
    stroke:{color:"000000",widthMm:0},
  })) : undefined;
  const blockigArt=template==="blockig" ? (registeredAppLetterProfile(template)?.baseMotifs ?? []).map((motif,i):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:"letter.blockig.rail."+i,shape:"rect",
    xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm??297,paintLayer:1,radiusMm:0,opacity:1,
    fill:{color:nativeHex(design.colors.primary,"1F2937")},stroke:{color:"000000",widthMm:0},
  })) : undefined;
  const edelArt=template==="edel" ? (registeredAppLetterProfile(template)?.motifs ?? []).map((motif,i):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:"letter.edel.frame."+i,shape:"rect",
    xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,heightMm:motif.heightMm ?? 0,
    paintLayer:1+i,radiusMm:0,opacity:(motif.opacity ?? 1)*.46,
    stroke:{color:nativeHex(design.colors.accent,"8D6B2D"),widthMm:.265},
  })) : undefined;
  const darkFrame=String(template)==="edelDark" ? [
    ...(registeredAppLetterProfile(template)?.baseMotifs ?? []),
    ...(registeredAppLetterProfile(template)?.motifs ?? []),
  ].map((motif,i):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:"letter.edelDark.frame."+i,shape:"rect",
    xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,heightMm:motif.heightMm ?? 0,
    paintLayer:1+i,radiusMm:0,opacity:(motif.opacity ?? 1)*(i===0 ? 1 : normalizeLetterMotifOpacity(design.bgOpacity)),
    stroke:{color:motif.stroke?.fixedColor ?? nativeHex(design.colors.accent,"C7A35A"),widthMm:.265},
  })) : undefined;
  const edelChromeArt=template==="edel" && chromeTemplate==="edel" ? edelStationeryArt(chromeSlots,geometry.effectiveHeaderMode,headerHeight,geometry.effectiveFooterMode,geometry.footer.height,chrome,false,!!(chromeContent.headerTitle?.trim() || chromeContent.headerText?.trim())) : undefined;
  const editorialArt=template==="klassisch" ? [{
    kind:"decorative-shape" as const,semanticText:false as const,id:"letter.editorial.frame",shape:"rect" as const,
    xMm:10,yMm:10,widthMm:190,heightMm:277,paintLayer:1,radiusMm:0,
    opacity:.3*normalizeLetterMotifOpacity(design.bgOpacity),stroke:{color:nativeHex(design.colors.accent,"8A6A3B"),widthMm:.55*25.4/96},
  }] : undefined;
  // The attachment editor stores a zero-width literal-marker escape. Do not
  // pass it to the browser PDF font, where it can map to a visible glyph.
  const attachments=data.showBeilagen !== false ? visibleLetterAttachments(data).map(value=>value.replace(/\u2060/g,"")) : [];
  const attachmentValues=letterAttachmentValues(data);
  const attachmentIds=semanticListItemIds(attachmentValues.length,data.attachmentIds).filter((_id,i)=>!!attachmentValues[i]?.trim()).map(id=>"letter.attachment:"+id);
  return {
    data,design,fieldStyles:standaloneFieldStyles(project,"letter"),attachmentIds,chrome:{...chrome,...(verlauf2Gradient?{headerGradientColor:verlauf2Gradient}:{}),...(design.senderTypography?.font?{headerFontOverride:design.senderTypography.font}:{}),...(design.attachmentsFont?{footerFontOverride:design.attachmentsFont}:{})},contact,chromeContent,geometry,
    diagonalMotifs:template==="diagonal" ? diagonalCornerPaint(
      registeredAppLetterProfile(template)?.baseMotifs,design.colors.primary ?? "#156082",paper) : undefined,
    humanMasthead:template==="human" && chromeTemplate==="human" && geometry.effectiveHeaderMode==="contact" &&
      hasStockHeaderSurface(template,design.colors,chrome)
      ? {secondary:chromeSlots.secondary,paper:"#ffffff",opacity:normalizeLetterMotifOpacity(design.bgOpacity)} : undefined,
    humanMotifs:template==="human" ? (registeredAppLetterProfile(template)?.motifs ?? []).map(motif=>({
      xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,heightMm:motif.heightMm,
      opacity:(motif.opacity??1)*normalizeLetterMotifOpacity(design.bgOpacity),
      color:motif.fillSlot ? design.colors[motif.fillSlot] : motif.fillColor,
    })) : [],
    citrusContactLeft:normalizeDossierPageMarginsState(project.pageMargins).letter?.left??(template==="diagonal" ? 34 : template==="edge" ? 32 : forestArt ? 34 : kolumneArt ? 28 : monoLuxeArt ? 27 : 24),
    citrusContactRight:normalizeDossierPageMarginsState(project.pageMargins).letter?.right??(template==="diagonal" ? 24 : prismChrome ? 46 : edgeChrome ? 23 : galleryChrome ? 20 : petrolChrome ? 22 : forestArt || kolumneArt ? 23 : monoLuxeArt ? 27 : 53),
    citrusChrome:template==="citrus" && chrome.resolvedPalette?.template==="citrus"
      ? {scope:"letter",...dossierChromePaintSlots("citrus",chrome.resolvedPalette.colors),
          softHead:{...CITRUS_LETTER_HEAD,
            ...citrusCvHeadStops(design.colors,normalizeLetterPaperColor(design.paperColor),normalizeLetterMotifOpacity(design.bgOpacity))},
        } : null,
    palette:letterPalette,paper,footerInsetLeft:normalizeDossierPageMarginsState(project.pageMargins).letter?.left??24,footerInsetRight:normalizeDossierPageMarginsState(project.pageMargins).letter?.right??23,
    font:standaloneEffectiveFont(template,design.fontOverride),fonts:FONT_STACKS,
    headerHeight,reducedContact:hasReducedContinuationHeader(chrome,pageIndex),warmCompactArt,warmCompactContinuationHeight,warmCvHead:warmCompact?undefined:warmArt,edelChromeArt,prismChrome,prismMasthead:prismMastheadFor(headerHeight,prismChrome),
    header:edelChromeArt && !chrome.headerBackgroundColor && !chrome.headerGradientColor ? chromeSlots.paper : neonStock && geometry.effectiveHeaderMode==="compact" ? NEON_INTERIOR.band : header,
    footer:edelChromeArt && !chrome.footerBackgroundColor && !chrome.footerGradientColor ? chromeSlots.paper : neonFooter ? NEON_INTERIOR.band : footer,neonStockContact,
    neonCvContact:neonStockContact ? chromeSlots : undefined,
    neonSubject:template==="neon" ? {fontSize:NEON_INTERIOR.subjectPt,color:NEON_INTERIOR.violet} : undefined,
    horizonMasthead,orbitMasthead,coveChrome,galleryChrome,galleryArt,edgeChrome,edgeArt,petrolChrome,studioArt,forestArt,auroraChrome,auroraFoot,glowChrome,glowQuietFooter,monoLuxeArt,kolumneArt,verlaufLetterArt:legacyStudioArt ?? blockigArt ?? edelArt ?? darkFrame ?? editorialArt ?? verlauf2Art ?? verlaufLetterArt,
    ledgerChrome:chromeTemplate==="ledger" ? chromeSlots : undefined,
    headerInk:chrome.headerTextColor ?? (chrome.headerBackgroundColor ? onColorRoles(header,chrome.headerGradientColor??header).ink : undefined) ?? (edelChromeArt && !chrome.headerTextColor && !chrome.headerBackgroundColor && !chrome.headerGradientColor ? chromeSlots.ink : stockMonoContact ? letterPalette.ink : monoLuxeArt && geometry.effectiveHeaderMode==="contact" ? "#ffffff" : stockForestContact ? chromeSlots.ink : forestArt ? (forestContact ? "#ffffff" : letterPalette.ink) : studioArt && geometry.effectiveHeaderMode==="contact" ? "#ffffff" : chrome.headerTextColor ?? (neonStockContact ? "#ffffff" : edgeChrome?.contactPanel ? onColorRoles(header).ink : edgeChrome?.quietHeader ? edgeChrome.ink : galleryChrome?.stockHeader ? galleryChrome.ink : coveChrome && !chrome.headerBackgroundColor && !chrome.headerGradientColor
      ? coveChrome.paper : template==="diagonal" && hasStockHeaderSurface(template,design.colors,chrome) && geometry.effectiveHeaderMode==="contact" ? letterPalette.ink : horizonMasthead || prismChrome || auroraChrome ? "#ffffff" : onColorRoles(header).ink)),
    footerInk:chrome.footerTextColor ?? (chrome.footerBackgroundColor ? onColorRoles(footer,chrome.footerGradientColor??footer).ink : undefined) ?? (edelChromeArt && !chrome.footerBackgroundColor && !chrome.footerGradientColor ? chromeSlots.ink : galleryChrome?.quietFooter ? galleryChrome.ink : onColorRoles(footer).ink),
    richBody:letterRichHtml(data.richTextHtml,data.text),
    complete:usesCompleteLetterFlow(data),attachments,
    closingGap:normalizeLetterSpacingMm(data.grussAbstandMm,DEFAULT_LETTER_CLOSING_GAP_MM),
    signatureGap:normalizeLetterSpacingMm(data.unterschriftAbstandMm,DEFAULT_LETTER_SIGNATURE_GAP_MM),
    images:(data.images ?? []).map(image=>({...image,box:normalizeLetterImageGeometry(image,geometry.content.width)})),
  };
}

type SavedCv = NonNullable<ReturnType<typeof cvPdfDocumentFromSaved>>;

function legacyClassicFlowSupported(cv:SavedCv,state?:PortableCvState) {
  // Verified legacy single-track flows in all 38 visible CV templates. Keep other raw
  // IDs/placements unchanged; do not pass off an unsupported layout as Classic.
  return templateSupported("cv",cv.design.template) &&
    ["minimal","timeline","editorial"].includes(state?.layout??"") &&
    cvSectionOrder(cv.data).every(key=>{
      const sec=cvSectionLayout(cv.data,key);
      if(key==="person")return (sec.positioning==="free"||sec.positioning==="flow")&&[1,2].includes(sec.page)&&["full","half"].includes(sec.width);
      return (sec.positioning==="flow"||sec.positioning==="free"&&standaloneSidebarFree(cv.design.template,key))&&["full","half"].includes(sec.width)&&["rows","masonry"].includes(sec.packing);
    });
}
function classicFlowSupported(cv:SavedCv,state?:PortableCvState) {
  return legacyClassicFlowSupported(cv,state)|| (state?.layout??"classic")==="classic" &&
    cvSectionOrder(cv.data).every(key=>{
      const sec=cvSectionLayout(cv.data,key);
      return (sec.positioning==="flow"||sec.positioning==="free")&&["full","half"].includes(sec.width);
    });
}

export function supportedAuthoredCv(project: Parameters<typeof modernSidebarProbeSnapshot>[0] | null) {
  const cv=project && cvPdfDocumentFromSaved(project.cv);
  if (!project || !cv || !standaloneClassicCv(cv.design.template,(project.cv as {portableState?:PortableCvState}).portableState?.layout)) return modernAuthoredCv(project);
  const template=cv.design.template;
  const citrus=template==="citrus";
  const state=(project.cv as {portableState?:PortableCvState}).portableState;
  if (!classicFlowSupported(cv,state)) return null;
  const cover=coverPdfDocumentFromSaved(project.cover);
  const citrusColors={primary:"#fb7185",secondary:"#fbbf24",bg:"#fffdf9",ink:"#3f1d2b"};
  const colors=citrus ? {...citrusColors,...(cover?.template===template ? cover.colors : {}),...cv.design.colors}
    : dossierInteriorColors(template,cv.design.colors);
  const design={...cv.design,colors};
  // Artwork must resolve sparse imported CV palettes just like the cover and
  // letter. Keep these paint-only defaults separate from text/layout colours:
  // changing those would alter the authored CV typography and user controls.
  const artColors={...defaultLetterColors(template),...colors};
  const {options:chrome,contact,content:chromeContent}=resolveDossierChromeSnapshot({
    cv,cover,letter:letterPdfDocumentFromSaved(project.letter),
  },normalizeDossierChromeState(project.chrome ?? dossierChromeStateFromLegacyLetter(project.letter))).cv;
  const saved=normalizeDossierPageMarginsState(project.pageMargins);
  const margins={pageMargins:saved.cv ?? null,continuationTopMarginMm:millimetres(state?.continuationTopMarginMm ?? state?.continuationGapMm) ?? null};
  const originalCvBox=(index:number)=>{
    const box=cvContentBox(cvFrameFor(template),index,"classic",undefined,chrome,margins);
    if (["studio3","studio2"].includes(template) && !saved.cv && !(index>0 && margins.continuationTopMarginMm!=null)) {
      const compact=effectiveDossierHeaderModeForOptions(chrome,index)==="compact";
      // Match the production Classic CV inset. The taller contact masthead
      // deliberately retains the separate readable contact clearance.
      return template==="studio2" ? {leftMm:69,widthMm:123,topMm:compact ? Math.max(20,box.top) : 52,bottom:5}
        : {leftMm:20,widthMm:170,topMm:compact ? Math.max(index===0 ? 34 : 20,box.top) : index===0 ? 66 : 52,bottom:5};
    }
    if (["neon","verlauf"].includes(template) && index===0 && !saved.cv)
      return {leftMm:20,widthMm:170,topMm:box.top+(effectiveDossierHeaderModeForOptions(chrome,index)==="contact" ? 10.3 : 0),bottom:6};
    const citrusOpening=citrus && index===0;
    const warmOpening=template==="warm2" && !saved.cv;
    const insetClassic=["orbit","ribbon","cove","sunrise","ledger","prism"].includes(template) && !saved.cv;
    if (["gallery","edge"].includes(template) && !saved.cv && !(index>0 && margins.continuationTopMarginMm!=null)) {
      const mode=effectiveDossierHeaderModeForOptions(chrome,index);
      // The original compact Classic main box starts at 20 mm, not
      // below the 52 mm contact reserve. Keep larger custom mastheads clear.
      const compactTop=mode==="compact" ? Math.max(20.7,box.top) : 52;
      if (template==="edge") return {leftMm:17,widthMm:176,topMm:mode==="none" ? 24 : compactTop,bottom:5};
      return {leftMm:20,widthMm:154,topMm:mode==="none" ? 17 : compactTop,bottom:mode==="compact" ? 18 : 5};
    }
    const leftMm=template==="sunrise" && !saved.cv ? 17 : warmOpening ? 22 : (insetClassic || citrusOpening&&!saved.cv) ? 20 : box.left;
    return {leftMm,widthMm:210-leftMm-(template==="sunrise" && !saved.cv ? 17 : warmOpening ? 22 : (insetClassic || citrusOpening&&!saved.cv) ? 20 : box.right),topMm:template==="terracotta" && !saved.cv && effectiveDossierHeaderModeForOptions(chrome,index)==="compact" ? box.top-0.45 : box.top,bottom:citrusOpening ? 15 : box.bottom};
  };
  const cvBox=(index:number)=>{
    const box=originalCvBox(index);
    if(template==="freundlich"&&index===0&&effectiveDossierHeaderModeForOptions(chrome,index)==="compact")
      box.topMm=Math.max(box.topMm,standaloneWarmHeaderHeight(template,chrome,index)+(chrome.headerGapMm??4));
    if(template==="studio2"&&effectiveDossierHeaderModeForOptions(chrome,index)==="compact"&&hasStockHeaderSurface(template,colors,chrome))
      box.topMm=Math.max(box.topMm,40+(chrome.headerGapMm??4));
    if(customFooterGeometry(chrome)&&chrome.footerMode!=="none")return {...box,bottom:Math.max(box.bottom,dossierFooterVisualHeightMmForOptions(chrome)+1)};
    return box;
  };

  const p=cv.data.person;
  const {person:body}=cvBodyData(cv.data,template==="terracotta" ? {...chrome,headerShowAddress:false,headerShowPhone:false,headerShowEmail:false} : chrome);
  const palette=resolveCvPalette(design);
  const font=standaloneEffectiveFont(template,design.font);
  const defaults=String(template)==="edelDark" || template==="studio" || template==="sonne" || template==="pastell" || template==="welle" || template==="serioes" || template==="human" || template==="violetPulse" || template==="ribbon" || template==="cove" || template==="sunrise" || template==="ledger" || template==="prism" || template==="gallery"
    ? dossierChromePaletteDefaults(chrome.resolvedPalette?.template ?? template,chrome.resolvedPalette?.colors ?? colors)
    : dossierChromePaletteDefaults(template,colors);
  const warmSlots=template==="freundlich" && chrome.resolvedPalette?.template==="freundlich" ? dossierChromePaintSlots(template,chrome.resolvedPalette.colors) : template==="warm2" && chrome.resolvedPalette?.template==="warm2"
    ? {...defaultLetterColors("warm2"),...chrome.resolvedPalette.colors}
    : null;
  const orbitSlots=template==="orbit"
    ? dossierChromePaintSlots("orbit",{...defaultLetterColors("orbit"),...colors,
        ...(chrome.resolvedPalette?.template==="orbit" ? chrome.resolvedPalette.colors : {})})
    : undefined;
  const orbitMasthead=orbitSlots && !chrome.headerBackgroundColor && !chrome.headerGradientColor &&
    [orbitSlots.primary,orbitSlots.secondary,orbitSlots.accent].every(color=>/^#[a-f0-9]{6}$/i.test(color))
    ? {...orbitSlots,opacity:Math.max(0,Math.min(1,design.bgOpacity ?? .25))} : undefined;
  const horizonPrimary=colors.primary ?? colors.accent ?? colors.ink ?? "#111111";
  const horizonSlots=template==="horizon"
    ? {primary:horizonPrimary,secondary:colors.secondary ?? colors.accent ?? horizonPrimary} : null;
  const horizonMasthead=horizonSlots && !chrome.headerBackgroundColor && !chrome.headerGradientColor
    ? horizonSlots.secondary : undefined;
  const header=chrome.headerBackgroundColor ?? (template==="klassisch" ? (chrome.resolvedPalette?.colors ?? colors).accent : undefined) ?? (template==="terracotta" ? "#8c3f28" : undefined) ?? warmSlots?.primary ?? orbitSlots?.primary ?? horizonSlots?.primary ?? defaults.header;
  const footer=chrome.footerBackgroundColor ?? (template==="blockig" && chrome.resolvedPalette?.template==="blockig" ? dossierChromePaintSlots("blockig",chrome.resolvedPalette.colors).accent : undefined) ?? (template==="klassisch" ? (chrome.resolvedPalette?.colors ?? colors).accent : undefined) ?? warmSlots?.accent ?? orbitSlots?.accent ?? defaults.footer;
  const humanMotifOpacity=Math.max(0,Math.min(1,design.bgOpacity ?? .25));
  const humanMotifs=template==="human" ? (registeredAppCvProfile(template)?.motifs ?? []).map(m=>({
    xMm:m.xFraction*210,yMm:m.topMm,widthMm:m.widthFraction*210,heightMm:m.heightMm,
    color:m.fillSlot==="secondary" ? (colors.secondary ?? "#e7d3c3") : (colors.primary ?? "#9c5b3c"),
    opacity:(m.opacity ?? 1)*humanMotifOpacity,
  })) : [];
  const humanMasthead=template==="human" && chrome.resolvedPalette?.template==="human"
    ? {secondary:chrome.resolvedPalette.colors.secondary ?? "#e7d3c3",paper:palette.paper,opacity:humanMotifOpacity}
    : undefined;
  const sharedCompactHeader=chrome.headerBackgroundColor ?? dossierChromePaletteDefaults(
    chrome.resolvedPalette?.template ?? template,chrome.resolvedPalette?.colors ?? colors).header;
  const diagonalMotifs=template==="diagonal" ? diagonalCornerPaint(
    registeredAppCvProfile(template)?.baseMotifs,artColors.primary,palette.paper) : undefined;
  const coveChrome=template==="cove" && chrome.resolvedPalette?.template==="cove"
    ? dossierChromePaintSlots("cove",chrome.resolvedPalette.colors) : undefined;
  const ledgerChrome=template==="ledger" && chrome.resolvedPalette?.template==="ledger"
    ? dossierChromePaintSlots("ledger",chrome.resolvedPalette.colors) : undefined;
  const prismChrome=template==="prism" ? prismChromeFor(template,colors,chrome) : undefined;
  // Sparse CV colour settings are not a request for black decorative
  // artwork: use the dossier's Sunrise hues, retaining explicit CV colours.
  const sunriseColors=template==="sunrise" ? {
    ...defaultLetterColors("sunrise"),
    ...(chrome.resolvedPalette?.template==="sunrise" ? chrome.resolvedPalette.colors : {}),
    ...colors,
  } : undefined;
  const sunriseArt=(index:number):DecorativeShape[]|undefined=>{
    if (!sunriseColors) return;
    const hex=(v:string|undefined,fallback="000000")=>/^#[0-9a-f]{6}$/i.test(v??"") ? v!.slice(1).toUpperCase() : fallback;
    const primary=hex(sunriseColors.primary), secondary=hex(sunriseColors.secondary,hex(sunriseColors.accent,primary));
    const accent=hex(sunriseColors.accent,secondary);
    const surface=cvSurface(cvFrameFor(template),index,"classic",undefined,chrome);
    const shape=(id:string,layer:number,xMm:number,yMm:number,widthMm:number,heightMm:number,fill:string,opacity:number):DecorativeShape=>({
      kind:"decorative-shape",semanticText:false,id:"cv.standalone.sunrise."+id,
      shape:"rect",xMm,yMm,widthMm,heightMm,paintLayer:layer,fill:{color:fill},opacity,
      radiusMm:0,stroke:{widthMm:0,color:"000000"},
    });
    return [
      {...shape("canopy",1,85,-18,145,112,primary,.7*humanMotifOpacity),shape:"circle",clipToPage:true,
        fill:{color:primary},blurMm:11},
      {...shape("sun",1,-16,226,98,98,accent,.42*humanMotifOpacity),shape:"circle",clipToPage:true,blurMm:9},
      {...shape("edge",2,9.74,9.74,190.52,277.52,hex(palette.paper),.46*humanMotifOpacity),
        fill:undefined,stroke:{widthMm:.265,color:accent}},
      {...shape("sheet",3,surface.left,surface.top,210-surface.left-surface.right,297-surface.top-surface.bottom,
        hex(palette.paper),Math.max(.8,1-humanMotifOpacity*.5)),cornerRadiiMm:[8,8,8,8]},
    ];
  };
  const galleryStock=template==="gallery" && hasStockHeaderSurface(template,colors,chrome);
  const gallerySlots=template==="gallery" ? dossierChromePaintSlots("gallery",chrome.resolvedPalette?.colors ?? colors) : null;
  const galleryArt=template==="gallery" ? (registeredAppCvProfile(template)?.motifs ?? []).map((motif,i):DecorativeShape=>{
    const color=(motif.fillSlot ? artColors[motif.fillSlot] : motif.fillColor) ?? (i===0 ? "#171717" : "#1b1b1b");
    return {kind:"decorative-shape",id:"cv.gallery."+i,semanticText:false,shape:"rect",
      xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:i===1 ? 201 : 210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
      paintLayer:motif.paintLayer,cornerRadiiMm:motif.cornerRadiiMm,radiusMm:0,
      fill:{color:color.replace(/^#/,"").toUpperCase()},stroke:{widthMm:0,color:"000000"},
      opacity:(motif.opacity ?? 1)*humanMotifOpacity};
  }) : undefined;
  const edgeStock=template==="edge" && hasStockHeaderSurface(template,colors,chrome);
  const edgeSlots=template==="edge" ? dossierChromePaintSlots(chrome.resolvedPalette?.template ?? template,chrome.resolvedPalette?.colors ?? colors) : null;
  const edgeRects=(index:number):DecorativeShape[]|undefined=>{
    if (template!=="edge" || !edgeSlots) return;
    const mf=registeredAppCvProfile(template)?.motifs ?? [];
    const railColor=colors.primary ?? "#111111";
    const stripeColor=colors.accent ?? "#2b2b2b";
    const frameColor=colors.accent ?? "#111111";
    const shapes=mf.map((m,i):DecorativeShape=>({
      kind:"decorative-shape",id:"cv.edge."+i,semanticText:false,shape:"rect",
      xMm:210*m.xFraction,yMm:m.topMm,widthMm:210*m.widthFraction,heightMm:m.heightMm ?? 0,
      paintLayer:1+i,radiusMm:0,opacity:(m.opacity ?? 1)*humanMotifOpacity,
      fill:i===2 ? undefined : {color:(i===0 ? railColor : stripeColor).replace(/^#/,"").toUpperCase()},
      stroke:{color:frameColor.replace(/^#/,"").toUpperCase(),widthMm:m.stroke?.widthMm ?? 0},
    }));
    if (["compact","contact"].includes(effectiveDossierHeaderModeForOptions(chrome,index)) && edgeStock) {
      // Keep the user-approved quiet CV in both contact modes; the letter
      // now uses the same clean stationery. Explicit custom surfaces remain.
      return [];
    }
    return shapes;
  };
  const petrolSlots=template==="colorful"
    ? dossierChromePaintSlots(chrome.resolvedPalette?.template ?? template,chrome.resolvedPalette?.colors ?? colors)
    : undefined;
  const studio3CvArt=template==="studio2" ? (registeredAppCvProfile(template)?.motifs ?? []).map((motif,i):DecorativeShape=>{
    const paper=nativeHex(palette.paper,"FFFFFF");
    const base=nativeHex(colors[motif.fillSlot ?? "secondary"],"111111");
    const opacity=(motif.opacity ?? 1)*humanMotifOpacity;
    const blend=(value:string)=>compositeTextColor(value,paper,opacity);
    return {kind:"decorative-shape",id:"cv.studio2."+i,semanticText:false,shape:"rect",
      xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
      paintLayer:1+i,radiusMm:0,opacity:motif.stroke ? opacity : 1,
      fill:motif.linearVeil ? {color:blend(base),angleDeg:motif.angleDeg,
        stops:templateLinearVeilStops(motif.linearVeil,base).map(s=>({...s,color:blend(s.color)}))} : undefined,
      stroke:{color:nativeHex(colors.accent,"111111"),widthMm:motif.stroke?.widthMm ?? 0}};
  }) : template==="studio3" ? [
    ...(STUDIO_3.cv?.appClassicFlow?.motifs ?? []).map((motif,i):DecorativeShape=>{
      const primary=nativeHex(artColors[motif.fillSlot ?? "primary"],"173D3A");
      const paper=nativeHex(palette.paper,"FFFFFF");
      // Use opaque equivalent stops so the two PDF paint paths don't apply
      // gradient opacity differently. The motif lies directly on paper.
      const alpha=(motif.opacity ?? 1)*humanMotifOpacity;
      const fill=compositeTextColor(primary,paper,alpha);
      return {kind:"decorative-shape",id:"cv.studio3."+i,semanticText:false,shape:"rect",
        xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
        paintLayer:1,radiusMm:0,cornerRadiiMm:motif.cornerRadiiMm,opacity:1,
        fill:{color:fill,angleDeg:motif.angleDeg,stops:[
          {offsetPct:0,color:compositeTextColor(compositeTextColor("FFFFFF",primary,.2),paper,alpha)},
          {offsetPct:70,color:fill},{offsetPct:100,color:fill},
        ]},stroke:{color:"000000",widthMm:0}};
    }),
    {kind:"decorative-shape",id:"cv.studio3.frame",semanticText:false,shape:"rect",
      xMm:9.74,yMm:9.74,widthMm:190.52,heightMm:277.52,paintLayer:2,radiusMm:0,
      opacity:.46*humanMotifOpacity,stroke:{color:nativeHex(artColors.accent,"E2A94B"),widthMm:.265}} as DecorativeShape,
  ] : undefined;
  // Studio's original transparent interior treatment left the enabled
  // white contact text unreadable on the paper. Use the matching letter's
  // primary contact band only when contact chrome is actually enabled.
  const studioCvArt=(index:number):DecorativeShape[]|undefined=>{
    if(!studio3CvArt)return undefined;
    const mode=effectiveDossierHeaderModeForOptions(chrome,index);
    if(template==="studio3" && hasStockHeaderSurface(template,colors,chrome) && ["compact","contact"].includes(mode)) {
      const slots=dossierChromePaintSlots("studio3",chrome.resolvedPalette?.colors ?? {...defaultLetterColors("studio3"),...colors});
      return studio3StationeryArt("cv",mode,dossierHeaderVisualHeightMmForOptions(chrome,index),index,slots);
    }
    if(mode==="compact" && hasStockHeaderSurface(template,colors,chrome)) {
      const paper=nativeHex(palette.paper,"FFFFFF");
      const space={kind:"decorative-shape" as const,semanticText:false as const,radiusMm:0,opacity:1,
        stroke:{color:"000000",widthMm:0}};
      if(template==="studio2") {
        // Mirror the letter's 22 mm navy masthead and 18–40 mm signal.
        // The CV's actual first/continuation body origins reserve that area.
        const slots={...defaultLetterColors("studio2"),
          ...(chrome.resolvedPalette?.template==="studio2" ? chrome.resolvedPalette.colors : {}),...colors};
        const primary=nativeHex(slots.primary,"202A3B"),signal=nativeHex(slots.secondary,"F2C84B");
        const signalPaper=nativeHex(slots.bg,"FBFBF8");
        return [
          {...space,id:"cv.studio2.rail",shape:"rect",xMm:0,yMm:0,widthMm:58,heightMm:297,paintLayer:1,
            fill:{color:compositeTextColor(signal,paper,.055*humanMotifOpacity/.25)}},
          {...space,id:"cv.studio2.masthead",shape:"rect",xMm:0,yMm:0,widthMm:210,heightMm:22,paintLayer:3,
            fill:{color:primary}},
          {...space,id:"cv.studio2.signal.dark",shape:"rect",xMm:152,yMm:18,widthMm:58,heightMm:4,paintLayer:4,
            fill:{color:compositeTextColor(signal,primary,.25)}},
          {...space,id:"cv.studio2.signal.paper",shape:"rect",xMm:152,yMm:22,widthMm:58,heightMm:18,paintLayer:4,
            fill:{color:compositeTextColor(signal,signalPaper,.25)}},
        ];
      }
      if(index>0)return [];
      const primary=nativeHex(artColors.secondary,"5EC6B6");
      // A single rounded lower-left corner, with no diagonal bottom edge.
      // More character than a small rectangle, without the old bulky shape.
      return [{...space,id:"cv.studio3.0",shape:"rect",xMm:140,yMm:0,widthMm:70,heightMm:35,paintLayer:1,
        cornerRadiiMm:[0,0,0,20],
        repeat:"first",fill:{color:primary,angleDeg:130,stops:[{offsetPct:0,color:compositeTextColor("FFFFFF",primary,.2)},
          {offsetPct:70,color:primary},{offsetPct:100,color:primary}]}}];
    }
    if(mode!=="contact")return studio3CvArt;
    const height=dossierHeaderVisualHeightMmForOptions(chrome,index);
    const primary=nativeHex(chrome.headerBackgroundColor ?? (chrome.resolvedPalette?.colors ?? colors).primary,"1F2937");
    const end=chrome.headerGradientColor ? nativeHex(chrome.headerGradientColor,primary) : undefined;
    const studioSignal=template==="studio2" && hasStockHeaderSurface(template,colors,chrome) ? {
      ...defaultLetterColors("studio2"),...(chrome.resolvedPalette?.template==="studio2" ? chrome.resolvedPalette.colors : {}),...colors,
    } : undefined;
    // In contact mode the reading area remains dark under editable contact
    // text; a small gold continuation below the band echoes the letter.
    return [...(studioSignal ? studio3CvArt.filter(mark=>mark.id!=="cv.studio2.0") : studio3CvArt),{
      kind:"decorative-shape",id:"cv."+template+".contact-band",semanticText:false,shape:"rect",
      xMm:0,yMm:0,widthMm:210,heightMm:height,paintLayer:5,radiusMm:0,opacity:1,
      fill:{color:primary,...(end?{endColor:end,angleDeg:90}:{})},stroke:{color:"000000",widthMm:0},
    },...(studioSignal && height<40 ? [{
      kind:"decorative-shape" as const,id:"cv.studio2.contact-signal",semanticText:false as const,shape:"rect" as const,
      xMm:152,yMm:height,widthMm:58,heightMm:40-height,paintLayer:6,radiusMm:0,opacity:1,
      fill:{color:compositeTextColor(nativeHex(studioSignal.secondary,"F2C84B"),nativeHex(palette.paper,"FFFFFF"),.25)},
      stroke:{color:"000000",widthMm:0},
    }] : [])];
  };
  const forestCvProfile=template==="forestFlow" ? registeredAppCvProfile(template) : undefined;
  const forestSlots=forestCvProfile ? dossierChromePaintSlots(template,chrome.resolvedPalette?.colors ?? colors) : undefined;
  const forestArt=(index:number):DecorativeShape[]|undefined=>{
    if (!forestCvProfile || !forestSlots || !hasStockHeaderSurface(template,colors,chrome)) return;
    const mode=effectiveDossierHeaderModeForOptions(chrome,index);
    const h=dossierHeaderVisualHeightMmForOptions(chrome,index);
    const hex=(c:string)=>nativeHex(c,"111111");
    const rect=(id:string,xMm:number,yMm:number,widthMm:number,heightMm:number,color:string,opacity=1):DecorativeShape=>({
      kind:"decorative-shape",id:"cv.forestFlow."+id,semanticText:false,shape:"rect",xMm,yMm,
      widthMm,heightMm,opacity,radiusMm:0,stroke:{color:"000000",widthMm:0},fill:{color},
    });
    return [
      rect("rail",0,0,9.875,297,compositeTextColor(hex(artColors.primary),"FFFFFF",.86)),
      {...rect("orb",5,14,24,24,hex(artColors.secondary),.2*humanMotifOpacity),shape:"circle"},
      {...rect("frame",9.87,9.87,190.26,277.26,"FFFFFF",.046),
        fill:undefined,stroke:{color:hex(artColors.accent),widthMm:.265}},
      ...(mode==="contact" ? forestContactHeaderArt("cv",forestSlots,h) : []),
    ].map((shape,i)=>({...shape,paintLayer:i+1}));
  };
  // Resolve the same text-safe contact gradient as the letter, using each
  // page’s effective mode (compact, contact or no header).
  const auroraChrome= (index:number) => template==="aurora" && hasStockHeaderSurface(template,colors,chrome)
    ? auroraStationerySlots(dossierChromePaintSlots(chrome.resolvedPalette?.template ?? template,chrome.resolvedPalette?.colors ?? colors),effectiveDossierHeaderModeForOptions(chrome,index),chrome.headerTextColor) : undefined;
  // Mono Luxe keeps shared header/footer space, but the Main CV doesn't
  // paint those surfaces. The understated frame is independent of them.
  const monoCvArt=(index:number):DecorativeShape[]|undefined=>{
    if (template!=="monoLuxe") return;
    const compact=effectiveDossierHeaderModeForOptions(chrome,index)==="compact";
    const line=(id:string,xMm:number,yMm:number,widthMm:number,color:string):DecorativeShape=>({
      kind:"decorative-shape",id:"cv.monoLuxe."+id,semanticText:false,shape:"rect",
      xMm,yMm,widthMm,heightMm:.27,radiusMm:0,opacity:1,paintLayer:2,
      fill:{color:nativeHex(color,"EEEEEE")},stroke:{color:"000000",widthMm:0},
    });
    if (effectiveDossierHeaderModeForOptions(chrome,index)==="contact" && hasStockHeaderSurface(template,colors,chrome))
      return monoContactArt("cv",colors.accent,palette.paper,dossierHeaderVisualHeightMmForOptions(chrome,index));
    if (compact && hasStockHeaderSurface(template,colors,chrome)) {
      return monoCompactStationeryArt("cv",dossierChromePaintSlots("monoLuxe",chrome.resolvedPalette?.colors ?? {...defaultLetterColors("monoLuxe"),...colors}));
    }
    return [
      {...line("frame",10,10,190,"#ffffff"),heightMm:277,fill:undefined,paintLayer:1,
        stroke:{color:compositeTextColor(nativeHex(colors.accent,"111111"),nativeHex(palette.paper,"FFFFFF"),.08),widthMm:.265}},
      ...(!compact ? [line("top",27,16.73,156,"#eeeeee"),line("bottom",27,281,38,"#eeeeee")] : []),
    ];
  };
  const verlaufCvArt=(index:number)=>template==="verlauf" ? registeredAppCvProfile(template)?.baseMotifs?.map((motif,i):DecorativeShape=>{
    const hex=(slot:string)=>nativeHex(artColors[slot] ?? artColors.accent ?? artColors[slot==="primary"?"secondary":"primary"] ?? artColors.ink,"111111");
    const blend=(color:string)=>compositeTextColor(color,palette.paper.slice(1),humanMotifOpacity);
    return {
      kind:"decorative-shape",id:"cv.verlauf."+i,semanticText:false,shape:"rect",
      xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,heightMm:motif.heightMm??297,
      paintLayer:motif.paintLayer,repeat:motif.repeat,opacity:1,radiusMm:0,cornerRadiiMm:motif.cornerRadiiMm,
      fill:motif.endSlot ? {color:blend(hex(motif.fillSlot??"primary")),endColor:blend(hex(motif.endSlot)),angleDeg:motif.angleDeg} : {color:palette.paper.slice(1).toUpperCase()},
      stroke:{widthMm:0,color:"000000"},
    };
  }).filter(m=>m.repeat==null || m.repeat===(index===0?"first":"continuation")) : undefined;
  const verlaufChrome=template==="verlauf" && (chrome.resolvedPalette?.template ?? template)==="verlauf"
    ? dossierChromePaintSlots("verlauf",chrome.resolvedPalette?.colors ?? colors) : undefined;
  const neonChrome=template==="neon" && (chrome.resolvedPalette?.template ?? template)==="neon";
  const neonStock=neonChrome && hasStockHeaderSurface(template,colors,chrome);
  const neonFooter=neonChrome && chrome.footerMode==="compact" && !chrome.footerBackgroundColor && !chrome.footerGradientColor;
  const verlauf2Slots=["verlauf2","verlauf3"].includes(template) && (chrome.resolvedPalette?.template ?? template)===template
    ? dossierChromePaintSlots(template,chrome.resolvedPalette?.colors ?? colors) : undefined;
  const verlauf2Art=(index:number):DecorativeShape[]|undefined=>["verlauf2","verlauf3"].includes(template) ? [
    {kind:"decorative-shape",semanticText:false,id:"cv."+template+".frame",shape:"rect",
      xMm:9.74,yMm:9.74,widthMm:190.52,heightMm:277.52,paintLayer:1,radiusMm:0,opacity:.46*humanMotifOpacity,
      stroke:{color:nativeHex(colors.accent,"111111"),widthMm:.265}},
    {kind:"decorative-shape",semanticText:false,id:"cv."+template+".surface",shape:"rect",
      xMm:cvSurface(cvFrameFor(template),index,"classic",undefined,chrome).left,
      yMm:cvSurface(cvFrameFor(template),index,"classic",undefined,chrome).top,
      widthMm:210-cvSurface(cvFrameFor(template),index,"classic",undefined,chrome).left-cvSurface(cvFrameFor(template),index,"classic",undefined,chrome).right,
      heightMm:297-cvSurface(cvFrameFor(template),index,"classic",undefined,chrome).top-cvSurface(cvFrameFor(template),index,"classic",undefined,chrome).bottom,paintLayer:2,radiusMm:9,cornerRadiiMm:[9,9,9,9],opacity:.98,
      fill:{color:nativeHex(palette.paper,"FFFFFF")},stroke:{color:"FFFFFF",widthMm:0}},
  ] : undefined;
  const edelSlots=template==="edel" ? dossierChromePaintSlots(template,chrome.resolvedPalette?.template===template ? chrome.resolvedPalette.colors : colors) : null;
  const edelCvArt=(index:number):DecorativeShape[]|undefined=>{
    if(!edelSlots) return;
    const frame=cvSurface(cvFrameFor(template),index,"classic",undefined,chrome);
    return [...(registeredAppCvProfile(template)?.motifs ?? []).map((motif,i):DecorativeShape=>({kind:"decorative-shape",semanticText:false,id:"cv.edel.frame."+i,shape:"rect",xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm??0,paintLayer:1,radiusMm:0,opacity:(motif.opacity??1)*humanMotifOpacity,stroke:{color:nativeHex(edelSlots.accent,"8D6B2D"),widthMm:.265}})),{kind:"decorative-shape",semanticText:false,id:"cv.edel.paper",shape:"rect",xMm:frame.left,yMm:frame.top,widthMm:210-frame.left-frame.right,heightMm:297-frame.top-frame.bottom,paintLayer:2,radiusMm:0,opacity:Math.max(.8,1-humanMotifOpacity*.5),fill:{color:nativeHex(palette.paper,"FFFFFF")},stroke:{color:"FFFFFF",widthMm:0}}];
  };
  const edelDarkCvArt=String(template)==="edelDark" ? [
    ...(registeredAppCvProfile(template)?.baseMotifs ?? []),
    ...(registeredAppCvProfile(template)?.motifs ?? []),
  ].map((motif,i):DecorativeShape=>({
    kind:"decorative-shape",semanticText:false,id:"cv.edelDark.frame."+i,shape:"rect",
    xMm:motif.xFraction*210,yMm:motif.topMm,widthMm:motif.widthFraction*210,heightMm:motif.heightMm ?? 0,
    paintLayer:1+i,radiusMm:0,opacity:(motif.opacity ?? 1)*(i===0 ? 1 : humanMotifOpacity),
    stroke:{color:motif.stroke?.fixedColor ?? nativeHex(palette.accent,"C7A35A"),widthMm:.265},
  })) : undefined;
  const legacyStudioCvArt=(index:number):DecorativeShape[]|undefined=>{
    if (template!=="studio") return;
    const primary=artColors.primary || artColors.accent || artColors.secondary || artColors.ink || "#111111";
    const accent=artColors.accent || artColors.secondary || artColors.primary || artColors.ink || "#111111";
    const make=(id:string,yMm:number,heightMm:number,fill:string,layer:number):DecorativeShape=>({
      kind:"decorative-shape",semanticText:false,id:"cv.studio."+id,shape:"rect",
      xMm:0,yMm,widthMm:20,heightMm,paintLayer:layer,radiusMm:0,opacity:1,
      fill:{color:nativeHex(fill,"111111")},stroke:{color:"000000",widthMm:0},
    });
    return [make("rail",0,297,primary,1),...(index===0 ? [
      {...make("accent",24,24,compositeTextColor(nativeHex(accent,"111111"),nativeHex(primary,"111111"),humanMotifOpacity),2),repeat:"first" as const}
    ] : [])];
  };
  const blockigCvArt:DecorativeShape[]|undefined=template==="blockig" ? (registeredAppCvProfile(template)?.baseMotifs ?? []).map((motif,i)=>({kind:"decorative-shape",semanticText:false,id:"cv.blockig.rail."+i,shape:"rect",xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm??297,paintLayer:1,radiusMm:0,opacity:1,fill:{color:nativeHex(artColors.primary,"1F2937")},stroke:{color:"000000",widthMm:0}})) : undefined;
  const editorialCvArt=template==="klassisch" ? [{
    kind:"decorative-shape" as const,semanticText:false as const,id:"cv.editorial.frame",shape:"rect" as const,
    xMm:9.75,yMm:9.75,widthMm:190.5,heightMm:277.5,paintLayer:1,radiusMm:0,
    opacity:.46*humanMotifOpacity,stroke:{color:nativeHex(colors.accent,"8A6A3B"),widthMm:.55*25.4/96},
  }] : undefined;
  const warmCvHead=(index:number):DecorativeShape[]|undefined=>{
    const mode=effectiveDossierHeaderModeForOptions(chrome,index);
    if (template!=="freundlich" || mode==="none" || index!==0 || chrome.headerBackgroundColor || chrome.headerGradientColor) return;
    const gold=nativeHex(warmSlots?.secondary ?? colors.secondary,"F59E0B");
    return standaloneWarmSun("cv",gold,standaloneWarmHeaderHeight(template,chrome,index),normalizeLetterMotifOpacity(design.bgOpacity));
  };
  const chromePage=(index:number)=>({
    warmCvHead:warmCvHead(index),
    warmCompactContinuationHeight:template==="freundlich"&&index===0&&effectiveDossierHeaderModeForOptions(chrome,index)==="compact"?standaloneWarmHeaderHeight(template,chrome,1):undefined,
    chrome:verlauf2Slots && effectiveDossierHeaderModeForOptions(chrome,index)==="contact" && !chrome.headerBackgroundColor && !chrome.headerGradientColor ? {...chrome,headerGradientColor:verlauf2Slots.secondary} : template==="terracotta" ? {...chrome,headerShowAddress:false,headerShowPhone:false,headerShowEmail:false} : chrome,
    contact,chromeContent,
    edelChromeArt:edelSlots ? edelStationeryArt(edelSlots,effectiveDossierHeaderModeForOptions(chrome,index),dossierHeaderVisualHeightMmForOptions(chrome,index),chrome.footerMode,dossierFooterVisualHeightMmForOptions(chrome),chrome,true,!!(chromeContent.headerTitle?.trim() || chromeContent.headerText?.trim())).map(mark=>({...mark,id:"cv."+mark.id})) : undefined,
    verlaufCvArt:legacyStudioCvArt(index) ?? blockigCvArt ?? edelCvArt(index) ?? edelDarkCvArt ?? editorialCvArt ?? verlauf2Art(index) ?? verlaufCvArt(index),
    neonCvContact:neonStock && effectiveDossierHeaderModeForOptions(chrome,index)==="contact" ? dossierChromePaintSlots("neon",chrome.resolvedPalette?.colors ?? colors) : undefined,
    neonCvArt:template==="neon" && index===0 ? registeredAppCvProfile(template)?.baseMotifs?.map((motif,i):DecorativeShape=>({
      kind:"decorative-shape",semanticText:false,id:"cv.neon.masthead."+i,shape:"rect",
      xMm:210*motif.xFraction,yMm:motif.topMm,widthMm:210*motif.widthFraction,heightMm:motif.heightMm ?? 0,
      fill:{color:motif.fillColor ?? "F3EFFA"},stroke:{color:"000000",widthMm:0},
      radiusMm:0,opacity:1,paintLayer:2,repeat:"first",
    })) : undefined,
    kolumneCvArt:template==="terracotta" ? [
      // A wide column is characteristic of Kolumne. Keep it as a light
      // tinted reading margin instead of a large ink-heavy empty block.
      {kind:"decorative-shape",id:"cv.kolumne.rail",semanticText:false,shape:"rect",
        xMm:0,yMm:0,widthMm:70,heightMm:297,fill:{color:compositeTextColor(nativeHex(artColors.primary,"8C3F28"),nativeHex(palette.paper,"FFFFFF"),.12)},
        stroke:{color:"000000",widthMm:0},opacity:1,radiusMm:0,paintLayer:1},
      {kind:"decorative-shape",id:"cv.kolumne.edge",semanticText:false,shape:"rect",
        xMm:0,yMm:0,widthMm:17,heightMm:297,fill:{color:nativeHex(artColors.primary,"8C3F28")},
        stroke:{color:"000000",widthMm:0},opacity:1,radiusMm:0,paintLayer:2},
    ] satisfies DecorativeShape[] : undefined,
    header:edelSlots && !chrome.headerBackgroundColor && !chrome.headerGradientColor ? edelSlots.paper : verlauf2Slots && !chrome.headerBackgroundColor ? verlauf2Slots.primary : verlaufChrome && !chrome.headerBackgroundColor ? verlaufChrome.primary : neonStock && effectiveDossierHeaderModeForOptions(chrome,index)==="compact" ? NEON_INTERIOR.band : template==="horizon" && effectiveDossierHeaderModeForOptions(chrome,index)==="compact" ? sharedCompactHeader : coveChrome && !chrome.headerBackgroundColor && !chrome.headerGradientColor
      ? coveChrome.primary : petrolSlots && !chrome.headerBackgroundColor ? petrolSlots.primary : header,
    footer:edelSlots && !chrome.footerBackgroundColor && !chrome.footerGradientColor ? edelSlots.paper : verlauf2Slots && !chrome.footerBackgroundColor ? verlauf2Slots.accent : verlaufChrome && !chrome.footerBackgroundColor ? verlaufChrome.secondary : neonFooter ? NEON_INTERIOR.band : petrolSlots && !chrome.footerBackgroundColor ? petrolSlots.secondary : auroraChrome(index) && !chrome.footerBackgroundColor ? dossierChromePaintSlots(chrome.resolvedPalette?.template ?? template,chrome.resolvedPalette?.colors ?? colors).accent : footer,fonts:FONT_STACKS,palette,font,humanMasthead,orbitMasthead,coveChrome,ledgerChrome,prismChrome,
    petrolChrome:petrolSlots ? {
      primary:petrolSlots.primary,secondary:petrolSlots.secondary,
      tertiary:(chrome.resolvedPalette?.colors ?? colors).tertiary ?? petrolSlots.secondary,
      gradient:effectiveDossierHeaderModeForOptions(chrome,index)==="compact" &&
        !chrome.borderEnabled && hasStockHeaderSurface(template,colors,chrome),
      art:(COLORFUL.pageMotifs?.cv ?? []).map((motif,i):DecorativeShape=>({
        kind:"decorative-shape",id:"cv.petrol."+i,semanticText:false,shape:"rect",
        xMm:210*motif.xFraction,yMm:293,widthMm:210*motif.widthFraction,heightMm:4,
        paintLayer:1+i,opacity:1,radiusMm:0,
        fill:{color:(colors[motif.fillSlot ?? "secondary"] ?? petrolSlots.secondary).slice(1).toUpperCase()},
        stroke:{widthMm:0,color:"000000"},
      })),
    } : undefined,
    auroraChrome:auroraChrome(index),
    glowChrome:template==="glow" && (chrome.resolvedPalette?.template ?? template)==="glow" &&
      hasStockHeaderSurface(template,colors,chrome)
      ? {...dossierChromePaintSlots(template,chrome.resolvedPalette?.colors ?? colors),opacity:normalizeLetterMotifOpacity(design.bgOpacity)} : undefined,
    glowQuietFooter:template==="glow" && chrome.footerMode==="compact",
    glowCvArt:template==="glow" ? [
      {id:"cv.glow.upper",shape:"circle",xMm:156.25,yMm:-18.25,widthMm:72,heightMm:72,opacity:.055,fill:{color:"222222"}},
      {id:"cv.glow.lower",shape:"circle",xMm:-20.25,yMm:255.25,widthMm:66,heightMm:66,opacity:.055,fill:{color:"444444"}},
      ...[[9.74,9.74,190.52,.265],[9.74,287.0,190.52,.265],
          [9.74,10,.265,277],[200,10,.265,277]].map(([xMm,yMm,widthMm,heightMm],i)=>({
        id:"cv.glow.frame."+i,shape:"rect",xMm,yMm,widthMm,heightMm,opacity:.13,fill:{color:"656565"},
      })),
    ].map((motif,i):DecorativeShape=>({stroke:{color:"000000",widthMm:0},...motif,shape:motif.shape as "circle"|"rect",...(motif.shape==="circle" ? {clipToPage:true as const} : {}),
      kind:"decorative-shape",semanticText:false,paintLayer:i+1,radiusMm:0})) : undefined,
    monoLuxeArt:monoCvArt(index),studioArt:studioCvArt(index),forestArt:forestArt(index),edgeArt:edgeRects(index),edgeChrome:edgeSlots ? {ink:edgeSlots.ink,
      contactPanel:false,
      quietHeader:edgeStock,
      quietFooter:!chrome.footerBackgroundColor && !chrome.footerGradientColor} : undefined,
    galleryArt,galleryChrome:gallerySlots ? {ink:gallerySlots.ink,stockHeader:galleryStock,
      quietHeader:galleryStock,
      quietFooter:!chrome.footerBackgroundColor && !chrome.footerGradientColor} : undefined,
    prismMasthead:prismMastheadFor(dossierHeaderVisualHeightMmForOptions(chrome,index),prismChrome),diagonalMotifs,sunriseArt:sunriseArt(index),scope:"cv",fieldStyles:standaloneFieldStyles(project,"cv"),footerInsetLeft:saved.cv?.left??24,footerInsetRight:saved.cv?.right??23,
    horizonMasthead:effectiveDossierHeaderModeForOptions(chrome,index)==="contact" ? horizonMasthead : undefined,
    design:{template},
    citrusChrome:!["verlauf2","verlauf3"].includes(template) && template!=="verlauf" && template!=="neon" && template!=="terracotta" && template!=="horizon" && template!=="orbit" && template!=="diagonal" && template!=="violetPulse" && template!=="ribbon" && template!=="cove" && chrome.resolvedPalette?.template==="citrus"
      ? {scope:"cv",...dossierChromePaintSlots("citrus",chrome.resolvedPalette.colors)} : null,
    headerInk:chrome.headerTextColor ?? (chrome.headerBackgroundColor ? onColorRoles(header,chrome.headerGradientColor??header).ink : undefined) ?? (edelSlots && !chrome.headerTextColor && !chrome.headerBackgroundColor && !chrome.headerGradientColor ? edelSlots.ink : verlauf2Slots && !chrome.headerTextColor ? "#ffffff" : neonStock && effectiveDossierHeaderModeForOptions(chrome,index)==="contact" ? chrome.headerTextColor ?? "#ffffff" : template==="terracotta" ? chrome.headerTextColor ?? "#ffffff" : template==="monoLuxe" ? palette.ink : auroraChrome(index) ? "#ffffff" : forestArt(index) && forestSlots ? forestSlots.ink : studio3CvArt ? chrome.headerTextColor ?? onColorRoles(chrome.headerBackgroundColor ?? (chrome.resolvedPalette?.colors ?? colors).primary ?? "#1f2937").ink : diagonalMotifs ? palette.ink : chrome.headerTextColor ?? (coveChrome && !chrome.headerBackgroundColor && !chrome.headerGradientColor ? coveChrome.paper : horizonSlots || prismChrome ? "#ffffff" : edgeStock ? palette.ink : galleryStock && gallerySlots ? gallerySlots.ink : onColorRoles(header).ink)),
    footerInk:chrome.footerTextColor ?? (chrome.footerBackgroundColor?onColorRoles(footer,chrome.footerGradientColor??footer).ink:undefined) ?? edelSlots?.ink ?? gallerySlots?.ink ?? onColorRoles(footer).ink,
    headerHeight:standaloneWarmHeaderHeight(template,chrome,index),
    reducedContact:hasReducedContinuationHeader(chrome,index),
    citrusContactLeft:saved.cv?.left??(template==="monoLuxe" ? 27 : forestArt(index) ? 38 : diagonalMotifs ? 34 : edgeSlots ? 32 : 24),citrusContactRight:saved.cv?.right??(template==="monoLuxe" ? 27 : diagonalMotifs ? 24 : edgeSlots ? 23 : gallerySlots ? 40 : prismChrome ? 46 : 23),
    geometry:{
      effectiveHeaderMode:effectiveDossierHeaderModeForOptions(chrome,index),
      effectiveFooterMode:chrome.footerMode,
      content:{left:saved.cv?.left ?? 20,right:saved.cv?.right ?? 20},
      footer:{height:dossierFooterVisualHeightMmForOptions(chrome),showAttachments:false},
    },
  });
  const shape=normalizeDossierPhotoStyle(state?.photoStyle);
  const photoPlace=normalizeCvPhotoPlacement(state?.photoPlacement);
  const position=resolveCvPhotoPosition(photoPlace,{template,layout:"classic",legacyMirrored:state?.infoPosition==="mirrored" || state?.mirrored===true});
  const horizonPaper=(index:number)=>["horizon","sunrise"].includes(template) ? {
    ...cvSurface(cvFrameFor(template),index,"classic",undefined,chrome),
    opacity:Math.max(.8,1-Math.max(0,Math.min(1,design.bgOpacity ?? .25))*.5),
  } : undefined;
  const model={
    layout:"classic" as const,variant:state?.layout??"classic",fieldStyles:standaloneFieldStyles(project,"cv"),...cvContactIdentity(body,p,design),
    edelOuterPaper:template==="edel" ? "#fffdfb" : undefined,
    palette,colors,font,fonts:FONT_STACKS,motifOpacity:humanMotifOpacity,explicitPaper:design.paperColor,documentColors:{ink:design.colors.cvInk,muted:design.colors.cvMuted,heading:design.colors.cvHeading},forestRubricInk:colors.primary ?? "#111111",humanMotifs,diagonalMotifs,sunriseOpacity:humanMotifOpacity,sunriseColors,horizonPaper:horizonPaper(0),horizonContinuationPaper:horizonPaper(1),softHead:citrus ? citrusCvHeadStops(colors,design.paperColor,design.bgOpacity) : null,
    tighterHeader:Array.from([p.vorname,p.nachname].filter(Boolean).join(" ")).length<=32 &&
      !!([body.adresse,body.plzOrt,body.telefon,body.email].some(v=>v.trim()) || cvPersonalInfoLines(p,design).length),
    mainText:cvBox(0),continuationGeometry:{mainText:cvBox(1)},personFree:cvSectionLayout(cv.data,"person").positioning==="free"?cvSectionLayout(cv.data,"person"):undefined,
    // Main’s free identity uses its physical page content bounds rather than the decorative Classic story inset.
    personFreeBounds:cvSectionLayout(cv.data,"person").positioning==="free"?[0,1].map(i=>cvContentBox(cvFrameFor(template),i,"classic",cv.design.sidebarPct,chrome,margins)):undefined,
    personFlow:cvSectionLayout(cv.data,"person").positioning==="flow"&&(cvSectionLayout(cv.data,"person").page!==1||cvSectionLayout(cv.data,"person").width!=="full"||cvSectionOrder(cv.data)[0]!=="person")?{...cvSectionLayout(cv.data,"person"),precedingKeys:cvSectionOrder(cv.data).slice(0,cvSectionOrder(cv.data).indexOf("person"))}:undefined,
    chromePages:[chromePage(0),chromePage(1)],
    bodyContact:[body.adresse,body.plzOrt,body.telefon,body.email].map(v=>v.trim()).filter(Boolean),
    personalInfo:cvPersonalInfoLines(p,design),contactVisible:!cv.data.hidden?.kontakt,
    headingStyle:dossierThemeFor(template).headingStyle,explicitHeadingRule:design.headingRule,headingRule:template==="glow" && design.headingRule==null ? "none" as const : resolveCvHeadingRule(design),
    neonInk:template==="neon" ? NEON_INTERIOR.violet : undefined,
    verlaufInk:template==="verlauf" ? {
      title:"#"+compositeTextColor(nativeHex(colors.primary,"111111"),"111827",.56),
      name:"#"+compositeTextColor(nativeHex(colors.primary,"111111"),"111827",.24),
      subtitle:"#"+compositeTextColor(nativeHex(colors.primary,"111111"),"374151",.18),
      rubricStart:compositeTextColor(nativeHex(design.sectionTitleColor??palette.accent,"1F2937"),palette.paper.slice(1),.14),
      rubricMid:compositeTextColor(nativeHex(design.sectionTitleColor??palette.accent,"1F2937"),palette.paper.slice(1),.04),
      rubricPaper:palette.paper.slice(1),
    } : undefined,
    sectionTitle:{sizePx:design.sectionTitleFontSizePx,gapPx:design.sectionTitleMarginBottomPx,
      bold:design.sectionTitleBold,italic:design.sectionTitleItalic,underline:design.sectionTitleUnderline,color:design.sectionTitleColor},
    titleVisible:design.showDocumentTitle!==false,titleSizePx:design.docTitleFontSizePx ?? CV_DOC_TITLE_DEFAULTS.fontSizePx,
    titleGapPx:design.docTitleMarginBottomPx ?? CV_DOC_TITLE_DEFAULTS.marginBottomPx,
    namePt:p.nameStyle?.fontSizePt ?? smartNameSize([p.vorname,p.nachname].filter(Boolean).join(" "),"classic")*1.2*(design.titleScale ?? 1),
    nameStyle:p.nameStyle,
    explicitDocTitle:{sizePx:design.docTitleFontSizePx,color:design.docTitleColor,bold:design.docTitleBold,italic:design.docTitleItalic,underline:design.docTitleUnderline,gapPx:design.docTitleMarginBottomPx,topPx:millimetres(state?.documentTitleMarginTopPx)},
    alignment:state?.textAlign==="justify"?"justify":"left",
    rubric:resolveCvRubricOptions(design),bodyScale:design.bodyScale ?? 1,headingScale:design.headingScale ?? 1,
    languages:cv.data.sprachen.filter(row=>row.name.trim() || row.niveau.trim()).map(row=>({name:row.name,level:row.niveau})),
    familyLayouts:Object.fromEntries((cv.data.customSections ?? []).filter(section=>section.preset==="familie"||section.id==="familie")
      .map(section=>["custom:"+section.id,normalizeCvStructuredRowLayout(section.rowLayout)])),
    briefContactRows:[[body.adresse,body.plzOrt],[body.telefon,body.email]].filter(row=>row.some(v=>v.trim())),
    briefPersonalRows:cvPersonalInfoRows(p).map(({label,value})=>[label+(design.personalInfoColons===false ? "" : ":"),value]),
    personalInfoAligned:design.personalInfoAligned!==false,
    docTitleStyle:{color:design.docTitleColor,bold:design.docTitleBold,italic:design.docTitleItalic,underline:design.docTitleUnderline},
    sectionGap:normalizeCvSectionGapMm(state?.sectionGapMm),
    photo:{src:p.foto,page:state?.photoPlacement?.page??1,shape:shape.shape,width:position==="free"?photoPlace.widthMm:30*(["studio3","studio2","edelDark"].includes(template) ? 1 : citrus || template==="modern" || template==="serioes" || template==="human" || template==="warm2" || template==="aurora" || template==="orbit" || template==="ribbon" || template==="cove" || template==="ledger" || template==="prism" || template==="terracotta" || template==="neon" || template==="verlauf" || template==="klassisch" || template==="freundlich" || ["edel","welle","pastell","sonne","studio"].includes(template) ? .9 : .995),gapMm:7*(["studio3","studio2","edelDark"].includes(template) ? 1 : citrus || template==="modern" || template==="serioes" || template==="human" || template==="warm2" || template==="aurora" || template==="orbit" || template==="ledger" || template==="prism" || template==="klassisch" || template==="freundlich" || ["edel","welle","pastell","sonne","studio"].includes(template) ? .9 : .995),ratio:dossierPhotoRatio(shape.shape),crop:dossierPhotoCropStyle(shape),
      borderWidth:shape.borderWidth,borderColor:photoPlace.frameColor,frameExplicit:state?.photoStyle?.borderWidth!=null||!!photoPlace.frameColor,position,x:photoPlace.xMm,y:photoPlace.yMm},
  };
  return template==="modern" ? {...model,template:"modern" as const} : citrus ? {...model,template:"citrus" as const} :
    template==="serioes" ? {...model,template:"serioes" as const} :
    template==="human" ? {...model,template:"human" as const} :
    template==="warm2" ? {...model,template:"warm2" as const} :
    template==="horizon" ? {...model,template:"horizon" as const} :
    template==="orbit" ? {...model,template:"orbit" as const} :
    template==="diagonal" ? {...model,template:"diagonal" as const} :
    template==="violetPulse" ? {...model,template:"violetPulse" as const} :
    template==="ribbon" ? {...model,template:"ribbon" as const} :
    template==="cove" ? {...model,template:"cove" as const} : template==="sunrise" ? {...model,template:"sunrise" as const} : template==="ledger" ? {...model,template:"ledger" as const} : template==="prism" ? {...model,template:"prism" as const} : template==="gallery" ? {...model,template:"gallery" as const} : template==="edge" ? {...model,template:"edge" as const} : template==="colorful" ? {...model,template:"colorful" as const} : template==="studio3" ? {...model,template:"studio3" as const} : template==="studio2" ? {...model,template:"studio2" as const} : template==="forestFlow" ? {...model,template:"forestFlow" as const} : template==="aurora" ? {...model,template:"aurora" as const} : template==="monoLuxe" ? {...model,template:"monoLuxe" as const} : template==="glow" ? {...model,template:"glow" as const} : template==="terracotta" ? {...model,template:"terracotta" as const} : template==="neon" ? {...model,template:"neon" as const} : template==="freundlich" ? {...model,template:"freundlich" as const} : template==="blockig" ? {...model,template:"blockig" as const} : template==="studio" ? {...model,template:"studio" as const} : template==="sonne" ? {...model,template:"sonne" as const} : template==="pastell" ? {...model,template:"pastell" as const} : template==="welle" ? {...model,template:"welle" as const} : String(template)==="edelDark" ? {...model,template:"edelDark" as const} : template==="edel" ? {...model,template:"edel" as const} : template==="klassisch" ? {...model,template:"klassisch" as const} : template==="verlauf3" ? {...model,template:"verlauf3" as const} : template==="verlauf2" ? {...model,template:"verlauf2" as const} : template==="verlauf" ? {...model,template:"verlauf" as const} : {...model,template:"brief" as const};
}

export {standaloneElementSettings,editStandaloneElement,standaloneInteriorFreeElements,standaloneCoverCopyChoices} from "./free-element-model";
import {standaloneInteriorFreeElements} from "./free-element-model";
