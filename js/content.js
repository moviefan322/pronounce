// Everything students see: sounds, lessons, words and sentences.
// A lesson practises one contrast between two sounds, with several example
// pairs (two words that differ only in those sounds) and, for every pair, a
// sentence that uses both of its words. Each word and sentence has a recording, named after
// its id: audio/<id>.wav is the teacher's, audio/computer/<id>.wav a computer
// voice that stands in until the teacher has recorded it.

export const SITE = {
  title: 'Pronunciation Lab',
  accent: 'American English',
  // bump this whenever files in audio/ change, so browsers fetch the new ones
  audioVersion: 4,
};

// Mouth tips for each sound that has a lesson.
export const SOUNDS = {
  'i': { label: 'long ee', example: 'sheep', tip: 'Spread your lips like a smile, tongue high and forward. Hold it a little longer.' },
  'ɪ': { label: 'short i', example: 'ship', tip: 'Relax your lips and tongue. Short and quick, with the tongue a little lower than for /i/.' },
  'ɛ': { label: 'short e', example: 'bed', tip: 'Jaw only half open. Tongue forward. Less open than /æ/.' },
  'eɪ': { label: 'long a', example: 'wait', tip: 'Start like /ɛ/ and glide up toward /i/: "eh-ee". It moves; /ɛ/ doesn\'t.' },
  'æ': { label: 'short a', example: 'bad', tip: 'Drop your jaw low. Tongue flat and forward, lips spread a little.' },
  'ʌ': { label: 'short u', example: 'cup', tip: 'Relaxed mouth, jaw half open, lips NOT rounded. A short "uh".' },
  'ɑ': { label: 'ah', example: 'hot', tip: 'Open your jaw wide, tongue low and back, like "ah" at the doctor.' },
  'u': { label: 'long oo', example: 'pool', tip: 'Lips tight and round, tongue high at the back. Hold it a little longer.' },
  'ʊ': { label: 'short oo', example: 'pull', tip: 'Lips loosely round and relaxed. Short sound, tongue a bit lower than /u/.' },
  'w': { label: 'w', example: 'west', tip: 'Round your lips tightly, then open them into the vowel. Your teeth never touch your lip.' },
  'v': { label: 'v', example: 'vest', tip: 'Rest your top teeth lightly on your bottom lip and push air through with a buzz.' },
  'b': { label: 'b', example: 'berry', tip: 'Press both lips together, then pop them open with your voice on. Teeth stay out of it.' },
  'ð': { label: 'voiced th', example: 'there', tip: 'Tongue tip lightly between your teeth, then add your voice: a buzzing "th".' },
  'd': { label: 'd', example: 'day', tip: 'Tongue tip taps the ridge just behind your top teeth. It doesn\'t go between them.' },
  'θ': { label: 'th', example: 'thin', tip: 'Tongue tip lightly between your teeth and blow air out. No buzz, no tap.' },
  't': { label: 't', example: 'tree', tip: 'Tongue tip taps the ridge behind your top teeth, with a small puff of air.' },
  's': { label: 's', example: 'sink', tip: 'Tongue tip behind your top teeth, lips spread: a thin hiss, like a snake.' },
  'ʃ': { label: 'sh', example: 'wish', tip: 'Pull your tongue back a little and push your lips forward and round: a long, smooth "shh".' },
  'tʃ': { label: 'ch', example: 'witch', tip: 'Block the air with your tongue like /t/, then let it out as "sh": one short burst.' },
  'l': { label: 'l', example: 'light', tip: 'Press your tongue tip on the ridge behind your top teeth and let the sound flow around it.' },
  'r': { label: 'r', example: 'right', tip: 'Pull your tongue back and up without touching anything. Lips a little round.' },
};

// [word with the lesson's first sound, IPA, word with the second sound, IPA]
const pair = (a, aIpa, b, bIpa) => [{ text: a, ipa: aIpa }, { text: b, ipa: bIpa }];
// keys: the pair's two words, in the order they appear in the sentence
const sentence = (text, ipa, keys) => ({ id: `s-${keys.join('-')}`, text, ipa, keys });

const RAW_LESSONS = [
  // ---------------------------------------------------------------- vowels
  {
    id: 'sheep-ship', group: 'vowel', sounds: ['i', 'ɪ'],
    hint: '/i/ is long, with lips spread like a smile. /ɪ/ is short and relaxed.',
    pairs: [
      pair('sheep', '/ʃip/', 'ship', '/ʃɪp/'),
      pair('leave', '/liv/', 'live', '/lɪv/'),
      pair('seat', '/sit/', 'sit', '/sɪt/'),
      pair('feel', '/fil/', 'fill', '/fɪl/'),
    ],
    sentences: [
      sentence('The sheep is on the ship.', '/ðə ʃip ɪz ɑn ðə ʃɪp/', ['sheep', 'ship']),
      sentence('I live here, so I won\'t leave.', '/aɪ lɪv hɪr soʊ aɪ woʊnt liv/', ['live', 'leave']),
      sentence('Please sit in this seat.', '/pliz sɪt ɪn ðɪs sit/', ['sit', 'seat']),
      sentence('Fill the cup if you feel thirsty.', '/fɪl ðə kʌp ɪf ju fil ˈθɝsti/', ['fill', 'feel']),
    ],
  },
  {
    id: 'bad-bed', group: 'vowel', sounds: ['æ', 'ɛ'],
    hint: '/æ/ opens your jaw much wider than /ɛ/. "said" rhymes with "bed", not with "paid".',
    pairs: [
      pair('bad', '/bæd/', 'bed', '/bɛd/'),
      pair('sad', '/sæd/', 'said', '/sɛd/'),
      pair('dad', '/dæd/', 'dead', '/dɛd/'),
      pair('had', '/hæd/', 'head', '/hɛd/'),
    ],
    sentences: [
      sentence('This bed is bad.', '/ðɪs bɛd ɪz bæd/', ['bed', 'bad']),
      sentence('She said she was sad.', '/ʃi sɛd ʃi wəz sæd/', ['said', 'sad']),
      sentence('Dad, your phone is dead.', '/dæd jɚ foʊn ɪz dɛd/', ['dad', 'dead']),
      sentence('I had a bump on my head.', '/aɪ hæd ə bʌmp ɑn maɪ hɛd/', ['had', 'head']),
    ],
  },
  {
    id: 'wet-wait', group: 'vowel', sounds: ['ɛ', 'eɪ'],
    hint: '/ɛ/ is one short sound. /eɪ/ glides: start at /ɛ/ and slide up toward /i/.',
    pairs: [
      pair('wet', '/wɛt/', 'wait', '/weɪt/'),
      pair('pen', '/pɛn/', 'pain', '/peɪn/'),
      pair('test', '/tɛst/', 'taste', '/teɪst/'),
      pair('fell', '/fɛl/', 'fail', '/feɪl/'),
    ],
    sentences: [
      sentence('Wait, it\'s still wet.', '/weɪt ɪts stɪl wɛt/', ['wait', 'wet']),
      sentence('This pen is a pain.', '/ðɪs pɛn ɪz ə peɪn/', ['pen', 'pain']),
      sentence('Taste it before the test.', '/teɪst ɪt bɪfɔr ðə tɛst/', ['taste', 'test']),
      sentence('He fell, but he didn\'t fail.', '/hi fɛl bʌt hi ˈdɪdənt feɪl/', ['fell', 'fail']),
    ],
  },
  {
    id: 'cap-cup', group: 'vowel', sounds: ['æ', 'ʌ'],
    hint: '/æ/: jaw low and lips spread. /ʌ/: jaw only half open, mouth relaxed, a short "uh".',
    pairs: [
      pair('cap', '/kæp/', 'cup', '/kʌp/'),
      pair('bag', '/bæɡ/', 'bug', '/bʌɡ/'),
      pair('cat', '/kæt/', 'cut', '/kʌt/'),
      pair('ran', '/ræn/', 'run', '/rʌn/'),
    ],
    sentences: [
      sentence('Put the cap on the cup.', '/pʊt ðə kæp ɑn ðə kʌp/', ['cap', 'cup']),
      sentence('There\'s a bug in my bag.', '/ðɛrz ə bʌɡ ɪn maɪ bæɡ/', ['bug', 'bag']),
      sentence('The cat has a cut on its leg.', '/ðə kæt hæz ə kʌt ɑn ɪts lɛɡ/', ['cat', 'cut']),
      sentence('Run! The dog ran away.', '/rʌn ðə dɔɡ ræn əˈweɪ/', ['run', 'ran']),
    ],
  },
  {
    id: 'lock-luck', group: 'vowel', sounds: ['ɑ', 'ʌ'],
    hint: '/ɑ/ is the wide-open "ah". /ʌ/ is shorter, with the jaw only half open.',
    // hot/hut and shot/shut were tried too: the speech model barely tells them apart
    pairs: [
      pair('lock', '/lɑk/', 'luck', '/lʌk/'),
      pair('body', '/ˈbɑdi/', 'buddy', '/ˈbʌdi/'),
      pair('collar', '/ˈkɑlɚ/', 'color', '/ˈkʌlɚ/'),
      pair('robber', '/ˈrɑbɚ/', 'rubber', '/ˈrʌbɚ/'),
    ],
    sentences: [
      sentence('Good luck with the lock.', '/ɡʊd lʌk wɪð ðə lɑk/', ['luck', 'lock']),
      sentence('My buddy has a strong body.', '/maɪ ˈbʌdi hæz ə strɔŋ ˈbɑdi/', ['buddy', 'body']),
      sentence('What color is the collar?', '/wʌt ˈkʌlɚ ɪz ðə ˈkɑlɚ/', ['color', 'collar']),
      sentence('The robber wore rubber gloves.', '/ðə ˈrɑbɚ wɔr ˈrʌbɚ ɡlʌvz/', ['robber', 'rubber']),
    ],
  },
  {
    id: 'pool-pull', group: 'vowel', sounds: ['u', 'ʊ'],
    hint: '/u/ is long with tight round lips. /ʊ/ is short and relaxed.',
    pairs: [
      pair('pool', '/pul/', 'pull', '/pʊl/'),
      pair('suit', '/sut/', 'soot', '/sʊt/'),
      pair('Luke', '/luk/', 'look', '/lʊk/'),
    ],
    sentences: [
      sentence('Pull me out of the pool.', '/pʊl mi aʊt əv ðə pul/', ['pull', 'pool']),
      sentence('There\'s soot on my suit.', '/ðɛrz sʊt ɑn maɪ sut/', ['soot', 'suit']),
      sentence('Look, it\'s Luke!', '/lʊk ɪts luk/', ['look', 'luke']),
    ],
  },
  {
    id: 'cool-cull', group: 'vowel', sounds: ['u', 'ʌ'],
    hint: '/u/ rounds your lips. /ʌ/ keeps them relaxed and open.',
    pairs: [
      pair('cool', '/kul/', 'cull', '/kʌl/'),
      pair('noon', '/nun/', 'none', '/nʌn/'),
      pair('dune', '/dun/', 'done', '/dʌn/'),
    ],
    sentences: [
      sentence('When it\'s cool, they cull the herd.', '/wɛn ɪts kul ðeɪ kʌl ðə hɝd/', ['cool', 'cull']),
      sentence('By noon, none were left.', '/baɪ nun nʌn wɝ lɛft/', ['noon', 'none']),
      sentence('We\'re done climbing the dune.', '/wɪr dʌn ˈklaɪmɪŋ ðə dun/', ['done', 'dune']),
    ],
  },
  // ---------------------------------------------------------------- consonants
  {
    id: 'there-dare', group: 'consonant', sounds: ['ð', 'd'],
    hint: 'For /ð/ the tongue goes between your teeth and buzzes. For /d/ it taps behind them.',
    // they/day and those/doze were tried too: the speech model can't reliably tell them apart
    pairs: [
      pair('there', '/ðɛr/', 'dare', '/dɛr/'),
      pair('then', '/ðɛn/', 'den', '/dɛn/'),
      pair('breathe', '/brið/', 'breed', '/brid/'),
      pair('loathe', '/loʊð/', 'load', '/loʊd/'),
    ],
    sentences: [
      sentence('I dare you to go there.', '/aɪ dɛr ju tə ɡoʊ ðɛr/', ['dare', 'there']),
      sentence('Then we went to the den.', '/ðɛn wi wɛnt tə ðə dɛn/', ['then', 'den']),
      sentence('This breed of dog can\'t breathe well.', '/ðɪs brid əv dɔɡ kænt brið wɛl/', ['breed', 'breathe']),
      sentence('I loathe lifting this load.', '/aɪ loʊð ˈlɪftɪŋ ðɪs loʊd/', ['loathe', 'load']),
    ],
  },
  {
    id: 'thin-tin', group: 'consonant', sounds: ['θ', 't'],
    hint: 'For /θ/ the tongue goes between your teeth and air flows out. For /t/ it taps behind them.',
    // three/tree and thank/tank were tried too: the speech model hears "tree" as the number 3
    pairs: [
      pair('thin', '/θɪn/', 'tin', '/tɪn/'),
      pair('theme', '/θim/', 'team', '/tim/'),
      pair('thought', '/θɔt/', 'taught', '/tɔt/'),
      pair('faith', '/feɪθ/', 'fate', '/feɪt/'),
    ],
    sentences: [
      sentence('This tin is too thin.', '/ðɪs tɪn ɪz tu θɪn/', ['tin', 'thin']),
      sentence('Our team chose a theme.', '/aʊr tim tʃoʊz ə θim/', ['team', 'theme']),
      sentence('I thought she taught math.', '/aɪ θɔt ʃi tɔt mæθ/', ['thought', 'taught']),
      sentence('Have faith in your fate.', '/hæv feɪθ ɪn jɚ feɪt/', ['faith', 'fate']),
    ],
  },
  {
    id: 'think-sink', group: 'consonant', sounds: ['θ', 's'],
    hint: 'For /θ/ your tongue tip shows between your teeth. For /s/ it hides behind them.',
    pairs: [
      pair('think', '/θɪŋk/', 'sink', '/sɪŋk/'),
      pair('thick', '/θɪk/', 'sick', '/sɪk/'),
      pair('thing', '/θɪŋ/', 'sing', '/sɪŋ/'),
      pair('mouth', '/maʊθ/', 'mouse', '/maʊs/'),
    ],
    sentences: [
      sentence('I think the sink is broken.', '/aɪ θɪŋk ðə sɪŋk ɪz broʊkən/', ['think', 'sink']),
      sentence('This thick soup made me sick.', '/ðɪs θɪk sup meɪd mi sɪk/', ['thick', 'sick']),
      sentence('The best thing is to sing.', '/ðə bɛst θɪŋ ɪz tə sɪŋ/', ['thing', 'sing']),
      sentence('The cat had a mouse in its mouth.', '/ðə kæt hæd ə maʊs ɪn ɪts maʊθ/', ['mouse', 'mouth']),
    ],
  },
  {
    id: 'west-vest', group: 'consonant', sounds: ['w', 'v'],
    hint: '/w/ is made with round lips only. For /v/ your top teeth touch your bottom lip.',
    pairs: [
      pair('west', '/wɛst/', 'vest', '/vɛst/'),
      pair('wine', '/waɪn/', 'vine', '/vaɪn/'),
      pair('wail', '/weɪl/', 'veil', '/veɪl/'),
      pair('worse', '/wɝs/', 'verse', '/vɝs/'),
    ],
    sentences: [
      sentence('I bought this vest in the west.', '/aɪ bɔt ðɪs vɛst ɪn ðə wɛst/', ['vest', 'west']),
      sentence('Wine comes from a vine.', '/waɪn kʌmz frəm ə vaɪn/', ['wine', 'vine']),
      sentence('She began to wail behind her veil.', '/ʃi bɪˈɡæn tə weɪl bɪˈhaɪnd hɚ veɪl/', ['wail', 'veil']),
      sentence('This verse is worse than the last one.', '/ðɪs vɝs ɪz wɝs ðæn ðə læst wʌn/', ['verse', 'worse']),
    ],
  },
  {
    id: 'berry-very', group: 'consonant', sounds: ['b', 'v'],
    hint: '/b/ uses both lips. /v/ uses your top teeth on your bottom lip, and you can hold it.',
    pairs: [
      pair('berry', '/bɛri/', 'very', '/vɛri/'),
      pair('bolt', '/boʊlt/', 'volt', '/voʊlt/'),
      pair('boat', '/boʊt/', 'vote', '/voʊt/'),
      pair('bet', '/bɛt/', 'vet', '/vɛt/'),
    ],
    sentences: [
      sentence('This berry is very sweet.', '/ðɪs bɛri ɪz vɛri swit/', ['berry', 'very']),
      sentence('I need a bolt and a nine-volt battery.', '/aɪ nid ə boʊlt ænd ə naɪn voʊlt ˈbætəri/', ['bolt', 'volt']),
      sentence('Vote for the best boat.', '/voʊt fɔr ðə bɛst boʊt/', ['vote', 'boat']),
      sentence('I bet the vet can help.', '/aɪ bɛt ðə vɛt kæn hɛlp/', ['bet', 'vet']),
    ],
  },
  {
    id: 'light-right', group: 'consonant', sounds: ['l', 'r'],
    hint: 'For /l/ your tongue tip touches behind your top teeth. For /r/ it touches nothing.',
    pairs: [
      pair('light', '/laɪt/', 'right', '/raɪt/'),
      pair('long', '/lɔŋ/', 'wrong', '/rɔŋ/'),
      pair('glass', '/ɡlæs/', 'grass', '/ɡræs/'),
      pair('play', '/pleɪ/', 'pray', '/preɪ/'),
    ],
    sentences: [
      sentence('Turn right at the light.', '/tɝn raɪt æt ðə laɪt/', ['right', 'light']),
      sentence('The long way is the wrong way.', '/ðə lɔŋ weɪ ɪz ðə rɔŋ weɪ/', ['long', 'wrong']),
      sentence('The glass is on the grass.', '/ðə ɡlæs ɪz ɑn ðə ɡræs/', ['glass', 'grass']),
      sentence('They pray before they play.', '/ðeɪ preɪ bɪˈfɔr ðeɪ pleɪ/', ['pray', 'play']),
    ],
  },
  {
    id: 'wish-witch', group: 'consonant', sounds: ['ʃ', 'tʃ'],
    hint: '/ʃ/ is a smooth "shh" you can hold. /tʃ/ starts with a stop, like "t" + "sh".',
    // share/chair, shoes/choose and shop/chop were tried too: the speech model often mixes them up
    pairs: [
      pair('wish', '/wɪʃ/', 'witch', '/wɪtʃ/'),
      pair('cash', '/kæʃ/', 'catch', '/kætʃ/'),
      pair('shin', '/ʃɪn/', 'chin', '/tʃɪn/'),
      pair('wash', '/wɑʃ/', 'watch', '/wɑtʃ/'),
    ],
    sentences: [
      sentence('The witch made a wish.', '/ðə wɪtʃ meɪd ə wɪʃ/', ['witch', 'wish']),
      sentence('The catch is, they only take cash.', '/ðə kætʃ ɪz ðeɪ ˈoʊnli teɪk kæʃ/', ['catch', 'cash']),
      sentence('He hurt his shin and his chin.', '/hi hɝt hɪz ʃɪn ænd hɪz tʃɪn/', ['shin', 'chin']),
      sentence('Watch me wash the car.', '/wɑtʃ mi wɑʃ ðə kɑr/', ['watch', 'wash']),
    ],
  },
  {
    id: 'sell-shell', group: 'consonant', sounds: ['s', 'ʃ'],
    hint: '/s/ is a thin hiss with spread lips. /ʃ/ is "shh" with round lips and the tongue further back.',
    pairs: [
      pair('sell', '/sɛl/', 'shell', '/ʃɛl/'),
      pair('save', '/seɪv/', 'shave', '/ʃeɪv/'),
      pair('sort', '/sɔrt/', 'short', '/ʃɔrt/'),
      pair('same', '/seɪm/', 'shame', '/ʃeɪm/'),
    ],
    sentences: [
      sentence('I want to sell this shell.', '/aɪ wɑnt tə sɛl ðɪs ʃɛl/', ['sell', 'shell']),
      sentence('Save water when you shave.', '/seɪv ˈwɔtɚ wɛn ju ʃeɪv/', ['save', 'shave']),
      sentence('Sort the short ones.', '/sɔrt ðə ʃɔrt wʌnz/', ['sort', 'short']),
      sentence('It\'s a shame they look the same.', '/ɪts ə ʃeɪm ðeɪ lʊk ðə seɪm/', ['shame', 'same']),
    ],
  },
];

// Fills in ids (the word, lower case), each word's sound, the flat word list and a title.
export const LESSONS = RAW_LESSONS.map((l) => {
  const pairs = l.pairs.map((p) => p.map((w, i) => ({ id: w.text.toLowerCase(), text: w.text, ipa: w.ipa, sound: l.sounds[i] })));
  return { ...l, pairs, words: pairs.flat(), title: `${pairs[0][0].text} vs ${pairs[0][1].text}` };
});

// Old lesson links that now live inside another lesson: [lesson, item to open].
export const ALIASES = { 'sad-said': ['bad-bed', 'sad'] };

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
  { sym: 'ʌ', word: 'cup', x: 0.72, y: 0.62 },
  { sym: 'u', word: 'pool', x: 0.95, y: 0.02 },
  { sym: 'ʊ', word: 'pull', x: 0.8, y: 0.18 },
  { sym: 'oʊ', word: 'go', x: 0.93, y: 0.38 },
  { sym: 'ɔ', word: 'thought', x: 0.93, y: 0.62 },
  { sym: 'ɑ', word: 'hot', x: 0.9, y: 0.92 },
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

// The pair a word belongs to, and the other word in it.
export function pairOf(lesson, wordId) { return lesson.pairs.find((p) => p.some((w) => w.id === wordId)); }
export function contrastOf(lesson, wordId) { return pairOf(lesson, wordId).find((w) => w.id !== wordId); }

export function lessonsForSound(sym) { return LESSONS.filter((l) => l.sounds.includes(sym)); }

// Mistakes in the lists above, e.g. a word used twice (they share one recording),
// a sentence that doesn't contain its key words, or a pair without a sentence.
// Empty when all is well.
export function contentProblems() {
  const problems = [];
  const seen = new Map();
  for (const it of allItems()) {
    if (seen.has(it.id)) problems.push(`"${it.id}" is in both ${seen.get(it.id)} and ${it.lesson.id}`);
    seen.set(it.id, it.lesson.id);
  }
  for (const l of LESSONS) {
    for (const s of l.sentences) {
      const p = pairOf(l, s.keys[0]);
      if (!p || s.keys.length !== 2 || !s.keys.every((k) => p.some((w) => w.id === k))) problems.push(`${s.id}: keys must be the two words of one pair`);
      for (const k of s.keys) {
        const w = l.words.find((x) => x.id === k);
        if (w && !new RegExp(`\\b${w.text}\\b`, 'i').test(s.text)) problems.push(`${s.id}: "${w.text}" isn't in the sentence`);
      }
    }
    for (const p of l.pairs) {
      if (!l.sentences.some((s) => p.some((w) => w.id === s.keys[0]))) problems.push(`${l.id}: no sentence for ${p[0].text}/${p[1].text}`);
    }
  }
  return problems;
}
if (contentProblems().length) console.error('Lesson content problems:', contentProblems());
