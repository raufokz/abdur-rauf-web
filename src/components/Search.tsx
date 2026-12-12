"use client";

import type { FuseResult } from "fuse.js";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { SearchItem } from "@/app/search.json/route";
import { track } from "@/lib/track";

const OPEN_EVENT = "opensearch";
/** Other parts of the site (the 404 page) can open the search box. */
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

type Finder = (query: string) => SearchItem[];
let finder: Promise<Finder> | null = null;
// Loaded the first time someone opens the box, not with the page.
const loadFinder = () =>
  (finder ??= Promise.all([import("fuse.js"), fetch("/search.json").then((r) => r.json() as Promise<SearchItem[]>)]).then(([{ default: Fuse }, items]) => {
    const fuse = new Fuse(items, { keys: [{ name: "title", weight: 3 }, "kind", "text"], threshold: 0.2, ignoreLocation: true, minMatchCharLength: 2 });
    return (query: string) => (query.trim() ? fuse.search(query, { limit: 8 }).map((r: FuseResult<SearchItem>) => r.item) : items.filter((i) => i.kind === "Page").slice(0, 8));
  }));

/** The search button in the header, and Ctrl + K / Cmd + K anywhere. */
export function Search() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchItem[]>([]);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const open = () => {
      if (dialog.current?.open) return;
      dialog.current?.showModal();
      loadFinder().then((find) => setResults(find("")), () => setFailed(true));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, open);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, open);
    };
  }, []);

  const search = (value: string) => {
    setQuery(value);
    setActive(0);
    void loadFinder().then((find) => setResults(find(value)));
  };
  const go = (item: SearchItem | undefined) => {
    if (!item) return;
    track("search_use", { list: "site", query: query.slice(0, 60) });
    dialog.current?.close();
    if (item.path.startsWith("/")) router.push(item.path);
    else window.open(item.path, "_blank", "noopener");
  };

  return (
    <>
      <button type="button" className="pill flex h-12 items-center gap-2 px-4 text-sm" aria-haspopup="dialog" onClick={openSearch}>
        <span aria-hidden="true">⌕</span>
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd className="hidden font-mono text-xs text-muted xl:inline">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search the site"
        className="studio-card mx-auto mt-[10vh] w-[min(640px,92vw)] p-0 text-ink backdrop:bg-black/50"
        onClose={() => search("")}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        <input
          type="search"
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={results[active] ? `${id}-${active}` : undefined}
          aria-label="Search pages, services, projects and guides"
          placeholder="Search pages, services, projects and guides"
          className="w-full border-b-[1.5px] border-ink bg-transparent px-5 py-4 text-lg outline-none"
          value={query}
          onChange={(e) => search(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + results.length) % Math.max(results.length, 1));
            }
            if (e.key === "Enter") go(results[active]);
          }}
        />
        <ul id={`${id}-list`} role="listbox" aria-label="Results" className="max-h-[60vh] overflow-y-auto p-2">
          {results.map((r, i) => (
            <li
              key={r.path}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              className="flex cursor-pointer items-baseline justify-between gap-4 rounded-xl px-4 py-3 aria-selected:bg-tile"
              onMouseMove={() => setActive(i)}
              onClick={() => go(r)}
            >
              <span>{r.title}</span>
              <span className="shrink-0 font-mono text-xs text-muted uppercase">{r.kind}</span>
            </li>
          ))}
        </ul>
        <p role="status" className="px-6 pb-4 text-sm text-muted">
          {failed ? "Search could not load. Try the menu instead." : query && !results.length ? "Nothing found. Try another word." : ""}
        </p>
      </dialog>
    </>
  );
}
