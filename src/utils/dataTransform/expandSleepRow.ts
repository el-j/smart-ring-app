import type { DataRow } from "../../types/models";

export const SLEEP_TYPE_MAP: Record<number, string> = {
  1: "Wachphase",
  2: "Leichtschlaf",
  3: "Tiefschlaf",
  4: "REM-Schlaf",
  5: "Wachphase",
};

export const expandSleepRow = (row: DataRow): DataRow[] => {
  const dateStr = String(row.date_str ?? "");
  const detailStr = String(row.detail ?? "");
  const startTime = Number(row.st) || 0;
  let phases: Array<{ d: number; t: number }>;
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
