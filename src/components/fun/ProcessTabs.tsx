"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useOnScreen, useStill } from "@/lib/motion";

type Step = { _key: string; title?: string; text?: string; windowTitle?: string; example?: string };

/** Tabs that move on by themselves until the visitor touches them. */
export function ProcessTabs({ steps }: { steps: Step[] }) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const still = useStill();
  const auto = useOnScreen(root) && !still && !touched;

  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => setActive((i) => (i + 1) % steps.length), 4200);
    return () => clearInterval(timer);
  }, [auto, steps.length]);

  const onKeyDown = (e: KeyboardEvent) => {
    const next = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: steps.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + steps.length) % steps.length;
    setActive(i);
    document.getElementById(`${id}-tab-${i}`)?.focus();
  };

  const stop = () => setTouched(true);
  return (
    <div ref={root} onPointerDown={stop} onPointerEnter={stop} onFocus={stop}>
      <div role="tablist" aria-label="How I work" className="mb-5 flex flex-wrap gap-2" onKeyDown={onKeyDown}>
        {steps.map((s, i) => (
          <button key={s._key} type="button" role="tab" id={`${id}-tab-${i}`} aria-selected={i === active} aria-controls={`${id}-panel-${i}`} tabIndex={i === active ? 0 : -1} className="filter" onClick={() => setActive(i)}>
            <span aria-hidden="true">{i + 1}. </span>{s.title}
          </button>
        ))}
      </div>
      {/* All panels share one grid cell, so the box keeps the height of the tallest. */}
      <div className="studio-card grid overflow-hidden">
        {steps.map((s, i) => (
          <div key={s._key} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`} className={`col-start-1 row-start-1 flex min-w-0 flex-col ${i === active ? "" : "invisible"}`}>
            <p className="flex items-center gap-4 border-b-[1.5px] border-ink bg-tile px-5 py-3 font-mono text-sm">
              <span aria-hidden="true" className="tracking-widest text-accent-ink">●●●</span>
              {s.windowTitle ?? s.title}
              {s.example && <span className="ml-auto text-muted">sample</span>}
            </p>
            <div className={`grid flex-1 items-center gap-6 p-6 sm:p-8 ${s.example ? "lg:grid-cols-[3fr_2fr]" : ""}`}>
              {s.example && <pre className="rounded-xl bg-night p-5 font-mono text-sm leading-relaxed whitespace-pre-wrap text-white">{s.example}</pre>}
              <p className="text-lg">{s.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
