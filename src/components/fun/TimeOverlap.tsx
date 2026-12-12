"use client";

import { useSyncExternalStore } from "react";

const PKT_OFFSET = 5 * 60; // Pakistan has no daylight saving time.
const time = (zone?: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone }).format(new Date());

function read() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const ahead = (PKT_OFFSET + new Date().getTimezoneOffset()) / 60;
  const pkt = time("Asia/Karachi");
  if (ahead === 0) return `It is ${pkt} for both of us.`;
  const gap = `${Math.abs(ahead)} hour${Math.abs(ahead) === 1 ? "" : "s"} ${ahead > 0 ? "ahead of" : "behind"} you`;
  return `It is ${time()} for you (${zone.replace(/_/g, " ")}) and ${pkt} in Pakistan, ${gap}.`;
}
const subscribe = (notify: () => void) => {
  const id = setInterval(notify, 30_000);
  return () => clearInterval(id);
};

/** The visitor's time next to the owner's. */
export function TimeOverlap() {
  return <p className="mt-2 text-sm">{useSyncExternalStore(subscribe, read, () => "Pakistan time is UTC+5.")}</p>;
}
