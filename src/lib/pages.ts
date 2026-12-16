import { notFound, permanentRedirect, redirect } from "next/navigation";
import { cache } from "react";
import { sanityFetch } from "@/sanity/fetch";
import { INDEX_QUERY, REDIRECT_QUERY } from "@/sanity/queries";
import { isHiddenCaseStudy } from "./hidden";

export const getIndex = cache(() => sanityFetch(INDEX_QUERY));

/** The addresses of every document of one type, for prebuilding. Hidden case studies are never prebuilt. */
export async function slugsOf(type: string) {
  return (await getIndex()).flatMap((d) =>
    d._type === type && d.slug && !(type === "caseStudy" && isHiddenCaseStudy(d.slug)) ? [{ slug: d.slug }] : [],
  );
}

/** Follows a Redirect made in Studio, or shows the 404 page. */
export async function redirectOrNotFound(path: string): Promise<never> {
  const found = await sanityFetch(REDIRECT_QUERY, { source: path });
  if (found?.destination) (found.permanent === false ? redirect : permanentRedirect)(found.destination);
  notFound();
}
