// Playback, and loading the teacher's reference recordings.
import { SITE } from './content.js';
import { decodeWav } from './wav.js';
import { SR, resample } from './dsp.js';
import { getTake, useMyRecordings } from './store.js';

let ctx = null;
export function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

// Must be called from a click/tap handler before any sound (iOS rule).
export async function unlock() {
  const c = audioCtx();
  if (c.state !== 'running') await c.resume();
}

let playing = [];
export function stopAll() {
  for (const s of playing) { try { s.stop(); } catch { /* already stopped */ } }
  playing = [];
}

// Plays samples (Float32Array at `rate`); resolves when finished or stopped.
export function playSamples(samples, rate, from = 0, to = samples.length) {
  const c = audioCtx();
  const n = Math.max(1, to - from);
  const buf = c.createBuffer(1, n, rate);
  buf.getChannelData(0).set(samples.subarray(from, to));
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(c.destination);
  playing.push(src);
  return new Promise((resolve) => {
    src.onended = () => { playing = playing.filter((p) => p !== src); resolve(); };
    src.start();
  });
}

// Plays clips one after another with a short gap. Each: { samples, rate, from?, to? }.
export async function playSequence(clips, gap = 0.4) {
  stopAll();
  const token = Symbol('seq');
  playSequence.token = token;
  for (let i = 0; i < clips.length; i++) {
    if (playSequence.token !== token) return;
    const c = clips[i];
    await playSamples(c.samples, c.rate, c.from, c.to);
    if (i < clips.length - 1) await new Promise((r) => setTimeout(r, gap * 1000));
  }
}

// Teacher audio for an item: { samples, rate, x16, mine } where x16 is the 16 kHz copy
// used for scoring and `mine` says it came from this device's Teacher studio.
export async function loadReference(id) {
  let buf = null, mine = false;
  if (useMyRecordings()) {
    const take = await getTake(id);
    if (take) { buf = take.wav; mine = true; }
  }
  if (!buf) {
    const res = await fetch(`audio/${id}.wav?v=${SITE.audioVersion}`);
    if (!res.ok) throw new Error(`Missing recording: audio/${id}.wav`);
    buf = await res.arrayBuffer();
  }
  const { samples, rate } = decodeWav(buf);
  return { samples, rate, x16: resample(samples, rate, SR), mine };
}

// Where the key words sit in the teacher's sentences (audio/keys.json, made by
// tools/keytimes.mjs). Optional: without it the site estimates the positions itself.
let keyTimes = null;
export function loadKeyTimes() {
  keyTimes = keyTimes || fetch(`audio/keys.json?v=${SITE.audioVersion}`)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);
  return keyTimes;
}
