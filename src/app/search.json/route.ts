import { isHiddenCaseStudy, isHiddenProject } from "@/lib/hidden";
import { pathOf, titleOf } from "@/lib/site";
import { sanityFetch } from "@/sanity/fetch";
import { INDEX_QUERY, SEARCH_PROJECTS_QUERY } from "@/sanity/queries";

export const dynamic = "force-static";

const KINDS: Record<string, string> = { service: "Service", nichePage: "For you", caseStudy: "Case study", blogPost: "Guide", project: "Project" };

export type SearchItem = { title: string; path: string; kind: string; text: string };

/** Everything the search box can find. Made when the site is built, refreshed with the content. */
export async function GET() {
  const [pages, projects] = await Promise.all([sanityFetch(INDEX_QUERY), sanityFetch(SEARCH_PROJECTS_QUERY)]);
  const items: SearchItem[] = [
    ...pages
      .filter((p) => !p.hidden && !(p._type === "caseStudy" && isHiddenCaseStudy(p.slug)))
      .map((p) => ({ title: titleOf(p), path: pathOf(p), kind: KINDS[p._type] ?? "Page", text: p.text ?? "" })),
    ...projects.flatMap((p) => (p.href && p.name && !isHiddenProject(p) ? [{ title: p.name, path: p.href, kind: KINDS.project!, text: [p.category, p.description, ...(p.tech ?? [])].join(" ") }] : [])),
  ];
  return Response.json(items);
}
