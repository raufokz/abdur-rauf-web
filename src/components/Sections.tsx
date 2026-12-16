import dynamic from "next/dynamic";
import { toPlainText, type PortableTextBlock } from "next-sanity";
import { isHiddenCaseStudy, isHiddenProject } from "@/lib/hidden";
import type { PAGE_QUERY_RESULT } from "@/sanity/types";
import { Grid, InfoCard, PostCard, PostGrid, ProjectCard, ServiceGrid, StudyGrid } from "./cards";
import { FilterList } from "./FilterList";
import { Audience } from "./fun/Audience";
import { Flip } from "./fun/Flip";
import { Typed } from "./fun/Typed";
import { LeadForm } from "./LeadForm";
import { Picture } from "./Picture";
import { RichText } from "./RichText";
import { Buttons, FaqList, Heading, Particles } from "./Section";
import { getSettings } from "./settings";
import { SmartLink } from "./SmartLink";
import { Widget } from "./Widgets";

// Loaded as separate files, only by pages that use them.
const Checklist = dynamic(() => import("./fun/Checklist").then((m) => m.Checklist));
const DotPortrait = dynamic(() => import("./fun/DotPortrait").then((m) => m.DotPortrait));
const Gallery = dynamic(() => import("./fun/Gallery").then((m) => m.Gallery));
const ProcessTabs = dynamic(() => import("./fun/ProcessTabs").then((m) => m.ProcessTabs));
const Slider = dynamic(() => import("./fun/Slider").then((m) => m.Slider));

export type Section = NonNullable<NonNullable<PAGE_QUERY_RESULT>["sections"]>[number];
type Of<T extends Section["_type"]> = Extract<Section, { _type: T }>;

const PROJECT_FILTERS = [
  { value: "realestate", label: "Real estate" },
  { value: "php", label: "Laravel / PHP" },
  { value: "wordpress", label: "WordPress" },
  { value: "js", label: "React / Angular / JS" },
  { value: "business", label: "Business & travel" },
  { value: "fun", label: "Games & fun" },
];
const TONES: Record<string, string> = { orange: "bg-accent-soft", grey: "bg-tile", mint: "bg-mint", yellow: "bg-yellow" };

async function Hero({ section, home }: { section: Of<"heroSection">; home?: boolean }) {
  const settings = await getSettings();
  const promote = home ? settings?.recruiterButton?.href : null;
  const dots = section.imageStyle === "dots";
  // Editors can set trust points per page; on the home page fall back to the site-wide list.
  const trustPoints = section.trustPoints?.length ? section.trustPoints : home ? settings?.serviceTrustPoints : null;
  const availability = settings?.showAvailability ? settings.availability : null;
  const location = settings?.location;
  const picture = (
    <Picture
      image={section.image}
      width={900}
      sizes="(min-width: 1024px) 420px, 100vw"
      preload
      className={dots ? "aspect-[4/5] w-full object-cover" : "drift studio-card aspect-square rotate-2 object-cover p-3"}
    />
  );
  return (
    <div className={section.image ? "grid items-center gap-12 lg:grid-cols-[1.3fr_1fr]" : "max-w-4xl"}>
      <div>
        {(availability || location) && (
          <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            {availability && (
              <span className="status-pill">
                <span className="status-dot" aria-hidden="true" />
                {availability}
              </span>
            )}
            {location && <span className="status-meta">{location}</span>}
          </div>
        )}
        {home && <Audience />}
        <Heading {...section} as="h1" />
        {section.typedPhrases && <p className="mt-5 text-lg">I&apos;m a <Typed phrases={section.typedPhrases} /></p>}
        <Buttons buttons={section.buttons} promote={promote} />
        {trustPoints && trustPoints.length > 0 && (
          <ul className="mt-7 flex flex-wrap gap-2">
            {trustPoints.map((t) => (
              <li key={t} className="trust-chip"><span aria-hidden="true">✓</span>{t}</li>
            ))}
          </ul>
        )}
        {home && (
          <a href="#work" className="scroll-cue mt-9 hidden w-fit items-center gap-3 text-sm text-muted lg:flex">
            <span className="scroll-mouse" aria-hidden="true" />
            Scroll to explore the work
          </a>
        )}
      </div>
      {section.image ? (
        <div className="hero-portrait relative mx-auto w-full max-w-md">
          {dots && <div className="hero-grid" aria-hidden="true" />}
          {dots ? (
            <>
              <DotPortrait>{picture}</DotPortrait>
              {section.floatingLabels?.map((label) => (
                <span key={label} className="floating-label" aria-hidden="true">{label}</span>
              ))}
            </>
          ) : (
            picture
          )}
        </div>
      ) : null}
    </div>
  );
}

function Projects({ section }: { section: Of<"projectsSection"> }) {
  const picked = section.picked?.filter((p) => p !== null && !isHiddenProject(p));
  if (picked?.length) {
    return (
      <>
        <Slider label="Selected projects">{picked.map((p) => <li key={p._id}><ProjectCard project={p} /></li>)}</Slider>
        <p className="mt-10"><SmartLink href="/projects" className="btn btn-ink">Show all projects</SmartLink></p>
      </>
    );
  }
  const all = [...section.all].filter((p) => !isHiddenProject(p)).sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false));
  return (
    <FilterList
      param="filter"
      noun="projects"
      searchLabel="Search by name, tech or topic"
      filters={PROJECT_FILTERS}
      items={all.map((p) => ({
        id: p._id,
        tags: p.tags ?? [],
        text: [p.name, p.category, p.description, ...(p.tech ?? [])].join(" "),
        node: <ProjectCard project={p} />,
      }))}
    />
  );
}

function Posts({ section }: { section: Of<"postsSection"> }) {
  if (section.picked?.length) return <PostGrid posts={section.picked} />;
  // "GEO · AEO" counts as two tags.
  const tagsOf = (tag: string | null) => tag?.split(" · ") ?? [];
  const tags = [...new Set(section.all.flatMap((p) => tagsOf(p.tag)))];
  return (
    <FilterList
      param="tag"
      noun="guides"
      filters={tags.map((t) => ({ value: t, label: t }))}
      items={section.all.map((p) => ({ id: p._id, tags: tagsOf(p.tag), text: "", node: <PostCard post={p} /> }))}
    />
  );
}

function Body({ section }: { section: Section }) {
  switch (section._type) {
    case "introSection":
      return <div className="prose lit max-w-5xl font-display text-[clamp(22px,3vw,38px)] leading-snug [&_strong]:text-accent-ink"><RichText value={section.body} inlineParagraphs /></div>;
    case "marqueeSection":
      return (
        <div className="marquee">
          <div>
            {/* The second copy makes the loop seamless. */}
            {[false, true].map((copy) => (
              <ul key={String(copy)} aria-hidden={copy || undefined}>
                {section.words?.map((w) => <li key={w} className="pill px-4 py-2 text-sm font-medium">{w}</li>)}
              </ul>
            ))}
          </div>
        </div>
      );
    case "richTextSection": {
      if (section.checklist) {
        const isItem = (b: NonNullable<typeof section.body>[number]) => b._type === "block" && b.listItem;
        return (
          <div className="prose max-w-3xl">
            <RichText value={section.body?.filter((b) => !isItem(b))} />
            <Checklist items={section.body?.filter(isItem).map((b) => toPlainText([b as PortableTextBlock])) ?? []} />
          </div>
        );
      }
      return (
        <div className="prose max-w-3xl">
          <RichText value={section.body} />
          <Picture image={section.image} width={1000} sizes="(min-width: 1024px) 760px, 100vw" className="drift mt-6 rounded-card" />
        </div>
      );
    }
    case "cardsSection":
      if (section.flip) {
        return (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {section.cards?.map((c, i) => (
              <li key={c._key}>
                <Flip
                  tone={Object.values(TONES)[i % 4]!}
                  front={<><span className="text-4xl" aria-hidden="true">{c.icon}</span><span className="kicker mt-4 mb-2">{c.label}</span><b className="font-display text-xl">{c.title}</b></>}
                  back={<span>{c.text}</span>}
                />
              </li>
            ))}
          </ul>
        );
      }
      return <Grid>{section.cards?.map((c) => <li key={c._key}><InfoCard {...c} title={c.title} /></li>)}</Grid>;
    case "processSection":
      return (
        <>
          <ProcessTabs steps={section.steps ?? []} />
          <ul className="mt-5 flex flex-wrap gap-3 empty:hidden">
            {section.showUptime && <li className="pill px-4 py-2">Uptime: {section.uptime}</li>}
            {section.showResponseTime && <li className="pill px-4 py-2">Average response: {section.responseTime}</li>}
            {section.showLighthouse && <li className="pill px-4 py-2">Lighthouse: {section.lighthouseScore}</li>}
          </ul>
        </>
      );
    case "stepsSection":
      return (
          <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {section.steps?.map((s, i) => (
              <li key={s._key} className="studio-card p-6">
                <span className="kicker" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="text-xl">{s.title}</h3>
                <p className="mt-2 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
      );
    case "faqSection":
      return <FaqList faqs={section.faqs?.map((f) => ({ ...f, answer: <RichText value={f.answer} /> })) ?? []} />;
    case "formSection":
      return <LeadForm formId={section.formId ?? "lead"} heading={section.heading} intro={section.intro} service={section.service} subject={section.subject} buttonLabel={section.buttonLabel} />;
    case "gallerySection":
      return (
        <Gallery
          photos={(section.photos ?? []).flatMap((p) =>
            p
              ? [{
                  id: p._id,
                  caption: p.caption,
                  small: <Picture image={p.image} width={600} sizes="(min-width: 1024px) 220px, 50vw" className="aspect-[4/5] w-full rounded-xl object-cover" />,
                  large: <Picture image={p.image} width={1400} sizes="90vw" />,
                }]
              : [],
          )}
        />
      );
    case "testimonialsSection":
      return (
        <Slider label="Testimonials">
          {section.testimonials?.map(
            (t) =>
              t && (
                <li key={t._id}>
                <figure className="studio-card h-full p-6">
                  {t.verified && <p role="img" aria-label="5 out of 5 stars" className="mb-3 text-accent-ink">★★★★★</p>}
                  <blockquote>“{t.quote}”</blockquote>
                  <figcaption className="mt-4 text-sm text-muted">
                    <b className="text-ink">{t.name}</b> · {t.role}
                    {t.source && <span className="block">{t.sourceUrl ? <SmartLink href={t.sourceUrl} className="underline">{t.source}</SmartLink> : t.source}</span>}
                  </figcaption>
                </figure>
                </li>
              ),
          )}
        </Slider>
      );
    case "projectsSection":
      return <Projects section={section} />;
    case "featuredProjectSection":
      return section.project && !isHiddenProject(section.project) ? <div className="max-w-md"><ProjectCard project={section.project} /></div> : null;
    case "servicesSection":
      return <ServiceGrid services={section.list ?? []} />;
    case "postsSection":
      return <Posts section={section} />;
    case "caseStudiesSection":
      return <StudyGrid studies={section.list ?? []} />;
    case "pricingSection":
      return (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {section.plans?.map(
            (p) =>
              p && (
                <li key={p._id} className={`studio-card flex flex-col p-6 ${p.highlighted ? "bg-yellow" : ""}`}>
                  {p.highlighted && <span className="kicker">Most requested</span>}
                  <h3 className="text-xl">{p.name}</h3>
                  <p className="mt-2 text-sm text-muted">{p.summary}</p>
                  <p className="my-4 font-display text-4xl font-bold">
                    {p.prefix && <span className="text-sm font-normal">{p.prefix} </span>}
                    {p.price} {p.suffix && <span className="text-sm font-normal">{p.suffix}</span>}
                  </p>
                  <ul className="mb-6 space-y-1 text-sm">{p.features?.map((f) => <li key={f}>✓ {f}</li>)}</ul>
                  {p.button?.href && <SmartLink href={p.button.href} className={`btn mt-auto btn-${p.button.look ?? "ghost"}`}>{p.button.label}</SmartLink>}
                </li>
              ),
          )}
        </ul>
      );
    case "taskGroupsSection":
      return (
        <>
          <div className="stack-cards grid gap-5 sm:grid-cols-2">
            {section.groups?.map(
              (g) =>
                g && (
                  <div key={g._id} className={`studio-card p-6 ${TONES[g.tone ?? ""] ?? ""}`}>
                    <h3 className="text-xl"><span aria-hidden="true">{g.icon}</span> {g.title}</h3>
                    <ul className="mt-4 space-y-2">
                      {g.tasks?.map((t) => t && <li key={t._id}><SmartLink href={`/services/${t.slug}`} className="underline decoration-1 underline-offset-4 hover:decoration-2">{t.title}</SmartLink></li>)}
                    </ul>
                  </div>
                ),
            )}
          </div>
          {section.flow && (
            <div className="mt-10">
              <h3 className="mb-5 text-2xl">How a lead moves through the system I run</h3>
              <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                {section.flow.map((s, i) => (
                  <li key={s._key} className="border-l-2 border-accent pl-4">
                    <b className="block">{i + 1}. {s.title}</b>
                    <span className="text-sm text-muted">{s.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      );
    case "timelineSection":
      return (
        <ol className="timeline max-w-3xl">
          {section.items?.map(
            (t) =>
              t && (
                <li key={t._id} className="relative pb-8 pl-8 before:absolute before:top-2 before:-left-[7px] before:size-3 before:rounded-full before:bg-accent">
                  <span className="kicker mb-1">{t.when}</span>
                  <h3 className="text-xl">{t.title}</h3>
                  <p className="mt-1 text-muted">{t.text}</p>
                </li>
              ),
          )}
        </ol>
      );
    case "widgetSection":
      return <Widget widget={section.widget} />;
    default:
      return null;
  }
}

export function Sections({ sections, home }: { sections: Section[]; home?: boolean }) {
  return sections.map((section, i) => {
    // A case-studies section with only hidden studies shows nothing, not even its heading.
    if (section._type === "caseStudiesSection" && !(section.list ?? []).some((s) => s && !isHiddenCaseStudy(s.slug))) return null;
    const id = ("anchor" in section && section.anchor) || undefined;
    if (section._type === "heroSection") {
      return <section key={section._key} id={id} data-hero className="wrap relative isolate pt-12 pb-10"><Particles /><Hero section={section} home={home && i === 0} /></section>;
    }
    if (section._type === "ctaSection") {
      return (
        <section key={section._key} id={id} className="wrap section-tight">
          {section.heading ? (
            <div className="studio-card bg-accent-soft p-8 sm:p-12"><Heading {...section} /><Buttons buttons={section.buttons} /></div>
          ) : (
            <Buttons buttons={section.buttons} />
          )}
        </section>
      );
    }
    // The form shows its own heading.
    const showHeading = "heading" in section && section._type !== "formSection";
    // A section without a heading continues the one before it.
    const continues = i > 0 && !("heading" in section && section.heading);
    // The contact block on a page sits on a dark sheet, like the footer it leads into.
    const sheet = section._type === "widgetSection" && section.widget === "contact" && i === sections.length - 1;
    return (
      <section key={section._key} id={id} className={sheet ? "sheet section" : `wrap ${continues ? "section-tight" : "section"}`}>
        <div className={sheet ? "wrap" : "contents"}>
          {showHeading && <Heading {...section} />}
          <Body section={section} />
        </div>
      </section>
    );
  });
}
