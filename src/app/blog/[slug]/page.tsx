import type { Metadata } from "next";
import Image from "next/image";
import { cache } from "react";
import { Article, ArticleHeading, LinkList, QuickAnswer, SideCard } from "@/components/Article";
import { PostGrid } from "@/components/cards";
import { JsonLd } from "@/components/JsonLd";
import { LeadForm } from "@/components/LeadForm";
import { headingsOf, RichText } from "@/components/RichText";
import { FaqList } from "@/components/Section";
import { getSettings } from "@/components/settings";
import { SmartLink } from "@/components/SmartLink";
import { blogPosting, breadcrumb, faqPage, graph, webPage } from "@/lib/jsonld";
import { redirectOrNotFound, slugsOf } from "@/lib/pages";
import { pageMetadata } from "@/lib/seo";
import { sanityFetch } from "@/sanity/fetch";
import { POST_QUERY } from "@/sanity/queries";

type Props = { params: Promise<{ slug: string }> };
const getPost = cache((slug: string) => sanityFetch(POST_QUERY, { slug }));

export const generateStaticParams = () => slugsOf("blogPost");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return {};
  const article = { published: p.publishedAt, modified: p._updatedAt };
  return pageMetadata({ seo: p.seo, path: `/blog/${slug}`, title: p.title, description: p.excerpt, article });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const path = `/blog/${slug}`;
  const [found, settings] = await Promise.all([getPost(slug), getSettings()]);
  const p = found ?? (await redirectOrNotFound(path));
  const crumbs = [{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }, { name: p.title, path }];
  const toc = headingsOf(p.body);
  const description = p.seo?.description ?? p.excerpt;
  const image = `/api/og?title=${encodeURIComponent(p.title ?? "")}`;
  return (
    <>
      <JsonLd
        data={graph([
          webPage(path, p.seo?.title ?? p.title, description, "WebPage", p._updatedAt),
          blogPosting(path, { title: p.title, description, published: p.publishedAt, modified: p._updatedAt, image }),
          breadcrumb(crumbs),
          faqPage(path, p.faqs),
        ])}
      />
      <Article
        crumbs={crumbs}
        hero={{ kicker: [p.tag, p.readTime && `${p.readTime} read`].filter(Boolean).join(" · "), heading: p.title }}
        heroExtra={
          <p className="mt-6 text-sm text-muted">
            By Abdur Rauf · Published <time dateTime={p.publishedAt}>{p.publishedAt}</time>
            {p._updatedAt && <> · Updated <time dateTime={p._updatedAt}>{p._updatedAt.slice(0, 10)}</time></>}
          </p>
        }
        aside={
          <>
            {toc.length > 1 && (
              <SideCard title="In this guide">
                <LinkList links={toc.map((t) => ({ key: t.id, href: `#${t.id}`, label: t.title }))} />
              </SideCard>
            )}
            <LeadForm
              compact
              formId={`lead-blog-${slug}`}
              heading="Want this done for you?"
              intro="Tell me your goal, I reply within one business day."
              service={p.services?.[0]?.formService}
              subject={`Blog enquiry: ${p.title}`}
            />
            {p.services?.length ? (
              <SideCard title="Related services">
                <LinkList links={p.services.map((s) => ({ key: s._id, href: `/services/${s.slug}`, label: s.name }))} />
              </SideCard>
            ) : null}
          </>
        }
        cta={{ heading: settings?.postCtaHeading, text: settings?.postCtaText, href: "/contact?service=Free%20website%20audit" }}
      >
        <QuickAnswer title="Short answer" text={p.quickAnswer} />
        <article className="prose"><RichText value={p.body} /></article>
        {p.faqs?.length ? (
          <>
            <ArticleHeading id="faq">Frequently asked questions</ArticleHeading>
            <FaqList faqs={p.faqs.map((f) => ({ ...f, answer: <RichText value={f.answer} /> }))} />
          </>
        ) : null}
        <div className="studio-card mt-10 flex items-center gap-5 p-6">
          <Image src="/avatar.jpg" alt="Abdur Rauf" width={64} height={64} className="rounded-full" />
          <p className="text-sm">
            <b className="block text-base">Abdur Rauf</b>
            {settings?.authorBio} <SmartLink href="/about" className="underline">About me</SmartLink>
          </p>
        </div>
        {p.related?.length ? (
          <>
            <ArticleHeading>Keep reading</ArticleHeading>
            <PostGrid posts={p.related} wide />
          </>
        ) : null}
      </Article>
    </>
  );
}
