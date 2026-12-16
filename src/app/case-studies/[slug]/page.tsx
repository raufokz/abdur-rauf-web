import type { Metadata } from "next";
import { cache } from "react";
import { Article, LinkList, SideCard, Updated } from "@/components/Article";
import { JsonLd } from "@/components/JsonLd";
import { LeadForm } from "@/components/LeadForm";
import { RichText } from "@/components/RichText";
import { isHiddenCaseStudy } from "@/lib/hidden";
import { breadcrumb, creativeWork, graph, webPage } from "@/lib/jsonld";
import { redirectOrNotFound, slugsOf } from "@/lib/pages";
import { pageMetadata } from "@/lib/seo";
import { sanityFetch } from "@/sanity/fetch";
import { CASE_STUDY_QUERY } from "@/sanity/queries";

type Props = { params: Promise<{ slug: string }> };
const getStudy = cache((slug: string) => sanityFetch(CASE_STUDY_QUERY, { slug }));

export const generateStaticParams = () => slugsOf("caseStudy");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (isHiddenCaseStudy(slug)) return {};
  const c = await getStudy(slug);
  return c ? pageMetadata({ seo: c.seo, path: `/case-studies/${slug}`, title: c.title, description: c.excerpt }) : {};
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const path = `/case-studies/${slug}`;
  if (isHiddenCaseStudy(slug)) await redirectOrNotFound(path);
  const c = (await getStudy(slug)) ?? (await redirectOrNotFound(path));
  const name = c.cardTitle ?? c.title;
  const crumbs = [{ name: "Home", path: "/" }, { name: "Case studies", path: "/case-studies" }, { name, path }];
  return (
    <>
      <JsonLd
        data={graph([
          webPage(path, c.seo?.title ?? c.title, c.seo?.description, "WebPage", c._updatedAt),
          creativeWork(path, c.title, c.seo?.description),
          breadcrumb(crumbs),
        ])}
      />
      <Article
        crumbs={crumbs}
        hero={{ kicker: c.kicker, heading: c.title, intro: c.lede }}
        aside={
          <>
            <LeadForm compact formId={`lead-${slug}`} heading="Ask a question" intro="I reply within one business day." subject={`Enquiry: ${name}`} />
            {c.relatedLinks?.length ? (
              <SideCard title="Related">
                <LinkList links={c.relatedLinks.map((l) => ({ key: l._key, href: l.href ?? "/", label: l.label }))} />
              </SideCard>
            ) : null}
          </>
        }
        cta={{ heading: c.ctaHeading, text: c.ctaText, href: "/contact" }}
      >
        <Updated date={c._updatedAt} />
        <div className="prose"><RichText value={c.body} /></div>
      </Article>
    </>
  );
}
