// "Which word did it sound like?" using a small speech-recognition model
// (Whisper tiny, English) that runs on the student's own device.
// Instead of transcribing freely, it is asked how likely each candidate word is
// for the recording, e.g. P("bad") vs P("bed"). That is a fair two-way choice
// without the model "auto-correcting" to whatever word is more common.
//
// `T` is the transformers.js module (from a CDN in the browser, from npm in Node).

export const MODELS = {
  // always processes 30 s of audio, so each check costs the same however short the clip
  whisper: { id: 'onnx-community/whisper-tiny.en', cls: 'WhisperForConditionalGeneration', dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, space: true },
  // processes only the actual clip, so short words are fast
  moonshine: { id: 'onnx-community/moonshine-tiny-ONNX', cls: 'MoonshineForConditionalGeneration', dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, space: false },
};
export const MODEL = MODELS[(globalThis.process && globalThis.process.env && globalThis.process.env.PL_MODEL) || 'whisper'];

export async function loadModel(T, { progress, device, cfg = MODEL } = {}) {
  const processor = await T.AutoProcessor.from_pretrained(cfg.id, { progress_callback: progress });
  const model = await T[cfg.cls].from_pretrained(cfg.id, { dtype: cfg.dtype, device, progress_callback: progress });
  const g = model.generation_config;
  const prefix = [g.decoder_start_token_id];
  if (g.no_timestamps_token_id != null) prefix.push(g.no_timestamps_token_id);
  return {
    T, model, processor, cfg,
    tokenizer: processor.tokenizer,
    prefix,
    eos: Array.isArray(g.eos_token_id) ? g.eos_token_id[0] : g.eos_token_id,
  };
}

// Ways a single word might be written in a transcript; their probabilities are added up.
function spellings(word, space) {
  const cap = word[0].toUpperCase() + word.slice(1);
  const sp = space ? ' ' : '';
  return [...new Set([word, cap, `${word}.`, `${cap}.`, `${cap}!`, `${cap}?`])].map((w) => sp + w);
}

function logSumExp(xs) {
  const m = Math.max(...xs);
  return m + Math.log(xs.reduce((s, x) => s + Math.exp(x - m), 0));
}

// audio: Float32Array at 16 kHz. texts: candidate words or sentences.
// Returns one log-probability per candidate (higher = more likely what was said).
export async function scoreChoices(m, audio, texts, { sentence = false } = {}) {
  const { T, model, processor, tokenizer, prefix, eos } = m;
  // a little silence either side helps the model with very short clips
  const pad = new Float32Array(3200);
  const clip = new Float32Array(audio.length + pad.length * 2);
  clip.set(audio, pad.length);
  const feats = await processor(clip);

  const variants = [];   // [candidateIndex, tokenIds]
  texts.forEach((t, ci) => {
    const forms = sentence ? [(m.cfg.space ? ' ' : '') + t] : spellings(t, m.cfg.space);
    for (const f of forms) variants.push([ci, tokenizer.encode(f, { add_special_tokens: false })]);
  });
  const L = Math.max(...variants.map(([, ids]) => ids.length)) + prefix.length + 1;
  const rows = variants.map(([, ids]) => {
    const seq = [...prefix, ...ids, eos];
    while (seq.length < L) seq.push(eos);
    return seq;
  });
  const decoder_input_ids = new T.Tensor('int64', BigInt64Array.from(rows.flat(), BigInt), [rows.length, L]);
  const inputs = await model._prepare_encoder_decoder_kwargs_for_generation({
    model_inputs: { ...feats, decoder_input_ids },
    generation_config: { guidance_scale: null },
  });
  const { logits } = await model(inputs);
  const [B, , V] = logits.dims;
  const data = logits.data;

  const perCandidate = texts.map(() => []);
  for (let b = 0; b < B; b++) {
    const [ci, ids] = variants[b];
    const target = [...ids, eos];
    let lp = 0;
    for (let k = 0; k < target.length; k++) {
      const pos = prefix.length - 1 + k;          // logits at pos predict token pos+1
      const off = (b * L + pos) * V;
      let mx = -Infinity;
      for (let v = 0; v < V; v++) mx = Math.max(mx, data[off + v]);
      let s = 0;
      for (let v = 0; v < V; v++) s += Math.exp(data[off + v] - mx);
      lp += data[off + target[k]] - mx - Math.log(s);
    }
    perCandidate[ci].push(lp);
  }
  return perCandidate.map(logSumExp);
}

// The interface the scoring engine uses: { choose(audio16k, texts) -> log-probs }.
export function localChooser(m) {
  return { choose: (audio, texts) => scoreChoices(m, audio, texts) };
}
