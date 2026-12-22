// Local-first document storage. Every saved invoice or receipt lives in
// IndexedDB, never on a server, matching Papora's no-account promise.

const DB_NAME = "papora-documents";
const STORE_NAME = "documents";
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const createDocId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `doc-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export async function listDocuments(kind) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const docs = (req.result || [])
        .filter((doc) => doc.kind === kind)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      resolve(docs);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getDocument(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDocument(doc) {
  const db = await openDB();
  const record = { ...doc, updatedAt: Date.now() };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteDocument(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Copy a document. patchData, when given, receives the cloned data and
 * returns what the copy should store (used to assign a fresh number).
 */
export async function duplicateDocument(id, patchData) {
  const doc = await getDocument(id);
  if (!doc) return null;

  const cloned = JSON.parse(JSON.stringify(doc.data || {}));
  const copy = {
    ...doc,
    id: createDocId(),
    data: patchData ? patchData(cloned) : cloned,
  };
  return saveDocument(copy);
}

// Serial number helpers shared by invoices (INV-0001) and receipts (RCPT-0001).

export const parseSerial = (value) => {
  const match = String(value || "").match(/(\d+)\s*$/);
  return match ? parseInt(match[1], 10) : 0;
};

export const nextSerial = (values = []) =>
  values.reduce((max, value) => Math.max(max, parseSerial(value)), 0) + 1;

export const padSerial = (value, width = 4) =>
  String(value).padStart(width, "0");
