import type { ReactNode } from "react";
import { SmartLink } from "./SmartLink";

type Button = { _key: string; label?: string; href?: string; look?: string };

/** `promote`: the button that moves first for visitors who are hiring. */
export function Buttons({ buttons, promote }: { buttons: Button[] | null | undefined; promote?: string | null }) {
  if (!buttons?.length) return null;
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      {buttons.map((b) => b.href && <SmartLink key={b._key} href={b.href} data-promote={promote && b.href === promote ? "" : undefined} className={`btn btn-${b.look ?? "ghost"}`}>{b.label}</SmartLink>)}
    </div>
  );
}

type HeadingProps = { kicker?: string | null; heading?: string | null; headingSoft?: string | null; intro?: string | null; as?: "h1" | "h2" };

export function Heading({ kicker, heading, headingSoft, intro, as: Tag = "h2" }: HeadingProps) {
  if (!heading && !kicker) return null;
  return (
    <div className={Tag === "h2" ? "mb-10" : ""}>
      {kicker && <span className="kicker">{kicker}</span>}
      {heading && (
        <Tag className={Tag === "h1" ? "text-[clamp(38px,5.6vw,72px)]" : "text-[clamp(30px,4.2vw,52px)]"}>
          {heading} {headingSoft && <span className="soft block">{headingSoft}</span>}
        </Tag>
      )}
      {intro && <p className={`mt-5 max-w-2xl text-muted ${Tag === "h1" ? "text-lg" : ""}`}>{intro}</p>}
    </div>
  );
}

/** The moving dots behind a page title, drawn by lib/effects.ts. */
export const Particles = () => <canvas data-particles aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full" />;

export function FaqList({ faqs }: { faqs: { _key: string; question?: string; answer: ReactNode }[] }) {
  return faqs.map((faq) => (
    <details key={faq._key} className="studio-card mb-3 px-6 py-4">
      <summary className="cursor-pointer font-semibold">{faq.question}</summary>
      <div className="prose mt-3 text-muted">{faq.answer}</div>
    </details>
  ));
}

export function CtaBand({ heading, text, children }: { heading?: string | null; text?: string | null; children: ReactNode }) {
  return (
    <div className="studio-card flex flex-wrap items-center justify-between gap-6 bg-accent-soft p-8 sm:p-12">
      <div className="max-w-xl">
        <h2 className="text-[clamp(26px,3.4vw,40px)]">{heading}</h2>
        {text && <p className="mt-3 text-ink-2">{text}</p>}
      </div>
      <div className="flex flex-wrap gap-3">{children}</div>
    </div>
  );
}
