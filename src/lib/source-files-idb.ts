"use client";

const DB_NAME = "capytracker_sources_v1";
const STORE_NAME = "binary_files";

function openSourcesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSourceBinaryToIdb(
  sourceId: string,
  file: File
): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openSourcesDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(
      { name: file.name, type: file.type, blob: file },
      sourceId
    );
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSourceBinaryFromIdb(
  sourceId: string
): Promise<{ name: string; type: string; blob: Blob } | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openSourcesDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(sourceId);
    req.onsuccess = () => {
      const val = req.result as
        | { name?: string; type?: string; blob?: Blob }
        | undefined;
      if (val && val.blob instanceof Blob) {
        resolve({
          name: val.name ?? "source",
          type: val.type || val.blob.type || "",
          blob: val.blob,
        });
      } else {
        resolve(null);
      }
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteSourceBinaryFromIdb(sourceId: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openSourcesDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(sourceId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
