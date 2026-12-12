import type { Metadata } from "next";
import { cache } from "react";
import { PageView } from "@/components/PageView";
import { redirectOrNotFound, slugsOf } from "@/lib/pages";
import { pageMetadata } from "@/lib/seo";
import { titleOf } from "@/lib/site";
import { sanityFetch } from "@/sanity/fetch";
import { PAGE_QUERY } from "@/sanity/queries";

type Props = { params: Promise<{ slug: string }> };

const getPage = cache(async (slug: string) => {
  const page = await sanityFetch(PAGE_QUERY, { slug });
  return page && { ...page, path: `/${slug}`, title: titleOf(page) };
});

export async function generateStaticParams() {
  return [{ slug: "about" }, { slug: "pricing" }, { slug: "contact" }, ...(await slugsOf("page"))];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage((await params).slug);
  return page ? pageMetadata(page) : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const page = (await getPage(slug)) ?? (await redirectOrNotFound(`/${slug}`));
  return <PageView path={page.path} title={page.title} seo={page.seo} sections={page.sections ?? []} />;
}
