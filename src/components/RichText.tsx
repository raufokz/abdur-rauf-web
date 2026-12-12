import { PortableText, toPlainText, type PortableTextBlock, type PortableTextComponents } from "next-sanity";
import { Children, isValidElement, type ReactNode } from "react";
import type { BlockContent, SimpleText } from "@/sanity/types";
import { HeadingLink } from "./fun/HeadingLink";
import { Picture } from "./Picture";
import { SmartLink } from "./SmartLink";

type Value = BlockContent | SimpleText;
type BlockOf<T extends BlockContent[number]["_type"]> = Extract<BlockContent[number], { _type: T }>;

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const textOf = (node: ReactNode): string =>
  Children.toArray(node)
    .map((c) => (typeof c === "string" ? c : isValidElement<{ children?: ReactNode }>(c) ? textOf(c.props.children) : ""))
    .join("");

/** The h2 headings of a text, for an "On this page" list. */
export const headingsOf = (value: Value | null | undefined) =>
  (value ?? []).flatMap((b) => {
    if (b._type !== "block" || b.style !== "h2") return [];
    const title = toPlainText([b as PortableTextBlock]);
    return [{ id: slugify(title), title }];
  });

const components: PortableTextComponents = {
  block: {
    h2: ({ children }) => {
      const id = slugify(textOf(children));
      return <h2 id={id} className="group">{children} <HeadingLink id={id} /></h2>;
    },
    note: ({ children }) => <p className="note">{children}</p>,
  },
  marks: {
    link: ({ children, value }) => <SmartLink href={value?.href ?? "#"}>{children}</SmartLink>,
  },
  types: {
    figure: ({ value }: { value: BlockOf<"figure"> }) => (
      <figure>
        <Picture image={value.image} width={1000} sizes="(min-width: 1024px) 760px, 100vw" className="rounded-card border border-line" />
        {value.caption && <figcaption>{value.caption}</figcaption>}
      </figure>
    ),
    specGrid: ({ value }: { value: BlockOf<"specGrid"> }) => (
      <dl className="spec-grid">
        {value.items?.map((item) => (
          <div key={item._key}>
            <dt>{item.term}</dt>
            <dd>{item.value && <RichText value={item.value} />}</dd>
          </div>
        ))}
      </dl>
    ),
    dataTable: ({ value }: { value: BlockOf<"dataTable"> }) => (
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Table">
        <table>
          <thead>
            <tr>{value.headers?.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
          </thead>
          <tbody>
            {value.rows?.map((row) => (
              <tr key={row._key}>{row.cells?.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
    callout: ({ value }: { value: BlockOf<"callout"> }) => (
      <div className="studio-card bg-yellow p-5">
        {value.title && <b className="block">{value.title}</b>}
        {value.text}
      </div>
    ),
  },
};

// An inline box inside the paragraph lets CSS colour the text line by line.
const inline: PortableTextComponents = { ...components, block: { normal: ({ children }) => <p><span>{children}</span></p> } };

export function RichText({ value, inlineParagraphs }: { value: Value | null | undefined; inlineParagraphs?: boolean }) {
  return value ? <PortableText value={value as PortableTextBlock[]} components={inlineParagraphs ? inline : components} /> : null;
}
