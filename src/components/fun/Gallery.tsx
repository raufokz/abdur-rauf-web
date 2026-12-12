"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type Photo = { id: string; caption: string | null; small: ReactNode; large: ReactNode };

/** Polaroids that open in a photo viewer. A native <dialog> keeps the keyboard inside and closes on Escape. */
export function Gallery({ photos }: { photos: Photo[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const photo = index === null ? null : photos[index];

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const move = (by: number) => setIndex((i) => ((i ?? 0) + by + photos.length) % photos.length);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
  };

  return (
    <>
      <ul className="polaroids grid grid-cols-2 gap-5 lg:grid-cols-5">
        {photos.map((p, i) => (
          <li key={p.id}>
            <figure className="studio-card p-3">
              <button type="button" className="block w-full cursor-zoom-in" aria-haspopup="dialog" onClick={() => open(i)}>
                {p.small}
                <span className="sr-only">, enlarge</span>
              </button>
              {p.caption && <figcaption className="pt-2 text-center font-hand text-xl">{p.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
      <dialog
        ref={dialog}
        aria-label="Photo viewer"
        className="lightbox"
        onKeyDown={onKeyDown}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        onTouchStart={(e) => (swipeStart.current = e.touches.length === 1 ? e.touches[0]!.clientX : null)}
        onTouchEnd={(e) => {
          const distance = swipeStart.current === null ? 0 : e.changedTouches[0]!.clientX - swipeStart.current;
          if (Math.abs(distance) > 50) move(distance < 0 ? 1 : -1);
        }}
      >
        {photo && (
          <>
            <figure>
              {photo.large}
              <figcaption aria-live="polite">{photo.caption} ({index! + 1}/{photos.length})</figcaption>
            </figure>
            <button type="button" aria-label="Previous photo" className="btn left-3 top-1/2" onClick={() => move(-1)}>‹</button>
            <button type="button" aria-label="Next photo" className="btn right-3 top-1/2" onClick={() => move(1)}>›</button>
            <button type="button" aria-label="Close" className="btn right-3 top-3" onClick={() => dialog.current?.close()}>✕</button>
          </>
        )}
      </dialog>
    </>
  );
}
