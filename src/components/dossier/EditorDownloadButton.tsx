import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = ComponentPropsWithoutRef<"button"> & { busy?: boolean };

/** The same download control on the overview and in each document editor. */
export const EditorDownloadButton = forwardRef<HTMLButtonElement, Props>(
  function EditorDownloadButton({ busy = false, className, ...props }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        aria-label="Download"
        title="Download"
        aria-busy={busy}
        className={cn(
          "inline-flex shrink-0 items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          className,
        )}
        {...props}
      >
        <ArrowDown className="h-5 w-5" aria-hidden="true" />
        <span className="hidden md:inline">{busy ? "Download…" : "Download"}</span>
      </button>
    );
  },
);
