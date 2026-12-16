type PixelReader=(x:number,y:number)=>ArrayLike<number>;
type StudioSignal={left:number;top:number;width:number;height:number};

/** Witness only the stock grey signal at the top right, on its real sheet.
 * Custom artwork and the Studio two-column surface are not enrolled. */
export function witnessStudioTwoSignal(page:HTMLElement):StudioSignal|undefined {
  if (!page.closest('[data-cv-template="studio2"][data-dossier-document="cv"][data-cv-layout="classic"]') ||
      page.getAttribute("data-cv-page")!=="0" || page.querySelector('[data-cv-elements] > *')) return;
  const doc=page.ownerDocument.defaultView;
  const root=page.querySelector<HTMLElement>('[data-cv-background="motif"] > [data-dossier-sheet-background="studio2"]');
  const motif=root?.querySelector<HTMLElement>(':scope > [data-dossier-sheet-motif="true"]:first-child');
  const panel=motif?.firstElementChild as HTMLElement|undefined;
  const chrome=page.querySelector('[data-dossier-chrome="cv"][data-dossier-header-custom-surface="false"][data-dossier-footer-custom-surface="false"]');
  if(!doc||!root||!motif||!panel||!chrome)return;
  const s=doc.getComputedStyle(panel);
  if(doc.getComputedStyle(root).backgroundColor!=="rgb(255, 255, 255)" ||
    doc.getComputedStyle(motif).opacity!=="0.25" || s.opacity!=="1" ||
    s.visibility!=="visible" || s.backgroundColor!=="rgb(17, 17, 17)" ||
    s.backgroundImage!=="linear-gradient(108deg, rgba(255, 255, 255, 0.16), rgba(0, 0, 0, 0) 66%)") return;
  const box=page.getBoundingClientRect(), b=panel.getBoundingClientRect();
  if(!(box.width>0 && box.height>0))return;
  const signal={left:(b.left-box.left)/box.width,top:(b.top-box.top)/box.height,
    width:b.width/box.width,height:b.height/box.height};
  if(Math.abs(signal.left-58/210)>.004 || Math.abs(signal.top)>.004 ||
     Math.abs(signal.left+signal.width-1)>.005 || Math.abs(signal.height-34/297)>.004) return;
  return signal;
}

/** Combined witness: a neutral dark mirror at the left AND paper replacing
 * the grey panel at the right. A partial wash, text or one unusual pixel
 * never turns a normal PDF into a retry. */
export function lostStudioTwoSignal(signal:StudioSignal|undefined,pixel:PixelReader):boolean {
  if(!signal || !Object.values(signal).every(Number.isFinite) ||
    Math.abs(signal.left-58/210)>.004 || Math.abs(signal.top)>.004 ||
    Math.abs(signal.left+signal.width-1)>.005 || Math.abs(signal.height-34/297)>.004) return false;
  const identical=(rgb:ArrayLike<number>,low:number,high:number)=>{
    const channels=[rgb[0],rgb[1],rgb[2]];
    return rgb.length>=4 && rgb[3]>=250 && channels.every(v=>Number.isFinite(v)&&v>=low&&v<=high) &&
        Math.max(...channels)-Math.min(...channels)<=4;
  };
  try {
    for(const row of [.15,.49,.67]) {
      const y=signal.top+signal.height*row;
      for(const x of [.06,.135,.221]) if(!identical(pixel(x,y),20,65))return false;
      for(const x of [.45,.6,.85]) if(!identical(pixel(x,y),247,255))return false;
    }
    return true;
  } catch{return false;}
}
