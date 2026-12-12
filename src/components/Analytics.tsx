"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";

const ID = process.env.NEXT_PUBLIC_GA_ID;
const KEY = "analytics";
const EVENT = "analyticschange";

type Choice = "unknown" | "yes" | "no";

function read(): Choice {
  // Browsers with Global Privacy Control have already said no.
  if ((navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return "no";
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "yes" || saved === "no" ? saved : "unknown";
  } catch {
    return "no";
  }
}
const subscribe = (notify: () => void) => {
  window.addEventListener(EVENT, notify);
  return () => window.removeEventListener(EVENT, notify);
};
function choose(choice: Choice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
  if (choice === "no" && window.gtag) location.reload(); // the only way to unload it
}

/** Google Analytics, only after the visitor agrees. */
export function Analytics() {
  const choice = useSyncExternalStore<Choice>(subscribe, read, () => "no");
  if (!ID) return null;
  if (choice === "unknown") {
    return (
      <section aria-label="Analytics choice" className="studio-card fixed inset-x-4 bottom-20 z-40 max-w-sm p-3 text-sm sm:right-auto lg:bottom-4 lg:left-6 lg:flex lg:max-w-4xl lg:items-center lg:gap-4">
        <p>May I count visits with Google Analytics? It sets cookies. The site works the same without it.</p>
        <p className="mt-3 flex shrink-0 gap-2 lg:mt-0">
          <button type="button" className="filter" onClick={() => choose("yes")}>Yes, that&apos;s fine</button>
          <button type="button" className="filter" onClick={() => choose("no")}>No thanks</button>
        </p>
      </section>
    );
  }
  if (choice === "no") return null;
  return (
    <>
      <Script id="ga-setup" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config","${ID}");`}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} strategy="afterInteractive" />
    </>
  );
}

/** Footer button to change the answer. */
export function AnalyticsChoice() {
  const choice = useSyncExternalStore<Choice>(subscribe, read, () => "unknown");
  if (!ID || choice === "unknown") return null;
  return <button type="button" className="hover:text-white" onClick={() => choose("unknown")}>Analytics choice</button>;
}
