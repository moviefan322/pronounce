// Finds exactly where each key word sits in the teacher's sentence recordings and
// saves it as keys.json next to them. Run it after replacing the files in audio/:
//   node tools/keytimes.mjs [audioDir]        (default: audio)
// The site's own quick estimate (matching the single-word recordings against the
// sentence) can be a syllable off, e.g. "bed" partly on "is". Here the speech
// model checks many windows around that estimate for how much they sound like the
// key word, and keeps the widest one that sounds nearly as much like it as the
// best one (within SLACK). That keeps the neighbouring words out but leaves some
// room: a student's clip is mapped over from this one through the sentence
// alignment, and a tight window cuts off the edges of their word. With synthetic
// student voices, SLACK 0.3 beat both the tightest window and no keys.json at all.
// Takes a few minutes.
import * as T from '@huggingface/transformers';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeWav } from '../js/wav.js';
import { SR, resample, analyze, locateWords, frameToSample } from '../js/dsp.js';
import { loadModel, scoreChoices } from '../js/asr.js';
import { LESSONS, pairOf } from '../js/content.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2] || join(root, 'audio');
const PAD = 0.06;   // the site pads each cut by this much (engine.js), so score the same clip
const SLACK = 0.3;  // log-probability

const m = await loadModel(T);
const audio = (id) => {
  const { samples, rate } = decodeWav(readFileSync(join(dir, `${id}.wav`)).buffer);
  return resample(samples, rate, SR);
};
const logSumExp = (a, b) => Math.max(a, b) + Math.log1p(Math.exp(-Math.abs(a - b)));

const out = {};
const has = (id) => existsSync(join(dir, `${id}.wav`));
for (const l of LESSONS) {
  for (const s of l.sentences) {
    if (![s.id, ...s.keys].every(has)) continue;   // not recorded yet
    const pair = pairOf(l, s.keys[0]).map((w) => w.text);
    const words = Object.fromEntries(s.keys.map((k) => [k, analyze(audio(k))]));
    const x = audio(s.id);
    const a = analyze(x);
    const len = x.length / SR;
    const est = locateWords(a, s.keys.map((k) => words[k]));
    if (!est) { console.log(`${s.id.padEnd(14)} couldn't find the key words in this recording; skipped`); continue; }
    const memo = new Map();
    // how much the clip sounds like either word of the pair (the vowel doesn't matter here)
    const fit = async (t0, t1) => {
      const key = `${t0.toFixed(2)}:${t1.toFixed(2)}`;
      if (!memo.has(key)) {
        const clip = x.subarray(Math.max(0, Math.round((t0 - PAD) * SR)), Math.min(x.length, Math.round((t1 + PAD) * SR)));
        const [la, lb] = await scoreChoices(m, clip, pair);
        memo.set(key, logSumExp(la, lb));
      }
      return memo.get(key);
    };
    const keys = [];
    for (let i = 0; i < s.keys.length; i++) {
      const e0 = frameToSample(a, est[i][0]) / SR, e1 = (frameToSample(a, est[i][1] - 1) + 400) / SR;
      let best = { v: -Infinity, t0: e0, t1: e1 };
      const ok = (t0, t1) => t0 >= 0 && t1 <= len && t1 - t0 >= 0.15 && t1 - t0 <= 1.2;
      for (let t0 = e0 - 0.4; t0 <= e0 + 0.2 + 1e-9; t0 += 0.05) {
        for (let t1 = e1 - 0.2; t1 <= e1 + 0.35 + 1e-9; t1 += 0.05) {
          if (!ok(t0, t1)) continue;
          const v = await fit(t0, t1);
          if (v > best.v) best = { v, t0, t1 };
        }
      }
      for (let moved = true; moved;) {
        moved = false;
        for (const [d0, d1] of [[-0.02, 0], [0.02, 0], [0, -0.02], [0, 0.02]]) {
          const t0 = best.t0 + d0, t1 = best.t1 + d1;
          if (!ok(t0, t1)) continue;
          const v = await fit(t0, t1);
          if (v > best.v + 1e-6) { best = { v, t0, t1 }; moved = true; }
        }
      }
      let pick = best;
      for (const [k, v] of memo) {
        const [t0, t1] = k.split(':').map(Number);
        if (v >= best.v - SLACK && t0 <= best.t0 + 1e-9 && t1 >= best.t1 - 1e-9 && t1 - t0 > pick.t1 - pick.t0 + 1e-9) pick = { v, t0, t1 };
      }
      keys.push([+pick.t0.toFixed(3), +pick.t1.toFixed(3)]);
      console.log(`${s.id.padEnd(14)} ${s.keys[i].padEnd(6)} estimate ${e0.toFixed(2)}-${e1.toFixed(2)} s, best ${best.t0.toFixed(2)}-${best.t1.toFixed(2)} s (fit ${best.v.toFixed(2)}) -> ${pick.t0.toFixed(2)}-${pick.t1.toFixed(2)} s (fit ${pick.v.toFixed(2)}, ${memo.size} checks)`);
    }
    out[s.id] = { seconds: +len.toFixed(4), keys };
  }
}
writeFileSync(join(dir, 'keys.json'), JSON.stringify(out, null, 2) + '\n');
console.log(`wrote ${join(dir, 'keys.json')}`);
