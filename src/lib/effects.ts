// Decoration only. Loaded when the browser is idle; the site works fully without it.
import { isStill } from "./motion";

/** A dot network that moves away from the pointer. */
function particles(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const ctx = canvas.getContext("2d");
  const host = canvas.parentElement;
  if (!ctx || !host) return;
  const still = isStill();
  const color = "255,91,36";
  let w = 0, h = 0, frame = 0, onScreen = false;
  let mouse = { x: -999, y: -999 };
  let points: { x: number; y: number; vx: number; vy: number; r: number }[] = [];

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of points) {
      if (!still) {
        p.x += p.vx;
        p.y += p.vy;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = dx * dx + dy * dy;
        if (d < 9000) {
          const force = (1 - d / 9000) * 0.045;
          p.x += dx * force;
          p.y += dy * force;
        }
      }
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      p.x = Math.min(Math.max(p.x, 0), w);
      p.y = Math.min(Math.max(p.y, 0), h);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fillStyle = `rgba(${color},.45)`;
      ctx.fill();
    }
    points.forEach((a, i) => {
      for (let j = i + 1; j < points.length; j++) {
        const b = points[j]!;
        const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (d > 11000) continue;
        ctx.strokeStyle = `rgba(${color},${(1 - d / 11000) * 0.18})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    });
    // Browsers already stop animation frames in a hidden tab.
    if (onScreen && !still && !signal.aborted) frame = requestAnimationFrame(draw);
  };
  const resize = () => {
    const scale = Math.min(devicePixelRatio, 2);
    w = host.clientWidth;
    h = host.clientHeight;
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const count = Math.max(16, Math.min(innerWidth < 700 ? 28 : 64, Math.round((w * h) / 17000)));
    points = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: Math.random() * 1.8 + 0.7,
    }));
    if (still) draw();
  };

  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  const view = new IntersectionObserver((entries) => {
    onScreen = entries.at(-1)?.isIntersecting ?? false;
    cancelAnimationFrame(frame);
    if (onScreen && w) draw();
  });
  view.observe(canvas);
  host.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
  }, { passive: true, signal });
  host.addEventListener("pointerleave", () => (mouse = { x: -999, y: -999 }), { signal });
  signal.addEventListener("abort", () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
    view.disconnect();
    ctx.clearRect(0, 0, w, h);
  });
}

/** Cards glow under the pointer, hero buttons lean towards it, the hero leaves sparkles. */
function pointerEffects(signal: AbortSignal) {
  let lastSparkle = 0;
  let leaning: HTMLElement | null = null;
  document.addEventListener("pointermove", (e) => {
    const target = e.target instanceof Element ? e.target : null;
    const card = target?.closest<HTMLElement>(".studio-card");
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    }

    const button = target?.closest<HTMLElement>("[data-hero] .btn") ?? null;
    if (leaning && leaning !== button) leaning.style.translate = "";
    leaning = button;
    if (button) {
      const r = button.getBoundingClientRect();
      const [x = 0, y = 0] = button.style.translate.split(" ").map(parseFloat);
      button.style.translate = `${((e.clientX - r.left + x - r.width / 2) * 0.18).toFixed(1)}px ${((e.clientY - r.top + y - r.height / 2) * 0.25).toFixed(1)}px`;
    }

    if (target?.closest("[data-hero]") && e.timeStamp - lastSparkle > 55) {
      lastSparkle = e.timeStamp;
      const spark = document.createElement("i");
      spark.className = "spark";
      spark.setAttribute("aria-hidden", "true");
      spark.textContent = ["✦", "✧", "•"][Math.floor(Math.random() * 3)]!;
      spark.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--dx:${Math.random() * 40 - 20}px`;
      spark.addEventListener("animationend", () => spark.remove());
      document.body.append(spark);
    }
  }, { passive: true, signal });
  signal.addEventListener("abort", () => {
    if (leaning) leaning.style.translate = "";
    document.querySelectorAll(".spark").forEach((s) => s.remove());
  });
}

export function startEffects(signal: AbortSignal) {
  // Phones skip the dot network: it is decoration, and it costs battery and smoothness there.
  if (matchMedia("(min-width: 768px)").matches) {
    document.querySelectorAll<HTMLCanvasElement>("canvas[data-particles]").forEach((c) => particles(c, signal));
  }
  if (!isStill() && matchMedia("(pointer: fine)").matches) pointerEffects(signal);
}
