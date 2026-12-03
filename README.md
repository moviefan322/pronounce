# Pronunciation Lab

A practice site for hard-to-hear English vowel pairs (bad/bed, sad/said, pool/pull, cool/cull).
Students listen to the teacher, record themselves, and get:

- a **match %**
- a **"sounded like"** verdict for the key word(s): was it closer to *bad* or to *bed*?
- an **overlay** of their loudness curve on the teacher's, with the timing lined up automatically

Students never have to time anything. Recording starts on a tap and stops by itself when they finish.
Their timing is stretched to line up with the teacher's (dynamic time warping), so speed and pauses don't matter.

Everything runs in the student's browser. Recordings never leave the device, and nothing is saved.

## Updating the teacher recordings

1. Open the site and go to **Teacher studio** (link at the bottom of every page).
2. Record every word and sentence. Takes are trimmed and levelled automatically.
3. Optional: tick **Use my recordings on this device**, then open a lesson to try it as a student.
   **Check this pair** confirms the word checker can tell your two words apart, and lets you
   listen to where it found the key words inside each sentence.
4. **Download recordings (.zip)**. Unzip it and replace the files in `audio/`.
5. Run `node tools/keytimes.mjs` (after `npm install`). It measures where the key words sit in each
   sentence and writes `audio/keys.json`. Without it the site still works, but it places the key
   words less precisely and ignores an outdated `keys.json`.
6. In `js/content.js` set `placeholderAudio: false` and increase `audioVersion` by 1.
7. Commit and push. GitHub Pages republishes in a minute or two.

## Adding a lesson

Add an entry to `LESSONS` in `js/content.js` (two words, sentences that contain both words,
mouth tips in `SOUNDS`), then record its audio in the Teacher studio.

## How the scoring works

| File | What it does |
| --- | --- |
| `js/dsp.js` | Speech detection, MFCC features, voice-length warping, DTW alignment, live "has the speaker finished?" gate |
| `js/asr.js` | Asks a small speech model (Whisper tiny, ~40 MB, cached after the first visit) how likely each word of the pair is |
| `js/engine.js` | Combines both into the match %, judging students relative to how the model hears the teacher's own two words |

The match % is 60% vowel verdict, 25% clarity and 15% overlay shape for words. For sentences it is 55%, 20% and 25%.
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
node tools/eval.mjs /tmp/pl-tts --noisy --teacher=audio   # same, against the real teacher recordings
```

With 13 synthetic "student" voices and added room noise, the word verdict was right about 80% of the time
and confidently wrong about 14%. Sentence key words were right about 71% of the time, confidently wrong about 9%,
and "in between" the rest.

Against the real teacher recordings (`--teacher=audio`), the same synthetic students got the word verdict right
73% of the time and confidently wrong 12.5%. Sentence key words were right 72% and wrong 9%.
The students here are computer voices; how real students fare hasn't been measured.
This is a practice aid, not an exam.

`node tools/gen-tts.mjs placeholders` regenerates the stand-in computer-voice audio.
