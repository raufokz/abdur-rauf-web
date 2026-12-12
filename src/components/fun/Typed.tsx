"use client";

import { useEffect, useRef, useState } from "react";
import { useOnScreen, useStill } from "@/lib/motion";

/** Types one phrase after another. Screen readers get the plain list. */
export function Typed({ phrases }: { phrases: string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const still = useStill();
  const running = useOnScreen(ref) && !still;
  const [{ index, length, deleting }, setState] = useState({ index: 0, length: phrases[0]?.length ?? 0, deleting: false });
  const phrase = phrases[index % phrases.length] ?? "";

  useEffect(() => {
    if (!running) return;
    const full = !deleting && length >= phrase.length;
    const empty = deleting && length === 0;
    const id = setTimeout(
      () =>
        setState((s) =>
          full ? { ...s, deleting: true } : empty ? { index: s.index + 1, length: 0, deleting: false } : { ...s, length: s.length + (deleting ? -1 : 1) },
        ),
      full ? 1500 : empty ? 300 : deleting ? 28 : 65,
    );
    return () => clearTimeout(id);
  }, [running, length, deleting, phrase]);

  return (
    <span ref={ref}>
      <b className="sr-only">{phrases.join(", ")}</b>
      <b aria-hidden="true">{still ? phrases[0] : phrase.slice(0, length)}</b>
      <span className="caret" aria-hidden="true" />
    </span>
  );
}
