import { describe, it, expect } from "vitest";
import {
  SOURCE_INTERVALS,
  transformBlaupunktSources,
  extractAvailableDates,
  filterRowsByDate,
  computeDaySummary,
} from "../utils/dataTransform";
import type { DataSources } from "../types/models";

describe("dataTransform utility", () => {
  describe("SOURCE_INTERVALS constant", () => {
    it("should export correct intervals", () => {
      expect(SOURCE_INTERVALS["❤️ Herzfrequenz"]).toBe(30);
      expect(SOURCE_INTERVALS["🫁 Blutsauerstoff (SpO2)"]).toBe(60);
      expect(SOURCE_INTERVALS["🚶 Schritte"]).toBe(60);
    });
  });

  describe("transformBlaupunktSources", () => {
    it("should return raw data unchanged if no known Blaupunkt tables are present", () => {
      const raw: DataSources = {
        "DB: some_other_table": {
          type: "sqlite",
          columns: ["id", "val"],
          rows: [{ id: 1, val: "hello" }],
          fileName: "test.db",
        },
      };
      const result = transformBlaupunktSources(raw);
      expect(result).toBe(raw);
    });

    it("should parse and transform heart_rate_detail successfully", () => {
      const raw: DataSources = {
        "DB: heart_rate_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "value"],
          rows: [
            {
              date_str: "2026-06-02",
              interval: 30,
              index_str: "1,2,3",
              value: "70,80,90", // lengths match: index 1, 2, 3
            },
            {
              date_str: "2026-06-03",
              interval: "30", // string interval
              index_str: "1",
              value: "0,75", // values count doesn't match index count -> fallback + covers val <= 0
            },
            {
              date_str: "2026-06-04",
              interval: "", // empty interval defaults to 5
              index_str: "",
              value: null as any,
            }
          ],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const hr = result["❤️ Herzfrequenz"];
      expect(hr).toBeDefined();
      expect(hr.rows.length).toBe(4);
      expect(hr.rows[0]).toEqual({ zeitpunkt: "2026-06-02 00:30", datum: "2026-06-02", herzfrequenz_bpm: 70 });
      expect(hr.rows[1]).toEqual({ zeitpunkt: "2026-06-02 01:00", datum: "2026-06-02", herzfrequenz_bpm: 80 });
      expect(hr.rows[2]).toEqual({ zeitpunkt: "2026-06-02 01:30", datum: "2026-06-02", herzfrequenz_bpm: 90 });
      expect(hr.rows[3]).toEqual({ zeitpunkt: "2026-06-03 00:30", datum: "2026-06-03", herzfrequenz_bpm: 75 });
    });

    it("should parse and transform blood_oxygen successfully", () => {
      const raw: DataSources = {
        "DB: blood_oxygen": {
          type: "sqlite",
          columns: ["date_str", "min_array", "max_array"],
          rows: [
            {
              date_str: "2026-06-02",
              min_array: "[95,90,0]",
              max_array: "[97,94,92]",
            },
            {
              date_str: "2026-06-03",
              min_array: null,
              max_array: "[98]",
            },
            {
              date_str: "2026-06-04",
              min_array: "95,96", // parsing non-json but csv fallback
              max_array: "97,98",
            },
            {
              date_str: null as any, // triggers date_str ?? "" fallback
              min_array: null as any, // triggers min_array ?? "" fallback
              max_array: null as any, // triggers max_array ?? "" fallback
            },
            {
              date_str: "2026-06-05",
              min_array: "[95]",
              max_array: "[97,98]", // max_array is longer -> triggers minArr[h] ?? 0 fallback
            },
            {
              date_str: "2026-06-06",
              min_array: "[95,96]",
              max_array: "[97]", // min_array is longer -> triggers maxArr[h] ?? 0 fallback
            }
          ],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const bo = result["🫁 Blutsauerstoff (SpO2)"];
      expect(bo).toBeDefined();
      expect(bo.rows.length).toBe(10);
      expect(bo.rows[0]).toEqual({ zeitpunkt: "2026-06-02 00:00", datum: "2026-06-02", spo2_prozent: 96, spo2_min: 95, spo2_max: 97 });
      expect(bo.rows[1]).toEqual({ zeitpunkt: "2026-06-02 01:00", datum: "2026-06-02", spo2_prozent: 92, spo2_min: 90, spo2_max: 94 });
      expect(bo.rows[2]).toEqual({ zeitpunkt: "2026-06-02 02:00", datum: "2026-06-02", spo2_prozent: 92, spo2_min: 0, spo2_max: 92 });
      expect(bo.rows[6]).toEqual({ zeitpunkt: "2026-06-05 00:00", datum: "2026-06-05", spo2_prozent: 96, spo2_min: 95, spo2_max: 97 });
      expect(bo.rows[7]).toEqual({ zeitpunkt: "2026-06-05 01:00", datum: "2026-06-05", spo2_prozent: 98, spo2_min: 0, spo2_max: 98 });
      expect(bo.rows[8]).toEqual({ zeitpunkt: "2026-06-06 00:00", datum: "2026-06-06", spo2_prozent: 96, spo2_min: 95, spo2_max: 97 });
      expect(bo.rows[9]).toEqual({ zeitpunkt: "2026-06-06 01:00", datum: "2026-06-06", spo2_prozent: 96, spo2_min: 96, spo2_max: 0 });
    });

    it("should parse and transform temperature_entity successfully", () => {
      const raw: DataSources = {
        "DB: temperature_entity": {
          type: "sqlite",
          columns: ["date_str", "min", "temperature"],
          rows: [
            {
              date_str: null as any, // triggers date_str ?? "" fallback
              min: null as any, // triggers min ?? 0 fallback
              temperature: 20, // rawTemp <= 100 -> 30 + 20 * 0.1 = 32.0
            },
            {
              date_str: "2026-06-02",
              min: 60,
              temperature: 365, // rawTemp > 100 -> 365 / 10 = 36.5
            },
            {
              date_str: "2026-06-02",
              min: 90,
              temperature: null as any, // temp ?? 0 = 0 -> <= 0 ignored
            }
          ],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const temp = result["🌡️ Körpertemperatur"];
      expect(temp).toBeDefined();
      expect(temp.rows.length).toBe(2);
      expect(temp.rows[0]).toEqual({ zeitpunkt: " 00:00", datum: "", temperatur_celsius: 32 });
      expect(temp.rows[1]).toEqual({ zeitpunkt: "2026-06-02 01:00", datum: "2026-06-02", temperatur_celsius: 36.5 });
    });

    it("should parse and transform pressure_detail successfully", () => {
      const raw: DataSources = {
        "DB: pressure_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "value"],
          rows: [
            {
              date_str: "2026-06-02",
              interval: 30,
              index_str: "0,1",
              value: "45,55",
            }
          ],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const press = result["😰 Stresslevel"];
      expect(press).toBeDefined();
      expect(press.rows.length).toBe(2);
      expect(press.rows[0]).toEqual({ zeitpunkt: "2026-06-02 00:00", datum: "2026-06-02", stress_level: 45 });
    });

    it("should parse and transform hrv_detail successfully with paired values", () => {
      const raw: DataSources = {
        "DB: hrv_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "value"],
          rows: [
            {
              date_str: "2026-06-02",
              interval: 30,
              index_str: "0,1",
              value: "65,0,70,0,0,0", // paired value: take 65 at index 0, 70 at index 1, skip 0s
            }
          ],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const hrv = result["💚 HRV (Herzratenvariabilität)"];
      expect(hrv).toBeDefined();
      expect(hrv.rows.length).toBe(2);
      expect(hrv.rows[0]).toEqual({ zeitpunkt: "2026-06-02 00:00", datum: "2026-06-02", hrv_ms: 65 });
      expect(hrv.rows[1]).toEqual({ zeitpunkt: "2026-06-02 00:30", datum: "2026-06-02", hrv_ms: 70 });
    });

    it("should parse and transform sport_plus_detail successfully", () => {
      const raw: DataSources = {
        "DB: sport_plus_detail": {
          type: "sqlite",
          columns: ["date_str", "rate_value", "start_time", "sport_type", "duration", "distance", "calories", "steps", "avg_rate"],
          rows: [
            {
              date_str: "2026-06-02",
              rate_value: "110,120",
              start_time: null as any, // triggers start_time ?? 0
              sport_type: null as any, // triggers sportNames[sportType] ?? Sport 0 fallback
            },
            {
              date_str: null as any, // triggers dateStr ?? "" fallback
              rate_value: null as any, // triggers rateValues ?? "" fallback
              start_time: null as any,
              sport_type: null as any, // triggers Sport 0 fallback
              duration: null as any,
              distance: null as any,
              calories: null as any,
              steps: null as any,
              avg_rate: null as any,
            }
          ],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const sport = result["🏃 Sportaktivität"];
      expect(sport).toBeDefined();
      expect(sport.rows.length).toBe(3); // 2 from first row, 1 from second row
      expect(sport.rows[0].sportart).toBe("Sport 0");
      expect(sport.rows[0].herzfrequenz_bpm).toBe(110);
      expect(sport.rows[2]).toEqual({
        datum: "",
        sportart: "Sport 0",
        dauer_min: 0,
        distanz_m: 0,
        kalorien: 0,
        schritte: 0,
        avg_herzfrequenz: 0,
      });
    });

    it("should handle empty raw rows resulting in 0 points for all interval and list sources", () => {
      const raw: DataSources = {
        "DB: heart_rate_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "value"],
          rows: [{ date_str: "2026-06-02", interval: 30, index_str: "0", value: "0" }],
          fileName: "test.db",
        },
        "DB: blood_oxygen": {
          type: "sqlite",
          columns: ["date_str", "min_array", "max_array"],
          rows: [{ date_str: "2026-06-02", min_array: "[0]", max_array: "[0]" }],
          fileName: "test.db",
        },
        "DB: temperature_entity": {
          type: "sqlite",
          columns: ["date_str", "min", "temperature"],
          rows: [{ date_str: "2026-06-02", min: 30, temperature: 0 }],
          fileName: "test.db",
        },
        "DB: pressure_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "value"],
          rows: [{ date_str: "2026-06-02", interval: 30, index_str: "0", value: "0" }],
          fileName: "test.db",
        },
        "DB: hrv_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "value"],
          rows: [{ date_str: "2026-06-02", interval: 30, index_str: "0", value: "0,0" }],
          fileName: "test.db",
        },
        "DB: sport_plus_detail": {
          type: "sqlite",
          columns: ["date_str", "rate_value", "sport_type", "duration"],
          rows: [],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      expect(result["❤️ Herzfrequenz"]).toBeUndefined();
      expect(result["🫁 Blutsauerstoff (SpO2)"]).toBeUndefined();
      expect(result["🌡️ Körpertemperatur"]).toBeUndefined();
      expect(result["😰 Stresslevel"]).toBeUndefined();
      expect(result["💚 HRV (Herzratenvariabilität)"]).toBeUndefined();
      expect(result["🏃 Sportaktivität"]).toBeUndefined();
    });

    it("should skip config/system tables and process device, user, target metadata", () => {
      const raw: DataSources = {
        "DB: android_metadata": {
          type: "sqlite",
          columns: ["locale"],
          rows: [{ locale: "de" }],
          fileName: "test.db",
        },
        "Satz: exit-info": {
          type: "json",
          columns: ["pid"],
          rows: [{ pid: 1 }],
          fileName: "test.db",
        },
        "DB: unknown_table": {
          type: "sqlite",
          columns: ["key", "value"],
          rows: [{ key: "foo", value: "bar" }],
          fileName: "test.db",
        },
        "DB: device_entity": {
          type: "sqlite",
          columns: ["device_name", "fm_version", "device_address", "extra_col"],
          rows: [
            { device_name: "My Ring", fm_version: "1.0", device_address: "AA:BB:CC", extra_col: "abc" },
            { device_name: null, fm_version: null, device_address: null }
          ],
          fileName: "test.db",
        },
        "DB: user": {
          type: "sqlite",
          columns: ["nick", "gender", "weight", "height", "birthday", "register_date"],
          rows: [{ nick: "Bob", gender: 1, weight: 80, height: 180, birthday: "1990-01", register_date: "2026-01-01" }],
          fileName: "test.db",
        },
        "DB: target_entity": {
          type: "sqlite",
          columns: ["goal_steps", "goal_calorie", "goal_distance", "goal_sport_time", "goal_sleep_time"],
          rows: [
            { goal_steps: 10000, goal_calorie: 500, goal_distance: 8, goal_sport_time: 1, goal_sleep_time: 8 },
            { goal_steps: null, goal_calorie: null, goal_distance: null, goal_sport_time: null, goal_sleep_time: null }
          ],
          fileName: "test.db",
        },
        "DB: sleep_detail": {
          type: "sqlite",
          columns: ["id"],
          rows: [{ id: 1 }],
          fileName: "test.db",
        },
        "DB: manual_heart_entity": {
          type: "sqlite",
          columns: ["id"],
          rows: [{ id: 1 }],
          fileName: "test.db",
        },
        "DB: app_heart": {
          type: "sqlite",
          columns: ["id"],
          rows: [{ id: 1 }],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      expect(result["DB: android_metadata"]).toBeUndefined();
      expect(result["Satz: exit-info"]).toBeUndefined();
      expect(result["DB: unknown_table"]).toBeDefined();
      expect(result["DB: unknown_table"].rows[0].key).toBe("foo");
      expect(result["DB: sleep_detail"]).toBeUndefined();
      expect(result["DB: manual_heart_entity"]).toBeUndefined();
      expect(result["DB: app_heart"]).toBeUndefined();

      expect(result["_meta:geraeteinfo"]).toBeDefined();
      expect(result["_meta:geraeteinfo"].rows[0]).toEqual({
        device_name: "My Ring",
        fm_version: "1.0",
        device_address: "AA:BB:CC",
      });

      expect(result["_meta:benutzerprofil"]).toBeDefined();
      expect(result["_meta:benutzerprofil"].rows[0]).toEqual({
        nick: "Bob",
        geschlecht: "Männlich",
        gewicht_kg: 80,
        groesse_cm: 180,
        geburtstag: "1990-01",
        registriert: "2026-01-01",
      });

      expect(result["_meta:tagesziele"]).toBeDefined();
      expect(result["_meta:tagesziele"].rows[0]).toEqual({
        schritte_ziel: 10000,
        kalorien_ziel: 500,
        distanz_ziel_km: 8,
        sport_stunden: 1,
        schlaf_stunden: 8,
      });
    });

    it("should handle female gender and null values in user metadata", () => {
      const raw: DataSources = {
        "DB: heart_rate_detail": {
          type: "sqlite",
          columns: [],
          rows: [],
          fileName: "test.db",
        },
        "DB: user": {
          type: "sqlite",
          columns: ["nick", "gender", "weight", "height", "birthday", "register_date"],
          rows: [{ nick: null, gender: 2, weight: null, height: null, birthday: null, register_date: null }],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      expect(result["_meta:benutzerprofil"].rows[0]).toEqual({
        nick: null,
        geschlecht: "Weiblich",
        gewicht_kg: null,
        groesse_cm: null,
        geburtstag: null,
        registriert: null,
      });
    });

    it("should merge steps detail and total successfully", () => {
      const raw: DataSources = {
        "DB: step_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "counts", "miles", "calories"],
          rows: [
            {
              date_str: "2026-06-02",
              interval: 3600, // 60 min
              index_str: "8,9",
              counts: "1500,2000",
              miles: "1000,1400",
              calories: "50000,80000", // 50, 80 calories
            },
            {
              date_str: null as any, // triggers date_str ?? ""
              interval: null as any, // triggers interval ?? 900
              index_str: "10,11", // index_str ?? ""
              counts: "500", // counts[1] ?? 0 = 0 -> early return
              miles: null as any, // miles[0] ?? 0
              calories: null as any, // calories[0] ?? 0
            },
            {
              date_str: null as any,
              interval: null as any,
              index_str: null as any, // triggers index_str ?? ""
              counts: null as any, // triggers counts ?? ""
            }
          ],
          fileName: "test.db",
        },
        "DB: step_total": {
          type: "sqlite",
          columns: ["date_str", "step", "distance", "calorie"],
          rows: [
            {
              date_str: "2026-06-02",
              step: 3500,
              distance: 2400,
              calorie: 130000, // 130 calories
            },
            {
              date_str: "2026-06-01",
              step: 4000,
              distance: 3000,
              calorie: 150000, // 150 calories
            },
            {
              date_str: null as any, // triggers fallback
              step: null as any,
              distance: null as any,
              calorie: null as any,
            }
          ],
          fileName: "test.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const steps = result["🚶 Schritte"];
      expect(steps).toBeDefined();
      expect(steps.rows.length).toBe(6); // 3 detail points + 3 total rows
      expect(steps.rows[0]).toEqual({
        zeitpunkt: " 02:30",
        datum: "",
        schritte: 500,
        distanz_m: 0,
        kalorien: 0,
      });
      expect(steps.rows[3]).toEqual({
        datum: "",
        schritte_gesamt: 0,
        distanz_m: 0,
        kalorien: 0,
      });
      expect(steps.rows[4]).toEqual({
        datum: "2026-06-01",
        schritte_gesamt: 4000,
        distanz_m: 3000,
        kalorien: 150,
      });
      expect(steps.rows[5]).toEqual({
        datum: "2026-06-02",
        schritte_gesamt: 3500,
        distanz_m: 2400,
        kalorien: 130,
      });
    });

    it("should merge steps when only detail exists", () => {
      const raw: DataSources = {
        "DB: step_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "counts"],
          rows: [{ date_str: "2026-06-02", index_str: "8", counts: "1500" }],
          fileName: "test.db",
        },
      };
      const result = transformBlaupunktSources(raw);
      expect(result["🚶 Schritte"]).toBeDefined();
      expect(result["🚶 Schritte"].rows.length).toBe(1);
    });

    it("should merge steps when only total exists", () => {
      const raw: DataSources = {
        "DB: step_total": {
          type: "sqlite",
          columns: ["date_str", "step"],
          rows: [{ date_str: "2026-06-02", step: 3500 }],
          fileName: "test.db",
        },
      };
      const result = transformBlaupunktSources(raw);
      expect(result["🚶 Schritte"]).toBeDefined();
      expect(result["🚶 Schritte"].rows.length).toBe(1);
    });

    it("should cover stepFileName already set branch", () => {
      const raw: DataSources = {
        "DB: step_total": {
          type: "sqlite",
          columns: ["date_str", "step"],
          rows: [{ date_str: "2026-06-02", step: 3500 }],
          fileName: "test.db",
        },
        "DB: step_detail": {
          type: "sqlite",
          columns: ["date_str", "interval", "index_str", "counts"],
          rows: [{ date_str: "2026-06-02", index_str: "8", counts: "1500" }],
          fileName: "test.db",
        },
      };
      const result = transformBlaupunktSources(raw);
      expect(result["🚶 Schritte"]).toBeDefined();
    });

    it("should merge sleep phases and total successfully", () => {
      const raw: DataSources = {
        "DB: sleep_new_protocol": {
          type: "sqlite",
          columns: ["date_str", "detail", "st"],
          rows: [
            {
              date_str: "2026-06-02",
              detail: '[{"d":30,"t":1},{"d":90,"t":2},{"d":120,"t":3},{"d":60,"t":4},{"d":10,"t":5}]',
              st: 1780441200, // sleep start timestamp
            },
            {
              date_str: "2026-06-03",
              detail: 'corrupt',
              st: 0,
            },
            {
              date_str: "2026-06-03",
              detail: '{}', // triggers not-an-array check
              st: 0,
            },
            {
              date_str: "2026-06-03",
              detail: '[]', // triggers empty-array check
              st: 0,
            },
            {
              date_str: null as any, // triggers date_str ?? ""
              detail: '[{"t":9}]', // triggers phase.d ?? 0 and phaseType fallback
              st: 1780441200,
            },
            {
              date_str: "2026-06-02",
              detail: null as any, // triggers detail ?? ""
              st: 1780441200,
            }
          ],
          fileName: "sleep.db",
        },
        "DB: sleep_total": {
          type: "sqlite",
          columns: ["date_str", "total_sleep", "deep_sleep", "light_sleep", "rapid_sleep", "awake", "start_time", "end_time"],
          rows: [
            {
              date_str: "2026-06-02",
              total_sleep: 18000, // 300 min
              deep_sleep: 7200, // 120 min
              light_sleep: 5400, // 90 min
              rapid_sleep: 3600, // 60 min
              awake: 1800, // 30 min
              start_time: 1780441200,
              end_time: 1780459200,
            },
            {
              date_str: "2026-06-01",
              total_sleep: 28800, // 480 min
              deep_sleep: 10800, // 180 min
              light_sleep: 14400, // 240 min
              rapid_sleep: 3600, // 60 min
              awake: 0,
              start_time: 1780354800,
              end_time: 1780383600,
            },
            {
              date_str: null as any,
              total_sleep: null as any,
              deep_sleep: null as any,
              light_sleep: null as any,
              rapid_sleep: null as any,
              awake: null as any,
              start_time: null as any,
              end_time: null as any,
            }
          ],
          fileName: "sleep.db",
        },
      };

      const result = transformBlaupunktSources(raw);
      const sleep = result["😴 Schlaf"];
      expect(sleep).toBeDefined();
      expect(sleep.rows.length).toBe(9); // 6 phase rows + 3 total rows
      expect(sleep.rows[0].schlafphase).toBe("Wachphase");
      expect(sleep.rows[1].schlafphase).toBe("Leichtschlaf");
      expect(sleep.rows[2].schlafphase).toBe("Tiefschlaf");
      expect(sleep.rows[3].schlafphase).toBe("REM-Schlaf");
      expect(sleep.rows[4].schlafphase).toBe("Wachphase");
      expect(sleep.rows[5].schlafphase).toBe("Typ 9");

      // Sorted totals: "", 2026-06-01 then 2026-06-02
      const fallbackTotalRow = sleep.rows[6];
      expect(fallbackTotalRow.datum).toBe("");
      expect(fallbackTotalRow.schlafzeit_gesamt_min).toBe(0);

      const firstTotalRow = sleep.rows[7];
      expect(firstTotalRow.schlafzeit_gesamt_min).toBe(480);
      expect(firstTotalRow.tiefschlaf_min).toBe(180);
      expect(firstTotalRow.leichtschlaf_min).toBe(240);
      expect(firstTotalRow.rem_schlaf_min).toBe(60);
      expect(firstTotalRow.wachphasen_min).toBe(0);

      const secondTotalRow = sleep.rows[8];
      expect(secondTotalRow.schlafzeit_gesamt_min).toBe(300);
      expect(secondTotalRow.tiefschlaf_min).toBe(120);
      expect(secondTotalRow.leichtschlaf_min).toBe(90);
      expect(secondTotalRow.rem_schlaf_min).toBe(60);
      expect(secondTotalRow.wachphasen_min).toBe(30);
    });

    it("should merge sleep when only detail exists", () => {
      const raw: DataSources = {
        "DB: sleep_new_protocol": {
          type: "sqlite",
          columns: ["date_str", "detail", "st"],
          rows: [{ date_str: "2026-06-02", detail: '[{"d":30,"t":1}]', st: 1780441200 }],
          fileName: "sleep.db",
        },
      };
      const result = transformBlaupunktSources(raw);
      expect(result["😴 Schlaf"]).toBeDefined();
      expect(result["😴 Schlaf"].rows.length).toBe(1);
    });

    it("should merge sleep when only total exists", () => {
      const raw: DataSources = {
        "DB: sleep_total": {
          type: "sqlite",
          columns: ["date_str", "total_sleep"],
          rows: [{ date_str: "2026-06-02", total_sleep: 18000 }],
          fileName: "sleep.db",
        },
      };
      const result = transformBlaupunktSources(raw);
      expect(result["😴 Schlaf"]).toBeDefined();
      expect(result["😴 Schlaf"].rows.length).toBe(1);
    });

    it("should cover sleepFileName already set branch", () => {
      const raw: DataSources = {
        "DB: sleep_total": {
          type: "sqlite",
          columns: ["date_str", "total_sleep"],
          rows: [{ date_str: "2026-06-02", total_sleep: 18000 }],
          fileName: "sleep.db",
        },
        "DB: sleep_new_protocol": {
          type: "sqlite",
          columns: ["date_str", "detail", "st"],
          rows: [{ date_str: "2026-06-02", detail: '[{"d":30,"t":1}]', st: 1780441200 }],
          fileName: "sleep.db",
        },
      };
      const result = transformBlaupunktSources(raw);
      expect(result["😴 Schlaf"]).toBeDefined();
    });
  });

  describe("extractAvailableDates", () => {
    it("should extract unique date strings correctly from multiple sources and row keys", () => {
      const sources: DataSources = {
        s1: {
          type: "json",
          columns: ["datum"],
          rows: [{ datum: "2026-06-01" }, { datum: "2026-06-02" }],
          fileName: "s1",
        },
        s2: {
          type: "json",
          columns: ["date_str"],
          rows: [{ date_str: "2026-06-02" }, { date_str: "2026-06-03" }],
          fileName: "s2",
        },
        s3: {
          type: "json",
          columns: ["zeitpunkt"],
          rows: [
            { zeitpunkt: "2026-06-04 12:00" },
            { zeitpunkt: 12345 as any },
            {}, // triggers undefined fallback
            { zeitpunkt: "2026" }, // length < 10 branch
          ],
          fileName: "s3",
        },
      };

      const dates = extractAvailableDates(sources);
      expect(dates).toEqual(["2026-06-01", "2026-06-02", "2026-06-03", "2026-06-04"]);
    });
  });

  describe("filterRowsByDate", () => {
    it("should filter rows by date correctly using various fields", () => {
      const rows = [
        { datum: "2026-06-02" },
        { date_str: "2026-06-02" },
        { zeitpunkt: "2026-06-02 12:00" },
        { datum: "2026-06-03" }, // other date
        {}, // no date fields
      ];
      const result = filterRowsByDate(rows, "2026-06-02");
      expect(result.length).toBe(3);
    });
  });

  describe("computeDaySummary", () => {
    it("should compute day summary aggregates correctly", () => {
      const sources: DataSources = {
        "❤️ Herzfrequenz": {
          type: "json",
          columns: ["zeitpunkt", "datum", "herzfrequenz_bpm"],
          rows: [
            { datum: "2026-06-02", herzfrequenz_bpm: 60 },
            { datum: "2026-06-02", herzfrequenz_bpm: 80 },
            { datum: "2026-06-03", herzfrequenz_bpm: 90 }, // other day
          ],
          fileName: "test.db",
        },
        "🚶 Schritte": {
          type: "json",
          columns: ["datum", "schritte_gesamt", "distanz_m"],
          rows: [
            { datum: "2026-06-02", schritte_gesamt: 5000, distanz_m: 3500 },
          ],
          fileName: "test.db",
        },
        "😴 Schlaf": {
          type: "json",
          columns: ["datum", "schlafzeit_gesamt_min"],
          rows: [
            { datum: "2026-06-02", schlafzeit_gesamt_min: 420 },
          ],
          fileName: "test.db",
        },
        "🫁 Blutsauerstoff (SpO2)": {
          type: "json",
          columns: ["datum", "spo2_prozent"],
          rows: [
            { datum: "2026-06-02", spo2_prozent: 98 },
            { datum: "2026-06-02", spo2_prozent: 96 },
          ],
          fileName: "test.db",
        },
        "😰 Stresslevel": {
          type: "json",
          columns: ["datum", "stress_level"],
          rows: [
            { datum: "2026-06-02", stress_level: 30 },
            { datum: "2026-06-02", stress_level: 40 },
          ],
          fileName: "test.db",
        },
        "💚 HRV": {
          type: "json",
          columns: ["datum", "hrv_ms"],
          rows: [
            { datum: "2026-06-02", hrv_ms: 50 },
            { datum: "2026-06-02", hrv_ms: 60 },
          ],
          fileName: "test.db",
        },
        "🌡️ Körpertemperatur": {
          type: "json",
          columns: ["datum", "temperatur_celsius"],
          rows: [
            { datum: "2026-06-02", temperatur_celsius: 36.4 },
            { datum: "2026-06-02", temperatur_celsius: 36.6 },
          ],
          fileName: "test.db",
        },
        "_meta:tagesziele": {
          type: "json",
          columns: ["datum", "schritte_ziel"],
          rows: [{ datum: "2026-06-02", schritte_ziel: 10000 }],
          fileName: "test.db",
        },
        "DB: empty_source": {
          type: "json",
          columns: ["datum"],
          rows: [{ datum: "2026-06-03" }],
          fileName: "test.db",
        },
      };

      const summary = computeDaySummary(sources, "2026-06-02");
      expect(summary).toEqual({
        date: "2026-06-02",
        avgHeartRate: 70, // (60+80)/2
        totalSteps: 5000,
        totalDistance: 3500,
        sleepMinutes: 420,
        avgSpo2: 97, // (98+96)/2
        avgStress: 35, // (30+40)/2
        avgHrv: 55, // (50+60)/2
        avgTemp: 36.5, // (36.4+36.6)/2
      });
    });

    it("should compute steps sum from details if total row is missing", () => {
      const sources: DataSources = {
        "🚶 Schritte": {
          type: "json",
          columns: ["datum", "schritte"],
          rows: [
            { datum: "2026-06-02", schritte: 1000 },
            { datum: "2026-06-02", schritte: 2500 },
            { datum: "2026-06-02", schritte: null as any }, // triggers fallback
          ],
          fileName: "test.db",
        },
      };

      const summary = computeDaySummary(sources, "2026-06-02");
      expect(summary.totalSteps).toBe(3500);
      expect(summary.totalDistance).toBeNull();
    });

    it("should fallback to 0 for steps and sleep totals if fields are missing", () => {
      const sources: DataSources = {
        "🚶 Schritte": {
          type: "json",
          columns: ["datum", "schritte_gesamt", "distanz_m"],
          rows: [
            { datum: "2026-06-02", schritte_gesamt: null as any, distanz_m: null as any },
          ],
          fileName: "test.db",
        },
        "😴 Schlaf": {
          type: "json",
          columns: ["datum", "schlafzeit_gesamt_min"],
          rows: [
            { datum: "2026-06-02", schlafzeit_gesamt_min: null as any },
          ],
          fileName: "test.db",
        },
      };

      const summary = computeDaySummary(sources, "2026-06-02");
      expect(summary.totalSteps).toBe(0);
      expect(summary.totalDistance).toBe(0);
      expect(summary.sleepMinutes).toBe(0);
    });

    it("should handle empty or invalid rows gracefully for all metrics", () => {
      const sources: DataSources = {
        "❤️ Herzfrequenz": {
          type: "json",
          columns: ["datum", "herzfrequenz_bpm"],
          rows: [
            { datum: "2026-06-02", herzfrequenz_bpm: 0 },
            { datum: "2026-06-02", herzfrequenz_bpm: null as any },
          ],
          fileName: "test.db",
        },
        "🚶 Schritte": {
          type: "json",
          columns: ["datum", "schritte"],
          rows: [
            { datum: "2026-06-02", schritte: 0 },
          ],
          fileName: "test.db",
        },
        "😴 Schlaf": {
          type: "json",
          columns: ["datum", "schlafphase"],
          rows: [
            { datum: "2026-06-02", schlafphase: "Leichtschlaf" }, // no total sleep minutes row
          ],
          fileName: "test.db",
        },
        "🫁 Blutsauerstoff (SpO2)": {
          type: "json",
          columns: ["datum", "spo2_prozent"],
          rows: [
            { datum: "2026-06-02", spo2_prozent: 0 },
          ],
          fileName: "test.db",
        },
        "😰 Stresslevel": {
          type: "json",
          columns: ["datum", "stress_level"],
          rows: [
            { datum: "2026-06-02", stress_level: 0 },
          ],
          fileName: "test.db",
        },
        "💚 HRV": {
          type: "json",
          columns: ["datum", "hrv_ms"],
          rows: [
            { datum: "2026-06-02", hrv_ms: 0 },
          ],
          fileName: "test.db",
        },
        "🌡️ Körpertemperatur": {
          type: "json",
          columns: ["datum", "temperatur_celsius"],
          rows: [
            { datum: "2026-06-02", temperatur_celsius: 0 },
          ],
          fileName: "test.db",
        },
      };

      const summary = computeDaySummary(sources, "2026-06-02");
      expect(summary).toEqual({
        date: "2026-06-02",
        avgHeartRate: null,
        totalSteps: null,
        totalDistance: null,
        sleepMinutes: null,
        avgSpo2: null,
        avgStress: null,
        avgHrv: null,
        avgTemp: null,
      });
    });
  });
});
