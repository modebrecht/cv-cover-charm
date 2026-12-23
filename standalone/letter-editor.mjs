/** Small native editable surface for the canonical Main letter markup.
 * Never assign imported or clipboard HTML before applying Main's whitelist.
 * Editing does not rebuild the contenteditable DOM or destroy its selection.
 */
export function createLetterEditor({module,project,onEdit,onError,id="letter-text",label="Brieftext"}) {
  const root=document.createElement("div");root.className="letter-rich-control";
  const toolbar=document.createElement("div");toolbar.className="letter-rich-toolbar";
  toolbar.setAttribute("role","toolbar");toolbar.setAttribute("aria-label","Text formatieren");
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
  const commit=()=>{try {onEdit(editor.innerHTML);}catch(error){onError(error.message);}};
  let composing=false;
  editor.addEventListener("compositionstart",()=>composing=true);
  editor.addEventListener("compositionend",()=>{composing=false;commit();});
  editor.addEventListener("input",()=>{if(!composing)commit();});
  const selectionInside=()=>{const s=window.getSelection();return s?.rangeCount && editor.contains(s.anchorNode) && editor.contains(s.focusNode);};
  let savedRange;
  const remember=()=>{if(selectionInside())savedRange=window.getSelection().getRangeAt(0).cloneRange();};
  for(const event of ["keyup","pointerup","focusout"])editor.addEventListener(event,remember);
  const apply=(command,value)=>{editor.focus({preventScroll:true});if(savedRange && editor.contains(savedRange.commonAncestorContainer)){
    const s=window.getSelection();s.removeAllRanges();s.addRange(savedRange);
  }
  document.execCommand("styleWithCSS",false,false);
  document.execCommand(command,false,value);remember();commit();};
  for(const [text,name,cmd] of [["B","Fett","bold"],["I","Kursiv","italic"],["U","Unterstrichen","underline"]]){
    const button=document.createElement("button");button.type="button";button.textContent=text;
    button.title=name;button.setAttribute("aria-label",name);button.dataset.format=cmd;
    button.addEventListener("mousedown",event=>{remember();event.preventDefault();});
    button.addEventListener("click",()=>apply(cmd));
    toolbar.append(button);
  }
  // A paste/drop must never introduce active nodes or remote images. Safe
  // formatted clipboard markup is supported; plain text keeps line breaks.
  editor.addEventListener("paste",event=>{
    event.preventDefault();
    const markup=event.clipboardData?.getData("text/html")??"";
    const plain=event.clipboardData?.getData("text/plain")??"";
    const safe=markup ? module.sanitizeLetterRichHtml(markup) : module.plainTextToRichHtml(plain);
    if(safe && selectionInside()){
      const fragment=document.createElement("template");fragment.innerHTML=safe;
      const selection=window.getSelection(),range=selection.getRangeAt(0);
      range.deleteContents();const last=fragment.content.lastChild;
      range.insertNode(fragment.content);if(last){range.setStartAfter(last);range.collapse(true);selection.removeAllRanges();selection.addRange(range);}
      paintColors();remember();commit();
    }
  });
  editor.addEventListener("drop",event=>event.preventDefault());
  editor.addEventListener("dragover",event=>event.preventDefault());
  root.append(toolbar,editor);
  return root;
}
