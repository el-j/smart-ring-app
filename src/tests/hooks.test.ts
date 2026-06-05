import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useToast } from "../hooks/useToast";
import { usePwaInstall } from "../hooks/usePwaInstall";
import { useDataSources } from "../hooks/useDataSources";
import { useBluetooth } from "../hooks/useBluetooth";
import type { DataSources } from "../types/models";
import { LanguageProvider } from "../hooks/useTranslation";

describe("useToast hook", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("handles showing toast and hiding after timeout", () => {
    const { result } = renderHook(() => useToast());

    expect(result.current.toast.visible).toBe(false);

    act(() => {
      result.current.showToast("Test Title", "Test Text", true);
    });

    expect(result.current.toast.title).toBe("Test Title");
    expect(result.current.toast.text).toBe("Test Text");
    expect(result.current.toast.isError).toBe(true);
    expect(result.current.toast.visible).toBe(true);

    act(() => {
      vi.advanceTimersByTime(3500);
    });

    expect(result.current.toast.visible).toBe(false);
  });
});

describe("usePwaInstall hook", () => {
  it("captures beforeinstallprompt event and handles installation", async () => {
    const { result } = renderHook(() => usePwaInstall());

    expect(result.current.canInstall).toBe(false);

    // Mock BeforeInstallPromptEvent
    const mockPrompt = vi.fn().mockResolvedValue(undefined);
    const mockUserChoice = Promise.resolve({ outcome: "accepted" });
    const mockEvent = new Event("beforeinstallprompt");
    (mockEvent as any).prompt = mockPrompt;
    (mockEvent as any).userChoice = mockUserChoice;

    act(() => {
      window.dispatchEvent(mockEvent);
    });

    expect(result.current.canInstall).toBe(true);

    let installResult = false;
    await act(async () => {
      installResult = await result.current.install();
    });

    expect(installResult).toBe(true);
    expect(mockPrompt).toHaveBeenCalled();
    expect(result.current.canInstall).toBe(false);
  });

  it("returns false from install when no prompt event is captured", async () => {
    const { result, unmount } = renderHook(() => usePwaInstall());
    let installResult = true;

    await act(async () => {
      installResult = await result.current.install();
    });

    expect(installResult).toBe(false);
    unmount(); // Covers useEffect cleanup
  });
});

describe("useDataSources hook", () => {
  it("manages and processes data sources correctly", () => {
    const { result } = renderHook(() => useDataSources());

    expect(result.current.sources).toEqual({});
    expect(result.current.selectedKey).toBe("");
    expect(result.current.selected).toBeUndefined();

    const mockSources: DataSources = {
      test: {
        type: "json",
        columns: ["a", "b", "other"],
        rows: [{ a: "10:00", b: 100, other: "yes" }],
        fileName: "test.json"
      }
    };

    act(() => {
      result.current.setSources(mockSources);
      result.current.setSelectedKey("test");
    });

    expect(result.current.sources).toEqual(mockSources);
    expect(result.current.selectedKey).toBe("test");
    expect(result.current.selected).toEqual(mockSources.test);

    // Columns and rows should be returned as-is (no translation layer)
    expect(result.current.tableColumns).toEqual(["a", "b", "other"]);
    expect(result.current.tableRows).toEqual([{ a: "10:00", b: 100, other: "yes" }]);
  });

  it("filters table rows based on search query", () => {
    const { result } = renderHook(() => useDataSources());

    const mockSources: DataSources = {
      test: {
        type: "json",
        columns: ["id", "name"],
        rows: [
          { id: 1, name: "Alice" },
          { id: 2, name: "Bob" },
          { id: 3, name: "Charlie" }
        ],
        fileName: "test.json"
      }
    };

    act(() => {
      result.current.setSources(mockSources);
      result.current.setSelectedKey("test");
    });

    expect(result.current.filteredRows.length).toBe(3);

    act(() => {
      result.current.setSearch("bob");
    });

    expect(result.current.filteredRows).toEqual([{ id: 2, name: "Bob" }]);
  });

  it("handles null or undefined row values", () => {
    const { result } = renderHook(() => useDataSources());

    const mockSources: DataSources = {
      test: {
        type: "json",
        columns: ["a", "b"],
        rows: [{ a: "10:00", b: undefined }],
        fileName: "test.json"
      }
    };

    act(() => {
      result.current.setSources(mockSources);
      result.current.setSelectedKey("test");
    });

    expect(result.current.tableRows).toEqual([{ a: "10:00", b: undefined }]);
  });
});

describe("useBluetooth hook", () => {
  let mockBluetooth: any;
  let originalBluetooth: any;

  beforeEach(() => {
    mockBluetooth = {
      requestDevice: vi.fn()
    };
    if (typeof navigator !== "undefined" && navigator !== null) {
      originalBluetooth = (navigator as any).bluetooth;
      (navigator as any).bluetooth = mockBluetooth;
    }
  });

  afterEach(() => {
    if (typeof navigator !== "undefined" && navigator !== null) {
      if (originalBluetooth === undefined) {
        delete (navigator as any).bluetooth;
      } else {
        (navigator as any).bluetooth = originalBluetooth;
      }
    }
    vi.restoreAllMocks();
  });

  it("checks browser support correctly", () => {
    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });
    expect(result.current.state.unsupported).toBe(false);
  });

  it("reports unsupported if navigator.bluetooth is missing", async () => {
    if (typeof navigator !== "undefined" && navigator !== null) {
      delete (navigator as any).bluetooth;
    }
    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });
    expect(result.current.state.unsupported).toBe(true);

    // Call connect to cover the unsupported branch inside connect()
    let connectSuccess = true;
    await act(async () => {
      connectSuccess = await result.current.connect();
    });
    expect(connectSuccess).toBe(false);
  });

  it("handles bluetooth device connection and battery reading successfully", async () => {
    const mockBatteryValue = { getUint8: () => 75 };
    const mockCharacteristic = { readValue: vi.fn().mockResolvedValue(mockBatteryValue) };
    const mockService = { getCharacteristic: vi.fn().mockResolvedValue(mockCharacteristic) };
    const mockGatt = {
      connect: vi.fn().mockResolvedValue({
        getPrimaryService: vi.fn().mockResolvedValue(mockService)
      })
    };
    const mockDevice = {
      name: "Smart Ring 9",
      gatt: mockGatt
    };
    mockBluetooth.requestDevice.mockResolvedValue(mockDevice);

    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });

    let connectSuccess = false;
    await act(async () => {
      connectSuccess = await result.current.connect();
    });

    expect(connectSuccess).toBe(true);
    expect(result.current.state.connected).toBe(true);
    expect(result.current.state.deviceName).toBe("Smart Ring 9");
    expect(result.current.state.battery).toBe("75 %");
    expect(result.current.state.terminalLogs[result.current.state.terminalLogs.length - 1]).toContain("Connected successfully");
  });

  it("falls back to default battery value if GATT read fails", async () => {
    const mockGatt = {
      connect: vi.fn().mockResolvedValue({
        getPrimaryService: vi.fn().mockRejectedValue(new Error("Service error"))
      })
    };
    const mockDevice = {
      name: "Smart Ring 9",
      gatt: mockGatt
    };
    mockBluetooth.requestDevice.mockResolvedValue(mockDevice);

    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });

    let connectSuccess = false;
    await act(async () => {
      connectSuccess = await result.current.connect();
    });

    expect(connectSuccess).toBe(true);
    expect(result.current.state.battery).toBe("85 %");
  });

  it("returns false and logs error on connection failure", async () => {
    mockBluetooth.requestDevice.mockRejectedValue(new Error("User cancelled"));

    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });

    let connectSuccess = true;
    await act(async () => {
      connectSuccess = await result.current.connect();
    });

    expect(connectSuccess).toBe(false);
    expect(result.current.state.connected).toBe(false);
  });

  it("handles bluetooth disconnect", async () => {
    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });

    act(() => {
      result.current.disconnect();
    });

    expect(result.current.state.connected).toBe(false);
    expect(result.current.state.deviceName).toBe("");
    expect(result.current.state.pulse).toBe("-- bpm");
  });

  it("simulates taking a live heart rate measurement", async () => {
    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });
    let rates: number[] = [];

    await act(async () => {
      rates = await result.current.measure();
    });

    expect(rates.length).toBe(15);
    expect(result.current.state.pulse).toContain("bpm");
    expect(result.current.state.terminalLogs[result.current.state.terminalLogs.length - 1]).toContain("Live Measurement");
  });

  it("handles case where navigator is undefined", () => {
    vi.stubGlobal("navigator", undefined);
    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });
    expect(result.current.state.unsupported).toBe(true);
    vi.unstubAllGlobals();
  });

  it("returns false from connect if device has no gatt server", async () => {
    const mockDevice = {
      name: "Smart Ring 9",
      gatt: undefined
    };
    mockBluetooth.requestDevice.mockResolvedValue(mockDevice);

    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });

    let connectSuccess = true;
    await act(async () => {
      connectSuccess = await result.current.connect();
    });

    expect(connectSuccess).toBe(false);
  });

  it("falls back to default name if device.name is missing", async () => {
    const mockBatteryValue = { getUint8: () => 75 };
    const mockCharacteristic = { readValue: vi.fn().mockResolvedValue(mockBatteryValue) };
    const mockService = { getCharacteristic: vi.fn().mockResolvedValue(mockCharacteristic) };
    const mockGatt = {
      connect: vi.fn().mockResolvedValue({
        getPrimaryService: vi.fn().mockResolvedValue(mockService)
      })
    };
    const mockDevice = {
      name: undefined,
      gatt: mockGatt
    };
    if (mockBluetooth && mockBluetooth.requestDevice) {
      mockBluetooth.requestDevice.mockResolvedValue(mockDevice);
    }

    const { result } = renderHook(() => useBluetooth(), { wrapper: LanguageProvider });

    let connectSuccess = false;
    await act(async () => {
      connectSuccess = await result.current.connect();
    });

    expect(connectSuccess).toBe(true);
    expect(result.current.state.deviceName).toBe("Blaupunkt Ring");
  });
});
