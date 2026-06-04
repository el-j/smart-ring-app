import type { DataSources, DataRow, DataSource } from "../types/models";

/**
 * Data transformation utilities for Blaupunkt Ring backup data.
 *
 * The Blaupunkt backup SQLite tables store time-series data as
 * comma-separated value strings inside single rows.  These utilities
 * expand those raw strings into individual timestamped data points
 * that are ready for charting and tabular display.
 */

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Parse a comma-separated numeric string into an array of numbers. */
const parseCSV = (csv: string | null | undefined): number[] => {
  if (!csv || typeof csv !== "string") return [];
  return csv
    .split(",")
    .map((v) => Number(v.trim()))
    .filter((v) => !Number.isNaN(v));
};

/** Parse a JSON array string like "[97,98,96]" into number[]. */
const parseJsonArray = (val: string | null | undefined): number[] => {
  if (!val || typeof val !== "string") return [];
  try {
    const parsed = JSON.parse(val) as unknown;
    if (Array.isArray(parsed)) return parsed.map(Number).filter((n) => !Number.isNaN(n));
  } catch {
    /* fall through */
  }
  return parseCSV(val.replace(/[[\]]/g, ""));
};

/** Build a time label from a date string and a minute-of-day offset. */
const timeLabel = (dateStr: string, minuteOfDay: number): string => {
  const h = Math.floor(minuteOfDay / 60) % 24;
  const m = minuteOfDay % 60;
  return `${dateStr} ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/* ------------------------------------------------------------------ */
/*  Interval-based tables                                              */
/* ------------------------------------------------------------------ */

/**
 * Expand a row from heart_rate_detail / pressure_detail / hrv_detail.
 *
 * These tables store one row per day with:
 *   - `interval` – measurement interval in minutes (e.g. 5 for HR)
 *   - `index_str` – comma-separated slot indices
 *   - `value` – comma-separated measurement values
 *   - `date_str` – the calendar date
 *
 * The slot index multiplied by the interval gives the minute-of-day.
 * HRV data uses paired values (value,0,value,0 …) where every second
 * value is a padding zero that should be skipped.
 */
interface IntervalRow {
  date_str: string;
  interval: string | number;
  index_str: string;
  value: string;
  [key: string]: string | number | null | undefined;
}

const expandIntervalRow = (
  row: IntervalRow,
  valueLabel: string,
  isHrv = false
): DataRow[] => {
  const dateStr = String(row.date_str);
  const interval = Number(row.interval) || 5;
  const indices = parseCSV(row.index_str);
  const rawValues = parseCSV(row.value);

  const points: DataRow[] = [];

  if (isHrv) {
    // HRV stores pairs: value,0,value,0 – take every other value
    for (let i = 0; i < rawValues.length; i += 2) {
      const val = rawValues[i];
      if (val <= 0) continue;
      const slotIdx = Math.floor(i / 2);
      const minuteOfDay = slotIdx * interval;
      points.push({
        zeitpunkt: timeLabel(dateStr, minuteOfDay),
        datum: dateStr,
        [valueLabel]: val,
      });
    }
  } else {
    // Normal: one value per index slot
    // Use indices if they match values length, otherwise use sequential
    if (indices.length === rawValues.length) {
      indices.forEach((idx, i) => {
        const val = rawValues[i];
        if (val <= 0) return;
        const minuteOfDay = idx * interval;
        points.push({
          zeitpunkt: timeLabel(dateStr, minuteOfDay),
          datum: dateStr,
          [valueLabel]: val,
        });
      });
    } else {
      rawValues.forEach((val, i) => {
        if (val <= 0) return;
        const minuteOfDay = i * interval;
        points.push({
          zeitpunkt: timeLabel(dateStr, minuteOfDay),
          datum: dateStr,
          [valueLabel]: val,
        });
      });
    }
  }

  return points;
};

/* ------------------------------------------------------------------ */
/*  Blood Oxygen                                                       */
/* ------------------------------------------------------------------ */

const expandBloodOxygenRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const minArr = parseJsonArray(String(row.min_array ?? ""));
  const maxArr = parseJsonArray(String(row.max_array ?? ""));

  const points: DataRow[] = [];
  const len = Math.max(minArr.length, maxArr.length);

  for (let h = 0; h < len; h++) {
    const minVal = minArr[h] ?? 0;
    const maxVal = maxArr[h] ?? 0;
    const avg = minVal > 0 && maxVal > 0 ? Math.round((minVal + maxVal) / 2) : minVal || maxVal;
    if (avg <= 0) continue;
    points.push({
      zeitpunkt: timeLabel(dateStr, h * 60),
      datum: dateStr,
      spo2_prozent: avg,
      spo2_min: minVal,
      spo2_max: maxVal,
    });
  }

  return points;
};

/* ------------------------------------------------------------------ */
/*  Sleep                                                              */
/* ------------------------------------------------------------------ */

const SLEEP_TYPE_MAP: Record<number, string> = {
  1: "Wachphase",
  2: "Leichtschlaf",
  3: "Tiefschlaf",
  4: "REM-Schlaf",
  5: "Wachphase",
};

const expandSleepRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const detailStr = String(row.detail ?? "");
  const startTime = Number(row.st) || 0;

  let phases: Array<{ d: number; t: number }> = [];
  try {
    phases = JSON.parse(detailStr) as Array<{ d: number; t: number }>;
  } catch {
    return [];
  }

  if (!Array.isArray(phases) || phases.length === 0) return [];

  const points: DataRow[] = [];
  let elapsed = 0;

  phases.forEach((phase) => {
    const duration = phase.d ?? 0;
    const phaseType = SLEEP_TYPE_MAP[phase.t] ?? `Typ ${phase.t}`;
    const phaseStart = startTime + elapsed * 60;
    const d = new Date(phaseStart * 1000);
    const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

    points.push({
      zeitpunkt: label,
      datum: dateStr,
      schlafphase: phaseType,
      dauer_minuten: duration,
      phase_typ: phase.t,
    });

    elapsed += duration;
  });

  return points;
};

/* ------------------------------------------------------------------ */
/*  Sleep Totals                                                       */
/* ------------------------------------------------------------------ */

const expandSleepTotal = (rows: DataRow[]): DataRow[] => {
  return rows.map((row) => {
    const totalMin = Math.round(Number(row.total_sleep ?? 0) / 60);
    const deepMin = Math.round(Number(row.deep_sleep ?? 0) / 60);
    const lightMin = Math.round(Number(row.light_sleep ?? 0) / 60);
    const remMin = Math.round(Number(row.rapid_sleep ?? 0) / 60);
    const awakeMin = Math.round(Number(row.awake ?? 0) / 60);

    const startTs = Number(row.start_time ?? 0);
    const endTs = Number(row.end_time ?? 0);
    const startLabel = startTs > 0 ? new Date(startTs * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "–";
    const endLabel = endTs > 0 ? new Date(endTs * 1000).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "–";

    return {
      datum: String(row.date_str ?? ""),
      schlafzeit_gesamt_min: totalMin,
      tiefschlaf_min: deepMin,
      leichtschlaf_min: lightMin,
      rem_schlaf_min: remMin,
      wachphasen_min: awakeMin,
      einschlafzeit: startLabel,
      aufwachzeit: endLabel,
    };
  });
};

/* ------------------------------------------------------------------ */
/*  Step Detail                                                        */
/* ------------------------------------------------------------------ */

const expandStepDetailRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const interval = Number(row.interval ?? 900);
  const intervalMin = Math.round(interval / 60);
  const indices = parseCSV(String(row.index_str ?? ""));
  const counts = parseCSV(String(row.counts ?? ""));
  const miles = parseCSV(String(row.miles ?? ""));
  const calories = parseCSV(String(row.calories ?? ""));

  const points: DataRow[] = [];

  indices.forEach((idx, i) => {
    const stepCount = counts[i] ?? 0;
    if (stepCount <= 0) return;
    const minuteOfDay = idx * intervalMin;

    points.push({
      zeitpunkt: timeLabel(dateStr, minuteOfDay),
      datum: dateStr,
      schritte: stepCount,
      distanz_m: miles[i] ?? 0,
      kalorien: Math.round((calories[i] ?? 0) / 1000),
    });
  });

  return points;
};

/* ------------------------------------------------------------------ */
/*  Step Totals                                                        */
/* ------------------------------------------------------------------ */

const expandStepTotal = (rows: DataRow[]): DataRow[] => {
  return rows.map((row) => ({
    datum: String(row.date_str ?? ""),
    schritte_gesamt: Number(row.step ?? 0),
    distanz_m: Number(row.distance ?? 0),
    kalorien: Math.round(Number(row.calorie ?? 0) / 1000),
  }));
};

/* ------------------------------------------------------------------ */
/*  Temperature                                                        */
/* ------------------------------------------------------------------ */

const expandTemperatureRows = (rows: DataRow[]): DataRow[] => {
  return rows
    .filter((row) => {
      const temp = Number(row.temperature ?? 0);
      return temp > 0;
    })
    .map((row) => {
      const dateStr = String(row.date_str ?? "");
      const minute = Number(row.min ?? 0);
      const rawTemp = Number(row.temperature ?? 0);
      // Blaupunkt stores temperature as raw value * 0.1 offset from 30°C
      // or sometimes as direct °C * 10. Values like 20 mean ~32.0°C
      const tempCelsius = rawTemp > 100 ? rawTemp / 10 : 30 + rawTemp * 0.1;

      return {
        zeitpunkt: timeLabel(dateStr, minute),
        datum: dateStr,
        temperatur_celsius: Number(tempCelsius.toFixed(1)),
      };
    });
};

/* ------------------------------------------------------------------ */
/*  Sport/Exercise                                                     */
/* ------------------------------------------------------------------ */

const expandSportRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const rateValues = parseCSV(String(row.rate_value ?? ""));
  const startTs = Number(row.start_time ?? 0);
  const sportType = Number(row.sport_type ?? 0);
  const sportNames: Record<number, string> = {
    1: "Laufen",
    2: "Gehen",
    3: "Radfahren",
    4: "Training",
    5: "Schwimmen",
  };

  if (rateValues.length === 0) {
    return [{
      datum: dateStr,
      sportart: sportNames[sportType] ?? `Sport ${sportType}`,
      dauer_min: Number(row.duration ?? 0),
      distanz_m: Number(row.distance ?? 0),
      kalorien: Math.round(Number(row.calories ?? 0) / 1000),
      schritte: Number(row.steps ?? 0),
      avg_herzfrequenz: Number(row.avg_rate ?? 0),
    }];
  }

  return rateValues.map((hr, i) => {
    const ts = startTs + i * 60;
    const d = new Date(ts * 1000);
    const label = `${dateStr} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    return {
      zeitpunkt: label,
      datum: dateStr,
      herzfrequenz_bpm: hr,
      sportart: sportNames[sportType] ?? `Sport ${sportType}`,
    };
  });
};

/* ------------------------------------------------------------------ */
/*  Source Intervals (minutes) – used by ChartCard to build 24h grid   */
/* ------------------------------------------------------------------ */

export const SOURCE_INTERVALS: Record<string, number> = {
  "❤️ Herzfrequenz": 30,
  "🫁 Blutsauerstoff (SpO2)": 60,
  "🌡️ Körpertemperatur": 30,
  "😰 Stresslevel": 30,
  "💚 HRV": 30,
  "🚶 Schritte": 60,
  "😴 Schlaf": 0,        // sleep uses phase data, not interval grid
  "🏃 Sportaktivität": 0, // sport uses session data, not interval grid
};

/* ------------------------------------------------------------------ */
/*  Main Transformer                                                   */
/* ------------------------------------------------------------------ */

/**
 * Detect whether the extracted DataSources look like they came from a
 * Blaupunkt Ring backup (qc_database.db) and transform them into
 * chart-ready, human-readable data sources.
 *
 * Metadata (user profile, device info, goals) is stored under `_meta:`
 * prefix keys so the sidebar can filter them out while DaySummaryCards
 * can still access them.
 */
export const transformBlaupunktSources = (raw: DataSources): DataSources => {
  const result: DataSources = {};
  let isBlaupunktDb = false;

  // Accumulators for merged sources
  const stepDetailRows: DataRow[] = [];
  const stepTotalRows: DataRow[] = [];
  const sleepPhaseRows: DataRow[] = [];
  const sleepTotalRows: DataRow[] = [];
  let stepFileName = "";
  let sleepFileName = "";

  // Check if this looks like a Blaupunkt database by looking for known table names
  const knownTables = [
    "heart_rate_detail",
    "step_detail",
    "step_total",
    "blood_oxygen",
    "temperature_entity",
    "pressure_detail",
    "hrv_detail",
    "sleep_new_protocol",
    "sleep_total",
    "app_heart",
    "sport_plus_detail",
  ];

  const tableKeys = Object.keys(raw);
  for (const known of knownTables) {
    if (tableKeys.some((k) => k.includes(known))) {
      isBlaupunktDb = true;
      break;
    }
  }

  if (!isBlaupunktDb) return raw;

  // Process each known table
  for (const [key, source] of Object.entries(raw)) {
    const tableName = key.replace("DB: ", "").toLowerCase();

    // ---- Heart Rate Detail ----
    if (tableName === "heart_rate_detail") {
      const allPoints: DataRow[] = [];
      source.rows.forEach((row) => {
        allPoints.push(...expandIntervalRow(row as unknown as IntervalRow, "herzfrequenz_bpm"));
      });
      if (allPoints.length > 0) {
        result["❤️ Herzfrequenz"] = {
          type: "json",
          columns: ["zeitpunkt", "datum", "herzfrequenz_bpm"],
          rows: allPoints.sort((a, b) => String(a.zeitpunkt ?? "").localeCompare(String(b.zeitpunkt ?? ""))),
          fileName: source.fileName,
        };
      }
      continue;
    }

    // ---- Step Detail (accumulate for merging) ----
    if (tableName === "step_detail") {
      source.rows.forEach((row) => {
        stepDetailRows.push(...expandStepDetailRow(row));
      });
      if (!stepFileName) stepFileName = source.fileName;
      continue;
    }

    // ---- Step Total (accumulate for merging) ----
    if (tableName === "step_total") {
      stepTotalRows.push(...expandStepTotal(source.rows));
      if (!stepFileName) stepFileName = source.fileName;
      continue;
    }

    // ---- Blood Oxygen ----
    if (tableName === "blood_oxygen") {
      const allPoints: DataRow[] = [];
      source.rows.forEach((row) => {
        allPoints.push(...expandBloodOxygenRow(row));
      });
      if (allPoints.length > 0) {
        result["🫁 Blutsauerstoff (SpO2)"] = {
          type: "json",
          columns: ["zeitpunkt", "datum", "spo2_prozent", "spo2_min", "spo2_max"],
          rows: allPoints.sort((a, b) => String(a.zeitpunkt ?? "").localeCompare(String(b.zeitpunkt ?? ""))),
          fileName: source.fileName,
        };
      }
      continue;
    }

    // ---- Temperature ----
    if (tableName === "temperature_entity") {
      const rows = expandTemperatureRows(source.rows);
      if (rows.length > 0) {
        result["🌡️ Körpertemperatur"] = {
          type: "json",
          columns: ["zeitpunkt", "datum", "temperatur_celsius"],
          rows: rows.sort((a, b) => String(a.zeitpunkt ?? "").localeCompare(String(b.zeitpunkt ?? ""))),
          fileName: source.fileName,
        };
      }
      continue;
    }

    // ---- Pressure/Stress Detail ----
    if (tableName === "pressure_detail") {
      const allPoints: DataRow[] = [];
      source.rows.forEach((row) => {
        allPoints.push(...expandIntervalRow(row as unknown as IntervalRow, "stress_level"));
      });
      if (allPoints.length > 0) {
        result["😰 Stresslevel"] = {
          type: "json",
          columns: ["zeitpunkt", "datum", "stress_level"],
          rows: allPoints.sort((a, b) => String(a.zeitpunkt ?? "").localeCompare(String(b.zeitpunkt ?? ""))),
          fileName: source.fileName,
        };
      }
      continue;
    }

    // ---- HRV Detail ----
    if (tableName === "hrv_detail") {
      const allPoints: DataRow[] = [];
      source.rows.forEach((row) => {
        allPoints.push(...expandIntervalRow(row as unknown as IntervalRow, "hrv_ms", true));
      });
      if (allPoints.length > 0) {
        result["💚 HRV (Herzratenvariabilität)"] = {
          type: "json",
          columns: ["zeitpunkt", "datum", "hrv_ms"],
          rows: allPoints.sort((a, b) => String(a.zeitpunkt ?? "").localeCompare(String(b.zeitpunkt ?? ""))),
          fileName: source.fileName,
        };
      }
      continue;
    }

    // ---- Sleep Protocol (accumulate for merging) ----
    if (tableName === "sleep_new_protocol") {
      source.rows.forEach((row) => {
        sleepPhaseRows.push(...expandSleepRow(row));
      });
      if (!sleepFileName) sleepFileName = source.fileName;
      continue;
    }

    // ---- Sleep Total (accumulate for merging) ----
    if (tableName === "sleep_total") {
      sleepTotalRows.push(...expandSleepTotal(source.rows));
      if (!sleepFileName) sleepFileName = source.fileName;
      continue;
    }

    // ---- Manual Heart (App) — skip, already captured in heart_rate_detail ----
    if (tableName === "app_heart") {
      continue;
    }

    // ---- Sport Detail ----
    if (tableName === "sport_plus_detail") {
      const allPoints: DataRow[] = [];
      source.rows.forEach((row) => {
        allPoints.push(...expandSportRow(row));
      });
      if (allPoints.length > 0) {
        result["🏃 Sportaktivität"] = {
          type: "json",
          columns: allPoints[0] ? Object.keys(allPoints[0]) : [],
          rows: allPoints,
          fileName: source.fileName,
        };
      }
      continue;
    }

    // ---- Skip metadata/config tables ----
    if (
      ["android_metadata", "room_master_table", "device_setting", "sync_entity",
       "watch_face", "watch_face_index", "pay_watch_face", "custom_face",
       "menstruation", "contact_entity", "music_to_device", "song_menu",
       "ebook_entity", "feedback", "message_push", "gps_detail",
       "meta", "dictionaries", "breakpoint", "block",
       "okdownloadresponsefilename", "taskfiledirty",
       "manual_heart_entity", "blood_pressure", "blood_sugar",
       "blood_oxygen_manual", "pressure_manual", "hrv_manual",
       "app_sugar", "app_continuous_sugar", "blood_pressure_manual",
       "app_temperature", "sleep_lunch_protocol",
      ].includes(tableName)
    ) {
      continue;
    }

    // ---- Device info (hidden from sidebar via _meta: prefix) ----
    if (tableName === "device_entity") {
      result["_meta:geraeteinfo"] = {
        type: source.type,
        columns: ["device_name", "fm_version", "device_address"],
        rows: source.rows.map((r) => ({
          device_name: r.device_name ?? null,
          fm_version: r.fm_version ?? null,
          device_address: r.device_address ?? null,
        })),
        fileName: source.fileName,
      };
      continue;
    }

    // ---- User info (hidden from sidebar via _meta: prefix) ----
    if (tableName === "user") {
      result["_meta:benutzerprofil"] = {
        type: source.type,
        columns: ["nick", "geschlecht", "gewicht_kg", "groesse_cm", "geburtstag", "registriert"],
        rows: source.rows.map((r) => ({
          nick: r.nick ?? null,
          geschlecht: Number(r.gender) === 1 ? "Männlich" : "Weiblich",
          gewicht_kg: r.weight ?? null,
          groesse_cm: r.height ?? null,
          geburtstag: r.birthday ?? null,
          registriert: r.register_date ?? null,
        })),
        fileName: source.fileName,
      };
      continue;
    }

    // ---- Target/Goal info (hidden from sidebar via _meta: prefix) ----
    if (tableName === "target_entity") {
      result["_meta:tagesziele"] = {
        type: source.type,
        columns: ["schritte_ziel", "kalorien_ziel", "distanz_ziel_km", "sport_stunden", "schlaf_stunden"],
        rows: source.rows.map((r) => ({
          schritte_ziel: r.goal_steps ?? null,
          kalorien_ziel: r.goal_calorie ?? null,
          distanz_ziel_km: r.goal_distance ?? null,
          sport_stunden: r.goal_sport_time ?? null,
          schlaf_stunden: r.goal_sleep_time ?? null,
        })),
        fileName: source.fileName,
      };
      continue;
    }

    // ---- Sleep Detail (old format) ----
    if (tableName === "sleep_detail") {
      // Skip old sleep detail in favor of sleep_new_protocol
      continue;
    }

    // ---- Skip non-health sources from backup (XML prefs, cookies, config, etc.) ----
    const keyLower = key.toLowerCase();
    if (
      keyLower.startsWith("satz:") ||
      keyLower.includes("cookies") ||
      keyLower.includes("pref") ||
      keyLower.includes("exit-info") ||
      keyLower.includes("metadata") ||
      keyLower.includes("master_table") ||
      keyLower.includes("setting") ||
      keyLower.includes("sync") ||
      keyLower.includes("watch_face") ||
      keyLower.includes("custom_face") ||
      keyLower.includes("contact") ||
      keyLower.includes("music") ||
      keyLower.includes("song") ||
      keyLower.includes("ebook") ||
      keyLower.includes("feedback") ||
      keyLower.includes("message") ||
      keyLower.includes("gps") ||
      keyLower.includes("breakpoint") ||
      keyLower.includes("block") ||
      keyLower.includes("okdownload") ||
      keyLower.includes("taskfile") ||
      keyLower.includes("menstruation") ||
      keyLower.includes("manual") ||
      keyLower.includes("blood_pressure") ||
      keyLower.includes("blood_sugar") ||
      keyLower.includes("lunch_protocol") ||
      keyLower.includes("pay_") ||
      keyLower.includes("dictionaries") ||
      keyLower.includes("meta")
    ) {
      continue;
    }

    // ---- Pass through other unknown tables ----
    result[key] = source;
  }

  // ---- Build merged sources ----

  // Merge steps: detail rows + daily totals
  if (stepDetailRows.length > 0 || stepTotalRows.length > 0) {
    const allStepRows = [
      ...stepDetailRows.sort((a, b) => String(a.zeitpunkt ?? "").localeCompare(String(b.zeitpunkt ?? ""))),
      ...stepTotalRows.sort((a, b) => String(a.datum ?? "").localeCompare(String(b.datum ?? ""))),
    ];
    const allCols = new Set<string>();
    allStepRows.forEach((r) => Object.keys(r).forEach((k) => allCols.add(k)));
    result["🚶 Schritte"] = {
      type: "json",
      columns: Array.from(allCols),
      rows: allStepRows,
      fileName: stepFileName,
    };
  }

  // Merge sleep: phase rows + daily totals
  if (sleepPhaseRows.length > 0 || sleepTotalRows.length > 0) {
    const allSleepRows = [
      ...sleepPhaseRows,
      ...sleepTotalRows.sort((a, b) => String(a.datum ?? "").localeCompare(String(b.datum ?? ""))),
    ];
    const allCols = new Set<string>();
    allSleepRows.forEach((r) => Object.keys(r).forEach((k) => allCols.add(k)));
    result["😴 Schlaf"] = {
      type: "json",
      columns: Array.from(allCols),
      rows: allSleepRows,
      fileName: sleepFileName,
    };
  }

  return result;
};

/* ------------------------------------------------------------------ */
/*  Day Summary Extraction                                             */
/* ------------------------------------------------------------------ */

export interface DaySummary {
  date: string;
  avgHeartRate: number | null;
  totalSteps: number | null;
  totalDistance: number | null;
  sleepMinutes: number | null;
  avgSpo2: number | null;
  avgStress: number | null;
  avgHrv: number | null;
  avgTemp: number | null;
}

/** Extract all unique dates from all data sources. */
export const extractAvailableDates = (sources: DataSources): string[] => {
  const dateSet = new Set<string>();

  Object.values(sources).forEach((source: DataSource) => {
    source.rows.forEach((row) => {
      const d = row.datum ?? row.date_str ?? row.zeitpunkt;
      if (typeof d === "string" && d.length >= 10) {
        dateSet.add(d.substring(0, 10));
      }
    });
  });

  return Array.from(dateSet).sort();
};

/** Filter rows to a specific date. */
export const filterRowsByDate = (rows: DataRow[], date: string): DataRow[] => {
  return rows.filter((row) => {
    const d = row.datum ?? row.date_str ?? row.zeitpunkt;
    return typeof d === "string" && d.startsWith(date);
  });
};

/** Compute summary statistics for a given date across all sources. */
export const computeDaySummary = (sources: DataSources, date: string): DaySummary => {
  const summary: DaySummary = {
    date,
    avgHeartRate: null,
    totalSteps: null,
    totalDistance: null,
    sleepMinutes: null,
    avgSpo2: null,
    avgStress: null,
    avgHrv: null,
    avgTemp: null,
  };

  Object.entries(sources).forEach(([key, source]) => {
    const dayRows = filterRowsByDate(source.rows, date);
    if (dayRows.length === 0) return;

    // Skip _meta: sources for summary computation
    if (key.startsWith("_meta:")) return;

    if (key.includes("Herzfrequenz")) {
      const values = dayRows.map((r) => Number(r.herzfrequenz_bpm)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgHeartRate = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("Schritte")) {
      // Use schritte_gesamt from total rows, or sum detail schritte
      const totalRow = dayRows.find((r) => r.schritte_gesamt !== undefined);
      if (totalRow) {
        summary.totalSteps = Number(totalRow.schritte_gesamt ?? 0);
        summary.totalDistance = Number(totalRow.distanz_m ?? 0);
      } else {
        const stepValues = dayRows.map((r) => Number(r.schritte ?? 0)).filter((v) => v > 0);
        if (stepValues.length > 0) {
          summary.totalSteps = stepValues.reduce((a, b) => a + b, 0);
        }
      }
    }

    if (key.includes("Schlaf")) {
      const totalRow = dayRows.find((r) => r.schlafzeit_gesamt_min !== undefined);
      if (totalRow) {
        summary.sleepMinutes = Number(totalRow.schlafzeit_gesamt_min ?? 0);
      }
    }

    if (key.includes("SpO2")) {
      const values = dayRows.map((r) => Number(r.spo2_prozent)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgSpo2 = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("Stress")) {
      const values = dayRows.map((r) => Number(r.stress_level)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgStress = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("HRV")) {
      const values = dayRows.map((r) => Number(r.hrv_ms)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgHrv = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      }
    }

    if (key.includes("Temperatur")) {
      const values = dayRows.map((r) => Number(r.temperatur_celsius)).filter((v) => v > 0);
      if (values.length > 0) {
        summary.avgTemp = Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));
      }
    }
  });

  return summary;
};
