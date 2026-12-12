"use client";

import { useState } from "react";

const LINES = ["Nice try. That is not it.", "Close. Not close enough.", "Hint: it is not 1234.", "Okay, okay. Just email me and I will send the walkthrough."];

/** A joke: there is no password. */
export function LockedBox() {
  const [tries, setTries] = useState(0);
  return (
    <form
      autoComplete="off"
      className="mb-6 max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        e.currentTarget.reset();
        e.currentTarget.animate?.([{ translate: "0" }, { translate: "-8px" }, { translate: "8px" }, { translate: "0" }], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300 });
        setTries(tries + 1);
      }}
    >
      <div className="flex items-center gap-3">
        <input type="password" className="field" placeholder="Password" aria-label="Password" autoComplete="off" />
        <button type="submit" className="btn btn-ink">Unlock</button>
      </div>
      <p aria-live="polite" className="mt-2 min-h-6 text-sm text-muted">{tries > 0 && LINES[Math.min(tries, LINES.length) - 1]}</p>
    </form>
  );
}
