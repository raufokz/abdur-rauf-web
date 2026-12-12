import type { ReactNode } from "react";
import type { Crumb } from "@/lib/jsonld";
import { Breadcrumbs } from "./Breadcrumbs";
import { CtaBand, Heading, Particles } from "./Section";
import { getSettings, whatsappLink } from "./settings";
import { SmartLink } from "./SmartLink";

type Props = {
  crumbs: Crumb[];
  hero: { kicker?: string | null; heading?: string | null; intro?: string | null };
  heroExtra?: ReactNode;
  heroAside?: ReactNode;
  aside: ReactNode;
  cta: { heading?: string | null; text?: string | null; href: string };
  children: ReactNode;
};

/** The shared layout of service, niche, case study and blog pages: text on the left, form on the right. */
export async function Article({ crumbs, hero, heroExtra, heroAside, aside, cta, children }: Props) {
  const whatsapp = whatsappLink(await getSettings());
  return (
    <>
      <Breadcrumbs crumbs={crumbs} />
      <div data-hero className={`wrap relative isolate grid items-center gap-10 pt-8 pb-14 ${heroAside ? "lg:grid-cols-[1.4fr_1fr]" : ""}`}>
        <Particles />
        <div className="max-w-4xl">
          <Heading {...hero} as="h1" />
          {heroExtra}
        </div>
        {heroAside}
      </div>
      <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">{children}</div>
        <aside className="space-y-6 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:self-start lg:overflow-y-auto lg:pb-3">{aside}</aside>
      </div>
      <div className="wrap section">
        <CtaBand heading={cta.heading} text={cta.text}>
          <SmartLink href={cta.href} className="btn btn-accent">Get a free quote</SmartLink>
          {whatsapp && <SmartLink href={whatsapp} className="btn btn-whatsapp">WhatsApp</SmartLink>}
        </CtaBand>
      </div>
    </>
  );
}

export const QuickAnswer = ({ title, text }: { title: string; text: string | null | undefined }) =>
  text ? (
    <div className="qa studio-card mb-8 bg-mint p-6">
      <b className="kicker mb-2">{title}</b>
      <p>{text}</p>
    </div>
  ) : null;

export function Updated({ date }: { date: string | undefined }) {
  if (!date) return null;
  const when = new Date(date).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return <p className="mb-6 text-sm text-muted">Updated {when} · by Abdur Rauf</p>;
}

export function SideCard({ title, children }: { title: string | null | undefined; children: ReactNode }) {
  return (
    <div className="studio-card p-6">
      <h2 className="mb-3 text-lg">{title}</h2>
      {children}
    </div>
  );
}

export const LinkList = ({ links }: { links: { key: string; href: string; label: string | null | undefined }[] }) => (
  <ul className="space-y-2 text-sm">
    {links.map((l) => <li key={l.key}><SmartLink href={l.href} className="underline underline-offset-4">{l.label}</SmartLink></li>)}
  </ul>
);

export async function TrialCard() {
  const settings = await getSettings();
  if (!settings?.trialTitle) return null;
  return (
    <div className="studio-card bg-night p-6 text-white">
      <h2 className="text-lg">{settings.trialTitle}</h2>
      <p className="mt-2 mb-4 text-sm text-[#d8d5cd]">{settings.trialText}</p>
      <SmartLink href="/pricing#trial" className="btn btn-accent">See the trial</SmartLink>
    </div>
  );
}

export async function Disclaimer() {
  const settings = await getSettings();
  return settings?.disclaimer ? <p className="note my-8">{settings.disclaimer}</p> : null;
}

export const ArticleHeading = ({ id, children }: { id?: string; children: ReactNode }) => (
  <h2 id={id} className="mt-12 mb-5 text-[clamp(26px,3vw,38px)]">{children}</h2>
);
