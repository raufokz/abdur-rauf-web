"use client";

import { useState } from "react";

/** The # next to a heading. Copies a link straight to that heading. */
export function HeadingLink({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <a
      href={`#${id}`}
      className="heading-link"
      aria-label={copied ? "Link copied" : "Copy link to this section"}
      onClick={(e) => {
        if (!navigator.clipboard) return;
        e.preventDefault();
        history.replaceState(history.state, "", `#${id}`);
        void navigator.clipboard.writeText(location.href).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
    >
      {copied ? "✓" : "#"}
    </a>
  );
}
