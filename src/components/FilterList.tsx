"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { track } from "@/lib/track";

type Item = { id: string; tags: string[]; text: string; node: ReactNode };
type Props = {
  items: Item[];
  /** Name of the web address parameter, so a filtered view can be shared as a link. */
  param: string;
  filters: { value: string; label: string }[];
  noun: string;
  searchLabel?: string;
};

const EVENT = "filterchange";
const subscribe = (notify: () => void) => {
  for (const e of [EVENT, "popstate"]) window.addEventListener(e, notify);
  return () => {
    for (const e of [EVENT, "popstate"]) window.removeEventListener(e, notify);
  };
};
// The server renders every item, so search engines always see the full list.
const useQuery = () => new URLSearchParams(useSyncExternalStore(subscribe, () => location.search, () => ""));

function setQuery(name: string, value: string) {
  const query = new URLSearchParams(location.search);
  if (value) query.set(name, value);
  else query.delete(name);
  history.replaceState(history.state, "", `${location.pathname}${query.size ? `?${query}` : ""}${location.hash}`);
  window.dispatchEvent(new Event(EVENT));
}

export function FilterList({ items, param, filters, noun, searchLabel }: Props) {
  const query = useQuery();
  const active = query.get(param) ?? "";
  const search = searchLabel ? (query.get("q") ?? "") : "";
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter((i) => (!active || i.tags.includes(active)) && words.every((w) => i.text.toLowerCase().includes(w)));

  const options = [{ value: "", label: "All", count: items.length }, ...filters.map((f) => ({ ...f, count: items.filter((i) => i.tags.includes(f.value)).length }))];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label={`Filter ${noun}`} className="flex flex-wrap gap-2">
          {options.map((o) => (
            <button key={o.value} type="button" aria-pressed={active === o.value} onClick={() => setQuery(param, o.value)} className="filter">
              {o.label} <span className="text-xs opacity-75">{o.count}</span>
            </button>
          ))}
        </div>
        {searchLabel && (
          <input type="search" value={search} onChange={(e) => setQuery("q", e.target.value)} onBlur={() => search && track("search_use", { list: noun, results: shown.length })} aria-label={searchLabel} placeholder={searchLabel} className="field max-w-xs" />
        )}
      </div>
      <p aria-live="polite" className="mb-5 text-sm text-muted">
        {shown.length} of {items.length} {noun}
      </p>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((i) => <li key={i.id}>{i.node}</li>)}
      </ul>
      {!shown.length && (
        <p className="studio-card p-8 text-center">
          Nothing matches that search.{" "}
          <button type="button" className="underline" onClick={() => { setQuery(param, ""); setQuery("q", ""); }}>Show all</button>
        </p>
      )}
    </>
  );
}
