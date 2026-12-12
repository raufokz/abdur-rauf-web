import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "node-html-parser";
import { htmlToBlocks, key, keyed, newHref, resetKeys, textToBlocks } from "./html-to-blocks.mjs";

/** Turns the exported old-site content into Sanity documents. */
export const REPO = join(import.meta.dirname, "..", "..");
const json = (path) => JSON.parse(readFileSync(join(REPO, path), "utf8"));

export function buildSeed() {
  resetKeys();
  const data = json("docs/sanity-export/static-content.json");
  const routes = json("docs/sanity-export/routes.json");
  const home = parse(readFileSync(join(REPO, "index.html"), "utf8"));

  const text = (el) => el?.text.replace(/\s+/g, " ").trim() ?? "";
  const decode = (html) => text(parse(html));
  const unquote = (s) => s.replace(/^[“"]|[”"]$/g, "");

  const route = (file) => {
    const found = routes.find((r) => r.file === file);
    if (!found) throw new Error(`No exported route for ${file}`);
    return found;
  };
  const seo = (file) => {
    const { title, description, noindex } = route(file);
    return { _type: "seo", title, description, noindex };
  };
  const optional = (name, value) => (value ? { [name]: value } : {});
  const slug = (current) => ({ _type: "slug", current });
  const ref = (id) => ({ _type: "reference", _ref: id });
  const refs = (ids) => keyed(ids.map(ref));
  const image = (path, alt) => {
    const file = join(REPO, path);
    if (!existsSync(file)) throw new Error(`Image not found: ${path}`);
    // The Sanity importer uploads the file and replaces this marker with a reference.
    return { _type: "image", _sanityAsset: `image@${pathToFileURL(file).href}`, alt };
  };
  const body = (html, page) => htmlToBlocks(html, { page, toImage: image });
  const faqs = (pairs) => keyed(pairs.map(([q, a]) => ({ _type: "faqItem", question: q, answer: textToBlocks(a) })));
  const steps = (pairs) => keyed(pairs.map(([title, t]) => ({ _type: "step", title, text: t })));
  const button = (label, href, look) => ({ _type: "button", label, href, look });
  const links = (pairs) => keyed(pairs.map(([label, href]) => ({ _type: "navLink", label, href })));
  const section = (_type, fields) => ({ _type, _key: key(), hidden: false, ...fields });

  const docs = [];
  const add = (doc) => {
    docs.push(doc);
    return doc._id;
  };

  // These only exist in the rendered pages.
  const oldPage = (file) => parse(readFileSync(join(REPO, file), "utf8"));
  const relatedLinks = (file) =>
    links(oldPage(file).querySelectorAll(".side-list a").map((a) => [text(a), newHref(a.getAttribute("href"), file)]));
  const formService = (file) => text(oldPage(file).querySelector('select[name="service"] option[selected]')) || undefined;
  const formOptions = (name) => oldPage("contact.html").querySelectorAll(`select[name="${name}"] option`).map(text).slice(1);

  // ---------- services ----------
  const svcId = (s) => `service-${s}`;
  data.realtorServices.forEach((s, i) => {
    const file = `services/${s.slug}.html`;
    add({
      _id: svcId(s.slug),
      _type: "service",
      category: "realtor",
      order: i + 1,
      name: s.name,
      heading: s.h1,
      slug: slug(s.slug),
      icon: s.icon,
      blurb: s.blurb,
      lede: s.lede,
      quickAnswer: s.qa,
      bullets: s.bullets,
      sections: keyed(
        s.sections.map(([anchor, heading, html]) => ({ _type: "contentSection", anchor, heading, body: body(html, file) })),
      ),
      steps: steps(s.steps),
      faqs: faqs(s.faqs),
      related: refs(s.related.map(svcId)),
      ctaHeading: s.cta_h,
      ctaText: s.cta_p,
      formService: data.serviceLabels[s.slug],
      keywords: s.keywords,
      seo: seo(file),
    });
  });

  const homeServices = new Map(
    home.querySelectorAll("#services a.svc").map((a) => [
      a.getAttribute("href").replace(/^services\/|\.html$/g, ""),
      { name: text(a.querySelector("h3")), blurb: text(a.querySelector("p")) },
    ]),
  );
  data.developerServices.forEach((s, i) => {
    const id = s.path.replace(/^services\/|\.html$/g, "");
    // Questions that Google already knows as an FAQ become real FAQ items.
    const questions = s.jsonld.flatMap((j) => JSON.parse(j)["@graph"]).find((n) => n["@type"] === "FAQPage")?.mainEntity ?? [];
    const article = questions.length ? s.article.replace(/<h2>Questions agents often ask<\/h2>[\s\S]*?(?=<h2>)/, "") : s.article;
    const cta = parse(s.cta);
    add({
      _id: svcId(id),
      _type: "service",
      category: "developer",
      order: 100 + i,
      name: homeServices.get(id)?.name ?? decode(s.h1),
      heading: decode(s.h1),
      slug: slug(id),
      blurb: homeServices.get(id)?.blurb ?? decode(s.lede),
      lede: decode(s.lede),
      body: body(article, s.path),
      ...(questions.length && { faqs: faqs(questions.map((q) => [q.name, q.acceptedAnswer.text])) }),
      ctaHeading: text(cta.querySelector("h2")),
      ctaText: text(cta.querySelector("p")),
      relatedLinks: relatedLinks(s.path),
      formService: formService(s.path),
      seo: seo(s.path),
    });
  });

  // ---------- case studies, projects ----------
  const studyCards = oldPage("case-studies/index.html").querySelectorAll("a.case");
  data.caseStudies.forEach((c, i) => {
    const id = c.path.replace(/^case-studies\/|\.html$/g, "");
    const cta = parse(c.cta);
    const card = studyCards.find((a) => a.getAttribute("href") === `${id}.html`);
    const img = card.querySelector("img");
    // The old pages published notes to self ("Placeholder...", "To add..."). They are listed in open-questions.md.
    const article = c.article.replace(/<h2>[^<]*<\/h2>\s*<p class="note"><strong>(Placeholder|To add)[\s\S]*?<\/p>/g, "");
    add({
      _id: `caseStudy-${id}`,
      _type: "caseStudy",
      order: i + 1,
      title: decode(c.h1),
      slug: slug(id),
      kicker: decode(c.eyebrow),
      lede: decode(c.lede),
      image: image(img.getAttribute("src").replace("../", ""), img.getAttribute("alt")),
      cardTitle: text(card.querySelector("h3")),
      excerpt: text(card.querySelector("p")),
      body: body(article, c.path),
      relatedLinks: relatedLinks(c.path),
      ctaHeading: text(cta.querySelector("h2")),
      ctaText: text(cta.querySelector("p")),
      seo: seo(c.path),
    });
  });

  const projectId = (name) => `project-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  data.projects.forEach((p, i) => {
    const study = p.caseStudy ? p.link.replace(/^case-studies\/|\.html$/g, "") : null;
    add({
      _id: projectId(p.name),
      _type: "project",
      order: i + 1,
      name: p.name,
      category: decode(p.cat),
      tags: p.t,
      featured: data.featuredOrder.includes(p.name),
      image: image(p.img, p.shot_alt ?? `${p.name} ${p.logo ? "logo" : "screenshot"}`),
      isLogo: Boolean(p.logo),
      isGame: Boolean(p.fun),
      href: newHref(p.link),
      ...(study && { caseStudy: ref(`caseStudy-${study}`) }),
      tech: p.tech,
      description: p.desc,
    });
  });

  // ---------- blog, niche pages ----------
  const postId = (s) => `blogPost-${s}`;
  data.posts.forEach((p) => {
    const file = `blog/${p.slug}.html`;
    add({
      _id: postId(p.slug),
      _type: "blogPost",
      title: p.h1,
      slug: slug(p.slug),
      tag: p.tag,
      readTime: p.read,
      publishedAt: data.postsDate,
      excerpt: p.excerpt,
      quickAnswer: p.qa,
      body: body(p.body, file),
      faqs: faqs(p.faqs),
      related: refs(p.related.map(postId)),
      services: refs(p.svc.map(svcId)),
      seo: seo(file),
    });
  });

  data.nichePages.forEach((n, i) =>
    add({
      _id: `nichePage-${n.slug}`,
      _type: "nichePage",
      order: i + 1,
      name: n.name,
      slug: slug(n.slug),
      kicker: n.kicker,
      heading: n.h1,
      lede: n.lede,
      quickAnswer: n.qa,
      points: steps(n.points),
      services: refs(n.svc.map(svcId)),
      recommendedPost: ref(postId(n.post)),
      faqs: faqs(n.faqs),
      // The same on all four old pages.
      ctaHeading: "Start with a free audit",
      ctaText: "Send your website address and I'll reply with the first three fixes I would make.",
      seo: seo(`for/${n.slug}.html`),
    }),
  );

  // ---------- small collections ----------
  const taskIds = data.tasks.map((t, i) =>
    add({ _id: `task-${i + 1}`, _type: "task", order: i + 1, title: t.title, summary: t.summary, service: ref(svcId(t.service)) }),
  );
  const tones = { "--accent-soft": "orange", "--tile": "grey", "--mint": "mint", "--yellow": "yellow" };
  const groupIds = data.taskGroups.map(([num, icon, title, colour, items]) =>
    add({
      _id: `taskGroup-${num}`,
      _type: "taskGroup",
      order: Number(num),
      title,
      icon,
      tone: tones[colour.match(/--[\w-]+/)[0]],
      tasks: refs(items.map((n) => taskIds[n])),
    }),
  );
  const timelineIds = data.timeline.map(([when, title, t], i) =>
    add({ _id: `timelineItem-${i + 1}`, _type: "timelineItem", order: i + 1, when, title, text: t }),
  );
  const testimonialIds = data.testimonials.map(({ name, role, quote }, i) =>
    // The owner confirmed these are real five-star Freelancer.com reviews. That account is closed, so there is no link.
    add({ _id: `testimonial-${i + 1}`, _type: "testimonial", order: i + 1, name, role, quote, source: "Freelancer.com", verified: true }),
  );
  const photoIds = home.querySelectorAll("#gallery figure.polaroid").map((fig, i) => {
    const img = fig.querySelector("img");
    const caption = text(fig.querySelector("figcaption"));
    return add({
      _id: `photo-${i + 1}`,
      _type: "photo",
      order: i + 1,
      image: image(img.getAttribute("data-full"), img.getAttribute("alt")),
      ...(caption && { caption }),
    });
  });
  const planIds = home.querySelectorAll("#pricing article.price").map((el, i) => {
    const amount = el.querySelector(".amount");
    const [first, last] = [amount.childNodes[0], amount.childNodes.at(-1)].map((n) => (n.nodeType === 1 ? text(n) : ""));
    const link = el.querySelector("a.btn");
    return add({
      _id: `pricingPlan-${i + 1}`,
      _type: "pricingPlan",
      order: i + 1,
      name: text(el.querySelector("h3")),
      summary: text(el.querySelector(".price-sub")),
      ...(first && { prefix: first }),
      price: text({ text: amount.childNodes.filter((n) => n.nodeType === 3).map((n) => n.text).join(" ") }),
      suffix: last,
      features: el.querySelectorAll("li").map(text),
      button: button(text(link), newHref(link.getAttribute("href")), el.classList.contains("hot") ? "accent" : "ghost"),
      highlighted: el.classList.contains("hot"),
    });
  });
  home.querySelectorAll("#desk .dchip").forEach((el, i) => {
    const [name, ...tip] = el.getAttribute("data-tip").split(": ");
    const icon = text(el.querySelector("span"));
    add({ _id: `tool-${i + 1}`, _type: "tool", order: i + 1, icon, name, tip: tip.join(": ") });
  });
  home.querySelectorAll("#asks .ask").forEach((el, i) =>
    add({
      _id: `askCard-${i + 1}`,
      _type: "askCard",
      order: i + 1,
      ask: unquote(text(el.querySelector(".ask-q"))),
      answer: text(el.querySelector(".ask-a")).replace(/^What I do:\s*/, ""),
    }),
  );
  home.querySelectorAll("#asks .flip").forEach((el, i) =>
    add({
      _id: `funRequest-${i + 1}`,
      _type: "funRequest",
      order: i + 1,
      ask: unquote(text(el.querySelector("h3"))),
      reply: text(el.querySelector(".flip-b p")),
    }),
  );
  add({
    _id: "leadBoardDemo",
    _type: "leadBoardDemo",
    points: home.querySelectorAll("#followup .demo-text li").map(text),
    button: button("CRM and follow-up service", "/services/real-estate-crm-follow-up", "ink"),
    columns: keyed(
      home.querySelectorAll("#followup .du-col").map((col) => ({
        _type: "boardColumn",
        title: text(col.querySelector("h4")),
        cards: keyed(
          col.querySelectorAll(".du-card").map((c) => ({
            _type: "boardCard",
            name: text(c.querySelector("b")),
            detail: text(c.querySelector("small")),
            badge: text(c.querySelector("em")),
          })),
        ),
      })),
    ),
    thread: keyed(
      home.querySelectorAll("#followup .bub").map((b) => ({ _type: "message", fromLead: b.classList.contains("me"), text: text(b) })),
    ),
  });

  // ---------- site settings ----------
  const realtorLinks = data.realtorServices.map((s) => [s.name, `/services/${s.slug}`]);
  add({
    _id: "siteSettings",
    _type: "siteSettings",
    name: "Abdur Rauf",
    roleLine: "Real Estate Support & Full Stack Developer",
    location: "Rawalpindi, Punjab, Pakistan",
    email: data.contact.email,
    phone: data.contact.phone,
    whatsappUrl: data.contact.whatsapp,
    whatsappMessage: "Hi Abdur, I found your website and would like to discuss real estate support.",
    showAvailability: true,
    availability: text(home.querySelector(".hero-meta .status")),
    social: links([
      ["LinkedIn", "https://www.linkedin.com/in/abdur-rauf-orakzai"],
      ["GitHub", "https://github.com/raufokz"],
      ["Instagram", "https://www.instagram.com/abdurrauf500/"],
    ]),
    cv: { _type: "file", _sanityAsset: `file@${pathToFileURL(join(REPO, "assets/doc/pdf/AbdurRauf.pdf")).href}` },
    nav: links([
      ["Home", "/"],
      ["Services", "/services"],
      ["Projects", "/projects"],
      ["For Realtors", "/for-realtors"],
      ["Blog", "/blog"],
      ["About", "/about"],
      ["Contact", "/contact"],
    ]),
    navButton: button("Free realtor audit", "/free-realtor-website-audit", "accent"),
    recruiterButton: button("Hire me", "/hire-me", "accent"),
    footerColumns: keyed([
      { _type: "linkColumn", heading: "Realtor services", links: links([...realtorLinks, ["All services", "/services"]]) },
      {
        _type: "linkColumn",
        heading: "Company",
        links: links([
          ["About", "/about"],
          ["Projects", "/projects"],
          ["Case studies", "/case-studies"],
          ["Pricing", "/pricing"],
          ["Hire me / open roles", "/hire-me"],
          ["CV", "/cv"],
          ["Contact", "/contact"],
          ["Sitemap", "/sitemap"],
          ["Privacy", "/privacy"],
          ["Terms", "/terms"],
        ]),
      },
      {
        _type: "linkColumn",
        heading: "Resources",
        links: links([
          ["Free realtor website audit", "/free-realtor-website-audit"],
          ["Free Realtor profile", "/for/free-realtor-profile"],
          ["Realtor website demo", "/realtor-website-demo"],
          ["For Houston Realtors", "/for/houston-realtors"],
          ["For teams & brokerages", "/for/real-estate-teams-brokerages"],
          ["For investors & wholesalers", "/for/real-estate-investors-wholesalers"],
          ["For new agents", "/for/new-realtors-solo-agents"],
          ["Real estate SEO checklist", "/blog/real-estate-seo-checklist"],
          ["GEO & AEO for Realtors", "/blog/geo-aeo-for-realtors"],
        ]),
      },
    ]),
    footerText:
      "Real estate support & marketing for U.S. Realtors, plus full stack development, delivered remotely from Rawalpindi, Pakistan.",
    showAnnouncement: false,
    disclaimer: data.commonNote,
    authorBio: text(oldPage("blog/geo-aeo-for-realtors.html").querySelector(".author-box p"))
      .replace(/^Abdur Rauf\s*/, "")
      .replace(/\s*About me →$/, ""),
    serviceTrustPoints: ["Houston Realtor supported", "Overlaps U.S. hours", "No lock-in contracts"],
    trialTitle: "$100 starter trial",
    trialText: "Try one month of support before committing. Scope agreed in writing first.",
    postCtaHeading: "Get a free website & SEO review",
    postCtaText: "Send your site address and I'll reply with the first three fixes I'd make, no obligation.",
    formServices: data.serviceOptions,
    formRoles: formOptions("role"),
    formBudgets: formOptions("budget"),
    formConsent: text(oldPage("contact.html").querySelector("label.chk span")),
    llmsIntro: readFileSync(join(REPO, "llms.txt"), "utf8").match(/^> (.+)$/m)[1],
    gaId: data.contact.gaId,
    seo: seo("index.html"),
  });

  // ---------- homepage ----------
  const heading = (selector, root = home) => {
    const el = root.querySelector(selector);
    const h2 = el.querySelector("h2");
    const headingSoft = text(el.querySelector("h2 .soft"));
    const full = h2.innerHTML.replace(/<br\s*\/?>/g, " ");
    const intro = text(h2.parentNode.querySelector("p"));
    return {
      // Old labels were numbered ("03, Selected work"). Order now lives in Studio.
      kicker: text(el.querySelector(".kicker")).replace(/^\d+,\s*/, ""),
      heading: decode(full).replace(headingSoft, "").trim(),
      ...(headingSoft && { headingSoft }),
      ...(intro && { intro }),
    };
  };
  const cardsFrom = (selector, card) =>
    keyed(
      home.querySelectorAll(`${selector} ${card}`).map((el) => {
        const icon = text(el.querySelector(".ai-i, .op-ico"));
        return { _type: "card", ...(icon && { icon }), title: text(el.querySelector("h3")), text: text(el.querySelector("p")) };
      }),
    );
  const introBlocks = home.querySelector("#lit").innerHTML.replace(/<mark[^>]*>/g, "<strong>").replace(/<\/mark>/g, "</strong>");
  const hero = home.querySelector(".hero-title");
  const heroSoft = text(hero.querySelector(".soft"));

  const techWords = [
    ...readFileSync(join(REPO, "js/studio.js"), "utf8")
      .match(/const tech = \[([\s\S]*?)\n {2}\];/)[1]
      .matchAll(/\['([^']+)',/g),
  ].map((m) => m[1]);

  // ---------- helpers that read the old rendered pages ----------
  const main = (file) => parse(readFileSync(join(REPO, file), "utf8")).querySelector("main");
  const label = (el) => text(el).replace(/\s*[→↗↓]$/, "");
  const buttons = (els, file) =>
    keyed(
      els.map((a) => {
        const cls = a.getAttribute("class");
        const look = /btn-wa/.test(cls) ? "whatsapp" : /btn-ink/.test(cls) ? "ink" : /accent|primary/.test(cls) ? "accent" : "ghost";
        return button(label(a), newHref(a.getAttribute("href"), file), look);
      }),
    );
  const heroOf = (root, file, extra = {}) => {
    const h1 = root.querySelector("h1");
    const el = h1.parentNode;
    const soft = text(h1.querySelector(".soft"));
    const trust = el.querySelectorAll(".trust-row li").map(text);
    return section("heroSection", {
      ...optional("kicker", text(el.querySelector(".kicker"))),
      heading: decode(h1.innerHTML.replace(/<br\s*\/?>/g, " ")).replace(soft, "").trim(),
      ...optional("headingSoft", soft),
      ...optional("intro", text(el.querySelector(".lede, .lead"))),
      buttons: buttons(el.querySelectorAll(".hero-actions a"), file),
      ...(trust.length && { trustPoints: trust }),
      ...extra,
    });
  };
  const bandWith = (root, title) => {
    const found = root.querySelectorAll("h2").find((h) => text(h) === title);
    if (!found) throw new Error(`Heading not found: ${title}`);
    return { el: found.parentNode, next: found.nextElementSibling };
  };
  const band = (root, title) => {
    const { el } = bandWith(root, title);
    return {
      ...optional("kicker", text(el.querySelector(".kicker"))),
      heading: title,
      ...(el.classList.contains("band-h") && optional("intro", text(el.querySelector("p")))),
    };
  };
  /** Cards that follow a heading, whatever markup the old page used for them. */
  const cards = (els, file) =>
    keyed(
      els.map((el) => {
        const go = el.querySelector(".go, .flip-b small");
        const link = el.tagName === "A" ? el : el.querySelector("a.go");
        return {
          _type: "card",
          ...optional("icon", text(el.querySelector(".ico, .i, .ai-i, .big"))),
          ...(el.classList.contains("flip") && optional("label", text(go))),
          title: text(el.querySelector("h3") ?? el.querySelector("b")),
          ...optional("text", text(el.querySelector(".flip-b p") ?? el.querySelector("p") ?? el.querySelector("div span, b + span"))),
          ...(link && { href: newHref(link.getAttribute("href"), file) }),
          ...(go?.classList.contains("go") && { linkLabel: label(go) }),
        };
      }),
    );
  const faq = (root, heading) =>
    section("faqSection", {
      heading,
      faqs: faqs(root.querySelectorAll(".faq details").map((d) => [text(d.querySelector("summary")), text(d.querySelector("p"))])),
    });
  const cta = (root, file, sel = ".cta-band") => {
    const el = root.querySelector(sel);
    return section("ctaSection", {
      ...optional("kicker", text(el.querySelector(".kicker"))),
      heading: decode(el.querySelector("h2").innerHTML.replace(/<br\s*\/?>/g, " ")),
      intro: text(el.querySelector("p")),
      buttons: buttons(el.querySelectorAll("a.btn"), file),
    });
  };
  const form = (root) => {
    const el = root.querySelector("form.lead-form");
    return section("formSection", {
      heading: text(el.querySelector("h2, h3")),
      intro: text(el.querySelector(".sub")),
      formId: el.id,
      ...optional("service", text(el.querySelector('select[name="service"] option[selected]'))),
      subject: el.querySelector('[name="_subject"]').getAttribute("value"),
      buttonLabel: label(el.querySelector("button[type=submit]")),
    });
  };
  const prose = (heading, html, file, extra = {}) => section("richTextSection", { heading, body: body(html, file), ...extra });
  const note = (root) => section("richTextSection", { body: body(root.querySelector("p.note").outerHTML) });
  /** The AI block and the go-live checklist appear on more than one page. */
  const aiBlock = (root) => [
    section("cardsSection", { ...heading("#ai", root), anchor: "ai", cards: cards(root.querySelectorAll("#ai .ai-card")) }),
    section("richTextSection", {
      kicker: text(root.querySelector(".ai-tag")),
      body: body(
        root
          .querySelectorAll(".ai-before, .ai-arrow, .ai-after")
          .map((p) => `<p>${p.innerHTML.replace(/<small>(.*?)<\/small>/, "<strong>$1:</strong> ")}</p>`)
          .join(""),
      ),
    }),
    section("ctaSection", { buttons: buttons(root.querySelectorAll("#ai .blk-more a"), "index.html") }),
  ];
  const PROCESS_WINDOWS = ["inbox, new client brief", "plan.md, scope & quote", "LeadController.php", "terminal, deploy", "monitor, after launch"];
  /** The little window next to each step. Made-up figures are left out. */
  const processExample = (i) => {
    const pane = home.querySelector(`#process [data-pane="${i}"]`);
    const lines = [
      ...pane.querySelectorAll(".sticky").map((el) => `${text(el.querySelector("b"))}: ${text(el).replace(text(el.querySelector("b")), "")}`),
      ...pane.querySelectorAll(".checklist li").map((el) => `${el.classList.contains("done") ? "[x]" : "[ ]"} ${text(el)}`),
      ...(pane.querySelector("pre") ? parse(pane.querySelector("pre").rawText).text.trim().split("\n") : []),
    ];
    const example = lines.filter((l) => !l.includes("Lighthouse")).map((l) => l.replace(/\s+(\/\/ 42ms avg|\(\d.*\))/, "")).join("\n");
    return { windowTitle: PROCESS_WINDOWS[i], ...optional("example", example) };
  };
  const goLive = (root) => {
    const ship = root.querySelector(".how-ship");
    return section("richTextSection", {
      kicker: text(ship.querySelector(".ship-h b")),
      heading: text(ship.querySelector(".how-note h3")),
      checklist: true,
      body: body(`<p>${ship.querySelector(".how-note p").innerHTML}</p>${ship.querySelector(".ship ul").outerHTML.replace(/<i><\/i>/g, "")}<p><strong>${text(ship.querySelector(".ship-msg"))}</strong></p>`),
    });
  };
  const shot = (root) =>
    body(
      `<figure>${root.querySelector("a.shot-fig img").outerHTML}</figure><p><a href="${root.querySelector("a.shot-fig").getAttribute("href")}">${label(root.querySelector("a.shot-fig figcaption"))}</a></p>`,
    );

  add({
    _id: "homePage",
    _type: "homePage",
    seo: seo("index.html"),
    sections: [
      section("heroSection", {
        heading: text(hero).replace(heroSoft, "").trim(),
        headingSoft: heroSoft,
        intro: text(home.querySelector(".hero-sub")),
        typedPhrases: home.querySelector("[data-typed]").getAttribute("data-typed").split("|"),
        image: image("assets/images/my-images/Profile.png", "Portrait of Abdur Rauf"),
        imageStyle: "dots",
        floatingLabels: home.querySelectorAll(".chip-code").map(text),
        buttons: keyed([
          button("I'm a Realtor", "/for-realtors", "accent"),
          button("See the work", "#work", "ink"),
          button("Hire me", "/hire-me", "ghost"),
        ]),
      }),
      section("introSection", { body: body(`<p>${introBlocks}</p>`) }),
      section("marqueeSection", {
        words: [...new Set(home.querySelectorAll(".fx-marquee span").map(text))].filter(Boolean),
      }),
      section("richTextSection", {
        ...heading("#about"),
        intro: undefined,
        anchor: "about",
        body: body(home.querySelector("#about .about-text").innerHTML + home.querySelector("#about .facts dl").outerHTML.replace(/<\/?span[^>]*>/g, "") + home.querySelector("#about .facts-note").outerHTML),
      }),
      section("gallerySection", { ...heading("#gallery"), anchor: "gallery", photos: refs(photoIds) }),
      section("processSection", {
        ...heading("#process"),
        anchor: "process",
        steps: keyed(
          home.querySelectorAll("#process .step").map((el, i) => ({
            _type: "processStep",
            title: text(el).replace(text(el.querySelector(".ico")), "").trim(),
            text: text(home.querySelector(`#process [data-pane="${i}"] .pane-cap`)),
            ...processExample(i),
          })),
        ),
        showUptime: false,
        uptime: "99.98%",
        showResponseTime: false,
        responseTime: "< 2 hrs",
        showLighthouse: false,
        lighthouseScore: "96",
      }),
      section("cardsSection", { ...heading("#how"), anchor: "how", cards: cardsFrom("#how", ".how-card") }),
      goLive(home),
      section("ctaSection", {
        ...heading("#realtors"),
        anchor: "realtors",
        buttons: keyed([
          button("Get a free realtor audit", "/free-realtor-website-audit", "accent"),
          button("All realtor services", "/for-realtors", "ghost"),
        ]),
      }),
      section("ctaSection", {
        ...heading(".home-offer"),
        buttons: keyed([
          button("Claim the $100 trial", "/contact?service=1-month%20%24100%20starter%20trial", "ink"),
          button("See pricing", "/pricing", "ghost"),
        ]),
      }),
      section("taskGroupsSection", {
        ...heading("#tasks"),
        anchor: "tasks",
        groups: refs(groupIds),
        flow: steps(data.leadFlow),
      }),
      section("widgetSection", { ...heading("#followup"), anchor: "followup", widget: "leadBoard" }),
      section("projectsSection", {
        ...heading("#work"),
        anchor: "work",
        projects: refs(data.featuredOrder.map(projectId)),
      }),
      section("widgetSection", { heading: text(home.querySelector("#locked h3")), intro: text(home.querySelector("#locked p")), anchor: "locked", widget: "locked" }),
      section("servicesSection", {
        ...heading("#services"),
        anchor: "services",
        services: refs([...homeServices.keys()].map(svcId)),
      }),
      section("richTextSection", {
        ...heading("#real-estate"),
        anchor: "real-estate",
        body: home.querySelectorAll("#real-estate .re-col").flatMap((col) =>
          body(`<h3>${col.querySelector(".re-tag").innerHTML}</h3>${col.querySelector("ul").outerHTML}`),
        ).concat(body(`<p>${home.querySelector("#real-estate .re-note").innerHTML}</p>`)),
      }),
      section("cardsSection", { ...heading("#ops"), anchor: "ops", cards: cardsFrom("#ops", ".op") }),
      section("cardsSection", { ...heading("#stack"), anchor: "stack", cards: cardsFrom("#stack", ".tile") }),
      section("marqueeSection", { words: techWords }),
      ...aiBlock(home),
      section("timelineSection", { ...heading("#story"), anchor: "story", items: refs(timelineIds) }),
      section("testimonialsSection", { testimonials: refs(testimonialIds) }),
      section("widgetSection", { ...heading("#asks"), anchor: "asks", widget: "asks" }),
      section("caseStudiesSection", {
        ...heading("#cases"),
        anchor: "cases",
        caseStudies: refs(["caseStudy-omnireferral", "caseStudy-iproply"]),
      }),
      section("pricingSection", { ...heading("#pricing"), anchor: "pricing", plans: refs(planIds) }),
      section("faqSection", {
        ...heading("#faq"),
        anchor: "faq",
        faqs: keyed(data.homeFaqs.map((f) => ({ _type: "faqItem", question: f.question, answer: body(f.answerHtml) }))),
      }),
      section("widgetSection", { ...heading("#desk"), anchor: "desk", widget: "desk" }),
      section("widgetSection", { ...heading("#play"), anchor: "play", widget: "play" }),
      section("widgetSection", { ...heading("#contact"), intro: undefined, anchor: "contact", widget: "contact" }),
    ],
  });

  // ---------- remaining pages ----------
  const pageSections = {
    "about.html": (m, f) => [
      heroOf(m, f, {
        typedPhrases: m.querySelector("[data-typed]").getAttribute("data-typed").split("|"),
        image: image("assets/images/my-images/about-2-lg.webp", "Portrait of Abdur Rauf in a black kurta"),
      }),
      section("marqueeSection", { words: [...new Set(m.querySelectorAll(".fx-marquee span").map(text))] }),
      section("timelineSection", { ...band(m, "Where you start isn't where you stop."), intro: undefined, anchor: "story", items: refs(timelineIds) }),
      section("richTextSection", {
        body: body(`<figure>${m.querySelector(".tl-photo").innerHTML}</figure>`),
      }),
      section("gallerySection", { ...band(m, "A few snapshots."), photos: refs(photoIds) }),
      section("cardsSection", { ...band(m, "Hover or tap to flip."), flip: true, cards: cards(m.querySelectorAll(".flips > .flip")) }),
      ...aiBlock(m),
      section("widgetSection", { ...heading("#desk", m), anchor: "desk", widget: "desk" }),
      section("widgetSection", { kicker: "Take a break", heading: "Catch the leads.", anchor: "play", widget: "game" }),
      prose(
        "What I work with",
        `<ul>${m.querySelectorAll(".contact-split .badges span").map((s) => `<li>${s.innerHTML}</li>`).join("")}</ul>${m.querySelector("p.note").outerHTML}`,
        f,
        { kicker: "Skills" },
      ),
      section("cardsSection", { ...band(m, "Work you can check"), cards: cards(m.querySelectorAll("a.cinfo"), f) }),
      faq(m, "About FAQ"),
      cta(m, f),
    ],
    "pricing.html": (m, f) => [
      heroOf(m, f),
      { ...cta(m, f, ".home-offer"), headingSoft: "$100, one month, scoped in writing.", anchor: "trial" },
      section("pricingSection", { ...band(m, "Choose how we work."), plans: refs(planIds) }),
      faq(m, "Pricing questions"),
      cta(m, f),
    ],
    "contact.html": (m, f) => [
      heroOf(m, f, { image: image("assets/images/my-images/about-4-lg.webp", "Abdur Rauf in sunglasses by a turquoise lake") }),
      section("widgetSection", { heading: "Fastest ways to reach me", anchor: "contact", widget: "contact" }),
      prose("What happens next", m.querySelector(".side-card ol").outerHTML + m.querySelector("p.note").outerHTML, f),
      faq(m, "Before you write"),
    ],
    "hire-me.html": (m, f) => [
      heroOf(m, f, { image: image("assets/images/my-images/about-2-lg.webp", "Portrait of Abdur Rauf in a black kurta") }),
      section("cardsSection", { ...band(m, "Three ways to work with me."), cards: cards(m.querySelectorAll(".cards")[0].querySelectorAll(".fcard"), f) }),
      section("cardsSection", { ...band(m, "Eight roles I can step into."), cards: cards(m.querySelectorAll(".cards")[1].querySelectorAll(".fcard"), f) }),
      section("cardsSection", { ...heading("#how", m), anchor: "how", cards: cards(m.querySelectorAll("#how .how-card")) }),
      goLive(m),
      ...aiBlock(m),
      section("widgetSection", { heading: "Locked, for now.", intro: text(m.querySelector("#locked p")), anchor: "locked", widget: "locked" }),
      prose(
        "Where & how",
        m.querySelector(".contact-split ul").outerHTML +
          m.querySelectorAll(".contact-split a.cinfo").map((a) => `<p><a href="${a.getAttribute("href")}">${label(a.querySelector("b"))}: ${label(a.querySelector("div span"))}</a></p>`).join(""),
        f,
        { kicker: "Availability" },
      ),
      form(m),
      faq(m, "Hiring FAQ"),
    ],
    "cv.html": (m, f) => [
      section("heroSection", {
        heading: text(m.querySelector("h1")),
        intro: text(m.querySelector(".cv-title")),
        buttons: keyed([button("Download PDF", "/cv.pdf", "accent"), button("Contact me", "/contact", "ghost")]),
      }),
      ...m.querySelectorAll("section").map((s) => {
        const h2 = s.querySelector("h2");
        h2.remove();
        const html = s.innerHTML
          .replace(/<article class="role">([\s\S]*?)<\/article>/g, (_, inner) => {
            const r = parse(inner);
            return `<h3>${text(r.querySelector(".role-title"))} · ${text(r.querySelector(".role-dates"))}</h3><p><strong>${text(r.querySelector(".role-org"))}</strong></p>${r.querySelector("ul").outerHTML}`;
          })
          .replace(/<\/b>\s*<span>\s*,/g, "</b>,")
          .replace(/<\/?span>/g, "");
        return section("richTextSection", { heading: text(h2), body: body(html, f) });
      }),
    ],
    "hire-remote-developer.html": (m, f) => [
      heroOf(m, f),
      section("richTextSection", { body: body(m.querySelector("article.prose").innerHTML, f) }),
      prose("Related", m.querySelector(".side-list").outerHTML, f),
      form(m),
      cta(m, f),
    ],
    "free-realtor-website-audit.html": (m, f) => [
      heroOf(m, f),
      form(m),
      section("cardsSection", { ...band(m, "Six areas that decide whether your site brings in leads."), cards: cards(m.querySelectorAll(".cards .fcard"), f) }),
      faq(m, "Audit FAQ"),
      note(m),
      cta(m, f),
    ],
    "realtor-website-demo.html": (m, f) => [
      heroOf(m, f),
      section("widgetSection", { widget: "realtorDemo" }),
      section("cardsSection", { ...band(m, "Features that turn visitors into leads."), cards: cards(m.querySelectorAll(".cards .fcard"), f) }),
      cta(m, f),
    ],
    "for-realtors.html": (m, f) => [
      heroOf(m, f),
      section("servicesSection", { ...band(m, "15 ways to take work off your desk."), category: "realtor" }),
      section("taskGroupsSection", { ...heading("#tasks", m), anchor: "tasks", groups: refs(groupIds), flow: steps(data.leadFlow) }),
      section("widgetSection", { ...heading("#followup", m), anchor: "followup", widget: "leadBoard" }),
      section("widgetSection", {
        kicker: "Your numbers",
        heading: "How long do your leads wait?",
        intro: "Type in your own numbers. The result is simple arithmetic, not a forecast.",
        anchor: "lead-speed",
        widget: "leadSpeed",
      }),
      section("widgetSection", { ...heading("#asks", m), anchor: "asks", widget: "asks" }),
      section("cardsSection", {
        ...band(m, "Pages for your kind of business."),
        cards: cards(m.querySelectorAll("a.fcard").filter((a) => a.getAttribute("href").startsWith("for/")), f),
      }),
      section("stepsSection", {
        ...band(m, "Simple, written, low-risk."),
        steps: steps(m.querySelectorAll(".pstep").map((p) => [text(p.querySelector("h3")), text(p.querySelector("p"))])),
      }),
      section("cardsSection", {
        cards: keyed(m.querySelectorAll(".proof > div").map((d) => ({ _type: "card", title: text(d.querySelector("b")), text: text(d.querySelector("span")) }))),
      }),
      section("richTextSection", { ...band(m, "Reference & demo"), body: shot(m) }),
      section("cardsSection", { cards: cards(m.querySelectorAll("a.cinfo"), f) }),
      form(m),
      faq(m, "Realtor FAQ"),
      section("postsSection", { heading: "Latest guides", posts: refs(data.posts.slice(0, 3).map((p) => postId(p.slug))) }),
    ],
    "thank-you.html": (m, f) => [heroOf(m, f), section("cardsSection", { cards: cards(m.querySelectorAll(".fcard"), f) })],
    "services/index.html": (m, f) => [
      heroOf(m, f),
      section("servicesSection", { ...band(m, "15 ways I take work off your desk."), category: "realtor" }),
      section("servicesSection", { ...band(m, "Engineering for businesses of any kind."), category: "developer" }),
      prose("How engagements work", m.querySelector(".prose").innerHTML.replace(/<h2>.*?<\/h2>/, ""), f),
      cta(m, f),
    ],
    "blog/index.html": (m, f) => [heroOf(m, f), section("postsSection", {}), cta(m, f)],
    "case-studies/index.html": (m, f) => [
      heroOf(m, f),
      section("caseStudiesSection", {}),
      section("richTextSection", { body: body(`<p>${m.querySelector("p.re-note").innerHTML}</p>`, f) }),
      cta(m, f),
    ],
    "projects/index.html": (m, f) => [heroOf(m, f), section("projectsSection", {}), cta(m, f)],
    "sitemap.html": (m, f) => [heroOf(m, f), section("widgetSection", { widget: "sitemap" })],
  };
  const singles = { "about.html": "aboutPage", "pricing.html": "pricingPage", "contact.html": "contactPage" };
  const titles = {
    "hire-me.html": "Hire me",
    "cv.html": "CV",
    "hire-remote-developer.html": "Hire a remote developer",
    "free-realtor-website-audit.html": "Free audit",
    "realtor-website-demo.html": "Realtor website demo",
    "for-realtors.html": "For Realtors",
    "thank-you.html": "Thank you",
    "services/index.html": "Services",
    "blog/index.html": "Blog",
    "case-studies/index.html": "Case studies",
    "projects/index.html": "Projects",
    "sitemap.html": "Sitemap",
  };
  for (const [file, build] of Object.entries(pageSections)) {
    const sections = build(main(file), file);
    const name = file.replace(/\/index\.html$|\.html$/, "");
    const id = singles[file];
    if (id) add({ _id: id, _type: id, seo: seo(file), sections });
    else add({ _id: `page-${name}`, _type: "page", title: titles[file], slug: slug(name), seo: seo(file), sections });
  }

  // ---------- privacy and terms: drafts for the owner to review ----------
  const draft = (id, title, html) =>
    add({
      _id: `page-${id}`,
      _type: "page",
      title,
      slug: slug(id),
      // Hidden from search engines until the owner has reviewed the text.
      seo: { _type: "seo", title: `${title} | Abdur Rauf`, description: `${title} for the website of Abdur Rauf.`, noindex: true },
      sections: [
        section("heroSection", { kicker: "Plain language, not legal advice", heading: title }),
        section("richTextSection", { body: body(html) }),
      ],
    });
  draft(
    "privacy",
    "Privacy",
    `<p>This page explains, in plain words, what happens to information on this website. It is a summary, not legal advice.</p>
<h2>When you send a form</h2>
<p>The forms ask for your name, email, and optionally your phone number, website, budget and a message. The website emails these details to me so I can reply. They are not saved in a database on this website.</p>
<p>The email is sent through Formspree or Resend, services that deliver form messages. Your details then sit in my email inbox. To have them deleted, email <a href="mailto:rauforakzai10@gmail.com">rauforakzai10@gmail.com</a>.</p>
<p>If you arrived through a link with campaign details (for example from a newsletter), those details and the page address are sent with the form, so I know which link helped.</p>
<h2>Visitor statistics</h2>
<p>Google Analytics counts visits only if you say yes when the site asks. It then sets cookies. If you say no, or your browser sends a Global Privacy Control signal, Google Analytics does not load. You can change your answer with the "Analytics choice" button at the bottom of every page.</p>
<h2>Things saved in your browser</h2>
<p>A few small settings stay in your own browser and are never sent to me: your theme and animation choice, your analytics answer, the "I'm here as" choice, your best score in the game, and form text you have typed but not sent yet (until you close the tab).</p>
<h2>Other services</h2>
<p>The website runs on Vercel. Its text and pictures are stored with Sanity. WhatsApp, LinkedIn and other links open those services, which have their own privacy rules.</p>
<h2>Questions</h2>
<p>Email <a href="mailto:rauforakzai10@gmail.com">rauforakzai10@gmail.com</a>.</p>`,
  );
  draft(
    "terms",
    "Terms",
    `<p>These are the basic terms for using this website. They are a summary, not legal advice.</p>
<h2>Work and prices</h2>
<p>Prices on this website are starting points. Every project gets a written scope and price before work begins, and that written agreement is what counts.</p>
<h2>No promised results</h2>
<p>I do not promise rankings, leads or sales. Results depend on your market, your offer and many things outside my control.</p>
<h2>Samples and demos</h2>
<p>Demo pages use fictional homes, prices and pictures. They show features, not real listings.</p>
<h2>Content on this website</h2>
<p>The guides on this website are general information. Check anything important for your own situation before you act on it.</p>
<h2>Links to other websites</h2>
<p>Links to client websites and other services lead to pages I do not control.</p>
<h2>Questions</h2>
<p>Email <a href="mailto:rauforakzai10@gmail.com">rauforakzai10@gmail.com</a>.</p>`,
  );

  // ---------- one niche page with its own layout, one with a client screenshot ----------
  const profileFile = "for/free-realtor-profile.html";
  const profile = main(profileFile);
  const profileHero = heroOf(profile, profileFile);
  const profileCta = cta(profile, profileFile);
  add({
    _id: "nichePage-free-realtor-profile",
    _type: "nichePage",
    order: 5,
    name: "Free Realtor profile",
    slug: slug("free-realtor-profile"),
    kicker: profileHero.kicker,
    heading: `${profileHero.heading} ${profileHero.headingSoft}`,
    lede: profileHero.intro,
    sections: [
      section("ctaSection", { buttons: profileHero.buttons }),
      section("stepsSection", {
        ...band(profile, "Three simple steps."),
        steps: steps(profile.querySelectorAll(".pstep").map((p) => [text(p.querySelector("h3")).replace(/^\d · /, ""), text(p.querySelector("p"))])),
      }),
      section("cardsSection", { ...band(profile, "See what I've built"), cards: cards(profile.querySelectorAll("a.cinfo"), profileFile) }),
    ],
    faqs: faq(profile, "Questions").faqs,
    ctaHeading: profileCta.heading,
    ctaText: profileCta.intro,
    seo: seo(profileFile),
  });
  docs.find((d) => d._id === "nichePage-houston-realtors").sections = [section("richTextSection", { body: shot(main("for/houston-realtors.html")) })];

  data.demoProperties.forEach((p, i) =>
    add({
      _id: `demoHome-${i + 1}`,
      _type: "demoHome",
      order: i + 1,
      name: p[1],
      area: p[2],
      price: `$${p[3].toLocaleString("en-US")}${p[7] === "rent" ? "/mo" : ""}`,
      priceValue: p[3],
      beds: p[4],
      baths: p[5],
      size: `${p[6].toLocaleString("en-US")} sqft`,
      kind: p[7],
      badge: p[8],
      image: image(`assets/images/demo/${p[0]}.webp`, `AI-generated sample image: ${p[1]}`),
    }),
  );

  return docs;
}
