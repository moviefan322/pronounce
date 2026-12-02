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

export const getTake = (id) => tx('readonly', (s) => s.get(id)).catch(() => null);
export const putTake = (id, wav) => tx('readwrite', (s) => s.put({ wav, at: Date.now() }, id));
export const deleteTake = (id) => tx('readwrite', (s) => s.delete(id));
export async function allTakeIds() {
  try { return await tx('readonly', (s) => s.getAllKeys()); } catch { return []; }
}

export function useMyRecordings() {
  try { return localStorage.getItem(PREVIEW_KEY) === '1'; } catch { return false; }
}
export function setUseMyRecordings(on) {
  try { on ? localStorage.setItem(PREVIEW_KEY, '1') : localStorage.removeItem(PREVIEW_KEY); } catch { /* private mode */ }
}
