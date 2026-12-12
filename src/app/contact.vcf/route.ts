import { getSettings } from "@/components/settings";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

const escape = (s: string) => s.replace(/[\\,;]/g, (c) => `\\${c}`);

/** A contact card for phones and address books, from the details in Studio. */
export async function GET() {
  const s = await getSettings();
  const name = s?.name ?? "Abdur Rauf";
  const [first, ...rest] = name.split(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escape(rest.join(" "))};${escape(first ?? "")};;;`,
    `FN:${escape(name)}`,
    s?.roleLine && `TITLE:${escape(s.roleLine)}`,
    s?.email && `EMAIL;TYPE=INTERNET:${s.email}`,
    s?.phone && `TEL;TYPE=CELL:${s.phone.replace(/\s/g, "")}`,
    s?.location && `ADR;TYPE=WORK:;;;${escape(s.location)};;;`,
    `URL:${siteUrl}`,
    "END:VCARD",
  ].filter(Boolean);
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": 'attachment; filename="abdur-rauf.vcf"' },
  });
}
