import { redirectOrNotFound } from "@/lib/pages";

/** Addresses that match no page. The owner may have made a Redirect for them in Studio. */
export default async function CatchAll({ params }: { params: Promise<{ path: string[] }> }) {
  await redirectOrNotFound(`/${(await params).path.join("/")}`);
}
