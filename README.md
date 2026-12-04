# Pronunciation Lab

A practice site for every sound of American English, each paired with a sound learners mix it up with:
vowel pairs (sheep/ship, bad/bed, wet/wait, cap/cup, lock/luck, pool/pull, cool/cull, caught/coat, work/walk,
tie/toy, shout/shot, and support/sport for the schwa) and consonant pairs (there/dare, thin/tin, think/sink,
west/vest, berry/very, light/right, wish/witch, sell/shell, pig/big, cold/gold, fast/past, fussy/fuzzy,
seizure/Caesar, jet/yet, hair/air, gum/gun, kin/king). Each lesson has a few word pairs, each with a short
sentence that uses both words close together ("My dad is dead.").
Students listen to the teacher, record themselves, and get:

- a **match %**
- a **"sounded like"** verdict for the key word(s): was it closer to *bad* or to *bed*?
- an **overlay** of their loudness curve on the teacher's, with the timing lined up automatically

Students never have to time anything. Recording starts on a tap and stops by itself when they finish.
Their timing is stretched to line up with the teacher's (dynamic time warping), so speed and pauses don't matter.

Everything runs in the student's browser. Recordings never leave the device, and nothing is saved.

## Updating the teacher recordings

Every word and sentence plays the teacher's recording `audio/<id>.wav` if there is one, and otherwise a
computer voice from `audio/computer/<id>.wav`. So recordings can be added a lesson or two at a time.

1. Open the site and go to **Teacher studio** (link at the bottom of every page).
   Recordings already on the site count as done, so it shows only what still needs recording
   (a new or reworded sentence, say). Each take remembers its text, so a take of an older wording
   is flagged instead of counted.
2. Record what's missing, a lesson or two at a time if you like. Takes are trimmed and levelled automatically.
3. Optional: tick **Use my recordings on this device**, then open a lesson to try it as a student.
   **Check my recordings** confirms the word checker can tell the two words of each pair apart, and lets you
   listen to where it found the key words inside each sentence.
4. **Download recordings (.zip)**: just what was recorded on that device and isn't on the site yet.
   Unzip it into `audio/`, replacing files with the same name.
5. After `npm install`:
   - `node tools/gen-tts.mjs placeholders` removes the computer-voice files you have now replaced
     (and makes any that are missing, or remakes any whose text changed: it notes each file's text in
     `audio/computer/texts.json`).
   - `node tools/keytimes.mjs` measures where the key words sit in each recorded sentence and writes
     `audio/keys.json` (dropping sentences that are no longer recorded). Without it the site still works, but it places the key words less precisely
     and ignores an outdated `keys.json`.
     It takes about a minute per sentence; `--only=s-bet-vet,s-noon-none` redoes just those sentences.
     Its first guess at where each key word sits can now and then be too far off for the search to recover
     (a key word with a much lower "fit" than the rest in its output, sitting on a neighbouring word).
     Then give rough times in seconds: `--only=s-found-fond --at=s-found-fond:0.3-0.75,0.95-1.4`.
6. In `js/content.js` increase `audioVersion` by 1, so browsers fetch the new files.
7. Commit and push. GitHub Pages republishes in a minute or two.

## Adding a lesson

Add an entry to `RAW_LESSONS` in `js/content.js`:

- `sounds`: the two sounds, e.g. `['θ', 't']`, with mouth tips for each in `SOUNDS`. A side that has no sound
  there (hair/air, support/sport) gets its own entry too, such as `'no-h'`, with an `ipa` label ("no /h/").
- `pairs`: word pairs made with `pair('three', '/θri/', 'tree', '/tri/')`. The first word of every pair
  has the first sound. Every word appears only once across all lessons (its id is the word in lower case).
- `sentences`: one for every pair, made with `sentence(text, ipa, [key1, key2])`. The two keys are the two
  words of the pair, in the order they are spoken, and both must appear in the text. List them in pair order.
  Keep the two words close, at most two words apart, so students hear the contrast side by side.

The browser console (and `tools/eval.mjs`) reports content mistakes such as a repeated word, a key
missing from its sentence or a pair without a sentence. Then run `node tools/gen-tts.mjs placeholders` for the computer voices, and record
the real audio in the Teacher studio whenever you like.
If you reword a sentence the teacher has already recorded, remove its `audio/<id>.wav` (and run
`placeholders` again) until it is recorded anew.

## How the scoring works

| File | What it does |
| --- | --- |
| `js/dsp.js` | Speech detection, MFCC features, voice-length warping, DTW alignment, live "has the speaker finished?" gate |
| `js/asr.js` | Asks a small speech model (Whisper tiny, ~40 MB, cached after the first visit) how likely each word of the pair is |
| `js/engine.js` | Combines both into the match %, judging students relative to how the model hears the teacher's own two words |

The match % is 60% sound verdict (which word of the pair it heard), 25% clarity and 15% overlay shape for words. For sentences it is 55%, 20% and 25%.
Sentence key words are cut out of the student's recording at the spot that lines up with the teacher's, then checked one by one.
Where the key words sit in the teacher's own sentences comes from `audio/keys.json` (see above).

Stray noises before and after speech are ignored: the mic settling, clicks, breaths.
A separate stretch at either end is dropped when it is far quieter than the speech or has no voice pitch.
This applies to student recordings and to the Teacher studio's trimming.

`sw.js` makes the page cross-origin isolated, so the model can use several CPU cores (about 2.5x faster).
GitHub Pages can't send those headers itself.

## Testing

```bash
npm install
node tools/gen-tts.mjs testset /tmp/pl-tts      # synthetic voices via macOS `say`
node tools/eval.mjs /tmp/pl-tts --noisy         # verdict accuracy and match % spread
node tools/eval.mjs /tmp/pl-tts --noisy --teacher=audio   # same, against what the site plays (teacher, else computer voice)
node tools/eval.mjs /tmp/pl-tts --noisy --lessons=thin-tin,west-vest --voices=Fred,Kathy
```

Word pairs were picked with these tools: pairs the model can't reliably tell apart were swapped out
(three/tree, since it hears "tree" as the number 3; they/day; hot/hut; share/chair; man/men; fool/full).
`eval.mjs` also prints, for every pair, how far apart the model hears the teacher's two words
(below 1 it is marked WEAK) and how often each pair's verdict was right.

Across all 29 lessons (216 words, 108 sentences), all recorded by the teacher, with 6 synthetic "student"
voices and added room noise, the word verdict was right about 82% of the time and confidently wrong about 9%.
Sentence key words were right about 72% and wrong about 15%. (For the first 15 lessons with the computer voice as
the only reference, it was 83%/8% and 77%/13%: synthetic students sound more like a synthetic teacher.)
The weakest spots are the b/v pairs, pool/pull, suit/soot, curl/girl, fan/fang, four/pour and price/prize (about
half right), and the sentences for breathe/breed, robber/rubber, loathe/load, body/buddy, curl/girl, hair/air
(the model often misses a soft /h/ inside a sentence), hill/ill, price/prize and fan/fang.
In four of the teacher's sentences the model barely hears the two key words apart where keys.json places them
(bent/vent, shin/chin, den/then, dune/done), so those are worth recording again.
The 14 lessons added later so that every sound has one (caught/coat through kin/king) were picked by scoring
candidate word pairs and sentences with the same 6 voices, with the computer voice as the teacher, and keeping the
best. With the teacher's recordings they score about the same as the first 15 (words 84%/8%, sentence key words
73%/13%).
The students here are computer voices; how real students fare hasn't been measured.
This is a practice aid, not an exam.

`node tools/gen-tts.mjs placeholders` makes the stand-in computer-voice audio for every item without a teacher recording.
