import { AnalyticsChoice } from "./Analytics";
import { Clock } from "./fun/Clock";
import { CopyEmail } from "./fun/CopyEmail";
import { MotionToggle } from "./fun/MotionToggle";
import { Logo } from "./Header";
import { HiddenFields } from "./LeadForm";
import { LeadFormShell } from "./LeadFormShell";
import { SmartLink } from "./SmartLink";
import { getSettings, whatsappLink } from "./settings";

export async function Footer() {
  const settings = await getSettings();
  const whatsapp = whatsappLink(settings);
  const social = [...(whatsapp ? [{ _key: "whatsapp", label: "WhatsApp", href: whatsapp }] : []), ...(settings?.social ?? [])];

  return (
    <footer className="site-footer mt-20 rounded-t-[36px] bg-night pb-24 text-[#d8d5cd] lg:pb-8">
      <div className="wrap pt-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-[#a5a29b]">{settings?.footerText}</p>
            <p className="mt-4 text-sm text-[#a5a29b]">
              {settings?.phone}
              {settings?.email && (
                <a href={`mailto:${settings.email}`} className="block py-1 underline underline-offset-4">
                  {settings.email}
                </a>
              )}
              {settings?.email && <CopyEmail email={settings.email} className="py-1 underline underline-offset-4" />}
              <span className="block">{settings?.location} · <Clock /> PKT</span>
            </p>
            <LeadFormShell formId="footer-audit" email={settings?.email} whatsapp={whatsapp} success={<p>✓ Thanks, I&apos;ve got your request.</p>} className="mt-5 max-w-xs text-sm">
              <HiddenFields formId="footer-audit" subject="Footer: free audit request" />
              <label>
                Your email for a free audit
                <span className="mt-2 flex gap-2">
                  <input type="email" name="email" required autoComplete="email" className="min-h-11 w-full min-w-0 rounded-xl border border-[#a5a29b] bg-transparent px-3 text-base text-white" />
                  <button type="submit" className="min-h-11 rounded-xl bg-accent px-4 font-semibold text-[#111]">Send</button>
                </span>
              </label>
            </LeadFormShell>
          </div>
          {settings?.footerColumns?.map((column) => (
            <nav key={column._key} aria-label={column.heading ?? undefined}>
              <h2 className="mb-3 font-mono text-xs font-medium tracking-wider text-[#a5a29b] uppercase">{column.heading}</h2>
              {column.links?.map(
                (link) =>
                  link.href && (
                    <SmartLink key={link._key} href={link.href} className="block py-1.5 text-sm hover:text-white">
                      {link.label}
                    </SmartLink>
                  ),
              )}
            </nav>
          ))}
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-4 border-t border-[#2f2e29] pt-6 text-sm text-[#a5a29b]">
          <p>
            © {new Date().getFullYear()} {settings?.name} · {settings?.roleLine}
          </p>
          <p className="flex flex-wrap gap-4">
            <MotionToggle />
            <AnalyticsChoice />
            {social.map(
              (link) =>
                link.href && (
                  <SmartLink key={link._key} href={link.href} className="hover:text-white">
                    {link.label}
                  </SmartLink>
                ),
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
