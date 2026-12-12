import Link from "next/link";
import { getSettings, whatsappLink } from "./settings";

/** WhatsApp button on large screens, a two-button bar at the bottom on phones. */
export async function FloatingActions() {
  const whatsapp = whatsappLink(await getSettings());
  return (
    <>
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener" className="wa-float btn btn-whatsapp fixed right-6 bottom-6 z-40 hidden lg:inline-flex">
          WhatsApp
        </a>
      )}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t-[1.5px] border-ink bg-bg p-2 lg:hidden">
        <Link href="/contact" className="btn btn-accent flex-1">
          Get a free quote
        </Link>
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener" className="btn btn-whatsapp flex-1">
            WhatsApp
          </a>
        )}
      </div>
    </>
  );
}
