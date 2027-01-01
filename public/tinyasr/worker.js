// TinyASR on-device worker (single-thread WebAssembly build)
let MEM = null;
let x = null;
let vad = null;
const models = {};
let S = 0;
let M = 0;
const BEAM = 1;
const mem = () => new Uint8Array(MEM.buffer);
function str(p) {
  if (!p) return null;
  const m = mem();
  let e = p;
  while (m[e]) e++;
  return new TextDecoder().decode(m.slice(p, e));
}
function put(bytes) {
  const p = x.tinyasr_alloc(bytes.length);
  mem().set(bytes, p);
  return [p, bytes.length];
}
function cstr(s) {
  return put(new TextEncoder().encode(s + "\0"));
}
function free([p, n]) {
  x.tinyasr_dealloc(p, n);
}
function withPcm(a, f) {
  const p = x.tinyasr_alloc(a.length * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  try {
    return f(p);
  } finally {
    x.tinyasr_dealloc(p, a.length * 4);
  }
}
function load(file, buf) {
  if (models[file]) return;
  const a = put(new Uint8Array(buf));
  const v = put(vad);
  const err = x.tinyasr_alloc(256);
  const m = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
  free(a);
  free(v);
  const e = str(err);
  x.tinyasr_dealloc(err, 256);
  if (!m) throw new Error(e || "could not load " + file);
  models[file] = m;
}
function create(make, lang) {
  const l = cstr(lang || "");
  const err = x.tinyasr_alloc(512);
  mem()[err] = 0;
  const p = make(l[0], err, 512);
  const e = str(err);
  free(l);
  x.tinyasr_dealloc(err, 512);
  if (!p) throw new Error(e || "could not start recognition");
  return p;
}
function newSession(lang) {
  return create((l, err, n) => x.tinyasr_session_new(M, l, x.tinyasr_clock(), BEAM, 0, err, n), lang);
}
function stopSession(id) {
  if (!S) {
    postMessage({ type: "events", id, ev: [], final: true });
    return;
  }
  const ev = JSON.parse(str(x.tinyasr_session_finish(S)));
  x.tinyasr_session_free(S);
  S = 0;
  postMessage({ type: "events", id, ev, final: true });
}
onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.type === "init") {
      x = new WebAssembly.Instance(new WebAssembly.Module(m.wasm), {
        env: { now: () => performance.now() / 1000 },
      }).exports;
      MEM = x.memory;
      vad = new Uint8Array(m.vad);
      postMessage({ type: "ready" });
    } else if (m.type === "model") {
      const t = performance.now();
      load(m.file, m.buf);
      postMessage({ type: "loaded", file: m.file, ms: performance.now() - t });
    } else if (m.type === "start") {
      if (S) {
        x.tinyasr_session_free(S);
        S = 0;
      }
      M = models[m.file];
      if (!M) throw new Error("model not loaded");
      S = newSession(m.lang);
      postMessage({ type: "started", id: m.id });
    } else if (m.type === "audio") {
      if (!S) return;
      const ev = JSON.parse(str(withPcm(m.x, (p) => x.tinyasr_session_push(S, p, m.x.length))));
      postMessage({ type: "events", id: m.id, ev });
    } else if (m.type === "stop") {
      stopSession(m.id);
    } else if (m.type === "file") {
      const t = performance.now();
      const f = create((l, err, n) => x.tinyasr_file_new(models[m.file], l, 1, err, n), m.lang);
      const parts = [];
      const drain = () => {
        for (let r; (r = x.tinyasr_file_next(f)); ) {
          const words = JSON.parse(str(r));
          if (Array.isArray(words)) {
            for (const w of words) if (w && typeof w.text === "string") parts.push(w.text);
          }
        }
      };
      for (let off = 0; off < m.x.length; off += 80000) {
        const ch = m.x.subarray(off, Math.min(off + 80000, m.x.length));
        withPcm(ch, (p) => x.tinyasr_file_push(f, p, ch.length));
        drain();
      }
      x.tinyasr_file_finish(f);
      drain();
      x.tinyasr_file_free(f);
      const text = parts.join(" ").replace(/\s+([.,!?;:])/g, "$1").replace(/\s+/g, " ").trim();
      postMessage({ type: "result", id: m.id, text, ms: performance.now() - t });
    }
  } catch (err) {
    postMessage({ type: "error", id: m.id, text: String((err && err.message) || err) });
  }
};
