import Link from "next/link";
import type { ReactNode } from "react";
import { LeadFormShell } from "./LeadFormShell";
import { getSettings, whatsappLink } from "./settings";

type Props = { formId: string; heading?: string | null; intro?: string | null; service?: string | null; subject?: string | null; buttonLabel?: string | null; compact?: boolean; headingTag?: "h2" | "h3" };

const Options = ({ first, values }: { first: string; values: string[] | null | undefined }) => (
  <>
    <option value="">{first}</option>
    {values?.map((v) => <option key={v}>{v}</option>)}
  </>
);

/** The hidden fields every form needs. The second one is a trap for bots. */
export const HiddenFields = ({ formId, subject }: { formId: string; subject: string }) => (
  <>
    <input type="hidden" name="_subject" value={subject} />
    <input type="hidden" name="form_id" value={formId} />
    <p className="sr-only" aria-hidden="true">
      <label>Leave this empty<input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" /></label>
    </p>
  </>
);

/** Long forms come in two steps. Without JavaScript both steps show at once. */
function Step({ n, title, compact, children }: { n: number; title: string; compact?: boolean; children: ReactNode }) {
  if (compact) return children;
  return (
    <fieldset data-step={n} className="full grid gap-4 sm:grid-cols-2 [&_.full]:col-span-full">
      <legend data-form-ui className="kicker mb-4 w-full" tabIndex={-1}>Step {n} of 2: {title}</legend>
      {children}
    </fieldset>
  );
}

export async function LeadForm({ formId, heading, intro, service, subject, buttonLabel, compact, headingTag: Tag = "h2" }: Props) {
  const settings = await getSettings();
  const whatsapp = whatsappLink(settings);
  return (
    <LeadFormShell
      formId={formId}
      email={settings?.email}
      whatsapp={whatsapp}
      success={
        compact && (
          <div className="full">
            <p><b>✓ Thanks, I&apos;ve got your request.</b> I&apos;ll reply by email (or WhatsApp if you gave a number) within one business day. For anything urgent, message me directly.</p>
            {whatsapp && <a href={whatsapp} target="_blank" rel="noopener" className="btn btn-whatsapp mt-4">Say hi on WhatsApp</a>}
          </div>
        )
      }
      className={`studio-card grid gap-4 p-6 ${compact ? "" : "sm:grid-cols-2 sm:p-8"} [&_.full]:col-span-full`}
    >
      <div className="full">
        <Tag className="text-2xl">{heading ?? "Get a free quote"}</Tag>
        <p className="mt-2 text-sm text-muted">{intro ?? "Tell me what you need, I reply within one business day."}</p>
      </div>
      <HiddenFields formId={formId} subject={subject ?? "Website enquiry"} />
      <Step n={1} title="What you need" compact={compact}>
      <label className="label full">What do you need? *<select className="field" name="service" required defaultValue={service ?? ""}><Options first="Select a service…" values={settings?.formServices} /></select></label>
      <label className="label">I am a… *<select className="field" name="role" required><Options first="I am a…" values={settings?.formRoles} /></select></label>
      <label className="label">Monthly budget<select className="field" name="budget"><Options first="Budget (optional)" values={settings?.formBudgets} /></select></label>
      <label className="label full">Your website (if any)<input className="field" name="website" autoComplete="url" placeholder="yourname.com" /></label>
      <label className="label full">
        Tell me about your goals *
        <textarea className="field" name="message" required minLength={10} maxLength={5000} rows={4} placeholder="E.g. I'm a Houston agent with 6 active listings and want help with follow-ups and listing videos…" />
      </label>
      {!compact && <button type="button" data-next data-form-ui className="btn btn-ink full js-only">Next: your contact details</button>}
      </Step>
      <Step n={2} title="How to reach you" compact={compact}>
      <label className="label">Your name *<input className="field" name="name" required maxLength={120} autoComplete="name" placeholder="Jane Doe" /></label>
      <label className="label">Email *<input className="field" type="email" name="email" required autoComplete="email" placeholder="jane@brokerage.com" /></label>
      <label className="label">Phone / WhatsApp (with country code)<input className="field" type="tel" name="phone" maxLength={40} autoComplete="tel" placeholder="+1 713 555 0123" /></label>
      <label className="full flex items-start gap-3 text-xs text-muted">
        <input type="checkbox" name="consent" value="yes" required className="mt-0.5 size-5 shrink-0" />
        {settings?.formConsent}
      </label>
      {!compact && <button type="button" data-back data-form-ui className="btn js-only">Back</button>}
      <button type="submit" className={`btn btn-accent ${compact ? "full" : ""}`}>{buttonLabel ?? "Send my request"}</button>
      <p data-form-ui className="full text-xs text-muted">
        I only use these details to reply to you. They are emailed to me and not stored on this website. <Link href="/privacy" className="underline">Privacy</Link>
      </p>
      </Step>
      <p className="full text-sm text-muted">
        Prefer chat?{" "}
        {whatsapp && <a href={whatsapp} target="_blank" rel="noopener" className="underline">WhatsApp {settings?.phone}</a>}
        <a href={`mailto:${settings?.email}`} className="block underline">{settings?.email}</a>
      </p>
    </LeadFormShell>
  );
}
