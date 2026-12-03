// Teacher studio: record the reference audio for every word and sentence,
// check it, preview it as a student would, and download it as a .zip.
import { LESSONS, SITE } from './content.js';
import { SR, resample, findSpeech, frameToSample } from './dsp.js';
import { encodeWav, decodeWav } from './wav.js';
import { unlock, stopAll, playSamples, playSequence, audioCtx, loadReference, loadKeyTimes } from './audio.js';
import { GATE } from './recorder.js';
import { getTake, putTake, deleteTake, allTakeIds, useMyRecordings, setUseMyRecordings } from './store.js';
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

  app.append(
    h('a', { href: '#/', class: 'back' }, '← All sounds'),
    h('h1', null, 'Teacher studio'),
    h('p', { class: 'lead' }, 'Record every word and sentence below. Speak naturally, at a normal pace, the way you want your students to sound. Each take is trimmed and levelled automatically, so start and stop whenever you like.'),
    h('ol', { class: 'steps' },
      h('li', null, h('strong', null, 'Record everything. '), progress),
      h('li', null, h('label', { class: 'toggle', for: 'preview' }, preview, ' Use my recordings on this device'), h('div', { class: 'muted' }, 'Then open any lesson and practice it like a student would. Only this browser is affected.')),
      h('li', null, h('strong', null, 'Download the .zip '), 'and send it to whoever manages the site. They go in the site\'s ', h('code', null, 'audio/'), ' folder. You don\'t have to do everything at once: send it after a lesson or two. Anything you haven\'t recorded yet keeps using a computer voice.', h('div', { class: 'row' }, zipBtn))),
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
        h('h2', null, lesson.title, h('span', { class: 'muted small' }, ` /${lesson.sounds[0]}/ vs /${lesson.sounds[1]}/`)), count),
      h('div', { class: 'row' }, checkBtn), list, checkOut);
    app.append(box);
    sections.push({ lesson, box, count });
    for (const it of items.filter((x) => x.lesson === lesson)) {
      const row = makeRow(it);
      rows.set(it.id, row);
      list.append(row.el);
    }
  }
  // what the site plays for each item right now: the published teacher recording or the computer voice
  const published = new Map();
  Promise.all(items.map((it) => fetch(`audio/${it.id}.wav?v=${SITE.audioVersion}`, { method: 'HEAD' })
    .then((r) => published.set(it.id, r.ok), () => published.set(it.id, false))))
    .then(() => refresh())
    .then(() => { for (const sec of sections) if (sec.done < sec.total) { sec.box.open = true; break; } });   // open the first unfinished lesson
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
      const take = await getTake(it.id);
      if (!take) return;
      const { samples, rate } = decodeWav(take.wav);
      stopAll();
      playSamples(samples, rate);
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
    await putTake(row.it.id, t.wav);
    forgetLessons();
    await refresh();
    const take = await getTake(row.it.id);
    if (take) { const { samples: s2, rate: r2 } = decodeWav(take.wav); playSamples(s2, r2); }   // play it back once
  }

  async function refresh() {
    const ids = new Set(await allTakeIds());
    let n = 0;
    for (const [id, row] of rows) {
      if (recording === row) continue;
      const has = ids.has(id);
      if (has) {
        n++;
        const take = await getTake(id);
        const secs = take ? decodeWav(take.wav).samples.length / OUT_RATE : 0;
        row.state.textContent = `✓ Recorded · ${secs.toFixed(1)} s`;
        row.state.className = 'take-state done';
      } else {
        row.state.textContent = !published.has(id) ? 'Not recorded'
          : published.get(id) ? 'Not recorded here (site uses your published recording)' : 'Not recorded (site uses a computer voice for now)';
        row.state.className = 'take-state';
      }
      row.playBtn.disabled = !has;
      row.delBtn.disabled = !has;
    }
    progress.textContent = `${n} of ${rows.size} recorded on this device`;
    for (const sec of sections) {
      const ids2 = [...sec.lesson.words, ...sec.lesson.sentences].map((x) => x.id);
      sec.total = ids2.length;
      sec.done = ids2.filter((x) => ids.has(x) || published.get(x)).length;
      sec.count.textContent = sec.done === sec.total ? '✓ all recorded' : `${sec.done} of ${sec.total} recorded`;
      sec.count.classList.toggle('done', sec.done === sec.total);
    }
    zipBtn.disabled = n === 0;
  }

  async function downloadZip() {
    const ids = await allTakeIds();
    const files = [];
    for (const id of ids) {
      const take = await getTake(id);
      if (take) files.push({ name: `audio/${id}.wav`, data: new Uint8Array(take.wav) });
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
        const take = await getTake(it.id);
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
