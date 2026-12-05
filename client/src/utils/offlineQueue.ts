// IndexedDB-backed offline queue for non-sensitive field reports with retry & conflict states
export interface OfflineQueuedRecord {
  localId: string;
  entityType: 'incident';
  payload: Record<string, any>;
  location: string;
  severity: string;
  queuedAt: string;
  syncStatus: 'pending' | 'syncing' | 'synced' | 'conflict' | 'failed';
  retryCount: number;
  lastError?: string;
  payloadSizeBytes: number;
}

const DB_NAME = 'terravion_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'sync_queue';
const FALLBACK_KEY = 'terravion_offline_queue';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'localId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

function readFallback(): OfflineQueuedRecord[] {
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeFallback(items: OfflineQueuedRecord[]): void {
  try {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(items));
  } catch {
    // ignore quota
  }
}

export const offlineQueue = {
  async list(): Promise<OfflineQueuedRecord[]> {
    try {
      const db = await openDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const items = (req.result as OfflineQueuedRecord[]) || [];
          items.sort((a, b) => new Date(b.queuedAt).getTime() - new Date(a.queuedAt).getTime());
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return readFallback();
    }
  },

  async enqueue(record: OfflineQueuedRecord): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const items = readFallback().filter(i => i.localId !== record.localId);
      items.unshift(record);
      writeFallback(items);
    }
  },

  async update(localId: string, patch: Partial<OfflineQueuedRecord>): Promise<void> {
    const items = await this.list();
    const target = items.find(i => i.localId === localId);
    if (!target) return;
    await this.enqueue({ ...target, ...patch });
  },

  async remove(localId: string): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(localId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      writeFallback(readFallback().filter(i => i.localId !== localId));
    }
  },

  async clear(): Promise<void> {
    try {
      const db = await openDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      writeFallback([]);
    }
  }
};
