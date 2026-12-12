"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";

export type DemoHome = { id: string; name: string; area: string; price: string; priceValue: number; beds: number; baths: number; size: string; kind: string; badge: string | null; picture: ReactNode };
const MAX_COMPARE = 3;
const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

type RangeProps = { label: string; value: number; set: (n: number) => void; min: number; max: number; step: number; text: string };
const Range = ({ label, value, set, text, ...range }: RangeProps) => (
  <label className="block">
    <span className="flex justify-between">{label} <b className="tabular-nums">{text}</b></span>
    <input type="range" className="h-6 w-full accent-accent" {...range} value={value} aria-valuetext={text} onChange={(e) => set(Number(e.target.value))} />
  </label>
);

function Calculator() {
  const [price, setPrice] = useState(485000);
  const [down, setDown] = useState(20);
  const [rate, setRate] = useState(6.5);
  const [years, setYears] = useState(30);
  const loan = price * (1 - down / 100);
  const monthly = rate / 100 / 12;
  return (
    <div className="studio-card space-y-4 p-6">
      <h3 className="text-xl">Mortgage calculator</h3>
      <Range label="Home price" value={price} set={setPrice} min={100000} max={1500000} step={5000} text={dollars(price)} />
      <Range label="Down payment" value={down} set={setDown} min={3} max={50} step={1} text={`${down}%`} />
      <Range label="Interest rate" value={rate} set={setRate} min={2} max={10} step={0.125} text={`${rate.toFixed(2)}%`} />
      <Range label="Term" value={years} set={setYears} min={10} max={30} step={5} text={`${years} yrs`} />
      <p className="rounded-xl bg-tile p-4">
        Estimated principal &amp; interest / month
        <output className="block font-display text-3xl font-bold">{dollars((loan * monthly) / (1 - (1 + monthly) ** (-years * 12)))}</output>
        <span className="text-sm text-muted">Illustration only, excludes taxes, insurance and fees.</span>
      </p>
    </div>
  );
}

const ROWS = [["Price", "price"], ["Area", "area"], ["Bedrooms", "beds"], ["Bathrooms", "baths"], ["Size", "size"]] as const;

export function RealtorDemo({ homes }: { homes: DemoHome[] }) {
  const tour = useRef<HTMLDialogElement>(null);
  const [tourFor, setTourFor] = useState("");
  const [kind, setKind] = useState("sale");
  const [search, setSearch] = useState("");
  const [beds, setBeds] = useState(0);
  const [price, setPrice] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [compared, setCompared] = useState<string[]>([]);

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (h: DemoHome) =>
    h.kind === kind &&
    h.beds >= beds &&
    (kind === "rent" || !price || (price === "low" ? h.priceValue < 500000 : h.priceValue >= 500000)) &&
    words.every((w) => `${h.name} ${h.area}`.toLowerCase().includes(w));
  const count = homes.filter(matches).length;
  const comparing = homes.filter((h) => compared.includes(h.id));

  return (
    <div>
      <div className="studio-card mb-6 grid items-end gap-4 bg-tile p-6 sm:grid-cols-2 lg:grid-cols-[auto_1fr_auto_auto]">
        <div role="group" aria-label="Buy or rent" className="flex gap-2">
          {[["sale", "Buy"], ["rent", "Rent"]].map(([value, label]) => (
            <button key={value} type="button" className="filter" aria-pressed={kind === value} onClick={() => setKind(value!)}>{label}</button>
          ))}
        </div>
        <label className="label">City or neighborhood<input type="search" className="field" placeholder="Try Katy" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label className="label">Bedrooms<select className="field" value={beds} onChange={(e) => setBeds(Number(e.target.value))}><option value={0}>Any beds</option><option value={2}>2+ beds</option><option value={3}>3+ beds</option><option value={4}>4+ beds</option></select></label>
        <label className="label">Price<select className="field" value={price} disabled={kind === "rent"} onChange={(e) => setPrice(e.target.value)}><option value="">Any price</option><option value="low">Under $500k</option><option value="high">$500k+</option></select></label>
      </div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-3xl">Featured sample homes</h2>
        <p aria-live="polite" className="text-sm text-muted">{count} sample home{count === 1 ? "" : "s"} · Saved {saved.length}</p>
      </div>
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {/* Hidden rather than removed, so every home is in the page for search engines. */}
        {homes.map((h) => (
          <li key={h.id} hidden={!matches(h)} className="studio-card overflow-hidden">
            <div className="relative">
              {h.picture}
              {h.badge && <span className="pill absolute top-3 left-3 bg-yellow px-3 py-1 text-xs font-semibold">{h.badge}</span>}
              <button type="button" aria-label={`Save ${h.name}`} aria-pressed={saved.includes(h.id)} className="pill absolute top-3 right-3 size-11 text-xl" onClick={() => setSaved(toggle(saved, h.id))}>{saved.includes(h.id) ? "♥" : "♡"}</button>
            </div>
            <div className="p-5">
              <p className="font-display text-2xl font-bold">{h.price}</p>
              <h3 className="text-xl">{h.name}</h3>
              <p className="text-sm text-muted">{h.area} · {h.beds} bd · {h.baths} ba · {h.size}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input type="checkbox" className="size-5" checked={compared.includes(h.id)} disabled={compared.length >= MAX_COMPARE && !compared.includes(h.id)} onChange={() => setCompared(toggle(compared, h.id))} />
                  Compare<span className="sr-only"> {h.name}</span>
                </label>
                <button type="button" className="filter" onClick={() => { setTourFor(h.name); tour.current?.showModal(); }}>Request a tour<span className="sr-only"> of {h.name}</span></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {!count && <p className="studio-card p-8 text-center">No sample homes match. Clear the search to see all.</p>}
      {comparing.length > 0 && (
        <div className="studio-card mt-6 overflow-x-auto p-6" tabIndex={0} role="region" aria-label="Compare homes">
          <table className="w-full text-left text-sm [&_td]:p-2 [&_th]:p-2">
            <caption className="mb-2 text-left font-semibold">Comparing {comparing.length} of up to {MAX_COMPARE} sample homes</caption>
            <thead><tr><td />{comparing.map((h) => <th key={h.id} scope="col">{h.name}</th>)}</tr></thead>
            <tbody>
              {ROWS.map(([label, field]) => (
                <tr key={label} className="border-t border-line"><th scope="row">{label}</th>{comparing.map((h) => <td key={h.id}>{h[field]}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <Link href="/contact" className="btn btn-accent mt-4">Like it? Let&apos;s build yours</Link>
        </div>
      )}
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <div className="studio-card p-6">
          <span aria-hidden="true" className="text-4xl">🏡</span>
          <h3 className="mt-3 text-xl">Your name, your brand</h3>
          <p className="mt-2 text-sm text-muted">A sample agent profile block with credentials, service areas and a direct way to book a call.</p>
        </div>
        <Calculator />
      </div>
      <dialog ref={tour} aria-labelledby="tour-heading" className="studio-card m-auto max-w-md p-8 backdrop:bg-black/60">
        <h3 id="tour-heading" className="text-2xl">Request a tour</h3>
        <p className="my-4 text-muted">Sample for <b>{tourFor}</b>. On a real site this form would go straight to your CRM and phone.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/contact" className="btn btn-accent">Want this on your site? Contact me</Link>
          <button type="button" className="btn" onClick={() => tour.current?.close()}>Close</button>
        </div>
      </dialog>
    </div>
  );
}
