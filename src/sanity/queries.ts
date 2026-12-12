import { defineQuery } from "next-sanity";

const CARD = `_id, name, heading, icon, blurb, category, "slug": slug.current`;
const POST_CARD = `_id, title, tag, readTime, excerpt, publishedAt, "slug": slug.current`;
const STUDY_CARD = `_id, title, cardTitle, kicker, excerpt, image, "slug": slug.current`;
const PROJECT = `_id, name, category, tags, featured, image, isLogo, isGame, href, tech, description, "hasCaseStudy": defined(caseStudy)`;

/** Sections with their referenced documents filled in. An empty list means "show all". */
const SECTIONS = `sections[hidden != true]{
  ...,
  _type == "testimonialsSection" => {testimonials[]->{_id, name, role, quote, source, sourceUrl, verified}},
  _type == "gallerySection" => {photos[]->{_id, caption, image}},
  _type == "timelineSection" => {items[]->{_id, when, title, text}},
  _type == "pricingSection" => {plans[]->{_id, name, summary, prefix, price, suffix, features, button, highlighted}},
  _type == "taskGroupsSection" => {groups[]->{_id, title, icon, tone, tasks[]->{_id, title, "slug": service->slug.current}}},
  _type == "featuredProjectSection" => {project->{${PROJECT}}},
  _type == "projectsSection" => {"picked": projects[]->{${PROJECT}}, "all": select(count(projects) > 0 => [], *[_type == "project"] | order(order asc){${PROJECT}})},
  _type == "servicesSection" => {"list": select(count(services) > 0 => services[]->{${CARD}}, *[_type == "service" && category == ^.category] | order(order asc){${CARD}})},
  _type == "postsSection" => {"picked": posts[]->{${POST_CARD}}, "all": select(count(posts) > 0 => [], *[_type == "blogPost"] | order(publishedAt desc, _id asc){${POST_CARD}})},
  _type == "caseStudiesSection" => {"list": select(count(caseStudies) > 0 => caseStudies[]->{${STUDY_CARD}}, *[_type == "caseStudy"] | order(order asc){${STUDY_CARD}})}
}`;

export const SETTINGS_QUERY = defineQuery(`*[_type == "siteSettings" && _id == "siteSettings"][0]{
  ...,
  "cvUrl": cv.asset->url
}`);

export const NAV_SERVICES_QUERY = defineQuery(`*[_type == "service" && defined(slug.current)] | order(order asc){
  _id, name, category, blurb, "slug": slug.current
}`);

export const HOME_QUERY = defineQuery(`*[_type == "homePage" && _id == "homePage"][0]{seo, ${SECTIONS}}`);

/** Any page that is only sections: the "page" documents plus the three fixed pages. */
export const PAGE_QUERY = defineQuery(`*[(_type == "page" && slug.current == $slug) || (_type in ["aboutPage", "pricingPage", "contactPage"] && _id == $slug + "Page")][0]{
  _type, "title": select(_type == "page" => title), seo, ${SECTIONS}
}`);

export const SERVICE_QUERY = defineQuery(`*[_type == "service" && slug.current == $slug][0]{
  ..., related[]->{${CARD}}, "posts": *[_type == "blogPost" && references(^._id)]{${POST_CARD}}
}`);

export const NICHE_QUERY = defineQuery(`*[_type == "nichePage" && slug.current == $slug][0]{
  ..., services[]->{${CARD}, formService}, recommendedPost->{${POST_CARD}}, ${SECTIONS}
}`);

export const CASE_STUDY_QUERY = defineQuery(`*[_type == "caseStudy" && slug.current == $slug][0]`);

export const POST_QUERY = defineQuery(`*[_type == "blogPost" && slug.current == $slug][0]{
  ..., related[]->{${POST_CARD}}, services[]->{_id, name, formService, "slug": slug.current}
}`);

export const REDIRECT_QUERY = defineQuery(`*[_type == "redirect" && source == $source][0]{destination, permanent}`);

/** Every public address. Feeds the sitemaps, llms.txt and the list of pages to prebuild. */
export const INDEX_QUERY = defineQuery(`*[
  _type in ["homePage", "aboutPage", "pricingPage", "contactPage"] ||
  (_type in ["page", "service", "nichePage", "caseStudy", "blogPost"] && defined(slug.current))
] | order(_type asc, coalesce(order, 99) asc, coalesce(name, title, "") asc){
  _id, _type, _updatedAt, "slug": slug.current, "title": coalesce(name, cardTitle, title), "text": coalesce(blurb, excerpt), category,
  "hidden": seo.noindex == true
}`);

export const SEARCH_PROJECTS_QUERY = defineQuery(`*[_type == "project"] | order(order asc){name, href, category, description, tech}`);

export const LEAD_BOARD_QUERY = defineQuery(`*[_type == "leadBoardDemo" && _id == "leadBoardDemo"][0]`);
export const TOOLS_QUERY = defineQuery(`*[_type == "tool"] | order(order asc)`);
export const GAMES_QUERY = defineQuery(`*[_type == "project" && isGame == true && href match "http*"] | order(order asc){name, href}`);
export const ASKS_QUERY = defineQuery(`*[_type == "askCard"] | order(order asc)`);
export const FUN_QUERY = defineQuery(`*[_type == "funRequest"] | order(order asc)`);
export const DEMO_HOMES_QUERY = defineQuery(`*[_type == "demoHome"] | order(order asc)`);
