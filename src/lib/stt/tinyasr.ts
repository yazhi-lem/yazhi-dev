/** Client-side TinyASR (WebAssembly) — the TelegramMessenger/TinyASR model
    runs entirely in the browser for live, streaming Tamil speech-to-text. */
const WASM_URL = "/tinyasr/tinyasr.wasm";
const WORKER_URL = "/tinyasr/worker.js";
const MODEL_FILE = "ta-te-kn-ml.tzf";
const MODEL_URL =
  process.env.NEXT_PUBLIC_TINYASR_MODEL_URL?.trim() ||
  "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/ta-te-kn-ml.tzf.gz";
const VAD_URL =
  process.env.NEXT_PUBLIC_TINYASR_VAD_URL?.trim() ||
  "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/silero_vad.onnx.gz";

type EngineMessage =
  | { type: "ready" }
  | { type: "loaded"; file: string; ms: number }
  | { type: "started"; id: number }
  | { type: "events"; id?: number; ev: AsrEvent[]; final?: boolean }
  | { type: "stopped" }
  | { type: "result"; id: number; text: string; ms: number }
  | { type: "error"; id?: number; text: string };

type AsrWord = { text?: string; start?: number; end?: number };
type AsrEvent =
  | { type: "commit"; words: AsrWord[] }
  | { type: "replace"; words: AsrWord[] }
  | { type: "partial"; open?: AsrWord[]; tail?: AsrWord[] };

type Engine = { worker: Worker; pending: Map<number, { resolve: (text: string) => void; reject: (err: Error) => void }> };

let engine: Promise<Engine> | null = null;
let nextId = 1;
type LiveListener = (msg: EngineMessage) => void;
const liveListeners = new Map<number, LiveListener>();

async function fetchCached(url: string): Promise<ArrayBuffer> {
  try {
    const cache = await caches.open("yazhi-tinyasr");
    const hit = await cache.match(url);
    if (hit) return await hit.arrayBuffer();
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) throw new Error(`TinyASR asset ${res.status} (${url})`);
    await cache.put(url, res.clone()).catch(() => {});
    return await res.arrayBuffer();
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("TinyASR asset")) throw err;
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) throw new Error(`TinyASR asset ${res.status} (${url})`);
    return await res.arrayBuffer();
  }
}

async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).arrayBuffer();
}

function boot(onStage: (stage: string) => void): Promise<Engine> {
  if (engine) return engine;
  engine = (async () => {
    onStage("Loading TinyASR (cached after first use)…");
    const worker = new Worker(WORKER_URL);
    const pending = new Map<number, { resolve: (text: string) => void; reject: (err: Error) => void }>();
    let readyResolve: (() => void) | null = null;
    let readyReject: ((err: Error) => void) | null = null;
    let loadedResolve: (() => void) | null = null;
    let loadedReject: ((err: Error) => void) | null = null;
    const ready = new Promise<void>((resolve, reject) => {
      readyResolve = resolve;
      readyReject = reject;
    });
    const loaded = new Promise<void>((resolve, reject) => {
      loadedResolve = resolve;
      loadedReject = reject;
    });
    worker.onmessage = (ev: MessageEvent<EngineMessage>) => {
      const msg = ev.data;
      if (msg.type === "ready") readyResolve?.();
      else if (msg.type === "loaded") loadedResolve?.();
      else if (msg.type === "started" || msg.type === "stopped") {
        // handled by live listener
      }
      if ("id" in msg && msg.id != null) {
        const live = liveListeners.get(msg.id);
        if (live && (msg.type === "events" || msg.type === "started")) {
          live(msg);
          if (msg.type === "events" && msg.final) liveListeners.delete(msg.id);
          return;
        }
        if (msg.type === "result") {
          const p = pending.get(msg.id);
          if (p) {
            pending.delete(msg.id);
            p.resolve(msg.text);
          }
          return;
        }
        if (msg.type === "error") {
          const p = pending.get(msg.id);
          if (p) {
            pending.delete(msg.id);
            p.reject(new Error(msg.text || "TinyASR failed"));
            return;
          }
          const live = liveListeners.get(msg.id);
          if (live) {
            live(msg);
            liveListeners.delete(msg.id);
          }
          return;
        }
      }
      if (msg.type === "error") {
        const err = new Error(msg.text || "TinyASR failed");
        readyReject?.(err);
        loadedReject?.(err);
        for (const p of pending.values()) p.reject(err);
        pending.clear();
      }
    };
    worker.onerror = (ev) => {
      const err = new Error(ev.message || "TinyASR worker failed");
      readyReject?.(err);
      loadedReject?.(err);
      for (const p of pending.values()) p.reject(err);
      pending.clear();
    };
    // fetch runtime, VAD and the Tamil model in parallel for the fastest first use
    const [wasm, vadGz, modelGz] = await Promise.all([
      fetchCached(WASM_URL),
      fetchCached(VAD_URL),
      fetchCached(MODEL_URL),
    ]);
    const [vad, model] = await Promise.all([gunzip(vadGz), gunzip(modelGz)]);
    worker.postMessage({ type: "init", wasm, vad }, [wasm, vad]);
    await ready;
    worker.postMessage({ type: "model", file: MODEL_FILE, buf: model }, [model]);
    await loaded;
    return { worker, pending };
  })().catch((err) => {
    engine = null;
    throw err instanceof Error ? err : new Error(String(err));
  });
  return engine;
}

/** Warm the model in the background so the first mic press is instant. */
export function prefetchTinyASR(onStage: (stage: string) => void = () => {}): Promise<void> {
  return boot(onStage).then(() => undefined);
}

function wordsText(words: AsrWord[] | undefined): string {
  if (!words?.length) return "";
  return words
    .map((w) => (typeof w.text === "string" ? w.text : ""))
    .filter(Boolean)
    .join(" ");
}

export type LiveSession = {
  id: number;
  push: (pcm: Float32Array) => void;
  stop: () => Promise<string>;
};

/** Start a live streaming TinyASR session; partials arrive via onInterim. */
export async function createLiveTinyASR(
  lang: string,
  handlers: {
    onInterim: (text: string) => void;
    onStage?: (stage: string) => void;
  },
): Promise<LiveSession> {
  const { worker } = await boot(handlers.onStage ?? (() => {}));
  const id = nextId++;
  const started = new Promise<void>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        liveListeners.delete(id);
        reject(new Error("TinyASR session timed out"));
      }
    }, 15000);
    liveListeners.set(id, (msg) => {
      if (msg.type === "started" && !settled) {
        settled = true;
        clearTimeout(timer);
        resolve();
        liveListeners.set(id, listener);
        return;
      }
      if (msg.type === "error" && !settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(msg.text || "TinyASR failed"));
      }
    });
  });

  let committed: AsrWord[] = [];
  let open: AsrWord[] = [];
  let tail: AsrWord[] = [];
  let finalResolve: ((text: string) => void) | null = null;
  const currentText = () => {
    const parts = [wordsText(committed), wordsText(open), wordsText(tail)].filter(Boolean);
    return parts.join(" ").replace(/\s+/g, " ").trim();
  };
  const listener: LiveListener = (msg) => {
    if (msg.type !== "events") return;
    for (const e of msg.ev) {
      if (e.type === "commit") {
        committed = [...committed, ...(e.words ?? [])];
        open = [];
        tail = [];
      } else if (e.type === "replace") {
        committed = [...(e.words ?? [])];
        open = [];
        tail = [];
      } else if (e.type === "partial") {
        open = e.open ?? [];
        tail = e.tail ?? [];
      }
    }
    handlers.onInterim(currentText());
    if (msg.final) {
      finalResolve?.(currentText());
      finalResolve = null;
    }
  };
  liveListeners.set(id, listener);
  worker.postMessage({ type: "start", id, file: MODEL_FILE, lang });
  await started;
  return {
    id,
    push(pcm: Float32Array) {
      worker.postMessage({ type: "audio", id, x: pcm });
    },
    stop() {
      return new Promise<string>((resolve) => {
        finalResolve = resolve;
        worker.postMessage({ type: "stop", id });
      });
    },
  };
}

/** Decode a recorded Blob and resample it to 16 kHz mono Float32 PCM. */
export async function blobTo16kPcm(blob: Blob): Promise<Float32Array> {
  const ctx = new AudioContext();
  const audioBuf = await ctx.decodeAudioData(await blob.arrayBuffer());
  ctx.close().catch(() => {});
  const rate = 16000;
  const frames = Math.max(1, Math.ceil(audioBuf.duration * rate));
  const offline = new OfflineAudioContext(1, frames, rate);
  const source = offline.createBufferSource();
  source.buffer = audioBuf;
  source.connect(offline.destination);
  source.start();
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}
