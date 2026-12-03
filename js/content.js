// Everything students see: sounds, lessons, words and sentences.
// To add a lesson: add an entry to LESSONS, record its audio in Teacher mode,
// and put the files in audio/ (file name = item id + ".wav").

export const SITE = {
  title: 'Pronunciation Lab',
  accent: 'American English',
  // true while the reference audio is a computer voice. Set to false once the
  // teacher's own recordings are in audio/.
  placeholderAudio: false,
  // bump this whenever files in audio/ change, so browsers fetch the new ones
  audioVersion: 2,
};

// Mouth tips for each sound that has a lesson.
export const SOUNDS = {
  'æ': { label: 'short a', example: 'bad', tip: 'Drop your jaw low. Tongue flat and forward, lips spread a little.' },
  'ɛ': { label: 'short e', example: 'bed', tip: 'Jaw only half open. Tongue forward. Less open than /æ/.' },
  'u': { label: 'long oo', example: 'pool', tip: 'Lips tight and round, tongue high at the back. Hold it a little longer.' },
  'ʊ': { label: 'short oo', example: 'pull', tip: 'Lips loosely round and relaxed. Short sound, tongue a bit lower than /u/.' },
  'ʌ': { label: 'short u', example: 'cull', tip: 'Relaxed mouth, jaw half open, lips NOT rounded. A short "uh".' },
};

export const LESSONS = [
  {
    id: 'bad-bed',
    title: 'bad vs bed',
    sounds: ['æ', 'ɛ'],
    hint: '/æ/ opens your jaw much wider than /ɛ/.',
    words: [
      { id: 'bad', text: 'bad', ipa: '/bæd/', sound: 'æ' },
      { id: 'bed', text: 'bed', ipa: '/bɛd/', sound: 'ɛ' },
    ],
    sentences: [
      { id: 's-bed-bad', text: 'This bed is bad.', ipa: '/ðɪs bɛd ɪz bæd/', keys: ['bed', 'bad'] },
    ],
  },
  {
    id: 'sad-said',
    title: 'sad vs said',
    sounds: ['æ', 'ɛ'],
    hint: '"said" rhymes with "bed", not with "paid". /æ/ in "sad" is wider.',
    words: [
      { id: 'sad', text: 'sad', ipa: '/sæd/', sound: 'æ' },
      { id: 'said', text: 'said', ipa: '/sɛd/', sound: 'ɛ' },
    ],
    sentences: [
      { id: 's-said-sad', text: 'She said she was sad.', ipa: '/ʃi sɛd ʃi wəz sæd/', keys: ['said', 'sad'] },
    ],
  },
  {
    id: 'pool-pull',
    title: 'pool vs pull',
    sounds: ['u', 'ʊ'],
    hint: '/u/ is long with tight round lips. /ʊ/ is short and relaxed.',
    words: [
      { id: 'pool', text: 'pool', ipa: '/pul/', sound: 'u' },
      { id: 'pull', text: 'pull', ipa: '/pʊl/', sound: 'ʊ' },
    ],
    sentences: [
      { id: 's-pull-pool', text: 'Pull me out of the pool.', ipa: '/pʊl mi aʊt əv ðə pul/', keys: ['pull', 'pool'] },
    ],
  },
  {
    id: 'cool-cull',
    title: 'cool vs cull',
    sounds: ['u', 'ʌ'],
    hint: '/u/ rounds your lips. /ʌ/ keeps them relaxed and open.',
    words: [
      { id: 'cool', text: 'cool', ipa: '/kul/', sound: 'u' },
      { id: 'cull', text: 'cull', ipa: '/kʌl/', sound: 'ʌ' },
    ],
    sentences: [
      { id: 's-cool-cull', text: "When it's cool, they cull the herd.", ipa: '/wɛn ɪts kul ðeɪ kʌl ðə hɝd/', keys: ['cool', 'cull'] },
    ],
  },
];

// The full American English sound chart on the home page.
// x/y place each vowel on the mouth chart: x 0 = front, 1 = back; y 0 = high (closed), 1 = low (open).
export const VOWELS = [
  { sym: 'i', word: 'see', x: 0.05, y: 0.02 },
  { sym: 'ɪ', word: 'sit', x: 0.2, y: 0.18 },
  { sym: 'eɪ', word: 'say', x: 0.12, y: 0.36 },
  { sym: 'ɛ', word: 'bed', x: 0.24, y: 0.6 },
  { sym: 'æ', word: 'bad', x: 0.34, y: 0.88 },
  { sym: 'ə', word: 'about', x: 0.52, y: 0.5 },
  { sym: 'ɝ', word: 'bird', x: 0.5, y: 0.33 },
  { sym: 'ʌ', word: 'cull', x: 0.72, y: 0.62 },
  { sym: 'u', word: 'pool', x: 0.95, y: 0.02 },
  { sym: 'ʊ', word: 'pull', x: 0.8, y: 0.18 },
  { sym: 'oʊ', word: 'go', x: 0.93, y: 0.38 },
  { sym: 'ɔ', word: 'thought', x: 0.93, y: 0.62 },
  { sym: 'ɑ', word: 'father', x: 0.9, y: 0.92 },
];

export const DIPHTHONGS = [
  { sym: 'aɪ', word: 'my' },
  { sym: 'aʊ', word: 'now' },
  { sym: 'ɔɪ', word: 'boy' },
];

export const CONSONANTS = [
  { group: 'Stops', items: [['p', 'pen'], ['b', 'bad'], ['t', 'ten'], ['d', 'dog'], ['k', 'cat'], ['g', 'go']] },
  { group: 'Fricatives', items: [['f', 'fan'], ['v', 'van'], ['θ', 'think'], ['ð', 'this'], ['s', 'sad'], ['z', 'zoo'], ['ʃ', 'she'], ['ʒ', 'vision'], ['h', 'hat']] },
  { group: 'Affricates', items: [['tʃ', 'chair'], ['dʒ', 'jump']] },
  { group: 'Nasals', items: [['m', 'man'], ['n', 'no'], ['ŋ', 'sing']] },
  { group: 'Approximants', items: [['l', 'leg'], ['r', 'red'], ['j', 'yes'], ['w', 'we']] },
];

// ---- helpers

export function allItems() {
  const out = [];
  for (const l of LESSONS) {
    for (const w of l.words) out.push({ ...w, kind: 'word', lesson: l });
    for (const s of l.sentences) out.push({ ...s, kind: 'sentence', lesson: l });
  }
  return out;
}

export function lessonById(id) { return LESSONS.find((l) => l.id === id); }

export function contrastOf(lesson, wordId) { return lesson.words.find((w) => w.id !== wordId); }

export function lessonsForSound(sym) { return LESSONS.filter((l) => l.sounds.includes(sym)); }
