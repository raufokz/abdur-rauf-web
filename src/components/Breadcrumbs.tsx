import Link from "next/link";
import type { Crumb } from "@/lib/jsonld";

export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="wrap pt-10 text-sm text-muted">
      <ol className="flex flex-wrap gap-x-2">
        {crumbs.map((c, i) =>
          i < crumbs.length - 1 ? (
            <li key={c.path}>
              <Link href={c.path} className="underline underline-offset-4">{c.name}</Link> <span aria-hidden="true">/</span>
            </li>
          ) : (
            <li key={c.path} aria-current="page">{c.name}</li>
          ),
        )}
      </ol>
    </nav>
  );
}
