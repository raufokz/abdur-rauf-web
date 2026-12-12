import { z } from "zod";

const optional = (max: number) => z.string().trim().max(max).default("");

/** The small footer form asks for an email only. */
export const QUICK_FORM = "footer-audit";

const context = {
  form_id: optional(60),
  page_url: optional(500),
  utm_source: optional(200),
  utm_medium: optional(200),
  utm_campaign: optional(200),
  utm_term: optional(200),
  utm_content: optional(200),
  _subject: optional(150),
};
const email = z.string().trim().max(200).pipe(z.email("Enter a valid email, e.g. name@brokerage.com."));
const required = (max: number) => z.string("This field is required.").trim().min(1, "This field is required.").max(max, "This is too long.");

const quick = z.object({ ...context, email });
const full = z.object({
  ...context,
  name: required(120),
  email,
  phone: optional(40).refine((v) => !v || v.replace(/\D/g, "").length >= 7, "Enter a valid phone / WhatsApp number with country code."),
  role: required(100),
  service: required(150),
  website: optional(300),
  budget: optional(60),
  message: z.string("This field is required.").trim().min(10, "Please add a few more details (10+ characters).").max(5000, "This is too long."),
  consent: z.literal("yes", "Please tick this box so I can reply."),
});

export function readLead(fields: Record<string, unknown>) {
  const result = (fields.form_id === QUICK_FORM ? quick : full).safeParse(fields);
  if (result.success) return { lead: result.data as Record<string, string> & { email: string } };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) errors[String(issue.path[0])] ??= issue.message;
  return { errors };
}

type Lead = Record<string, string> & { email: string };

async function post(url: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
}

/** Emails the lead. Uses Resend once it is set up, otherwise (or if it fails) Formspree. */
export async function deliver(lead: Lead) {
  const { RESEND_API_KEY: key, LEAD_FROM_EMAIL: from, LEAD_TO_EMAIL: to } = process.env;
  const formspree = process.env.FORMSPREE_FALLBACK_URL || "https://formspree.io/f/xaqzrjow";
  const { _subject, ...fields } = lead;
  const filled = Object.fromEntries(Object.entries(fields).filter(([, v]) => v));
  const subject = (_subject || "Website enquiry").replace(/[\r\n]+/g, " ");

  if (key && from && to) {
    const text = Object.entries(filled).map(([k, v]) => `${k}: ${v}`).join("\n");
    try {
      return await post("https://api.resend.com/emails", { from, to, reply_to: lead.email, subject, text }, { Authorization: `Bearer ${key}` });
    } catch (error) {
      console.error("Resend failed, trying Formspree:", error);
    }
  }
  await post(formspree, { ...filled, _subject: subject });
}
