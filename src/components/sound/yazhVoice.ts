/** The yazh's voice: soft plucked strings, synthesised in the browser —
    nothing is downloaded. Each string is a Karplus–Strong string excited by
    a soft, finger-like pluck (low-passed noise, combed at the plucking
    point), so it rings warm and round like gut or nylon rather than steel.
    The body adds a low resonance, and a short room reverb lets the notes
    bloom and overlap the way a sufi guitar's do.

    Tuned to Sempaalai pann (≈ Harikambhoji) from D3, the scale the yazh
    is most often reconstructed in: D E F♯ G A B C. String 0 is the lowest.

    Three voices for the home page's three bubbles come from the Sangam
    bards' yazh (see `periYazh`, `vilYazh`, `kurinjiHum`). All are
    synthesised here; no recording is used.

    Browsers only allow sound after a person acts, so nothing here makes an
    AudioContext until `wake()` is called from a click or key press. */

const SEMPAALAI = [146.83, 164.81, 185.0, 196.0, 220.0, 246.94, 261.63];
const SECONDS = 3.4;

/** How a string is made and struck. `soft` is the fingertip's low-pass
    (higher is brighter), `at` the plucking point as a share of the string,
    `t60` the ring time in seconds at A3, `buzz` a soft clip for a fibre
    string's rasp (0 is none). */
type Tone = { id: string; soft: number; at: number; t60: number; buzz: number };
/** gut strings on a skin belly: the yazh's usual voice */
const GUT: Tone = { id: "gut", soft: 0.38, at: 0.2, t60: 2.6, buzz: 0 };
/** a bow's single fibre string, flicked near its end: bright and rasping */
const FIBRE: Tone = { id: "fibre", soft: 0.8, at: 0.07, t60: 1.5, buzz: 0.45 };

let ctx: AudioContext | null = null;
let input: GainNode | null = null;
const strings = new Map<string, AudioBuffer>();

/** one string, rendered once and kept */
function render(c: AudioContext, freq: number, tone: Tone): AudioBuffer {
  const sr = c.sampleRate;
  const len = Math.floor(sr * SECONDS);
  const out = c.createBuffer(1, len, sr);
  const y = out.getChannelData(0);
  const period = Math.max(2, Math.round(sr / freq));
  // the pluck: noise, softened by a one-pole low-pass (a fingertip, not a
  // plectrum), then combed at a fifth of the string to hollow the tone
  const exc = new Float32Array(period);
  let lp = 0;
  for (let i = 0; i < period; i++) {
    lp += tone.soft * (Math.random() * 2 - 1 - lp);
    exc[i] = lp;
  }
  const at = Math.max(1, Math.round(period * tone.at));
  const line = new Float32Array(period);
  for (let i = 0; i < period; i++) line[i] = exc[i] - 0.6 * exc[(i + period - at) % period];
  // ring time: low strings a little longer, as on a real harp
  const t60 = tone.t60 + (220 / freq) * 0.5;
  const loss = Math.pow(10, -3 / (t60 * freq));
  let idx = 0;
  let prev = 0;
  for (let n = 0; n < len; n++) {
    const cur = line[idx];
    const next = line[(idx + 1) % period];
    // average two neighbours (the string's damping), slightly weighted for warmth
    const v = loss * (0.55 * cur + 0.45 * next);
    line[idx] = v;
    // a gentle attack so the first sample never clicks
    const env = n < 64 ? n / 64 : 1;
    prev = prev + 0.6 * (cur - prev);
    const s = tone.buzz ? Math.tanh(prev * (1 + tone.buzz * 6)) / (1 + tone.buzz * 2) : prev;
    y[n] = s * env * 0.9;
    idx = (idx + 1) % period;
  }
  return out;
}

/** a short, soft room: decaying stereo noise, darker as it fades */
function room(c: AudioContext): AudioBuffer {
  const sr = c.sampleRate, len = Math.floor(sr * 2.6);
  const ir = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp += (0.5 - 0.42 * t) * (Math.random() * 2 - 1 - lp);
      d[i] = lp * Math.pow(1 - t, 2.6);
    }
  }
  return ir;
}

/** Safari's prefixed constructor is not in lib.dom's Window. */
interface LegacyAudioWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

/** Makes the audio graph. Call from a person's gesture; safe to call again. */
export async function wake(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const Ctor = window.AudioContext ?? (window as LegacyAudioWindow).webkitAudioContext;
  if (!Ctor) return false;
  if (!ctx) {
    ctx = new Ctor();
    const body = ctx.createBiquadFilter();
    body.type = "peaking";
    body.frequency.value = 210;
    body.Q.value = 0.9;
    body.gain.value = 4;
    const soft = ctx.createBiquadFilter();
    soft.type = "lowpass";
    soft.frequency.value = 3400;
    soft.Q.value = 0.5;
    const master = ctx.createGain();
    master.gain.value = 0.55;
    const verb = ctx.createConvolver();
    verb.buffer = room(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    input = ctx.createGain();
    input.connect(body).connect(soft);
    soft.connect(master);
    soft.connect(verb).connect(wet).connect(master);
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") await ctx.resume();
  return ctx.state === "running";
}

/** Extras for one string: `glide` starts that many cents sharp and settles
    over 80 ms, as a string flicked hard does; `detune` shifts the whole
    string by that many cents without rendering a new one; `hold` damps the
    string after that many seconds, as a palm on the strings would. */
type Strike = { glide?: number; detune?: number; hold?: number };

/** Sounds one string at `freq` in `tone`, after `delayMs`. Silent until
    `wake()` has run. */
function play(freq: number, tone: Tone, gain: number, delayMs: number, { glide = 0, detune = 0, hold }: Strike = {}) {
  if (!ctx || !input || ctx.state !== "running") return;
  const key = `${tone.id}:${freq}`;
  let buf = strings.get(key);
  if (!buf) {
    buf = render(ctx, freq, tone);
    strings.set(key, buf);
  }
  const when = ctx.currentTime + Math.max(0, delayMs) / 1000;
  // two voices a hair apart in tune and in the stereo field: a warmer, wider string
  for (const [cents, pan] of [[-2.5, -0.18], [2.5, 0.18]] as const) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const rate = 2 ** ((cents + detune) / 1200);
    if (glide) {
      src.playbackRate.setValueAtTime(rate * 2 ** (glide / 1200), when);
      src.playbackRate.exponentialRampToValueAtTime(rate, when + 0.08);
    } else {
      src.playbackRate.value = rate;
    }
    const g = ctx.createGain();
    const level = 0.5 * Math.min(1, Math.max(0, gain));
    g.gain.setValueAtTime(level, when);
    if (hold !== undefined) {
      g.gain.setValueAtTime(level, when + hold);
      g.gain.linearRampToValueAtTime(0, when + hold + 0.25);
    }
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    src.connect(g).connect(p).connect(input);
    src.start(when);
    if (hold !== undefined) src.stop(when + hold + 0.3);
  }
}

/** Sempaalai string `i` (0 = D3; negative goes below), any octave. */
function sempaalai(i: number): number {
  const n = SEMPAALAI.length;
  const step = ((i % n) + n) % n;
  return SEMPAALAI[step] * 2 ** Math.floor(i / n);
}

/** Plucks string `i` (0 = lowest) at `gain` 0…1, after `delayMs`. Silent
    until `wake()` has run. */
export function pluck(i: number, gain = 1, delayMs = 0) {
  play(sempaalai(i), GUT, gain, delayMs);
}

/** A soft run up the strings: how the yazh says it is listening. */
export function strum(count = 7, gap = 95) {
  for (let i = 0; i < count; i++) pluck(i, 0.55, i * gap);
}

/* ── the three bubbles' voices ─────────────────────────────────────────
   Each answers one of the bards' yazh in Sangam poetry, in three beats
   and about a second. They are readings, not recordings: nobody has heard
   a Sangam yazh, so the shapes come from what the poems say about the
   instrument. Each sits in its own register and rhythm, so the three are
   told apart at once:

     small   high   ♪ ♪ ♪      three even, quick beats
     medium  low    ♩ . ♪ ♪    one long, two short
     large   middle ♪ ♪ ♩      two short, one long */

/** a clear, short gut string for the high register */
const HIGH: Tone = { id: "high", soft: 0.5, at: 0.16, t60: 1.2, buzz: 0 };

/** Kurinji pann, which Perumpāṇāṟṟuppaṭai (ll. 182–183) says the bees
    mistake for their own hum: three quick rising notes of the pentatonic
    Kurinji (S R₂ M₁ P N₂, as Madhyamavati) from D4, over a brief hum of
    fast, slightly detuned plucks on D3. */
export function kurinjiHum() {
  for (let k = 0; k < 14; k++) {
    const swell = Math.sin((Math.PI * k) / 13);
    play(146.83, GUT, 0.04 + 0.12 * swell, k * 42, { detune: (Math.random() - 0.5) * 12, hold: 0.3 });
  }
  // D4 G4 A4, evenly
  [293.66, 392.0, 440.0].forEach((f, k) => play(f, HIGH, 0.6, k * 150, { hold: k === 2 ? 0.55 : 0.25 }));
}

/** Vil yazh, the bow yazh: one fibre string on a bent bow, which the bard
    of Perumpāṇāṟṟuppaṭai (l. 181) plays "with the fingers' flick"
    (விரல் எறி). A long flick on A2, then two short ones falling to E2. */
export function vilYazh() {
  play(110.0, FIBRE, 0.9, 0, { glide: 45, hold: 0.45 });
  play(98.0, FIBRE, 0.55, 420, { glide: 30, hold: 0.15 });
  play(82.41, FIBRE, 0.7, 560, { glide: 40, hold: 0.5 });
}

/** Peri yazh, the great yazh of the perumpāṇar, the largest the old texts
    name, with twenty-one strings: its strings in three rolled beats of
    seven, two short and one long, rising through Sempaalai pann from D2. */
export function periYazh() {
  [0, 170, 340].forEach((at, beat) => {
    const last = beat === 2;
    for (let s = 0; s < 7; s++) {
      play(sempaalai(beat * 7 + s - 7), GUT, (last ? 0.6 : 0.45) - s * 0.03, at + s * (last ? 22 : 12), { hold: last ? 0.6 : 0.2 });
    }
  });
}

export const YAZH_SCALE = { name: "Sempaalai pann (≈ Harikambhoji)", tonic: "D3", hz: SEMPAALAI };
