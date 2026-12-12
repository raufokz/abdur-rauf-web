import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "node-html-parser";
import { blocksToText, htmlToBlocks, newHref } from "./html-to-blocks.mjs";
import { buildSeed, REPO } from "./seed-data.mjs";

const docs = buildSeed();
const data = JSON.parse(readFileSync(join(REPO, "docs/sanity-export/static-content.json"), "utf8"));
const routes = JSON.parse(readFileSync(join(REPO, "docs/sanity-export/routes.json"), "utf8"));

function* walk(value, path = "") {
  yield [path, value];
  if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) yield* walk(v, `${path}.${k}`);
}
const everything = docs.flatMap((doc) => [...walk(doc, doc._id)]);

test("HTML conversion keeps every word", () => {
  const letters = (s) => s.replace(/\s+/g, "");
  const sources = [
    ...data.realtorServices.flatMap((s) => s.sections.map(([, , html]) => [html, `services/${s.slug}.html`])),
    ...data.posts.map((p) => [p.body, `blog/${p.slug}.html`]),
    ...[...data.developerServices, ...data.caseStudies].map((d) => [d.article, d.path]),
    ...data.homeFaqs.map((f) => [f.answerHtml, "index.html"]),
  ];
  assert.ok(sources.length > 70);
  for (const [html, page] of sources) {
    const blocks = htmlToBlocks(html, { page, toImage: () => ({}) });
    assert.equal(letters(blocksToText(blocks)), letters(parse(html).text), page);
  }
});

test("unknown HTML stops the seed", () => {
  assert.throws(() => htmlToBlocks("<video></video>"), /Unknown tag <video>/);
  assert.throws(() => htmlToBlocks("<p><kbd>x</kbd></p>"), /Unknown inline tag <kbd>/);
});

test("old links become new links", () => {
  assert.equal(newHref("../services/x.html", "blog/y.html"), "/services/x");
  assert.equal(newHref("z.html", "services/y.html"), "/services/z");
  assert.equal(newHref("projects/"), "/projects");
  assert.equal(newHref("index.html"), "/");
  assert.equal(newHref("pricing.html#trial"), "/pricing#trial");
  assert.equal(newHref("mailto:a@b.co"), "mailto:a@b.co");
});

test("document ids are unique and contain no dots", () => {
  const ids = docs.map((d) => d._id);
  assert.equal(new Set(ids).size, ids.length);
  // Sanity hides documents with dots in the id from public queries.
  assert.deepEqual(ids.filter((id) => id.includes(".")), []);
});

test("expected number of documents", () => {
  const count = Object.groupBy(docs, (d) => d._type);
  const expected = {
    service: 23, project: 27, blogPost: 7, caseStudy: 3, nichePage: 5, testimonial: 4, task: 16, taskGroup: 4,
    timelineItem: 8, photo: 5, pricingPlan: 4, tool: 13, page: 14, demoHome: 4, siteSettings: 1, homePage: 1,
  };
  for (const [type, n] of Object.entries(expected)) assert.equal(count[type]?.length, n, type);
});

test("every reference points at a seeded document", () => {
  const ids = new Set(docs.map((d) => d._id));
  for (const [path, v] of everything) if (path.endsWith("._ref")) assert.ok(ids.has(v), `${path} -> ${v}`);
});

test("every internal link points at a real page", () => {
  // Old pages, plus pages that are new on this site.
  const pages = new Set([...routes.map((r) => r.to), "/cv.pdf", "/privacy", "/terms"]);
  for (const [path, v] of everything)
    if (path.endsWith(".href") && v.startsWith("/")) assert.ok(pages.has(v.split(/[?#]/)[0]), `${path} -> ${v}`);
});

test("every object in an array has a unique key", () => {
  for (const [path, v] of everything) {
    if (!Array.isArray(v) || typeof v[0] !== "object") continue;
    const keys = v.map((x) => x._key);
    assert.ok(keys.every(Boolean), `${path} has an item without _key`);
    assert.equal(new Set(keys).size, keys.length, path);
  }
});

test("no empty text, every image has alt text", () => {
  for (const [path, v] of everything) {
    assert.notEqual(v, "", `${path} is empty`);
    if (v?._sanityAsset?.startsWith("image@")) assert.ok(v.alt, `${path} has no alt`);
  }
});

test("unproven claims are off", () => {
  const process = docs.find((d) => d._id === "homePage").sections.find((s) => s._type === "processSection");
  assert.deepEqual([process.showUptime, process.showResponseTime, process.showLighthouse], [false, false, false]);
});
