import JSZip from "jszip";
import pako from "pako";
import initSqlJs from "sql.js";
import type { DataSources } from "../types/models";
import { transformBlaupunktSources } from "./dataTransform";

const textDecoder = new TextDecoder("utf-8");



interface SqlJsQueryResult {
  columns: string[];
  values: unknown[][];
}

interface SqlJsDatabase {
  exec: (sql: string) => SqlJsQueryResult[];
}

interface SqlJsStatic {
  Database: new (data?: Uint8Array) => SqlJsDatabase;
}

const initSqlLib = initSqlJs as unknown as (config?: { locateFile?: (file: string) => string }) => Promise<SqlJsStatic>;

const tryDecompressBackup = (uint8Array: Uint8Array): Uint8Array | null => {
  const candidates: Array<{ offset: number; type: "zlib" | "gzip" }> = [];
  for (let i = 0; i < Math.min(uint8Array.length - 2, 40000); i += 1) {
    const b0 = uint8Array[i];
    const b1 = uint8Array[i + 1];
    if (b0 === 0x78 && (b1 === 0x9c || b1 === 0xda || b1 === 0x01 || b1 === 0x5e)) {
      candidates.push({ offset: i, type: "zlib" });
    } else if (b0 === 0x1f && b1 === 0x8b) {
      candidates.push({ offset: i, type: "gzip" });
    }
  }

  for (const cand of candidates) {
    try {
      return pako.inflate(uint8Array.subarray(cand.offset));
    } catch {
      // Continue
    }
  }
  return null;
};

interface TarFile {
  name: string;
  data: Uint8Array;
  size: number;
}

const parseTar = (u8Array: Uint8Array): TarFile[] => {
  let offset = 0;
  const files: TarFile[] = [];
  while (offset < u8Array.length - 512) {
    const nameBytes = u8Array.subarray(offset, offset + 100);
    let name = "";
    for (let i = 0; i < 100; i += 1) {
      if (nameBytes[i] === 0) break;
      name += String.fromCharCode(nameBytes[i]);
    }

    if (!name) {
      offset += 512;
      continue;
    }

    const sizeBytes = u8Array.subarray(offset + 124, offset + 124 + 12);
    let sizeStr = "";
    for (let i = 0; i < 12; i += 1) {
      if (sizeBytes[i] === 0 || sizeBytes[i] === 32) continue;
      sizeStr += String.fromCharCode(sizeBytes[i]);
    }
    let size = parseInt(sizeStr.trim(), 8);
    if (Number.isNaN(size)) size = 0;

    const dataOffset = offset + 512;
    if (dataOffset + size <= u8Array.length) {
      const data = u8Array.subarray(dataOffset, dataOffset + size);
      files.push({ name, data, size });
    }

    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
};

const findJsonArraysInText = (str: string): Record<string, unknown>[][] => {
  const arrays: Record<string, unknown>[][] = [];

  const validateAndPush = (obj: unknown): boolean => {
    const arr = obj as unknown[];
    if (arr.length === 0) return false;
    if (typeof arr[0] === "object" && arr[0] !== null) {
      arrays.push(arr as Record<string, unknown>[]);
      return true;
    }
    if (typeof arr[0] === "string") {
      try {
        const parsedSub = arr.map((item) => JSON.parse(item as string) as Record<string, unknown>);
        if (typeof parsedSub[0] === "object" && parsedSub[0] !== null) {
          arrays.push(parsedSub);
          return true;
        }
      } catch {
        // Ignore
      }
    }
    return false;
  };

  const unescaped = str
    .replace(/&quot;/g, '"')
    .replace(/&amp;quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\\"/g, '"')
    .replace(/\\\\"/g, '"');

  let pos = 0;
  while ((pos = unescaped.indexOf("[", pos)) !== -1) {
    let depth = 0;
    let endPos = -1;
    for (let i = pos; i < unescaped.length; i += 1) {
      if (unescaped[i] === "[") depth += 1;
      else if (unescaped[i] === "]") {
        depth -= 1;
        if (depth === 0) {
          endPos = i;
          break;
        }
      }
    }
    if (endPos !== -1) {
      const candidate = unescaped.substring(pos, endPos + 1);
      try {
        const parsed = JSON.parse(candidate) as unknown;
        validateAndPush(parsed);
      } catch {
        try {
          const relaxed = candidate.replace(/,\s*\]/, "]");
          const parsed = JSON.parse(relaxed) as unknown;
          validateAndPush(parsed);
        } catch {
          // Ignore
        }
      }
      pos = endPos + 1;
    } else {
      pos += 1;
    }
  }

  if (arrays.length === 0) {
    const individualObjects: Record<string, unknown>[] = [];
    let curlyPos = 0;
    while ((curlyPos = unescaped.indexOf("{", curlyPos)) !== -1) {
      let depth = 0;
      let endPos = -1;
      for (let i = curlyPos; i < unescaped.length; i += 1) {
        if (unescaped[i] === "{") depth += 1;
        else if (unescaped[i] === "}") {
          depth -= 1;
          if (depth === 0) {
            endPos = i;
            break;
          }
        }
      }
      if (endPos !== -1) {
        const candidate = unescaped.substring(curlyPos, endPos + 1);
        try {
          const parsed = JSON.parse(candidate) as Record<string, unknown>;
          individualObjects.push(parsed);
        } catch {
          // Ignore
        }
        curlyPos = endPos + 1;
      } else {
        curlyPos += 1;
      }
    }

    if (individualObjects.length > 0) {
      const schemas: Record<string, Record<string, unknown>[]> = {};
      individualObjects.forEach((obj) => {
        const keys = Object.keys(obj).sort().join(",");
        if (keys) {
          if (!schemas[keys]) schemas[keys] = [];
          schemas[keys].push(obj);
        }
      });

      Object.keys(schemas).forEach((schema) => {
        if (schemas[schema].length >= 3) {
          arrays.push(schemas[schema]);
        }
      });
    }
  }

  return arrays;
};

const decompressIfNeeded = (val: unknown): unknown => {
  if (typeof val === "string" && val.startsWith("H4sI")) {
    try {
      const binaryString = atob(val);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const decompressed = pako.inflate(bytes);
      const text = new TextDecoder("utf-8").decode(decompressed);
      try {
        return JSON.parse(text);
      } catch {
        return text.replace(/[^\x20-\x7E\r\n\t]/g, "");
      }
    } catch {
      return val;
    }
  }
  return val;
};

const normalizeRows = (rows: Record<string, unknown>[]): Record<string, string | number | null>[] => {
  return rows.map((row) => {
    const normalized: Record<string, string | number | null> = {};
    Object.entries(row).forEach(([key, value]) => {
      const decompressed = decompressIfNeeded(value);
      if (typeof decompressed === "number" || typeof decompressed === "string" || decompressed === null) {
        normalized[key] = decompressed;
      } else {
        const isDecompressed = value !== decompressed;
        normalized[key] = isDecompressed ? JSON.stringify(decompressed, null, 2) : JSON.stringify(decompressed);
      }
    });
    return normalized;
  });
};

const sourceCountMapping: Record<string, string> = {
  heart_rate: "Herzfrequenz (Backup)",
  hrv: "HRV (Backup)",
  steps: "Schritte (Backup)",
  sleep: "Schlaf (Backup)",
  spo2: "Sauerstoffsättigung (Backup)"
};

let SQL: SqlJsStatic | null = null;
export const initSQL = async (): Promise<SqlJsStatic> => {
  if (!SQL) {
    const prefix = `${import.meta.env.BASE_URL || ""}/`.replace(/\/+$/, "/");
    SQL = await initSqlLib({
      locateFile: (file) => `${prefix}${file}`
    });
  }
  return SQL;
};

const IGNORED_EXTENSIONS = new Set([
  "apk", "so", "png", "jpg", "jpeg", "gif", "pma", "bin", "zip", "tar", "gz", "pdf",
  "odex", "vdex", "jar", "assets", "ogg", "mp3", "wav", "webp"
]);

const scanAndExtractDataSources = (
  files: Array<{ name: string; data: Uint8Array }>,
  SQLInstance: SqlJsStatic
): DataSources => {
  const sources: DataSources = {};

  for (const file of files) {
    const name = file.name;
    // 1. Suche nach SQLite Datenbanken
    if (file.data.length > 15 && textDecoder.decode(file.data.subarray(0, 15)).startsWith("SQLite format")) {
      try {
        const db = new SQLInstance.Database(file.data);
        const queryResult = db.exec("SELECT name FROM sqlite_master WHERE type='table';");
        if (queryResult.length > 0) {
          const tables = queryResult[0].values
            .map((row) => String(row[0]))
            .filter((n) => !n.startsWith("sqlite_"));

          tables.forEach((tbl) => {
            try {
              const tableQuery = db.exec(`SELECT * FROM [${tbl}] LIMIT 2000;`);
              if (tableQuery.length > 0) {
                const cols = tableQuery[0].columns;
                const rows = tableQuery[0].values.map((val) => {
                  const rowObj: Record<string, unknown> = {};
                  cols.forEach((col, idx) => {
                    rowObj[col] = val[idx] ?? null;
                  });
                  return rowObj;
                });
                sources[`DB: ${tbl}`] = {
                  type: "sqlite",
                  columns: cols,
                  rows: normalizeRows(rows),
                  fileName: name.substring(name.lastIndexOf("/") + 1)
                };
              }
            } catch {
              // Ignore
            }
          });
        }
      } catch (e) {
        console.error("Fehler beim SQLite Parsing", e);
      }
    } else {
      const parts = name.split(".");
      const ext = parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
      if (file.data.length > 5 * 1024 * 1024 || (ext && IGNORED_EXTENSIONS.has(ext))) {
        continue;
      }
      // 2. Suche nach XML- oder JSON-Daten
      try {
        const text = textDecoder.decode(file.data);
        const foundArrays = findJsonArraysInText(text);

        foundArrays.forEach((arr, idx) => {
          const cols = Object.keys(arr[0]);
          const baseName = name.substring(name.lastIndexOf("/") + 1).replace(/\.[^/.]+$/, "");

          let tableDisplayName = `Satz: ${baseName}`;
          if (sourceCountMapping[baseName]) {
            tableDisplayName = sourceCountMapping[baseName];
          } else if (cols.includes("puls_bpm") || cols.includes("heart_rate") || cols.includes("bpm")) {
            tableDisplayName = "Herzfrequenz (Puls)";
          } else if (cols.includes("schritte") || cols.includes("steps")) {
            tableDisplayName = "Schrittzähler";
          } else if (idx > 0) {
            tableDisplayName += ` (Satz ${idx + 1})`;
          }

          sources[tableDisplayName] = {
            type: "json",
            columns: cols,
            rows: normalizeRows(arr),
            fileName: name.substring(name.lastIndexOf("/") + 1)
          };
        });
      } catch {
        // Keine Textdatei / Parsing-Fehler
      }
    }
  }

  return sources;
};

export const parseBakOrDbFile = (
  u8Array: Uint8Array,
  filename: string,
  SQLInstance: SqlJsStatic
): DataSources => {
  // Checke ob direkte SQLite-Datenbank
  const headerString = u8Array.length > 15 ? textDecoder.decode(u8Array.subarray(0, 15)) : "";
  if (headerString.startsWith("SQLite format")) {
    const sources: DataSources = {};
    try {
      const db = new SQLInstance.Database(u8Array);
      const queryResult = db.exec("SELECT name FROM sqlite_master WHERE type='table';");
      if (queryResult.length > 0) {
        const tables = queryResult[0].values
          .map((row) => String(row[0]))
          .filter((n) => !n.startsWith("sqlite_"));

        tables.forEach((tbl) => {
          try {
            const tableQuery = db.exec(`SELECT * FROM [${tbl}] LIMIT 2000;`);
            if (tableQuery.length > 0) {
              const cols = tableQuery[0].columns;
              const rows = tableQuery[0].values.map((val) => {
                const rowObj: Record<string, unknown> = {};
                cols.forEach((col, idx) => {
                  rowObj[col] = val[idx] ?? null;
                });
                return rowObj;
              });
              sources[`DB: ${tbl}`] = {
                type: "sqlite",
                columns: cols,
                rows: normalizeRows(rows),
                fileName: "Lokale SQL-DB"
              };
            }
          } catch {
            // Ignore
          }
        });
      }
    } catch (err) {
      console.error("SQLite Direct Parsing Fehler", err);
    }
    if (Object.keys(sources).length === 0) {
      throw new Error(
        "Kompression oder Dateistruktur nicht lesbar. Stelle sicher, dass das Xiaomi-Backup unverschluesselt (ohne Passwort) erstellt wurde."
      );
    }
    return sources;
  }

  let tarBytes: Uint8Array | null = null;
  const headerChunk = textDecoder.decode(u8Array.subarray(0, Math.min(u8Array.length, 10000)));

  if (headerChunk.includes("ANDROID BACKUP")) {
    const lines = headerChunk.split("\n");
    const abLineIdx = lines.findIndex((l) => l.includes("ANDROID BACKUP"));
    const compressed = lines[abLineIdx + 2]?.trim();
    const algorithm = lines[abLineIdx + 3]?.trim() || "none";

    const encoder = new TextEncoder();
    const searchBytes = encoder.encode(algorithm);

    let keyIdx = -1;
    for (let i = 0; i < Math.min(u8Array.length - searchBytes.length, 10000); i += 1) {
      let match = true;
      for (let j = 0; j < searchBytes.length; j += 1) {
        if (u8Array[i + j] !== searchBytes[j]) {
          match = false;
          break;
        }
      }
      if (match) {
        keyIdx = i;
        break;
      }
    }

    if (keyIdx !== -1) {
      let tarOffset = keyIdx + searchBytes.length;
      while (tarOffset < u8Array.length && (u8Array[tarOffset] === 10 || u8Array[tarOffset] === 13)) {
        tarOffset += 1;
      }
      const rawTarData = u8Array.subarray(tarOffset);

      if (compressed === "1" || algorithm === "deflate") {
        tarBytes = pako.inflate(rawTarData);
      } else {
        tarBytes = rawTarData;
      }
    }
  }

  if (!tarBytes) {
    const decomp = tryDecompressBackup(u8Array);
    if (decomp) tarBytes = decomp;
  }

  if (!tarBytes) {
    if (u8Array.length > 262 && textDecoder.decode(u8Array.subarray(257, 262)).includes("ustar")) {
      tarBytes = u8Array;
    }
  }

  if (!tarBytes) {
    tarBytes = u8Array;
  }

  const extractedFiles = parseTar(tarBytes);
  const filesToScan = extractedFiles.length > 0 ? extractedFiles : [{ name: filename, data: tarBytes }];

  const sources = scanAndExtractDataSources(filesToScan, SQLInstance);
  if (Object.keys(sources).length === 0) {
    throw new Error(
      "Kompression oder Dateistruktur nicht lesbar. Stelle sicher, dass das Xiaomi-Backup unverschluesselt (ohne Passwort) erstellt wurde."
    );
  }

  return sources;
};

export const executeParseBackup = async (
  bytes: Uint8Array,
  filename: string,
  SQLInstance: SqlJsStatic
): Promise<DataSources> => {
  const lowercaseName = filename.toLowerCase();

  if (lowercaseName.endsWith(".zip")) {
    const zip = await JSZip.loadAsync(bytes);
    const foundEntries: JSZip.JSZipObject[] = [];
    zip.forEach((_relativePath, zipEntry) => {
      if (!zipEntry.dir) {
        foundEntries.push(zipEntry);
      }
    });

    if (foundEntries.length === 0) {
      throw new Error("Das ZIP-Archiv ist leer.");
    }

    let bakFileEntry = foundEntries.find((entry) => entry.name.toLowerCase().endsWith(".bak"));
    if (!bakFileEntry) {
      bakFileEntry = foundEntries.find((entry) =>
        entry.name.toLowerCase().endsWith(".db") || entry.name.toLowerCase().endsWith(".sqlite")
      );
    }
    if (!bakFileEntry) {
      bakFileEntry = foundEntries.find((entry) =>
        entry.name.toLowerCase().includes("com.ring.blaupunk") &&
        !entry.name.endsWith(".xml") &&
        !entry.name.endsWith(".split")
      );
    }

    if (!bakFileEntry) {
      throw new Error("Keine passende Backup- oder Datenbank-Datei im ZIP gefunden.");
    }

    const bakBytes = await bakFileEntry.async("uint8array");
    const rawSources = parseBakOrDbFile(bakBytes, bakFileEntry.name, SQLInstance);
    return transformBlaupunktSources(rawSources);
  }

  const rawSources = parseBakOrDbFile(bytes, filename, SQLInstance);
  return transformBlaupunktSources(rawSources);
};

interface WorkerResponse {
  success: boolean;
  data?: DataSources;
  error?: string;
}

export const parseBackupFile = async (file: File): Promise<DataSources> => {
  const bytes = new Uint8Array(await file.arrayBuffer());

  if (typeof Worker !== "undefined") {
    return new Promise<DataSources>((resolve, reject) => {
      const worker = new Worker(new URL("./parser.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
        worker.terminate();
        if (e.data.success && e.data.data) {
          resolve(transformBlaupunktSources(e.data.data));
        } else {
          reject(new Error(e.data.error || "Unbekannter Fehler"));
        }
      };
      worker.onerror = (e: ErrorEvent) => {
        worker.terminate();
        reject(new Error(e.message || "Fehler im Web Worker"));
      };
      worker.postMessage({ bytes: bytes.buffer, filename: file.name }, [bytes.buffer]);
    });
  }

  const SQLInstance = await initSQL();
  return executeParseBackup(bytes, file.name, SQLInstance);
};
