import type { DataSources, DataRow } from "../../types/models";
import { expandIntervalRow } from "./expandIntervalRow";
import type { IntervalRow } from "./expandIntervalRow";
import { expandStepDetailRow } from "./expandStepDetailRow";
import { expandStepTotal } from "./expandStepTotal";
import { expandBloodOxygenRow } from "./expandBloodOxygenRow";
import { expandTemperatureRows } from "./expandTemperatureRows";
import { expandSleepRow } from "./expandSleepRow";
import { expandSleepTotal } from "./expandSleepTotal";
import { expandSportRow } from "./expandSportRow";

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
          rows: allPoints.sort((a, b) => String(a.zeitpunkt).localeCompare(String(b.zeitpunkt))),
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
          rows: allPoints.sort((a, b) => String(a.zeitpunkt).localeCompare(String(b.zeitpunkt))),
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
          rows: rows.sort((a, b) => String(a.zeitpunkt).localeCompare(String(b.zeitpunkt))),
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
          rows: allPoints.sort((a, b) => String(a.zeitpunkt).localeCompare(String(b.zeitpunkt))),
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
          rows: allPoints.sort((a, b) => String(a.zeitpunkt).localeCompare(String(b.zeitpunkt))),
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
          columns: Object.keys(allPoints[0]),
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
    const skipKeywords = [
      "cookies", "pref", "exit-info", "metadata", "master_table", "setting",
      "sync", "watch_face", "custom_face", "contact", "music", "song",
      "ebook", "feedback", "message", "gps", "breakpoint", "block",
      "okdownload", "taskfile", "menstruation", "manual", "blood_pressure",
      "blood_sugar", "lunch_protocol", "pay_", "dictionaries", "meta"
    ];
    if (
      keyLower.startsWith("satz:") ||
      skipKeywords.some((kw) => keyLower.includes(kw))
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
      ...stepDetailRows.sort((a, b) => String(a.zeitpunkt).localeCompare(String(b.zeitpunkt))),
      ...stepTotalRows.sort((a, b) => String(a.datum).localeCompare(String(b.datum))),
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
      ...sleepTotalRows.sort((a, b) => String(a.datum).localeCompare(String(b.datum))),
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
