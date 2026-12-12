"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { isStill, useStill } from "@/lib/motion";

type Dot = { homeX: number; homeY: number; x: number; y: number; vx: number; vy: number; r: number; delay: number };

/** Reads the picture's pixels and returns a dot for every dark one. */
function dotsFrom(img: HTMLImageElement, width: number, height: number, scale: number): Dot[] {
  const gap = Math.max(3.6 * scale, width / 140);
  const cols = Math.floor(width / gap);
  const rows = Math.floor(height / gap);
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const ctx = small.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, cols, rows);
  const { data } = ctx.getImageData(0, 0, cols, rows);
  const dots: Dot[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const i = (row * cols + col) * 4;
      const [r, g, b] = [data[i]! / 255, data[i + 1]! / 255, data[i + 2]! / 255];
      const max = Math.max(r, g, b);
      const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const colour = max ? (max - Math.min(r, g, b)) / max : 0;
      if (data[i + 3]! < 40 || (colour < 0.16 && light > 0.15 && light < 0.42)) continue; // the grey studio wall
      const oval = Math.hypot((col / cols - 0.5) / 0.42, (row / rows - 0.42) / 0.6);
      const fade = Math.min(1, 1 - (oval - 0.7) / 0.35) * Math.min(1, 1 - (row / rows - 0.78) / 0.22);
      const size = gap * 0.56 * Math.min(1, (1 - Math.min(1, light * 1.05)) ** 0.95 * 1.08) * fade;
      if (fade <= 0.02 || size < 0.35 * scale) continue;
      const homeX = (col + 0.5) * gap, homeY = (row + 0.5) * gap;
      dots.push({ homeX, homeY, x: homeX + (Math.random() - 0.5) * width * 0.6, y: homeY + (Math.random() - 0.5) * height * 0.6, vx: 0, vy: 0, r: size, delay: Math.random() * 400 });
    }
  }
  return dots;
}

/** Turns the picture inside it into dots that dodge the pointer. Without JavaScript the picture stays. */
export function DotPortrait({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useStill();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    const img = el?.parentElement?.querySelector("img");
    const ctx = el?.getContext("2d");
    if (!el || !img || !ctx) return;
    const controller = new AbortController();
    const { signal } = controller;
    const scale = Math.min(devicePixelRatio, 2);
    const reach = 70 * scale;
    let dots: Dot[] = [];
    let mouse = { x: -9999, y: -9999 };
    let frame = 0, began = 0, width = 0, visible = true;

    const draw = (now: number) => {
      frame = 0;
      let moving = false;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.fillStyle = getComputedStyle(el).color;
      ctx.beginPath();
      for (const d of dots) {
        if (now - began > d.delay) {
          const dx = d.x - mouse.x, dy = d.y - mouse.y, distance = Math.hypot(dx, dy) || 1;
          const push = distance < reach ? (1 - distance / reach) * 3.2 * scale : 0;
          d.vx = (d.vx + (d.homeX - d.x) * 0.06 + (dx / distance) * push) * 0.8;
          d.vy = (d.vy + (d.homeY - d.y) * 0.06 + (dy / distance) * push) * 0.8;
          d.x += d.vx;
          d.y += d.vy;
          if (Math.abs(d.vx) + Math.abs(d.vy) > 0.02 || Math.abs(d.x - d.homeX) > 0.3) moving = true;
        } else moving = true;
        ctx.moveTo(d.x + d.r, d.y);
        ctx.arc(d.x, d.y, d.r, 0, 6.283);
      }
      ctx.fill();
      if (moving && visible) frame = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!frame && visible && !signal.aborted) frame = requestAnimationFrame(draw);
    };
    const build = async () => {
      try {
        await img.decode();
      } catch {
        return; // keep the plain picture
      }
      if (signal.aborted || !width) return;
      el.width = width * scale;
      el.height = el.clientHeight * scale;
      try {
        dots = dotsFrom(img, el.width, el.height, scale);
      } catch {
        // The picture comes from another origin without CORS, so its pixels cannot be read.
        // Keep the plain photograph instead of breaking the hero.
        return;
      }
      if (isStill()) for (const d of dots) Object.assign(d, { x: d.homeX, y: d.homeY, delay: -1 });
      began = performance.now();
      setReady(true);
      kick();
    };

    const sizes = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      void build();
    });
    sizes.observe(el);
    const view = new IntersectionObserver((entries) => {
      visible = entries.at(-1)?.isIntersecting ?? false;
      kick();
    });
    view.observe(el);
    // The dots take the text colour, so they follow the theme.
    const recolour = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      draw(performance.now());
    });
    recolour.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (!isStill()) {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        mouse = { x: (e.clientX - r.left) * scale, y: (e.clientY - r.top) * scale };
        kick();
      }, { passive: true, signal });
      el.addEventListener("pointerleave", () => {
        mouse = { x: -9999, y: -9999 };
        kick();
      }, { signal });
    }
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      recolour.disconnect();
    };
  }, [still]);

  return (
    <div className="dot-portrait" data-ready={ready}>
      {children}
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}
