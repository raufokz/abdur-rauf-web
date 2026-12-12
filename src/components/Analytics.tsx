"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";

const GA = process.env.NEXT_PUBLIC_GA_ID;
// Public container IDs. Set the variable to an empty string to switch one off.
const GTM = process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-PNPBXHJN";
const CLARITY = process.env.NEXT_PUBLIC_CLARITY_ID ?? "zrpdrkooej";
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
/** True once any tag has actually started, so "no" knows a reload is needed to unload it. */
const started = () => Boolean(window.gtag || window.clarity || window.dataLayer?.length);
function choose(choice: Choice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
  if (choice === "no" && started()) location.reload(); // the only way to unload it
}

/** The official Tag Manager loader, kept in one place. */
const gtmSnippet = (id: string) =>
  `window.dataLayer=window.dataLayer||[];window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});` +
  `(function(w,d,s,l,i){var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!=="dataLayer"?"&l="+l:"";` +
  `j.async=true;j.src="https://www.googletagmanager.com/gtm.js?id="+i+dl;f.parentNode.insertBefore(j,f);})` +
  `(window,document,"script","dataLayer",${JSON.stringify(id)});`;

/** Microsoft Clarity, with the id passed through unchanged. */
const claritySnippet = (id: string) =>
  `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};` +
  `t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;` +
  `y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})` +
  `(window,document,"clarity","script",${JSON.stringify(id)});`;

/** Google Analytics, Tag Manager and Microsoft Clarity, only after the visitor agrees. */
export function Analytics() {
  const choice = useSyncExternalStore<Choice>(subscribe, read, () => "no");
  const enabled = Boolean(GA || GTM || CLARITY);
  if (!enabled) return null;
  if (choice === "unknown") {
    return (
      <section aria-label="Analytics choice" className="studio-card fixed inset-x-4 bottom-20 z-40 max-w-sm p-3 text-sm sm:right-auto lg:bottom-4 lg:left-6 lg:flex lg:max-w-4xl lg:items-center lg:gap-4">
        <p>May I measure visits with Google Analytics, Google Tag Manager and Microsoft Clarity? They set cookies. The site works the same without it.</p>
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
      {GA && (
        <>
          <Script id="ga-setup" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",${JSON.stringify(GA)});`}
          </Script>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
        </>
      )}
      {GTM && (
        <Script id="gtm-setup" strategy="afterInteractive">
          {gtmSnippet(GTM)}
        </Script>
      )}
      {CLARITY && (
        <Script id="clarity-setup" strategy="afterInteractive">
          {claritySnippet(CLARITY)}
        </Script>
      )}
    </>
  );
}

/** Footer button to change the answer. */
export function AnalyticsChoice() {
  const choice = useSyncExternalStore<Choice>(subscribe, read, () => "unknown");
  if (!(GA || GTM || CLARITY) || choice === "unknown") return null;
  return <button type="button" className="hover:text-white" onClick={() => choose("unknown")}>Analytics choice</button>;
}
