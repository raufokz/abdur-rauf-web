export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

/** "/about" -> "https://site/about". Full addresses are returned unchanged. */
export const absolute = (path: string) => (/^https?:/.test(path) ? path : siteUrl + (path === "/" ? "/" : path));

const FIXED: Record<string, string> = { homePage: "Home", aboutPage: "About", pricingPage: "Pricing", contactPage: "Contact" };

/** Fixed pages have no title field of their own. */
export const titleOf = ({ _type, title }: { _type: string; title?: string | null }) => FIXED[_type] ?? title ?? "";

/** The public address of a Sanity document. */
export function pathOf({ _type, slug }: { _type: string; slug?: string | null }): string {
  switch (_type) {
    case "homePage":
      return "/";
    case "aboutPage":
    case "pricingPage":
    case "contactPage":
      return `/${_type.replace("Page", "")}`;
    case "service":
      return `/services/${slug}`;
    case "nichePage":
      return `/for/${slug}`;
    case "caseStudy":
      return `/case-studies/${slug}`;
    case "blogPost":
      return `/blog/${slug}`;
    default:
      return `/${slug}`;
  }
}
