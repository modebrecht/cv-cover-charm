import type { DocBlock, DocumentPart } from "./model";
import { walkBlocks } from "./model";

export type PlannedSection = {
  id: string;
  blocks: DocBlock[];
  columns: { count: 1 | 2 | 3; gapMm: number };
  breakBefore: "nextPage" | "continuous";
  logicalStart: boolean;
  continuationMargin?: { leftMm: number; rightMm: number; topMm?: number; bottomMm?: number };
  compactSectionEnd?: true;
  continuationLead?: true;
  finalFooter?: true;
};
/** Physical Word sections preserve logical dossier parts and native column flow. */
export function planPartSections(part: DocumentPart): PlannedSection[] {
  const seams=part.blocks.flatMap((b,index)=>b.kind==="page-break"&&b.continuationMargin ? [{b,index}] : []);
  if(part.footerPageScoped){
    if(part.id!=="letter"||!seams.length||seams.some(({b,index})=>
      !b.id.startsWith("letter.role.footer.page.")||!b.pageBreakBefore||index<1||index>=part.blocks.length-1||
      ![b.continuationMargin!.leftMm,b.continuationMargin!.rightMm,b.continuationMargin!.topMm,b.continuationMargin!.bottomMm].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=120))||
      walkBlocks(part.blocks).some(b=>b.kind==="column-flow")||walkBlocks(part.blocks).filter(b=>b.kind==="page-break").length!==seams.length)
      throw Error("DOCX Next invalid final-page footer section.");
    return Array.from({length:seams.length+1},(_,i):PlannedSection=>({
      id:part.id+".footer-flow:"+i,
      blocks:part.blocks.slice(i?seams[i-1].index+1:0,i<seams.length?seams[i].index:part.blocks.length),
      columns:{count:1,gapMm:0},logicalStart:i===0,breakBefore:"nextPage",
      ...(i?{continuationMargin:seams[i-1].b.continuationMargin,continuationLead:true}:{}),
      ...(i<seams.length?{compactSectionEnd:true}:{finalFooter:true}),
    }));
  }
  if(seams.length&&seams.every(({b})=>/^(?:cv\.margin\.page\.|cv\.sidebar\.margin\.page\.|letter\.margin\.page\.)/.test(b.id))){
    const kind=part.id==="letter"?"letter.margin.page.":part.layout.mode==="sidebar"?"cv.sidebar.margin.page.":"cv.margin.page.";
    if(part.id==="cover"||seams.some(({b,index},i)=>!b.id.startsWith(kind)||!b.pageBreakBefore||index<1||index>=part.blocks.length-1||
      (i>0&&index<=seams[i-1].index+1)||![b.continuationMargin!.leftMm,b.continuationMargin!.rightMm,b.continuationMargin!.topMm,b.continuationMargin!.bottomMm].every(n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=160)||
      b.continuationMargin!.leftMm+b.continuationMargin!.rightMm>part.page.widthMm-30)||
      walkBlocks(part.blocks).some(b=>b.kind==="column-flow")||walkBlocks(part.blocks).filter(b=>b.kind==="page-break").length!==seams.length)
      throw Error("DOCX Next invalid measured page-margin sections.");
    return Array.from({length:seams.length+1},(_,i):PlannedSection=>({id:part.id+".margin-flow:"+i,blocks:part.blocks.slice(i?seams[i-1].index+1:0,i<seams.length?seams[i].index:part.blocks.length),columns:{count:1,gapMm:0},logicalStart:i===0,breakBefore:"nextPage",
      ...(i?{continuationMargin:seams[i-1].b.continuationMargin,continuationLead:true}:{}),...(i<seams.length?{compactSectionEnd:true}:{})}));
  }
  if(seams.length) {
    const [{b,index}]=seams;
    const margin=b.continuationMargin!;
    const letterSeam=part.id==="letter"&&b.id==="letter.role.page.2";
    if((!letterSeam&&(part.id!=="cv" || part.layout.mode!=="classic" || !["cv.classic.page.2","cv.explicit.page.2","cv.measured.chrome.page.2"].includes(b.id))) || !b.pageBreakBefore ||
        seams.length!==1 || index<1 ||
        index>=part.blocks.length-1 || ![margin.leftMm,margin.rightMm].every(Number.isFinite) ||
        Math.min(margin.leftMm,margin.rightMm)<15 ||
        (b.id==="cv.classic.page.2" && Math.abs(margin.leftMm+margin.rightMm-part.page.margins.left-part.page.margins.right)>.03) ||
        margin.leftMm+margin.rightMm>part.page.widthMm-40 ||
        [margin.topMm,margin.bottomMm].some(v=>v!==undefined&&(!Number.isFinite(v)||v<0||v>120)) ||
        walkBlocks(part.blocks).some(c=>c.kind==="column-flow") ||
        (!letterSeam&&walkBlocks(part.blocks).filter(c=>c.kind==="page-break").length!==1))
      throw new Error("DOCX Next invalid measured continuation margin.");
    return [{
      id:part.id+".flow:0",blocks:part.blocks.slice(0,index),
      columns:{count:1,gapMm:0},logicalStart:true,breakBefore:"nextPage",compactSectionEnd:true,
    },{
      id:part.id+".flow:1",blocks:part.blocks.slice(index+1),
      columns:{count:1,gapMm:0},logicalStart:false,breakBefore:"nextPage",continuationMargin:margin,continuationLead:true,
    }];
  }
  const result: PlannedSection[] = [];
  let normal: DocBlock[] = [];
  const add = (blocks: DocBlock[], count: 1 | 2 | 3, gapMm = 0) => {
    result.push({
      id: `${part.id}.flow:${result.length}`,
      blocks,
      columns: { count, gapMm },
      breakBefore: result.length ? "continuous" : "nextPage",
      logicalStart: !result.length,
    });
  };
  const flush = () => {
    if (normal.length) add(normal, 1);
    normal = [];
  };
  const visit = (block: DocBlock) => {
    if (block.kind === "group" && !block.startPage) {
      block.blocks.forEach(visit);
      return;
    }
    if (block.kind === "column-flow") {
      if (walkBlocks(block.blocks).some((child) => child.kind === "column-flow"))
        throw new Error(`Nested column flow is unsupported: ${block.id}`);
      flush();
      add(block.blocks, block.count, block.gapMm);
    } else {
      if (walkBlocks([block]).some((child) => child.kind === "column-flow"))
        throw new Error(
          `Column flow must be in document flow, outside tables/entries: ${block.id}`,
        );
      normal.push(block);
    }
  };
  part.blocks.forEach(visit);
  flush();
  if (!result.length) add([], 1);
  return result;
}
