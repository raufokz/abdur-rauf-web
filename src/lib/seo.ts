import type { Metadata } from "next";
import { imageUrl } from "@/sanity/image";
import type { Seo } from "@/sanity/types";
import { absolute } from "./site";

type Options = { seo: Seo | null | undefined; path: string; title: string | null | undefined; description?: string | null; article?: { published?: string | null; modified?: string } };

/** Title, description, canonical address and share cards for one page. */
export function pageMetadata({ seo, path, description, article, ...options }: Options): Metadata {
  const title = options.title ?? "Abdur Rauf";
  const fullTitle = seo?.title ?? `${title} | Abdur Rauf`;
  const text = seo?.description ?? description ?? undefined;
  const url = seo?.canonical ?? absolute(path);
  const image = imageUrl(seo?.ogImage, 1200) ?? `/api/og?title=${encodeURIComponent(title)}`;
  const shared = { title: fullTitle, description: text };
  return {
    ...shared,
    alternates: { canonical: url },
    ...(seo?.noindex && { robots: { index: false, follow: true } }),
    openGraph: {
      ...shared,
      url,
      siteName: "Abdur Rauf",
      locale: "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
      ...(article ? { type: "article", publishedTime: article.published ?? undefined, modifiedTime: article.modified } : { type: "website" }),
    },
    twitter: { card: "summary_large_image", ...shared, images: [image] },
  };
}
