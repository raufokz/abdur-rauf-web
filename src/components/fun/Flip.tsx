"use client";

import { useState, type ReactNode } from "react";

/** A card that turns over on hover, tap or Enter. Both sides are always readable by screen readers. */
export function Flip({ front, back, tone }: { front: ReactNode; back: ReactNode; tone: string }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button type="button" className="flip" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
      <span className="flip-inner">
        <span className={`studio-card ${tone}`}>{front}</span>
        <span className="studio-card flip-back">{back}</span>
      </span>
    </button>
  );
}
