import type { ReactNode } from "react";
import { isHiddenCaseStudy } from "@/lib/hidden";
import { Picture } from "./Picture";
import { SmartLink } from "./SmartLink";
import type { ImageValue } from "@/sanity/image";

type Text = string | null | undefined;
type InfoProps = { icon?: Text; label?: Text; title: Text; text?: Text; href?: Text; linkLabel?: Text; children?: ReactNode };

/** The standard card. With a link, the whole card is clickable. */
export function InfoCard({ icon, label, title, text, href, linkLabel, children }: InfoProps) {
  return (
    <div className="studio-card relative h-full p-6 transition-transform has-[a:hover]:-translate-y-1">
      {icon && <span className="mb-3 block text-3xl" aria-hidden="true">{icon}</span>}
      {label && <span className="kicker mb-2">{label}</span>}
      <h3 className="text-xl">
        {href ? <SmartLink href={href} className="after:absolute after:inset-0">{title}</SmartLink> : title}
      </h3>
      {text && <p className="mt-2 text-sm text-muted">{text}</p>}
      {children}
      {linkLabel && <span className="mt-4 block text-sm font-semibold text-accent-ink" aria-hidden="true">{linkLabel} →</span>}
    </div>
  );
}

export const Grid = ({ children, wide }: { children: ReactNode; wide?: boolean }) => (
  <ul className={`grid gap-5 sm:grid-cols-2 ${wide ? "" : "lg:grid-cols-3"}`}>{children}</ul>
);

type Service = { _id: string; name: Text; icon?: Text; blurb?: Text; slug: Text };
export const ServiceGrid = ({ services, wide }: { services: (Service | null)[]; wide?: boolean }) => (
  <Grid wide={wide}>
    {services.map(
      (s) =>
        s && (
          <li key={s._id}>
            <InfoCard icon={s.icon} title={s.name} text={s.blurb} href={`/services/${s.slug}`} linkLabel="Learn more" />
          </li>
        ),
    )}
  </Grid>
);

type Post = { _id: string; title: Text; tag: Text; readTime: Text; excerpt: Text; slug: Text };
export const PostCard = ({ post }: { post: Post }) => (
  <InfoCard label={[post.tag, post.readTime && `${post.readTime} read`].filter(Boolean).join(" · ")} title={post.title} text={post.excerpt} href={`/blog/${post.slug}`} linkLabel="Read guide" />
);
export const PostGrid = ({ posts, wide }: { posts: (Post | null)[]; wide?: boolean }) => (
  <Grid wide={wide}>{posts.map((p) => p && <li key={p._id}><PostCard post={p} /></li>)}</Grid>
);

type Media = { image: ImageValue; title: Text; label: Text; text: Text; href: Text; contain?: boolean; badge?: ReactNode; children?: ReactNode };
/** A card with a picture on top. */
export function MediaCard({ image, title, label, text, href, contain, badge, children }: Media) {
  return (
    <article className="studio-card relative flex h-full flex-col overflow-hidden transition-transform has-[a:hover]:-translate-y-1">
      <div className="relative aspect-[16/10] shrink-0 border-b-[1.5px] border-ink bg-tile">
        <Picture image={image} width={800} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className={`absolute inset-0 size-full ${contain ? "object-contain p-8" : "object-cover object-top"}`} />
      </div>
      {badge && <span className="pill absolute top-3 left-3 bg-yellow px-3 py-1 text-xs font-semibold">{badge}</span>}
      <div className="flex flex-1 flex-col p-6">
        {label && <span className="kicker mb-2">{label}</span>}
        <h3 className="text-xl">
          {href ? <SmartLink href={href} className="after:absolute after:inset-0">{title}</SmartLink> : title}
        </h3>
        {text && <p className="mt-2 text-sm text-muted">{text}</p>}
        {children}
      </div>
    </article>
  );
}

type Project = { _id: string; name: Text; category: Text; image: ImageValue; isLogo: boolean | null; isGame: boolean | null; href: Text; tech: string[] | null; description: Text; hasCaseStudy: boolean };
export function ProjectCard({ project: p }: { project: Project }) {
  const host = p.href?.startsWith("http") ? new URL(p.href).hostname.replace(/^www\./, "") : null;
  return (
    <MediaCard image={p.image} title={p.name} label={p.category} text={p.description} href={p.href} contain={p.isLogo ?? false} badge={p.hasCaseStudy ? "Case study" : p.isGame ? <><span className="wiggle" aria-hidden="true">🎮</span> Game</> : null}>
      <ul className="mt-auto flex flex-wrap gap-2 pt-4">
        {p.tech?.map((t) => <li key={t} className="rounded-full bg-tile px-3 py-1 text-xs">{t}</li>)}
        {host && <li className="py-1 text-xs text-muted">{host}</li>}
      </ul>
    </MediaCard>
  );
}

type Study = { _id: string; title: Text; cardTitle: Text; kicker: Text; excerpt: Text; image: ImageValue; slug: Text };
export const StudyGrid = ({ studies }: { studies: (Study | null)[] }) => {
  const visible = studies.filter((s) => s && !isHiddenCaseStudy(s.slug));
  if (!visible.length) return null;
  return (
    <Grid>
      {visible.map(
        (s) =>
          s && (
            <li key={s._id}>
              <MediaCard image={s.image} title={s.cardTitle ?? s.title} label={s.kicker} text={s.excerpt} href={`/case-studies/${s.slug}`} contain={s.image?.alt?.includes("logo")}>
                <span className="mt-auto pt-4 text-sm font-semibold text-accent-ink" aria-hidden="true">Read case study →</span>
              </MediaCard>
            </li>
          ),
      )}
    </Grid>
  );
};
