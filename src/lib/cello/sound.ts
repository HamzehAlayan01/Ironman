// A plucked cello string, synthesised in the browser (Karplus–Strong): a short burst of soft noise circulating in a
// delay line one period long, losing a little brightness on every pass. No samples, nothing downloaded.
// Only ever called from a tap or a click (browsers need a gesture before audio).

const FREQ = [65.41, 98.0, 146.83, 220.0]; // C2 G2 D3 A3

let ctx: AudioContext | null = null;
const cache = new Map<number, AudioBuffer>();

function pizz(ac: AudioContext, f: number) {
  const sr = ac.sampleRate;
  const len = Math.floor(sr * 2.6);
  const N = Math.max(2, Math.round(sr / f));
  const buf = ac.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(N);
  // a finger, not a pick: low-passed noise, plucked about a fifth of the way along (a comb takes those harmonics out)
  let prev = 0;
  for (let k = 0; k < N; k++) {
    prev = prev * 0.55 + (Math.random() * 2 - 1) * 0.45;
    ring[k] = prev;
  }
  const off = Math.max(1, Math.round(N / 5));
  const shaped = ring.map((v, k) => v - 0.6 * ring[(k + off) % N]);
  ring.set(shaped);
  const loss = 0.9978;
  let i = 0;
  let peak = 0;
  for (let n = 0; n < len; n++) {
    const a = ring[i];
    const b = ring[(i + 1) % N];
    out[n] = a;
    ring[i] = loss * 0.5 * (a + b);
    i = (i + 1) % N;
    peak = Math.max(peak, Math.abs(a));
  }
  // level it, and fade the last half second so nothing clicks
  const fade = Math.floor(sr * 0.5);
  for (let n = 0; n < len; n++) {
    out[n] /= peak || 1;
    if (n > len - fade) out[n] *= (len - n) / fade;
  }
  return buf;
}

/** Play string i (0 = C … 3 = A). Quiet, warm, and safe to call often. */
export function playString(i: number, velocity = 1) {
  if (typeof window === "undefined") return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    let buf = cache.get(i);
    if (!buf) {
      buf = pizz(ctx, FREQ[i]);
      cache.set(i, buf);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // the body: a soft low-pass and a little bump around 200 Hz, where a cello's wood rings
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1300 + i * 450;
    const body = ctx.createBiquadFilter();
    body.type = "peaking";
    body.frequency.value = 200;
    body.Q.value = 1.2;
    body.gain.value = 5;
    const g = ctx.createGain();
    g.gain.value = 0.28 * velocity;
    src.connect(lp).connect(body).connect(g).connect(ctx.destination);
    src.start();
  } catch {
    // no audio here: the string still moves
  }
}
