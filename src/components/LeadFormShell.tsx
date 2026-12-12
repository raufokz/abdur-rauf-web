"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { getCampaign } from "@/lib/campaign";
import { confettiFrom } from "@/lib/confetti";
import { track } from "@/lib/track";

type Turnstile = { render: (el: HTMLElement, options: { sitekey: string }) => void; reset: () => void };
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
const noop = () => () => {};
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Props = { formId: string; className: string; email?: string; whatsapp: string | null; success?: ReactNode; children: ReactNode };

/**
 * Sends a form to /api/lead. With `success` the form is replaced by that message, without it the
 * visitor goes to /thank-you. Without JavaScript the browser sends the form itself.
 */
export function LeadFormShell({ formId, className, email, whatsapp, success, children }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const spamCheck = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [error, setError] = useState("");

  const [step, setStep] = useState(1);
  // Steps only start once JavaScript runs; until then the whole form shows.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const saveKey = `form:${formId}`;

  // Brings back what the visitor typed earlier in this tab, then lets a link such as
  // /contact?service=Free%20website%20audit pick the service.
  useEffect(() => {
    const el = form.current;
    if (!el) return;
    try {
      for (const [name, value] of Object.entries(JSON.parse(sessionStorage.getItem(saveKey) ?? "{}") as Record<string, string>)) {
        const field = el.elements.namedItem(name);
        if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) field.value = value;
      }
    } catch {} // private browsing
    const wanted = new URLSearchParams(location.search).get("service");
    const select = el.elements.namedItem("service");
    if (wanted && select instanceof HTMLSelectElement && [...select.options].some((o) => o.value === wanted)) select.value = wanted;
  }, [saveKey]);

  const save = () => {
    if (!form.current) return;
    const typed = [...new FormData(form.current)].filter(([name, value]) => typeof value === "string" && value && !/^(_|form_id|consent|cf-)/.test(name));
    try {
      sessionStorage.setItem(saveKey, JSON.stringify(Object.fromEntries(typed)));
    } catch {}
  };

  /** Checks the fields of the current step, then shows the next one. */
  const goTo = (next: number) => {
    const el = form.current;
    const current = el?.querySelector<HTMLFieldSetElement>(`fieldset[data-step="${step}"]`);
    if (next > step && current && !Array.from(current.querySelectorAll("input, select, textarea")).every((f) => (f as HTMLInputElement).reportValidity())) return;
    setStep(next);
    requestAnimationFrame(() => el?.querySelector<HTMLElement>(`fieldset[data-step="${next}"] legend`)?.focus());
  };
  const steps = () => form.current?.querySelectorAll("fieldset[data-step]").length ?? 0;

  const loadSpamCheck = () => {
    const box = spamCheck.current;
    if (!SITE_KEY || !box || box.dataset.loaded) return;
    box.dataset.loaded = "true";
    const show = () => window.turnstile?.render(box, { sitekey: SITE_KEY });
    if (window.turnstile) return show();
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = show;
    document.head.append(script);
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    if (step < steps()) return goTo(step + 1); // Enter in step 1
    const el = e.currentTarget;
    const data = new FormData(el);
    data.set("page_url", location.href.split("#")[0]!);
    for (const [name, value] of Object.entries(getCampaign())) data.set(name, value);
    setState("sending");
    try {
      const res = await fetch("/api/lead", { method: "POST", body: data, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(25_000) });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string; errors?: Record<string, string> };
        setError(body.error ?? "Your message could not be sent.");
        setState("failed");
        window.turnstile?.reset();
        for (const [name, message] of Object.entries(body.errors ?? {})) {
          const field = el.elements.namedItem(name);
          if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) field.setCustomValidity(message);
        }
        el.reportValidity();
        return;
      }
      track("lead_submit", { form_id: formId, service: String(data.get("service") ?? ""), page: location.pathname });
      try {
        sessionStorage.removeItem(saveKey);
      } catch {}
      confettiFrom(el, 80);
      if (success) setState("sent");
      else router.push("/thank-you");
    } catch {
      setError("Your message could not be sent.");
      setState("failed");
    }
  }

  if (state === "sent") return <div className={className} role="status">{success}</div>;
  return (
    <form
      ref={form}
      id={formId}
      action="/api/lead"
      method="POST"
      className={className}
      data-state={state}
      data-step-current={hydrated ? step : undefined}
      onSubmit={onSubmit}
      onFocus={loadSpamCheck}
      onInput={save}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest("[data-next]")) goTo(step + 1);
        if (target.closest("[data-back]")) goTo(step - 1);
      }}
      onChange={(e) => {
        if ("setCustomValidity" in e.target) (e.target as unknown as HTMLInputElement).setCustomValidity("");
      }}
    >
      {children}
      {SITE_KEY && <div ref={spamCheck} className="full" />}
      <p role="status" className="full empty:hidden">
        {state === "sending" && "Sending…"}
        {state === "failed" && (
          <>
            {error} <a href={`mailto:${email}`} className="underline">Email me instead</a>
            {whatsapp && <> or <a href={whatsapp} target="_blank" rel="noopener" className="underline">message on WhatsApp</a></>}.
          </>
        )}
      </p>
    </form>
  );
}
