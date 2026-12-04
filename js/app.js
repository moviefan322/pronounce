import { SITE, LESSONS, SOUNDS, VOWELS, DIPHTHONGS, CONSONANTS, ALIASES, lessonById, lessonsForSound, ipaOf } from './content.js';
import { LessonEngine } from './engine.js';
import { SR, resample } from './dsp.js';
import { decodeWav } from './wav.js';
import { unlock, stopAll, playSequence, loadReference, loadKeyTimes } from './audio.js';
import { Mic, GATE } from './recorder.js';
import { loadAsr, onAsrState } from './asr-client.js';
import { h, ICON, iconButton, matchRing, drawOverlay } from './ui.js';
import { renderTeacher } from './teacher.js';

const app = document.getElementById('app');
const mic = new Mic();
let leave = [];

// ------------------------------------------------------------ word checker status

const chip = document.getElementById('model-chip');
onAsrState((s) => {
  if (s.status === 'idle') { chip.hidden = true; return; }
  chip.hidden = false;
  chip.className = `chip ${s.status}`;
  chip.textContent = s.status === 'loading' ? `Loading word checker ${Math.min(99, Math.round(s.progress * 100))}%`
    : s.status === 'ready' ? 'Word checker ready' : 'Word checker unavailable';
});

// ------------------------------------------------------------ lesson data

// Teacher audio and the scoring engine for each lesson, loaded once.
const lessons = new Map();
function lessonData(lesson) {
  let d = lessons.get(lesson.id);
  if (d) return d;
  d = { refs: {}, engine: new LessonEngine(lesson), mine: false, computer: 0 };
  d.ready = (async () => {
    const items = [...lesson.words, ...lesson.sentences];
    const got = await Promise.all(items.map((it) => loadReference(it.id).then((r) => [it.id, r], (err) => { console.warn(err); return [it.id, null]; })));
    for (const [id, r] of got) {
      if (!r) continue;
      d.refs[id] = r;
      if (r.mine) d.mine = true;
      if (r.computer) d.computer++;
      try { d.engine.setTeacherAudio(id, r.x16); } catch (err) { console.warn(err); }
    }
    d.engine.prepare();
    d.engine.useKeyTimes(await loadKeyTimes());
  })();
  d.checker = d.ready
    .then(() => loadAsr())
    .catch((err) => { console.warn('Word checker setup failed:', err); return null; });
  lessons.set(lesson.id, d);
  return d;
}

// ------------------------------------------------------------ routing

function route() {
  stopAll();
  mic.close();
  leave.forEach((f) => f());
  leave = [];
  app.replaceChildren();
  const [page, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const [lessonId, itemId] = ALIASES[arg] || [arg];
  if (page === 'lesson' && lessonById(lessonId)) renderLesson(lessonById(lessonId), itemId);
  else if (page === 'teacher') renderTeacher(app, { mic, forgetLessons: () => lessons.clear(), onLeave: (f) => leave.push(f) });
  else renderHome();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

// ------------------------------------------------------------ home

function renderHome() {
  document.title = SITE.title;
  const soundLink = (sym, word, extra = {}) => {
    const lesson = lessonsForSound(sym)[0];
    const inner = [h('span', { class: 'sym' }, sym), h('span', { class: 'ex' }, word)];
    return lesson
      ? h('a', { class: 'sound on', href: `#/lesson/${lesson.id}`, title: `Practice /${sym}/`, ...extra }, inner)
      : h('span', { class: 'sound', title: 'Coming soon', ...extra }, inner);
  };

  // vowel chart: an IPA-style trapezoid, front on the left, open (low) at the bottom
  const chart = h('div', { class: 'vowel-chart', role: 'group', 'aria-label': 'Vowel chart' });
  chart.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="2,2 98,2 98,98 36,98" class="trap"/><line x1="12.7" y1="34" x2="98" y2="34" class="grid"/><line x1="23.3" y1="66" x2="98" y2="66" class="grid"/><line x1="50" y1="2" x2="67" y2="98" class="grid"/></svg>';
  for (const v of VOWELS) {
    const left = 2 + 34 * v.y;              // the front edge slants
    const xPct = left + v.x * (98 - left);
    const yPct = 2 + v.y * 96;
    chart.append(soundLink(v.sym, v.word, { style: `left:${xPct}%;top:${yPct}%` }));
  }

  app.append(
    h('section', { class: 'hero' },
      h('h1', null, 'Hear the difference. ', h('span', { class: 'accent' }, 'Say the difference.')),
      h('p', null, 'Listen to your teacher, record yourself, and see how close you are. Speak at your own pace: your timing is lined up with your teacher\'s automatically.')),
    h('section', null,
      h('h2', null, 'Practice'),
      [['vowel', 'Vowels'], ['consonant', 'Consonants']].map(([group, label]) => [
        h('h3', { class: 'grid-label' }, label),
        h('div', { class: 'lesson-grid' }, LESSONS.filter((l) => l.group === group).map((l) =>
          h('a', { class: 'lesson-card', href: `#/lesson/${l.id}` },
            h('div', { class: 'lc-words' }, l.pairs[0][0].text, h('span', { class: 'vs' }, 'vs'), l.pairs[0][1].text),
            h('div', { class: 'lc-ipa' }, `${ipaOf(l.sounds[0])} vs ${ipaOf(l.sounds[1])}`),
            h('div', { class: 'lc-hint' }, l.hint),
            h('div', { class: 'lc-more' }, `Also: ${l.pairs.slice(1).map(([a, b]) => `${a.text}/${b.text}`).join(', ')}`))))]),
    ),
    h('section', null,
      h('h2', null, 'The sounds of American English'),
      h('p', { class: 'muted' }, 'Every sound has a practice lesson. Tap one to start.'),
      h('h3', null, 'Vowels'),
      h('div', { class: 'chart-wrap' },
        h('div', { class: 'axis-top' }, h('span', null, 'front'), h('span', null, 'central'), h('span', null, 'back')),
        h('div', { class: 'axis-side' }, h('span', null, 'mouth closed'), h('span', null, 'mouth open')),
        chart),
      h('h3', null, 'Diphthongs'),
      h('div', { class: 'sound-row' }, DIPHTHONGS.map((d) => soundLink(d.sym, d.word))),
      h('h3', null, 'Consonants'),
      CONSONANTS.map((g) => h('div', { class: 'cons-group' },
        h('div', { class: 'cons-label' }, g.group),
        h('div', { class: 'sound-row' }, g.items.map(([sym, word]) => soundLink(sym, word))))),
    ),
  );
}

// ------------------------------------------------------------ lesson

function renderLesson(lesson, startId) {
  const d = lessonData(lesson);
  const [A, B] = lesson.pairs[0];
  document.title = `${lesson.title} · ${SITE.title}`;
  const items = [...lesson.words.map((w) => ({ ...w, kind: 'word' })), ...lesson.sentences.map((s) => ({ ...s, kind: 'sentence' }))];
  const practice = h('div', { class: 'practice' });
  const tabButtons = [];
  const tab = (it) => {
    const b = h('button', { class: 'tab', role: 'tab', type: 'button', onclick: () => select(it) }, it.text);
    tabButtons.push([it, b]);
    return b;
  };
  const select = (it) => {
    stopAll();
    mic.stop();
    for (const [x, b] of tabButtons) b.setAttribute('aria-selected', String(x === it));
    renderPractice(practice, lesson, it, d);
    // work out what scoring this item needs while the student listens and records
    d.checker.then((asr) => asr && d.engine.prime(asr, it.id)).catch((err) => console.warn(err));
  };
  const playPair = (pair) => iconButton('play', '', {
    class: 'btn icon ghost', title: `Hear “${pair[0].text}” then “${pair[1].text}”`, 'aria-label': `Hear ${pair[0].text} then ${pair[1].text}`,
    onclick: async () => { await unlock(); await d.ready; playSequence(pair.map((w) => d.refs[w.id]).filter(Boolean), 0.6); },
  });

  const notice = h('p', { class: 'notice', hidden: true });
  d.ready.then(() => {
    if (d.mine) { notice.hidden = false; notice.className = 'notice mine'; notice.textContent = 'Teacher preview: using the recordings saved on this device.'; }
    else if (d.computer) {
      notice.hidden = false;
      notice.textContent = d.computer === items.length
        ? 'For now the reference voice in this lesson is a computer voice. Your teacher\'s own recordings are coming soon.'
        : 'Some reference recordings in this lesson are a computer voice for now. Your teacher\'s own are coming soon.';
    }
  });

  app.append(
    h('a', { href: '#/', class: 'back' }, '← All sounds'),
    notice,
    h('h1', { class: 'lesson-title' }, A.text, h('span', { class: 'vs' }, 'vs'), B.text),
    h('p', { class: 'lesson-sub' }, `${ipaOf(lesson.sounds[0])} vs ${ipaOf(lesson.sounds[1])} · ${lesson.pairs.length} word pairs`),
    h('div', { class: 'sound-pair' }, lesson.sounds.map((sym) => {
      const w = lesson.words.find((x) => x.sound === sym);
      return h('div', { class: 'sound-card' },
        h('div', { class: 'sc-sym' }, ipaOf(sym)),
        h('div', { class: 'sc-name' }, `${SOUNDS[sym].label} · as in “${w.text}”`),
        h('p', { class: 'sc-tip' }, SOUNDS[sym].tip));
    })),
    h('p', { class: 'hint' }, lesson.hint),
    h('div', { class: 'tabs-wrap' },
      h('div', { class: 'tab-group' },
        h('span', { class: 'tab-label' }, 'Words · tap ▶ to hear the difference'),
        h('div', { class: 'pairs', role: 'tablist' }, lesson.pairs.map((p) => h('div', { class: 'pair' }, playPair(p), p.map((w) => tab(items.find((i) => i.id === w.id))))))),
      h('div', { class: 'tab-group' }, h('span', { class: 'tab-label' }, 'Sentences'), h('div', { class: 'tabs', role: 'tablist' }, items.filter((i) => i.kind === 'sentence').map(tab)))),
    practice,
  );
  select(items.find((i) => i.id === startId) || items[0]);
  loadAsr();   // start fetching the word checker in the background
}

function micErrorText(err) {
  const name = err && err.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'The microphone is blocked. Allow microphone access for this site (look for the icon in the address bar), then try again.';
  if (name === 'NotFoundError') return 'No microphone was found on this device.';
  if (String(err && err.message) === 'no-mic-api') return 'This browser can\'t record audio. Try Chrome, Safari, Edge or Firefox.';
  return 'Couldn\'t start the microphone. Try again.';
}

const GRADES = [[85, 'Excellent!'], [70, 'Good job'], [50, 'Getting there'], [0, 'Keep practicing']];

function renderPractice(box, lesson, item, d) {
  box.replaceChildren();
  const isWord = item.kind === 'word';
  const status = h('p', { class: 'rec-status', 'aria-live': 'polite' },
    isWord ? `Tap the microphone, then say “${item.text}” whenever you're ready.` : 'Tap the microphone, then read the sentence at your own pace.');
  const fill = h('div', { class: 'meter-fill' });
  const meter = h('div', { class: 'meter', 'aria-hidden': 'true' }, fill);
  const recBtn = h('button', { class: 'rec-btn', type: 'button', 'aria-label': 'Record' });
  recBtn.innerHTML = ICON.mic;
  const doneBtn = h('button', { class: 'btn small ghost', type: 'button', hidden: true, onclick: () => mic.stop() }, 'I\'m done');
  const result = h('div', { class: 'result', hidden: true });
  let busy = false;

  box.append(
    h('div', { class: 'target' },
      h('div', { class: isWord ? 'target-word' : 'target-sentence' }, item.text),
      h('div', { class: 'ipa' }, item.ipa),
      iconButton('play', 'Listen to your teacher', {
        onclick: async () => { await unlock(); await d.ready; const r = d.refs[item.id]; if (r) playSequence([r]); },
      })),
    h('div', { class: 'rec-area' }, recBtn, status, meter, doneBtn),
    result,
  );

  const finish = () => { busy = false; recBtn.classList.remove('live'); recBtn.disabled = false; doneBtn.hidden = true; fill.style.width = '0'; };

  // Scores a recording (from the mic, or a file in tests) and shows the result.
  const handle = async (rec) => {
    status.textContent = 'Checking…';
    await d.ready;
    if (!d.refs[item.id]) { status.textContent = 'The teacher recording for this item is missing.'; return; }
    let asr = null;
    const stopWatch = onAsrState((s) => {
      if (s.status === 'loading') status.textContent = `Getting the word checker ready (first time only, about 40 MB)… ${Math.min(99, Math.round(s.progress * 100))}%`;
    });
    try { asr = await d.checker; } finally { stopWatch(); }
    status.textContent = 'Checking…';
    const x16 = resample(rec.samples, rec.rate, SR);
    const res = await d.engine.score(item.id, x16, asr);
    if (res.error === 'no-speech') { status.textContent = 'I couldn\'t hear speech in that. Try again a little louder or closer to the microphone.'; return; }
    if (res.error) { status.textContent = 'Something went wrong scoring that. Try again.'; return; }
    showResult(result, lesson, item, d, res, rec);
    status.textContent = 'Tap the microphone to try again.';
    return res;
  };

  recBtn.onclick = async () => {
    if (recBtn.classList.contains('live')) { mic.stop(); return; }   // tapping again = done
    if (busy) return;
    busy = true;
    recBtn.disabled = true;
    try {
      await unlock();
      stopAll();
      await mic.open();
    } catch (err) {
      status.textContent = micErrorText(err);
      finish();
      return;
    }
    loadAsr();
    recBtn.disabled = false;
    recBtn.classList.add('live');
    status.textContent = isWord ? `Listening… say “${item.text}”` : 'Listening… read the sentence';
    doneBtn.hidden = false;
    const rec = await mic.record(isWord ? GATE.word : GATE.sentence, (st, level) => {
      fill.style.width = `${Math.round(level * 100)}%`;
      if (st === 'speaking') status.textContent = 'Hearing you…';
    });
    finish();
    if (rec.reason === 'timeout' || !rec.heard) {
      status.textContent = 'I didn\'t hear anything. Check your microphone and try again, a little closer.';
      return;
    }
    busy = true;
    recBtn.disabled = true;
    try { await handle(rec); } finally { finish(); }
  };

  // test hook: score a WAV file as if it had been recorded
  window.__lab = {
    async simulate(url) {
      const { samples, rate } = decodeWav(await (await fetch(url)).arrayBuffer());
      return handle({ samples, rate });
    },
  };
}

function showResult(box, lesson, item, d, res, rec) {
  box.replaceChildren();
  box.hidden = false;
  const grade = GRADES.find(([min]) => res.match >= min)[1];
  const soundOf = (text) => lesson.words.find((w) => w.text === text).sound;

  let summary;
  if (!res.checked) summary = 'The word checker isn\'t available on this device, so this score only compares the overall shape of your recording with your teacher\'s.';
  else if (res.words.every((w) => w.verdict === 'target')) summary = isPlural(res) ? 'Both key words came out right.' : `That sounded like “${res.words[0].word}”.`;
  else if (res.words.some((w) => w.verdict === 'contrast')) summary = 'Listen to the key word again and compare.';
  else summary = 'Close. Make the sound a bit clearer.';

  const verdicts = res.words.map((w) => {
    const pos = 1 - w.pTarget;
    const text = w.verdict === 'target' ? `✓ “${w.word}”: sounded right.`
      : w.verdict === 'contrast' ? `✗ “${w.word}”: sounded more like “${w.other}”.`
        : `~ “${w.word}”: somewhere between “${w.word}” and “${w.other}”.`;
    return h('div', { class: `verdict ${w.verdict}` },
      h('p', { class: 'v-text' }, text),
      h('div', { class: 'scale', 'aria-hidden': 'true' },
        h('span', { class: 'end' }, w.word),
        h('div', { class: 'track' }, h('div', { class: 'marker', style: `left:${(pos * 100).toFixed(1)}%` })),
        h('span', { class: 'end' }, w.other)),
      w.verdict !== 'target' ? h('p', { class: 'tip' }, `Tip for ${ipaOf(soundOf(w.word))}: ${SOUNDS[soundOf(w.word)].tip}`) : null);
  });

  const canvas = h('canvas', { class: 'overlay', role: 'img', 'aria-label': 'Your loudness curve drawn over your teacher\'s' });
  const ref = d.refs[item.id];
  const pad = Math.round(0.08 * rec.rate);
  const from = Math.max(0, Math.round((res.span[0] / SR) * rec.rate) - pad);
  const to = Math.min(rec.samples.length, Math.round((res.span[1] / SR) * rec.rate) + pad);
  const you = { samples: rec.samples, rate: rec.rate, from, to };

  box.append(
    h('div', { class: 'result-top' },
      matchRing(res.match),
      h('div', null, h('div', { class: 'grade' }, grade), h('p', { class: 'summary' }, summary))),
    verdicts.length ? h('div', { class: 'verdicts' }, verdicts) : null,
    h('div', { class: 'overlay-wrap' },
      canvas,
      h('div', { class: 'legend' },
        h('span', { class: 'sw teacher' }), 'Teacher', h('span', { class: 'sw you' }), 'You',
        h('span', { class: 'muted' }, ' · timing lined up automatically'))),
    h('div', { class: 'row' },
      iconButton('play', 'Teacher', { onclick: async () => { await unlock(); playSequence([ref]); } }),
      iconButton('play', 'You', { onclick: async () => { await unlock(); playSequence([you]); } }),
      iconButton('play', 'Teacher, then you', { onclick: async () => { await unlock(); playSequence([ref, you], 0.5); } })),
  );
  requestAnimationFrame(() => drawOverlay(canvas, res.envelope, res.ranges.map((r, i) => ({ ...r, verdict: res.words[i] && res.words[i].verdict }))));
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function isPlural(res) { return res.words.length > 1; }

route();
