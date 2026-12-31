/** The home canvas's deep-ocean background, painted by Blood.
    All the motion math lives in `blood/ocean/ocean.blood`, compiled to
    `public/ocean/ocean.wasm` (see `scripts/build-ocean-blood.sh`): two-pass
    domain-warped fBm noise folds the current, four drifting metaballs pool
    light, ridged noise near the surface makes caustics, and sine shafts lean
    down from the surface. The palette comes from the CSS ocean tokens.

    The wasm runs in a Blob worker so painting a frame never blocks the
    page: it writes a small RGBA frame (about 30k pixels) into a shared
    buffer, the main thread upsamples it smoothly to the canvas. Reduced
    motion paints one still frame. If the wasm fails to load, the canvas
    hides and the CSS gradient on .home-canvas is the fallback. */

import type { Rgb } from "./fireworks";

export type OceanPalette = {
  deep: Rgb;
  mid: Rgb;
  shallow: Rgb;
  accent: Rgb;
};

const WORKER_SOURCE = `
let state = { e: null, ptr: 0, bytes: 0, w: 0, h: 0, palette: [0, 0, 0, 0] };

self.onmessage = async function (ev) {
  const msg = ev.data;
  try {
    if (msg.type === "init") {
      state.palette = msg.palette;
      const res = await fetch(msg.wasmUrl);
      if (!res.ok) throw new Error("ocean wasm " + res.status);
      const bytes = await res.arrayBuffer();
      const mod = await WebAssembly.instantiate(bytes, {});
      const e = mod.instance.exports;
      if (typeof e.__wasm_call_ctors === "function") e.__wasm_call_ctors();
      if (typeof e.blood_alloc !== "function" || typeof e.ocean_render !== "function" || !(e.memory instanceof WebAssembly.Memory)) {
        throw new Error("ocean wasm missing exports");
      }
      state.e = e;
      self.postMessage({ type: "ready" });
      return;
    }
    if (msg.type === "frame") {
      const e = state.e;
      if (!e) return;
      const w = msg.w | 0;
      const h = msg.h | 0;
      if (w !== state.w || h !== state.h) {
        const bytes = w * h * 4;
        if (state.ptr) e.blood_free(state.ptr, state.bytes);
        const ptr = e.blood_alloc(bytes, 16) >>> 0;
        if (!ptr) throw new Error("ocean alloc failed");
        state.ptr = ptr;
        state.bytes = bytes;
        state.w = w;
        state.h = h;
      }
      const p = state.palette;
      e.ocean_render(state.ptr, state.bytes, w, h, msg.timeMs >>> 0, p[0], p[1], p[2], p[3]);
      const out = new Uint8ClampedArray(e.memory.buffer, state.ptr, state.bytes).slice();
      self.postMessage({ type: "frame", w: w, h: h, buffer: out.buffer }, [out.buffer]);
    }
  } catch (err) {
    self.postMessage({ type: "failed", message: String(err) });
  }
};
`;

type WorkerReply =
  | { type: "ready" }
  | { type: "failed"; message: string }
  | { type: "frame"; w: number; h: number; buffer: ArrayBuffer };

function isWorkerReply(value: unknown): value is WorkerReply {
  if (typeof value !== "object" || value === null || !("type" in value)) return false;
  const t = (value as { type: unknown }).type;
  if (t === "ready") return true;
  if (t === "failed") return "message" in value;
  if (t === "frame") {
    return "w" in value && "h" in value && "buffer" in value && (value as { buffer: unknown }).buffer instanceof ArrayBuffer;
  }
  return false;
}

/** Packs an RGB token colour into 0xRRGGBB for the Blood export. */
function pack(c: Rgb): number {
  return ((c.r & 0xff) << 16) | ((c.g & 0xff) << 8) | (c.b & 0xff);
}


/** Starts the Blood ocean on `canvas`. Returns a function that stops it. */
export function runOcean(
  canvas: HTMLCanvasElement,
  palette: OceanPalette,
  options: { reducedMotion?: boolean } = {},
): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return () => {};

  let worker: Worker;
  let workerUrl: string;
  try {
    workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    worker = new Worker(workerUrl);
  } catch {
    canvas.style.display = "none";
    return () => {};
  }

  const low = document.createElement("canvas");
  const lowCtx = low.getContext("2d");
  if (!lowCtx) {
    worker.terminate();
    URL.revokeObjectURL(workerUrl);
    canvas.style.display = "none";
    return () => {};
  }

  const reducedMotion = options.reducedMotion === true;
  const FRAME_MS = 1000 / 30;
  const TARGET_PIXELS = 30000;

  let ready = false;
  let failed = false;
  let running = true;
  let pending = false;
  let raf = 0;
  let start = 0;
  let lastPost = 0;

  const sizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const cw = Math.max(1, Math.round(rect.width * dpr));
    const ch = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
  };

  const postFrame = (timeMs: number) => {
    if (!ready || failed || pending) return;
    sizeCanvas();
    const aspect = canvas.width / Math.max(1, canvas.height);
    const lw = Math.max(48, Math.min(360, Math.round(Math.sqrt(TARGET_PIXELS * aspect))));
    const lh = Math.max(32, Math.min(360, Math.round(Math.sqrt(TARGET_PIXELS / aspect))));
    if (low.width !== lw || low.height !== lh) {
      low.width = lw;
      low.height = lh;
    }
    pending = true;
    worker.postMessage({ type: "frame", w: lw, h: lh, timeMs });
  };

  const draw = (reply: Extract<WorkerReply, { type: "frame" }>) => {
    if (reply.w !== low.width || reply.h !== low.height) return;
    const pixels = new Uint8ClampedArray(reply.buffer);
    if (pixels.length !== reply.w * reply.h * 4) return;
    lowCtx.putImageData(new ImageData(pixels, reply.w, reply.h), 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const w = canvas.width;
    const h = canvas.height;
    ctx.drawImage(low, 0, 0, w, h);

    // Deepen the water: a cold tint and a trench gradient toward the bottom.
    ctx.fillStyle = "rgba(1, 6, 18, 0.20)";
    ctx.fillRect(0, 0, w, h);
    const deepGrad = ctx.createLinearGradient(0, 0, 0, h);
    deepGrad.addColorStop(0, "rgba(1, 7, 20, 0)");
    deepGrad.addColorStop(0.5, "rgba(1, 6, 17, 0.22)");
    deepGrad.addColorStop(1, "rgba(0, 3, 11, 0.62)");
    ctx.fillStyle = deepGrad;
    ctx.fillRect(0, 0, w, h);
  };

  const loop = (now: number) => {
    if (!running || failed) return;
    if (ready && !pending && now - lastPost >= FRAME_MS) {
      lastPost = now;
      postFrame(now - start);
    }
    raf = requestAnimationFrame(loop);
  };

  worker.onmessage = (event: MessageEvent) => {
    if (!isWorkerReply(event.data)) return;
    const reply = event.data;
    if (reply.type === "ready") {
      ready = true;
      start = performance.now();
      lastPost = -Infinity;
      if (reducedMotion) {
        postFrame(800);
      } else {
        raf = requestAnimationFrame(loop);
      }
      return;
    }
    if (reply.type === "failed") {
      failed = true;
      canvas.style.display = "none";
      cancelAnimationFrame(raf);
      return;
    }
    pending = false;
    draw(reply);
  };

  worker.onerror = () => {
    failed = true;
    canvas.style.display = "none";
    cancelAnimationFrame(raf);
  };

  const onResize = () => {
    if (!ready || failed) return;
    if (reducedMotion) {
      pending = false;
      postFrame(800);
    } else {
      postFrame(performance.now() - start);
    }
  };

  const onVisibility = () => {
    if (reducedMotion || failed) return;
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      lastPost = -Infinity;
      raf = requestAnimationFrame(loop);
    }
  };

  sizeCanvas();
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibility);

  const wasmUrl = new URL("/ocean/ocean.wasm", window.location.origin).href;
  worker.postMessage({
    type: "init",
    wasmUrl,
    palette: [pack(palette.deep), pack(palette.mid), pack(palette.shallow), pack(palette.accent)],
  });

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
    worker.terminate();
    URL.revokeObjectURL(workerUrl);
  };
}
