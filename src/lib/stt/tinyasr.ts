/** Client-side TinyASR (WebAssembly) — the TelegramMessenger/TinyASR model
    runs entirely in the browser. Fetches the wasm runtime from /tinyasr and
    the Tamil/Dravidian model + Silero VAD from Hugging Face, cached in the
    browser's Cache Storage after the first download. */

const WASM_URL = "/tinyasr/tinyasr.wasm";
const WORKER_URL = "/tinyasr/worker.js";
const MODEL_FILE = "ta-te-kn-ml.tzf";
const MODEL_URL =
  process.env.NEXT_PUBLIC_TINYASR_MODEL_URL?.trim() ||
  "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/ta-te-kn-ml.tzf.gz";
const VAD_URL =
  process.env.NEXT_PUBLIC_TINYASR_VAD_URL?.trim() ||
  "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/silero_vad.onnx.gz";

type WorkerReply =
  | { type: "ready" }
  | { type: "loaded"; file: string; ms: number }
  | { type: "result"; id: number; text: string; ms: number }
  | { type: "error"; id?: number; text: string };

let engine: Promise<{ worker: Worker; pending: Map<number, { resolve: (text: string) => void; reject: (err: Error) => void }> }> | null = null;
let nextId = 1;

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

function boot(onStage: (stage: string) => void): Promise<{ worker: Worker; pending: Map<number, { resolve: (text: string) => void; reject: (err: Error) => void }> }> {
  if (engine) return engine;
  engine = (async () => {
    onStage("Loading TinyASR runtime…");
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
    worker.onmessage = (ev: MessageEvent<WorkerReply>) => {
      const msg = ev.data;
      if (msg.type === "ready") readyResolve?.();
      else if (msg.type === "loaded") loadedResolve?.();
      else if (msg.type === "result") {
        const p = pending.get(msg.id);
        if (p) {
          pending.delete(msg.id);
          p.resolve(msg.text);
        }
      } else if (msg.type === "error") {
        const err = new Error(msg.text || "TinyASR failed");
        if (msg.id != null) {
          const p = pending.get(msg.id);
          if (p) {
            pending.delete(msg.id);
            p.reject(err);
            return;
          }
        }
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
    const [wasm, vadGz] = await Promise.all([fetchCached(WASM_URL), fetchCached(VAD_URL)]);
    const vad = await gunzip(vadGz);
    worker.postMessage({ type: "init", wasm, vad }, [wasm, vad]);
    await ready;
    onStage("Downloading Tamil TinyASR model (~38 MB, cached after first use)…");
    const modelGz = await fetchCached(MODEL_URL);
    const model = await gunzip(modelGz);
    worker.postMessage({ type: "model", file: MODEL_FILE, buf: model }, [model]);
    await loaded;
    return { worker, pending };
  })().catch((err) => {
    engine = null;
    throw err instanceof Error ? err : new Error(String(err));
  });
  return engine;
}

/** Transcribe 16 kHz mono PCM audio with the on-device TinyASR model. */
export async function transcribeWithTinyASR(pcm: Float32Array, onStage: (stage: string) => void): Promise<string> {
  const { worker, pending } = await boot(onStage);
  onStage("TinyASR · transcribing…");
  return new Promise<string>((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    worker.postMessage({ type: "file", id, file: MODEL_FILE, lang: "ta", x: pcm });
  });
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
