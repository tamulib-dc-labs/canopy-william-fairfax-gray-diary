import React from "react";

/**
 * Replaces Canopy's wrapper around Markdown tables. A table too wide for the
 * screen scrolls inside its frame instead of widening the page. The frame is a
 * labelled tab stop because Safari does not make scroll areas focusable.
 */
export default function MarkdownTable({
  className = "",
  ...rest
}: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="markdown-table__frame" role="group" aria-label="Scrollable table" tabIndex={0}>
      <table className={["markdown-table", className].filter(Boolean).join(" ")} {...rest} />
    </div>
  );
}
