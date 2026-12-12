import "server-only";
import { createClient, type ClientReturn } from "next-sanity";
import { apiVersion, dataset, projectId } from "./env";

/** Every Sanity request carries this tag, so one webhook call refreshes the whole site. */
export const SANITY_TAG = "sanity";

// The Next.js cache sits in front of this, so ask the live API and never cache a stale CDN copy.
const client = createClient({ projectId, dataset, apiVersion, useCdn: false, perspective: "published" });

async function fromFixture(query: string, params: Record<string, unknown>) {
  const [{ evaluate, parse }, { readFile }] = await Promise.all([import("groq-js"), import("node:fs/promises")]);
  const lines = (await readFile(".seed/seed.ndjson", "utf8")).trim().split("\n");
  const result = await evaluate(parse(query, { params }), { dataset: lines.map((l) => JSON.parse(l)), params });
  return result.get();
}

export async function sanityFetch<const Q extends string>(
  query: Q,
  params: Record<string, unknown> = {},
): Promise<ClientReturn<Q>> {
  if (process.env.SANITY_FIXTURE) return fromFixture(query, params);
  return client.fetch<ClientReturn<Q>>(query, params, { next: { tags: [SANITY_TAG], revalidate: 3600 } });
}
