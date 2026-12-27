/** Framework-free editing surface for Main's canonical letter markup.
 * A selected range survives toolbar focus and every emitted value passes the
 * existing whitelist. Never import active clipboard markup. */
const blocks=editor=>[...editor.children].filter(el=>["DIV","P"].includes(el.tagName));
const columnsOf=block=>Number(block?.dataset.columns)||1;
const alignOf=block=>columnsOf(block)>1||block?.dataset.align==="left"?"left":"justify";
const listOf=block=>["bullet","dash","plus","dot"].includes(block?.dataset.list)?block.dataset.list:"none";
const topChild=(editor,node)=>{
  if(!node||node===editor)return null;
  let current=node;
  while(current?.parentNode&&current.parentNode!==editor)current=current.parentNode;
  return current?.parentNode===editor&&current.nodeType===Node.ELEMENT_NODE?current:null;
};
function pathTo(root,node){
  const path=[];let current=node;
  while(current&&current!==root){const parent=current.parentNode;if(!parent)return null;path.unshift([...parent.childNodes].indexOf(current));current=parent;}
  return current===root?path:null;
}
function bookmark(editor,range){
  if(!range)return null;
  const start=pathTo(editor,range.startContainer),end=pathTo(editor,range.endContainer);
  return start&&end?{start,end,so:range.startOffset,eo:range.endOffset}:null;
}
function fromBookmark(editor,mark){
  if(!mark)return null;
  const at=path=>path.reduce((node,index)=>node?.childNodes[index],editor);
  const a=at(mark.start),b=at(mark.end);if(!a||!b)return null;
  const max=node=>node.nodeType===Node.TEXT_NODE?node.length:node.childNodes.length;
  try{const r=document.createRange();r.setStart(a,Math.min(mark.so,max(a)));r.setEnd(b,Math.min(mark.eo,max(b)));return r;}catch{return null;}
}

export function createLetterEditor({module,project,onEdit,onError,id="letter-text",label="Brieftext"}) {
  const root=document.createElement("div");root.className="letter-rich-control";
  const toolbar=document.createElement("div");toolbar.className="letter-rich-toolbar";
  toolbar.setAttribute("role","toolbar");toolbar.setAttribute("aria-label","Text formatieren");
  const primary=document.createElement("div"),advanced=document.createElement("div");
  primary.className="letter-primary-tools";advanced.className="letter-advanced-tools";advanced.id=id+"-advanced-tools";advanced.hidden=true;
  toolbar.append(primary,advanced);
  const popover=document.createElement("div");popover.className="letter-rich-menu";popover.hidden=true;
  const editor=document.createElement("div");editor.id=id;editor.className="letter-rich-input";
  editor.contentEditable="true";editor.setAttribute("role","textbox");editor.setAttribute("aria-multiline","true");
  editor.setAttribute("aria-label",label);editor.spellcheck=true;editor.lang="de-CH";
  editor.innerHTML=module.standaloneLetterEditorValue(project).html;
  const paintColors=()=>{if(CSS.supports("color","attr(data-letter-text-color type(<color>), currentColor)"))return;
    for(const span of editor.querySelectorAll("[data-letter-text-color]")){
      const color=span.dataset.letterTextColor;
      if(/^#[0-9a-f]{6}$/i.test(color))span.style.color=color;
    }
  };
  paintColors();
  const selectionInside=()=>{const s=window.getSelection();return s?.rangeCount && editor.contains(s.anchorNode) && editor.contains(s.focusNode);};
  let savedRange,composing=false,undoControls,redoControls,menuOwner=null;
  const remember=()=>{if(selectionInside())savedRange=window.getSelection().getRangeAt(0).cloneRange();return savedRange;};
  const snapshot=()=>({html:module.sanitizeLetterRichHtml(editor.innerHTML),mark:bookmark(editor,remember())});
  let history=[snapshot()],cursor=0;
  const validRange=r=>r&&editor.contains(r.startContainer)&&editor.contains(r.endContainer);
  function restoreRange(fallback=true){
    editor.focus({preventScroll:true});
    const selection=window.getSelection();let r=validRange(savedRange)?savedRange.cloneRange():null;
    if(!r&&selectionInside())r=selection.getRangeAt(0).cloneRange();
    if(!r&&fallback){r=document.createRange();r.selectNodeContents(editor);r.collapse(false);}
    if(r){selection.removeAllRanges();selection.addRange(r);savedRange=r.cloneRange();}
    return r;
  }
  const selectedBlocks=range=>{
    if(!range)return [];
    if(range.collapsed){const b=topChild(editor,range.startContainer);return b&&["DIV","P"].includes(b.tagName)?[b]:[];}
    return blocks(editor).filter(b=>{try{return range.intersectsNode(b);}catch{return false;}});
  };
  const press=(button,value)=>button.setAttribute("aria-pressed",String(!!value));
  const commands=new Map(),alignment=new Map(),columnButtons=new Map();
  let colorInput,listButton,tableButton;
  function sync(){
    const selection=window.getSelection();
    if(selectionInside())remember();
    const active=selectionInside()?selectedBlocks(selection.getRangeAt(0)):selectedBlocks(validRange(savedRange)?savedRange:null);
    const all=blocks(editor),chosen=active.length?active:all;
    for(const [cmd,b] of commands)press(b,selectionInside()&&document.queryCommandState(cmd));
    for(const [a,b] of alignment)press(b,all.length?all.every(x=>alignOf(x)===a):a==="justify");
    for(const [n,b] of columnButtons)press(b,chosen.length?chosen.every(x=>columnsOf(x)===n):n===1);
    if(listButton)press(listButton,active.some(x=>listOf(x)!=="none"));
    if(colorInput&&selectionInside()&&document.activeElement!==colorInput){
      const node=selection.anchorNode,el=node.nodeType===Node.ELEMENT_NODE?node:node.parentElement;
      const match=getComputedStyle(el).color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
      if(match)colorInput.value="#"+match.slice(1).map(n=>Number(n).toString(16).padStart(2,"0")).join("");
    }
    if(undoControls)undoControls.disabled=cursor===0;
    if(redoControls)redoControls.disabled=cursor===history.length-1;
  }
  function commit(record=true){
    try{
      const next=snapshot();
      if(record&&next.html!==history[cursor].html){
        history=history.slice(0,cursor+1);history.push(next);
        if(history.length>50)history.shift();cursor=history.length-1;
      }else if(record)history[cursor].mark=next.mark;
      onEdit(next.html);sync();
    }catch(error){onError(error.message);}
  }
  function undo(direction){
    const next=cursor+direction;if(next<0||next>=history.length)return;
    cursor=next;editor.innerHTML=history[cursor].html;paintColors();
    savedRange=fromBookmark(editor,history[cursor].mark);restoreRange();
    commit(false);
  }
  editor.addEventListener("compositionstart",()=>composing=true);
  editor.addEventListener("compositionend",()=>{composing=false;commit();});
  editor.addEventListener("input",()=>{if(!composing)commit();});
  for(const event of ["keyup","pointerup","focusout"])editor.addEventListener(event,()=>{remember();sync();});
  editor.addEventListener("focusin",sync);
  editor.addEventListener("keydown",event=>{
    if((event.ctrlKey||event.metaKey)&&!event.altKey&&["z","y"].includes(event.key.toLowerCase())){
      event.preventDefault();undo(event.key.toLowerCase()==="y"||event.shiftKey?1:-1);
    }
  });
  const button=(parent,caption,name,action)=>{
    const b=document.createElement("button");b.type="button";b.textContent=caption;b.title=name;b.setAttribute("aria-label",name);
    b.addEventListener("mousedown",event=>{remember();event.preventDefault();});
    b.addEventListener("click",action);parent.append(b);return b;
  };
  // Use the same small, line-style controls as the Main editor. The
  // accessible names and the existing command handlers stay unchanged.
  const toolbarIcon=(button,paths)=>{
    const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");svg.setAttribute("stroke-width","1.75");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.setAttribute("aria-hidden","true");
    for(const d of paths){const path=document.createElementNS(ns,"path");path.setAttribute("d",d);svg.append(path);}
    button.replaceChildren(svg);button.classList.add("letter-icon-tool");return button;
  };
  const group=(legend,parent=primary)=>{
    const f=document.createElement("fieldset");f.className="letter-tool-group";
    const l=document.createElement("legend");l.textContent=legend;f.append(l);parent.append(f);return f;
  };
  const apply=(command,value)=>{
    if(!restoreRange())return;
    document.execCommand("styleWithCSS",false,command==="foreColor");
    document.execCommand(command,false,value);
    document.execCommand("styleWithCSS",false,false);
    remember();commit();
  };
  const fmt=group("Text");fmt.classList.add("letter-format-group");
  function clearFormatting(){
    const range=restoreRange(false);if(!range||range.collapsed){apply("removeFormat");return;}
    const chosen=[];
    for(const el of [...blocks(editor),...editor.querySelectorAll("td")].filter(el=>range.intersectsNode(el))){
      const piece=document.createRange();piece.selectNodeContents(el);
      if(el.contains(range.startContainer))piece.setStart(range.startContainer,range.startOffset);
      if(el.contains(range.endContainer))piece.setEnd(range.endContainer,range.endOffset);
      if(piece.collapsed)continue;
      const before=document.createRange();before.selectNodeContents(el);before.setEnd(piece.startContainer,piece.startOffset);
      const after=document.createRange();after.selectNodeContents(el);after.setStart(piece.endContainer,piece.endOffset);
      const selected=piece.cloneContents(),prefix=before.cloneContents(),suffix=after.cloneContents();
      const plain=document.createElement("span");
      function appendPlain(node){
        if(node.nodeType===Node.TEXT_NODE)plain.append(document.createTextNode(node.textContent));
        else if(node.nodeType===Node.ELEMENT_NODE&&node.tagName==="BR")plain.append(document.createElement("br"));
        else for(const c of node.childNodes)appendPlain(c);
      }
      appendPlain(selected);el.replaceChildren(prefix,plain,suffix);chosen.push(plain);
    }
    if(chosen.length){
      const r=document.createRange();r.setStart(chosen[0],0);r.setEnd(chosen.at(-1),chosen.at(-1).childNodes.length);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(r);savedRange=r.cloneRange();commit();
    }
  }
  toolbarIcon(button(fmt,"Tx","Formatierung entfernen",clearFormatting),["M4 4h12","M10 4v13","M6 17h8","M16 13l5 5m0-5-5 5"]);
  for(const [caption,name,cmd] of [["B","Fett","bold"],["I","Kursiv","italic"],["U","Unterstrichen","underline"]]){
    const b=button(fmt,caption,name,()=>apply(cmd));b.dataset.format=cmd;commands.set(cmd,b);
  }
  colorInput=document.createElement("input");colorInput.type="color";colorInput.value="#111111";colorInput.title="Schriftfarbe";colorInput.setAttribute("aria-label","Schriftfarbe");
  colorInput.addEventListener("pointerdown",remember);
  function setColor(value){
    const range=restoreRange(false);if(!range||range.collapsed||!/^#[0-9a-f]{6}$/i.test(value))return;
    // Canonical attributes, not execCommand-generated inline style: the
    // standalone Content Security Policy disallows inline style attributes.
    const containers=[...blocks(editor),...editor.querySelectorAll("td")].filter(el=>range.intersectsNode(el));
    const fragments=[];
    for(const el of containers){
      const piece=document.createRange();piece.selectNodeContents(el);
      if(el.contains(range.startContainer))piece.setStart(range.startContainer,range.startOffset);
      if(el.contains(range.endContainer))piece.setEnd(range.endContainer,range.endOffset);
      if(piece.collapsed)continue;
      const span=document.createElement("span");span.dataset.letterTextColor=value;
      span.append(piece.extractContents());
      for(const child of span.querySelectorAll("[data-letter-text-color]")){delete child.dataset.letterTextColor;child.style.removeProperty("color");}
      piece.insertNode(span);fragments.push(span);
    }
    if(fragments.length){
      paintColors();const r=document.createRange();r.setStart(fragments[0],0);r.setEnd(fragments.at(-1),fragments.at(-1).childNodes.length);
      const selection=window.getSelection();selection.removeAllRanges();selection.addRange(r);savedRange=r.cloneRange();commit();
    }
  }
  colorInput.addEventListener("input",()=>setColor(colorInput.value));fmt.append(colorInput);
  const align=group("Ausrichtung",advanced);
  for(const [value,caption,name] of [["left","≡","Linksbündig"],["justify","▤","Blocksatz"]]){
    const b=button(align,caption,name,()=>{for(const block of blocks(editor)){block.dataset.align=value;if(value==="justify")delete block.dataset.columns;}commit();});toolbarIcon(b,value==="left"?["M4 6h16","M4 10h10","M4 14h16","M4 18h10"]:["M4 6h16","M4 10h16","M4 14h16","M4 18h16"]);alignment.set(value,b);
  }
  const cols=group("Spalten",advanced);
  for(const n of [1,2,3]){
    const b=button(cols,String(n),n===1?"1 Spalte":n+" Spalten",()=>{
      const selected=validRange(savedRange)?selectedBlocks(restoreRange(false)):blocks(editor);
      for(const block of selected){if(n===1)delete block.dataset.columns;else {block.dataset.columns=String(n);block.dataset.align="left";}}
      commit();
    });columnButtons.set(n,b);
  }
  const inserts=group("Einfügen",advanced);
  function closeMenu(focus=false){if(menuOwner){menuOwner.setAttribute("aria-expanded","false");if(focus)menuOwner.focus({preventScroll:true});}menuOwner=null;popover.hidden=true;popover.replaceChildren();}
  function toggleMenu(owner,draw){
    if(menuOwner===owner){closeMenu(true);return;}closeMenu();
    remember();menuOwner=owner;owner.setAttribute("aria-expanded","true");popover.hidden=false;draw();popover.querySelector("button")?.focus({preventScroll:true});
  }
  listButton=button(inserts,"Liste","Liste",()=>toggleMenu(listButton,()=>{
    for(const [value,caption] of [["bullet","• Bullet"],["dash","– Strich"],["plus","+ Plus"],["dot","· Punkt zentriert"],["none","Kein Zeichen"]]){
      const b=button(popover,caption,caption.replace(/^[•–+·] /,""),()=>{
        const range=restoreRange();const selected=selectedBlocks(range);
        for(const block of selected){if(value==="none")delete block.dataset.list;else block.dataset.list=value;}
        closeMenu();commit();
      });
      const selected=selectedBlocks(savedRange);press(b,selected.length>0&&selected.every(x=>listOf(x)===value));
    }
  }));
  toolbarIcon(listButton,["M8 6h12","M8 12h12","M8 18h12","M4 6h.01","M4 12h.01","M4 18h.01"]);
  listButton.setAttribute("aria-expanded","false");
  function siblingAfterSelection(element,range){
    const top=topChild(editor,range?.endContainer);
    if(top)top.after(element);else editor.append(element);
    let paragraph=element.nextElementSibling;
    if(!paragraph||!["DIV","P"].includes(paragraph.tagName)){
      paragraph=document.createElement("div");paragraph.dataset.align="justify";paragraph.append(document.createElement("br"));element.after(paragraph);
    }
    return paragraph;
  }
  function moveCaret(node){const r=document.createRange();r.selectNodeContents(node);r.collapse(true);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(r);savedRange=r.cloneRange();}
  function insertTable(row,col){
    const range=restoreRange(),table=document.createElement("table");table.dataset.letterTable="true";
    const body=document.createElement("tbody");
    for(let r=0;r<row;r++){const tr=document.createElement("tr");for(let c=0;c<col;c++){const td=document.createElement("td");td.append(document.createElement("br"));tr.append(td);}body.append(tr);}
    table.append(body);siblingAfterSelection(table,range);moveCaret(table.querySelector("td"));closeMenu();commit();
  }
  tableButton=button(inserts,"Tabelle","Tabelle",()=>toggleMenu(tableButton,()=>{
    const title=document.createElement("p");title.textContent="Tabellengrösse";title.setAttribute("aria-live","polite");popover.append(title);
    const grid=document.createElement("div");grid.className="letter-table-grid";grid.setAttribute("role","grid");grid.setAttribute("aria-label","Tabellengrösse auswählen");popover.append(grid);
    const cells=[];
    function highlight(row,col){title.textContent=row+" × "+col+" Tabelle";for(const cell of cells)cell.button.dataset.highlight=String(cell.row<=row&&cell.col<=col);}
    for(let row=1;row<=8;row++)for(let col=1;col<=8;col++){
      const b=button(grid,"",`Tabelle ${row} × ${col} einfügen`,()=>insertTable(row,col));
      b.setAttribute("role","gridcell");b.dataset.row=row;b.dataset.col=col;cells.push({button:b,row,col});
      b.addEventListener("pointerenter",()=>highlight(row,col));b.addEventListener("focus",()=>highlight(row,col));
      b.addEventListener("keydown",event=>{
        const delta={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[event.key];
        if(!delta)return;event.preventDefault();
        grid.querySelector(`[data-row="${Math.max(1,Math.min(8,row+delta[0]))}"][data-col="${Math.max(1,Math.min(8,col+delta[1]))}"]`)?.focus();
      });
    }
  }));
  toolbarIcon(tableButton,["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z","M4 10h16","M10 4v16"]);
  tableButton.setAttribute("aria-expanded","false");
  toolbarIcon(button(inserts,"─","Trennlinie einfügen",()=>{const range=restoreRange();const hr=document.createElement("hr");const paragraph=siblingAfterSelection(hr,range);moveCaret(paragraph);commit();}),["M4 12h16"]);
  const historyGroup=group("Rückgängig / Wiederholen");historyGroup.classList.add("letter-undo-group");
  undoControls=toolbarIcon(button(historyGroup,"↶","Rückgängig",()=>undo(-1)),["M9 14 4 9l5-5","M4 9h10a5 5 0 0 1 0 10h-2"]);
  redoControls=toolbarIcon(button(historyGroup,"↷","Wiederholen",()=>undo(1)),["m15 14 5-5-5-5","M20 9H10a5 5 0 0 0 0 10h2"]);
  const more=button(primary,"Mehr Werkzeuge","Weitere Werkzeuge",()=>{
    const open=advanced.hidden;advanced.hidden=!open;more.setAttribute("aria-expanded",String(open));
    if(!open)closeMenu();
  });
  more.id=id+"-more-tools";more.setAttribute("aria-expanded","false");more.setAttribute("aria-controls",advanced.id);
  root.addEventListener("keydown",event=>{
    if(event.key!=="Escape")return;
    if(menuOwner){event.stopPropagation();closeMenu(true);}
    else if(!advanced.hidden&&toolbar.contains(event.target)){event.stopPropagation();advanced.hidden=true;more.setAttribute("aria-expanded","false");more.focus({preventScroll:true});}
  });
  // A paste/drop must never introduce active nodes or remote images. Import
  // only Main's whitelist, and preserve selection and local edit history.
  editor.addEventListener("paste",event=>{
    event.preventDefault();
    const markup=event.clipboardData?.getData("text/html")??"",plain=event.clipboardData?.getData("text/plain")??"";
    const safe=markup?module.sanitizeLetterRichHtml(markup):module.plainTextToRichHtml(plain);
    if(safe&&selectionInside()){
      const fragment=document.createElement("template");fragment.innerHTML=safe;
      const selection=window.getSelection(),range=selection.getRangeAt(0);range.deleteContents();
      const last=fragment.content.lastChild;range.insertNode(fragment.content);
      if(last){range.setStartAfter(last);range.collapse(true);selection.removeAllRanges();selection.addRange(range);}
      paintColors();remember();commit();
    }
  });
  editor.addEventListener("drop",event=>event.preventDefault());
  editor.addEventListener("dragover",event=>event.preventDefault());
  root.append(toolbar,popover,editor);sync();return root;
}
