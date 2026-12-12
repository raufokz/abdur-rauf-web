"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { saveCampaign } from "@/lib/campaign";
import { restoreMotion, useStill } from "@/lib/motion";
import { track } from "@/lib/track";

/** Where on the page a link is, for analytics: a section id, "header", "footer" or "page". */
const placeOf = (el: Element) => (el.closest("section[id]")?.id || el.closest("header, footer, dialog")?.tagName.toLowerCase()) ?? "page";

function onClick(e: MouseEvent) {
  const link = e.target instanceof Element ? e.target.closest("a") : null;
  const href = link?.getAttribute("href");
  if (!link || !href) return;
  const location = placeOf(link);
  if (href.startsWith("https://wa.me/")) track("whatsapp_click", { location });
  else if (href === "/cv.pdf") track("cv_download", { location });
  else if (link.classList.contains("btn")) track("cta_click", { location, label: link.textContent.trim() });
}

const idle = (run: () => void) => {
  if (!window.requestIdleCallback) {
    const id = setTimeout(run, 1500); // Safari
    return () => clearTimeout(id);
  }
  const id = requestIdleCallback(run, { timeout: 4000 });
  return () => cancelIdleCallback(id);
};

/** Things that run on every page. Shows nothing. */
export function SiteEffects() {
  const path = usePathname();
  const still = useStill();

  useEffect(() => {
    restoreMotion();
    saveCampaign();
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const run = () => void import("@/lib/effects").then((m) => !controller.signal.aborted && m.startEffects(controller.signal));
    const cancel = idle(run);
    return () => {
      cancel();
      controller.abort();
    };
  }, [path, still]);

  return <div className="progress" aria-hidden="true" />;
}
