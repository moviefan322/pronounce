// Audio analysis: speech detection, spectral features, and time alignment.
// Pure JS (no DOM, no Web Audio), so the same code runs in the browser and in
// the Node test scripts under tools/.
//
// How a student's recording is lined up with the teacher's:
//   1. Resample to 16 kHz, find where speech starts and ends, shorten long pauses.
//   2. Describe every 10 ms of sound by its spectral shape (MFCCs and how they
//      change). Loudness and microphone colour are normalised away.
//   3. Try several "vocal tract length" warps of the student's voice (low and
//      high voices) and keep the one that fits the teacher best.
//   4. Dynamic time warping (DTW) lines the two recordings up sound by sound, so
//      speaking speed and pauses don't matter.
// Which word it sounded like is decided by the speech model (asr.js); see engine.js.

export const SR = 16000;
export const HOP_SEC = 0.01;
const FRAME = 400;   // 25 ms
const HOP = 160;     // 10 ms
const NFFT = 512;
const NBINS = NFFT / 2 + 1;
const N_MELS = 26;
const N_CEPS = 13;   // c0..c12; c0 (loudness) is not used
const FMIN = 100;
const FMAX = 7600;
const NYQ = SR / 2;

// Tunables (exported so the test scripts can experiment).
export const CONFIG = {
  nCeps: 8,               // cepstral coefficients c1..cN: low ones describe vowel shape, high ones voice detail
  deltaWeight: 0.6,
  energyWeight: 0.4,
  floorDb: 45,            // ignore mel bands more than this far below the loudest band (noise robustness)
  warps: [0.8, 0.84, 0.88, 0.92, 0.96, 1, 1.04, 1.08, 1.12, 1.16, 1.2, 1.25],
  pauseKeepFrames: 8,     // a long pause is shortened to this many frames
  pauseMinFrames: 18,     // pauses shorter than this are left alone
};

// ---------------------------------------------------------------- resampling

export function resample(input, fromRate, toRate) {
  if (fromRate === toRate) return Float32Array.from(input);
  const ratio = fromRate / toRate;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  const cutoff = Math.min(1, toRate / fromRate);
  const half = Math.ceil(12 / cutoff);
  for (let i = 0; i < outLen; i++) {
    const center = i * ratio;
    const lo = Math.max(0, Math.ceil(center - half));
    const hi = Math.min(input.length - 1, Math.floor(center + half));
    let acc = 0, wsum = 0;
    for (let j = lo; j <= hi; j++) {
      const d = j - center;
      const x = d * cutoff;
      const sinc = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const w = sinc * (0.5 + 0.5 * Math.cos(Math.PI * d / (half + 1)));
      acc += input[j] * w;
      wsum += w;
    }
    out[i] = wsum ? acc / wsum : 0;
  }
  return out;
}

// ---------------------------------------------------------------- FFT

const HAMMING = new Float64Array(FRAME);
for (let i = 0; i < FRAME; i++) HAMMING[i] = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (FRAME - 1));

const fft = (() => {
  const n = NFFT, levels = Math.log2(n);
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0, x = i;
    for (let b = 0; b < levels; b++) { r = (r << 1) | (x & 1); x >>= 1; }
    rev[i] = r;
  }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = Math.sin((2 * Math.PI * i) / n); }
  return (re, im) => {
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) {
        for (let j = 0, k = 0; j < half; j++, k += step) {
          const a = i + j, b = a + half;
          const tre = re[b] * cos[k] + im[b] * sin[k];
          const tim = im[b] * cos[k] - re[b] * sin[k];
          re[b] = re[a] - tre; im[b] = im[a] - tim;
          re[a] += tre; im[a] += tim;
        }
      }
    }
  };
})();

// ---------------------------------------------------------------- framing

function frameCount(len) { return Math.max(1, Math.floor((len - FRAME) / HOP) + 1); }

// Loudness (dB) of each 10 ms frame. By default on a pre-emphasised signal so
// that quiet consonants like /s/ are not mistaken for silence; pre = 0 gives
// plain loudness.
export function frameDb(x, pre = 0.97) {
  const n = frameCount(x.length);
  const out = new Float32Array(n);
  for (let f = 0; f < n; f++) {
    const o = f * HOP;
    let e = 0;
    for (let i = 0; i < FRAME; i++) {
      const k = o + i;
      const cur = k < x.length ? x[k] : 0;
      const prev = k > 0 && k - 1 < x.length ? x[k - 1] : 0;
      const v = cur - pre * prev;
      e += v * v;
    }
    out[f] = 10 * Math.log10(e / FRAME + 1e-12);
  }
  return out;
}

function spectra(x) {
  const n = frameCount(x.length);
  const re = new Float64Array(NFFT), im = new Float64Array(NFFT);
  const spec = new Array(n);
  for (let f = 0; f < n; f++) {
    re.fill(0); im.fill(0);
    const o = f * HOP;
    for (let i = 0; i < FRAME; i++) {
      const k = o + i;
      const cur = k < x.length ? x[k] : 0;
      const prev = k > 0 && k - 1 < x.length ? x[k - 1] : 0;
      re[i] = (cur - 0.97 * prev) * HAMMING[i];
    }
    fft(re, im);
    const p = new Float32Array(NBINS);
    for (let k = 0; k < NBINS; k++) p[k] = re[k] * re[k] + im[k] * im[k];
    spec[f] = p;
  }
  return spec;
}

// ---------------------------------------------------------------- speech detection

function percentile(arr, q) {
  const s = Array.from(arr).sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(q * (s.length - 1))))];
}

// How many frames in [f0, f1) have a voice in them: a clear repeating pitch
// between 80 and 500 Hz. Clicks, breaths and rustling have none. Stops counting at `need`.
function voicedFrames(x, f0, f1, need) {
  const W = 480, minLag = 32, maxLag = 200;
  const y = new Float32Array(W + maxLag);
  let n = 0;
  for (let f = f0; f < f1 && n < need; f++) {
    const o = f * HOP;
    if (o + y.length > x.length) break;
    for (let i = 0; i < y.length; i++) y[i] = x[o + i] - 0.97 * (o + i > 0 ? x[o + i - 1] : 0);
    let e0 = 0, eL = 0;
    for (let i = 0; i < W; i++) { e0 += y[i] * y[i]; eL += y[i + minLag] * y[i + minLag]; }
    let best = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let c = 0;
      for (let i = 0; i < W; i++) c += y[i] * y[i + lag];
      best = Math.max(best, c / Math.sqrt(e0 * eL + 1e-20));
      if (lag < maxLag) eL += y[lag + W] * y[lag + W] - y[lag] * y[lag];
    }
    if (best > 0.6) n++;
  }
  return n;
}

// Drops stray noises before and after the speech: the mic settling, a click, a
// breath, someone talking far away. A stretch counts as stray if it is much
// quieter than the speech or has no voice in it; the loudest stretch never is.
// Strays before the first real stretch go. After the last one, a bit that
// follows within 0.15 s stays (the release of a final consonant, "ba-d"); from
// the first one set apart by a longer pause, the rest goes.
function dropStrays(x, parts) {
  if (parts.length < 2) return;
  const plain = frameDb(x, 0);
  for (const p of parts) { p.loud = -Infinity; for (let f = p.s; f < p.e; f++) p.loud = Math.max(p.loud, plain[f]); }
  const top = Math.max(...parts.map((p) => p.loud));
  const real = parts.map((p) => p.loud === top || (p.loud >= top - 20 && (p.loud >= top - 6 || voicedFrames(x, p.s, p.e, 3) >= 3)));
  const first = real.indexOf(true);
  let end = real.lastIndexOf(true) + 1;
  while (end < parts.length && parts[end].s - parts[end - 1].e < 15) end++;
  parts.splice(end);
  parts.splice(0, first);
}

// Finds the speech in a recording. Returns sample offsets, or null if it is all silence.
export function findSpeech(x) {
  if (x.length < FRAME * 3) return null;
  const db = frameDb(x);
  const peak = percentile(db, 0.995);
  const floor = percentile(db, 0.1);
  if (peak < -65 || peak - floor < 6) return null;
  const thr = Math.min(Math.max(peak - 40, floor + 9), peak - 26);
  // stretches of 3+ frames above the threshold; gaps under 0.1 s are joined
  const parts = [];
  for (let i = 0; i < db.length;) {
    if (db[i] < thr) { i++; continue; }
    let j = i;
    while (j < db.length && db[j] >= thr) j++;
    if (j - i >= 3) {
      const prev = parts.at(-1);
      if (prev && i - prev.e < 10) prev.e = j; else parts.push({ s: i, e: j });
    }
    i = j;
  }
  if (!parts.length) return null;
  dropStrays(x, parts);
  const first = parts[0].s, last = parts.at(-1).e - 1;
  if (last - first < 8) return null;   // under ~0.1 s: a click, not speech
  const start = Math.max(0, (first - 4) * HOP);
  const end = Math.min(x.length, (last + 6) * HOP + FRAME);
  return { start, end, thr, floor, peak };
}

// Indices of frames to keep: long pauses inside the utterance are shortened, so
// hesitating between words doesn't hurt the score.
function compactPauses(db, thr) {
  const keep = [];
  let i = 0;
  while (i < db.length) {
    if (db[i] >= thr) { keep.push(i++); continue; }
    let j = i;
    while (j < db.length && db[j] < thr) j++;
    const len = j - i;
    if (len < CONFIG.pauseMinFrames) {
      for (let k = i; k < j; k++) keep.push(k);
    } else {
      const h = CONFIG.pauseKeepFrames >> 1;
      for (let k = i; k < i + h; k++) keep.push(k);
      for (let k = j - h; k < j; k++) keep.push(k);
    }
    i = j;
  }
  return keep;
}

// ---------------------------------------------------------------- analysis

// Analyse a 16 kHz recording. Returns null if no speech was found.
export function analyze(x16) {
  const sp = findSpeech(x16);
  if (!sp) return null;
  const seg = x16.slice(sp.start, sp.end);
  let pk = 0;
  for (let i = 0; i < seg.length; i++) pk = Math.max(pk, Math.abs(seg[i]));
  if (pk > 0) for (let i = 0; i < seg.length; i++) seg[i] *= 0.5 / pk;
  const allDb = frameDb(seg);
  const thr = sp.thr + 20 * Math.log10(0.5 / (pk || 1));
  const keep = compactPauses(allDb, thr);
  const allSpec = spectra(seg);
  const spec = keep.map((i) => allSpec[i]);
  const db = Float32Array.from(keep.map((i) => allDb[i]));
  return {
    start: sp.start,              // speech start/end in the 16 kHz input (samples)
    end: sp.end,
    keep,                         // analysed frame -> frame index inside the speech segment
    spec,
    db,
    maxDb: Math.max(...db),
    cache: new Map(),
  };
}

// Sample offset (in the 16 kHz input given to analyze) where analysed frame i starts.
export function frameToSample(a, i) {
  const k = a.keep[Math.max(0, Math.min(a.keep.length - 1, i))];
  return a.start + k * HOP;
}

// Frames of A that the DTW path lines up with frames [from, to) of B.
export function mapRange(path, [from, to]) {
  let lo = Infinity, hi = -Infinity;
  for (const [i, j] of path) if (j >= from && j < to) { lo = Math.min(lo, i); hi = Math.max(hi, i); }
  return hi >= lo ? [lo, hi + 1] : null;
}

// ---------------------------------------------------------------- MFCC features

const hz2mel = (f) => 2595 * Math.log10(1 + f / 700);
const mel2hz = (m) => 700 * (10 ** (m / 2595) - 1);

function warpHz(f, a) {
  if (a === 1) return f;
  const fk = 0.75 * NYQ;
  return f <= fk ? a * f : a * fk + ((NYQ - a * fk) * (f - fk)) / (NYQ - fk);
}

const bankCache = new Map();
function melBank(alpha) {
  const key = alpha.toFixed(3);
  let bank = bankCache.get(key);
  if (bank) return bank;
  const mLo = hz2mel(FMIN), mHi = hz2mel(FMAX);
  const edges = [];
  for (let i = 0; i < N_MELS + 2; i++) edges.push(Math.min(NYQ, warpHz(mel2hz(mLo + ((mHi - mLo) * i) / (N_MELS + 1)), alpha)));
  const binHz = SR / NFFT;
  bank = [];
  for (let m = 0; m < N_MELS; m++) {
    const lo = edges[m], c = edges[m + 1], hi = edges[m + 2];
    const idx = [], w = [];
    for (let k = Math.max(0, Math.floor(lo / binHz)); k <= Math.min(NBINS - 1, Math.ceil(hi / binHz)); k++) {
      const f = k * binHz;
      let v = 0;
      if (f > lo && f <= c) v = (f - lo) / (c - lo);
      else if (f > c && f < hi) v = (hi - f) / (hi - c);
      if (v > 0) { idx.push(k); w.push(v); }
    }
    if (!idx.length) { idx.push(Math.round(c / binHz)); w.push(1); }
    bank.push({ idx, w });
  }
  bankCache.set(key, bank);
  return bank;
}

const DCT = [];
for (let n = 1; n < N_CEPS; n++) {
  const row = new Float64Array(N_MELS);
  for (let m = 0; m < N_MELS; m++) row[m] = Math.sqrt(2 / N_MELS) * Math.cos((Math.PI * n * (m + 0.5)) / N_MELS);
  DCT.push(row);
}
const DMAX = N_CEPS - 1;

function rawCeps(a, alpha) {
  const key = 'c' + alpha.toFixed(3);
  let C = a.cache.get(key);
  if (C) return C;
  const bank = melBank(alpha);
  const mel = a.spec.map((p) => {
    const e = new Float64Array(N_MELS);
    for (let m = 0; m < N_MELS; m++) {
      const { idx, w } = bank[m];
      let s = 0;
      for (let k = 0; k < idx.length; k++) s += p[idx[k]] * w[k];
      e[m] = s;
    }
    return e;
  });
  let top = 1e-12;
  for (const e of mel) for (let m = 0; m < N_MELS; m++) top = Math.max(top, e[m]);
  const floor = top * 10 ** (-CONFIG.floorDb / 10);
  const first = 0, last = Math.min(DMAX, CONFIG.nCeps);
  const lm = new Float64Array(N_MELS);
  C = mel.map((e) => {
    for (let m = 0; m < N_MELS; m++) lm[m] = Math.log(e[m] + floor);
    const c = new Float64Array(last - first);
    for (let n = first; n < last; n++) {
      const row = DCT[n];
      let s = 0;
      for (let m = 0; m < N_MELS; m++) s += row[m] * lm[m];
      c[n - first] = s;
    }
    return c;
  });
  a.cache.set(key, C);
  return C;
}

// Feature vectors for frames [from, to) of an analysis, normalised over that range.
export function features(a, alpha = 1, from = 0, to = a.spec.length) {
  const key = `f${alpha.toFixed(3)}:${from}:${to}`;
  let F = a.cache.get(key);
  if (F) return F;
  const C = rawCeps(a, alpha).slice(from, to);
  const T = C.length;
  const D = C[0].length;
  const mean = new Float64Array(D);
  for (const c of C) for (let n = 0; n < D; n++) mean[n] += c[n] / T;
  const N = C.map((c) => c.map((v, n) => v - mean[n]));
  let maxDb = -Infinity;
  for (let t = from; t < to; t++) maxDb = Math.max(maxDb, a.db[t]);
  F = new Array(T);
  for (let t = 0; t < T; t++) {
    const v = new Float32Array(2 * D + 1);
    for (let n = 0; n < D; n++) {
      v[n] = N[t][n];
      let d = 0;
      for (let k = 1; k <= 2; k++) {
        const p = N[Math.min(T - 1, t + k)], q = N[Math.max(0, t - k)];
        d += k * (p[n] - q[n]);
      }
      v[D + n] = (d / 10) * CONFIG.deltaWeight;
    }
    v[2 * D] = Math.max(-4, (a.db[from + t] - maxDb) / 10) * CONFIG.energyWeight * 4;
    F[t] = v;
  }
  a.cache.set(key, F);
  return F;
}

// ---------------------------------------------------------------- DTW

function dist(a, b) {
  let s = 0;
  for (let k = 0; k < a.length; k++) { const d = a[k] - b[k]; s += d * d; }
  return Math.sqrt(s);
}

// Dynamic programming over a cost matrix M (n x m).
// constrained: Sakoe-Chiba "symmetric P=1/2" steps, so one recording may be
// locally up to 3x faster or slower than the other but can't collapse a whole
// sound into a single frame. subseq: the path may start and end anywhere along B.
function align(M, n, m, constrained, subseq) {
  const G = new Float64Array(n * m).fill(Infinity);
  const dir = new Int8Array(n * m).fill(-1);
  const st = subseq ? new Int32Array(n * m) : null;
  const d = (i, j) => M[i * m + j];
  const at = (i, j) => (i < 0 || j < 0 ? Infinity : G[i * m + j]);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const idx = i * m + j;
      if (i === 0 && (j === 0 || subseq)) { G[idx] = 2 * d(0, j); dir[idx] = 9; if (st) st[idx] = j; continue; }
      let best = Infinity, bd = -1, from = -1;
      const consider = (v, code, pi, pj) => { if (v < best) { best = v; bd = code; from = pi * m + pj; } };
      const c = d(i, j);
      consider(at(i - 1, j - 1) + 2 * c, 0, i - 1, j - 1);
      if (constrained) {
        if (j >= 2 && i >= 1) consider(at(i - 1, j - 2) + 2 * d(i, j - 1) + c, 1, i - 1, j - 2);
        if (i >= 2 && j >= 1) consider(at(i - 2, j - 1) + 2 * d(i - 1, j) + c, 2, i - 2, j - 1);
        if (j >= 3 && i >= 1) consider(at(i - 1, j - 3) + 2 * d(i, j - 2) + d(i, j - 1) + c, 3, i - 1, j - 3);
        if (i >= 3 && j >= 1) consider(at(i - 3, j - 1) + 2 * d(i - 2, j) + d(i - 1, j) + c, 4, i - 3, j - 1);
      } else {
        consider(at(i - 1, j) + c, 5, i - 1, j);
        consider(at(i, j - 1) + c, 6, i, j - 1);
      }
      G[idx] = best; dir[idx] = bd;
      if (st && from >= 0) st[idx] = st[from];
    }
  }
  return { G, dir, st };
}

function backtrack(dir, m, i, j) {
  const path = [];
  for (;;) {
    path.push([i, j]);
    const d = dir[i * m + j];
    if (d === 9 || d < 0) break;
    if (d === 0) { i--; j--; }
    else if (d === 1) { path.push([i, j - 1]); i--; j -= 2; }
    else if (d === 2) { path.push([i - 1, j]); i -= 2; j--; }
    else if (d === 3) { path.push([i, j - 1], [i, j - 2]); i--; j -= 3; }
    else if (d === 4) { path.push([i - 1, j], [i - 2, j]); i -= 3; j--; }
    else if (d === 5) i--;
    else j--;
  }
  return path.reverse();
}

function costMatrix(A, B, wB) {
  const n = A.length, m = B.length;
  const M = new Float64Array(n * m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) M[i * m + j] = dist(A[i], B[j]) * (wB ? wB[j] : 1);
  return M;
}

// Aligns two feature sequences. dist = average cost per step; path = [[i, j], ...]
// mapping frames of A to frames of B. wB optionally weights B's frames.
export function dtw(A, B, { path: wantPath = false, wB = null } = {}) {
  const n = A.length, m = B.length;
  const M = costMatrix(A, B, wB);
  let r = align(M, n, m, true, false);
  if (!isFinite(r.G[n * m - 1])) r = align(M, n, m, false, false);
  const res = { dist: r.G[n * m - 1] / (n + m) };
  if (wantPath) res.path = backtrack(r.dir, m, n - 1, m - 1);
  return res;
}

// Finds where the short sequence Q best fits inside S, searching S[from, to).
export function findInside(Q, S, from = 0, to = S.length) {
  const n = Q.length, m = to - from;
  if (m < Math.ceil(n / 3) + 1) return null;
  const M = costMatrix(Q, S.slice(from, to));
  const r = align(M, n, m, true, true);
  let bestJ = -1, bestCost = Infinity;
  for (let j = 0; j < m; j++) {
    const idx = (n - 1) * m + j;
    if (!isFinite(r.G[idx])) continue;
    const c = r.G[idx] / (n + (j - r.st[idx] + 1));
    if (c < bestCost) { bestCost = c; bestJ = j; }
  }
  if (bestJ < 0) return null;
  return { start: from + r.st[(n - 1) * m + bestJ], end: from + bestJ + 1, dist: bestCost };
}

// ---------------------------------------------------------------- alignment

// Lines an attempt up with a reference recording, trying each voice warp.
// Returns { alpha, path, dist } where path maps attempt frames to reference frames.
export function alignTo(att, ref) {
  const rF = features(ref);
  let best = null;
  for (const a of CONFIG.warps) {
    const d = dtw(features(att, a), rF).dist;
    if (!best || d < best.d) best = { a, d };
  }
  const { path, dist: d } = dtw(features(att, best.a), rF, { path: true });
  return { alpha: best.a, path, dist: d };
}

// Locates key words (in order) inside the teacher's own sentence recording.
// wordRefs: analyses of the teacher saying each key word on its own.
// Returns [start, end) frame ranges in the sentence, or null if they can't all be placed.
// Each search leaves room for the words still to come: the two key words often sound
// alike ("Vote for the best boat."), and the first must not be matched onto the last.
export function locateWords(sentence, wordRefs) {
  const S = features(sentence);
  const Qs = wordRefs.map((w) => features(w));
  const room = (qs) => qs.reduce((t, Q) => t + Math.ceil(Q.length / 2), 0);
  const fwd = [];
  let from = 0, costF = 0;
  for (let k = 0; k < Qs.length; k++) {
    const r = findInside(Qs[k], S, from, S.length - room(Qs.slice(k + 1)));
    if (!r) { costF = Infinity; break; }
    fwd.push(r); costF += r.dist; from = r.end;
  }
  const bwd = [];
  let to = S.length, costB = 0;
  for (let k = Qs.length - 1; k >= 0; k--) {
    const r = findInside(Qs[k], S, room(Qs.slice(0, k)), to);
    if (!r) { costB = Infinity; break; }
    bwd.unshift(r); costB += r.dist; to = r.start;
  }
  if (costF === Infinity && costB === Infinity) return null;
  const best = costF <= costB ? fwd : bwd;
  return best.map((r) => [r.start, r.end]);
}

// Loudness curves (0..1) of the teacher and of the attempt, the attempt warped
// onto the teacher's timeline, plus how closely their shapes agree (0..1).
export function overlay(att, ref, path) {
  const n = ref.db.length;
  const sum = new Float64Array(n), cnt = new Float64Array(n);
  for (const [i, j] of path) { sum[j] += att.db[i]; cnt[j]++; }
  const amp = (db, max) => Math.max(0, Math.min(1, (db - max + 45) / 45));
  const student = Array.from(sum, (s, j) => amp(cnt[j] ? s / cnt[j] : -200, att.maxDb));
  const teacher = Array.from(ref.db, (v) => amp(v, ref.maxDb));
  // shape agreement: correlation of the two curves, mapped so ~0.95+ is a full match
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const mt = mean(teacher), ms = mean(student);
  let num = 0, dt = 0, ds = 0;
  for (let j = 0; j < n; j++) { const a = teacher[j] - mt, b = student[j] - ms; num += a * b; dt += a * a; ds += b * b; }
  const r = dt && ds ? num / Math.sqrt(dt * ds) : 0;
  return { teacher, student, shape: Math.max(0, Math.min(1, (r - 0.4) / 0.55)) };
}

// ---------------------------------------------------------------- live speech gate

// Watches the microphone stream and decides when the speaker has started and
// finished, so students never have to press "stop" at the right moment.
export class SpeechGate {
  constructor(rate, { endSilence = 0.9, maxSpeech = 8, maxWait = 10 } = {}) {
    this.rate = rate;
    this.size = Math.round(rate * 0.02);
    this.buf = new Float32Array(this.size);
    this.fill = 0;
    this.t = 0;                 // seconds processed
    this.floor = null;
    this.peak = -200;
    this.state = 'waiting';
    this.loudRun = 0;
    this.quiet = 0;
    this.speechStart = 0;
    this.level = 0;
    this.opts = { endSilence, maxSpeech, maxWait };
  }

  push(chunk) {
    for (let i = 0; i < chunk.length; i++) {
      this.buf[this.fill++] = chunk[i];
      if (this.fill === this.size) { this._frame(); this.fill = 0; }
    }
    return this.state;
  }

  _frame() {
    let e = 0;
    for (let i = 0; i < this.size; i++) e += this.buf[i] * this.buf[i];
    const db = 10 * Math.log10(e / this.size + 1e-12);
    this.t += 0.02;
    this.level = Math.max(0, Math.min(1, (db + 60) / 50));
    if (this.state === 'done' || this.state === 'timeout') return;

    if (this.floor === null) this.floor = db;
    if (this.state === 'waiting') {
      if (db < this.floor) this.floor = db; else this.floor += 0.04;   // slowly track background noise
      const thr = Math.max(this.floor + 14, -58);
      this.loudRun = db > thr ? this.loudRun + 1 : 0;
      if (this.loudRun >= 3) { this.state = 'speaking'; this.speechStart = this.t - 0.06; this.peak = db; this.quiet = 0; }
      else if (this.t > this.opts.maxWait) this.state = 'timeout';
      return;
    }
    // speaking
    this.peak = Math.max(this.peak, db);
    const silent = db < Math.max(this.floor + 8, this.peak - 32);
    this.quiet = silent ? this.quiet + 0.02 : 0;
    const spoken = this.t - this.speechStart - this.quiet;
    if (this.quiet >= this.opts.endSilence) {
      if (spoken < 0.12) { this.state = 'waiting'; this.loudRun = 0; }   // just a click or bump
      else this.state = 'done';
    } else if (this.t - this.speechStart > this.opts.maxSpeech) {
      this.state = 'done';
    }
  }
}
