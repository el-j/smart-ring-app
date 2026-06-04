import { describe, it, expect, vi, beforeEach } from "vitest";
import { parseBackupFile, executeParseBackup, initSQL } from "../utils/parser";
import JSZip from "jszip";
import pako from "pako";

class MockWorker {
  onmessage: any = null;
  onerror: any = null;
  constructor(public url: string, public options?: any) {}
  postMessage(data: any) {
    setTimeout(() => {
      (async () => {
        try {
          const SQLInstance = await initSQL();
          const result = await executeParseBackup(new Uint8Array(data.bytes), data.filename, SQLInstance);
          if (this.onmessage) {
            this.onmessage({ data: { success: true, data: result } });
          }
        } catch (err: any) {
          if (this.onmessage) {
            this.onmessage({ data: { success: false, error: err.message } });
          }
        }
      })().catch(console.error);
    }, 0);
  }
  terminate() {}
}

globalThis.Worker = MockWorker as any;
(import.meta.env as any).BASE_URL = "";

// Override File constructor type locally to avoid SharedArrayBuffer typescript mismatch
const File = globalThis.File as new (fileBits: any[], fileName: string, options?: FilePropertyBag) => File;

// Mock sql.js constructor properly using a class
let mockDatabaseShouldThrow = false;

vi.mock("sql.js", () => {
  return {
    default: vi.fn(async (config?: { locateFile?: (file: string) => string }) => {
      if (config && typeof config.locateFile === "function") {
        config.locateFile("sql-wasm.wasm");
      }
      return {
        Database: class {
          constructor() {
            if (mockDatabaseShouldThrow) {
              throw new Error("Corrupt DB file");
            }
          }
          exec(sql: string) {
            if (sql.includes("sqlite_master")) {
              return [{ values: [["test_table"], ["empty_table"]] }];
            }
            if (sql.includes("test_table")) {
              return [
                {
                  columns: ["id", "zeitpunkt", "puls_bpm"],
                  values: [[1, "12:00:00", null]]
                }
              ];
            }
            if (sql.includes("empty_table")) {
              return [];
            }
            return [];
          }
        }
      };
    })
  };
});

describe("backup parser utility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDatabaseShouldThrow = false;
  });

  const createTarBytes = (files: Array<{ name: string; content: Uint8Array }>): Uint8Array => {
    const blocks: Uint8Array[] = [];
    files.forEach((file) => {
      const header = new Uint8Array(512);
      for (let i = 0; i < Math.min(file.name.length, 100); i++) {
        header[i] = file.name.charCodeAt(i);
      }
      const magic = "ustar";
      for (let i = 0; i < magic.length; i++) {
        header[257 + i] = magic.charCodeAt(i);
      }
      const sizeStr = file.content.length.toString(8).padStart(11, "0") + " ";
      for (let i = 0; i < 12; i++) {
        header[124 + i] = sizeStr.charCodeAt(i);
      }
      blocks.push(header);

      const contentBytes = new Uint8Array(Math.ceil(file.content.length / 512) * 512);
      contentBytes.set(file.content);
      blocks.push(contentBytes);
    });

    // Add 1024 bytes of zeros (2 blocks of 512 zeros) as end of archive marker
    // This will trigger the `if (!name)` block to be covered in `parseTar`
    blocks.push(new Uint8Array(1024));

    const totalLen = blocks.reduce((acc, b) => acc + b.length, 0);
    const tar = new Uint8Array(totalLen);
    let offset = 0;
    blocks.forEach((b) => {
      tar.set(b, offset);
      offset += b.length;
    });
    return tar;
  };

  it("parses direct SQLite files successfully", async () => {
    const magic = new TextEncoder().encode("SQLite format 3\0");
    const dbBytes = new Uint8Array(50);
    dbBytes.set(magic);

    const file = new File([dbBytes], "test.db", { type: "application/x-sqlite3" });
    const result = await parseBackupFile(file);

    expect(result["DB: test_table"]).toBeDefined();
    expect(result["DB: test_table"].type).toBe("sqlite");
    expect(result["DB: test_table"].columns).toEqual(["id", "zeitpunkt", "puls_bpm"]);
    expect(result["DB: test_table"].rows).toEqual([{ id: 1, zeitpunkt: "12:00:00", puls_bpm: null }]);
  });

  it("handles corrupt direct SQLite files by logging and returning empty", async () => {
    mockDatabaseShouldThrow = true;
    const magic = new TextEncoder().encode("SQLite format 3\0");
    const dbBytes = new Uint8Array(50);
    dbBytes.set(magic);

    const file = new File([dbBytes], "corrupt.db", { type: "application/x-sqlite3" });
    await expect(parseBackupFile(file)).rejects.toThrow(
      "Kompression oder Dateistruktur nicht lesbar"
    );
  });

  it("parses direct JSON/text files successfully using bracket parsing", async () => {
    const textData = `some prefix [ {"a":"12:00", "b":75, "c":1, "d":"Live"} ] suffix`;
    const bytes = new TextEncoder().encode(textData);

    const file = new File([bytes], "heart_rate.json");
    const result = await parseBackupFile(file);

    expect(result["Herzfrequenz (Backup)"]).toBeDefined();
    expect(result["Herzfrequenz (Backup)"].type).toBe("json");
    expect(result["Herzfrequenz (Backup)"].columns).toEqual(["a", "b", "c", "d"]);
    expect(result["Herzfrequenz (Backup)"].rows).toEqual([{ a: "12:00", b: 75, c: 1, d: "Live" }]);
  });

  it("extracts and parses files from a ZIP archive", async () => {
    const zip = new JSZip();
    zip.file("heart_rate.bak", `[ {"a":"12:00", "b":80} ]`);
    const zipBytes = await zip.generateAsync({ type: "uint8array" });

    const file = new File([zipBytes], "backup.zip", { type: "application/zip" });
    const result = await parseBackupFile(file);

    expect(result["Herzfrequenz (Backup)"]).toBeDefined();
    expect(result["Herzfrequenz (Backup)"].type).toBe("json");
    expect(result["Herzfrequenz (Backup)"].rows).toEqual([{ a: "12:00", b: 80 }]);
  });

  it("parses Android Backup (.bak) with compressed deflate stream", async () => {
    const tarData = createTarBytes([
      { name: "steps.json", content: new TextEncoder().encode(`[{"a":"13:00","b":200}]`) }
    ]);
    const compressedTar = pako.deflate(tarData);

    const header = "ANDROID BACKUP\n1\n1\ndeflate\n";
    const headerBytes = new TextEncoder().encode(header);

    const backupBytes = new Uint8Array(headerBytes.length + compressedTar.length);
    backupBytes.set(headerBytes);
    backupBytes.set(compressedTar, headerBytes.length);

    const file = new File([backupBytes], "backup.bak");
    const result = await parseBackupFile(file);

    expect(result["Schritte (Backup)"]).toBeDefined();
    expect(result["Schritte (Backup)"].rows).toEqual([{ a: "13:00", b: 200 }]);
  });

  it("parses Android Backup (.bak) uncompressed", async () => {
    const tarData = createTarBytes([
      { name: "hrv.json", content: new TextEncoder().encode(`[{"a":"14:00","b":55}]`) }
    ]);

    const header = "ANDROID BACKUP\n1\n0\nnone\n";
    const headerBytes = new TextEncoder().encode(header);

    const backupBytes = new Uint8Array(headerBytes.length + tarData.length);
    backupBytes.set(headerBytes);
    backupBytes.set(tarData, headerBytes.length);

    const file = new File([backupBytes], "backup.bak");
    const result = await parseBackupFile(file);

    expect(result["HRV (Backup)"]).toBeDefined();
    expect(result["HRV (Backup)"].rows).toEqual([{ a: "14:00", b: 55 }]);
  });

  it("brute-forces deflate decompression candidates", async () => {
    const tarData = createTarBytes([
      { name: "sleep.json", content: new TextEncoder().encode(`[{"a":"23:00","b":12}]`) }
    ]);
    const compressedTar = pako.deflate(tarData);

    const backupBytes = new Uint8Array(10 + compressedTar.length);
    backupBytes.set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    backupBytes.set(compressedTar, 10);

    const file = new File([backupBytes], "corrupt-header.bak");
    const result = await parseBackupFile(file);

    expect(result["Schlaf (Backup)"]).toBeDefined();
    expect(result["Schlaf (Backup)"].rows).toEqual([{ a: "23:00", b: 12 }]);
  });

  it("parses direct uncompressed TAR file", async () => {
    const tarData = createTarBytes([
      { name: "spo2.json", content: new TextEncoder().encode(`[{"a":"10:00","b":98}]`) }
    ]);

    const file = new File([tarData], "direct-archive.tar");
    const result = await parseBackupFile(file);

    expect(result["Sauerstoffsättigung (Backup)"]).toBeDefined();
    expect(result["Sauerstoffsättigung (Backup)"].rows).toEqual([{ a: "10:00", b: 98 }]);
  });

  it("parses GZIP compressed backup data", async () => {
    const tarData = createTarBytes([
      { name: "heart_rate.json", content: new TextEncoder().encode(`[{"a":"11:00","b":88}]`) }
    ]);
    const gzipTar = pako.gzip(tarData);

    // Prepended with some offset to test brute-force gzip candidate search
    const backupBytes = new Uint8Array(5 + gzipTar.length);
    backupBytes.set([0, 0, 0, 0, 0]);
    backupBytes.set(gzipTar, 5);

    const file = new File([backupBytes], "backup.tar.gz");
    const result = await parseBackupFile(file);

    expect(result["Herzfrequenz (Backup)"]).toBeDefined();
    expect(result["Herzfrequenz (Backup)"].rows).toEqual([{ a: "11:00", b: 88 }]);
  });

  it("identifies tables by column names steps and schritte", async () => {
    const textData = `[ {"steps": 5000} ]`;
    const bytes = new TextEncoder().encode(textData);

    const file = new File([bytes], "my_steps_file.json");
    const result = await parseBackupFile(file);

    expect(result["Schrittzähler"]).toBeDefined();
    expect(result["Schrittzähler"].rows).toEqual([{ steps: 5000 }]);
  });

  it("handles multiple JSON arrays in a single text file", async () => {
    const textData = `array1 [ {"a":1} ] array2 [ {"b":2} ]`;
    const bytes = new TextEncoder().encode(textData);

    const file = new File([bytes], "multi_array.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: multi_array"]).toBeDefined();
    expect(result["Satz: multi_array"].rows).toEqual([{ a: 1 }]);
    expect(result["Satz: multi_array (Satz 2)"]).toBeDefined();
    expect(result["Satz: multi_array (Satz 2)"].rows).toEqual([{ b: 2 }]);
  });

  it("falls back to raw JSON array extraction if TAR header is missing", async () => {
    const textData = `[ {"a":"09:00", "b":99} ]`;
    const bytes = new TextEncoder().encode(textData);

    const file = new File([bytes], "raw.txt");
    const result = await parseBackupFile(file);

    expect(result["Satz: raw"]).toBeDefined();
    expect(result["Satz: raw"].rows).toEqual([{ a: "09:00", b: 99 }]);
  });

  it("throws error for completely unreadable file structures", async () => {
    const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const file = new File([bytes], "unreadable.bin");

    await expect(parseBackupFile(file)).rejects.toThrow(
      "Kompression oder Dateistruktur nicht lesbar"
    );
  });

  it("throws error for empty zip files", async () => {
    const zip = new JSZip();
    const zipBytes = await zip.generateAsync({ type: "uint8array" });

    const file = new File([zipBytes], "empty.zip", { type: "application/zip" });
    await expect(parseBackupFile(file)).rejects.toThrow("Das ZIP-Archiv ist leer.");
  });

  it("throws error for zip files with no matching entry", async () => {
    const zip = new JSZip();
    zip.file("unrelated.png", new Uint8Array([0, 0, 0]));
    const zipBytes = await zip.generateAsync({ type: "uint8array" });

    const file = new File([zipBytes], "unrelated.zip", { type: "application/zip" });
    await expect(parseBackupFile(file)).rejects.toThrow(
      "Keine passende Backup- oder Datenbank-Datei im ZIP gefunden."
    );
  });

  it("parses TAR file containing SQLite database file inside it", async () => {
    const magic = new TextEncoder().encode("SQLite format 3\0");
    const dbBytes = new Uint8Array(50);
    dbBytes.set(magic);

    const tarData = createTarBytes([
      { name: "my_ring_data.db", content: dbBytes }
    ]);

    const file = new File([tarData], "backup.tar");
    const result = await parseBackupFile(file);

    expect(result["DB: test_table"]).toBeDefined();
    expect(result["DB: test_table"].type).toBe("sqlite");
    expect(result["DB: test_table"].columns).toEqual(["id", "zeitpunkt", "puls_bpm"]);
  });

  it("handles corrupt SQLite database files inside TAR by logging error", async () => {
    mockDatabaseShouldThrow = true;
    const magic = new TextEncoder().encode("SQLite format 3\0");
    const dbBytes = new Uint8Array(50);
    dbBytes.set(magic);

    const tarData = createTarBytes([
      { name: "corrupt_inside.db", content: dbBytes },
      { name: "heart_rate.json", content: new TextEncoder().encode(`[{"a":"12:00","b":70}]`) }
    ]);

    const file = new File([tarData], "backup.tar");
    const result = await parseBackupFile(file);

    expect(result["Herzfrequenz (Backup)"]).toBeDefined();
    expect(result["DB: test_table"]).toBeUndefined();
  });

  it("translates table display name to Herzfrequenz (Puls) for unknown filename with heart rate columns", async () => {
    const textData = `[ {"puls_bpm": 72} ]`;
    const bytes = new TextEncoder().encode(textData);

    const file = new File([bytes], "random_unknown_filename.json");
    const result = await parseBackupFile(file);

    expect(result["Herzfrequenz (Puls)"]).toBeDefined();
    expect(result["Herzfrequenz (Puls)"].rows).toEqual([{ puls_bpm: 72 }]);
  });

  it("extracts and parses files from a ZIP archive falling back to .db/.sqlite", async () => {
    const zip = new JSZip();
    zip.file("heart_rate.sqlite", `[ {"a":"12:00", "b":85} ]`);
    const zipBytes = await zip.generateAsync({ type: "uint8array" });

    const file = new File([zipBytes], "backup.zip", { type: "application/zip" });
    const result = await parseBackupFile(file);

    expect(result["Herzfrequenz (Backup)"]).toBeDefined();
    expect(result["Herzfrequenz (Backup)"].rows).toEqual([{ a: "12:00", b: 85 }]);
  });

  it("extracts and parses files from a ZIP archive falling back to com.ring.blaupunk name matching", async () => {
    const zip = new JSZip();
    zip.file("com.ring.blaupunkt.rawdata", `[ {"a":"12:00", "b":90} ]`);
    const zipBytes = await zip.generateAsync({ type: "uint8array" });

    const file = new File([zipBytes], "backup.zip", { type: "application/zip" });
    const result = await parseBackupFile(file);

    expect(result["Satz: com.ring.blaupunkt"]).toBeDefined();
    expect(result["Satz: com.ring.blaupunkt"].rows).toEqual([{ a: "12:00", b: 90 }]);
  });

  it("parses text files containing multiple individual JSON objects by schema grouping", async () => {
    const textData = `
      {"a": 1, "b": "x"}
      {"a": 2, "b": "y"}
      {"a": 3, "b": "z"}
    `;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "raw_logs.txt");
    const result = await parseBackupFile(file);

    expect(result["Satz: raw_logs"]).toBeDefined();
    expect(result["Satz: raw_logs"].rows).toEqual([
      { a: 1, b: "x" },
      { a: 2, b: "y" },
      { a: 3, b: "z" }
    ]);
  });

  it("normalizes nested JSON arrays or objects in normalizeRows", async () => {
    const textData = `[ {"a": 1, "nested": [1, 2, 3]} ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "nested.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: nested"]).toBeDefined();
    expect(result["Satz: nested"].rows).toEqual([{ a: 1, nested: "[1,2,3]" }]);
  });

  it("covers trailing comma and unmatched bracket fallbacks", async () => {
    const textData = `[ {"a":1}, ] and unmatched [`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "fallback1.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: fallback1"]).toBeDefined();
    expect(result["Satz: fallback1"].rows).toEqual([{ a: 1 }]);
  });

  it("covers unmatched curly brace fallback", async () => {
    const textData = `
      {"a": 1}
      {"a": 2}
      {"a": 3}
      {"b": 99}
      {"c": {"nested": 1}}
      {}
      unmatched {
    `;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "fallback2.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: fallback2"]).toBeDefined();
    expect(result["Satz: fallback2"].rows.length).toBe(3);
  });

  it("parses JSON array of stringified JSON strings", async () => {
    const textData = `[ "{\\\\"a\\\\": 1}", "{\\\\"a\\\\": 2}" ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "stringified.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: stringified"]).toBeDefined();
    expect(result["Satz: stringified"].rows).toEqual([{ a: 1 }, { a: 2 }]);
  });

  it("ignores JSON array of non-JSON strings", async () => {
    const textData = `[ "hello", "world" ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "plain_strings.json");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("extracts array nested inside a root JSON object", async () => {
    const textData = `{ "status": "ok", "items": [ {"a": 1}, {"a": 2} ] }`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "nested_array.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: nested_array"]).toBeDefined();
    expect(result["Satz: nested_array"].rows).toEqual([{ a: 1 }, { a: 2 }]);
  });

  it("ignores falsey JSON values", async () => {
    const textData = `null`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "null_val.json");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("ignores empty JSON arrays", async () => {
    const textData = `[]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "empty_arr.json");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("handles Android Backup with invalid key index (missing search bytes)", async () => {
    const textData = "ANDROID BACKUP\n1\n1\n";
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "missing_key.bak");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("handles Android Backup with missing algorithm defaulting to none", async () => {
    const tarData = createTarBytes([
      { name: "hrv.json", content: new TextEncoder().encode(`[{"a":"14:00","b":55}]`) }
    ]);

    const header = "ANDROID BACKUP\n1\n0\n";
    const headerBytes = new TextEncoder().encode(header);
    const searchBytes = new TextEncoder().encode("none\n");

    const backupBytes = new Uint8Array(headerBytes.length + searchBytes.length + tarData.length);
    backupBytes.set(headerBytes);
    backupBytes.set(searchBytes, headerBytes.length);
    backupBytes.set(tarData, headerBytes.length + searchBytes.length);

    const file = new File([backupBytes], "backup-default.bak");
    const result = await parseBackupFile(file);

    expect(result["HRV (Backup)"]).toBeDefined();
  });

  it("ignores directory entries in ZIP files", async () => {
    const zip = new JSZip();
    zip.folder("my_folder");
    zip.file("heart_rate.bak", `[ {"a":"12:00", "b":80} ]`);
    const zipBytes = await zip.generateAsync({ type: "uint8array" });

    const file = new File([zipBytes], "backup.zip", { type: "application/zip" });
    const result = await parseBackupFile(file);

    expect(result["Herzfrequenz (Backup)"]).toBeDefined();
  });

  it("ignores JSON array of numbers", async () => {
    const textData = `[ 123 ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "numbers.json");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("ignores TAR file entry with invalid/NaN size", async () => {
    const header = new Uint8Array(1024);
    const name = "heart_rate.json";
    for (let i = 0; i < name.length; i++) {
      header[i] = name.charCodeAt(i);
    }
    const magic = "ustar";
    for (let i = 0; i < magic.length; i++) {
      header[257 + i] = magic.charCodeAt(i);
    }
    const sizeStr = "abcdefghijkl";
    for (let i = 0; i < 12; i++) {
      header[124 + i] = sizeStr.charCodeAt(i);
    }

    const file = new File([header], "nan_size.tar");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("ignores truncated TAR entries where data offset exceeds length", async () => {
    const header = new Uint8Array(1024);
    const name = "heart_rate.json";
    for (let i = 0; i < name.length; i++) {
      header[i] = name.charCodeAt(i);
    }
    const magic = "ustar";
    for (let i = 0; i < magic.length; i++) {
      header[257 + i] = magic.charCodeAt(i);
    }
    const sizeStr = "00000001750 ";
    for (let i = 0; i < 12; i++) {
      header[124 + i] = sizeStr.charCodeAt(i);
    }

    const file = new File([header], "truncated.tar");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("covers fallback main-thread parsing when Worker is undefined", async () => {
    const originalWorker = globalThis.Worker;
    (globalThis as any).Worker = undefined;
    try {
      const textData = `[ {"a":"12:00", "b":75} ]`;
      const bytes = new TextEncoder().encode(textData);
      const file = new File([bytes], "heart_rate.json");
      const result = await parseBackupFile(file);
      expect(result["Herzfrequenz (Backup)"]).toBeDefined();
    } finally {
      globalThis.Worker = originalWorker;
    }
  });

  it("handles worker onerror event", async () => {
    class ErrorWorker {
      onmessage: any = null;
      onerror: any = null;
      postMessage() {
        setTimeout(() => {
          if (this.onerror) {
            this.onerror({ message: "Worker crashed" });
          }
        }, 0);
      }
      terminate() {}
    }
    const originalWorker = globalThis.Worker;
    globalThis.Worker = ErrorWorker as any;
    try {
      const file = new File([new Uint8Array([1, 2, 3])], "error.json");
      await expect(parseBackupFile(file)).rejects.toThrow("Worker crashed");
    } finally {
      globalThis.Worker = originalWorker;
    }
  });

  it("handles worker onerror event with empty message", async () => {
    class ErrorWorker {
      onmessage: any = null;
      onerror: any = null;
      postMessage() {
        setTimeout(() => {
          if (this.onerror) {
            this.onerror({});
          }
        }, 0);
      }
      terminate() {}
    }
    const originalWorker = globalThis.Worker;
    globalThis.Worker = ErrorWorker as any;
    try {
      const file = new File([new Uint8Array([1, 2, 3])], "error.json");
      await expect(parseBackupFile(file)).rejects.toThrow("Fehler im Web Worker");
    } finally {
      globalThis.Worker = originalWorker;
    }
  });

  it("ignores large JSON files inside TAR", async () => {
    const largeContent = new Uint8Array(6 * 1024 * 1024); // 6 MB
    const tarData = createTarBytes([
      { name: "large.json", content: largeContent }
    ]);
    const file = new File([tarData], "large-archive.tar");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("ignores files inside TAR with ignored extensions", async () => {
    const tarData = createTarBytes([
      { name: "image.png", content: new Uint8Array([1, 2, 3]) }
    ]);
    const file = new File([tarData], "png-archive.tar");
    await expect(parseBackupFile(file)).rejects.toThrow("Kompression oder Dateistruktur nicht lesbar");
  });

  it("parses text file with no extension", async () => {
    const textData = `[ {"a":1} ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "noextension");
    const result = await parseBackupFile(file);
    expect(result["Satz: noextension"]).toBeDefined();
    expect(result["Satz: noextension"].rows).toEqual([{ a: 1 }]);
  });

  it("handles worker error with missing error message", async () => {
    class ErrorWorker {
      onmessage: any = null;
      onerror: any = null;
      postMessage() {
        setTimeout(() => {
          if (this.onmessage) {
            this.onmessage({ data: { success: false } });
          }
        }, 0);
      }
      terminate() {}
    }
    const originalWorker = globalThis.Worker;
    globalThis.Worker = ErrorWorker as any;
    try {
      const file = new File([new Uint8Array([1, 2, 3])], "error.json");
      await expect(parseBackupFile(file)).rejects.toThrow("Unbekannter Fehler");
    } finally {
      globalThis.Worker = originalWorker;
    }
  });

  it("automatically decompresses gzipped base64 JSON values", async () => {
    const rawObject = { message: "hello world", count: 42 };
    const jsonStr = JSON.stringify(rawObject);
    const compressed = pako.gzip(new TextEncoder().encode(jsonStr));
    const base64Str = btoa(String.fromCharCode(...compressed));

    const textData = `[ {"data": "${base64Str}"} ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "gzip_json.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: gzip_json"]).toBeDefined();
    const normalizedRow = result["Satz: gzip_json"].rows[0];
    expect(normalizedRow.data).toContain("hello world");
    expect(normalizedRow.data).toContain("42");
  });

  it("automatically decompresses gzipped base64 text values and strips non-printable chars", async () => {
    const rawText = "hello\x01\x02 world\x03\x04";
    const compressed = pako.gzip(new TextEncoder().encode(rawText));
    const base64Str = btoa(String.fromCharCode(...compressed));

    const textData = `[ {"data": "${base64Str}"} ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "gzip_text.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: gzip_text"]).toBeDefined();
    const normalizedRow = result["Satz: gzip_text"].rows[0];
    expect(normalizedRow.data).toBe("hello world");
  });

  it("falls back to raw value if decoding fails or string starting with H4sI is corrupt", async () => {
    const corruptBase64 = "H4sIcorruptbase64string!!!";
    const textData = `[ {"data": "${corruptBase64}"} ]`;
    const bytes = new TextEncoder().encode(textData);
    const file = new File([bytes], "gzip_corrupt.json");
    const result = await parseBackupFile(file);

    expect(result["Satz: gzip_corrupt"]).toBeDefined();
    const normalizedRow = result["Satz: gzip_corrupt"].rows[0];
    expect(normalizedRow.data).toBe(corruptBase64);
  });
});
