import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { LanguageProvider, useTranslation } from "../../hooks/useTranslation";

describe("useTranslation hook and LanguageProvider", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("provides active locale and translates keys", () => {
    const { result } = renderHook(() => useTranslation(), { wrapper: LanguageProvider });

    expect(result.current.locale).toBe("en"); // Default is English if localStorage/navigator empty
    expect(result.current.t("common.success")).toBe("Success");
    expect(result.current.tSourceKey("Herzfrequenz_Puls")).toBe("❤️ Heart Rate");
    expect(result.current.tColumn("zeitpunkt")).toBe("Timestamp");
    expect(result.current.tSleepPhase("Tiefschlaf")).toBe("Deep Sleep");
    expect(result.current.tSportType("Laufen")).toBe("Running");
    expect(result.current.tGender("m")).toBe("Male");
  });

  it("allows setting locale and persists in localStorage", () => {
    const { result } = renderHook(() => useTranslation(), { wrapper: LanguageProvider });

    act(() => {
      result.current.setLocale("de");
    });

    expect(result.current.locale).toBe("de");
    expect(localStorage.getItem("app_lang")).toBe("de");
    expect(result.current.t("common.success")).toBe("Erfolg");
    expect(result.current.tSourceKey("Herzfrequenz_Puls")).toBe("❤️ Herzfrequenz");
  });

  it("loads stored locale from localStorage on initialization", () => {
    localStorage.setItem("app_lang", "fr");
    const { result } = renderHook(() => useTranslation(), { wrapper: LanguageProvider });

    expect(result.current.locale).toBe("fr");
    expect(result.current.t("common.success")).toBe("Succès");
  });

  it("falls back to navigator.language splitting on initialization if valid", () => {
    // Mock navigator.language
    vi.stubGlobal("navigator", {
      language: "es-ES"
    });

    const { result } = renderHook(() => useTranslation(), { wrapper: LanguageProvider });
    expect(result.current.locale).toBe("es");
    expect(result.current.t("common.success")).toBe("Éxito");

    vi.unstubAllGlobals();
  });

  it("defaults to en if navigator.language split is unsupported", () => {
    vi.stubGlobal("navigator", {
      language: "it-IT"
    });

    const { result } = renderHook(() => useTranslation(), { wrapper: LanguageProvider });
    expect(result.current.locale).toBe("en");
    expect(result.current.t("common.success")).toBe("Success");

    vi.unstubAllGlobals();
  });

  it("throws error when used outside of LanguageProvider", () => {
    // Suppress console.error during this test to keep test logs clean
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => {
      renderHook(() => useTranslation());
    }).toThrow("useTranslation must be used within a LanguageProvider");

    consoleSpy.mockRestore();
  });
});
