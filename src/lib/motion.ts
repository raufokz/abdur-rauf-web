"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

const EVENT = "motionchange";
const KEY = "motion";
const REDUCED = "(prefers-reduced-motion: reduce)";

/** True when the visitor's device, or our own button in the footer, asks for no movement. */
export const isStill = () => matchMedia(REDUCED).matches || document.documentElement.dataset.motion === "off";

function subscribe(notify: () => void) {
  const query = matchMedia(REDUCED);
  query.addEventListener("change", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    query.removeEventListener("change", notify);
    window.removeEventListener(EVENT, notify);
  };
}

// The server renders the still version.
export const useStill = () => useSyncExternalStore(subscribe, isStill, () => true);

export function setMotion(on: boolean) {
  document.documentElement.dataset.motion = on ? "on" : "off";
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {} // private browsing
  window.dispatchEvent(new Event(EVENT));
}

export function restoreMotion() {
  try {
    if (localStorage.getItem(KEY) === "off") setMotion(false);
  } catch {}
}

/** True while the element is on screen and the tab is open. */
export function useOnScreen(ref: RefObject<Element | null>) {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    let inView = false;
    const update = () => setOnScreen(inView && !document.hidden);
    const observer = new IntersectionObserver((entries) => {
      inView = entries.at(-1)?.isIntersecting ?? false;
      update();
    });
    if (ref.current) observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [ref]);
  return onScreen;
}
