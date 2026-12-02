// Shared helpers for the test scripts.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeWav } from '../js/wav.js';
import { SR, resample, analyze } from '../js/dsp.js';
import { slug } from './gen-tts.mjs';

let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());

// Make a clean TTS file look more like a real phone recording: silence before and
// after, background noise, a random level, and a cheap mic's band limits.
export function degrade(x) {
  const pre = Math.floor(SR * (0.4 + rand() * 0.8)), post = Math.floor(SR * (0.6 + rand() * 0.6));
  const y = new Float32Array(pre + x.length + post);
  const gain = 0.15 + rand() * 0.8;
  let rms = 0;
  for (let i = 0; i < x.length; i++) rms += x[i] * x[i];
  rms = Math.sqrt(rms / x.length) * gain;
  const noise = rms / 10 ** ((20 + rand() * 15) / 20);   // 20-35 dB SNR
  let hp = 0, lp = 0, prevIn = 0, pink = 0;
  for (let i = 0; i < y.length; i++) {
    pink = 0.95 * pink + 0.3 * gauss();                 // room noise is mostly low-pitched
    const s = (i >= pre && i < pre + x.length ? x[i - pre] * gain : 0) + (pink + 0.3 * gauss()) * noise;
    hp = 0.97 * (hp + s - prevIn); prevIn = s;          // ~80 Hz high-pass
    lp = lp + 0.85 * (hp - lp);                          // mild high-frequency roll-off
    y[i] = lp;
  }
  return y;
}

const audioCache = new Map();
export function loadRaw(dir, voice, id, deg) {
  const key = voice + '|' + id + '|' + deg;
  let x = audioCache.get(key);
  if (!x) {
    const { samples, rate } = decodeWav(readFileSync(join(dir, slug(voice), `${id}.wav`)).buffer);
    x = resample(samples, rate, SR);
    if (deg) x = degrade(x);
    audioCache.set(key, x);
  }
  return x;
}
export const load = (dir, voice, id, deg) => analyze(loadRaw(dir, voice, id, deg));

