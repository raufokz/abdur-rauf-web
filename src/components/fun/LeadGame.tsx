"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { confetti, confettiFrom } from "@/lib/confetti";
import { useOnScreen, useStill } from "@/lib/motion";
import { track } from "@/lib/track";

const GOOD = ["🏠", "📞", "💬", "📧", "🔑", "📅"];
const BAD = ["🐞", "🔥"];
const SECONDS = 30;
const KEY = "ar_leadgame_best"; // Same name as on the old site, so best scores survive.

type Bubble = { id: number; bad: boolean; icon: string; left: number; top: number; born: number; life: number };
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]!;

export function LeadGame({ games }: { games: { name: string | null; href: string | null }[] }) {
  const arena = useRef<HTMLDivElement>(null);
  const still = useStill();
  const onScreen = useOnScreen(arena);
  const [playing, setPlaying] = useState(false);
  const [played, setPlayed] = useState(false);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [best, setBest] = useState(0);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const over = playing && left <= 0;
  const running = playing && onScreen && !over;

  // The clock and new bubbles wait while the game is off screen or the tab is hidden.
  useEffect(() => {
    if (!running) return;
    const clock = setInterval(() => setLeft((s) => s - 1), 1000);
    let id = 0;
    const drop = () => {
      const now = performance.now();
      const bad = Math.random() < 0.22;
      const bubble = { id: now, bad, icon: pick(bad ? BAD : GOOD), left: 4 + Math.random() * 80, top: 5 + Math.random() * 75, born: now, life: 2600 + Math.random() * 2200 };
      setBubbles((all) => [...all.filter((b) => now - b.born < b.life), bubble]);
      id = window.setTimeout(drop, 330 + Math.random() * 420);
    };
    drop();
    return () => {
      clearInterval(clock);
      clearTimeout(id);
      setBubbles([]);
    };
  }, [running]);

  const start = () => {
    let stored = 0;
    try {
      stored = Number(localStorage.getItem(KEY)) || 0;
    } catch {} // private browsing
    setBest((b) => Math.max(b, stored));
    setScore(0);
    setLeft(SECONDS);
    setPlaying(true);
    setPlayed(false);
    track("game_play");
    arena.current?.focus();
  };

  useEffect(() => {
    if (!over) return;
    const id = setTimeout(() => {
      setPlaying(false);
      setPlayed(true);
      track("game_score", { score });
      if (arena.current) confettiFrom(arena.current, score > 15 ? 120 : 60);
      if (score <= best) return;
      setBest(score);
      try {
        localStorage.setItem(KEY, String(score));
      } catch {}
    });
    return () => clearTimeout(id);
  }, [over, score, best]);

  const hit = (b: Bubble, x: number, y: number) => {
    if (!running || !bubbles.some((other) => other.id === b.id)) return;
    setScore((s) => Math.max(0, s + (b.bad ? -2 : 1)));
    setBubbles((all) => all.filter((other) => other.id !== b.id));
    confetti(x, y, b.bad ? 8 : 16);
  };
  // Keyboard players press Space to catch the oldest lead.
  const catchOldest = () => {
    const lead = bubbles.find((b) => !b.bad);
    const r = arena.current?.getBoundingClientRect();
    if (lead && r) hit(lead, r.left + (r.width * lead.left) / 100, r.top + r.height / 2);
  };

  const stats = [["Score", score], ["Seconds", Math.max(0, left)], ["Best", best]] as const;
  return (
    <div className="studio-card grid gap-8 bg-yellow p-6 sm:p-8 lg:grid-cols-2">
      <div>
        <p className="kicker">Bonus round</p>
        <h3 className="text-3xl">Catch the leads.</h3>
        <p className="mt-3">Real leads should never hit the floor. You have 30 seconds. Tap the houses, calls and messages. Avoid the bugs and fires. On a keyboard, press Space to catch.</p>
        <dl className="my-5 flex gap-8">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-sm">{label}</dt>
              <dd data-stat={label} className="font-display text-4xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="btn btn-ink" disabled={playing} onClick={start}>{playing ? "Go!" : played ? "Play again" : "Start game"}</button>
        <p aria-live="polite" className="mt-4">
          {!played ? (
            "Catch 🏠 📞 💬 📧, avoid 🐞 🔥"
          ) : score > 15 ? (
            <>🏆 {score} leads caught. Imagine that follow-up speed on your real pipeline. <Link href="/pricing#trial" className="underline">Start a $100 trial</Link></>
          ) : (
            <>You caught {score}. Try again, or <Link href="/pricing#trial" className="underline">let me catch the real ones</Link>.</>
          )}
        </p>
        {games.length > 0 && (
          <p className="mt-4 text-sm">
            More games:{" "}
            {games.map((g, i) => g.href && <span key={g.href}>{i > 0 && " · "}<a href={g.href} target="_blank" rel="noopener" className="underline">{g.name}</a></span>)}
          </p>
        )}
      </div>
      <div
        ref={arena}
        tabIndex={playing ? 0 : -1}
        role="group"
        aria-label="Game area"
        className="arena"
        onKeyDown={(e) => {
          if (e.key !== " ") return;
          e.preventDefault();
          catchOldest();
        }}
      >
        {!playing && <span className="absolute inset-0 grid place-items-center text-muted">Press start</span>}
        {bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            tabIndex={-1}
            aria-label={b.bad ? "Bug, avoid" : "Lead, catch"}
            className={still ? "bubble" : "bubble falling"}
            style={still ? { left: `${b.left}%`, top: `${b.top}%` } : { left: `${b.left}%`, animationDuration: `${b.life}ms` }}
            onPointerDown={(e) => hit(b, e.clientX, e.clientY)}
          >
            {b.icon}
          </button>
        ))}
      </div>
    </div>
  );
}
