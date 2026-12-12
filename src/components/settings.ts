import { cache } from "react";
import { sanityFetch } from "@/sanity/fetch";
import { NAV_SERVICES_QUERY, SETTINGS_QUERY } from "@/sanity/queries";

/** Site-wide content. Cached per request, so the header, footer and page share one fetch. */
export const getSettings = cache(() => sanityFetch(SETTINGS_QUERY));
export const getNavServices = cache(() => sanityFetch(NAV_SERVICES_QUERY));

export function whatsappLink(settings: { whatsappUrl?: string | null; whatsappMessage?: string | null } | null) {
  if (!settings?.whatsappUrl) return null;
  const url = new URL(settings.whatsappUrl);
  if (settings.whatsappMessage) url.searchParams.set("text", settings.whatsappMessage);
  return url.href;
}
