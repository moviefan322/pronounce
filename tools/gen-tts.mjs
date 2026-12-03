// Generates speech with macOS `say`.
//   node tools/gen-tts.mjs placeholders            -> audio/computer/<id>.wav in one voice, for every item
//                                                     the teacher hasn't recorded yet (no audio/<id>.wav);
//                                                     remakes reworded ones, removes the ones no longer needed
//   node tools/gen-tts.mjs testset <outDir> [v1,v2] -> many voices, correct + swapped-word versions, for tools/eval.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LESSONS, allItems, contrastOf } from '../js/content.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const TEACHER_VOICE = 'Samantha';
export const STUDENT_VOICES = [
  'Fred', 'Albert', 'Kathy', 'Junior', 'Ralph',
  'Eddy (English (US))', 'Flo (English (US))', 'Reed (English (US))', 'Rocko (English (US))',
  'Sandy (English (US))', 'Shelley (English (US))', 'Grandma (English (US))', 'Grandpa (English (US))',
];

// `say` now and then hangs for good: give it a minute, then try again
function say(voice, text, file, rate) {
  for (let tries = 1; ; tries++) {
    try {
      execFileSync('say', ['-v', voice, '-o', file, '--file-format=WAVE', `--data-format=LEI16@${rate}`, text], { timeout: 60000 });
      return;
    } catch (e) {
      if (tries >= 3) throw e;
    }
  }
}

const slug = (v) => v.replace(/[^A-Za-z]+/g, '_').replace(/_+$/, '');

// Every utterance in the test set: id, text, and what it "should" be.
export function testUtterances() {
  const out = [];
  for (const l of LESSONS) {
    for (const w of l.words) out.push({ id: w.id, text: w.text, lesson: l.id, kind: 'word', said: w.id });
    for (const s of l.sentences) {
      out.push({ id: s.id, text: s.text, lesson: l.id, kind: 'sentence', said: s.keys });
      // swap one key word for its contrast, to check that mistakes are caught
      s.keys.forEach((k, i) => {
        const other = contrastOf(l, k);
        const re = new RegExp(`\\b${l.words.find((w) => w.id === k).text}\\b`, 'i');
        const text = s.text.replace(re, (m) => (m[0] === m[0].toUpperCase() ? other.text[0].toUpperCase() + other.text.slice(1) : other.text));
        const said = [...s.keys]; said[i] = other.id;
        out.push({ id: `${s.id}~swap${i}`, text, lesson: l.id, kind: 'sentence', said, base: s.id });
      });
    }
  }
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
const mode = isMain ? process.argv[2] : null;
if (mode === 'placeholders') {
  const dir = join(root, 'audio', 'computer');
  mkdirSync(dir, { recursive: true });
  // texts.json: the text each file was made from, so a reworded sentence (same id) is made again
  const textsFile = join(dir, 'texts.json');
  const before = existsSync(textsFile) ? JSON.parse(readFileSync(textsFile, 'utf8')) : {};
  const texts = {};
  let made = 0, redone = 0, removed = 0, unused = 0;
  const ids = new Set(allItems().map((it) => it.id));
  for (const f of readdirSync(dir)) {
    if (f.endsWith('.wav') && !ids.has(f.slice(0, -4))) { rmSync(join(dir, f)); unused++; }   // no longer in any lesson
  }
  for (const it of allItems()) {
    const f = join(dir, `${it.id}.wav`);
    if (existsSync(join(root, 'audio', `${it.id}.wav`))) {
      if (existsSync(f)) { rmSync(f); removed++; }   // the teacher's recording replaces it
      continue;
    }
    if (!existsSync(f)) made++;
    else if (before[it.id] !== it.text) redone++;
    else { texts[it.id] = it.text; continue; }
    say(TEACHER_VOICE, it.text, f, 24000);
    texts[it.id] = it.text;
  }
  writeFileSync(textsFile, JSON.stringify(texts, null, 2) + '\n');
  console.log(`computer voice: ${made} made, ${redone} remade (text changed), ${removed} removed (teacher recorded them), ${unused} removed (no longer in a lesson)`);
} else if (mode === 'testset') {
  const outDir = process.argv[3];
  const only = process.argv[4] ? process.argv[4].split(',') : null;   // optional: just these voices
  for (const v of [TEACHER_VOICE, ...STUDENT_VOICES].filter((x) => !only || only.includes(x))) {
    const dir = join(outDir, slug(v));
    mkdirSync(dir, { recursive: true });
    for (const u of testUtterances()) {
      const f = join(dir, `${u.id}.wav`);
      if (!existsSync(f)) say(v, u.text, f, 22050);
    }
    console.log('voice done:', v);
  }
} else if (mode) {
  console.error('unknown mode', mode);
  process.exit(1);
}

export { slug };
