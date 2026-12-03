// End-to-end check of the scoring engine on synthetic voices.
//   node tools/gen-tts.mjs testset <dir>        (once, makes the voices)
//   node tools/eval.mjs <dir> [--noisy] [--voices=A,B] [--lessons=x,y] [--teacher=audio] [--verbose]
// One voice plays the teacher; the others play students who say either the right
// word or the other word of its pair. Prints how often the verdict is right, how
// the match % spreads for right and wrong answers, and the results per pair.
// --teacher=<folder of <id>.wav files> uses real teacher recordings instead, falling back
// to <folder>/computer/<id>.wav like the site does (--teacher=audio: exactly what the site plays).
import * as T from '@huggingface/transformers';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { decodeWav } from '../js/wav.js';
import { SR, resample } from '../js/dsp.js';
import { loadModel, localChooser } from '../js/asr.js';
import { LessonEngine } from '../js/engine.js';
import { LESSONS, pairOf, contentProblems } from '../js/content.js';
import { STUDENT_VOICES, TEACHER_VOICE, testUtterances } from './gen-tts.mjs';
import { loadRaw } from './testkit.mjs';

const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/eval.mjs <ttsDir> [--noisy] [--voices=A,B] [--lessons=x,y] [--teacher=dir] [--verbose]'); process.exit(1); }
if (contentProblems().length) { console.error(contentProblems()); process.exit(1); }
const opt = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const noisy = process.argv.includes('--noisy');
const verbose = process.argv.includes('--verbose');
const VOICES = opt('voices') ? opt('voices').split(',') : STUDENT_VOICES;
const lessons = opt('lessons') ? LESSONS.filter((l) => opt('lessons').split(',').includes(l.id)) : LESSONS;
const teacherDir = opt('teacher');
const teacherAudio = (id) => {
  if (!teacherDir) return loadRaw(dir, TEACHER_VOICE, id, false);
  const f = [join(teacherDir, `${id}.wav`), join(teacherDir, 'computer', `${id}.wav`)].find(existsSync);
  const { samples, rate } = decodeWav(readFileSync(f).buffer);
  return resample(samples, rate, SR);
};
const keyTimes = teacherDir && existsSync(join(teacherDir, 'keys.json')) ? JSON.parse(readFileSync(join(teacherDir, 'keys.json'), 'utf8')) : null;

const asr = localChooser(await loadModel(T));
const engines = {};
for (const l of lessons) {
  const e = new LessonEngine(l);
  for (const it of [...l.words, ...l.sentences]) e.setTeacherAudio(it.id, teacherAudio(it.id));
  e.prepare();
  e.useKeyTimes(keyTimes);
  const cal = await e.calibrate(asr);
  engines[l.id] = e;
  console.log(`${l.id.padEnd(12)} teacher anchor spread per pair: ${l.pairs.map(([a, b], i) => `${a.text}/${b.text} ${(cal.pairs[i].scale * 2).toFixed(1)}${cal.pairs[i].weak ? ' WEAK' : ''}`).join(', ')}`);
}

const match = { wordRight: [], wordWrong: [], sentRight: [], sentWrong: [] };
const tally = { word: [0, 0, 0], key: [0, 0, 0] };   // right, unclear, wrong
const perPair = new Map();                          // "a/b" -> [right, unclear, wrong] over words and sentence keys
const count = (key, which) => { if (!perPair.has(key)) perPair.set(key, [0, 0, 0]); perPair.get(key)[which]++; };
let ms = 0, n = 0;
for (const v of VOICES) {
  for (const u of testUtterances().filter((x) => engines[x.lesson])) {
    const e = engines[u.lesson];
    const x = loadRaw(dir, v, u.id, noisy);
    if (u.kind === 'word') {
      const pair = pairOf(e.lesson, u.said);
      for (const target of pair) {
        const t = Date.now();
        const r = await e.score(target.id, x, asr);
        ms += Date.now() - t; n++;
        if (r.error) { console.log(v, u.id, r.error); continue; }
        const right = u.said === target.id;
        match[right ? 'wordRight' : 'wordWrong'].push(r.match);
        const want = right ? 'target' : 'contrast';
        const vd = r.words[0].verdict;
        const which = vd === want ? 0 : vd === 'unclear' ? 1 : 2;
        tally.word[which]++;
        count(`${pair[0].text}/${pair[1].text}`, which);
        if (verbose || vd !== want) console.log(`${v.padEnd(24)} said ${u.said.padEnd(7)} target ${target.id.padEnd(7)} -> ${vd.padEnd(8)} p=${r.words[0].pTarget.toFixed(2)} match ${r.match}`);
      }
    } else {
      const sid = u.base || u.id;
      const s = e.lesson.sentences.find((q) => q.id === sid);
      const r = await e.score(sid, x, asr);
      if (r.error) { console.log(v, u.id, r.error); continue; }
      const allRight = u.said.every((k, i) => k === s.keys[i]);
      match[allRight ? 'sentRight' : 'sentWrong'].push(r.match);
      r.words.forEach((w, i) => {
        const want = u.said[i] === s.keys[i] ? 'target' : 'contrast';
        const which = w.verdict === want ? 0 : w.verdict === 'unclear' ? 1 : 2;
        tally.key[which]++;
        const pair = pairOf(e.lesson, s.keys[i]);
        count(`${pair[0].text}/${pair[1].text} (sentence)`, which);
        if (verbose || w.verdict !== want) console.log(`${v.padEnd(24)} "${u.id}" key ${w.word.padEnd(7)} (said ${u.said[i]}) -> ${w.verdict} p=${w.pTarget.toFixed(2)}`);
      });
    }
  }
}

const pct = ([a, b, c]) => `right ${a}  unclear ${b}  wrong ${c}  (${((100 * a) / (a + b + c)).toFixed(1)}% right, ${((100 * c) / (a + b + c)).toFixed(1)}% wrong)`;
const q = (arr) => { const s = [...arr].sort((x, y) => x - y); const at = (p) => s[Math.floor(p * (s.length - 1))]; return `p10 ${at(0.1)}  median ${at(0.5)}  p90 ${at(0.9)}`; };
console.log(`\n${noisy ? 'NOISY' : 'CLEAN'}, ${VOICES.length} student voices, avg ${(ms / n).toFixed(0)} ms per word check`);
console.log('per pair (right / unclear / wrong):');
for (const [k, [a, b, c]] of perPair) console.log(`  ${k.padEnd(28)} ${String(a).padStart(3)} ${String(b).padStart(3)} ${String(c).padStart(3)}  ${((100 * a) / (a + b + c)).toFixed(0)}% right`);
console.log(`word verdicts:      ${pct(tally.word)}`);
console.log(`sentence key words: ${pct(tally.key)}`);
console.log(`match % — word right:  ${q(match.wordRight)}   word wrong:  ${q(match.wordWrong)}`);
console.log(`match % — sentence right: ${q(match.sentRight)}   one word swapped: ${q(match.sentWrong)}`);
