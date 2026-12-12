"use client";

import { useEffect, useState } from "react";
import { isStill } from "@/lib/motion";

/** Back to top, after one screen of scrolling. Also tells the CSS when the footer is in view. */
export function FloatingExtras() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setShow(scrollY > innerHeight));
    };
    const footer = document.querySelector("footer");
    const view = new IntersectionObserver(([e]) => (document.documentElement.dataset.footer = e?.isIntersecting ? "in" : "out"));
    if (footer) view.observe(footer);
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      view.disconnect();
    };
  }, []);
  return (
    <button
      type="button"
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      className={`pill fixed right-6 bottom-24 z-40 hidden size-12 transition-opacity lg:grid lg:place-items-center ${show ? "" : "pointer-events-none opacity-0"}`}
      onClick={() => {
        scrollTo({ top: 0, behavior: isStill() ? "auto" : "smooth" });
        document.getElementById("main")?.focus({ preventScroll: true });
      }}
    >
      <span aria-hidden="true">↑</span>
    </button>
  );
}
