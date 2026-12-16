import slugs from "./hidden-case-studies.json";

/**
 * Case studies that must not appear anywhere on the public site.
 *
 * The documents still exist in Sanity. The list hides them from the
 * homepage and case-studies grids, blocks their direct addresses
 * (/case-studies/<slug> returns 404), drops links that point at them,
 * and keeps them out of the sitemap, llms.txt, search index and
 * structured data. Projects are hidden too when their name or link
 * belongs to one of these studies.
 *
 * To show one again, remove its slug from hidden-case-studies.json.
 * Nothing else needs to change: the grids, sitemap and search pick it
 * up automatically. scripts/crawl.mjs reads the same file.
 */
export const HIDDEN_CASE_STUDY_SLUGS: readonly string[] = slugs;

const hidden = new Set(HIDDEN_CASE_STUDY_SLUGS);

/** Project names that belong to the hidden studies, matched loosely. */
const HIDDEN_PROJECT_NAMES = ["omnireferral", "iproply", "domestic real estate"];
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const hiddenNames = HIDDEN_PROJECT_NAMES.map(words);

/** True when a case-study slug is hidden. */
export function isHiddenCaseStudy(slug: string | null | undefined): boolean {
  return slug != null && hidden.has(slug);
}

/** True when a link points at a hidden case study, e.g. "/case-studies/omnireferral". */
export function isHiddenCaseStudyPath(href: string | null | undefined): boolean {
  if (!href) return false;
  const path = href.split(/[?#]/)[0];
  return HIDDEN_CASE_STUDY_SLUGS.some((slug) => path === `/case-studies/${slug}`);
}

/** True when a project belongs to a hidden study: it links at one or carries one's name. */
export function isHiddenProject(project: { name?: string | null; href?: string | null } | null | undefined): boolean {
  if (!project) return false;
  if (isHiddenCaseStudyPath(project.href)) return true;
  const name = project.name ? words(project.name) : "";
  return Boolean(name) && hiddenNames.some((key) => name.includes(key));
}
