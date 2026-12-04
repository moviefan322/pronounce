// Finds exactly where each key word sits in the teacher's sentence recordings and
// saves it as keys.json next to them. Run it after replacing the files in audio/:
//   node tools/keytimes.mjs [audioDir] [--only=s-bet-vet,...]   (default: audio)
//   --only redoes just those sentences and keeps the rest of keys.json.
//   --at=s-found-fond:0.3-0.8,0.9-1.4 gives rough times (seconds) for a sentence's two key words, for when
//   the automatic first guess below is off by more than the search covers, so that a key word's window
//   lands on a neighbouring word (it then sounds much less like the pair: a low "fit" in the output).
// The site's own quick estimate (matching the single-word recordings against the
// sentence) can be a syllable off, e.g. "bed" partly on "is". Here the speech
// model checks many windows around that estimate for how much they sound like the
// key word, and keeps the widest one that sounds nearly as much like it as the
// best one (within SLACK). That keeps the neighbouring words out but leaves some
// room: a student's clip is mapped over from this one through the sentence
// alignment, and a tight window cuts off the edges of their word. With synthetic
// student voices, SLACK 0.3 beat both the tightest window and no keys.json at all.
// Takes about a minute per sentence.
import * as T from '@huggingface/transformers';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeWav } from '../js/wav.js';
import { SR, resample, analyze, locateWords, frameToSample } from '../js/dsp.js';
import { loadModel, scoreChoices } from '../js/asr.js';
import { LESSONS, pairOf } from '../js/content.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dir = args.find((x) => !x.startsWith('--')) || join(root, 'audio');
const only = args.find((x) => x.startsWith('--only='))?.slice(7).split(',');
const at = Object.fromEntries(args.filter((x) => x.startsWith('--at=')).map((x) => {
  const [id, spans] = x.slice(5).split(':');
  return [id, spans.split(',').map((span) => span.split('-').map(Number))];
}));
const PAD = 0.06;   // the site pads each cut by this much (engine.js), so score the same clip
const SLACK = 0.3;  // log-probability
const GAP = 0.02;   // seconds the first key word's window may run into the second's

const m = await loadModel(T);
const audio = (id) => {
  const { samples, rate } = decodeWav(readFileSync(join(dir, `${id}.wav`)).buffer);
  return resample(samples, rate, SR);
};
const logSumExp = (a, b) => Math.max(a, b) + Math.log1p(Math.exp(-Math.abs(a - b)));

const keysFile = join(dir, 'keys.json');
const out = only && existsSync(keysFile) ? JSON.parse(readFileSync(keysFile, 'utf8')) : {};
const has = (id) => existsSync(join(dir, `${id}.wav`));
for (const l of LESSONS) {
  for (const s of l.sentences) {
    if (only && !only.includes(s.id)) continue;
    if (![s.id, ...s.keys].every(has)) continue;   // not recorded yet
    const pair = pairOf(l, s.keys[0]).map((w) => w.text);
    const words = Object.fromEntries(s.keys.map((k) => [k, analyze(audio(k))]));
    const x = audio(s.id);
    const a = analyze(x);
    const len = x.length / SR;
    const est = locateWords(a, s.keys.map((k) => words[k]));
    if (!est && !at[s.id]) { console.log(`${s.id.padEnd(14)} couldn't find the key words in this recording; skipped`); continue; }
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
    // Every sentence has two key words, the two words of one pair. Both sound like the pair, so
    // each search could settle on the other word ("I bet the vet": "bet" on "vet"). Look for the
    // two together instead: the best pair of windows where the first ends before the second starts.
    const E = at[s.id] || est.map(([f0, f1]) => [frameToSample(a, f0) / SR, (frameToSample(a, f1 - 1) + 400) / SR]);
    const ok = (t0, t1) => t0 >= 0 && t1 <= len && t1 - t0 >= 0.15 && t1 - t0 <= 1.2;
    const inOrder = (w0, w1) => w0.t1 <= w1.t0 + GAP;
    const cands = [];
    for (const [e0, e1] of E) {
      const list = [];
      for (let t0 = e0 - 0.4; t0 <= e0 + 0.2 + 1e-9; t0 += 0.05) {
        for (let t1 = e1 - 0.2; t1 <= e1 + 0.35 + 1e-9; t1 += 0.05) if (ok(t0, t1)) list.push({ t0, t1, v: await fit(t0, t1) });
      }
      cands.push(list);
    }
    let best = null;
    for (const w0 of cands[0]) for (const w1 of cands[1]) if (inOrder(w0, w1) && (!best || w0.v + w1.v > best[0].v + best[1].v)) best = [w0, w1];
    if (!best) { console.log(`${s.id.padEnd(14)} couldn't place the key words in order; skipped`); continue; }
    // fine-tune each window, keeping the two in order
    for (let moved = true; moved;) {
      moved = false;
      for (let i = 0; i < 2; i++) {
        for (const [d0, d1] of [[-0.02, 0], [0.02, 0], [0, -0.02], [0, 0.02]]) {
          const w = { t0: best[i].t0 + d0, t1: best[i].t1 + d1 };
          if (!ok(w.t0, w.t1) || !(i === 0 ? inOrder(w, best[1]) : inOrder(best[0], w))) continue;
          w.v = await fit(w.t0, w.t1);
          if (w.v > best[i].v + 1e-6) { best[i] = w; moved = true; }
        }
      }
    }
    // then widen each as far as it still sounds nearly as much like the word, without reaching the other
    const keys = [];
    const picks = [...best];
    for (let i = 0; i < 2; i++) {
      let pick = best[i];
      for (const [k, v] of memo) {
        const [t0, t1] = k.split(':').map(Number);
        const w = { t0, t1 };
        if (v >= best[i].v - SLACK && t0 <= best[i].t0 + 1e-9 && t1 >= best[i].t1 - 1e-9 && t1 - t0 > pick.t1 - pick.t0 + 1e-9
          && (i === 0 ? inOrder(w, best[1]) : inOrder(picks[0], w))) pick = { v, t0, t1 };
      }
      picks[i] = pick;
      keys.push([+pick.t0.toFixed(3), +pick.t1.toFixed(3)]);
      console.log(`${s.id.padEnd(14)} ${s.keys[i].padEnd(6)} estimate ${E[i][0].toFixed(2)}-${E[i][1].toFixed(2)} s, best ${best[i].t0.toFixed(2)}-${best[i].t1.toFixed(2)} s (fit ${best[i].v.toFixed(2)}) -> ${pick.t0.toFixed(2)}-${pick.t1.toFixed(2)} s (fit ${pick.v.toFixed(2)}, ${memo.size} checks)`);
    }
    out[s.id] = { seconds: +len.toFixed(4), keys };
  }
}
// drop sentences that left the lessons or lost their recording (reworded, waiting to be recorded again)
const current = new Set(LESSONS.flatMap((l) => l.sentences.filter((s) => [s.id, ...s.keys].every(has)).map((s) => s.id)));
for (const id of Object.keys(out)) if (!current.has(id)) delete out[id];
writeFileSync(keysFile, JSON.stringify(out, null, 2) + '\n');
console.log(`wrote ${keysFile}`);
