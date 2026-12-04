// Everything students see: sounds, lessons, words and sentences.
// A lesson practises one contrast between two sounds, with several example
// pairs (two words that differ only in those sounds) and, for every pair, a short
// sentence that uses both of its words close together. Each word and sentence has a recording, named after
// its id: audio/<id>.wav is the teacher's, audio/computer/<id>.wav a computer
// voice that stands in until the teacher has recorded it.

export const SITE = {
  title: 'Pronunciation Lab',
  accent: 'American English',
  // bump this whenever files in audio/ change, so browsers fetch the new ones
  audioVersion: 9,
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
  'ɔ': { label: 'aw', example: 'caught', tip: 'Jaw open, lips a little round: "aw". It holds still and doesn\'t glide. (Many Americans say it like the /ɑ/ in "hot".)' },
  'oʊ': { label: 'long o', example: 'coat', tip: 'Start with round lips and round them more as you go: "oh-oo". It glides.' },
  'aɪ': { label: 'long i', example: 'tie', tip: 'Start with your jaw open at "ah" and glide up to "ee". Your lips stay unrounded.' },
  'ɔɪ': { label: 'oy', example: 'toy', tip: 'Start with round lips at "aw" and glide up to "ee", unrounding your lips as you go.' },
  'aʊ': { label: 'ow', example: 'shout', tip: 'Start at "ah" with your jaw open and glide to "oo", rounding your lips at the end.' },
  'ɝ': { label: 'er', example: 'work', tip: 'Pull your tongue back and up as for /r/ and hold it through the whole vowel. Jaw only half open.' },
  'ə': { label: 'schwa', example: 'support', tip: 'A very short, weak "uh" with a relaxed mouth. Say it, but don\'t stress it.' },
  'no-ə': { label: 'no vowel', ipa: 'no vowel', example: 'sport', tip: 'Go straight from the first consonant to the next one ("sp", "tr", "pr"), with no vowel between them.' },
  'p': { label: 'p', example: 'pig', tip: 'Close your lips, then pop them open with a puff of air and no voice. Hold your hand in front of your mouth to feel the puff.' },
  'k': { label: 'k', example: 'cold', tip: 'Lift the back of your tongue to block the air, then let it go with a puff of air and no voice.' },
  'g': { label: 'g', example: 'gold', tip: 'The same place as /k/, the back of your tongue, but with your voice on and no puff of air.' },
  'z': { label: 'z', example: 'fuzzy', tip: 'The same tongue position as /s/, with your voice on: a buzz you can feel in your throat. At the end of a word, the vowel before /z/ is a little longer.' },
  'ʒ': { label: 'zh', example: 'seizure', tip: 'Like "sh", but with your voice on: lips round, tongue pulled back, and a buzz. As in "vision" and "usually".' },
  'h': { label: 'h', example: 'heat', tip: 'A breath of air through an open mouth just before the vowel, like fogging a mirror. No scraping in your throat.' },
  'no-h': { label: 'no h', ipa: 'no /h/', example: 'eat', tip: 'Start right on the vowel, with no breath before it.' },
  'dʒ': { label: 'j', example: 'jet', tip: 'Touch the ridge behind your top teeth with your tongue, then let go with a buzz: "d" and "zh" as one sound.' },
  'j': { label: 'y', example: 'yet', tip: 'Raise your tongue toward the roof of your mouth without touching it: a quick "ee" that slides into the vowel.' },
  'm': { label: 'm', example: 'gum', tip: 'Close your lips and hum. At the end of a word, keep them closed until the sound stops.' },
  'n': { label: 'n', example: 'gun', tip: 'Lips open, tongue tip on the ridge behind your top teeth, and hum through your nose.' },
  'ŋ': { label: 'ng', example: 'king', tip: 'Lift the back of your tongue as for /g/ and hum through your nose. Keep the tip down, and don\'t add a /g/ after it.' },
  'f': { label: 'f', example: 'fast', tip: 'Top teeth lightly on your bottom lip, and blow. No voice, and your lips never close.' },
};

// How a sound is written on the page: /h/, or "no /h/" for the side of a lesson that has no sound there.
export const ipaOf = (sym) => SOUNDS[sym]?.ipa || `/${sym}/`;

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
      sentence('Sheep on a ship!', '/ʃip ɑn ə ʃɪp/', ['sheep', 'ship']),
      sentence('Don\'t leave. Live here.', '/doʊnt liv lɪv hɪr/', ['leave', 'live']),
      sentence('Please sit in this seat.', '/pliz sɪt ɪn ðɪs sit/', ['sit', 'seat']),
      sentence('Feel your lungs fill.', '/fil jɚ lʌŋz fɪl/', ['feel', 'fill']),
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
      sentence('My dad is dead.', '/maɪ dæd ɪz dɛd/', ['dad', 'dead']),
      sentence('She had her head down.', '/ʃi hæd hɚ hɛd daʊn/', ['had', 'head']),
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
      sentence('Test the taste.', '/tɛst ðə teɪst/', ['test', 'taste']),
      sentence('If I fell, I\'d fail.', '/ɪf aɪ fɛl aɪd feɪl/', ['fell', 'fail']),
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
      sentence('This cup has a cap.', '/ðɪs kʌp hæz ə kæp/', ['cup', 'cap']),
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
      sentence('Rest your body, buddy.', '/rɛst jɚ ˈbɑdi ˈbʌdi/', ['body', 'buddy']),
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
      sentence('Pull your pool toy out.', '/pʊl jɚ pul tɔɪ aʊt/', ['pull', 'pool']),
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
  {
    id: 'caught-coat', group: 'vowel', sounds: ['ɔ', 'oʊ'],
    hint: '/ɔ/ holds still with an open jaw: "aw". /oʊ/ glides, and your lips round more as you go: "oh-oo".',
    pairs: [
      pair('caught', '/kɔt/', 'coat', '/koʊt/'),
      pair('cost', '/kɔst/', 'coast', '/koʊst/'),
      pair('lawn', '/lɔn/', 'loan', '/loʊn/'),
      pair('hall', '/hɔl/', 'hole', '/hoʊl/'),
    ],
    sentences: [
      sentence('I caught my coat on a nail.', '/aɪ kɔt maɪ koʊt ɑn ə neɪl/', ['caught', 'coat']),
      sentence('A trip to the coast can cost a lot.', '/ə trɪp tə ðə koʊst kən kɔst ə lɑt/', ['coast', 'cost']),
      sentence('I need a loan for the lawn.', '/aɪ nid ə loʊn fɚ ðə lɔn/', ['loan', 'lawn']),
      sentence('There\'s a hole in the hall.', '/ðɛrz ə hoʊl ɪn ðə hɔl/', ['hole', 'hall']),
    ],
  },
  {
    id: 'work-walk', group: 'vowel', sounds: ['ɝ', 'ɔ'],
    hint: 'For /ɝ/ ("er") your tongue pulls back like /r/ from the start of the vowel. For /ɔ/ your jaw opens first ("aw"), and any r comes after it.',
    pairs: [
      pair('work', '/wɝk/', 'walk', '/wɔk/'),
      pair('turn', '/tɝn/', 'torn', '/tɔrn/'),
      pair('burn', '/bɝn/', 'born', '/bɔrn/'),
      pair('firm', '/fɝm/', 'form', '/fɔrm/'),
    ],
    sentences: [
      sentence('I walk to work.', '/aɪ wɔk tə wɝk/', ['walk', 'work']),
      sentence('Turn the torn page.', '/tɝn ðə tɔrn peɪdʒ/', ['turn', 'torn']),
      sentence('He was born with a burn.', '/hi wəz bɔrn wɪð ə bɝn/', ['born', 'burn']),
      sentence('The firm sent a form.', '/ðə fɝm sɛnt ə fɔrm/', ['firm', 'form']),
    ],
  },
  {
    // Schwa has almost no minimal pairs of its own, so this lesson is about keeping it versus
    // dropping it (or adding a vowel to a cluster that has none).
    id: 'support-sport', group: 'vowel', sounds: ['ə', 'no-ə'],
    hint: '"support" has a short, weak /ə/ between the s and the p. In "sport" the two go straight together. Don\'t add a vowel to "sport", and don\'t drop it from "support".',
    pairs: [
      pair('support', '/səˈpɔrt/', 'sport', '/spɔrt/'),
      pair('terrain', '/təˈreɪn/', 'train', '/treɪn/'),
      pair('parade', '/pəˈreɪd/', 'prayed', '/preɪd/'),
      pair('polite', '/pəˈlaɪt/', 'plight', '/plaɪt/'),
    ],
    sentences: [
      sentence('Support the sport.', '/səˈpɔrt ðə spɔrt/', ['support', 'sport']),
      sentence('A train on this terrain.', '/ə treɪn ɑn ðɪs təˈreɪn/', ['train', 'terrain']),
      sentence('They prayed at the parade.', '/ðeɪ preɪd æt ðə pəˈreɪd/', ['prayed', 'parade']),
      sentence('Be polite about their plight.', '/bi pəˈlaɪt əˈbaʊt ðɛr plaɪt/', ['polite', 'plight']),
    ],
  },
  {
    id: 'tie-toy', group: 'vowel', sounds: ['aɪ', 'ɔɪ'],
    hint: 'Both glide up to "ee". /aɪ/ starts open, at "ah". /ɔɪ/ starts with round lips, at "aw".',
    pairs: [
      pair('tie', '/taɪ/', 'toy', '/tɔɪ/'),
      pair('buy', '/baɪ/', 'boy', '/bɔɪ/'),
      pair('pint', '/paɪnt/', 'point', '/pɔɪnt/'),
      pair('file', '/faɪl/', 'foil', '/fɔɪl/'),
    ],
    sentences: [
      sentence('Tie up the toy.', '/taɪ ʌp ðə tɔɪ/', ['tie', 'toy']),
      sentence('Buy the boy a book.', '/baɪ ðə bɔɪ ə bʊk/', ['buy', 'boy']),
      sentence('Point to the pint.', '/pɔɪnt tə ðə paɪnt/', ['point', 'pint']),
      sentence('Wrap the file in foil.', '/ræp ðə faɪl ɪn fɔɪl/', ['file', 'foil']),
    ],
  },
  {
    id: 'shout-shot', group: 'vowel', sounds: ['aʊ', 'ɑ'],
    hint: '/aʊ/ glides from "ah" to "oo", and your lips round at the end. /ɑ/ stays open: just "ah".',
    // now/no, town/tone and couch/coach (/aʊ/ vs /oʊ/) were tried too: the speech model mixed them up more often
    pairs: [
      pair('shout', '/ʃaʊt/', 'shot', '/ʃɑt/'),
      pair('found', '/faʊnd/', 'fond', '/fɑnd/'),
      pair('doubt', '/daʊt/', 'dot', '/dɑt/'),
      pair('spout', '/spaʊt/', 'spot', '/spɑt/'),
    ],
    sentences: [
      sentence('Shout "Nice shot!"', '/ʃaʊt naɪs ʃɑt/', ['shout', 'shot']),
      sentence('She found her fond old friend.', '/ʃi faʊnd hɚ fɑnd oʊld frɛnd/', ['found', 'fond']),
      sentence('I doubt that dot is real.', '/aɪ daʊt ðæt dɑt ɪz ril/', ['doubt', 'dot']),
      sentence('Spot the spout.', '/spɑt ðə spaʊt/', ['spot', 'spout']),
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
      sentence('Go there if you dare.', '/ɡoʊ ðɛr ɪf ju dɛr/', ['there', 'dare']),
      sentence('We sat in the den, then left.', '/wi sæt ɪn ðə dɛn ðɛn lɛft/', ['den', 'then']),
      sentence('Can this breed breathe well?', '/kæn ðɪs brid brið wɛl/', ['breed', 'breathe']),
      sentence('I loathe that load.', '/aɪ loʊð ðæt loʊd/', ['loathe', 'load']),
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
      sentence('Sick? Have some thick soup.', '/sɪk hæv səm θɪk sup/', ['sick', 'thick']),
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
      sentence('This vine makes wine.', '/ðɪs vaɪn meɪks waɪn/', ['vine', 'wine']),
      sentence('She began to wail behind her veil.', '/ʃi bɪˈɡæn tə weɪl bɪˈhaɪnd hɚ veɪl/', ['wail', 'veil']),
      sentence('This verse is worse than the last one.', '/ðɪs vɝs ɪz wɝs ðæn ðə læst wʌn/', ['verse', 'worse']),
    ],
  },
  {
    id: 'berry-very', group: 'consonant', sounds: ['b', 'v'],
    hint: '/b/ uses both lips. /v/ uses your top teeth on your bottom lip, and you can hold it.',
    pairs: [
      pair('berry', '/bɛri/', 'very', '/vɛri/'),
      pair('bent', '/bɛnt/', 'vent', '/vɛnt/'),
      pair('boat', '/boʊt/', 'vote', '/voʊt/'),
      pair('bet', '/bɛt/', 'vet', '/vɛt/'),
    ],
    sentences: [
      sentence('This berry is very sweet.', '/ðɪs bɛri ɪz vɛri swit/', ['berry', 'very']),
      sentence('Fix the bent vent.', '/fɪks ðə bɛnt vɛnt/', ['bent', 'vent']),
      sentence('Vote for this boat.', '/voʊt fɔr ðɪs boʊt/', ['vote', 'boat']),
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
      sentence('It\'s long and wrong.', '/ɪts lɔŋ ænd rɔŋ/', ['long', 'wrong']),
      sentence('Don\'t leave glass on grass.', '/doʊnt liv ɡlæs ɑn ɡræs/', ['glass', 'grass']),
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
      sentence('Catch the cash!', '/kætʃ ðə kæʃ/', ['catch', 'cash']),
      sentence('My chin and shin hurt.', '/maɪ tʃɪn ænd ʃɪn hɝt/', ['chin', 'shin']),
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
      sentence('Save time, shave fast.', '/seɪv taɪm ʃeɪv fæst/', ['save', 'shave']),
      sentence('Sort the short ones.', '/sɔrt ðə ʃɔrt wʌnz/', ['sort', 'short']),
      sentence('It\'s a shame it\'s the same.', '/ɪts ə ʃeɪm ɪts ðə seɪm/', ['shame', 'same']),
    ],
  },
  {
    id: 'pig-big', group: 'consonant', sounds: ['p', 'b'],
    hint: '/p/ comes with a puff of air and no voice. /b/ has your voice on from the start. Hold your hand in front of your mouth: you feel the puff only for /p/.',
    // peach/beach and pear/bear were tried too: the speech model mixed them up more often
    pairs: [
      pair('pig', '/pɪɡ/', 'big', '/bɪɡ/'),
      pair('pat', '/pæt/', 'bat', '/bæt/'),
      pair('path', '/pæθ/', 'bath', '/bæθ/'),
    ],
    sentences: [
      sentence('The pig got big.', '/ðə pɪɡ ɡɑt bɪɡ/', ['pig', 'big']),
      sentence('Pat the bat.', '/pæt ðə bæt/', ['pat', 'bat']),
      sentence('Take the path to the bath.', '/teɪk ðə pæθ tə ðə bæθ/', ['path', 'bath']),
    ],
  },
  {
    id: 'cold-gold', group: 'consonant', sounds: ['k', 'g'],
    hint: '/k/ comes with a puff of air and no voice. /g/ is made in the same place, with your voice on and no puff.',
    // clue/glue, crow/grow and coal/goal were tried too: the speech model mixed them up more often
    pairs: [
      pair('cold', '/koʊld/', 'gold', '/ɡoʊld/'),
      pair('card', '/kɑrd/', 'guard', '/ɡɑrd/'),
      pair('curl', '/kɝl/', 'girl', '/ɡɝl/'),
    ],
    sentences: [
      sentence('Gold feels cold.', '/ɡoʊld filz koʊld/', ['gold', 'cold']),
      sentence('The guard has a card.', '/ðə ɡɑrd hæz ə kɑrd/', ['guard', 'card']),
      sentence('A girl with a curl.', '/ə ɡɝl wɪð ə kɝl/', ['girl', 'curl']),
    ],
  },
  {
    id: 'fast-past', group: 'consonant', sounds: ['f', 'p'],
    hint: 'For /f/ your top teeth touch your bottom lip and the air keeps flowing. For /p/ both lips close, then pop open.',
    // wife/wipe, fair/pair and leaf/leap were tried too: the speech model mixed them up more often
    pairs: [
      pair('fast', '/fæst/', 'past', '/pæst/'),
      pair('fork', '/fɔrk/', 'pork', '/pɔrk/'),
      pair('four', '/fɔr/', 'pour', '/pɔr/'),
    ],
    sentences: [
      sentence('Go past it fast.', '/ɡoʊ pæst ɪt fæst/', ['past', 'fast']),
      sentence('Pork? Use a fork.', '/pɔrk juz ə fɔrk/', ['pork', 'fork']),
      sentence('Pour it four times.', '/pɔr ɪt fɔr taɪmz/', ['pour', 'four']),
    ],
  },
  {
    id: 'fussy-fuzzy', group: 'consonant', sounds: ['s', 'z'],
    hint: '/s/ is a hiss with no voice. /z/ is the same with your voice on: a buzz. At the end of a word, the vowel before /z/ is longer: "prize" is longer than "price".',
    // rice/rise, peace/peas and loose/lose were tried too: the speech model barely hears /s/ vs /z/
    // at the end of a word, so most pairs here have it at the start or in the middle
    pairs: [
      pair('fussy', '/ˈfʌsi/', 'fuzzy', '/ˈfʌzi/'),
      pair('sip', '/sɪp/', 'zip', '/zɪp/'),
      pair('Sue', '/su/', 'zoo', '/zu/'),
      pair('price', '/praɪs/', 'prize', '/praɪz/'),
    ],
    sentences: [
      sentence('Don\'t be fussy about fuzzy socks.', '/doʊnt bi ˈfʌsi əˈbaʊt ˈfʌzi sɑks/', ['fussy', 'fuzzy']),
      sentence('Sip it, then zip it.', '/sɪp ɪt ðɛn zɪp ɪt/', ['sip', 'zip']),
      sentence('Sue went to the zoo.', '/su wɛnt tə ðə zu/', ['sue', 'zoo']),
      sentence('The prize has a price.', '/ðə praɪz hæz ə praɪs/', ['prize', 'price']),
    ],
  },
  {
    id: 'seizure-caesar', group: 'consonant', sounds: ['ʒ', 'z'],
    hint: 'Both buzz. /ʒ/ is a buzzing "sh", with round lips and the tongue pulled back. /z/ is a buzzing "s", with spread lips.',
    // /ʒ/ has very few minimal pairs; beige/bays and rouge/ruse were tried too, but the speech model mixed them up
    pairs: [
      pair('seizure', '/ˈsiʒɚ/', 'Caesar', '/ˈsizɚ/'),
      pair('composure', '/kəmˈpoʊʒɚ/', 'composer', '/kəmˈpoʊzɚ/'),
    ],
    sentences: [
      sentence('Caesar had a seizure.', '/ˈsizɚ hæd ə ˈsiʒɚ/', ['caesar', 'seizure']),
      sentence('The composer lost his composure.', '/ðə kəmˈpoʊzɚ lɔst hɪz kəmˈpoʊʒɚ/', ['composer', 'composure']),
    ],
  },
  {
    id: 'jet-yet', group: 'consonant', sounds: ['dʒ', 'j'],
    hint: 'For /dʒ/ your tongue touches behind your top teeth, then lets go with a buzz. For /j/ it never touches: it glides like a quick "ee".',
    pairs: [
      pair('jet', '/dʒɛt/', 'yet', '/jɛt/'),
      pair('jam', '/dʒæm/', 'yam', '/jæm/'),
      pair('joke', '/dʒoʊk/', 'yolk', '/joʊk/'),
      pair('major', '/ˈmeɪdʒɚ/', 'mayor', '/ˈmeɪɚ/'),
    ],
    sentences: [
      sentence('Is the jet here yet?', '/ɪz ðə dʒɛt hɪr jɛt/', ['jet', 'yet']),
      sentence('Put jam on the yam.', '/pʊt dʒæm ɑn ðə jæm/', ['jam', 'yam']),
      sentence('The yolk is a joke.', '/ðə joʊk ɪz ə dʒoʊk/', ['yolk', 'joke']),
      sentence('The major met the mayor.', '/ðə ˈmeɪdʒɚ mɛt ðə ˈmeɪɚ/', ['major', 'mayor']),
    ],
  },
  {
    id: 'hair-air', group: 'consonant', sounds: ['h', 'no-h'],
    hint: '/h/ is a breath of air before the vowel, and without it the word changes: "hair" becomes "air". Don\'t drop it, and don\'t add one where there isn\'t one.',
    // The speech model often misses a soft /h/ inside a sentence, so the word checker is least sure in this lesson.
    // heat/eat, harm/arm, hold/old and hate/eight were tried too and did worse.
    pairs: [
      pair('hair', '/hɛr/', 'air', '/ɛr/'),
      pair('heart', '/hɑrt/', 'art', '/ɑrt/'),
      pair('hill', '/hɪl/', 'ill', '/ɪl/'),
    ],
    sentences: [
      sentence('Air dries your hair.', '/ɛr draɪz jɚ hɛr/', ['air', 'hair']),
      sentence('Art from the heart.', '/ɑrt frəm ðə hɑrt/', ['art', 'heart']),
      sentence('I got ill on the hill.', '/aɪ ɡɑt ɪl ɑn ðə hɪl/', ['ill', 'hill']),
    ],
  },
  {
    id: 'gum-gun', group: 'consonant', sounds: ['m', 'n'],
    hint: 'Listen to the end of the word: for /m/ your lips close. For /n/ they stay open and your tongue touches behind your top teeth.',
    pairs: [
      pair('gum', '/ɡʌm/', 'gun', '/ɡʌn/'),
      pair('dime', '/daɪm/', 'dine', '/daɪn/'),
      pair('mice', '/maɪs/', 'nice', '/naɪs/'),
      pair('mail', '/meɪl/', 'nail', '/neɪl/'),
    ],
    sentences: [
      sentence('That\'s gum, not a gun.', '/ðæts ɡʌm nɑt ə ɡʌn/', ['gum', 'gun']),
      sentence('We can dine for a dime.', '/wi kən daɪn fɚ ə daɪm/', ['dine', 'dime']),
      sentence('The mice are nice.', '/ðə maɪs ɑr naɪs/', ['mice', 'nice']),
      sentence('A nail came in the mail.', '/ə neɪl keɪm ɪn ðə meɪl/', ['nail', 'mail']),
    ],
  },
  {
    id: 'kin-king', group: 'consonant', sounds: ['n', 'ŋ'],
    hint: 'For /n/ the tip of your tongue touches behind your top teeth. For /ŋ/ the back of your tongue lifts and the tip stays down. Don\'t add a /g/ after it.',
    // win/wing and gone/gong were tried too: the speech model mixed them up more often
    pairs: [
      pair('kin', '/kɪn/', 'king', '/kɪŋ/'),
      pair('fan', '/fæn/', 'fang', '/fæŋ/'),
      pair('sinner', '/ˈsɪnɚ/', 'singer', '/ˈsɪŋɚ/'),
      pair('ban', '/bæn/', 'bang', '/bæŋ/'),
    ],
    sentences: [
      sentence('The king met his kin.', '/ðə kɪŋ mɛt hɪz kɪn/', ['king', 'kin']),
      sentence('That fang scared the fan.', '/ðæt fæŋ skɛrd ðə fæn/', ['fang', 'fan']),
      sentence('The singer is a sinner.', '/ðə ˈsɪŋɚ ɪz ə ˈsɪnɚ/', ['singer', 'sinner']),
      sentence('Ban the bang.', '/bæn ðə bæŋ/', ['ban', 'bang']),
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
