"use client";

import { useEffect, useRef, useState } from "react";
import { confettiFrom } from "@/lib/confetti";
import { isStill } from "@/lib/motion";

export function Checklist({ items }: { items: string[] }) {
  const button = useRef<HTMLButtonElement>(null);
  const [checked, setChecked] = useState<number | null>(null);
  const live = checked === items.length;
  const busy = checked !== null && !live;

  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => {
      setChecked(checked + 1);
      if (checked + 1 === items.length && button.current) confettiFrom(button.current, 90);
    }, 450);
    return () => clearTimeout(id);
  }, [busy, checked, items.length]);

  return (
    <div className="studio-card mt-6 max-w-md p-6">
      <p className="flex justify-between"><b>Go-live checklist</b><span className="text-sm text-muted">sample</span></p>
      <ul className="my-4 space-y-2">
        {items.map((item, i) => (
          <li key={item} className="flex justify-between gap-4 border-b border-line py-1">
            {item}
            <span aria-hidden="true" className={i < (checked ?? 0) ? "text-accent-ink" : "text-soft"}>{i < (checked ?? 0) ? "✓" : "○"}</span>
          </li>
        ))}
      </ul>
      <button ref={button} type="button" className="btn btn-ink" aria-disabled={busy} onClick={() => !busy && setChecked(isStill() ? items.length : 0)}>
        {busy ? "Checking..." : live ? "Run again" : "Go live"}
      </button>
      <p aria-live="polite" className="mt-3 text-sm text-muted">{busy ? "Running the checks..." : live ? "Live. Backup saved, forms tested, speed checked." : ""}</p>
    </div>
  );
}
