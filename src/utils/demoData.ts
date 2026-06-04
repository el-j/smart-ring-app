import type { DataSources } from "../types/models";

export const createDemoData = (): DataSources => {
  const demoDatabases = {
    Schrittzaehler: { cols: ["id", "zeitpunkt", "schritte", "kalorien", "distanz_m"], rows: [] as Record<string, string | number>[] },
    Herzfrequenz_Puls: { cols: ["id", "zeitpunkt", "puls_bpm"], rows: [] as Record<string, string | number>[] },
    HRV_Herzfrequenzvariabilitaet: { cols: ["id", "zeitpunkt", "hrv_ms"], rows: [] as Record<string, string | number>[] },
    Sauerstoffsaettigung_SpO2: { cols: ["id", "zeitpunkt", "spo2_prozent"], rows: [] as Record<string, string | number>[] },
    Koerpertemperatur: { cols: ["id", "zeitpunkt", "temperatur_celsius"], rows: [] as Record<string, string | number>[] },
    Stress_Level: { cols: ["id", "zeitpunkt", "stress_score"], rows: [] as Record<string, string | number>[] },
    Schlafanalyse: { cols: ["id", "zeitpunkt", "schlafphase", "dauer_minuten"], rows: [] as Record<string, string | number>[] }
  };

  const sleepPhases = ["Tiefschlaf", "Leichtschlaf", "REM-Schlaf", "Wachphase"];

  for (let i = 0; i < 48; i += 1) {
    const minutesTotal = i * 30;
    const hours = Math.floor(minutesTotal / 60);
    const mins = minutesTotal % 60;
    const timeString = `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;

    demoDatabases.Schrittzaehler.rows.push({
      id: i,
      zeitpunkt: timeString,
      schritte: Math.floor(Math.random() * 400) + 50,
      kalorien: Math.floor(Math.random() * 15) + 2,
      distanz_m: Math.floor(Math.random() * 300) + 30
    });

    demoDatabases.Herzfrequenz_Puls.rows.push({ id: i, zeitpunkt: timeString, puls_bpm: Math.floor(Math.random() * 35) + 60 });
    demoDatabases.HRV_Herzfrequenzvariabilitaet.rows.push({ id: i, zeitpunkt: timeString, hrv_ms: Math.floor(Math.random() * 55) + 35 });
    demoDatabases.Sauerstoffsaettigung_SpO2.rows.push({ id: i, zeitpunkt: timeString, spo2_prozent: Math.floor(Math.random() * 4) + 96 });
    demoDatabases.Koerpertemperatur.rows.push({ id: i, zeitpunkt: timeString, temperatur_celsius: Number((Math.random() * 1.1 + 36.1).toFixed(1)) });
    demoDatabases.Stress_Level.rows.push({ id: i, zeitpunkt: timeString, stress_score: Math.floor(Math.random() * 60) + 15 });

    const phaseIdx = hours >= 23 || hours <= 6 ? Math.floor(Math.random() * 4) : 3;
    demoDatabases.Schlafanalyse.rows.push({
      id: i,
      zeitpunkt: timeString,
      schlafphase: sleepPhases[phaseIdx],
      dauer_minuten: Math.floor(Math.random() * 25) + 5
    });
  }

  const result: DataSources = {};
  Object.entries(demoDatabases).forEach(([key, value]) => {
    result[key] = {
      type: "json",
      columns: value.cols,
      rows: value.rows,
      fileName: "Demo"
    };
  });

  return result;
};
