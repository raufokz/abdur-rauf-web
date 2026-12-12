import { getSettings } from "@/components/settings";

/** Always the CV that is uploaded in Studio. */
export async function GET(request: Request) {
  const settings = await getSettings();
  return Response.redirect(settings?.cvUrl ?? new URL("/cv", request.url), 307);
}
