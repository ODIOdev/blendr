/**
 * InternalDatabase — lightweight IndexedDB layer for admin/internal records.
 * Persists structured "bins" of inputted platform data in-browser.
 */

const DB_NAME = "blendr_internal_db";
const DB_VERSION = 1;
const STORE = "records";

export type InternalRecord = {
  id: string;
  binId: string;
  payload: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  source?: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this environment"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("binId", "binId", { unique: false });
        store.createIndex("updatedAt", "updatedAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });
}

export async function putRecord(record: InternalRecord): Promise<InternalRecord> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).put(record);
  await txDone(tx);
  db.close();
  return record;
}

export async function getRecord(id: string): Promise<InternalRecord | null> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  const req = tx.objectStore(STORE).get(id);
  const result = await new Promise<InternalRecord | undefined>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result as InternalRecord | undefined);
    req.onerror = () => reject(req.error);
  });
  await txDone(tx);
  db.close();
  return result ?? null;
}

export async function listRecords(binId?: string): Promise<InternalRecord[]> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  const store = tx.objectStore(STORE);

  const rows = await new Promise<InternalRecord[]>((resolve, reject) => {
    if (binId) {
      const index = store.index("binId");
      const req = index.getAll(binId);
      req.onsuccess = () => resolve((req.result as InternalRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    } else {
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as InternalRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    }
  });

  await txDone(tx);
  db.close();
  return rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).delete(id);
  await txDone(tx);
  db.close();
}

export async function clearBin(binId: string): Promise<number> {
  const rows = await listRecords(binId);
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  for (const row of rows) store.delete(row.id);
  await txDone(tx);
  db.close();
  return rows.length;
}

export async function exportAll(): Promise<InternalRecord[]> {
  return listRecords();
}

export async function importMany(records: InternalRecord[]): Promise<number> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  for (const record of records) store.put(record);
  await txDone(tx);
  db.close();
  return records.length;
}

export function newRecordId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `rec_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
