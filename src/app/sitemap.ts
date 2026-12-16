import type { MetadataRoute } from "next";
import { isHiddenCaseStudy } from "@/lib/hidden";
import { getIndex } from "@/lib/pages";
import { absolute, pathOf } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await getIndex())
    .filter((d) => !d.hidden && !(d._type === "caseStudy" && isHiddenCaseStudy(d.slug)))
    .map((d) => ({ url: absolute(pathOf(d)), lastModified: d._updatedAt || undefined }))
    .sort((a, b) => a.url.localeCompare(b.url));
}
