import { blog, breadcrumb, business, faqPage, graph, itemList, person, webPage, website, type Crumb } from "@/lib/jsonld";
import { isHiddenCaseStudy, isHiddenProject } from "@/lib/hidden";
import { getIndex } from "@/lib/pages";
import { pathOf } from "@/lib/site";
import type { Seo } from "@/sanity/types";
import { Breadcrumbs } from "./Breadcrumbs";
import { JsonLd } from "./JsonLd";
import { Sections, type Section } from "./Sections";
import { getSettings } from "./settings";

const TYPES: Record<string, string> = {
  "/": "ProfilePage",
  "/about": "AboutPage",
  "/contact": "ContactPage",
  "/services": "CollectionPage",
  "/blog": "CollectionPage",
  "/case-studies": "CollectionPage",
  "/projects": "CollectionPage",
};

type Listed = { name: string | null | undefined; path: string }[];

/** What a section lists, for search engines. Only full lists count, not a few picked items. */
function listed(s: Section): Listed {
  switch (s._type) {
    case "projectsSection":
      return s.all.filter((p) => !isHiddenProject(p)).map((p) => ({ name: p.name, path: p.href ?? "/projects" }));
    case "postsSection":
      return s.all.map((p) => ({ name: p.title, path: `/blog/${p.slug}` }));
    case "servicesSection":
      return s.category ? (s.list ?? []).flatMap((x) => (x ? [{ name: x.name, path: `/services/${x.slug}` }] : [])) : [];
    case "caseStudiesSection":
      return s.caseStudies?.length
        ? []
        : (s.list ?? []).flatMap((x) => (x && !isHiddenCaseStudy(x.slug) ? [{ name: x.title, path: `/case-studies/${x.slug}` }] : []));
    default:
      return [];
  }
}

type Props = { path: string; title: string; seo: Seo | null; sections: Section[] };

/** Any page made of sections. */
export async function PageView({ path, title, seo, sections }: Props) {
  const [settings, index] = await Promise.all([getSettings(), getIndex()]);
  const home = path === "/";
  const crumbs: Crumb[] = [{ name: "Home", path: "/" }, { name: title, path }];
  const faqs = sections.flatMap((s) => (s._type === "faqSection" ? (s.faqs ?? []) : []));
  const items = sections.flatMap(listed);
  const services = index.filter((d) => d._type === "service").map((d) => ({ name: d.title, path: pathOf(d) }));
  return (
    <>
      <JsonLd
        data={graph([
          (home || path === "/about") && person(settings),
          home && website(),
          (home || path === "/for-realtors") && business(settings, services),
          webPage(path, seo?.title ?? title, seo?.description, TYPES[path]),
          !home && breadcrumb(crumbs),
          !home && items.length > 0 && (path === "/blog" ? blog(path, items) : itemList(title, items)),
          faqPage(path, faqs),
        ])}
      />
      {!home && <Breadcrumbs crumbs={crumbs} />}
      <Sections sections={sections} home={home} />
    </>
  );
}
