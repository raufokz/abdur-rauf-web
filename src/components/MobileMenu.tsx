"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

type Item = { label: string; href: string };

/** A native <dialog>: the browser handles focus trapping, Escape and the background. */
export function MobileMenu({ items, button }: { items: Item[]; button: Item | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  return (
    <div className="lg:hidden">
      <button type="button" className="pill size-12 text-xl" aria-label="Open menu" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <span aria-hidden="true">☰</span>
      </button>
      <dialog ref={dialog} aria-label="Menu" className="m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-bg p-6">
        <div className="flex justify-end">
          <button type="button" className="pill size-12 text-xl" aria-label="Close menu" onClick={close}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <nav aria-label="Mobile" className="flex flex-col gap-1 pt-4">
          {items.map((item) => (
            <Link key={item.href} href={item.href} onClick={close} className="py-1.5 font-display text-4xl font-bold tracking-tight">
              {item.label}
            </Link>
          ))}
          {button && (
            <Link href={button.href} onClick={close} className="btn btn-accent mt-6">
              {button.label}
            </Link>
          )}
        </nav>
      </dialog>
    </div>
  );
}
