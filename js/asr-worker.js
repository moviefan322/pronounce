// Runs the speech model off the main thread so the page stays responsive.
import * as T from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
import { loadModel, scoreChoices } from './asr.js';

T.env.allowLocalModels = false;
// several cores when the page is cross-origin isolated (see sw.js): about 2.5x faster
if (self.crossOriginIsolated) T.env.backends.onnx.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 1);
let model = null;

// one request at a time: the model can't run two at once
let queue = Promise.resolve();
self.onmessage = (e) => { queue = queue.then(() => handle(e)); };

async function handle(e) {
  const { id, type, audio, texts } = e.data;
  try {
    if (type === 'load') {
      if (!model) model = await loadModel(T, { progress: (p) => self.postMessage({ type: 'progress', p }) });
      self.postMessage({ id, ok: true });
    } else if (type === 'choose') {
      const result = await scoreChoices(model, audio, texts);
      self.postMessage({ id, ok: true, result });
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message || err) });
  }
}
