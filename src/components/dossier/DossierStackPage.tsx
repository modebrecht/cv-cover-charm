import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { PAGE } from "@/default-config";
import styles from "./DossierSheetStack.module.css";

const firstPageSelector = {
  cover: '[data-dossier-document="cover"]',
  cv: '[data-cv-page="0"]',
  letter: '[data-letter-document-pages] [data-letter-document-page-index="0"]',
} as const;

export type StackDocumentPart = keyof typeof firstPageSelector;

function copyPage(source: HTMLElement, selector: string, prefix: string) {
  const page = source.querySelector(selector);
  if (!page) return null;

  // Preserve template and CSS-variable ancestors, but do not copy measurement
  // probes or continuation pages into a thumbnail of page one.
  let copy = page.cloneNode(true) as Element;
  for (let node = page.parentElement; node && node !== source; node = node.parentElement) {
    const wrapper = node.cloneNode(false) as Element;
    wrapper.append(copy);
    copy = wrapper;
  }

  // SVG definitions must remain local to this copy even when the source has the
  // same masks, gradients or clipping paths.
  const elements = [copy, ...copy.querySelectorAll("*")];
  const ids = new Map<string, string>();
  for (const element of elements) {
    const id = element.getAttribute("id");
    if (!id) continue;
    const scoped = `${prefix}-${id}`;
    ids.set(id, scoped);
    element.setAttribute("id", scoped);
  }
  if (ids.size) {
    for (const element of elements) {
      for (const attribute of [...element.attributes]) {
        const value = attribute.value.replace(
          /url\(\s*(['"]?)#([^)'"]+)\1\s*\)/g,
          (match, quote, id) => {
            return ids.has(id) ? `url(${quote}#${ids.get(id)}${quote})` : match;
          },
        );
        const linked =
          attribute.localName === "href" && value.startsWith("#")
            ? ids.get(value.slice(1))
            : undefined;
        if (linked || value !== attribute.value) attribute.value = linked ? `#${linked}` : value;
      }
    }
  }
  return copy;
}

/** Let the normal paginator measure a full-size page, then scale only the copy. */
export function DossierStackPage({
  part,
  children,
}: {
  part: StackDocumentPart;
  children: ReactNode;
}) {
  const sourceRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const prefix = `stack-${useId().replace(/[^a-z0-9-]/gi, "")}`;

  useEffect(() => {
    const source = sourceRef.current;
    const target = targetRef.current;
    if (!source || !target) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const copy = copyPage(source, firstPageSelector[part], prefix);
      if (copy) target.replaceChildren(copy);
      else target.replaceChildren();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    const mutations = new MutationObserver(schedule);
    mutations.observe(source, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    });
    const layout = new ResizeObserver(schedule);
    layout.observe(source);
    sync();
    return () => {
      mutations.disconnect();
      layout.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [part, prefix]);

  return (
    <>
      <div ref={targetRef} className={styles.paper} data-stack-first-page={part} />
      {createPortal(
        <div
          ref={sourceRef}
          className={styles.unscaledSheet}
          style={{ width: PAGE.WIDTH }}
          aria-hidden="true"
          inert
        >
          {children}
        </div>,
        document.body,
      )}
    </>
  );
}
