"use client";

import { useSyncExternalStore } from "react";
import { choose, THEME_EVENT, THEME_KEY } from "@/lib/theme";

const subscribe = (notify: () => void) => {
  window.addEventListener(THEME_EVENT, notify);
  return () => window.removeEventListener(THEME_EVENT, notify);
};
const isDark = () => document.documentElement.dataset.theme === "dark";

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const toggle = () => choose(THEME_KEY, dark ? "light" : "dark");
  return (
    <button type="button" className="pill grid size-12 shrink-0 place-items-center text-lg" aria-label="Dark theme" aria-pressed={dark} onClick={toggle}>
      <span aria-hidden="true">{dark ? "☀" : "☾"}</span>
    </button>
  );
}
