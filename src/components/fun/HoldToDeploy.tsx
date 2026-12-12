"use client";

import { useEffect, useRef, useState } from "react";
import { confettiFrom } from "@/lib/confetti";

const DURATION = 1400;
const MESSAGES = ["running tests…", "building assets…", "migrating database…", "warming cache…", "almost there…"];

export function HoldToDeploy() {
  const button = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const [state, setState] = useState<"idle" | "holding" | "done" | "rolledBack">("idle");
  const [step, setStep] = useState(0);
  useEffect(() => () => clearInterval(timer.current), []);

  const start = () => {
    clearInterval(timer.current);
    if (state === "done") return setState("idle");
    setState("holding");
    setStep(0);
    const began = performance.now();
    timer.current = setInterval(() => {
      const progress = (performance.now() - began) / DURATION;
      if (progress < 1) return setStep(Math.floor(progress * MESSAGES.length));
      clearInterval(timer.current);
      setState("done");
      if (button.current) confettiFrom(button.current);
    }, 100);
  };
  const stop = () => {
    if (state !== "holding") return;
    clearInterval(timer.current);
    setState("rolledBack");
  };

  return (
    <div className="mb-12 text-center">
      <button
        ref={button}
        type="button"
        aria-describedby="hold-message"
        data-state={state}
        className="hold btn"
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onBlur={stop}
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          if (!e.repeat) start();
        }}
        onKeyUp={(e) => (e.key === " " || e.key === "Enter") && stop()}
      >
        <span>{state === "done" ? "Shipped ✓" : "Hold to deploy"}</span>
      </button>
      <p id="hold-message" aria-live="polite" className="mt-4 font-mono text-sm text-muted">
        {{
          idle: "waiting for input…",
          holding: MESSAGES[step],
          done: "✓ live in production · press to run it again",
          rolledBack: "rolled back. nothing broke. try again?",
        }[state]}
      </p>
    </div>
  );
}
