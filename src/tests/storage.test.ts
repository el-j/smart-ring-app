import { describe, it, expect, vi, beforeEach } from "vitest";
import pako from "pako";
import {
  saveData,
  loadData,
  clearData,
  getRowKey,
  mergeDataSources,
  exportData,
  importData
} from "../utils/storage";
import type { DataSources } from "../types/models";

// Override File constructor type locally to avoid SharedArrayBuffer typescript mismatch
const File = globalThis.File as new (fileBits: any[], fileName: string, options?: FilePropertyBag) => File;

const STORE_NAME = "keyvalue";

// Setup IndexedDB mocks
const mockPut = vi.fn();
const mockGet = vi.fn();
const mockDelete = vi.fn();
const mockCreateObjectStore = vi.fn();
let mockStoreExists = true;

const mockDB = {
  objectStoreNames: {
    contains: (name: string) => (name === STORE_NAME ? mockStoreExists : false)
  },
  createObjectStore: mockCreateObjectStore,
  transaction: () => ({
    objectStore: () => ({
      put: mockPut,
      get: mockGet,
      delete: mockDelete
    })
  })
};

beforeEach(() => {
  vi.clearAllMocks();
  mockStoreExists = true;

  // Set up standard mock callbacks for the requests
  mockPut.mockImplementation(() => {
    const req = { onsuccess: null as any, onerror: null as any };
    setTimeout(() => {
      if (req.onsuccess) req.onsuccess();
    }, 0);
    return req;
  });

  mockGet.mockImplementation(() => {
    const req = { onsuccess: null as any, onerror: null as any, result: undefined as any };
    setTimeout(() => {
      if (req.onsuccess) req.onsuccess();
    }, 0);
    return req;
  });

  mockDelete.mockImplementation(() => {
    const req = { onsuccess: null as any, onerror: null as any };
    setTimeout(() => {
      if (req.onsuccess) req.onsuccess();
    }, 0);
    return req;
  });

  // Mock global indexedDB
  globalThis.indexedDB = {
    open: () => {
      const req = {
        onsuccess: null as any,
        onupgradeneeded: null as any,
        result: mockDB,
        error: null
      };
      setTimeout(() => {
        if (req.onupgradeneeded) req.onupgradeneeded();
        if (req.onsuccess) req.onsuccess();
      }, 0);
      return req as any;
    }
  } as any;
});

describe("Storage utility", () => {
  const sampleData: DataSources = {
    "Schrittzähler": {
      type: "json",
      columns: ["id", "date_str", "steps"],
      rows: [
        { id: 1, date_str: "2026-06-01", steps: 5000 },
        { id: 2, date_str: "2026-06-02", steps: 7500 }
      ],
      fileName: "steps.json"
    }
  };

  describe("saveData and loadData", () => {
    it("saves data compressed to IndexedDB", async () => {
      await saveData(sampleData);
      expect(mockPut).toHaveBeenCalledTimes(1);
      
      const compressedArg = mockPut.mock.calls[0][0];
      expect(compressedArg).toBeInstanceOf(Uint8Array);
      
      // Decompress argument to verify it matches sampleData
      const decompressed = pako.inflate(compressedArg, { to: "string" });
      expect(JSON.parse(decompressed)).toEqual(sampleData);
    });

    it("loads data and decompresses it successfully", async () => {
      const compressed = pako.deflate(JSON.stringify(sampleData));
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, result: compressed };
        setTimeout(() => {
          if (req.onsuccess) req.onsuccess();
        }, 0);
        return req;
      });

      const loaded = await loadData();
      expect(loaded).toEqual(sampleData);
    });

    it("returns null if no data is found in IndexedDB", async () => {
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, result: undefined };
        setTimeout(() => {
          if (req.onsuccess) req.onsuccess();
        }, 0);
        return req;
      });

      const loaded = await loadData();
      expect(loaded).toBeNull();
    });

    it("returns null if database open fails", async () => {
      globalThis.indexedDB.open = () => {
        const req = {
          onerror: null as any,
          error: new Error("DB error")
        };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req as any;
      };

      const loaded = await loadData();
      expect(loaded).toBeNull();
    });
  });

  describe("clearData", () => {
    it("deletes data from store", async () => {
      await clearData();
      expect(mockDelete).toHaveBeenCalledTimes(1);
      expect(mockDelete).toHaveBeenCalledWith("sources");
    });
  });

  describe("getRowKey", () => {
    it("uses id column if present", () => {
      const row = { id: 101, val: "test" };
      expect(getRowKey(row)).toBe("id:101");
    });

    it("uses date_str + index_str if present", () => {
      const row = { date_str: "2026-06-03", index_str: "12", val: "test" };
      expect(getRowKey(row)).toBe("date_index:2026-06-03_12");
    });

    it("uses date_str + unix_time if present", () => {
      const row = { date_str: "2026-06-03", unix_time: 1717325678, val: "test" };
      expect(getRowKey(row)).toBe("date_unix:2026-06-03_1717325678");
    });

    it("uses zeitpunkt if present", () => {
      const row = { zeitpunkt: "2026-06-03 12:00:00", val: "test" };
      expect(getRowKey(row)).toBe("zeitpunkt:2026-06-03 12:00:00");
    });

    it("uses time if present", () => {
      const row = { time: "12:00:00", val: "test" };
      expect(getRowKey(row)).toBe("time:12:00:00");
    });

    it("fallbacks to stable stringified row content", () => {
      const row = { z_val: 3, a_val: 1, m_val: 2 };
      expect(getRowKey(row)).toBe(JSON.stringify({ a_val: 1, m_val: 2, z_val: 3 }));
    });
  });

  describe("mergeDataSources", () => {
    it("adds incoming tables that do not exist in current", () => {
      const current: DataSources = {};
      const incoming: DataSources = sampleData;
      const merged = mergeDataSources(current, incoming);
      expect(merged).toEqual(sampleData);
    });

    it("merges tables that exist in both, combining columns and rows with deduplication", () => {
      const current: DataSources = {
        "Schrittzähler": {
          type: "json",
          columns: ["id", "date_str", "steps"],
          rows: [
            { id: 1, date_str: "2026-06-01", steps: 5000 },
            { id: 1, date_str: "2026-06-01", steps: 5000 }
          ],
          fileName: "old_steps.json"
        }
      };

      const incoming: DataSources = {
        "Schrittzähler": {
          type: "json",
          columns: ["id", "date_str", "steps", "active_time"],
          rows: [
            { id: 1, date_str: "2026-06-01", steps: 5000, active_time: 120 }, // Duplicate (same id)
            { id: 2, date_str: "2026-06-02", steps: 8000, active_time: 150 }  // New row
          ],
          fileName: "new_steps.json"
        }
      };

      const merged = mergeDataSources(current, incoming);
      expect(merged["Schrittzähler"]).toBeDefined();
      expect(merged["Schrittzähler"].columns).toEqual(["id", "date_str", "steps", "active_time"]);
      expect(merged["Schrittzähler"].rows.length).toBe(2);
      expect(merged["Schrittzähler"].rows[0]).toEqual({ id: 1, date_str: "2026-06-01", steps: 5000 });
      expect(merged["Schrittzähler"].rows[1]).toEqual({ id: 2, date_str: "2026-06-02", steps: 8000, active_time: 150 });
      expect(merged["Schrittzähler"].fileName).toBe("old_steps.json, new_steps.json");
    });

    it("retains the same filename in merge if they match", () => {
      const current: DataSources = {
        "Schrittzähler": {
          type: "json",
          columns: ["id"],
          rows: [{ id: 1 }],
          fileName: "same.json"
        }
      };
      const incoming: DataSources = {
        "Schrittzähler": {
          type: "json",
          columns: ["id"],
          rows: [{ id: 2 }],
          fileName: "same.json"
        }
      };
      const merged = mergeDataSources(current, incoming);
      expect(merged["Schrittzähler"].fileName).toBe("same.json");
    });
  });

  describe("exportData", () => {
    it("throws error if no data is present in database", async () => {
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, result: undefined };
        setTimeout(() => {
          if (req.onsuccess) req.onsuccess();
        }, 0);
        return req;
      });

      await expect(exportData()).rejects.toThrow("Keine Daten zum Exportieren vorhanden.");
    });

    it("triggers a browser download of .sra file", async () => {
      const compressed = pako.deflate(JSON.stringify(sampleData));
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, result: compressed };
        setTimeout(() => {
          if (req.onsuccess) req.onsuccess();
        }, 0);
        return req;
      });

      const mockElement = {
        href: "",
        download: "",
        click: vi.fn()
      };
      
      const spyCreateElement = vi.spyOn(document, "createElement").mockReturnValue(mockElement as any);
      const spyAppendChild = vi.spyOn(document.body, "appendChild").mockImplementation(() => mockElement as any);
      const spyRemoveChild = vi.spyOn(document.body, "removeChild").mockImplementation(() => mockElement as any);
      
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
      const spyRevokeUrl = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

      await exportData();

      expect(spyCreateElement).toHaveBeenCalledWith("a");
      expect(mockElement.download).toBe("smart-ring-data.sra");
      expect(mockElement.href).toBe("blob:mock-url");
      expect(mockElement.click).toHaveBeenCalledTimes(1);
      expect(spyAppendChild).toHaveBeenCalledWith(mockElement);
      expect(spyRemoveChild).toHaveBeenCalledWith(mockElement);
      expect(spyRevokeUrl).toHaveBeenCalledWith("blob:mock-url");
    });
  });

  describe("importData", () => {
    it("successfully imports a valid .sra file and saves to DB", async () => {
      const jsonStr = JSON.stringify(sampleData);
      const compressed = pako.deflate(jsonStr);
      
      const file = new File([compressed], "my-backup.sra", { type: "application/octet-stream" });
      const imported = await importData(file);

      expect(imported).toEqual(sampleData);
      expect(mockPut).toHaveBeenCalledTimes(1);
    });

    it("throws error for invalid non-deflated file", async () => {
      const file = new File([new Uint8Array([1, 2, 3, 4, 5])], "bad.sra");
      await expect(importData(file)).rejects.toThrow("Ungültiges Dateiformat.");
    });

    it("throws error for deflated data that is not valid JSON", async () => {
      const compressed = pako.deflate("not-a-json-string");
      const file = new File([compressed], "bad-json.sra");
      await expect(importData(file)).rejects.toThrow("Dateiinhalte sind beschädigt.");
    });
  });

  describe("IndexedDB behavior and edge cases", () => {
    it("handles indexedDB being undefined", async () => {
      const originalIndexedDB = globalThis.indexedDB;
      (globalThis as any).indexedDB = undefined;
      try {
        await saveData(sampleData);
        // Should throw, if it doesn't fail test:
        expect(true).toBe(false);
      } catch (err: any) {
        expect(err.message).toContain("IndexedDB is not supported");
      } finally {
        globalThis.indexedDB = originalIndexedDB;
      }
    });

    it("creates object store if it does not exist during upgrade", async () => {
      mockStoreExists = false;
      await saveData(sampleData);
      expect(mockCreateObjectStore).toHaveBeenCalledWith(STORE_NAME);
    });
  });

  describe("Database errors", () => {
    it("handles put error in saveData", async () => {
      mockPut.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: new Error("Put failed") };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      await expect(saveData(sampleData)).rejects.toThrow("Put failed");
    });

    it("handles put error with empty error message in saveData", async () => {
      mockPut.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: null };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      await expect(saveData(sampleData)).rejects.toThrow("Fehler beim Speichern");
    });

    it("handles get error in loadData", async () => {
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: new Error("Get failed") };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      const loaded = await loadData();
      expect(loaded).toBeNull();
    });

    it("handles get error with empty error message in loadData", async () => {
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: null };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      const loaded = await loadData();
      expect(loaded).toBeNull();
    });

    it("handles delete error in clearData", async () => {
      mockDelete.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: new Error("Delete failed") };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      await expect(clearData()).rejects.toThrow("Delete failed");
    });

    it("handles delete error with empty error message in clearData", async () => {
      mockDelete.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: null };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      await expect(clearData()).rejects.toThrow("Fehler beim Löschen");
    });

    it("handles get error in exportData", async () => {
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: new Error("Export failed") };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      await expect(exportData()).rejects.toThrow("Export failed");
    });

    it("handles get error with empty error message in exportData", async () => {
      mockGet.mockImplementationOnce(() => {
        const req = { onsuccess: null as any, onerror: null as any, error: null };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req;
      });
      await expect(exportData()).rejects.toThrow("Fehler beim Exportieren");
    });

    it("handles database open failure with empty error message", async () => {
      globalThis.indexedDB.open = () => {
        const req = {
          onerror: null as any,
          error: null
        };
        setTimeout(() => {
          if (req.onerror) req.onerror();
        }, 0);
        return req as any;
      };
      const loaded = await loadData();
      expect(loaded).toBeNull();
    });
  });
});
