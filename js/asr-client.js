// Main-thread side of the speech model. Loads it once (about 40 MB the first
// time, then cached by the browser) and reports progress to the page.
let worker = null;
let ready = null;
let nextId = 1;
const pending = new Map();
const listeners = new Set();
const files = new Map();
let state = { status: 'idle', progress: 0 };

function setState(s) {
  state = { ...state, ...s };
  for (const f of listeners) f(state);
}

export function onAsrState(fn) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}

function call(type, payload = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, type, ...payload });
  });
}

const chooser = { choose: (audio, texts) => call('choose', { audio, texts }) };

// Resolves with the chooser, or null if the model can't run on this device.
export function loadAsr() {
  if (ready) return ready;
  try {
    worker = new Worker(new URL('./asr-worker.js', import.meta.url), { type: 'module' });
  } catch (err) {
    setState({ status: 'failed', error: String(err) });
    ready = Promise.resolve(null);
    return ready;
  }
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === 'progress') {
      const p = m.p;
      if (p.file && p.total) {
        files.set(p.file, { loaded: p.loaded || 0, total: p.total });
        let l = 0, t = 0;
        for (const f of files.values()) { l += f.loaded; t += f.total; }
        if (t > 2e6) setState({ progress: l / t });
      }
      return;
    }
    const job = pending.get(m.id);
    if (!job) return;
    pending.delete(m.id);
    if (m.ok) job.resolve(m.result); else job.reject(new Error(m.error));
  };
  worker.onerror = (e) => {
    for (const job of pending.values()) job.reject(new Error(e.message || 'worker error'));
    pending.clear();
    setState({ status: 'failed', error: e.message || 'worker error' });
  };
  setState({ status: 'loading', progress: 0 });
  ready = call('load')
    .then(() => { setState({ status: 'ready', progress: 1 }); return chooser; })
    .catch((err) => { console.warn('Word checker failed to load:', err); setState({ status: 'failed', error: String(err) }); return null; });
  return ready;
}
