import type { Metadata } from "next";
import { cache } from "react";
import { Article, ArticleHeading, Disclaimer, QuickAnswer, TrialCard, Updated } from "@/components/Article";
import { Grid, InfoCard, PostGrid, ServiceGrid } from "@/components/cards";
import { JsonLd } from "@/components/JsonLd";
import { LeadForm } from "@/components/LeadForm";
import { RichText } from "@/components/RichText";
import { FaqList } from "@/components/Section";
import { Sections } from "@/components/Sections";
import { getSettings, whatsappLink } from "@/components/settings";
import { SmartLink } from "@/components/SmartLink";
import { breadcrumb, faqPage, graph, webPage } from "@/lib/jsonld";
import { redirectOrNotFound, slugsOf } from "@/lib/pages";
import { pageMetadata } from "@/lib/seo";
import { sanityFetch } from "@/sanity/fetch";
import { NICHE_QUERY } from "@/sanity/queries";

type Props = { params: Promise<{ slug: string }> };
const getNiche = cache((slug: string) => sanityFetch(NICHE_QUERY, { slug }));

export const generateStaticParams = () => slugsOf("nichePage");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const n = await getNiche(slug);
  return n ? pageMetadata({ seo: n.seo, path: `/for/${slug}`, title: n.heading, description: n.lede }) : {};
}

export default async function NichePage({ params }: Props) {
  const { slug } = await params;
  const path = `/for/${slug}`;
  const [found, settings] = await Promise.all([getNiche(slug), getSettings()]);
  const n = found ?? (await redirectOrNotFound(path));
  const whatsapp = whatsappLink(settings);
  const crumbs = [{ name: "Home", path: "/" }, { name: "For Realtors", path: "/for-realtors" }, { name: n.name, path }];
  return (
    <>
      <JsonLd
        data={graph([
          webPage(path, n.seo?.title ?? n.heading, n.seo?.description, "WebPage", n._updatedAt),
          breadcrumb(crumbs),
          faqPage(path, n.faqs),
        ])}
      />
      <Article
        crumbs={crumbs}
        hero={{ kicker: n.kicker, heading: n.heading, intro: n.lede }}
        heroExtra={
          <div className="mt-8 flex flex-wrap gap-3">
            <SmartLink href="/contact" className="btn btn-accent">Get a free quote</SmartLink>
            {whatsapp && <SmartLink href={whatsapp} className="btn btn-whatsapp">WhatsApp me</SmartLink>}
          </div>
        }
        aside={
          <>
            <LeadForm compact formId={`lead-${slug}`} service={n.services?.[0]?.formService} subject={`Niche page enquiry: ${n.name}`} intro="I reply within one business day." />
            <TrialCard />
          </>
        }
        cta={{ heading: n.ctaHeading, text: n.ctaText, href: "/contact" }}
      >
        <QuickAnswer title="Quick answer" text={n.quickAnswer} />
        <Updated date={n._updatedAt} />
        {n.sections && (
          <div className="[&_.section]:py-6 [&_.wrap]:px-0">
            <Sections sections={n.sections} />
          </div>
        )}
        {n.points?.length ? (
          <>
            <ArticleHeading>What I can take off your plate</ArticleHeading>
            <Grid wide>{n.points.map((p) => <li key={p._key}><InfoCard title={p.title} text={p.text} /></li>)}</Grid>
          </>
        ) : null}
        {n.services?.length ? (
          <>
            <ArticleHeading>Most relevant services</ArticleHeading>
            <ServiceGrid services={n.services} wide />
          </>
        ) : null}
        {n.faqs?.length ? (
          <>
            <ArticleHeading id="faq">Questions</ArticleHeading>
            <FaqList faqs={n.faqs.map((f) => ({ ...f, answer: <RichText value={f.answer} /> }))} />
          </>
        ) : null}
        <Disclaimer />
        {n.recommendedPost && (
          <>
            <ArticleHeading>Recommended reading</ArticleHeading>
            <PostGrid posts={[n.recommendedPost]} wide />
          </>
        )}
      </Article>
    </>
  );
}
