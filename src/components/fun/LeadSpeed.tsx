"use client";

import { useId, useState } from "react";

const WAITS = [
  { minutes: 5, label: "About 5 minutes" },
  { minutes: 30, label: "About 30 minutes" },
  { minutes: 60, label: "About an hour" },
  { minutes: 240, label: "About 4 hours" },
  { minutes: 1440, label: "The next day" },
];
const hours = (minutes: number) => (minutes < 60 ? `${Math.round(minutes)} minutes` : `${Math.round(minutes / 6) / 10} hours`);

/** Arithmetic on the visitor's own numbers. It makes no claim about what faster replies achieve. */
export function LeadSpeed() {
  const id = useId();
  const [leads, setLeads] = useState(10);
  const [wait, setWait] = useState(240);
  const weekly = leads * wait;
  const fast = leads * 5;
  return (
    <div className="studio-card grid gap-8 p-6 sm:p-8 lg:grid-cols-2">
      <div className="space-y-5">
        <label className="label">
          New leads per week
          <input className="field" type="number" inputMode="numeric" min={1} max={1000} value={leads} onChange={(e) => setLeads(Math.min(1000, Math.max(0, Number(e.target.value) || 0)))} />
        </label>
        <label className="label">
          How long until a new lead hears from you?
          <select className="field" value={wait} onChange={(e) => setWait(Number(e.target.value))}>
            {WAITS.map((w) => <option key={w.minutes} value={w.minutes}>{w.label}</option>)}
          </select>
        </label>
      </div>
      <div aria-live="polite" aria-describedby={`${id}-note`} className="space-y-3">
        <p>That is about <b>{Math.round((leads * 52) / 12)} leads a month</b>.</p>
        <p>Together they wait about <b className="font-display text-3xl">{hours(weekly)}</b> a week before anyone answers.</p>
        {wait > 5 && <p>With a reply in about 5 minutes, that would be about <b>{hours(fast)}</b>.</p>}
        <p id={`${id}-note`} className="note">An illustration based only on the numbers you typed, not a promise. How many leads become clients depends on many things.</p>
      </div>
    </div>
  );
}
