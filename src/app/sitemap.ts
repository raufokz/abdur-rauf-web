import type { MetadataRoute } from "next";
import { getIndex } from "@/lib/pages";
import { absolute, pathOf } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await getIndex())
    .filter((d) => !d.hidden)
    .map((d) => ({ url: absolute(pathOf(d)), lastModified: d._updatedAt || undefined }))
    .sort((a, b) => a.url.localeCompare(b.url));
}
