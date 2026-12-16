import type { Metadata } from "next";
import { cache } from "react";
import { Article, ArticleHeading, Disclaimer, LinkList, QuickAnswer, SideCard, TrialCard, Updated } from "@/components/Article";
import { PostGrid, ServiceGrid } from "@/components/cards";
import { JsonLd } from "@/components/JsonLd";
import { LeadForm } from "@/components/LeadForm";
import { headingsOf, RichText } from "@/components/RichText";
import { FaqList } from "@/components/Section";
import { getSettings } from "@/components/settings";
import { SmartLink } from "@/components/SmartLink";
import { isHiddenCaseStudyPath } from "@/lib/hidden";
import { breadcrumb, faqPage, graph, service as serviceNode, webPage } from "@/lib/jsonld";
import { redirectOrNotFound, slugsOf } from "@/lib/pages";
import { pageMetadata } from "@/lib/seo";
import { sanityFetch } from "@/sanity/fetch";
import { SERVICE_QUERY } from "@/sanity/queries";

type Props = { params: Promise<{ slug: string }> };
const getService = cache((slug: string) => sanityFetch(SERVICE_QUERY, { slug }));

export const generateStaticParams = () => slugsOf("service");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = await getService(slug);
  return s ? pageMetadata({ seo: s.seo, path: `/services/${slug}`, title: s.heading, description: s.blurb }) : {};
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const path = `/services/${slug}`;
  const [found, settings] = await Promise.all([getService(slug), getSettings()]);
  const s = found ?? (await redirectOrNotFound(path));
  const realtor = s.category === "realtor";
  const quote = s.formService ? `/contact?service=${encodeURIComponent(s.formService)}` : "/contact";
  const crumbs = [{ name: "Home", path: "/" }, { name: "Services", path: "/services" }, { name: s.name, path }];
  const toc = [
    ...(s.sections ?? []).flatMap((x) => (x.anchor && x.heading ? [{ id: x.anchor, title: x.heading }] : [])),
    ...headingsOf(s.body),
    ...(s.steps?.length ? [{ id: "process", title: "How it works" }] : []),
    ...(s.faqs?.length ? [{ id: "faq", title: "FAQ" }] : []),
  ];
  const related = (s.relatedLinks ?? []).filter((l) => !isHiddenCaseStudyPath(l.href));

  return (
    <>
      <JsonLd
        data={graph([
          webPage(path, s.seo?.title ?? s.heading, s.seo?.description, "WebPage", s._updatedAt),
          serviceNode(path, s.name, s.seo?.description, realtor),
          breadcrumb(crumbs),
          faqPage(path, s.faqs),
        ])}
      />
      <Article
        crumbs={crumbs}
        hero={{ kicker: realtor ? "Service · For U.S. Realtors" : "Service", heading: s.heading, intro: s.lede }}
        heroExtra={
          <>
            <div className="mt-8 flex flex-wrap gap-3">
              <SmartLink href={quote} className="btn btn-accent">Get a free quote</SmartLink>
              <SmartLink href="/pricing" className="btn btn-ghost">See pricing</SmartLink>
            </div>
            {realtor && (
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
                {settings?.serviceTrustPoints?.map((t) => <li key={t}>✓ {t}</li>)}
              </ul>
            )}
          </>
        }
        heroAside={
          s.bullets?.length ? (
            <div className="studio-card bg-yellow p-6">
              <p className="kicker">{s.icon} {s.name}</p>
              <h2 className="mb-4 text-2xl">What you get</h2>
              <ul className="space-y-2">{s.bullets.map((b) => <li key={b}>✓ {b}</li>)}</ul>
            </div>
          ) : undefined
        }
        aside={
          <>
            <LeadForm
              compact
              formId={`lead-${slug}`}
              service={s.formService}
              subject={`Service enquiry: ${s.name}`}
              heading={realtor ? "Get a free quote" : "Ask a question"}
              intro={realtor ? "Describe your goal, I reply within one business day." : "I reply within one business day."}
            />
            {toc.length > 1 && (
              <SideCard title="On this page">
                <LinkList links={toc.map((t) => ({ key: t.id, href: `#${t.id}`, label: t.title }))} />
              </SideCard>
            )}
            {related.length ? (
              <SideCard title="Related">
                <LinkList links={related.map((l) => ({ key: l._key, href: l.href ?? "/", label: l.label }))} />
              </SideCard>
            ) : null}
            {realtor && <TrialCard />}
          </>
        }
        cta={{ heading: s.ctaHeading, text: s.ctaText, href: quote }}
      >
        <QuickAnswer title="Quick answer" text={s.quickAnswer} />
        <Updated date={s._updatedAt} />
        <div className="prose"><RichText value={s.body} /></div>
        {s.sections?.map((x) => (
          <section key={x._key}>
            <ArticleHeading id={x.anchor}>{x.heading}</ArticleHeading>
            <div className="prose"><RichText value={x.body} /></div>
          </section>
        ))}
        {s.steps?.length ? (
          <>
            <ArticleHeading id="process">How it works</ArticleHeading>
            <ol className="space-y-4">
              {s.steps.map((x, i) => (
                <li key={x._key} className="border-l-2 border-accent pl-4">
                  <b className="block">{i + 1}. {x.title}</b>
                  <span className="text-muted">{x.text}</span>
                </li>
              ))}
            </ol>
          </>
        ) : null}
        {s.faqs?.length ? (
          <>
            <ArticleHeading id="faq">Frequently asked questions</ArticleHeading>
            <FaqList faqs={s.faqs.map((f) => ({ ...f, answer: <RichText value={f.answer} /> }))} />
          </>
        ) : null}
        {realtor && <Disclaimer />}
        {realtor && s.posts.length > 0 && (
          <>
            <ArticleHeading>Guides on this topic</ArticleHeading>
            <PostGrid posts={s.posts} wide />
          </>
        )}
        {s.related?.length ? (
          <>
            <ArticleHeading>Related services</ArticleHeading>
            <ServiceGrid services={s.related} wide />
          </>
        ) : null}
      </Article>
    </>
  );
}
