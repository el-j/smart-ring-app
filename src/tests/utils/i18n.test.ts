import { describe, it, expect } from "vitest";
import {
  getTranslation,
  translateSourceKey,
  translateColumnName,
  translateSleepPhase,
  translateSportType,
  translateGender,
  translations
} from "../../utils/i18n";

describe("i18n translations utility", () => {
  it("translates common and nested keys for all locales", () => {
    // English
    expect(getTranslation("en", "common.success")).toBe("Success");
    expect(getTranslation("en", "header.title")).toBe("Smart Ring App");
    
    // German
    expect(getTranslation("de", "common.success")).toBe("Erfolg");
    
    // French
    expect(getTranslation("fr", "common.success")).toBe("Succès");
    
    // Spanish
    expect(getTranslation("es", "common.success")).toBe("Éxito");
  });

  it("handles fallback to English if key is missing in target locale", () => {
    // Check missing key completely returns the key itself
    expect(getTranslation("de", "missing.key.path")).toBe("missing.key.path");
  });

  it("covers null/undefined translation values fallback", () => {
    const original = translations.en.common.success;
    translations.en.common.success = null;
    try {
      expect(getTranslation("en", "common.success")).toBe("common.success");
    } finally {
      translations.en.common.success = original;
    }
  });

  it("handles parameter substitution", () => {
    expect(getTranslation("en", "storage.desc", { count: 5 })).toBe("5 data sources saved locally in browser.");
    expect(getTranslation("de", "storage.desc", { count: 12 })).toBe("12 Datenquellen lokal im Browser gespeichert.");
  });

  it("translates source keys correctly", () => {
    expect(translateSourceKey("Herzfrequenz_Puls", "de")).toBe("❤️ Herzfrequenz");
    expect(translateSourceKey("Herzfrequenz_Puls", "en")).toBe("❤️ Heart Rate");
    expect(translateSourceKey("Schrittzaehler", "de")).toBe("🚶 Schritte");
    expect(translateSourceKey("Schlafanalyse", "de")).toBe("😴 Schlaf");
    expect(translateSourceKey("Sauerstoffsaettigung_SpO2", "de")).toBe("🫁 Blutsauerstoff (SpO2)");
    expect(translateSourceKey("Koerpertemperatur", "de")).toBe("🌡️ Körpertemperatur");
    expect(translateSourceKey("Stress_Level", "de")).toBe("😰 Stresslevel");
    expect(translateSourceKey("HRV_Herzfrequenzvariabilitaet", "de")).toBe("💚 HRV (Herzratenvariabilität)");
    expect(translateSourceKey("Sportaktivität", "de")).toBe("🏃 Sportaktivität");
    expect(translateSourceKey("Live-Daten (Bluetooth)", "de")).toBe("Live-Daten (Bluetooth)");
    expect(translateSourceKey("Unknown_Key_Name", "de")).toBe("Unknown Key Name");
  });

  it("translates column names correctly", () => {
    expect(translateColumnName("zeitpunkt", "de")).toBe("Zeitpunkt");
    expect(translateColumnName("zeitpunkt", "en")).toBe("Timestamp");
    expect(translateColumnName("datum", "de")).toBe("Datum");
    expect(translateColumnName("datum", "en")).toBe("Date");
    expect(translateColumnName("unknown_column", "de")).toBe("UNKNOWN COLUMN");
  });

  it("translates sleep phases correctly", () => {
    expect(translateSleepPhase("Tiefschlaf", "de")).toBe("Tiefschlaf");
    expect(translateSleepPhase("Tiefschlaf", "en")).toBe("Deep Sleep");
    expect(translateSleepPhase("Leichtschlaf", "en")).toBe("Light Sleep");
    expect(translateSleepPhase("REM-Schlaf", "en")).toBe("REM Sleep");
    expect(translateSleepPhase("Wachphase", "en")).toBe("Awake Phase");
    expect(translateSleepPhase("custom_phase", "en")).toBe("custom_phase");
  });

  it("translates sport types correctly", () => {
    expect(translateSportType("Laufen", "de")).toBe("Laufen");
    expect(translateSportType("Laufen", "en")).toBe("Running");
    expect(translateSportType("Gehen", "en")).toBe("Walking");
    expect(translateSportType("Radfahren", "en")).toBe("Cycling");
    expect(translateSportType("Training", "en")).toBe("Workout");
    expect(translateSportType("Schwimmen", "en")).toBe("Swimming");
    expect(translateSportType("other_sport", "en")).toBe("other_sport");
  });

  it("translates genders correctly", () => {
    expect(translateGender("männlich", "en")).toBe("Male");
    expect(translateGender("weiblich", "en")).toBe("Female");
    expect(translateGender("female", "en")).toBe("Female");
    expect(translateGender("other_gender", "en")).toBe("other_gender");
  });
});
