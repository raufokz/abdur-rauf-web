"use client";

import { useSyncExternalStore } from "react";
import { AUDIENCE_EVENT, AUDIENCE_KEY, choose } from "@/lib/theme";

const subscribe = (notify: () => void) => {
  window.addEventListener(AUDIENCE_EVENT, notify);
  return () => window.removeEventListener(AUDIENCE_EVENT, notify);
};
const read = () => document.documentElement.dataset.audience ?? "realtor";

/** "I'm here as…": changes the main buttons for people who are hiring. Remembered in this browser. */
export function Audience() {
  const audience = useSyncExternalStore(subscribe, read, () => "realtor");
  const pick = (value: string) => choose(AUDIENCE_KEY, value);
  return (
    <div role="group" aria-label="I'm here as" className="mb-6 flex flex-wrap items-center gap-2 text-sm">
      <span className="w-full text-muted sm:w-auto">I&apos;m here as</span>
      {[["realtor", "a Realtor or business"], ["recruiter", "someone hiring"]].map(([value, label]) => (
        <button key={value} type="button" className="filter" aria-pressed={audience === value} onClick={() => pick(value!)}>{label}</button>
      ))}
    </div>
  );
}
