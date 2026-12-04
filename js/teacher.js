// Teacher studio: record the reference audio for every word and sentence,
// check it, preview it as a student would, and download it as a .zip.
import { LESSONS, SITE, ipaOf } from './content.js';
import { SR, resample, findSpeech, frameToSample } from './dsp.js';
import { encodeWav, decodeWav } from './wav.js';
import { unlock, stopAll, playSamples, playSequence, audioCtx, loadReference, loadKeyTimes } from './audio.js';
import { GATE } from './recorder.js';
import { getTake, putTake, deleteTake, setTakeText, currentTake, useMyRecordings, setUseMyRecordings } from './store.js';
import { makeZip } from './zip.js';
import { h, ICON, iconButton } from './ui.js';
import { LessonEngine } from './engine.js';
import { loadAsr, onAsrState } from './asr-client.js';

const OUT_RATE = 24000;

// Trim silence (keeping a little), even out the level, and store as 24 kHz WAV.
export function processTake(samples, rate) {
  const sp = findSpeech(resample(samples, rate, SR));
  if (!sp) return null;
  const s = Math.max(0, Math.round((sp.start / SR - 0.15) * rate));
  const e = Math.min(samples.length, Math.round((sp.end / SR + 0.15) * rate));
  const seg = samples.slice(s, e);
  let pk = 0;
  for (let i = 0; i < seg.length; i++) pk = Math.max(pk, Math.abs(seg[i]));
  if (pk > 0) for (let i = 0; i < seg.length; i++) seg[i] *= 0.89 / pk;
  const fade = Math.round(0.01 * rate);
  for (let i = 0; i < fade && i < seg.length; i++) { seg[i] *= i / fade; seg[seg.length - 1 - i] *= i / fade; }
  const out = resample(seg, rate, OUT_RATE);
  return { wav: encodeWav(out, OUT_RATE), seconds: out.length / OUT_RATE };
}

async function decodeAny(file) {
  const buf = await file.arrayBuffer();
  try { return decodeWav(buf.slice(0)); } catch { /* not a plain WAV: let the browser decode it */ }
  const ab = await audioCtx().decodeAudioData(buf);
  const mono = new Float32Array(ab.length);
  for (let c = 0; c < ab.numberOfChannels; c++) {
    const ch = ab.getChannelData(c);
    for (let i = 0; i < ab.length; i++) mono[i] += ch[i] / ab.numberOfChannels;
  }
  return { samples: mono, rate: ab.sampleRate };
}

export function renderTeacher(app, { mic, forgetLessons, onLeave }) {
  document.title = `Teacher studio · ${SITE.title}`;
  const items = LESSONS.flatMap((l) => [...l.words.map((w) => ({ ...w, kind: 'word', lesson: l })), ...l.sentences.map((s) => ({ ...s, kind: 'sentence', lesson: l }))]);
  const rows = new Map();
  let recording = null;   // the row currently recording

  const progress = h('span', { class: 'pill' });
  const zipBtn = h('button', { class: 'btn primary', type: 'button', onclick: downloadZip }, 'Download recordings (.zip)');
  const preview = h('input', { type: 'checkbox', id: 'preview' });
  preview.checked = useMyRecordings();
  preview.onchange = () => { setUseMyRecordings(preview.checked); forgetLessons(); };
  const onlyMissing = h('input', { type: 'checkbox', id: 'only-missing', checked: true });
  onlyMissing.onchange = () => applyFilter();

  app.append(
    h('a', { href: '#/', class: 'back' }, '← All sounds'),
    h('h1', null, 'Teacher studio'),
    h('p', { class: 'lead' }, 'Your recordings that are already on the site are kept, so you only need to record what\'s missing. Speak naturally, at a normal pace, the way you want your students to sound. Each take is trimmed and levelled automatically, so start and stop whenever you like.'),
    h('ol', { class: 'steps' },
      h('li', null, h('strong', null, 'Record what\'s missing. '), progress,
        h('div', null, h('label', { class: 'toggle', for: 'only-missing' }, onlyMissing, ' Show only what still needs recording'))),
      h('li', null, h('label', { class: 'toggle', for: 'preview' }, preview, ' Use my recordings on this device'), h('div', { class: 'muted' }, 'Then open any lesson and practice it like a student would. Only this browser is affected.')),
      h('li', null, h('strong', null, 'Download the .zip '), 'and send it to whoever manages the site. They go in the site\'s ', h('code', null, 'audio/'), ' folder. It holds only what you recorded on this device; what\'s already on the site stays. You don\'t have to do everything at once: send it after a lesson or two. Anything you haven\'t recorded yet keeps using a computer voice.', h('div', { class: 'row' }, zipBtn))),
    h('p', { class: 'muted small' }, 'Recordings are saved only in this browser until you download them. Clearing your browser data deletes them.'),
  );

  const sections = [];
  for (const lesson of LESSONS) {
    const checkOut = h('div', { class: 'check-out' });
    const checkBtn = h('button', { class: 'btn small ghost', type: 'button', onclick: () => checkLesson(lesson, checkOut, checkBtn) }, 'Check my recordings');
    const list = h('div', { class: 'take-list' });
    const count = h('span', { class: 'pill' });
    const box = h('details', { class: 'studio-lesson' },
      h('summary', { class: 'studio-head' },
        h('h2', null, lesson.title, h('span', { class: 'muted small' }, ` ${ipaOf(lesson.sounds[0])} vs ${ipaOf(lesson.sounds[1])}`)), count),
      h('div', { class: 'row' }, checkBtn), list, checkOut);
    app.append(box);
    const sec = { lesson, box, count, rows: [] };
    sections.push(sec);
    for (const it of items.filter((x) => x.lesson === lesson)) {
      const row = makeRow(it);
      rows.set(it.id, row);
      sec.rows.push(row);
      list.append(row.el);
    }
  }
  // what the site plays for each item right now: the published teacher recording (true, or its
  // size in bytes) or the computer voice (false)
  const published = new Map();
  Promise.all(items.map((it) => fetch(`audio/${it.id}.wav?v=${SITE.audioVersion}`, { method: 'HEAD' })
    .then((r) => published.set(it.id, r.ok && (+r.headers.get('content-length') || true)), () => published.set(it.id, false))))
    .then(settleOldTakes)
    .then(() => refresh())
    .then(() => applyFilter());
  refresh();
  onLeave(() => { if (recording) mic.stop(); });

  function makeRow(it) {
    const state = h('span', { class: 'take-state' }, '…');
    const recBtn = h('button', { class: 'btn small rec', type: 'button' });
    const playBtn = iconButton('play', 'Play', { class: 'btn small', disabled: true });
    const file = h('input', { type: 'file', accept: 'audio/*', hidden: true });
    const upBtn = h('button', { class: 'btn small ghost', type: 'button', onclick: () => file.click() }, 'Upload file');
    const delBtn = h('button', { class: 'btn small ghost danger', type: 'button', disabled: true }, 'Delete');
    const el = h('div', { class: `take ${it.kind}` },
      h('div', { class: 'take-text' }, h('span', { class: it.kind === 'word' ? 'tw' : 'ts' }, it.text), h('span', { class: 'ipa' }, it.ipa)),
      state,
      h('div', { class: 'take-btns' }, recBtn, playBtn, upBtn, delBtn, file));
    const row = { el, state, recBtn, playBtn, delBtn, it };
    setRecLabel(row, false);

    recBtn.onclick = async () => {
      if (recording === row) { mic.stop(); return; }
      if (recording) return;
      try {
        await unlock();
        stopAll();
        await mic.open();
      } catch (err) {
        state.textContent = 'Microphone blocked or unavailable. Allow microphone access and try again.';
        return;
      }
      recording = row;
      setRecLabel(row, true);
      state.textContent = 'Listening…';
      const rec = await mic.record(GATE.teacher, (st) => { if (st === 'speaking') state.textContent = 'Recording… (stops when you finish)'; });
      recording = null;
      setRecLabel(row, false);
      if (!rec.heard && rec.reason !== 'manual') { state.textContent = 'Didn\'t hear anything. Try again.'; return; }
      await save(row, rec.samples, rec.rate);
    };
    file.onchange = async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      state.textContent = 'Reading file…';
      try {
        const { samples, rate } = await decodeAny(f);
        await save(row, samples, rate);
      } catch (err) {
        console.warn(err);
        state.textContent = 'Couldn\'t read that audio file.';
      }
    };
    playBtn.onclick = async () => {
      await unlock();
      const take = await currentTake(it.id, it.text);
      const r = take ? decodeWav(take.wav) : await loadPublished(it.id);
      if (!r) return;
      stopAll();
      playSamples(r.samples, r.rate);
    };
    delBtn.onclick = async () => {
      if (!confirm(`Delete your recording of “${it.text}”?`)) return;
      await deleteTake(it.id);
      forgetLessons();
      refresh();
    };
    return row;
  }

  function setRecLabel(row, live) {
    row.recBtn.classList.toggle('live', live);
    row.recBtn.innerHTML = live ? '■ Stop' : `${ICON.mic} Record`;
  }

  async function save(row, samples, rate) {
    const t = processTake(samples, rate);
    if (!t) { row.state.textContent = 'No speech found in that take. Try again.'; return; }
    await putTake(row.it.id, t.wav, row.it.text);
    forgetLessons();
    await refresh();
    const take = await getTake(row.it.id);
    if (take) { const { samples: s2, rate: r2 } = decodeWav(take.wav); playSamples(s2, r2); }   // play it back once
  }

  // Takes saved before each take remembered its text: one that is on the site (or a
  // word, whose text never changes) is of the current text. A sentence missing from
  // the site was reworded since (everything recorded before was sent in), so its
  // take is of the old wording.
  async function settleOldTakes() {
    for (const it of items) {
      const t = await getTake(it.id);
      if (t && t.text === undefined) await setTakeText(it.id, published.get(it.id) || it.kind === 'word' ? it.text : null);
    }
  }

  async function loadPublished(id) {
    const res = await fetch(`audio/${id}.wav?v=${SITE.audioVersion}`).catch(() => null);
    return res && res.ok ? decodeWav(await res.arrayBuffer()) : null;
  }

  async function refresh() {
    const known = published.size === items.length;
    let mine = 0, missing = 0;
    for (const [id, row] of rows) {
      if (recording === row) continue;
      const take = await getTake(id);
      const fresh = !!take && take.text === row.it.text;
      const onSite = !!published.get(id);
      const sent = fresh && published.get(id) === take.wav.byteLength;   // the very file the site has
      row.done = fresh || onSite;
      if (fresh && !sent) mine++;
      if (known && !row.done) missing++;
      let text, cls = 'take-state';
      if (fresh && !sent) {
        text = `✓ Recorded on this device · ${(decodeWav(take.wav).samples.length / OUT_RATE).toFixed(1)} s`;
        cls += ' done';
      } else if (onSite) {
        text = '✓ On the site';
        cls += ' done';
      } else if (take && take.text !== undefined) {
        text = 'Your take on this device is of the old wording. Record it again.';
      } else {
        text = known ? 'Not recorded (site uses a computer voice for now)' : '…';
      }
      row.state.textContent = text;
      row.state.className = cls;
      row.playBtn.disabled = !row.done;
      row.delBtn.disabled = !take;
    }
    progress.textContent = !known ? 'Checking what the site already has…'
      : (missing ? `${missing} of ${rows.size} still to record` : '✓ Everything is recorded')
        + (mine ? ` · ${mine} new on this device, ready to download` : '');
    for (const sec of sections) {
      sec.total = sec.rows.length;
      sec.done = sec.rows.filter((r) => r.done).length;
      sec.count.textContent = !known ? '' : sec.done === sec.total ? '✓ all recorded' : `${sec.total - sec.done} to record`;
      sec.count.classList.toggle('done', known && sec.done === sec.total);
    }
    zipBtn.disabled = mine === 0;
  }

  // Hides what's already recorded (as of now: a take made after this stays in view,
  // to play back or redo) and opens every lesson that still has something to record.
  function applyFilter() {
    let first = true;
    for (const sec of sections) {
      for (const row of sec.rows) row.el.hidden = onlyMissing.checked && row.done;
      const left = sec.rows.some((r) => !r.done);
      sec.box.hidden = onlyMissing.checked && !left;
      if (left && (onlyMissing.checked || first)) sec.box.open = true;
      if (left) first = false;
    }
  }

  // the takes the site doesn't have yet
  async function downloadZip() {
    const files = [];
    for (const it of items) {
      const take = await currentTake(it.id, it.text);
      if (take && published.get(it.id) !== take.wav.byteLength) files.push({ name: `audio/${it.id}.wav`, data: new Uint8Array(take.wav) });
    }
    const url = URL.createObjectURL(makeZip(files));
    const a = h('a', { href: url, download: 'pronunciation-lab-recordings.zip' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  // Runs the word checker on each pair the way the practice page will, and
  // shows where it found the key words inside each sentence.
  async function checkLesson(lesson, out, btn) {
    btn.disabled = true;
    out.replaceChildren(h('p', { class: 'muted' }, 'Checking…'));
    try {
      const engine = new LessonEngine(lesson);
      const refs = {};
      for (const it of [...lesson.words, ...lesson.sentences]) {
        const take = await currentTake(it.id, it.text);
        let r;
        if (take) { const { samples, rate } = decodeWav(take.wav); r = { samples, rate, x16: resample(samples, rate, SR), mine: true }; }
        else r = await loadReference(it.id).catch(() => null);
        if (r) { refs[it.id] = r; engine.setTeacherAudio(it.id, r.x16); }
      }
      engine.prepare();
      engine.useKeyTimes(await loadKeyTimes());
      const stop = onAsrState((s) => { if (s.status === 'loading') out.replaceChildren(h('p', { class: 'muted' }, `Loading the word checker… ${Math.round(s.progress * 100)}%`)); });
      const asr = await loadAsr();
      stop();
      const lines = [];
      const notMine = lesson.words.filter((w) => refs[w.id] && !refs[w.id].mine).map((w) => w.text);
      if (notMine.length) lines.push(h('p', { class: 'muted' }, `Not recorded on this device, so this uses the site's current audio for: ${notMine.join(', ')}.`));
      if (asr) {
        out.replaceChildren(h('p', { class: 'muted' }, 'Checking… (a few seconds per pair)'));
        const cal = await engine.calibrate(asr);
        lesson.pairs.forEach(([A, B], i) => {
          const a = cal.pairs[i];
          lines.push(!a ? h('p', { class: 'muted' }, `“${A.text}” / “${B.text}”: needs both recordings.`)
            : a.weak ? h('p', { class: 'warn' }, `⚠ The word checker hears your “${A.text}” and “${B.text}” as nearly the same. Try making the difference a little clearer and record them again.`)
              : h('p', { class: 'ok' }, `✓ The word checker clearly tells your “${A.text}” and “${B.text}” apart.`));
        });
      } else {
        lines.push(h('p', { class: 'warn' }, 'The word checker couldn\'t load in this browser, so only the sentence check below ran.'));
      }
      for (const s of lesson.sentences) {
        const r = engine.ref[s.id];
        if (!r?.ranges) continue;
        const ref = refs[s.id];
        const scale = ref.rate / SR;
        lines.push(h('div', { class: 'found' },
          h('span', null, `In “${s.text}” the key words were found here (listen to confirm):`),
          h('div', { class: 'row' }, s.keys.map((k, i) => {
            const [f0, f1] = r.ranges[i];
            const from = Math.round(Math.max(0, frameToSample(r.a, f0) - 0.05 * SR) * scale);
            const to = Math.round(Math.min(r.x.length, frameToSample(r.a, f1 - 1) + 400 + 0.05 * SR) * scale);
            return iconButton('play', lesson.words.find((w) => w.id === k).text, { class: 'btn small', onclick: async () => { await unlock(); playSequence([{ samples: ref.samples, rate: ref.rate, from, to }]); } });
          }))));
      }
      out.replaceChildren(...lines);
    } catch (err) {
      console.warn(err);
      out.replaceChildren(h('p', { class: 'warn' }, `Check failed: ${err.message}`));
    } finally {
      btn.disabled = false;
    }
  }
}
