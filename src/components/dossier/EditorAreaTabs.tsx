import { useId, useRef, useState, type ReactNode } from "react";

const tabs = [
  { key: "fill", label: "Ausfüllen" },
  { key: "design", label: "Gestalten" },
] as const;
type EditorArea = (typeof tabs)[number]["key"];

export function EditorAreaTabs({ fill, design }: { fill: ReactNode; design: ReactNode }) {
  const id = useId();
  const [area, setArea] = useState<EditorArea>("fill");
  const tabBar = useRef<HTMLDivElement>(null);
  const choose = (next: EditorArea, focus = false) => {
    setArea(next);
    tabBar.current?.closest("[data-editor-form-scroll]")?.scrollTo({ top: 0 });
    if (focus) {
      tabBar.current?.querySelector<HTMLButtonElement>(`[data-editor-area-tab="${next}"]`)?.focus();
    }
  };

  return (
    <>
      <div
        ref={tabBar}
        role="tablist"
        aria-label="Editorbereich"
        data-editor-area-tabs
        className="sticky top-0 z-10 gap-1 rounded-lg border border-border bg-muted p-1"
      >
        {tabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${id}-tab-${key}`}
            aria-selected={area === key}
            aria-controls={`${id}-panel-${key}`}
            tabIndex={area === key ? 0 : -1}
            data-editor-area-tab={key}
            onClick={() => choose(key)}
            onKeyDown={(event) => {
              let next: EditorArea;
              if (event.key === "Home") next = "fill";
              else if (event.key === "End") next = "design";
              else if (event.key === "ArrowLeft" || event.key === "ArrowRight")
                next = key === "fill" ? "design" : "fill";
              else return;
              event.preventDefault();
              choose(next, true);
            }}
            className={`min-h-10 rounded-md px-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              area === key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ key }) => (
        <div
          key={key}
          role="tabpanel"
          id={`${id}-panel-${key}`}
          aria-labelledby={`${id}-tab-${key}`}
          hidden={area !== key}
          data-editor-area-panel={key}
          tabIndex={0}
          className={
            area === key ? "flex flex-col gap-3 focus-visible:ring-2 focus-visible:ring-ring" : ""
          }
        >
          {key === "fill" ? fill : design}
        </div>
      ))}
    </>
  );
}
