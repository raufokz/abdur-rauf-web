// Compares a running copy of the new site with the old one:
//   node scripts/crawl.mjs http://localhost:3000            checks, exits 1 on a problem
//   node scripts/crawl.mjs http://localhost:3000 --report   also writes docs/content-parity.md
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "node-html-parser";

const REPO = join(import.meta.dirname, "..", "..");
const base = process.argv[2]?.replace(/\/$/, "");
if (!base) throw new Error("Give the address of the running site, for example http://localhost:3000");

const routes = JSON.parse(readFileSync(join(REPO, "docs/sanity-export/routes.json"), "utf8"));
/** Pages whose text differs on purpose. */
const EXPLAINED = JSON.parse(readFileSync(join(import.meta.dirname, "parity-notes.json"), "utf8"));
// Case studies we no longer publish, read from the same list the site hides with (web/src/lib/hidden-case-studies.json).
const HIDDEN = new Set(
  JSON.parse(readFileSync(join(import.meta.dirname, "..", "src", "lib", "hidden-case-studies.json"), "utf8")).map((slug) => `/case-studies/${slug}`),
);
const hidden = (to) => HIDDEN.has(to);
const problems = [];
const check = (ok, message) => ok || problems.push(message);

/** Follows redirects by hand, to count them. */
async function visit(path) {
  let url = base + path;
  for (let hops = 0; hops < 5; hops++) {
    const res = await fetch(url, { redirect: "manual" });
    if (res.status < 300 || res.status >= 400) return { status: res.status, hops, path: decodeURI(url.slice(base.length)) || "/", body: await res.text() };
    if (hops === 0 && res.status !== 301 && path !== "/cv.pdf") problems.push(`${path}: redirects with ${res.status}, not 301`);
    url = new URL(res.headers.get("location"), url).href;
  }
  return { status: 0, hops: 5, path, body: "" };
}

// ---------- 1. every old address reaches its new page in one hop ----------
let addresses = 0;
for (const { file, to } of routes) {
  if (!to || hidden(to)) continue;
  const plain = file.replace(/(^|\/)index\.html$/, "$1");
  const forms = plain === file ? [file] : [file, plain, plain.replace(/\/$/, "")];
  for (const form of forms.flatMap((f) => [`/${f}`, `/Abdur-Rauf/${f}`])) {
    const got = await visit(form);
    addresses++;
    check(got.status === 200 && got.path === to, `${form}: ended at ${got.path} with ${got.status}, expected ${to}`);
    check(got.hops <= 1, `${form}: ${got.hops} redirects`);
  }
}
check((await visit("/this-page-does-not-exist")).status === 404, "unknown page is not a 404");
check((await visit("/services/not-a-service")).status === 404, "unknown service is not a 404");

// ---------- 2. every new page: one h1, metadata, structured data, word count ----------
const words = (html) => {
  const main = parse(html).querySelector("main");
  main.querySelectorAll("script, style, svg, .ok-panel, [data-form-ui]").forEach((el) => el.remove());
  // .ok-panel is the message the old forms showed only after sending. It comes back with the Phase 4 form.
  // [data-form-ui] marks the step names and buttons of the two-step form (Phase 5): controls, not content.
  // A space between elements, so that "<b>a</b><b>b</b>" counts as two words.
  return parse(main.innerHTML.replace(/</g, " <")).text.split(/\s+/).filter(Boolean).length;
};
const live = routes.filter((r) => r.to && !r.legacy && !hidden(r.to));
const rows = [];
const titles = new Map();
const links = new Map();
for (const { file, to, title, description, noindex, jsonLd } of live) {
  const { status, body } = await visit(to);
  check(status === 200, `${to}: ${status}`);
  if (status !== 200) continue;
  const page = parse(body);
  const head = (sel, attr) => page.querySelector(sel)?.getAttribute(attr);
  check(page.querySelectorAll("h1").length === 1, `${to}: ${page.querySelectorAll("h1").length} h1 headings`);
  check(page.querySelector("title")?.text === title, `${to}: title is "${page.querySelector("title")?.text}", was "${title}"`);
  check(head('meta[name="description"]', "content") === description, `${to}: description changed`);
  check(new URL(head('link[rel="canonical"]', "href") ?? "x:").pathname === to, `${to}: canonical is ${head('link[rel="canonical"]', "href")}`);
  check(Boolean(head('meta[name="robots"]', "content")?.includes("noindex")) === noindex, `${to}: noindex should be ${noindex}`);
  check(head('meta[property="og:image"]', "content"), `${to}: no share picture`);
  check(!body.includes("—"), `${to}: contains an em dash`);
  const types = new Set(page.querySelectorAll('script[type="application/ld+json"]').flatMap((s) => [...s.text.matchAll(/"@type":"(\w+)"/g)].map((m) => m[1])));
  // Generic types that only label a value inside another object.
  for (const type of jsonLd) if (!["ImageObject", "Thing"].includes(type)) check(types.has(type), `${to}: structured data lost ${type}`);
  const [was, now] = [words(readFileSync(join(REPO, file), "utf8")), words(body)];
  const change = (now - was) / was;
  rows.push({ to, was, now, change });
  check(Math.abs(change) <= 0.05 || EXPLAINED[to], `${to}: ${was} words before, ${now} now (${(change * 100).toFixed(1)}%)`);
  titles.set(title, [...(titles.get(title) ?? []), to]);
  for (const a of page.querySelectorAll("a[href^='/']")) links.set(a.getAttribute("href"), to);
}
for (const [title, pages] of titles) check(pages.length === 1, `same title on ${pages.join(", ")}: ${title}`);

// ---------- 3. no broken links ----------
for (const [href, from] of links) {
  const [path, hash] = href.split("#");
  const { status, body } = await visit(path);
  check(status === 200, `${from}: link to ${href} gives ${status}`);
  if (hash) check(parse(body).querySelector(`[id="${hash}"]`), `${from}: ${href} points at a missing section`);
}

// ---------- 4. files for search engines ----------
const sitemap = (await visit("/sitemap.xml")).body;
const inSitemap = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname));
const wanted = live.filter((r) => !r.noindex).map((r) => r.to);
for (const path of wanted) check(inSitemap.has(path), `sitemap.xml is missing ${path}`);
check(inSitemap.size === wanted.length, `sitemap.xml has ${inSitemap.size} pages, expected ${wanted.length}`);
const robots = (await visit("/robots.txt")).body;
for (const line of ["User-Agent: GPTBot", "User-Agent: ClaudeBot", "Disallow: /studio", "Sitemap: "]) check(robots.includes(line), `robots.txt: no "${line}"`);
const llms = (await visit("/llms.txt")).body;
for (const path of wanted.filter((p) => /^\/(services|blog)\//.test(p))) check(llms.includes(path), `llms.txt is missing ${path}`);

// ---------- results ----------
const total = (k) => rows.reduce((n, r) => n + r[k], 0);
console.log(`${addresses} old addresses, ${rows.length} pages, ${links.size} links checked. Words: ${total("was")} before, ${total("now")} now.`);
if (process.argv.includes("--report")) {
  const pct = (n) => `${n > 0 ? "+" : ""}${(n * 100).toFixed(1)}%`;
  const lines = rows.map((r) => `| ${r.to} | ${r.was} | ${r.now} | ${pct(r.change)} | ${Math.abs(r.change) > 0.05 ? EXPLAINED[r.to] : ""} |`);
  writeFileSync(
    join(REPO, "docs/content-parity.md"),
    `# Content parity: old site and new site\n\nMade by \`web/scripts/crawl.mjs --report\`. Words are counted the same way on both sides: all text in \`<main>\`.\nA page may differ by up to 5%. Larger differences need a reason in \`web/scripts/parity-notes.json\`.\n\nTotal: ${total("was")} words before, ${total("now")} now (${pct(total("now") / total("was") - 1)}).\n\n| Page | Before | Now | Change | Reason if over 5% |\n|---|---|---|---|---|\n${lines.join("\n")}\n`,
  );
}
for (const p of problems) console.error(`✗ ${p}`);
console.log(problems.length ? `${problems.length} problems` : "No problems");
process.exit(problems.length ? 1 : 0);
