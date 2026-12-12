"use client";

import { useSyncExternalStore } from "react";

const now = () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" }).format(new Date());
const subscribe = (notify: () => void) => {
  const id = setInterval(notify, 10_000);
  return () => clearInterval(id);
};

/** The time in Pakistan. */
export function Clock() {
  return <b className="tabular-nums">{useSyncExternalStore(subscribe, now, () => "--:--")}</b>;
}
