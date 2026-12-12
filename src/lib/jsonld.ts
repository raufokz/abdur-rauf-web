import { toPlainText, type PortableTextBlock } from "next-sanity";
import type { SETTINGS_QUERY_RESULT } from "@/sanity/types";
import { absolute, siteUrl } from "./site";

type Node = Record<string, unknown>;
type Faq = { question?: string | null; answer?: unknown };
type Text = string | null | undefined;
export type Crumb = { name: Text; path: string };

const personId = `${siteUrl}/#person`;
const websiteId = `${siteUrl}/#website`;
const address = { "@type": "PostalAddress", addressLocality: "Rawalpindi", addressRegion: "Punjab", addressCountry: "PK" };
const personRef = { "@type": "Person", "@id": personId, name: "Abdur Rauf", url: `${siteUrl}/`, address };

/** These facts come from the old homepage. */
export function person(settings: SETTINGS_QUERY_RESULT): Node {
  return {
    ...personRef,
    image: absolute("/avatar.jpg"),
    jobTitle: "Full Stack Developer, Technical Operations Lead, SEO/GEO Specialist",
    description:
      "Full Stack Developer and Technical Operations Lead in Rawalpindi, Pakistan, building high-speed web applications, real-estate lead platforms and CRM automation with technical SEO and GEO-aware strategy.",
    email: settings?.email && `mailto:${settings.email}`,
    telephone: settings?.phone ?? undefined,
    worksFor: { "@type": "Organization", name: "AESYRIX" },
    alumniOf: ["Brilliant College, Peshawar", "Iqra Model School & College, Hangu"].map((name) => ({ "@type": "EducationalOrganization", name })),
    knowsAbout: [
      "Full Stack Web Development", "Laravel", "PHP", "React", "Angular", "TypeScript", "WordPress", "WooCommerce", "MySQL",
      "REST API Development", "Technical Operations", "GoHighLevel", "CRM Automation", "Real Estate Web Development",
      "Real Estate Web Platforms", "Technical SEO", "Generative Engine Optimization", "Google Trends-Informed Keyword Research", "Core Web Vitals",
    ],
    knowsLanguage: ["English", "Urdu", "Pashto"],
    sameAs: settings?.social?.map((s) => s.href),
  };
}

export const website = (): Node => ({
  "@type": "WebSite",
  "@id": websiteId,
  url: `${siteUrl}/`,
  name: "Abdur Rauf, Full Stack Developer & Technical Operations Lead",
  inLanguage: "en",
  publisher: { "@id": personId },
});

export const business = (settings: SETTINGS_QUERY_RESULT, services: { name: Text; path: string }[]): Node => ({
  "@type": "ProfessionalService",
  "@id": `${siteUrl}/#service`,
  name: "Abdur Rauf, Real Estate Support & Web Development",
  url: `${siteUrl}/`,
  image: absolute("/avatar.jpg"),
  email: settings?.email,
  telephone: settings?.phone,
  priceRange: "$$",
  areaServed: ["United States", "United Kingdom", "Canada", "Australia", "Pakistan"].map((name) => ({ "@type": "Country", name })),
  availableLanguage: ["English", "Urdu"],
  address,
  provider: { "@id": personId },
  description:
    "Remote real estate support and marketing for U.S. Realtors: websites, CRM follow-up, listings, lead generation, SEO/GEO and web development.",
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Services",
    itemListElement: [
      ...services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.name, url: absolute(s.path) } })),
      { "@type": "Offer", name: "1-month starter trial", price: "100", priceCurrency: "USD", url: absolute("/pricing#trial") },
    ],
  },
});

export const webPage = (path: string, name: Text, description?: string | null, type = "WebPage", modified?: string): Node => ({
  "@type": type,
  "@id": `${absolute(path)}#webpage`,
  url: absolute(path),
  name,
  description: description ?? undefined,
  inLanguage: "en",
  isPartOf: { "@id": websiteId },
  about: { "@id": personId },
  dateModified: modified,
});

export const breadcrumb = (crumbs: Crumb[]): Node => ({
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absolute(c.path) })),
});

export function faqPage(path: string, faqs: Faq[] | null | undefined): Node | null {
  if (!faqs?.length) return null;
  return {
    "@type": "FAQPage",
    "@id": `${absolute(path)}#faq`,
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: toPlainText((f.answer ?? []) as PortableTextBlock[]) },
    })),
  };
}

export const service = (path: string, name: Text, description: string | null | undefined, realtor: boolean): Node => ({
  "@type": "Service",
  "@id": `${absolute(path)}#service`,
  name,
  serviceType: name,
  description: description ?? undefined,
  url: absolute(path),
  provider: personRef,
  ...(realtor && {
    areaServed: { "@type": "Country", name: "United States" },
    audience: { "@type": "Audience", audienceType: "U.S. Realtors, brokerages and real estate teams" },
  }),
});

export const blogPosting = (path: string, p: { title: Text; description?: Text; published: Text; modified?: string; image: string }): Node => ({
  "@type": "BlogPosting",
  "@id": `${absolute(path)}#article`,
  headline: p.title,
  description: p.description ?? undefined,
  datePublished: p.published,
  dateModified: p.modified ?? p.published,
  image: absolute(p.image),
  author: personRef,
  publisher: personRef,
  mainEntityOfPage: { "@id": `${absolute(path)}#webpage` },
  inLanguage: "en",
});

export const creativeWork = (path: string, name: Text, description?: string | null): Node => ({
  "@type": "CreativeWork",
  "@id": `${absolute(path)}#work`,
  name,
  description: description ?? undefined,
  url: absolute(path),
  creator: personRef,
  inLanguage: "en",
});

export const blog = (path: string, posts: { name: Text; path: string }[]): Node => ({
  "@type": "Blog",
  "@id": `${absolute(path)}#blog`,
  url: absolute(path),
  author: personRef,
  blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.name, url: absolute(p.path) })),
});

export const itemList = (name: string, items: { name: Text; path: string }[]): Node => ({
  "@type": "ItemList",
  name,
  numberOfItems: items.length,
  itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: absolute(x.path) })),
});

export const graph = (nodes: (Node | null | undefined | false)[]) => ({ "@context": "https://schema.org", "@graph": nodes.filter(Boolean) });
