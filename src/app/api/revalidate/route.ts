import { revalidateTag } from "next/cache";
import { parseBody } from "next-sanity/webhook";
import type { NextRequest } from "next/server";
import { SANITY_TAG } from "@/sanity/fetch";

/** Called by the Sanity webhook whenever content is published. */
export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) return new Response("Webhook secret is not configured", { status: 503 });

  const { isValidSignature } = await parseBody(request, secret);
  if (!isValidSignature) return new Response("Invalid signature", { status: 401 });

  revalidateTag(SANITY_TAG, { expire: 0 });
  return Response.json({ revalidated: true });
}
