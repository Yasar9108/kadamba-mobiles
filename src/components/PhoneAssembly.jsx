import { useEffect, useRef } from "react";

const PALETTE = ["#e8b83e", "#f2cc66", "#d9a62a", "#ffe29a", "#e8b83e", "#c99620"];
const FAMILY = "Inter, 'Segoe UI', Arial, sans-serif";

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPhone(ctx, w, h, color, glare) {
  const r = w * 0.24;
  roundRect(ctx, -w / 2, -h / 2, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();

  const iw = w * 0.62;
  const ih = h * 0.78;
  roundRect(ctx, -iw / 2, -ih / 2, iw, ih, r * 0.5);
  ctx.fillStyle = "#5a3d08";
  ctx.fill();

  ctx.fillStyle = "rgba(255, 236, 170, 0.35)";
  ctx.fillRect(-iw / 2, -ih / 2, iw * 0.38, ih * 0.5);

  if (glare > 0) {
    roundRect(ctx, -w / 2, -h / 2, w, h, r);
    ctx.fillStyle = `rgba(255, 255, 255, ${glare * 0.75})`;
    ctx.fill();
  }
}

/**
 * Phones fly in from every side and settle into the letters of the word.
 * Renders an empty "slot" (where the word lands) plus a canvas that covers
 * the whole slide, so phones can travel across the entire banner.
 */
export default function PhoneAssembly({ active, word = "KADAMBA MOBILES" }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return undefined;

    const box = boxRef.current;
    const canvas = canvasRef.current;
    const stage = canvas.closest(".hs-slide");
    if (!box || !canvas || !stage) return undefined;

    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let raf = 0;
    let cancelled = false;
    let particles = [];
    let start = 0;
    let W = 0;
    let H = 0;
    let bx = 0;
    let bw = 0;
    let total = 0;
    let pw = 0;
    let ph = 0;

    const build = () => {
      W = stage.offsetWidth;
      H = stage.offsetHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Slide is briefly scaled during its fade-in, so undo that when measuring.
      const sRect = stage.getBoundingClientRect();
      const bRect = box.getBoundingClientRect();
      const sc = sRect.width / W || 1;
      bx = (bRect.left - sRect.left) / sc;
      const by = (bRect.top - sRect.top) / sc;
      bw = bRect.width / sc;
      const bh = bRect.height / sc;

      const lines = bw > 760 ? [word] : word.split(" ");

      // Draw the word offscreen, then sample it into a grid of phones.
      const iw = Math.max(1, Math.floor(bw));
      const ih = Math.max(1, Math.floor(bh));
      const off = document.createElement("canvas");
      off.width = iw;
      off.height = ih;
      const o = off.getContext("2d", { willReadFrequently: true });

      o.font = `900 100px ${FAMILY}`;
      const widest = Math.max(...lines.map((l) => o.measureText(l).width));
      const fs = Math.min(
        ((iw * 0.96) / widest) * 100,
        (ih * 0.86) / (lines.length * 1.02),
        170
      );

      o.font = `900 ${fs}px ${FAMILY}`;
      o.textAlign = "center";
      o.textBaseline = "alphabetic";
      o.fillStyle = "#000";
      lines.forEach((line, k) => {
        const y = ih / 2 + (k - (lines.length - 1) / 2) * fs * 1.02 + fs * 0.35;
        o.fillText(line, iw / 2, y);
      });

      const data = o.getImageData(0, 0, iw, ih).data;
      const cw = Math.max(6, fs / 12.5);
      const ch = cw * 1.6;
      pw = cw * 0.86;
      ph = ch * 0.9;

      particles = [];
      for (let yy = ch / 2; yy < ih; yy += ch) {
        for (let xx = cw / 2; xx < iw; xx += cw) {
          const alpha = data[((yy | 0) * iw + (xx | 0)) * 4 + 3];
          if (alpha < 110) continue;

          const angle = Math.random() * Math.PI * 2;
          const delay = (xx / iw) * 900 + Math.random() * 900;
          const dur = 1100 + Math.random() * 700;

          particles.push({
            tx: bx + xx,
            ty: by + yy,
            sx: W / 2 + Math.cos(angle) * W * 0.65,
            sy: H / 2 + Math.sin(angle) * H * 0.8,
            rot: (Math.random() - 0.5) * Math.PI * 6,
            delay,
            dur,
            phase: Math.random() * Math.PI * 2,
            color: PALETTE[(Math.random() * PALETTE.length) | 0],
          });
        }
      }

      total = particles.reduce((m, p) => Math.max(m, p.delay + p.dur), 0);
    };

    const draw = (now) => {
      ctx.clearRect(0, 0, W, H);

      const sweepActive = now > total;
      const sweepX = sweepActive
        ? bx - 80 + (((now - total) % 2800) / 2800) * (bw + 160)
        : 0;

      for (const p of particles) {
        let t = (now - p.delay) / p.dur;
        if (t <= 0) continue;
        t = Math.min(t, 1);

        const e = easeOutCubic(t);
        let x = p.sx + (p.tx - p.sx) * e;
        let y = p.sy + (p.ty - p.sy) * e;
        const rot = p.rot * (1 - e);
        const scale = 0.4 + 0.6 * easeOutBack(t);

        if (t === 1) y += Math.sin(now / 600 + p.phase) * 0.8;

        let glare = 0;
        if (sweepActive) {
          const d = Math.abs(p.tx - sweepX);
          if (d < 60) glare = 1 - d / 60;
        }

        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 4);
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(scale, scale);
        drawPhone(ctx, pw, ph, p.color, glare);
        ctx.restore();
      }
    };

    const loop = () => {
      if (cancelled) return;
      draw(performance.now() - start);
      raf = requestAnimationFrame(loop);
    };

    // Clear any frozen frame from the last time this slide was shown.
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const ready =
      document.fonts && document.fonts.load
        ? document.fonts.load("900 100px Inter").catch(() => {})
        : Promise.resolve();

    ready.then(() => {
      if (cancelled) return;
      build();
      if (reduceMotion) {
        draw(1e6);
        return;
      }
      start = performance.now();
      loop();
    });

    const observer = new ResizeObserver(() => {
      if (cancelled || !particles.length) return;
      const elapsed = performance.now() - start;
      build();
      start = performance.now() - Math.min(elapsed, total + 1);
      if (reduceMotion) draw(1e6);
    });
    observer.observe(stage);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [active, word]);

  return (
    <>
      <div className="hs-assemble-slot">
        <h1 className="sr-only">Kadamba Mobiles</h1>
        <div className="hs-assemble-box" ref={boxRef} aria-hidden="true" />
      </div>
      <canvas className="hs-assemble-stage" ref={canvasRef} aria-hidden="true" />
    </>
  );
}