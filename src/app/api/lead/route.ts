import { deliver, readLead } from "@/lib/lead";
import { tooMany } from "@/lib/rate-limit";

async function isHuman(token: unknown, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    signal: AbortSignal.timeout(5000),
  });
  return ((await res.json()) as { success: boolean }).success;
}

export async function POST(request: Request) {
  const { headers } = request;
  const wantsJson = headers.get("accept")?.includes("application/json");
  // Without JavaScript the browser shows this answer itself, so it must be readable.
  const fail = (status: number, error: string, errors?: Record<string, string>) =>
    wantsJson ? Response.json({ error, errors }, { status }) : new Response(`${error} ${Object.values(errors ?? {}).join(" ")} Go back and try again.`, { status });
  // A relative address, so it works on any domain.
  const done = () => (wantsJson ? Response.json({ ok: true }) : new Response(null, { status: 303, headers: { Location: "/thank-you" } }));

  const origin = headers.get("origin");
  if (origin && URL.parse(origin)?.host !== (headers.get("x-forwarded-host") ?? headers.get("host"))) return fail(403, "This form can only be sent from this site.");
  if (Number(headers.get("content-length")) > 50_000) return fail(413, "That message is too long.");

  let fields: Record<string, unknown>;
  try {
    fields = Object.fromEntries(await request.formData());
  } catch {
    return fail(400, "The form could not be read.");
  }
  // Only bots fill in the hidden field. Let them think it worked.
  if (fields._gotcha) return done();

  const { lead, errors } = readLead(fields);
  if (!lead) return fail(400, "Please fix the highlighted fields.", errors);

  // Vercel sets x-real-ip itself, so visitors cannot fake it.
  const ip = headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (await tooMany(ip)) return fail(429, "Too many messages. Please try again in a few minutes.");

  try {
    if (!(await isHuman(fields["cf-turnstile-response"], ip))) return fail(400, "Please complete the spam check.");
    await deliver(lead);
  } catch (error) {
    console.error("Lead not delivered:", error);
    return fail(502, "Your message could not be sent.");
  }
  return done();
}
