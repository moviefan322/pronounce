// Teacher studio storage: recordings stay in this browser (IndexedDB) until the
// teacher downloads them. Nothing about students is stored anywhere.
const DB = 'pronunciation-lab';
const STORE = 'takes';
const PREVIEW_KEY = 'pl-use-my-recordings';

let dbp = null;
function db() {
  if (!dbp) {
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbp;
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req && req.result);
    t.onerror = () => reject(t.error);
  });
}

// Each take remembers the text it was recorded for, so a sentence reworded since
// then doesn't count as recorded. Takes saved before this have no text yet: the
// Teacher studio settles that once (setTakeText).
export const getTake = (id) => tx('readonly', (s) => s.get(id)).catch(() => null);
export const putTake = (id, wav, text) => tx('readwrite', (s) => s.put({ wav, at: Date.now(), text }, id));
export async function setTakeText(id, text) {
  const t = await getTake(id);
  if (t) await tx('readwrite', (s) => s.put({ ...t, text }, id));
}
// The take of this exact text, or null.
export async function currentTake(id, text) {
  const t = await getTake(id);
  return t && t.text === text ? t : null;
}
export const deleteTake = (id) => tx('readwrite', (s) => s.delete(id));

export function useMyRecordings() {
  try { return localStorage.getItem(PREVIEW_KEY) === '1'; } catch { return false; }
}
export function setUseMyRecordings(on) {
  try { on ? localStorage.setItem(PREVIEW_KEY, '1') : localStorage.removeItem(PREVIEW_KEY); } catch { /* private mode */ }
}
