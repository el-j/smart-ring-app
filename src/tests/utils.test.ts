import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { translateColumnName, translateColumns } from "../utils/translations";
import { toCsv, triggerDownload } from "../utils/export";
import { createDemoData } from "../utils/demoData";

describe("translations utility", () => {
  it("translates column names correctly", () => {
    expect(translateColumnName("a")).toBe("Zeitpunkt");
    expect(translateColumnName("b")).toBe("Messwert");
    expect(translateColumnName("c")).toBe("Status_Code");
    expect(translateColumnName("d")).toBe("Zusatz_Info");
    expect(translateColumnName("unknown")).toBe("unknown");
    expect(translateColumnName("A")).toBe("Zeitpunkt");
  });

  it("translates an array of columns when enabled", () => {
    const cols = ["a", "b", "c", "d", "other"];
    expect(translateColumns(cols, true)).toEqual(["Zeitpunkt", "Messwert", "Status_Code", "Zusatz_Info", "other"]);
    expect(translateColumns(cols, false)).toEqual(cols);
  });
});

describe("export utility", () => {
  it("converts rows and columns to CSV correctly", () => {
    const columns = ["id", "name", "desc"];
    const rows = [
      { id: 1, name: "Alice", desc: "developer" },
      { id: 2, name: "Bob", desc: "manager, product" },
      { id: 3, name: "Charlie", desc: 'says "hello"\nnew line' }
    ];
    const csv = toCsv(columns, rows);
    expect(csv).toBe(
      `id,name,desc\n1,Alice,developer\n2,Bob,"manager, product"\n3,Charlie,"says ""hello""\nnew line"`
    );
  });

  it("handles empty or null values in toCsv", () => {
    const columns = ["id", "val"];
    const rows = [
      { id: 1, val: null },
      { id: 2, val: undefined }
    ];
    const csv = toCsv(columns, rows);
    expect(csv).toBe("id,val\n1,\n2,");
  });

  describe("triggerDownload", () => {
    let mockLink: any;

    beforeEach(() => {
      mockLink = {
        href: "",
        download: "",
        style: { visibility: "" },
        click: vi.fn()
      };
      vi.spyOn(document, "createElement").mockImplementation(() => mockLink);
      vi.spyOn(document.body, "appendChild").mockImplementation((node) => node);
      vi.spyOn(document.body, "removeChild").mockImplementation((node) => node);
      global.URL.createObjectURL = vi.fn(() => "mock-url");
      global.URL.revokeObjectURL = vi.fn();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("creates a link element, appends to body, triggers click, and removes it", () => {
      triggerDownload("content", "text/plain", "test.txt");

      expect(document.createElement).toHaveBeenCalledWith("a");
      expect(mockLink.href).toBe("mock-url");
      expect(mockLink.download).toBe("test.txt");
      expect(mockLink.style.visibility).toBe("hidden");
      expect(document.body.appendChild).toHaveBeenCalledWith(mockLink);
      expect(mockLink.click).toHaveBeenCalled();
      expect(document.body.removeChild).toHaveBeenCalledWith(mockLink);
      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith("mock-url");
    });
  });
});

describe("demoData utility", () => {
  it("creates mock demo data for all health tables", () => {
    const demo = createDemoData();
    expect(Object.keys(demo)).toEqual([
      "Schrittzaehler",
      "Herzfrequenz_Puls",
      "HRV_Herzfrequenzvariabilitaet",
      "Sauerstoffsaettigung_SpO2",
      "Koerpertemperatur",
      "Stress_Level",
      "Schlafanalyse"
    ]);

    // Verify properties of Schrittzaehler
    const steps = demo["Schrittzaehler"];
    expect(steps.type).toBe("json");
    expect(steps.fileName).toBe("Demo");
    expect(steps.columns).toEqual(["id", "zeitpunkt", "schritte", "kalorien", "distanz_m"]);
    expect(steps.rows.length).toBe(48);
    expect(steps.rows[0].id).toBe(0);
    expect(steps.rows[0].zeitpunkt).toBe("00:00");
    expect(typeof steps.rows[0].schritte).toBe("number");

    // Verify sleep analysis phases
    const sleep = demo["Schlafanalyse"];
    expect(sleep.columns).toEqual(["id", "zeitpunkt", "schlafphase", "dauer_minuten"]);
    expect(sleep.rows.length).toBe(48);
    const phases = ["Tiefschlaf", "Leichtschlaf", "REM-Schlaf", "Wachphase"];
    sleep.rows.forEach((row) => {
      expect(phases).toContain(row.schlafphase);
    });
  });
});
