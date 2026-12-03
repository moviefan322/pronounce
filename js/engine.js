// Scores a student's attempt against the teacher's recordings for one lesson.
// Used by the browser app and by tools/eval.mjs, so tests run the real thing.
//
// The match % has three parts:
//   - vowel   (60%): which of the two words the speech model heard, judged
//                    relative to how it hears the teacher's own two words
//   - clarity (25%): how clearly it heard the target word, again vs the teacher
//   - shape   (15%): how well the loudness curves line up after auto-alignment
// For sentences the vowel and clarity parts come from each key word, cut out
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
    this.ref = {};          // item id -> { x: 16 kHz samples, a: analysis, ranges? }
    this.anchors = null;
  }

  setTeacherAudio(id, x16) {
    const a = analyze(x16);
    if (!a) throw new Error(`No speech found in the teacher recording "${id}"`);
    this.ref[id] = { x: x16, a };
  }

  hasAudio(id) { return !!this.ref[id]; }

  // Finds the key words inside each teacher sentence (call after setting all audio).
  prepare() {
    for (const s of this.lesson.sentences) {
      const r = this.ref[s.id];
      if (!r || s.keys.some((k) => !this.ref[k])) continue;
      r.ranges = locateWords(r.a, s.keys.map((k) => this.ref[k].a));
    }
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
  }

  async _choose(asr, x) {
    const [A, B] = this.lesson.words;
    const [la, lb] = await asr.choose(x, [A.text, B.text]);
    return { la, lb, d: la - lb };
  }

  // Runs the speech model on the teacher's own recordings. Everything a student
  // says is judged relative to this, which also cancels the model's preference
  // for common words ("cool" over "cull").
  async calibrate(asr) {
    const [A, B] = this.lesson.words;
    if (!this.ref[A.id] || !this.ref[B.id]) return;
    const anchors = { word: null, sentence: {} };
    anchors.word = makeAnchor(await this._choose(asr, speechOf(this.ref[A.id])), await this._choose(asr, speechOf(this.ref[B.id])));
    for (const s of this.lesson.sentences) {
      const r = this.ref[s.id];
      if (!r?.ranges) continue;
      const iA = s.keys.indexOf(A.id), iB = s.keys.indexOf(B.id);
      anchors.sentence[s.id] = iA >= 0 && iB >= 0
        ? makeAnchor(await this._choose(asr, cut(r.x, r.a, r.ranges[iA])), await this._choose(asr, cut(r.x, r.a, r.ranges[iB])))
        : anchors.word;
    }
    this.anchors = anchors;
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
    const useModel = !!(asr && this.anchors);
    const result = {
      kind: word ? 'word' : 'sentence',
      envelope: { teacher: ov.teacher, student: ov.student },
      shape: ov.shape,
      span: [att.start, att.end],
      words: [],
      ranges: [],
      checked: useModel,
    };

    if (word) {
      const other = lesson.words.find((w) => w.id !== word.id);
      if (useModel) {
        const c = await this._choose(asr, x16.subarray(att.start, att.end));
        result.words.push({ word: word.text, other: other.text, ...judge(this.anchors.word, c, word.id === lesson.words[0].id) });
      }
    } else {
      const s = lesson.sentences.find((q) => q.id === itemId);
      if (ref.ranges) {
        result.ranges = s.keys.map((k, i) => ({ word: lesson.words.find((w) => w.id === k).text, range: ref.ranges[i] }));
        if (useModel) {
          for (let i = 0; i < s.keys.length; i++) {
            const k = lesson.words.find((w) => w.id === s.keys[i]);
            const other = lesson.words.find((w) => w.id !== k.id);
            const rng = mapRange(al.path, ref.ranges[i]);
            const entry = { word: k.text, other: other.text };
            if (!rng) { result.words.push({ ...entry, pTarget: 0.5, clarity: 0, verdict: 'unclear' }); continue; }
            const c = await this._choose(asr, cut(x16, att, rng));
            result.words.push({ ...entry, ...judge(this.anchors.sentence[s.id] || this.anchors.word, c, k.id === lesson.words[0].id) });
          }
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
