import { isStill } from "./motion";

type Bit = { x: number; y: number; vx: number; vy: number; angle: number; spin: number; w: number; h: number; color: string; life: number };
const COLORS = ["#ff5b24", "#ffd23f", "#3ddc84", "#7aa7ff", "#111111", "#ff8fb1"];
let canvas: HTMLCanvasElement | null = null;
let bits: Bit[] = [];

function frame() {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  bits = bits.filter((b) => b.life-- > 0);
  if (!bits.length) {
    canvas.remove();
    canvas = null;
    return;
  }
  for (const b of bits) {
    b.vy += 0.22;
    b.vx *= 0.99;
    b.x += b.vx;
    b.y += b.vy;
    b.angle += b.spin;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.globalAlpha = Math.min(1, b.life / 30);
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

export function confetti(x: number, y: number, count = 70) {
  if (isStill()) return;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * 6.283;
    const speed = 3 + Math.random() * 7;
    bits.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 4, angle: Math.random() * 6, spin: (Math.random() - 0.5) * 0.4,
      w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, color: COLORS[i % COLORS.length]!, life: 90 + Math.random() * 50,
    });
  }
  if (canvas) return;
  canvas = document.createElement("canvas");
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:200";
  document.body.append(canvas);
  requestAnimationFrame(frame);
}

export function confettiFrom(element: Element, count?: number) {
  const r = element.getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top + r.height / 3, count);
}
