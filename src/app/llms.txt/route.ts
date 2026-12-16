import { getSettings } from "@/components/settings";
import { isHiddenCaseStudy } from "@/lib/hidden";
import { getIndex } from "@/lib/pages";
import { absolute, pathOf, titleOf } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = 3600;

/** A plain-text summary of the site for AI assistants. */
export async function GET() {
  const [settings, index] = await Promise.all([getSettings(), getIndex()]);
  const pages = index.filter((d) => !d.hidden && !(d._type === "caseStudy" && isHiddenCaseStudy(d.slug)));
  const list = (docs: typeof pages) =>
    docs.map((d) => `- [${titleOf(d)}](${absolute(pathOf(d))})${d.text ? `: ${d.text}` : ""}`).join("\n");
  const of = (...types: string[]) => pages.filter((d) => types.includes(d._type));
  const services = (category: string) => of("service").filter((s) => s.category === category);
  const text = `# ${settings?.name ?? "Abdur Rauf"}

> ${settings?.llmsIntro ?? ""}

Contact: ${settings?.email} · ${settings?.phone} · WhatsApp ${settings?.whatsappUrl}
Reference client: Veronica Medellin, HomeSmart Houston, https://www.veronicasellshouston.com/
Starter offer: 1-month trial for $100, scoped in writing. No guarantees of leads, rankings or sales are made.

## Key pages
${list(of("homePage", "aboutPage", "pricingPage", "contactPage", "page", "nichePage"))}

## Services for Realtors
${list(services("realtor"))}

## Development services
${list(services("developer"))}

## Guides
${list(of("blogPost"))}

## Case studies
${list(of("caseStudy"))}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
