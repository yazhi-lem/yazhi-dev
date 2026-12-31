/** New Year fireworks, drawn on one full-screen canvas whose stars leave
    fading trails. Plain TypeScript with no React, so the show can be
    tried on its own.

    Shells go up from five places along the bottom, each with its own kind
    of shell in its own colour:
      chrysanthemum that crackles as it falls
      peony with a pale core
      gold willow that droops slowly
      a tilted ring
      crossette: each star splits in four
    then all five go up together for the finale.

    Motion is measured in frames of 1/60 s and scaled to the viewport, so
    it looks the same on a phone and a wide screen; the particle count
    scales with the screen's area, so a phone does less work. */

export type Rgb = { r: number; g: number; b: number };
export type ShowOptions = {
  sky: HTMLCanvasElement;
  /** one colour for each of the five launch places, left to right */
  hues: Rgb[];
  gold: Rgb;
  ivory: Rgb;
  /** called once the last spark has gone */
  onDone: () => void;
};

type Particle = {
  x: number; y: number; px: number; py: number;
  vx: number; vy: number;
  life: number; decay: number; drag: number; grav: number;
  hue: Rgb; size: number;
  /** twinkles as it fades */
  strobe: boolean;
  /** what happens late in its life */
  late: "none" | "crackle" | "split";
  done: boolean;
};

type Rocket = { x: number; y: number; px: number; py: number; vy: number; vx: number; stage: number; kind: Kind; big: boolean };
type Kind = "chrysanthemum" | "peony" | "willow" | "ring" | "crossette";
type Shot = { t: number; stage: number; kind: Kind; big?: boolean; dx?: number };

/** the shell each launch place fires, left to right */
const KIND: Kind[] = ["chrysanthemum", "peony", "willow", "ring", "crossette"];

const SHOW_SECONDS = 9.6;

const mix = (a: Rgb, b: Rgb, t: number): Rgb => ({
  r: a.r + (b.r - a.r) * t,
  g: a.g + (b.g - a.g) * t,
  b: a.b + (b.b - a.b) * t,
});
const rgba = (c: Rgb, a: number) => `rgba(${c.r | 0},${c.g | 0},${c.b | 0},${a})`;

/** Parses "#rrggbb", "#rgb" or "rgb(r, g, b)"; anything else is ivory-ish. */
export function parseColor(value: string): Rgb {
  const v = value.trim();
  const hex = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].replace(/./g, (c) => c + c) : hex[1];
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  const rgb = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (rgb) return { r: +rgb[1], g: +rgb[2], b: +rgb[3] };
  return { r: 240, g: 236, b: 228 };
}

/** Runs the show once. Returns a function that stops it early. */
export function runShow(o: ShowOptions): () => void {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2);
  const sky = o.sky.getContext("2d");
  if (!sky) {
    o.onDone();
    return () => {};
  }
  o.sky.width = Math.round(W * dpr);
  o.sky.height = Math.round(H * dpr);
  sky.setTransform(dpr, 0, 0, dpr, 0, 0);

  const S = Math.min(W, H) / 800; // motion scale
  const K = Math.min(1, Math.max(0.4, (W * H) / (1280 * 800))); // work scale
  const base = H;
  const seg = W / o.hues.length;
  const white: Rgb = { r: 255, g: 252, b: 245 };

  const particles: Particle[] = [];
  const rockets: Rocket[] = [];
  const cap = Math.round(2600 * K);

  // the running order: two shells from each place, then the finale
  const shots: Shot[] = [];
  o.hues.forEach((_, i) => {
    const kind = KIND[i % KIND.length];
    shots.push({ t: 0.35 + i * 1.15, stage: i, kind });
    shots.push({ t: 0.8 + i * 1.15, stage: i, kind, dx: i % 2 ? -0.22 : 0.22 });
  });
  const finale = 6.4;
  o.hues.forEach((_, i) => {
    const kind = KIND[i % KIND.length];
    shots.push({ t: finale + i * 0.12, stage: i, kind, big: true });
    shots.push({ t: finale + 0.7 + ((i * 3) % 5) * 0.1, stage: i, kind: i % 2 ? "willow" : kind, dx: -0.25 });
  });
  shots.push({ t: finale + 1.3, stage: 2, kind: "willow", big: true });
  shots.sort((a, b) => a.t - b.t);

  const add = (p: Omit<Particle, "px" | "py" | "done">) => {
    if (particles.length < cap) particles.push({ ...p, px: p.x, py: p.y, done: false });
  };

  const explode = (r: Rocket) => {
    const hue = o.hues[r.stage];
    const big = r.big ? 1.35 : 1;
    const sp = 3.1 * S * big;
    const g = 0.04 * S;
    // the flash
    const fl = sky.createRadialGradient(r.x, r.y, 0, r.x, r.y, 160 * S * big);
    fl.addColorStop(0, rgba(mix(hue, white, 0.6), 0.5));
    fl.addColorStop(1, rgba(hue, 0));
    sky.fillStyle = fl;
    sky.fillRect(r.x - 170 * S * big, r.y - 170 * S * big, 340 * S * big, 340 * S * big);

    const n = (k: number) => Math.round(k * K * big);
    const sphere = (count: number, speed: number, c: Rgb, extra: Partial<Particle>) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        // a sphere seen from the side: more stars near the rim
        const v = speed * Math.sqrt(1 - Math.random() ** 2);
        add({
          x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: 1, decay: 0.011 + Math.random() * 0.006, drag: 0.982, grav: g,
          hue: c, size: 2.1, strobe: false, late: "none", ...extra,
        });
      }
    };

    switch (r.kind) {
      case "chrysanthemum":
        sphere(n(130), sp, hue, { late: "crackle", size: 1.9 });
        break;
      case "peony":
        sphere(n(110), sp, hue, {});
        sphere(n(40), sp * 0.45, mix(o.ivory, hue, 0.2), { decay: 0.016 });
        break;
      case "willow":
        sphere(n(95), sp * 0.85, mix(o.gold, hue, 0.35), {
          decay: 0.0055 + Math.random() * 0.002, drag: 0.972, grav: g * 1.25, strobe: true, size: 1.7,
        });
        break;
      case "ring": {
        const count = n(80);
        const tilt = 0.35 + Math.random() * 0.25;
        const spin = Math.random() * Math.PI;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const ex = Math.cos(a) * sp, ey = Math.sin(a) * sp * tilt;
          add({
            x: r.x, y: r.y,
            vx: ex * Math.cos(spin) - ey * Math.sin(spin),
            vy: ex * Math.sin(spin) + ey * Math.cos(spin),
            life: 1, decay: 0.012, drag: 0.983, grav: g * 0.8, hue, size: 2.2, strobe: false, late: "none",
          });
        }
        sphere(n(30), sp * 0.35, mix(o.ivory, hue, 0.4), { decay: 0.02 });
        break;
      }
      case "crossette":
        sphere(n(34), sp * 0.95, hue, { late: "split", decay: 0.014, size: 2.6 });
        break;
    }
  };

  const late = (p: Particle) => {
    if (p.late === "crackle" && p.life < 0.4 && Math.random() < 0.06) {
      p.late = "none";
      for (let k = 0; k < 3; k++) {
        const a = Math.random() * Math.PI * 2;
        add({
          x: p.x, y: p.y, vx: Math.cos(a) * 0.9 * S, vy: Math.sin(a) * 0.9 * S,
          life: 0.5, decay: 0.04, drag: 0.94, grav: p.grav * 0.5, hue: white, size: 1.2, strobe: true, late: "none",
        });
      }
    } else if (p.late === "split" && p.life < 0.62) {
      p.late = "none";
      p.done = true;
      const a0 = Math.random() * Math.PI;
      for (let k = 0; k < 4; k++) {
        const a = a0 + (k * Math.PI) / 2;
        add({
          x: p.x, y: p.y, vx: p.vx * 0.3 + Math.cos(a) * 1.7 * S, vy: p.vy * 0.3 + Math.sin(a) * 1.7 * S,
          life: 0.75, decay: 0.017, drag: 0.975, grav: p.grav, hue: mix(o.gold, p.hue, 0.45), size: 1.8,
          strobe: false, late: "none",
        });
      }
    }
  };

  const launch = (s: Shot) => {
    const cx = (s.stage + 0.5 + (s.dx ?? (Math.random() - 0.5) * 0.3)) * seg;
    const apex = H * (s.big ? 0.16 + Math.random() * 0.12 : 0.22 + Math.random() * 0.18);
    const y0 = base + 4;
    const g = 0.05 * S;
    // rise to the apex under gravity: v² = 2 g h
    const vy = -Math.sqrt(2 * g * (y0 - apex));
    rockets.push({ x: cx, y: y0, px: cx, py: y0, vx: (Math.random() - 0.5) * 0.4 * S, vy, stage: s.stage, kind: s.kind, big: !!s.big });
  };

  let raf = 0;
  let stopped = false;
  const t0 = performance.now();
  let last = t0;
  let next = 0;

  const frame = (now: number) => {
    if (stopped) return;
    const dt = Math.min(3, (now - last) / 16.667);
    last = now;
    const t = (now - t0) / 1000;

    while (next < shots.length && shots[next].t <= t) launch(shots[next++]);

    // fade the sky a little each frame: that leaves the trails
    sky.globalCompositeOperation = "destination-out";
    sky.fillStyle = `rgba(0,0,0,${Math.min(0.6, 0.2 * dt)})`;
    sky.fillRect(0, 0, W, H);
    sky.globalCompositeOperation = "lighter";
    sky.lineCap = "round";

    const g = 0.05 * S;
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.px = r.x; r.py = r.y;
      r.vy += g * dt;
      r.x += r.vx * dt + Math.sin(t * 30 + i) * 0.25 * S;
      r.y += r.vy * dt;
      sky.strokeStyle = rgba(mix(o.gold, white, 0.5), 0.9);
      sky.lineWidth = 2.2;
      sky.beginPath();
      sky.moveTo(r.px, r.py);
      sky.lineTo(r.x, r.y);
      sky.stroke();
      if (Math.random() < 0.6 * dt) {
        add({
          x: r.x, y: r.y, vx: (Math.random() - 0.5) * 0.5 * S, vy: Math.random() * 0.6 * S,
          life: 0.45, decay: 0.035, drag: 0.95, grav: g * 0.4, hue: o.gold, size: 1.1, strobe: true, late: "none",
        });
      }
      if (r.vy >= -0.15 * S) {
        explode(r);
        rockets.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.px = p.x; p.py = p.y;
      const d = Math.pow(p.drag, dt);
      p.vx *= d;
      p.vy = p.vy * d + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      late(p);
      if (p.done || p.life <= 0 || p.y > H + 20) {
        particles.splice(i, 1);
        continue;
      }
      // hot white at first, cooling into its hue
      const heat = Math.max(0, (p.life - 0.8) / 0.2);
      const c = heat > 0 ? mix(p.hue, white, heat * 0.85) : p.hue;
      let a = Math.min(1, p.life * 1.6);
      if (p.strobe && p.life < 0.6) a *= Math.random() < 0.5 ? 1 : 0.25;
      sky.strokeStyle = rgba(c, a);
      sky.lineWidth = p.size * (0.6 + p.life * 0.6);
      sky.beginPath();
      sky.moveTo(p.px, p.py);
      sky.lineTo(p.x, p.y);
      sky.stroke();
    }

    if (t > SHOW_SECONDS && rockets.length === 0 && particles.length === 0) {
      stopped = true;
      o.onDone();
      return;
    }
    if (t > SHOW_SECONDS + 4) {
      stopped = true;
      o.onDone();
      return;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
  };
}
