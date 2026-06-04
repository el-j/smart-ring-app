import pako from "pako";
import type { DataSources, DataRow } from "../types/models";

const DB_NAME = "SmartRingAppDB";
const DB_VERSION = 1;
const STORE_NAME = "keyvalue";
const DATA_KEY = "sources";

const getDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    // Fallback for non-browser environments (e.g. testing)
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this environment."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(new Error(request.error?.message || "Fehler beim Öffnen der Datenbank"));
    };
  });
};

export const saveData = async (data: DataSources): Promise<void> => {
  const db = await getDB();
  const jsonStr = JSON.stringify(data);
  const compressed = pako.deflate(jsonStr);

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(compressed, DATA_KEY);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error(request.error?.message || "Fehler beim Speichern"));
  });
};

export const loadData = async (): Promise<DataSources | null> => {
  try {
    const db = await getDB();
    const compressedBytes = await new Promise<Uint8Array | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const request = store.get(DATA_KEY);

      request.onsuccess = () => resolve(request.result as Uint8Array | undefined);
      request.onerror = () => reject(new Error(request.error?.message || "Fehler beim Laden"));
    });

    if (!compressedBytes) {
      return null;
    }

    const decompressed = pako.inflate(compressedBytes, { to: "string" });
    return JSON.parse(decompressed) as DataSources;
  } catch {
    return null;
  }
};

export const clearData = async (): Promise<void> => {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(DATA_KEY);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(new Error(request.error?.message || "Fehler beim Löschen"));
  });
};

export const getRowKey = (row: DataRow): string => {
  if (row.id !== undefined && row.id !== null) {
    return `id:${row.id}`;
  }
  if (row.date_str !== undefined && row.index_str !== undefined && row.date_str !== null && row.index_str !== null) {
    return `date_index:${row.date_str}_${row.index_str}`;
  }
  if (row.date_str !== undefined && row.unix_time !== undefined && row.date_str !== null && row.unix_time !== null) {
    return `date_unix:${row.date_str}_${row.unix_time}`;
  }
  for (const k of ["zeitpunkt", "time", "timestamp", "unix_time"]) {
    if (row[k] !== undefined && row[k] !== null) {
      return `${k}:${row[k]}`;
    }
  }
  const sortedObj = Object.keys(row)
    .sort()
    .reduce((acc: Record<string, unknown>, key) => {
      acc[key] = row[key];
      return acc;
    }, {});
  return JSON.stringify(sortedObj);
};

export const mergeDataSources = (current: DataSources, incoming: DataSources): DataSources => {
  const merged: DataSources = { ...current };

  Object.entries(incoming).forEach(([key, incomingSource]) => {
    const currentSource = merged[key];

    if (!currentSource) {
      merged[key] = { ...incomingSource };
      return;
    }

    // Combine columns
    const columnsSet = new Set([...currentSource.columns, ...incomingSource.columns]);
    const mergedColumns = Array.from(columnsSet);

    // Merge rows with deduplication
    const seenRowKeys = new Set<string>();
    const mergedRows: DataRow[] = [];

    // Process current rows
    currentSource.rows.forEach((row) => {
      const rowKey = getRowKey(row);
      if (!seenRowKeys.has(rowKey)) {
        seenRowKeys.add(rowKey);
        mergedRows.push(row);
      }
    });

    // Process incoming rows
    incomingSource.rows.forEach((row) => {
      const rowKey = getRowKey(row);
      if (!seenRowKeys.has(rowKey)) {
        seenRowKeys.add(rowKey);
        mergedRows.push(row);
      }
    });

    merged[key] = {
      type: currentSource.type,
      columns: mergedColumns,
      rows: mergedRows,
      fileName: currentSource.fileName === incomingSource.fileName 
        ? currentSource.fileName 
        : `${currentSource.fileName}, ${incomingSource.fileName}`
    };
  });

  return merged;
};

export const exportData = async (): Promise<void> => {
  const db = await getDB();
  const compressedBytes = await new Promise<Uint8Array | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(DATA_KEY);

    request.onsuccess = () => resolve(request.result as Uint8Array | undefined);
    request.onerror = () => reject(new Error(request.error?.message || "Fehler beim Exportieren"));
  });

  if (!compressedBytes) {
    throw new Error("Keine Daten zum Exportieren vorhanden.");
  }

  const blob = new Blob([compressedBytes as BlobPart], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "smart-ring-data.sra";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const importData = async (file: File): Promise<DataSources> => {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Validate that it is indeed a valid pako-deflated JSON
  let jsonStr: string;
  try {
    jsonStr = pako.inflate(bytes, { to: "string" });
  } catch {
    throw new Error("Ungültiges Dateiformat. Bitte wähle eine gültige .sra Datei.");
  }

  let parsed: DataSources;
  try {
    parsed = JSON.parse(jsonStr) as DataSources;
  } catch {
    throw new Error("Dateiinhalte sind beschädigt.");
  }

  // Save the validated data
  await saveData(parsed);
  return parsed;
};
