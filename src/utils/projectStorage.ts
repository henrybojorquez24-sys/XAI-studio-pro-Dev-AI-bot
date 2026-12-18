export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface Project {
  id: string;
  title: string;
  prompt: string;
  code: string;
  model: string;
  mode?: 'build' | 'chat';
  createdAt: string;
  updatedAt: string;
  chats: ChatMessage[];
  isTemplate?: boolean;
}

const DB_NAME = 'xtudio_asistem_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects_store';
const STORAGE_KEY = 'xtudio_asistem_projects';
const LEGACY_KEYS = ['xtudio_asistem_projects', 'gemini_studio_projects'];

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

async function readFromIDB(): Promise<Project[] | null> {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STORAGE_KEY);
      req.onsuccess = () => {
        const val = req.result;
        resolve(Array.isArray(val) ? (val as Project[]) : null);
      };
      req.onerror = () => reject(req.error || new Error('Failed to read from IndexedDB'));
    });
  } finally {
    db.close();
  }
}

async function writeToIDB(projects: Project[]): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(projects, STORAGE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to write to IndexedDB'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
  } finally {
    db.close();
  }
}

function readLegacyLocalStorage(): Project[] | null {
  try {
    for (const key of LEGACY_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed as Project[];
        }
      }
    }
  } catch {
    // Ignore parse or storage access errors
  }
  return null;
}

function clearLegacyLocalStorage(): void {
  try {
    for (const key of LEGACY_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

export async function loadProjects(fallbackTemplates: Project[]): Promise<Project[]> {
  try {
    const idbProjects = await readFromIDB();
    if (idbProjects !== null) {
      clearLegacyLocalStorage();
      return idbProjects;
    }

    const legacy = readLegacyLocalStorage();
    if (legacy !== null) {
      await writeToIDB(legacy);
      clearLegacyLocalStorage();
      return legacy;
    }

    await writeToIDB(fallbackTemplates);
    return fallbackTemplates;
  } catch {
    const legacy = readLegacyLocalStorage();
    return legacy ?? fallbackTemplates;
  }
}

export async function saveProjects(projects: Project[]): Promise<{ ok: boolean; quotaExceeded?: boolean }> {
  try {
    await writeToIDB(projects);
    clearLegacyLocalStorage();
    return { ok: true };
  } catch {
    // IndexedDB unavailable: fall back safely to localStorage without throwing uncaught QuotaExceededError
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
      return { ok: true };
    } catch (err: any) {
      const isQuota =
        err?.name === 'QuotaExceededError' ||
        err?.code === 22 ||
        err?.code === 1014;
      return { ok: false, quotaExceeded: Boolean(isQuota) };
    }
  }
}
