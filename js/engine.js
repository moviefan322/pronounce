// Scores a student's attempt against the teacher's recordings for one lesson.
// Used by the browser app and by tools/eval.mjs, so tests run the real thing.
//
// The match % has three parts:
//   - sound   (60%): which word of the pair the speech model heard, judged
//                    relative to how it hears the teacher's own two words
//   - clarity (25%): how clearly it heard the target word, again vs the teacher
//   - shape   (15%): how well the loudness curves line up after auto-alignment
// For sentences the sound and clarity parts come from each key word, cut out
// of the student's recording at the spot that lines up with the teacher's.
import { SR, analyze, alignTo, locateWords, mapRange, frameToSample, overlay } from './dsp.js';

const PAD = Math.round(0.06 * SR);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

function speechOf({ x, a }) { return x.subarray(a.start, a.end); }

function cut(x, a, [f0, f1]) {
  return x.subarray(Math.max(0, frameToSample(a, f0) - PAD), Math.min(x.length, frameToSample(a, f1 - 1) + 400 + PAD));
}

// The analysed frames [f0, f1) that cover samples [s0, s1): the inverse of cut().
function framesBetween(a, s0, s1) {
  const n = a.keep.length;
  let f0 = 0;
  while (f0 < n - 1 && frameToSample(a, f0) < s0) f0++;
  let f1 = f0 + 1;
  while (f1 < n && frameToSample(a, f1) + 400 <= s1) f1++;
  return [f0, f1];
}

// How the model hears the teacher saying A and B (the two ends of the scale).
function makeAnchor(onA, onB) {
  const spread = onA.d - onB.d;
  return {
    bias: (onA.d + onB.d) / 2,
    scale: Math.max(1, Math.min(3, spread / 2)),
    lpA: onA.la,
    lpB: onB.lb,
    weak: spread < 1,          // the model can barely tell the teacher's two words apart
  };
}

function judge(anchor, choice, targetIsA) {
  let z = (choice.d - anchor.bias) / anchor.scale;
  if (!targetIsA) z = -z;
  const pTarget = sigmoid(3 * z);
  const gap = (targetIsA ? anchor.lpA - choice.la : anchor.lpB - choice.lb);
  const clarity = clamp01(1 - Math.max(0, gap - 1) / 6);
  return {
    pTarget,
    clarity,
    verdict: pTarget >= 0.65 ? 'target' : pTarget <= 0.35 ? 'contrast' : 'unclear',
  };
}

export class LessonEngine {
  constructor(lesson) {
    this.lesson = lesson;
    this.ref = {};            // item id -> { x: 16 kHz samples, a: analysis, ranges? }
    this.cache = new Map();   // anchor key -> Promise<anchor | null>
  }

  setTeacherAudio(id, x16) {
    const a = analyze(x16);
    if (!a) throw new Error(`No speech found in the teacher recording "${id}"`);
    this.ref[id] = { x: x16, a };
    this.cache.clear();
  }

  hasAudio(id) { return !!this.ref[id]; }

  // Finds the key words inside each teacher sentence (call after setting all audio).
  prepare() {
    for (const s of this.lesson.sentences) {
      const r = this.ref[s.id];
      if (!r || s.keys.some((k) => !this.ref[k])) continue;
      r.ranges = locateWords(r.a, s.keys.map((k) => this.ref[k].a));
    }
    this.cache.clear();
  }

  // Key-word positions measured ahead of time with the speech model
  // (audio/keys.json, made by tools/keytimes.mjs). They replace the estimate from
  // prepare(), but only for the very recording they were measured on (same length).
  useKeyTimes(table) {
    for (const s of this.lesson.sentences) {
      const r = this.ref[s.id], t = table && table[s.id];
      if (!r || !t || !Array.isArray(t.keys) || t.keys.length !== s.keys.length) continue;
      if (Math.abs(t.seconds - r.x.length / SR) > 0.005) continue;
      r.ranges = t.keys.map(([t0, t1]) => framesBetween(r.a, t0 * SR, t1 * SR));
    }
    this.cache.clear();
  }

  // The pair a word belongs to: its index, and whether the word is the pair's first.
  pairOf(wordId) {
    const i = this.lesson.pairs.findIndex((p) => p.some((w) => w.id === wordId));
    return i < 0 ? null : { i, pair: this.lesson.pairs[i], isA: this.lesson.pairs[i][0].id === wordId };
  }

  async _choose(asr, x, pair) {
    const [la, lb] = await asr.choose(x, [pair[0].text, pair[1].text]);
    return { la, lb, d: la - lb };
  }

  _once(key, make) {
    if (!this.cache.has(key)) {
      const p = make();
      this.cache.set(key, p);
      p.catch(() => this.cache.delete(key));   // a failed check can be retried
    }
    return this.cache.get(key);
  }

  // How the speech model hears the teacher's own two words of pair i. Everything
  // a student says is judged relative to this, which also cancels the model's
  // preference for common words ("cool" over "cull"). Worked out on first use.
  pairAnchor(asr, i) {
    return this._once(`p${i}`, async () => {
      const [A, B] = this.lesson.pairs[i];
      if (!this.ref[A.id] || !this.ref[B.id]) return null;
      return makeAnchor(await this._choose(asr, speechOf(this.ref[A.id]), this.lesson.pairs[i]), await this._choose(asr, speechOf(this.ref[B.id]), this.lesson.pairs[i]));
    });
  }

  // The same for pair i inside a sentence that contains both its words, using the
  // teacher's own two words cut out of the sentence. Falls back to pairAnchor.
  sentenceAnchor(asr, sentenceId, i) {
    return this._once(`${sentenceId}:${i}`, async () => {
      const s = this.lesson.sentences.find((q) => q.id === sentenceId);
      const r = this.ref[sentenceId];
      const [A, B] = this.lesson.pairs[i];
      const iA = s.keys.indexOf(A.id), iB = s.keys.indexOf(B.id);
      if (!r?.ranges || iA < 0 || iB < 0) return this.pairAnchor(asr, i);
      const pair = this.lesson.pairs[i];
      return makeAnchor(await this._choose(asr, cut(r.x, r.a, r.ranges[iA]), pair), await this._choose(asr, cut(r.x, r.a, r.ranges[iB]), pair));
    });
  }

  // Works out the anchors one item needs, e.g. in the background as soon as a
  // student opens it, so the first score doesn't wait for them.
  prime(asr, itemId) {
    const s = this.lesson.sentences.find((q) => q.id === itemId);
    if (s) return Promise.all([...new Set(s.keys.map((k) => this.pairOf(k).i))].map((i) => this.sentenceAnchor(asr, s.id, i)));
    const p = this.pairOf(itemId);
    return p ? this.pairAnchor(asr, p.i) : Promise.resolve(null);
  }

  // All anchors at once (for the tools and the teacher studio's check).
  async calibrate(asr) {
    const out = { pairs: [], sentences: {} };
    for (let i = 0; i < this.lesson.pairs.length; i++) out.pairs[i] = await this.pairAnchor(asr, i);
    for (const s of this.lesson.sentences) {
      out.sentences[s.id] = {};
      for (const i of new Set(s.keys.map((k) => this.pairOf(k).i))) out.sentences[s.id][i] = await this.sentenceAnchor(asr, s.id, i);
    }
    return out;
  }

  // x16: the student's recording at 16 kHz. asr: a chooser ({ choose }), or null
  // (then only the alignment and overlay are available).
  async score(itemId, x16, asr) {
    const lesson = this.lesson;
    const ref = this.ref[itemId];
    if (!ref) return { error: 'no-reference' };
    const att = analyze(x16);
    if (!att) return { error: 'no-speech' };
    const al = alignTo(att, ref.a);
    const ov = overlay(att, ref.a, al.path);
    const word = lesson.words.find((w) => w.id === itemId);
    const result = {
      kind: word ? 'word' : 'sentence',
      envelope: { teacher: ov.teacher, student: ov.student },
      shape: ov.shape,
      span: [att.start, att.end],
      words: [],
      ranges: [],
      checked: false,
    };

    if (word) {
      const { i, pair, isA } = this.pairOf(word.id);
      const anchor = asr && await this.pairAnchor(asr, i);
      if (anchor) {
        const c = await this._choose(asr, x16.subarray(att.start, att.end), pair);
        result.words.push({ word: word.text, other: pair[isA ? 1 : 0].text, ...judge(anchor, c, isA) });
        result.checked = true;
      }
    } else {
      const s = lesson.sentences.find((q) => q.id === itemId);
      if (ref.ranges) {
        result.ranges = s.keys.map((k, n) => ({ word: lesson.words.find((w) => w.id === k).text, range: ref.ranges[n] }));
        for (let n = 0; n < s.keys.length && asr; n++) {
          const { i, pair, isA } = this.pairOf(s.keys[n]);
          const anchor = await this.sentenceAnchor(asr, s.id, i);
          if (!anchor) continue;
          result.checked = true;
          const entry = { word: pair[isA ? 0 : 1].text, other: pair[isA ? 1 : 0].text };
          const rng = mapRange(al.path, ref.ranges[n]);
          if (!rng) { result.words.push({ ...entry, pTarget: 0.5, clarity: 0, verdict: 'unclear' }); continue; }
          const c = await this._choose(asr, cut(x16, att, rng), pair);
          result.words.push({ ...entry, ...judge(anchor, c, isA) });
        }
      }
    }

    if (result.words.length) {
      const avg = (f) => result.words.reduce((t, w) => t + f(w), 0) / result.words.length;
      const [wv, wc, ws] = word ? [0.6, 0.25, 0.15] : [0.55, 0.2, 0.25];
      result.match = Math.round(100 * (wv * avg((w) => w.pTarget) + wc * avg((w) => w.clarity) + ws * ov.shape));
    } else {
      result.match = Math.round(100 * ov.shape);   // no speech model: overlay only
    }
    return result;
  }
}
