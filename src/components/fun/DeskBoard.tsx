"use client";

import { useRef, useState } from "react";
import { confettiFrom } from "@/lib/confetti";

type Tool = { _id: string; icon?: string; name?: string; tip?: string };
type Place = { x: number; y: number; turn: number };
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };

/** Chips sit in normal rows ("tidy"). Dragging only adds an offset, so tidying is removing it. */
export function DeskBoard({ tools }: { tools: Tool[] }) {
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; x: number; y: number } | null>(null);
  const [places, setPlaces] = useState<Record<string, Place>>({});
  const [tip, setTip] = useState("Tap or hover a tool to see what I use it for.");

  /** Keeps a chip on the board. */
  const put = (chip: HTMLElement, id: string, x: number, y: number, turn = 0) => {
    const { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = chip;
    const maxX = (board.current?.clientWidth ?? 0) - l - w;
    const maxY = (board.current?.clientHeight ?? 0) - t - h;
    setPlaces((p) => ({ ...p, [id]: { x: Math.min(Math.max(x, -l), maxX), y: Math.min(Math.max(y, -t), maxY), turn } }));
  };
  const mess = () => {
    const el = board.current;
    if (!el) return;
    el.querySelectorAll<HTMLElement>("[data-id]").forEach((chip) => {
      const x = Math.random() * (el.clientWidth - chip.offsetWidth) - chip.offsetLeft;
      const y = Math.random() * (el.clientHeight - chip.offsetHeight) - chip.offsetTop;
      put(chip, chip.dataset.id!, x, y, Math.random() * 16 - 8);
    });
    confettiFrom(el, 30);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-ink" onClick={mess}>Make a mess</button>
        <button type="button" className="btn" onClick={() => setPlaces({})}>Tidy up</button>
        <p className="text-sm text-muted" aria-live="polite">{tip}</p>
      </div>
      <div ref={board} className="desk" role="group" aria-label="My tools. Use the arrow keys to move the focused one.">
        {tools.map((t) => {
          const { x, y, turn } = places[t._id] ?? { x: 0, y: 0, turn: 0 };
          const say = () => setTip(`${t.name}: ${t.tip}`);
          return (
            <button
              key={t._id}
              type="button"
              data-id={t._id}
              className="desk-chip pill px-4 py-2"
              style={{ translate: `${x}px ${y}px`, rotate: `${turn}deg` }}
              onFocus={say}
              onMouseEnter={say}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { id: t._id, x: e.clientX - x, y: e.clientY - y };
                say();
              }}
              onPointerMove={(e) => {
                if (drag.current?.id === t._id) put(e.currentTarget, t._id, e.clientX - drag.current.x, e.clientY - drag.current.y);
              }}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={(e) => {
                const step = ARROWS[e.key];
                if (!step) return;
                e.preventDefault();
                put(e.currentTarget, t._id, x + step[0], y + step[1]);
              }}
            >
              <span aria-hidden="true">{t.icon}</span> {t.name}
              <span className="sr-only">: {t.tip}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
