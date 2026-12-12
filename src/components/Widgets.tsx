import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { pathOf, titleOf } from "@/lib/site";
import { sanityFetch } from "@/sanity/fetch";
import { ASKS_QUERY, DEMO_HOMES_QUERY, FUN_QUERY, GAMES_QUERY, INDEX_QUERY, LEAD_BOARD_QUERY, TOOLS_QUERY } from "@/sanity/queries";
import { Grid, InfoCard } from "./cards";
import { CopyEmail } from "./fun/CopyEmail";
import { Flip } from "./fun/Flip";
import { TimeOverlap } from "./fun/TimeOverlap";
import { LeadForm } from "./LeadForm";
import { Picture } from "./Picture";
import { getSettings, whatsappLink } from "./settings";
import { SmartLink } from "./SmartLink";

const DeskBoard = dynamic(() => import("./fun/DeskBoard").then((m) => m.DeskBoard));
const HoldToDeploy = dynamic(() => import("./fun/HoldToDeploy").then((m) => m.HoldToDeploy));
const LeadGame = dynamic(() => import("./fun/LeadGame").then((m) => m.LeadGame));
const LockedBox = dynamic(() => import("./fun/LockedBox").then((m) => m.LockedBox));
const LeadSpeed = dynamic(() => import("./fun/LeadSpeed").then((m) => m.LeadSpeed));
const RealtorHomes = dynamic(() => import("./fun/RealtorDemo").then((m) => m.RealtorDemo));

const SampleLabel = ({ children }: { children: string }) => <p className="note">{children}</p>;

type Way = { icon: string; title: string; text?: string; href?: string; extra?: ReactNode };

async function Contact() {
  const settings = await getSettings();
  const whatsapp = whatsappLink(settings);
  const linkedin = settings?.social?.find((s) => s.label === "LinkedIn");
  const ways: (Way | "" | null | undefined)[] = [
    whatsapp && { icon: "💬", title: "WhatsApp", text: `${settings?.phone}, quickest reply`, href: whatsapp },
    settings?.email && { icon: "✉️", title: "Email", text: settings.email, href: `mailto:${settings.email}`, extra: (
      <span className="relative z-10 mt-3 flex flex-wrap gap-2">
        <CopyEmail email={settings.email} className="filter" />
        <a href="/contact.vcf" className="filter inline-flex items-center">Save contact card</a>
      </span>
    ) },
    settings?.phone && { icon: "📞", title: "Phone", text: settings.phone, href: `tel:${settings.phone.replace(/\s/g, "")}` },
    linkedin?.href && { icon: "🔗", title: "LinkedIn", text: settings?.name ?? undefined, href: linkedin.href },
    settings?.location && { icon: "📍", title: settings.location, text: "PKT (UTC+5), overlaps U.S. hours", extra: <TimeOverlap /> },
  ];
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
      <ul className="space-y-4">{ways.filter((w) => !!w).map(({ extra, ...w }) => <li key={w.title}><InfoCard {...w}>{extra}</InfoCard></li>)}</ul>
      <LeadForm formId="lead-contact" heading="Send me your request" intro="Takes about a minute. The more detail you give, the more useful my reply." subject="Contact page enquiry" headingTag="h3" />
    </div>
  );
}

async function Locked() {
  const settings = await getSettings();
  return (
    <>
      <LockedBox />
      <a className="underline underline-offset-4" href={`mailto:${settings?.email}?subject=Private%20walkthrough%20request`}>
        No password? Ask me for a private walkthrough
      </a>
    </>
  );
}

async function LeadBoard() {
  const board = await sanityFetch(LEAD_BOARD_QUERY);
  if (!board) return null;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.6fr]">
      <div>
        <ul className="space-y-3">{board.points?.map((p) => <li key={p}>✓ {p}</li>)}</ul>
        {board.button?.href && <p className="mt-8"><SmartLink href={board.button.href} className={`btn btn-${board.button.look ?? "ink"}`}>{board.button.label}</SmartLink></p>}
        <SampleLabel>Sample data for illustration. Not a real client or result.</SampleLabel>
      </div>
      <div className="studio-card p-6">
        <p className="kicker">Lead board, sample data</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {board.columns?.map((col) => (
            <div key={col._key}>
              <h3 className="mb-3">{col.title}</h3>
              {col.cards?.map((c) => (
                <div key={c._key} className="mb-3 rounded-xl border border-line p-3 text-sm">
                  <b className="block">{c.name}</b>
                  {c.detail}
                  <span className="mt-2 block w-fit rounded-full bg-mint px-2 py-0.5 text-xs">{c.badge}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          {board.thread?.map((m) => (
            <p key={m._key} className={`w-fit max-w-[85%] rounded-2xl px-4 py-2 ${m.fromLead ? "ml-auto bg-night text-white" : "bg-tile"}`}>{m.text}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

async function Desk() {
  const tools = await sanityFetch(TOOLS_QUERY);
  return <DeskBoard tools={tools.map(({ _id, icon, name, tip }) => ({ _id, icon, name, tip }))} />;
}

async function Asks() {
  const [asks, fun] = await Promise.all([sanityFetch(ASKS_QUERY), sanityFetch(FUN_QUERY)]);
  return (
    <>
      <Grid>
        {asks.map((a) => (
          <li key={a._id}>
            <Flip
              tone="bg-yellow"
              front={<><span className="kicker">They say</span><b className="font-display text-xl">“{a.ask}”</b></>}
              back={<><span className="kicker">What I do</span><span>{a.answer}</span></>}
            />
          </li>
        ))}
      </Grid>
      {fun.length > 0 && (
        <>
          <p className="kicker mt-14">Just for fun</p>
          <h3 className="mb-6 text-2xl">Requests that make me smile.</h3>
          <Grid>
            {fun.map((f) => (
              <li key={f._id}>
                <Flip
                  tone="bg-mint"
                  front={<><span className="kicker">Client says</span><b className="font-display text-xl">“{f.ask}”</b></>}
                  back={<><span className="kicker">I say</span><span>{f.reply}</span></>}
                />
              </li>
            ))}
          </Grid>
        </>
      )}
    </>
  );
}

async function RealtorDemo() {
  const homes = await sanityFetch(DEMO_HOMES_QUERY);
  return (
    <>
      <p className="note mb-6"><b>Sample content.</b> The homes, prices and photos below are fictional and the photos are AI-generated. This page demonstrates features, not real listings.</p>
      <RealtorHomes
        homes={homes.map((h) => ({
          id: h._id,
          name: h.name ?? "",
          area: h.area ?? "",
          price: h.price ?? "",
          priceValue: h.priceValue ?? 0,
          beds: h.beds ?? 0,
          baths: h.baths ?? 0,
          size: h.size ?? "",
          kind: h.kind ?? "sale",
          badge: h.badge ?? null,
          picture: <Picture image={h.image} width={800} sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="aspect-[16/10] w-full object-cover" />,
        }))}
      />
    </>
  );
}

const GROUPS = [
  { title: "Main", types: ["homePage", "aboutPage", "pricingPage", "contactPage", "page"] },
  { title: "Realtor services", types: ["service"], category: "realtor" },
  { title: "Development services", types: ["service"], category: "developer" },
  { title: "For your kind of business", types: ["nichePage"] },
  { title: "Guides", types: ["blogPost"] },
  { title: "Case studies", types: ["caseStudy"] },
];

async function Sitemap() {
  const docs = (await sanityFetch(INDEX_QUERY)).filter((d) => !d.hidden);
  return (
    <div className="columns-1 gap-10 sm:columns-2">
      {GROUPS.map((g) => (
        <div key={g.title} className="mb-8 break-inside-avoid">
          <h2 className="mb-3 text-2xl">{g.title}</h2>
          <ul className="space-y-1">
            {docs
              .filter((d) => g.types.includes(d._type) && (!g.category || d.category === g.category))
              .map((d) => <li key={d._id}><SmartLink href={pathOf(d)} className="underline underline-offset-4">{titleOf(d)}</SmartLink></li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

async function Play() {
  const games = await sanityFetch(GAMES_QUERY);
  return (
    <>
      <HoldToDeploy />
      <LeadGame games={games} />
    </>
  );
}

async function Game() {
  return <LeadGame games={await sanityFetch(GAMES_QUERY)} />;
}

const WIDGETS = { contact: Contact, locked: Locked, leadBoard: LeadBoard, desk: Desk, leadSpeed: LeadSpeed, play: Play, game: Game, asks: Asks, realtorDemo: RealtorDemo, sitemap: Sitemap };

export function Widget({ widget }: { widget?: string | null }) {
  const Component = WIDGETS[widget as keyof typeof WIDGETS];
  return Component ? <Component /> : null;
}
