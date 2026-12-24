import { validMeasuredVerticalAnchor } from "./cv-measured-vertical-anchor";
import { validProvedBirthContactCadence } from "./cv-birth-contact-baseline";
import { validMeasuredRailPhase } from "./cv-measured-rail-phase";
import { validCitrusDateInk } from "./cv-citrus-date-ink";
import { validCitrusPracticeReading } from "./cv-citrus-practice-reading";
import { validMeasuredBirthLabel } from "./cv-measured-birth-label";
import { validMeasuredStockName } from "./cv-measured-stock-name";
import { validMeasuredTailOptics } from "./cv-measured-tail-optics";
import { validSharedNearEdgeProseInk, validSunriseNarrowTailInk } from "./cv-two-page-practice-width";
import { validEdgeContinuationText } from "./cv-edge-continuation-text";
import { validGalleryContinuationInk } from "./cv-gallery-continuation-ink";
import { validPairedOpeningPracticeWidth } from "./cv-paired-opening-practice-width";
import { validDenseContinuationRole } from "./cv-dense-continuation-role";
import { validStockFollowup } from "./cv-stock-followup-ink";
import { validRepeatedRailReading } from "./cv-repeated-rail-reading";
import { validJointStockNameWidth, validStockTwoPageNameInk } from "./cv-stock-two-page-name-ink";
import { validOpeningRoleOptics } from "./cv-opening-role-optics";
import { validNeonContinuationOptics } from "./cv-neon-continuation-optics";
import { validOpeningPracticeInk } from "./cv-opening-practice-ink";
import { validContinuationBodyInk } from "./cv-continuation-body-ink";
import { validMeasuredBriefBirthPitch } from "./cv-brief-birth-pitch";
import { validTwoPageOpeningGlyph } from "./cv-two-page-opening-glyph";
import { validContinuationBodyListTab } from "./cv-continuation-body-origin";
import { validPairedContactInk } from "./cv-paired-contact-ink";
import { validNeonContactInk } from "./cv-neon-contact-ink";
import { validMeasuredContinuationListIndent } from "./cv-continuation-list-indent";
import { validLedgerContinuationBullet, validLedgerExtraText, validMeasuredLedgerProjectType } from "./cv-ledger-continuation-ink";
import { validMeasuredBriefContactBand } from "./cv-brief-contact-optical-band";
import { validModernClassicMastheadInk } from "./cv-modern-classic-masthead-ink";
import { validSharedSingleLineLift } from "./cv-shared-single-line-ink";
import {validStockContactRowOptics} from "./cv-contact-row-optics";
import { validReservedStockNameOptics } from "./cv-reserved-stock-name-optics";
import { validAuthoredListTrack } from "./cv-authored-list-track";
import { validCvDateBackdrop } from "./cv-date-backdrop";
import { twips } from "./xml";
import { walkBlocks, type DossierDocModel } from "./model";
import type { WordPackage } from "./package";
import { validateDecoration } from "./decoration";
import { fontDefinition } from "./fonts";
import { decorationPageGeometry } from "./page-artwork";
import { parallelFlowTable, validateCellDecoration } from "./parallel-flow";
import { planCellRowSpans } from "./native-cell";
import { imageZoneTable } from "./image-zone";

/** Validate known semantic structures and package parts, never visible text occurrence. */
export function validateWordPackage(pkg: WordPackage, model: DossierDocModel): void {
  for (const path of [
    "word/document.xml",
    "word/styles.xml",
    "word/settings.xml",
    "word/fontTable.xml",
    "word/numbering.xml",
    "docProps/core.xml",
  ])
    if (!pkg.parts.has(path)) throw new Error(`DOCX Next missing required part ${path}`);
  for (const rel of pkg.relationships) {
    if (rel.source && !pkg.parts.has(rel.source))
      throw new Error(`DOCX Next relationship source missing ${rel.source}`);
    const base = rel.source.slice(0, rel.source.lastIndexOf("/") + 1);
    if (!pkg.parts.has(base + rel.target))
      throw new Error(`DOCX Next relationship target missing ${base + rel.target}`);
  }
  validateDossierDocModel(model);
}
export function validateDossierDocModel(model: DossierDocModel): void {
  if (model.floatingTableTextFlow !== undefined && model.floatingTableTextFlow !== "all-pages")
    throw new Error("DOCX Next invalid floating table continuation policy");
  fontDefinition(model.theme.font);
  const embeddedCabin = model.fonts.embedding === "cabin";
  if (
    (model.fonts.embedding !== "disabled" && !embeddedCabin) ||
    (embeddedCabin &&
      (model.exportPart !== "cv" ||
        model.cv.layout.mode !== "sidebar" ||
        model.cv.layout.side !== "right" ||
        !["terracotta", "studio3"].includes(model.templateId)))
  )
    throw new Error("DOCX Next unsupported font embedding policy");
  const ids = new Set<string>();
  for (const part of [model.cover, model.letter, model.cv]) {
    const cabinInCv = embeddedCabin && part.id === "cv";
    if (
      (part.headerFrames?.length || part.headerImages?.length) &&
      (part.id === "cover" ||
        !part.firstHeader ||
        [...(part.headerFrames ?? []), ...(part.headerImages ?? [])].some(
          (b) => !["first", "continuation"].includes(b.repeat),
        ))
    )
      throw Error("DOCX Next invalid measured header story");
    if((part.footerFrames?.length||part.footerShapes?.length||part.footerPageScoped)&&
      (part.id==="cover"||part.footerPageScoped&&part.id!=="letter"||
        [...part.footerFrames??[],...part.footerShapes??[]].some(b=>b.pageRole!==undefined&&(!part.footerPageScoped||!["earlier","last"].includes(b.pageRole)))))
      throw Error("DOCX Next invalid measured footer story");
    if (
      part.firstFooter !== undefined &&
      (!part.firstHeader ||
        !Array.isArray(part.firstFooter) ||
        part.firstFooter.some((block) => block.kind !== "paragraph"))
    )
      throw new Error(`DOCX Next invalid first footer story ${part.id}`);
    if (
      part.blocks.some((block) =>
        walkBlocks([block]).some(
          (child) => child.kind === "parallel-flow" && child.rowAlignment !== "semantic",
        ),
      ) &&
      (part.header.length > 0 || part.firstHeader !== undefined)
    )
      throw new Error(
        `DOCX Next parallel flow with running headers is unsupported: ${part.id}; native pagination acceptance is pending`,
      );
    if (
      part.layout.mode === "sidebar" &&
      !part.blocks.some(
        (block) =>
          block.kind === "parallel-flow" ||
          (block.kind === "table" &&
            block.id === "cv.sidebar" &&
            ((block.bodyBoundary === "paragraph" && block.bodyBoundaryKeepNext === true) ||
              (block.bodyBoundary === "section-start" &&
                (block.bodyBoundaryKeepNext === undefined ||
                  block.bodyBoundaryKeepNext === false))) &&
            !block.position &&
            (block.rows.length === 1 ||
              (block.rows.length > 1 &&
                block.bodyBoundary === "section-start" &&
                part.page.footerDistanceMm === 0 &&
                !part.footer.length &&
                !part.firstFooter?.length)) &&
            block.rows.every(
              (row, index) =>
                row.cells.length === 3 &&
                row.cells[1].length === 0 &&
                (index === 0 || row.cells[0].length > 0 || row.cells[2].length > 0) &&
                row.keepTogether === false &&
                !row.cellRowSpans,
            )),
      )
    )
      throw new Error(`DOCX Next sidebar requires native parallel flow: ${part.id}`);
    const margins = part.page.margins;
    if (
      part.firstPageChromePaintOwner !== undefined &&
      (part.firstPageChromePaintOwner !== "body" ||
        part.id === "cover" ||
        part.pagePaintComposition !== "single-asset" ||
        part.pagePaintCoverage !== "native-grid" ||
        !part.firstHeader ||
        part.headerFrames?.length ||
        part.headerImages?.length ||
        [...part.header, ...part.firstHeader, ...part.footer, ...(part.firstFooter ?? [])].some(
          (p) => p.runs.some((r) => r.text.trim()),
        ))
    )
      throw Error("DOCX Next body page paint requires empty compact first-page chrome");
    if (part.pagePaintComposition !== undefined && part.pagePaintComposition !== "single-asset")
      throw new Error(`DOCX Next invalid page paint composition ${part.id}`);
    if (
      part.pagePaintCoverage !== undefined &&
      (part.pagePaintCoverage !== "native-grid" ||
        part.pagePaintComposition !== "single-asset" ||
        part.id === "cover")
    )
      throw Error("DOCX Next invalid native page paint coverage");
    if (
      [...part.artwork, ...(part.headerShapes ?? [])].some((value) => value.repeat) &&
      !part.firstHeader
    )
      throw new Error(`DOCX Next scoped artwork needs an explicit first header ${part.id}`);
    if (
      ![
        ...Object.values(margins),
        part.page.widthMm,
        part.page.heightMm,
        part.page.headerDistanceMm,
        part.page.footerDistanceMm,
      ].every(Number.isFinite)
    )
      throw new Error("DOCX Next invalid page geometry");
    if (
      Math.min(...Object.values(margins)) < 0 ||
      part.page.widthMm - margins.left - margins.right < 30 ||
      part.page.heightMm - margins.top - margins.bottom < 30
    )
      throw new Error("DOCX Next page has no usable content area");
    if (
      Math.min(part.page.headerDistanceMm, part.page.footerDistanceMm) < 0 ||
      Math.max(part.page.headerDistanceMm, part.page.footerDistanceMm) >= part.page.heightMm
    )
      throw new Error("DOCX Next invalid chrome geometry");
    for (const artwork of part.artwork) {
      if (ids.has(artwork.id))
        throw new Error(`DOCX Next duplicate semantic identity ${artwork.id}`);
      ids.add(artwork.id);
      if (
        artwork.semanticText !== false ||
        (artwork.repeat !== undefined && !["first", "continuation"].includes(artwork.repeat)) ||
        ![artwork.xMm, artwork.yMm, artwork.widthMm, artwork.heightMm].every(Number.isFinite) ||
        Math.min(artwork.xMm, artwork.yMm) < 0 ||
        Math.min(artwork.widthMm, artwork.heightMm) <= 0 ||
        artwork.xMm + artwork.widthMm > part.page.widthMm ||
        artwork.yMm + artwork.heightMm > part.page.heightMm ||
        ![artwork.fill.color, artwork.fill.endColor ?? artwork.fill.color].every((value) =>
          /^[0-9A-F]{6}$/.test(value),
        )
      )
        throw new Error(`DOCX Next invalid artwork ${artwork.id}`);
    }
    for (const block of walkBlocks([
      ...part.blocks,
      ...part.header,
      ...(part.firstHeader ?? []),
      ...part.footer,
      ...(part.firstFooter ?? []),
      ...(part.headerShapes ?? []),
      ...(part.headerFrames ?? []),
      ...(part.headerImages ?? []),
      ...(part.footerFrames ?? []),
      ...(part.footerShapes ?? []),
    ])) {
      if (ids.has(block.id)) throw new Error(`DOCX Next duplicate semantic identity ${block.id}`);
      ids.add(block.id);
      if (
        block.kind === "paragraph" &&
        (block.fieldControls !== undefined || block.tabStopsMm !== undefined) &&
        !(model.exportPart === "cv" && part.id === "cv" && part.layout.mode === "classic" &&
          (validMeasuredContinuationListIndent(block) || validContinuationBodyListTab(block)))
      ) {
        const nativeContactRow =
          block.controlPlacement === "field-runs" &&
          block.role === "contact" &&
          (part.header.includes(block) || part.firstHeader?.includes(block)) &&
          block.tabStopsMm === undefined;
        if (
          (!nativeContactRow && !part.headerFrames?.some((f) => f.paragraphs.includes(block))) ||
          block.fieldControls !== true ||
          block.tabStopsMm?.some(
            (n, i, a) => !Number.isFinite(n) || n <= 0 || (i > 0 && n <= a[i - 1]),
          )
        )
          throw Error("DOCX Next invalid authored header tabs");
      }
      if (block.kind === "paragraph" && block.bottomRule) {
        const rule = block.bottomRule;
        const supportedRoleRule = part.id === "letter" &&
          /^(letter\.(sender|recipient)\.[a-z]+|letter\.subject)$/.test(block.id);
        if (
          (!supportedRoleRule && (part.id !== "cv" ||
          part.layout.mode !== "sidebar" ||
          block.role !== "heading")) ||
          block.flowSurface ||
          block.ruleColor ||
          !/^[0-9A-F]{6}$/.test(rule.color) ||
          ![rule.heightMm, rule.gapMm].every(Number.isFinite) ||
          rule.heightMm < 0.1 ||
          rule.heightMm > 4 ||
          rule.gapMm < 0 ||
          rule.gapMm > 10
        )
          throw Error("DOCX Next invalid wrapped Sidebar heading rule");
      }
      if (block.kind === "paragraph" && block.leadingRule) {
        const side = block.leadingRule;
        const studioLeft = model.exportPart === "cv" && model.templateId === "studio3" &&
          part.layout.mode === "sidebar" && part.layout.side === "left" &&
          /^cv\.section\.(person|schule|erfahrung|sprachen|staerken|referenzen)\.heading$/.test(block.id) &&
          block.align === "left" &&
          (!block.flowSurface || (block.flowSurface.variant === "rule" && block.flowSurface.paddingXMm === 0)) &&
          block.runs.length === 1 && block.runs[0].style.bold && side.color === "5EC6B6" &&
          side.widthMm >= 1.04 && side.widthMm <= 1.13 && Math.abs(side.gapMm * 72 / 25.4 - 6) < .01;
        if (
          part.id !== "cv" ||
          (part.layout.mode !== "classic" && !studioLeft) ||
          block.role !== "heading" ||
          (block.flowSurface && block.flowSurface.variant !== "rule") ||
          block.bottomRule ||
          block.ruleColor ||
          block.list ||
          !/^[0-9A-F]{6}$/.test(side.color) ||
          ![side.widthMm, side.gapMm].every(Number.isFinite) ||
          side.widthMm < 0.1 ||
          side.widthMm > 4 ||
          side.gapMm < 0 ||
          side.gapMm > 10 ||
          (block.indentMm ?? 0) < side.widthMm + side.gapMm
        )
          throw Error("DOCX Next invalid native heading side rule");
      }
      if (block.kind === "paragraph" && block.stockSafeNameOptics &&
          (part.id !== "cv" || part.layout.mode !== "classic" || !validReservedStockNameOptics(block)))
        throw Error("DOCX Next invalid stock name optics");
      if (block.kind === "paragraph" && block.authoredListTabMm !== undefined &&
          (part.id !== "cv" || part.layout.mode !== "classic" ||
           (!validAuthoredListTrack(block) && !(model.exportPart==="cv" && model.templateId==="ledger" &&
             validLedgerContinuationBullet(block)))))
        throw Error("DOCX Next invalid measured numbering track");
      if (block.kind === "paragraph" && block.dateBackdrop &&
          (part.id !== "cv" || part.layout.mode !== "classic" || !validCvDateBackdrop(block)))
        throw Error("DOCX Next invalid measured date backdrop");
      if (block.kind === "paragraph" && block.measuredInlineRule) {
        const r = block.measuredInlineRule;
        // A free Classic rubric owns a real page-positioned, one-cell native
        // table. Its heading rule is bounded by that table, not the narrower
        // normal story (e.g. the Timeline inset on the preceding page).
        // Keep the same explicit-rule validation and require the exact
        // validated semantic/physical owner. Other rules use page margins.
        const positionedOwner = r.standaloneExplicit && part.id === "cv" && part.layout.mode === "classic"
          ? part.blocks.find(b => {
            if (b.kind !== "table" || !b.position || !b.id.startsWith("cv.positioned.") ||
                b.widthMm === undefined || !Number.isFinite(b.widthMm) || b.widthMm < 10 ||
                !Number.isFinite(b.position.xMm) || b.position.xMm < 0 ||
                b.position.xMm + b.widthMm > part.page.widthMm ||
                !Number.isFinite(b.position.yMm) || b.position.yMm < 0 || b.position.yMm >= part.page.heightMm ||
                b.rows.length !== 1 || b.rows[0].cells.length !== 1 || b.rows[0].cells[0].length !== 1) return false;
            const section = b.rows[0].cells[0][0];
            return section.kind === "section" && section.heading === block &&
              block.id === "cv.section." + b.id.slice("cv.positioned.".length) + ".heading";
          })
          : undefined;
        const ownerWidth = positionedOwner?.kind === "table" && positionedOwner.widthMm !== undefined
          ? positionedOwner.widthMm - 2 * (positionedOwner.decoration?.paddingXMm ?? 0)
          : part.page.widthMm - part.page.margins.left - part.page.margins.right;
        const contentWidth = ownerWidth - (block.indentMm ?? 0) - (block.rightIndentMm ?? 0);
        const pairedStockLedger = r.stockLedgerSideBar === true &&
          r.masonryTrackWidthMm !== undefined && Boolean(block.leadingRule) &&
          Math.abs((block.leadingRule?.widthMm ?? 0) - .99) <= .03 &&
          Math.abs((block.leadingRule?.gapMm ?? 0) - 2.16) <= .05 &&
          Math.round((block.exactLineHeightPt ?? 0) * 20) === 202 && twips(block.beforeMm) === 85 &&
          Math.round((block.runs[0]?.style.sizePt ?? 0) * 2) === 19;
        const pairedForest = r.pairedForestLeading === true &&
          model.templateId === "forestFlow" && model.exportPart === "cv" &&
          /^cv[.]section[.][^.]+[.]heading$/.test(block.id) &&
          r.masonryTrackWidthMm === undefined && !r.stockLedgerSideBar && !r.stockEdelDark &&
          Math.abs((block.leadingRule?.widthMm ?? 0)-0.8)<0.07 &&
          Math.abs((block.leadingRule?.gapMm ?? 0)-2.5)<0.12 && !block.runs[0]?.style.allCaps;
        const pairedStudio = r.pairedStudioLeading === true &&
          part.headerShapes?.some(shape => shape.id === "cv.studio3.0" && block.leadingRule?.color === "5EC6B6" ||
            shape.id === "cv.studio2.0" && block.leadingRule?.color === "F2C84B") &&
          /^cv\.section\..+\.heading$/.test(block.id) &&
          block.leadingRule?.widthMm === 1.1 &&
          block.leadingRule.gapMm === 2.4 && r.masonryTrackWidthMm === undefined &&
          !r.stockLedgerSideBar && !r.stockEdelDark && !r.pairedForestLeading;
        const stockEdelDark = r.stockEdelDark === true && /^cv\.section\.(schule|erfahrung|sprachen|hobbys|staerken|referenzen)\.heading$/.test(block.id) &&
          r.masonryTrackWidthMm === undefined && !r.stockLedgerSideBar && !block.runs[0]?.style.allCaps &&
          block.runs[0]?.style.bold && block.exactLineHeightPt !== undefined &&
          Math.round(block.exactLineHeightPt * 20) === 237 && contentWidth >= 171.8 && contentWidth <= 172.2;
        if(r.standaloneExplicit){
          // This path is opt-in and tied to a native semantic heading. The
          // renderer additionally checks the actual enclosing table track,
          // rather than treating a sidebar cell as a full page.
          if(part.id!=="cv"||!["classic","sidebar"].includes(part.layout.mode)||block.role!=="heading"||
            !/^cv[.]section[.].+[.]heading$/.test(block.id)||block.align!=="left"||block.list||
            block.ruleColor||block.bottomRule||block.leadingRule||block.runs.length!==1||
            /[\r\n\t]/.test(block.runs[0].text)||r.masonryTrackWidthMm!==undefined||
            r.pairedStudioLeading||r.pairedForestLeading||r.stockLedgerSideBar||r.stockEdelDark||
            ![r.xMm,r.yMm,r.widthMm,r.heightMm,r.opacity].every(Number.isFinite)||
            r.xMm<0||r.widthMm<.5||r.xMm+r.widthMm>contentWidth+.15||r.yMm<0||r.yMm+r.heightMm>Math.min(20,Math.max(0,block.beforeMm??0)+8)||
            r.heightMm<.1||r.heightMm>.8||r.opacity<.1||r.opacity>1||!/^[0-9A-F]{6}$/.test(r.color))
            throw Error("DOCX Next invalid explicit rubric rule");
        } else if (part.id !== "cv" || part.layout.mode !== "classic" || block.role !== "heading" ||
          block.align !== "left" || block.list || block.ruleColor || block.bottomRule ||
          (r.stockEdelDark === true && !stockEdelDark) ||
          Boolean(block.leadingRule) !== (pairedStockLedger || pairedForest || Boolean(pairedStudio)) ||
          (r.pairedForestLeading === true && !pairedForest) ||
          (r.pairedStudioLeading === true && !pairedStudio) ||
          (r.stockLedgerSideBar === true && !pairedStockLedger) || block.flowSurface || block.runs.length !== 1 ||
          /[\r\n\t]/.test(block.runs[0].text) ||
          ![r.xMm, r.yMm, r.widthMm, r.heightMm, r.opacity].every(Number.isFinite) ||
          (r.masonryTrackWidthMm === undefined
            ? r.xMm < (stockEdelDark || pairedForest || pairedStudio ? 16 : 20) || r.widthMm < 45 || r.xMm + r.widthMm > contentWidth + 0.1
            : !/^cv\.section\.(schule|erfahrung|sprachen|hobbys|staerken|referenzen)\.heading$/.test(block.id) ||
              !block.runs[0].style.allCaps || !Number.isFinite(r.masonryTrackWidthMm) ||
              r.masonryTrackWidthMm < 70 || r.masonryTrackWidthMm > contentWidth + (pairedStockLedger ? (block.indentMm ?? 0) : 0) + 0.1 ||
              r.xMm < 14 || r.widthMm < 25 ||
              r.xMm + r.widthMm > r.masonryTrackWidthMm + 0.1) ||
          r.yMm < 0 || r.yMm + r.heightMm > 8 ||
          r.heightMm < 0.14 || r.heightMm > 0.6 ||
          r.opacity < 0.1 || r.opacity > 1 || !/^[0-9A-F]{6}$/.test(r.color))
          throw Error("DOCX Next invalid measured inline rule");
      }
      if (block.kind === "paragraph" && block.flowSurface) {
        const s = block.flowSurface;
        if (
          (s.variant !== undefined &&
            (s.variant !== "rule" ||
              s.paddingXMm !== 0 ||
              s.paddingYMm !== 0 ||
              s.outlineMm !== 0)) ||
          part.id !== "cv" ||
          block.role !== "heading" ||
          block.align !== "left" ||
          block.list ||
          (s.spacingOwner !== undefined &&
            !["previous-block", "origin"].includes(s.spacingOwner)) ||
          (s.spacingOwner !== undefined && block.beforeMm !== 0) ||
          (s.paintIndentMm !== undefined &&
            (part.layout.mode !== "sidebar" || s.variant !== "rule" ||
              !Number.isFinite(s.paintIndentMm) || s.paintIndentMm < 0 ||
              s.paintIndentMm > (block.indentMm ?? 0))) ||
          ![s.widthMm, s.rowWidthMm, s.heightMm, s.paddingXMm, s.paddingYMm, s.outlineMm].every(
            Number.isFinite,
          ) ||
          s.widthMm <= 2 * s.paddingXMm ||
          s.rowWidthMm < s.widthMm ||
          s.heightMm <= 2 * s.paddingYMm ||
          Math.min(s.paddingXMm, s.paddingYMm, s.outlineMm) < 0 ||
          s.outlineMm >= s.heightMm ||
          (s.radiusMm !== undefined &&
            (!Number.isFinite(s.radiusMm) || s.radiusMm < 0 || s.radiusMm > s.heightMm / 2)) ||
          [s.fillOpacity, s.outlineOpacity].some(
            (opacity) => opacity !== undefined && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1),
          ) ||
          (s.fillColor !== undefined && !/^[0-9A-F]{6}$/.test(s.fillColor)) ||
          !/^[0-9A-F]{6}$/.test(s.ink) ||
          part.page.margins.left + (block.indentMm ?? 0) < 0 ||
          block.runs.some(
            (r) =>
              (r.style.font !== "Arial" &&
                !(cabinInCv && s.variant === "rule" && r.style.font === "Cabin")) ||
              /[\r\n\t]/.test(r.text),
          )
        )
          throw Error("DOCX Next invalid flowing rubric surface");
        if (
          s.gradientFill &&
          (s.variant || s.outlineMm !== 0 || s.gradientFill.length !== 3 ||
            s.gradientFill[0].offsetPct !== 0 || s.gradientFill[1].offsetPct !== 62 ||
            s.gradientFill[2].offsetPct !== 100 ||
            s.gradientFill.some((stop) => !/^[0-9A-F]{6}$/.test(stop.color)))
        ) throw Error("DOCX Next invalid flowing rubric gradient");
        if (
          s.rule &&
          (![s.rule.gapMm, s.rule.heightMm, s.rule.opacity].every(Number.isFinite) ||
            s.rule.gapMm < 0 ||
            s.rule.heightMm <= 0 ||
            (s.rule.opticalOffsetMm !== undefined &&
              (!Number.isFinite(s.rule.opticalOffsetMm) ||
                Math.abs(s.rule.opticalOffsetMm) > (s.heightMm - s.rule.heightMm) / 2)) ||
            s.rule.opacity < 0 ||
            s.rule.opacity > 1 ||
            !/^[0-9A-F]{6}$/.test(s.rule.color))
        )
          throw Error("DOCX Next invalid flowing rubric rule");
      }
      if (
        block.kind === "paragraph" &&
        ((block.rightIndentMm !== undefined &&
          (!Number.isFinite(block.rightIndentMm) || block.rightIndentMm < 0)) ||
          (block.listIndentMm !== undefined &&
            (!block.list || !Number.isFinite(block.listIndentMm) || block.listIndentMm <= 0)))
      )
        throw Error(`DOCX Next invalid paragraph inset ${block.id}`);
      if (block.kind === "paragraph-frame") {
        if (
          block.wrapMode !== undefined &&
          (block.wrapMode !== "none" || block.surface !== undefined)
        )
          throw Error(`DOCX Next invalid native page frame wrap ${block.id}`);
        const inHeader = part.headerFrames?.includes(
          block as NonNullable<typeof part.headerFrames>[number],
        ) || part.footerFrames?.includes(block as NonNullable<typeof part.footerFrames>[number]);
        if (!part.blocks.includes(block) && !inHeader)
          throw new Error(`DOCX Next nested paragraph frame is unsupported ${block.id}`);
        if (
          ![block.xMm, block.yMm, block.widthMm].every(Number.isFinite) ||
          block.widthMm < (inHeader ? 0.2 : 10) ||
          block.xMm < 0 ||
          block.yMm < 0 ||
          block.xMm + block.widthMm > part.page.widthMm ||
          block.yMm >= part.page.heightMm ||
          !block.paragraphs.length ||
          block.paragraphs.some(
            (paragraph) =>
              paragraph.kind !== "paragraph" ||
              (paragraph.indentMm ?? 0) < 0 ||
              (paragraph.indentMm ?? 0) >= block.widthMm - (inHeader ? 0 : 10),
          )
        )
          throw new Error(`DOCX Next invalid paragraph frame ${block.id}`);
        if (block.surface) {
          const s = block.surface;
          if (
            ![s.heightMm, s.radiusMm, s.paddingXMm, s.paddingYMm].every(Number.isFinite) ||
            s.heightMm <= 0 ||
            Math.min(s.radiusMm, s.paddingXMm, s.paddingYMm) < 0 ||
            2 * s.radiusMm > Math.min(block.widthMm, s.heightMm) ||
            2 * s.paddingXMm >= block.widthMm ||
            2 * s.paddingYMm >= s.heightMm ||
            block.yMm + s.heightMm > part.page.heightMm ||
            (s.fillColor !== undefined && !/^[0-9A-F]{6}$/.test(s.fillColor)) ||
            (s.borderColor !== undefined && !/^[0-9A-F]{6}$/.test(s.borderColor)) ||
            (s.borderWidthMm !== undefined &&
              (!Number.isFinite(s.borderWidthMm) ||
                s.borderWidthMm < 0 ||
                s.borderWidthMm >= Math.min(block.widthMm, s.heightMm))) ||
            (!!s.borderWidthMm && !s.borderColor) ||
            (s.verticalAlign !== undefined && !["top", "center"].includes(s.verticalAlign)) ||
            (s.diagnosticShapeFormat !== undefined && s.diagnosticShapeFormat !== "legacy-vml") ||
            block.paragraphs.length !== 1 ||
            block.paragraphs.some(
              (p) =>
                p.beforeMm +
                  p.afterMm +
                  ((p.minimumLineHeightPt ??
                    Math.max(...p.runs.map((r) => r.style.sizePt)) * p.lineHeight) *
                    25.4) /
                    72 >
                s.heightMm - 2 * s.paddingYMm + 1e-7,
            ) ||
            block.paragraphs.some((p) => p.list || p.runs.some((r) => /[\r\n\t]/.test(r.text)))
          )
            throw Error(`DOCX Next invalid native text-shape surface ${block.id}`);
        }
      }
      if (block.kind === "parallel-flow")
        parallelFlowTable(block, part.page.widthMm - margins.left - margins.right);
      if (block.kind === "image-zone")
        imageZoneTable(block, part.page.widthMm - margins.left - margins.right);
      if (
        (block.kind === "table" || block.kind === "image" || block.kind === "image-zone") &&
        block.sourceLayout &&
        (!Object.values(block.sourceLayout).every(Number.isFinite) ||
          block.sourceLayout.widthMm <= 0 ||
          (block.sourceLayout.minimumHeightMm !== undefined &&
            block.sourceLayout.minimumHeightMm < 0))
      )
        throw new Error(`DOCX Next invalid element source geometry ${block.id}`);
      if (block.kind === "decorative-shape") {
        if(block.standaloneForeground!==undefined&&(block.standaloneForeground!==true||!block.id.startsWith(part.id+".element:custom-")))
          throw Error("DOCX Next invalid standalone foreground decoration "+block.id);
        validateDecoration(block);
        decorationPageGeometry(block, part.page);
      }
      if (block.kind === "paragraph") {
        if (
          block.listMarkerStyle &&
          (!block.list ||
            !/^[0-9A-F]{6}$/.test(block.listMarkerStyle.color) ||
            typeof block.listMarkerStyle.bold !== "boolean")
        )
          throw new Error(`DOCX Next invalid list marker style ${block.id}`);
        if (
          block.controlPlacement !== undefined &&
          block.controlPlacement !== "inline" &&
          (block.controlPlacement !== "field-runs" ||
            block.fieldControls !== true ||
            block.role !== "contact" ||
            (!part.header.includes(block) && !part.firstHeader?.includes(block)))
        )
          throw new Error(`DOCX Next invalid paragraph control placement ${block.id}`);
        block.runs.forEach((run) => fontDefinition(run.style.font, cabinInCv));
        if (
          ![block.beforeMm, block.afterMm, block.lineHeight].every(Number.isFinite) ||
          Math.min(block.beforeMm, block.afterMm) < 0 ||
          block.lineHeight <= 0 ||
          (block.fontLineHeightFactor !== undefined &&
            (!Number.isFinite(block.fontLineHeightFactor) ||
              block.fontLineHeightFactor < 1 ||
              block.fontLineHeightFactor > 2 ||
              block.minimumLineHeightPt !== undefined)) ||
          (block.minimumLineHeightPt !== undefined &&
            (!Number.isFinite(block.minimumLineHeightPt) || block.minimumLineHeightPt <= 0)) ||
          (block.exactLineHeightPt !== undefined &&
            (!Number.isFinite(block.exactLineHeightPt) || block.exactLineHeightPt <= 0)) ||
          (block.indentMm !== undefined &&
            (!Number.isFinite(block.indentMm) ||
              block.indentMm < -margins.left ||
              block.indentMm >= part.page.widthMm - margins.left - margins.right - 10))
        )
          throw new Error(`DOCX Next invalid paragraph geometry ${block.id}`);
        for (const run of block.runs) {
          if (
            (run.style.kerning !== undefined && typeof run.style.kerning !== "boolean") ||
            !Number.isFinite(run.style.sizePt) ||
            run.style.sizePt <= 0 ||
            !/^[0-9A-F]{6}$/.test(run.style.color) ||
            (run.style.backgroundColor !== undefined &&
              !/^[0-9A-F]{6}$/.test(run.style.backgroundColor)) ||
            (run.style.allCaps !== undefined && typeof run.style.allCaps !== "boolean") ||
            (run.style.baselineLiftHalfPt !== undefined &&
              (!Number.isInteger(run.style.baselineLiftHalfPt) || part.id !== "cv" ||
                block.exactLineHeightPt === undefined || (block.list && !(model.exportPart==="cv" && part.layout.mode==="classic" && validStockFollowup(block,model.templateId)) && !(model.exportPart==="cv" && part.layout.mode==="classic" && validRepeatedRailReading(block,model.templateId)) && !validAuthoredListTrack(block) && !(model.exportPart==="cv" && part.layout.mode==="classic" && validDenseContinuationRole(block,model.templateId)) && !(model.exportPart==="cv" && part.layout.mode==="classic" && validGalleryContinuationInk(block,model.templateId)) && !(model.exportPart === "cv" && part.layout.mode === "classic" && validNeonContinuationOptics(block, model.templateId)) && !(model.exportPart==="cv" && part.layout.mode==="classic" && validContinuationBodyInk(block)) && !(model.exportPart==="cv" && model.templateId==="ledger" && part.layout.mode==="classic" && validLedgerContinuationBullet(block))) || block.flowSurface ||
                !(
                  (model.exportPart==="cv" && (validMeasuredVerticalAnchor(part,block,run) || validProvedBirthContactCadence(part,block,run))) ||
                  validMeasuredBirthLabel(block,run,model.templateId) || validMeasuredStockName(block,model.templateId) || validAuthoredListTrack(block) || (model.exportPart==="cv" && model.templateId==="ledger" && part.layout.mode==="classic" && validLedgerContinuationBullet(block)) ||
                  (model.exportPart === "cv" && validSharedSingleLineLift(block)) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" &&
                    validMeasuredRailPhase(block, model.templateId)) ||
                  (model.exportPart === "cv" && model.templateId === "citrus" &&
                    (validCitrusPracticeReading(block) || validCitrusDateInk(block))) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" &&
                    validStockTwoPageNameInk(block, model.templateId ?? "")) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" &&
                    validJointStockNameWidth(block, model.templateId ?? "")) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" && validContinuationBodyInk(block)) ||
                  (part.layout.mode === "classic" && (validMeasuredTailOptics(block,"citrus") ||
                    model.exportPart === "cv" && validMeasuredTailOptics(block,model.templateId))) ||
                  (model.exportPart==="cv" && part.layout.mode==="classic" && validRepeatedRailReading(block,model.templateId)) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" &&
                    validPairedOpeningPracticeWidth(block, model.templateId)) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" && validOpeningPracticeInk(block)) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" &&
                    validSharedNearEdgeProseInk(block, model.templateId)) ||
                  (model.exportPart === "cv" && model.templateId === "sunrise" &&
                    part.layout.mode === "classic" && validSunriseNarrowTailInk(block)) ||
                  (model.exportPart==="cv" && part.layout.mode==="classic" && validDenseContinuationRole(block,model.templateId)) ||
                  (model.exportPart==="cv" && part.layout.mode==="classic" && validGalleryContinuationInk(block,model.templateId)) ||
                  (model.exportPart==="cv" && part.layout.mode==="classic" && validEdgeContinuationText(block,model.templateId)) ||
                  (model.exportPart==="cv" && part.layout.mode==="classic" && validStockFollowup(block,model.templateId)) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" && validOpeningRoleOptics(block, model.templateId)) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" && validNeonContinuationOptics(block, model.templateId)) ||
                  (model.exportPart === "cv" && model.templateId === "brief" && part.layout.mode === "classic" &&
                    validMeasuredBriefBirthPitch(block, run)) ||
                  (model.exportPart==="cv" && part.layout.mode==="classic" &&
                    validTwoPageOpeningGlyph(block,run,model.templateId ?? "")) ||
                  (model.exportPart==="cv" && model.templateId==="ledger" &&
                    part.layout.mode==="classic" && (validLedgerExtraText(block) || validMeasuredLedgerProjectType(block))) ||
                  (model.exportPart === "cv" && part.layout.mode==="classic" &&
                    validPairedContactInk(block, model.templateId)) ||
                  (model.exportPart === "cv" && model.templateId==="neon" &&
                    part.layout.mode==="sidebar" && part.layout.side==="right" && validNeonContactInk(block)) ||
                  (model.exportPart === "cv" && model.templateId==="brief" &&
                    part.layout.mode==="classic" && validMeasuredBriefContactBand(block)) ||
                  (model.exportPart === "cv" && model.templateId==="modern" &&
                    part.layout.mode==="classic" && validModernClassicMastheadInk(block)) ||
                  (model.exportPart === "cv" && block.stockPortraitPracticeInk !== undefined &&
                    /^cv\.entry\.erfahrung:[^.]+\.description$/.test(block.id) &&
                    block.role === "body" && block.align === "left" && block.runs.length === 1 &&
                    !block.fieldControls && !block.controlPlacement && !block.list &&
                    !run.style.bold && !run.style.italic && !run.style.underline && !run.style.allCaps &&
                    !run.style.backgroundColor && !/[\r\n\t]/.test(run.text) &&
                    (block.stockPortraitPracticeInk === "blockig" && model.templateId === "blockig" &&
                      part.layout.mode === "classic" && Math.round(block.exactLineHeightPt * 20) === 291 &&
                      Math.round(run.style.sizePt*2) === 24 && run.style.horizontalScalePct === 92 &&
                      Math.abs(run.style.trackingPt ?? 0) <= 0.1 && run.style.baselineLiftHalfPt === -2 ||
                     model.templateId === "serioes" && part.layout.mode === "sidebar" &&
                      part.layout.side === "right" && Math.round(block.exactLineHeightPt * 20) === 263 &&
                      Math.round(run.style.sizePt * 2) === 21 && !run.style.trackingPt &&
                      (run.style.horizontalScalePct ?? 0) >= 90 && (run.style.horizontalScalePct ?? 0) <= 92 &&
                      (block.stockPortraitPracticeInk === "right-opening" &&
                        run.style.horizontalScalePct === 91 && twips(block.rightIndentMm ?? 0) >= 300 &&
                        twips(block.rightIndentMm ?? 0) <= 410 && run.style.baselineLiftHalfPt === 2 ||
                       block.stockPortraitPracticeInk === "right-following" &&
                        twips(block.rightIndentMm ?? 0) <= 100 && run.style.baselineLiftHalfPt === 5))) ||
                  (model.exportPart === "cv" && part.layout.mode === "classic" &&
                    block.stockSinglePracticeInk === model.templateId &&
                    /^cv\.entry\.erfahrung:[^.]+\.description$/.test(block.id) &&
                    block.role === "body" && block.align === "left" && block.runs.length === 1 &&
                    !block.fieldControls && !block.controlPlacement && !block.list &&
                    !run.style.bold && !run.style.italic && !run.style.underline && !run.style.allCaps &&
                    !run.style.backgroundColor && !run.style.trackingPt && !/[\r\n\t]/.test(run.text) &&
                    (block.stockSinglePracticeInk === "ledger" &&
                      Math.round(block.exactLineHeightPt * 20) === 263 &&
                      (Math.round(run.style.sizePt * 2) === 20 &&
                       (run.style.horizontalScalePct ?? 0) >= 95 && (run.style.horizontalScalePct ?? 0) <= 97 &&
                       run.style.baselineLiftHalfPt === 2 ||
                       Math.round(run.style.sizePt * 2) === 19 &&
                       [97,100].includes(run.style.horizontalScalePct ?? 100) && run.style.baselineLiftHalfPt === 1) ||
                     block.stockSinglePracticeInk === "studio3" &&
                      Math.round(block.exactLineHeightPt * 20) === 263 && run.style.baselineLiftHalfPt === -1 &&
                      (Math.round(run.style.sizePt * 2) === 21 &&
                       (run.style.horizontalScalePct ?? 0) >= 93 && (run.style.horizontalScalePct ?? 0) <= 97 ||
                       Math.round(run.style.sizePt * 2) === 20 && run.style.horizontalScalePct === 90) ||
                     block.stockSinglePracticeInk === "neon" &&
                      Math.round(block.exactLineHeightPt * 20) === 231 &&
                      Math.round(run.style.sizePt * 2) === 17 &&
                      run.style.horizontalScalePct === undefined && run.style.baselineLiftHalfPt === 1)) ||
                  (model.exportPart === "cv" && block.firstPracticeInkPhase !== undefined &&
                    /^cv\.entry\.erfahrung:[^.]+\.description$/.test(block.id) &&
                    block.role === "body" && block.align === "left" && block.runs.length === 1 &&
                    !block.fieldControls && !block.controlPlacement && !block.list &&
                    Math.round(run.style.sizePt * 2) === 21 && !run.style.bold && !run.style.italic &&
                    !run.style.underline && !run.style.allCaps && !run.style.backgroundColor &&
                    !/[\r\n\t]/.test(run.text) &&
                    Math.abs(run.style.trackingPt ?? 0) <= 0.2 &&
                    (run.style.horizontalScalePct ?? 100) >= 90 &&
                    (run.style.horizontalScalePct ?? 100) <= 100 &&
                    (block.firstPracticeInkPhase === "left-two" && model.templateId === "modern" &&
                      part.layout.mode === "sidebar" && part.layout.side === "left" &&
                      [263,290].includes(Math.round(block.exactLineHeightPt * 20)) &&
                      run.style.baselineLiftHalfPt === 2 ||
                     block.firstPracticeInkPhase === "right-two" && model.templateId === "neon" &&
                      part.layout.mode === "sidebar" && part.layout.side === "right" &&
                      Math.round(block.exactLineHeightPt * 20) === 263 && run.style.baselineLiftHalfPt === 1 ||
                     block.firstPracticeInkPhase === "classic-four" && model.templateId === "studio3" &&
                      part.layout.mode === "classic" &&
                      Math.round(block.exactLineHeightPt * 20) === 263 && run.style.baselineLiftHalfPt === -2)) ||
                  part.layout.mode === "classic" && validStockContactRowOptics(block) ||
                  (model.exportPart === "cv" && model.templateId === "serioes" &&
                    part.layout.mode === "classic" && block.serioesContinuationLanguageLead === true &&
                    /^cv[.]entry[.]sprachen:[^.]+[.](name|level)$/.test(block.id) &&
                    block.role === "body" && block.align === "left" && block.runs.length === 1 &&
                    !block.fieldControls && !block.controlPlacement && !block.list && !block.flowSurface &&
                    twips(block.beforeMm) === 0 && twips(block.afterMm) === 34 &&
                    Math.round(block.exactLineHeightPt * 20) === (block.id.endsWith(".name") ? 249 : 252) &&
                    Math.round(run.style.sizePt * 2) === 21 && run.style.color === "111111" &&
                    Boolean(run.style.bold) === block.id.endsWith(".name") &&
                    !run.style.italic && !run.style.underline && !run.style.allCaps &&
                    !run.style.trackingPt && !run.style.horizontalScalePct && !run.style.backgroundColor &&
                    !/[\r\n\t]/.test(run.text) && run.style.baselineLiftHalfPt === 2) ||
                  part.layout.mode === "classic" && block.stockLanguageRowOptics === true &&
                  /^cv\.entry\.sprachen:.+\.(name|level)$/.test(block.id) &&
                  block.role === "body" && block.runs.length === 1 && block.align === "left" &&
                  block.exactLineHeightPt >= 11.5 && block.exactLineHeightPt <= 14.5 &&
                  !run.style.italic && !run.style.allCaps && !run.style.trackingPt &&
                  run.style.baselineLiftHalfPt >= 3 && run.style.baselineLiftHalfPt <= 5 ||
                  part.layout.mode === "classic" && block.stockSafeNameOptics === true && validReservedStockNameOptics(block) ||
                  part.layout.mode === "classic" &&
                  run.style.baselineLiftHalfPt >= 1 && run.style.baselineLiftHalfPt <= 6 &&
                  /^cv\.entry\.(schule|erfahrung):.+\.(date|title|place|description)$/.test(block.id) ||
                  part.layout.mode === "classic" && block.id === "cv.person.name" &&
                  block.role === "heading" && block.align === "left" &&
                  block.afterMm >= 1.7 && block.afterMm <= 2.6 &&
                  block.exactLineHeightPt >= 28.95 && block.exactLineHeightPt <= 30.15 &&
                  run.style.bold === true && !run.style.italic &&
                  run.style.sizePt >= 28.45 && run.style.sizePt <= 29.24 &&
                  run.style.baselineLiftHalfPt >= -6 && run.style.baselineLiftHalfPt <= -3 ||
                  part.layout.mode === "classic" && block.role === "body" && block.align === "left" &&
                  block.runs.length === 1 && block.exactLineHeightPt >= 10 && block.exactLineHeightPt <= 12.1 &&
                  Math.round(run.style.sizePt * 2) === 16 && !run.style.horizontalScalePct &&
                  !run.style.trackingPt && run.style.baselineLiftHalfPt >= -6 && run.style.baselineLiftHalfPt <= -2 &&
                  /^cv\.entry\.(schule|erfahrung):.+\.(date|title|place|description)$/.test(block.id) ||
                  part.layout.mode === "classic" && model.exportPart === "cv" &&
                  model.templateId === "studio3" && block.stockContinuationPracticeBodyOptics === true &&
                  /^cv\.entry\.erfahrung:[^.]+\.description$/.test(block.id) &&
                  block.role === "body" && block.align === "left" && block.runs.length === 1 &&
                  !block.fieldControls && !block.controlPlacement && !block.beforeMm &&
                  twips(block.afterMm) >= 18 && twips(block.afterMm) <= 64 &&
                  Math.round(block.exactLineHeightPt * 20) === 263 &&
                  Math.round(run.style.sizePt * 2) === 21 && !run.style.bold && !run.style.italic &&
                  !run.style.underline && !run.style.allCaps && !run.style.trackingPt &&
                  !run.style.backgroundColor && !/[\r\n\t]/.test(run.text) &&
                  Number.isInteger(run.style.horizontalScalePct) &&
                  (run.style.horizontalScalePct ?? 0) >= 90 && (run.style.horizontalScalePct ?? 0) <= 97 &&
                  run.style.baselineLiftHalfPt === -2 ||
                  part.layout.mode === "classic" && block.stockClassicNameOptics === true &&
                  block.id==="cv.person.name" && block.role==="heading" && block.align==="left" &&
                  block.runs.length===3 && !block.beforeMm &&
                  [580,640].includes(Math.round(block.exactLineHeightPt*20)) &&
                  [58,64].includes(Math.round(run.style.sizePt*2)) &&
                  run.style.bold && !run.style.italic && !run.style.allCaps &&
                  !run.style.horizontalScalePct && [-4,-6,-7].includes(run.style.baselineLiftHalfPt) ||
                  part.layout.mode === "classic" && block.reservedLedgerWrapSpans === true &&
                  block.role === "body" && block.align === "left" && block.runs.length === 3 &&
                  /^cv\.entry\.erfahrung:.+\.description$/.test(block.id) &&
                  twips(block.beforeMm) === 0 && twips(block.afterMm) === 31 &&
                  Math.round(block.exactLineHeightPt*20) === 221 &&
                  run.style.sizePt === 8.5 && run.style.baselineLiftHalfPt === -2 &&
                  !run.style.bold && !run.style.italic && !run.style.allCaps &&
                  Number.isInteger(run.style.horizontalScalePct) &&
                  (run.style.horizontalScalePct ?? 0) >= 90 && (run.style.horizontalScalePct ?? 0) <= 105 &&
                  Math.abs(run.style.trackingPt ?? 0) <= .2 && !/[\r\n\t]/.test(run.text) &&
                  Number.isFinite(block.rightIndentMm) && (block.rightIndentMm ?? 0) >= 0 &&
                  (block.rightIndentMm ?? 0) <= 2 ||
                  part.layout.mode === "sidebar" && block.role === "body" && block.align === "left" &&
                  block.runs.length === 1 && block.exactLineHeightPt >= 11.7 && block.exactLineHeightPt <= 14.1 &&
                  run.style.baselineLiftHalfPt >= 2 && run.style.baselineLiftHalfPt <= 6 &&
                  /^cv\.entry\.erfahrung:.+\.(date|title|place)$/.test(block.id) ||
                  part.layout.mode === "sidebar" && part.layout.side === "right" &&
                  model.exportPart === "cv" && model.templateId === "modern" &&
                  block.stableRightPortraitTwoLineBody === true &&
                  /^cv\.entry\.erfahrung:[^.]+\.description$/.test(block.id) &&
                  block.role === "body" && block.align === "left" && block.runs.length === 1 &&
                  !block.fieldControls && !block.controlPlacement &&
                  Math.round(block.exactLineHeightPt * 20) === 263 &&
                  twips(block.rightIndentMm ?? 0) <= 112 &&
                  Math.round(run.style.sizePt * 2) === 21 && !run.style.bold && !run.style.italic &&
                  !run.style.underline && !run.style.allCaps && !run.style.trackingPt &&
                  !/[\r\n\t]/.test(run.text) &&
                  (run.style.horizontalScalePct ?? 100) >= 90 && (run.style.horizontalScalePct ?? 100) <= 92 &&
                  [2,4].includes(run.style.baselineLiftHalfPt) && part.blocks.some(b => b.kind === "image" &&
                    b.id === "cv.person.photo" && b.nativeOwner === "page-picture" && b.placement === "free" &&
                    b.wrapMode === "none" && (b.xMm ?? 0) > part.page.widthMm / 2) ||
                  part.layout.mode === "sidebar" && part.layout.side === "right" &&
                  block.stockRightPortraitProseBaseline === true && !block.list &&
                  /^cv\.entry\.erfahrung:[^.]+\.description$/.test(block.id) &&
                  block.role === "body" && block.align === "left" && block.runs.length === 1 &&
                  !block.fieldControls && !block.controlPlacement &&
                  Math.round(block.exactLineHeightPt * 20) === 263 &&
                  twips(block.rightIndentMm ?? 0) <= 100 &&
                  Math.round(run.style.sizePt * 2) === 21 && !run.style.bold && !run.style.italic &&
                  !run.style.allCaps && !run.style.trackingPt && !/[\r\n\t]/.test(run.text) &&
                  (run.style.horizontalScalePct ?? 100) >= 90 && (run.style.horizontalScalePct ?? 100) <= 92 &&
                  run.style.baselineLiftHalfPt === 3 && part.blocks.some(b => b.kind === "image" &&
                    b.id === "cv.person.photo" && b.nativeOwner === "page-picture" && b.placement === "free" &&
                    b.wrapMode === "none" && (b.xMm ?? 0) > part.page.widthMm / 2) ||
                  part.layout.mode === "sidebar" && block.id === "cv.person.name" &&
                  block.afterMm >= 4 && run.style.baselineLiftHalfPt >= -6 &&
                  run.style.baselineLiftHalfPt <= -3))) ||
            (run.style.trackingPt !== undefined &&
              (!Number.isFinite(run.style.trackingPt) ||
                Math.abs(run.style.trackingPt) > run.style.sizePt))
          )
            throw new Error(`DOCX Next invalid typography ${run.id}`);
        }
      }
      if (
        block.kind === "section" &&
        block.contentIndentMm !== undefined &&
        (!Number.isFinite(block.contentIndentMm) ||
          block.contentIndentMm < 0 ||
          block.contentIndentMm >= part.page.widthMm - margins.left - margins.right - 10)
      )
        throw new Error(`DOCX Next invalid section indentation ${block.id}`);
      if (
        block.kind === "rule" &&
        (!/^[0-9A-F]{6}$/.test(block.color) ||
          ![block.lengthMm, block.afterMm].every(Number.isFinite) ||
          block.lengthMm <= 0 ||
          block.afterMm < 0 ||
          (block.strokeWidthMm !== undefined &&
            (!Number.isFinite(block.strokeWidthMm) ||
              Math.round(((block.strokeWidthMm * 72) / 25.4) * 8) < 2 ||
              Math.round(((block.strokeWidthMm * 72) / 25.4) * 8) > 96)) ||
          (block.indentMm !== undefined &&
            (!Number.isFinite(block.indentMm) || Math.abs(block.indentMm) > part.page.widthMm)))
      )
        throw new Error(`DOCX Next invalid rule geometry ${block.id}`);
      if (
        block.kind === "image" &&
        block.align !== undefined &&
        !["left", "center", "right", "justify"].includes(block.align)
      )
        throw new Error(`DOCX Next invalid image alignment ${block.id}`);
      if (
        block.kind === "image" &&
        block.opacity !== undefined &&
        (!Number.isFinite(block.opacity) || block.opacity < 0 || block.opacity > 1)
      )
        throw new Error(`DOCX Next invalid image opacity ${block.id}`);
      if (block.kind === "image" && block.opacity !== undefined && block.opacity !== 1)
        throw new Error(`DOCX Next unsupported image opacity ${block.id}`);
      if(block.kind==="image"&&block.standaloneBehindText!==undefined&&(block.standaloneBehindText!==true||!block.id.startsWith(part.id+".element:custom-")||block.placement!=="free"||block.coordinateOrigin!=="page"||block.wrapMode!=="none"))
        throw Error("DOCX Next invalid standalone background picture "+block.id);
      if (block.kind === "image" && !block.source.trim())
        throw new Error(`DOCX Next missing image source ${block.id}`);
      if (
        block.kind === "image" &&
        block.standaloneFreeOverlay !== undefined &&
        (block.standaloneFreeOverlay !== true || part.id !== "cv" || part.layout.mode !== "sidebar" ||
          block.id !== "cv.person.photo" || block.placement !== "free" || block.coordinateOrigin !== "page" ||
          block.nativeOwner !== "page-picture" || !block.sourceLayout || !block.frame ||
          block.standalonePageAnchor !== true || block.measuredPageAnchor !== true ||
          block.verticalOrigin !== "margin" || block.wrapMode !== "none" || block.gapMm !== 0 ||
          block.xMm < (block.frame?.borderWidthMm ?? 0) - .01 || block.yMm < (block.frame?.borderWidthMm ?? 0) - .01 ||
          block.xMm + block.widthMm + (block.frame?.borderWidthMm ?? 0) > part.page.widthMm + .01 ||
          block.yMm + block.widthMm * (block.frame?.heightRatio ?? 1) + (block.frame?.borderWidthMm ?? 0) > part.page.heightMm + .01)
      )
        throw Error(`DOCX Next invalid Standalone free photo overlay ${block.id}`);
      if (
        block.kind === "image" &&
        block.nativeOwner !== undefined &&
        (!["page-frame", "page-picture"].includes(block.nativeOwner) ||
          part.id !== "cv" ||
          part.layout.mode !== "sidebar" ||
          block.placement !== "free" ||
          block.coordinateOrigin !== "page" ||
          !block.sourceLayout ||
          !block.frame)
      )
        throw Error(`DOCX Next invalid page picture ownership ${block.id}`);
      if (
        block.kind === "image" &&
        block.nativeOwner === "page-picture" &&
        (!part.blocks.includes(block) ||
          block.gapMm !== 0 ||
          (block.wrapMode !== undefined &&
            (block.wrapMode !== "none" ||
              block.id !== "cv.person.photo" ||
              (block.verticalOrigin !== "margin" &&
                (part.layout.side !== "right" || block.xMm < part.page.widthMm / 2)))))
      )
        throw Error(`DOCX Next ordinary picture must be outside cells and controls ${block.id}`);
      if (
        block.kind === "image" &&
        block.verticalOrigin !== undefined &&
        (block.nativeOwner !== "page-picture" ||
          (block.verticalOrigin === "margin"
            ? !block.measuredPageAnchor || (!block.standaloneFreeOverlay && block.yMm < part.page.margins.top)
            : block.verticalOrigin !== "paragraph" || block.yMm !== 0))
      )
        throw Error(`DOCX Next invalid ordinary picture vertical anchor ${block.id}`);
      if (
        block.kind === "image" &&
        block.measuredPageAnchor !== undefined &&
        (block.measuredPageAnchor !== true ||
          block.nativeOwner !== "page-picture" ||
          block.wrapMode !== "none" ||
          (block.verticalOrigin !== undefined && block.verticalOrigin !== "margin") ||
          block.xMm + block.widthMm > part.page.widthMm ||
          block.yMm + block.widthMm * (block.frame?.heightRatio ?? 1) > part.page.heightMm)
      )
        throw Error(`DOCX Next invalid measured page picture anchor ${block.id}`);
      if (
        block.kind === "image" &&
        block.standalonePageAnchor !== undefined &&
        (block.standalonePageAnchor !== true ||
          block.id !== "cv.person.photo" ||
          (!block.standaloneFreeOverlay && part.layout.side !== "left") ||
          block.measuredPageAnchor !== true ||
          block.verticalOrigin !== "margin" ||
          block.wrapMode !== "none")
      )
        throw Error(`DOCX Next invalid standalone page picture anchor ${block.id}`);
      if (
        block.kind === "image" &&
        block.wrapMode !== undefined &&
        (block.wrapMode !== "none" ||
          block.placement !== "free" ||
          block.coordinateOrigin !== "page" ||
          block.gapMm !== 0)
      )
        throw new Error(`DOCX Next invalid authored page picture wrap ${block.id}`);

      if (
        block.kind === "image" &&
        (![block.widthMm, block.maxHeightMm, block.xMm, block.yMm, block.gapMm].every(
          Number.isFinite,
        ) ||
          block.widthMm <= 0 ||
          (block.rightInsetMm !== undefined &&
            (block.placement !== "right" ||
              !Number.isFinite(block.rightInsetMm) ||
              block.rightInsetMm < 0 ||
              block.rightInsetMm + block.widthMm >
                part.page.widthMm - part.page.margins.left - part.page.margins.right)) ||
          (block.leftInsetMm !== undefined &&
            (block.placement !== "left" ||
              !Number.isFinite(block.leftInsetMm) ||
              block.leftInsetMm < 0 ||
              block.leftInsetMm + block.widthMm >
                part.page.widthMm - part.page.margins.left - part.page.margins.right)) ||
          (block.letterWrapTopMm !== undefined &&
            (part.id !== "letter" || !block.id.startsWith("letter.image:") ||
              !["left","right"].includes(block.placement) ||
              !Number.isFinite(block.letterWrapTopMm) || block.letterWrapTopMm < 0 ||
              block.letterWrapTopMm > 150)) ||
          (block.verticalWrapGapMm !== undefined &&
            (part.id !== "cv" ||
              block.id !== "cv.person.photo" ||
              !["left", "right"].includes(block.placement) ||
              !Number.isFinite(block.verticalWrapGapMm) ||
              block.verticalWrapGapMm < 0 ||
              block.verticalWrapGapMm > block.gapMm)) ||
          (block.contentYOffsetMm !== undefined &&
            (!["left", "right"].includes(block.placement) ||
              !Number.isFinite(block.contentYOffsetMm) ||
              block.contentYOffsetMm < 0 || block.contentYOffsetMm > 30)) ||
          block.maxHeightMm <= 0)
      )
        throw new Error(`DOCX Next invalid image geometry ${block.id}`);
      if (
        block.kind === "table" &&
        block.compactReadingBoundaries !== undefined &&
        ((block.compactReadingBoundaries !== "one-twip" &&
          (block.compactReadingBoundaries !== "half-point" || !block.id.endsWith(".dateRail"))) ||
          part.id !== "cv" ||
          part.layout.mode !== "classic" ||
          block.position ||
          (!/^cv\.entry\..+\.(dateRail|languageRow)$/.test(block.id) &&
            !(block.compactReadingBoundaries==="one-twip" && /^cv\.section\..+\.half-page-table\.\d+$/.test(block.id) &&
              block.widths.length===3 && block.columnWidthsMm?.length===3 &&
              block.columnWidthsMm[0]===null && block.columnWidthsMm[1]===6 && block.columnWidthsMm[2]===null &&
              block.rows.length===1 && block.rows[0].cells[1].length===0 &&
              [0,2].every(i=>block.rows[0].cells[i].every(c=>c.kind==="section"&&c.width==="full")))))
      )
        throw Error("DOCX Next invalid compact CV table boundaries");
      if (
        block.kind === "table" &&
        (!block.widths.length ||
          block.widths.some((width) => !Number.isFinite(width) || width <= 0) ||
          (block.columnWidthsMm &&
            (block.columnWidthsMm.length !== block.widths.length ||
              block.columnWidthsMm.some(
                (width) => width !== null && (!Number.isFinite(width) || width <= 0),
              ))) ||
          block.rows.some((row) => row.cells.length !== block.widths.length))
      )
        throw new Error(`DOCX Next invalid table geometry ${block.id}`);
      if (block.kind === "table") {
        if (
          block.rows.some(
            (row) =>
              row.spanContactColumns !== undefined &&
              (row.spanContactColumns !== true ||
                part.id !== "cv" ||
                block.id !== "cv.person.contact" ||
                block.position ||
                block.widths.length !== 2 ||
                row.cells[0]?.length !== 1 ||
                row.cells[0][0].kind !== "paragraph" ||
                row.cells[1]?.length ||
                row.cellDecorations ||
                row.cellRowSpans ||
                block.rows.some((other) => other.cellRowSpans)),
          )
        )
          throw Error("DOCX Next invalid full-width contact row");
        if (
          block.firstCellStartParagraph !== undefined &&
          (block.firstCellStartParagraph !== "one-twip" ||
            block.bodyBoundary !== undefined ||
            block.position !== undefined ||
            !block.rows[0]?.cells[0]?.length)
        )
          throw Error(`DOCX Next invalid first cell start paragraph ${block.id}`);
        if (
          block.rows.some(
            (row) =>
              row.minimumHeightMm !== undefined &&
              (!Number.isFinite(row.minimumHeightMm) ||
                row.minimumHeightMm <= 0 ||
                Math.round((row.minimumHeightMm * 1440) / 25.4) < 1 ||
                row.minimumHeightMm > part.page.heightMm - margins.top - margins.bottom),
          )
        )
          throw Error(`DOCX Next invalid table row minimum height ${block.id}`);
        if (
          block.bodyBoundaryLeadByCellMm !== undefined &&
          (block.bodyBoundary !== "section-start" ||
            block.bodyBoundaryLeadMm !== undefined ||
            block.bodyBoundaryLeadByCellMm.length !== block.widths.length ||
            block.bodyBoundaryLeadByCellMm.some(
              (n) =>
                !Number.isFinite(n) ||
                n < 0 ||
                n > part.page.heightMm - margins.top - margins.bottom - 30,
            ))
        )
          throw Error(`DOCX Next invalid cell body boundary lead ${block.id}`);
        if (
          block.afterMm !== undefined &&
          (!Number.isFinite(block.afterMm) ||
            block.afterMm < 0 ||
            block.afterMm > part.page.heightMm ||
            block.position)
        )
          throw Error("DOCX Next invalid table after-spacing");
        if (
          block.columnRounding !== undefined &&
          (block.columnRounding !== "cumulative" ||
            !["paragraph", "section-start"].includes(block.bodyBoundary ?? ""))
        )
          throw new Error(`DOCX Next invalid table column rounding ${block.id}`);
        if (
          block.bodyBoundaryLeadMm !== undefined &&
          (!Number.isFinite(block.bodyBoundaryLeadMm) ||
            block.bodyBoundaryLeadMm < 0 ||
            block.bodyBoundaryLeadMm > part.page.heightMm - margins.top - margins.bottom - 30 ||
            !["paragraph", "section-start"].includes(block.bodyBoundary ?? "") ||
            (block.bodyBoundary === "paragraph" && block.bodyBoundaryKeepNext !== true))
        )
          throw new Error(`DOCX Next invalid table body boundary lead ${block.id}`);
        if (
          block.bodyBoundaryKeepNext !== undefined &&
          (typeof block.bodyBoundaryKeepNext !== "boolean" ||
            (block.bodyBoundary !== "paragraph" &&
              !(block.bodyBoundary === "section-start" && block.bodyBoundaryKeepNext === false)))
        )
          throw new Error(`DOCX Next invalid table body boundary attachment ${block.id}`);
        if (
          block.bodyBoundary !== undefined &&
          (!["paragraph", "section-start"].includes(block.bodyBoundary) ||
            block.position !== undefined ||
            !part.blocks.includes(block))
        )
          throw new Error(`DOCX Next invalid table body boundary ${block.id}`);
        if (
          block.bodyBoundary === "section-start" &&
          (part.id !== "cv" ||
            part.blocks.find(
              (candidate) =>
                candidate.kind !== "decorative-shape" &&
                // Page-anchored standalone CV rubrics own a separate
                // paragraph boundary, not the opening flowing body.
                !(part.layout.mode==="sidebar"&&candidate.kind==="table"&&candidate.id.startsWith("cv.positioned.")&&candidate.position?.leadingBoundary==="paragraph") &&
                !(candidate.kind === "image" && (candidate.nativeOwner !== undefined||
                  candidate.id.startsWith("cv.element:custom-")&&candidate.placement==="free"&&candidate.coordinateOrigin==="page"&&candidate.wrapMode==="none")) &&
                !(candidate.kind==="paragraph-frame"&&(candidate.id.startsWith("cv.element:custom-")||part.layout.mode==="sidebar"&&candidate.id.startsWith("cv.positioned."))&&candidate.wrapMode==="none"),
            ) !== block)
        )
          throw new Error(`DOCX Next section-start table must open the CV ${block.id}`);
        if (
          block.identityCarrier !== undefined &&
          (block.identityCarrier !== "cell-ending" || !block.rows.length)
        )
          throw new Error(`DOCX Next invalid table identity carrier ${block.id}`);
        if (block.position) {
          if (
            block.position.leadingBoundary !== undefined &&
            block.position.leadingBoundary !== "paragraph"
          )
            throw new Error(`DOCX Next invalid floating leading boundary ${block.id}`);
          if (block.position.nextFloatingTableId !== undefined) {
            const index = part.blocks.indexOf(block);
            const following = part.blocks[index + 1];
            if (
              block.position.anchorParagraphId !== undefined ||
              typeof block.position.nextFloatingTableId !== "string" ||
              !block.position.nextFloatingTableId ||
              index < 0 ||
              following?.kind !== "table" ||
              !following.position ||
              following.position.leadingBoundary !== undefined ||
              following.id !== block.position.nextFloatingTableId
            )
              throw new Error(`DOCX Next invalid adjacent floating owner ${block.id}`);
          }
          if (block.position.anchorParagraphId !== undefined) {
            const index = part.blocks.indexOf(block);
            const following = part.blocks[index + 1];
            if (
              typeof block.position.anchorParagraphId !== "string" ||
              !block.position.anchorParagraphId ||
              index < 0 ||
              following?.kind !== "paragraph" ||
              following.id !== block.position.anchorParagraphId
            )
              throw new Error(`DOCX Next invalid floating paragraph anchor ${block.id}`);
          }
          if (!part.blocks.includes(block))
            throw new Error(`DOCX Next nested positioned table is unsupported ${block.id}`);
          if (
            block.widthMm === undefined ||
            (block.indentMm ?? 0) !== 0 ||
            ![block.position.xMm, block.position.yMm].every(Number.isFinite) ||
            block.position.xMm < 0 ||
            block.position.yMm < 0 ||
            block.position.xMm + block.widthMm > part.page.widthMm ||
            block.position.yMm >= part.page.heightMm
          )
            throw new Error(`DOCX Next invalid positioned table ${block.id}`);
        }
        planCellRowSpans(block);
        for (const row of block.rows) {
          if (
            row.cellEndKeepNext !== undefined &&
            (!Array.isArray(row.cellEndKeepNext) ||
              row.cellEndKeepNext.length !== row.cells.length ||
              Array.from(row.cellEndKeepNext).some(
                (flag) => flag !== null && typeof flag !== "boolean",
              ))
          )
            throw new Error(`DOCX Next invalid cell-ending attachment ${block.id}`);
          if (row.cellDecorations && row.cellDecorations.length !== row.cells.length)
            throw new Error(`DOCX Next invalid cell decoration count ${block.id}`);
          row.cellDecorations?.forEach((paint) => {
            if (paint) validateCellDecoration(paint, block.id);
          });
        }
        const box = block.decoration;
        if (
          (block.widthMm !== undefined &&
            (!Number.isFinite(block.widthMm) || block.widthMm < 10)) ||
          (block.indentMm !== undefined &&
            (!Number.isFinite(block.indentMm) ||
              block.indentMm < (block.bodyBoundary === "paragraph" ? -margins.left : 0))) ||
          (box &&
            (!/^[0-9A-F]{6}$/.test(box.fillColor ?? "FFFFFF") ||
              !/^[0-9A-F]{6}$/.test(box.borderColor) ||
              ![box.borderWidthMm, box.paddingXMm, box.paddingYMm].every(Number.isFinite) ||
              Math.min(box.borderWidthMm, box.paddingXMm, box.paddingYMm) < 0 ||
              box.borderWidthMm > 6 ||
              (box.borderSides &&
                (new Set(box.borderSides).size !== box.borderSides.length ||
                  box.borderSides.some(
                    (side) => !["top", "left", "bottom", "right"].includes(side),
                  ))) ||
              box.paddingXMm * 2 >=
                (block.widthMm ?? part.page.widthMm - margins.left - margins.right)))
        )
          throw new Error(`DOCX Next invalid flow box ${block.id}`);
      }
      if (
        block.kind === "column-flow" &&
        (![2, 3].includes(block.count) ||
          !Number.isFinite(block.gapMm) ||
          block.gapMm < 0 ||
          (part.page.widthMm - margins.left - margins.right - (block.count - 1) * block.gapMm) /
            block.count <
            20)
      )
        throw new Error(`DOCX Next invalid column geometry ${block.id}`);
    }
  }
}
