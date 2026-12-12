import { parse } from "node-html-parser";

/**
 * Converts the old site's HTML into Portable Text.
 * It throws on any tag it does not know, so content is never dropped silently.
 */

let counter = 0;
export const key = () => `k${(counter++).toString(36).padStart(5, "0")}`;
export const resetKeys = () => {
  counter = 0;
};
/** Adds the _key that Sanity needs on every array item. */
export const keyed = (items) => items.map((item) => ({ _key: key(), ...item }));

const MARKS = { strong: "strong", b: "strong", em: "em", i: "em", code: "code" };
const squash = (text) => text.replace(/\s+/g, " ");
const tagOf = (node) => (node.nodeType === 1 ? node.tagName.toLowerCase() : "");

/** "services/x.html" found on page "blog/y.html" becomes "/services/x". */
export function newHref(href, fromPage = "index.html") {
  if (/^(https?:|mailto:|tel:)/.test(href)) return href;
  if (href.startsWith("#")) return href === "#contact" ? "/contact" : href;
  const url = new URL(href, `https://old.invalid/${fromPage}`);
  if (url.pathname.endsWith("/AbdurRauf.pdf")) return "/cv.pdf";
  const path = url.pathname.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
  return (path.replace(/\/$/, "") || "/") + url.search + url.hash;
}

function inline(nodes, page, marks = [], out = { children: [], markDefs: [] }) {
  for (const node of nodes) {
    if (node.nodeType === 3) {
      const text = squash(node.text);
      if (text) out.children.push({ _type: "span", _key: key(), text, marks: [...marks] });
      continue;
    }
    if (node.nodeType !== 1) continue;
    const tag = tagOf(node);
    if (MARKS[tag]) inline(node.childNodes, page, [...marks, MARKS[tag]], out);
    else if (tag === "br") out.children.push({ _type: "span", _key: key(), text: "\n", marks: [...marks] });
    else if (tag === "a") {
      const def = { _type: "link", _key: key(), href: newHref(node.getAttribute("href"), page) };
      out.markDefs.push(def);
      inline(node.childNodes, page, [...marks, def._key], out);
    } else throw new Error(`Unknown inline tag <${tag}> on ${page}`);
  }
  return out;
}

function block(nodes, page, extra = {}) {
  const { children, markDefs } = inline(nodes, page);
  if (children.length) {
    children[0].text = children[0].text.trimStart();
    children[children.length - 1].text = children[children.length - 1].text.trimEnd();
  }
  const kept = children.filter((c) => c.text !== "");
  return kept.length ? { _type: "block", _key: key(), style: "normal", markDefs, children: kept, ...extra } : null;
}

function list(node, page, level = 1) {
  const listItem = tagOf(node) === "ol" ? "number" : "bullet";
  const out = [];
  for (const li of node.childNodes.filter((n) => n.nodeType === 1)) {
    if (tagOf(li) !== "li") throw new Error(`Unexpected <${tagOf(li)}> in a list on ${page}`);
    const nested = li.childNodes.filter((n) => ["ul", "ol"].includes(tagOf(n)));
    out.push(block(li.childNodes.filter((n) => !nested.includes(n)), page, { listItem, level }));
    for (const sub of nested) out.push(...list(sub, page, level + 1));
  }
  return out;
}

const cells = (row, page) =>
  row.querySelectorAll("th, td").map((cell) => {
    if (cell.querySelector("a")) throw new Error(`Link inside a table on ${page}; tables hold plain text only`);
    return squash(cell.text).trim();
  });

function table(node, page) {
  const [head, ...rows] = node.querySelectorAll("tr");
  if (!head.querySelector("th")) throw new Error(`Table without headings on ${page}`);
  return {
    _type: "dataTable",
    _key: key(),
    headers: cells(head, page),
    rows: rows.map((row) => ({ _type: "tableRow", _key: key(), cells: cells(row, page) })),
  };
}

function specGrid(node, page) {
  const items = node.querySelectorAll("dt").map((dt) => ({
    _type: "specItem",
    _key: key(),
    term: squash(dt.text).trim(),
    value: [block(dt.parentNode.querySelector("dd").childNodes, page)],
  }));
  return { _type: "specGrid", _key: key(), items };
}

function figure(node, page, toImage) {
  const image = node.querySelector("img");
  // Prefer the WebP that the old page offered first.
  const src = node.querySelector("source")?.getAttribute("srcset") ?? image.getAttribute("src");
  const path = new URL(src, `https://old.invalid/${page}`).pathname.slice(1);
  const caption = node.querySelector("figcaption")?.text.trim();
  return { _type: "figure", _key: key(), image: toImage(path, image.getAttribute("alt")), ...(caption && { caption }) };
}

export function htmlToBlocks(html, { page = "index.html", toImage } = {}) {
  const out = [];
  for (const node of parse(html).childNodes) {
    if (node.nodeType === 3) {
      // Bare text between tags is a paragraph in its own right.
      if (node.text.trim()) out.push(block([node], page));
      continue;
    }
    if (node.nodeType !== 1) continue;
    const tag = tagOf(node);
    if (tag === "p") out.push(block(node.childNodes, page, node.classList.contains("note") ? { style: "note" } : {}));
    else if (["h2", "h3", "blockquote"].includes(tag)) out.push(block(node.childNodes, page, { style: tag }));
    else if (tag === "ul" || tag === "ol") out.push(...list(node, page));
    else if (tag === "table") out.push(table(node, page));
    else if (tag === "dl") out.push(specGrid(node, page));
    else if (tag === "figure") out.push(figure(node, page, toImage));
    else throw new Error(`Unknown tag <${tag}> on ${page}`);
  }
  return out.filter(Boolean);
}

/** Plain text to a one-paragraph Portable Text value. */
export const textToBlocks = (text) => [
  { _type: "block", _key: key(), style: "normal", markDefs: [], children: [{ _type: "span", _key: key(), text, marks: [] }] },
];

/** All visible words, used to prove that a conversion lost nothing. */
export function blocksToText(value) {
  if (Array.isArray(value)) return value.map(blocksToText).join(" ");
  switch (value?._type) {
    case "block":
      return value.children.map((c) => c.text).join("");
    case "specGrid":
      return value.items.map((i) => `${i.term} ${blocksToText(i.value)}`).join(" ");
    case "dataTable":
      return [value.headers, ...value.rows.map((r) => r.cells)].flat().join(" ");
    case "figure":
      return value.caption ?? "";
    default:
      throw new Error(`Cannot read text of ${value?._type}`);
  }
}
