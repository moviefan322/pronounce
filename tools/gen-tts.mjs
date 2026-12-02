// Generates speech with macOS `say`.
//   node tools/gen-tts.mjs placeholders            -> audio/<id>.wav in one voice (stand-in teacher audio)
//   node tools/gen-tts.mjs testset <outDir>         -> many voices, correct + swapped-vowel versions, for tools/eval.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LESSONS } from '../js/content.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const TEACHER_VOICE = 'Samantha';
export const STUDENT_VOICES = [
  'Fred', 'Albert', 'Kathy', 'Junior', 'Ralph',
  'Eddy (English (US))', 'Flo (English (US))', 'Reed (English (US))', 'Rocko (English (US))',
  'Sandy (English (US))', 'Shelley (English (US))', 'Grandma (English (US))', 'Grandpa (English (US))',
];

function say(voice, text, file, rate) {
  execFileSync('say', ['-v', voice, '-o', file, '--file-format=WAVE', `--data-format=LEI16@${rate}`, text]);
}

const slug = (v) => v.replace(/[^A-Za-z]+/g, '_').replace(/_+$/, '');

// Every utterance in the test set: id, text, and what it "should" be.
export function testUtterances() {
  const out = [];
  for (const l of LESSONS) {
    const [a, b] = l.words;
    for (const w of l.words) out.push({ id: w.id, text: w.text, lesson: l.id, kind: 'word', said: w.id });
    for (const s of l.sentences) {
      out.push({ id: s.id, text: s.text, lesson: l.id, kind: 'sentence', said: s.keys });
      // swap one key word for its contrast, to check that mistakes are caught
      s.keys.forEach((k, i) => {
        const other = k === a.id ? b : a;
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
  for (const l of LESSONS) {
    for (const it of [...l.words, ...l.sentences]) {
      const f = join(root, 'audio', `${it.id}.wav`);
      say(TEACHER_VOICE, it.text, f, 24000);
      console.log('wrote', f);
    }
  }
} else if (mode === 'testset') {
  const outDir = process.argv[3];
  for (const v of [TEACHER_VOICE, ...STUDENT_VOICES]) {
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
