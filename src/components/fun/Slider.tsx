"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { isStill } from "@/lib/motion";

/** A row that scrolls sideways. The arrows and the line follow the scroll position. */
export function Slider({ label, children }: { label: string; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const sync = () => {
      const max = el.scrollWidth - el.clientWidth;
      setProgress(max > 0 ? Math.min(1, el.scrollLeft / max) : 1);
    };
    const sizes = new ResizeObserver(sync);
    sizes.observe(el);
    el.addEventListener("scroll", sync, { passive: true });
    return () => {
      sizes.disconnect();
      el.removeEventListener("scroll", sync);
    };
  }, []);

  const move = (by: number) => {
    const el = track.current;
    const [a, b] = el ? [...el.children].map((c) => (c as HTMLElement).offsetLeft) : [];
    el?.scrollBy({ left: by * ((b ?? 0) - (a ?? 0)), behavior: isStill() ? "auto" : "smooth" });
  };

  return (
    <div role="region" aria-label={label}>
      <ul ref={track} className="slider" tabIndex={0} aria-label={label}>{children}</ul>
      <div className="mt-5 flex items-center gap-3">
        <button type="button" className="btn" aria-label="Previous" disabled={progress < 0.01} onClick={() => move(-1)}>←</button>
        <button type="button" className="btn" aria-label="Next" disabled={progress > 0.99} onClick={() => move(1)}>→</button>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-line" aria-hidden="true">
          <div className="h-full origin-left bg-accent" style={{ transform: `scaleX(${Math.max(0.08, progress)})` }} />
        </div>
      </div>
    </div>
  );
}
