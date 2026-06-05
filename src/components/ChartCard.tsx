import {
  Chart,
  LineController,
  BarController,
  LineElement,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
} from "chart.js";
import { useTranslation } from "../hooks/useTranslation";
import { useEffect, useMemo, useRef } from "react";
import type { DataRow } from "../types/models";
import { SOURCE_INTERVALS } from "../utils/dataTransform";

Chart.register(
  LineController,
  BarController,
  LineElement,
  BarElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend
);

interface ChartCardProps {
  rows: DataRow[];
  columns: string[];
  sourceKey: string;
  yColumn: string;
  onYColumnChange: (value: string) => void;
  xAxisType: "time" | "id";
  onXAxisTypeChange: (type: "time" | "id") => void;
  selectedDate: string;
  availableDates: string[];
  onDateChange: (date: string) => void;
}

const getColor = (columnName: string) => {
  const low = columnName.toLowerCase();
  if (["puls", "heart", "bpm", "herzfrequenz"].some((s) => low.includes(s)))
    return ["#f43f5e", "#fda4af", "rgba(244,63,94,0.08)"] as const;
  if (low.includes("hrv"))
    return ["#14b8a6", "#5eead4", "rgba(20,184,166,0.08)"] as const;
  if (["spo2", "sauerstoff"].some((s) => low.includes(s)))
    return ["#ef4444", "#f87171", "rgba(239,68,68,0.08)"] as const;
  if (["temp", "grad", "temperatur"].some((s) => low.includes(s)))
    return ["#f59e0b", "#fbbf24", "rgba(245,158,11,0.08)"] as const;
  if (low.includes("stress") || low.includes("druck"))
    return ["#a855f7", "#c084fc", "rgba(168,85,247,0.08)"] as const;
  if (["schritt", "step", "distanz"].some((s) => low.includes(s)))
    return ["#3b82f6", "#60a5fa", "rgba(59,130,246,0.08)"] as const;
  if (["schlaf", "sleep", "dauer"].some((s) => low.includes(s)))
    return ["#818cf8", "#a5b4fc", "rgba(129,140,248,0.08)"] as const;
  if (low.includes("kalor"))
    return ["#f97316", "#fb923c", "rgba(249,115,22,0.08)"] as const;
  return ["#3b82f6", "#10b981", "rgba(59,130,246,0.08)"] as const;
};

/** Extract a time-only label from a row for the x-axis. */
const getTimeLabel = (row: DataRow, timeCol: string): string => {
  const raw = row[timeCol];
  if (typeof raw !== "string") return String(raw ?? "");
  // If label is "2026-06-02 14:30", extract just "14:30"
  const spaceIdx = raw.indexOf(" ");
  if (spaceIdx >= 0 && raw.length > spaceIdx + 1) {
    return raw.substring(spaceIdx + 1);
  }
  return raw;
};

/**
 * Build a complete 24h time grid and map data points onto it.
 * Missing slots get null (shown as gaps for line charts)
 * or 0 (for bar charts).
 */
const build24hGrid = (
  rows: DataRow[],
  timeCol: string,
  yColumn: string,
  intervalMinutes: number,
  isBarChart: boolean
): { labels: string[]; values: (number | null)[] } => {
  const totalSlots = Math.floor((24 * 60) / intervalMinutes);
  const labels: string[] = [];
  const values: (number | null)[] = [];

  // Build lookup from time label → value
  const dataMap = new Map<string, number>();
  rows.forEach((row) => {
    const timeLabel = getTimeLabel(row, timeCol);
    const val = Number(row[yColumn]);
    if (!Number.isNaN(val) && val > 0) {
      dataMap.set(timeLabel, val);
    }
  });

  for (let i = 0; i < totalSlots; i++) {
    const minuteOfDay = i * intervalMinutes;
    const h = Math.floor(minuteOfDay / 60) % 24;
    const m = minuteOfDay % 60;
    const label = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    labels.push(label);

    const dataValue = dataMap.get(label);
    if (dataValue !== undefined) {
      values.push(dataValue);
    } else {
      // Bar charts: show 0 for empty slots. Line charts: show null for gaps.
      values.push(isBarChart ? 0 : null);
    }
  }

  return { labels, values };
};

export const ChartCard = ({
  rows,
  columns,
  sourceKey,
  yColumn,
  onYColumnChange,
  xAxisType,
  onXAxisTypeChange,
  selectedDate,
  availableDates,
  onDateChange,
}: ChartCardProps) => {
  const { t, tColumn, locale } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  const numericColumns = useMemo(() => {
    return columns.filter((column) => {
      const low = column.toLowerCase();
      if (
        ["id", "time", "date", "zeit", "tag", "phase", "datum", "quelle", "sportart", "einschlaf", "aufwach", "schlafphase", "phase_typ"].some(
          (token) => low.includes(token)
        )
      )
        return false;
      return rows.some(
        (row) => !Number.isNaN(Number(row[column])) && row[column] !== null && row[column] !== ""
      );
    });
  }, [columns, rows]);

  const timeCol = useMemo(() => {
    return (
      columns.find((column) =>
        ["zeitpunkt", "zeit", "time", "date", "datum", "tag"].some((token) =>
          column.toLowerCase().includes(token)
        )
      ) ?? "id"
    );
  }, [columns]);

  // Compute stats for the visible data
  const stats = useMemo(() => {
    if (!yColumn || rows.length === 0) return null;
    const values = rows.map((r) => Number(r[yColumn])).filter((v) => !Number.isNaN(v) && v > 0);
    if (values.length === 0) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
    return { min, max, avg, count: values.length };
  }, [rows, yColumn]);

  // Determine if we should use bar chart (for steps, calories, sleep duration)
  const useBarChart = useMemo(() => {
    const low = (yColumn || "").toLowerCase();
    return ["schritt", "kalor", "dauer", "schritte_gesamt", "distanz"].some((s) => low.includes(s));
  }, [yColumn]);

  // Determine the interval for this source (for 24h grid)
  const intervalMinutes = useMemo(() => {
    return SOURCE_INTERVALS[sourceKey] ?? 0;
  }, [sourceKey]);

  useEffect(() => {
    if (!canvasRef.current || !yColumn || rows.length === 0) return;

    const [lineColor, pointColor, fillColor] = getColor(yColumn);

    // Decide whether to use 24h grid
    const use24hGrid = selectedDate && xAxisType === "time" && intervalMinutes > 0;

    let labels: string[];
    let values: (number | null)[];

    if (use24hGrid) {
      const grid = build24hGrid(rows, timeCol, yColumn, intervalMinutes, useBarChart);
      labels = grid.labels;
      values = grid.values;
    } else {
      labels = rows.map((row, idx) => {
        if (xAxisType === "time") return getTimeLabel(row, timeCol);
        return `${idx + 1}`;
      });
      values = rows.map((row) => {
        const val = Number(row[yColumn]);
        return Number.isNaN(val) ? null : val;
      });
    }

    chartRef.current?.destroy();

    const chartType = useBarChart ? "bar" : "line";

    chartRef.current = new Chart(canvasRef.current.getContext("2d")!, {
      type: chartType,
      data: {
        labels,
        datasets: [
          {
            label: tColumn(yColumn),
            data: values,
            borderColor: lineColor,
            backgroundColor: useBarChart
              ? `${lineColor}88`
              : fillColor,
            borderWidth: useBarChart ? 0 : 2.5,
            tension: 0.35,
            fill: !useBarChart,
            pointRadius: use24hGrid ? 2 : (rows.length > 100 ? 1.5 : 3),
            pointHitRadius: 12,
            pointBackgroundColor: pointColor,
            pointBorderColor: "transparent",
            borderRadius: useBarChart ? 4 : undefined,
            spanGaps: false, // Show gaps where data is missing
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 400 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            titleColor: "#e2e8f0",
            bodyColor: "#cbd5e1",
            borderColor: "rgba(51, 65, 85, 0.5)",
            borderWidth: 1,
            cornerRadius: 8,
            padding: 12,
            displayColors: false,
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex ?? 0;
                if (use24hGrid) {
                  return `${selectedDate} ${labels[idx] ?? ""}`;
                }
                const row = rows[idx];
                const fullTime = row ? String(row[timeCol] ?? "") : "";
                return fullTime || `Index ${idx + 1}`;
              },
              label: (item) => {
                const val = item.parsed.y;
                if (val === null || val === undefined) return t("dashboard.keine_daten");
                const col = yColumn.toLowerCase();
                if (col.includes("herzfrequenz") || col.includes("bpm")) return `${val} BPM`;
                if (col.includes("spo2")) return `${val} %`;
                if (col.includes("hrv")) return `${val} ms`;
                if (col.includes("stress")) return `Stress: ${val}`;
                if (col.includes("temp")) return `${val} °C`;
                if (col.includes("schritt")) return `${val.toLocaleString()} ${t("columns.schritte")}`;
                if (col.includes("kalor")) return `${val} kcal`;
                if (col.includes("dauer")) return `${val} min`;
                if (col.includes("distanz")) return `${val} m`;
                return `${val}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { color: "rgba(51, 65, 85, 0.2)" },
            ticks: {
              color: "#94a3b8",
              maxRotation: 45,
              autoSkip: true,
              maxTicksLimit: use24hGrid ? 24 : 24,
              font: { size: 10 },
            },
          },
          y: {
            grid: { color: "rgba(51, 65, 85, 0.2)" },
            ticks: {
              color: "#94a3b8",
              font: { size: 10 },
              callback: (value) => {
                const col = yColumn.toLowerCase();
                if (col.includes("temp")) return `${value}°`;
                if (col.includes("spo2")) return `${value}%`;
                return String(value);
              },
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [rows, yColumn, xAxisType, timeCol, useBarChart, intervalMinutes, selectedDate, sourceKey, t, tColumn]);

  if (numericColumns.length === 0 || rows.length === 0) return null;

  return (
    <div className="flex flex-shrink-0 flex-col rounded-2xl border border-slate-800/80 bg-slate-900/80 p-5 shadow-xl" style={{ minHeight: "22rem" }}>
      {/* Header row */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {t("dashboard.visualisation")}
          </h3>
          {/* Y-Column Selector */}
          <div className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1">
            <select
              value={yColumn}
              onChange={(event) => onYColumnChange(event.target.value)}
              className="bg-transparent text-[10px] text-slate-200 outline-none"
            >
              {numericColumns.map((column) => (
                <option key={column} value={column}>
                  {tColumn(column).toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Date navigation */}
          {availableDates.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const idx = availableDates.indexOf(selectedDate);
                  if (idx > 0) onDateChange(availableDates[idx - 1]);
                }}
                disabled={availableDates.indexOf(selectedDate) <= 0}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400 transition hover:text-slate-200 disabled:opacity-30"
              >
                <i className="fa-solid fa-chevron-left" />
              </button>
              <select
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-200 outline-none"
              >
                <option value="">{t("dashboard.all_days")}</option>
                {availableDates.map((d) => (
                  <option key={d} value={d}>
                    {new Date(d + "T12:00:00").toLocaleDateString(
                      locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-US",
                      {
                        weekday: "short",
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      }
                    )}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const idx = availableDates.indexOf(selectedDate);
                  if (idx < availableDates.length - 1) onDateChange(availableDates[idx + 1]);
                }}
                disabled={availableDates.indexOf(selectedDate) >= availableDates.length - 1}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[10px] text-slate-400 transition hover:text-slate-200 disabled:opacity-30"
              >
                <i className="fa-solid fa-chevron-right" />
              </button>
            </div>
          )}

          {/* X-Axis toggle */}
          <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
            <button
              type="button"
              onClick={() => onXAxisTypeChange("time")}
              className={`rounded-md px-3 py-1 text-[10px] font-medium transition duration-150 ${
                xAxisType === "time"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t("dashboard.axis_time")}
            </button>
            <button
              type="button"
              onClick={() => onXAxisTypeChange("id")}
              className={`rounded-md px-3 py-1 text-[10px] font-medium transition duration-150 ${
                xAxisType === "id"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t("dashboard.axis_index")}
            </button>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="mb-3 flex gap-4 text-[10px]">
          <span className="text-slate-500">
            <span className="font-semibold text-emerald-400">{stats.count}</span> {t("dashboard.measure_points")}
          </span>
          <span className="text-slate-500">
            Min: <span className="font-semibold text-blue-400">{stats.min}</span>
          </span>
          <span className="text-slate-500">
            Max: <span className="font-semibold text-rose-400">{stats.max}</span>
          </span>
          <span className="text-slate-500">
            Ø: <span className="font-semibold text-amber-400">{stats.avg}</span>
          </span>
          {selectedDate && intervalMinutes > 0 && (
            <span className="text-slate-500">
              {t("dashboard.timeline_axis")}
            </span>
          )}
        </div>
      )}

      {/* Chart canvas */}
      <div className="relative min-h-0 flex-1" style={{ minHeight: "14rem" }}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
};
