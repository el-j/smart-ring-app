import { useTranslation } from "../hooks/useTranslation";
import type { DaySummary } from "../utils/dataTransform";

interface DaySummaryCardsProps {
  summary: DaySummary;
}

interface MetricCardData {
  icon: string;
  label: string;
  value: string;
  unit: string;
  color: string;
  bgColor: string;
}

const formatMinutesToHours = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
};

export const DaySummaryCards = ({ summary }: DaySummaryCardsProps) => {
  const { tColumn, locale } = useTranslation();
  const cards: MetricCardData[] = [];

  const langLocale = locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-US";

  if (summary.avgHeartRate !== null) {
    cards.push({
      icon: "fa-solid fa-heart-pulse",
      label: tColumn("avg_herzfrequenz"),
      value: String(summary.avgHeartRate),
      unit: "BPM",
      color: "text-rose-400",
      bgColor: "from-rose-500/10 to-rose-600/5 border-rose-500/20",
    });
  }

  if (summary.totalSteps !== null) {
    cards.push({
      icon: "fa-solid fa-person-walking",
      label: tColumn("schritte"),
      value: summary.totalSteps.toLocaleString(langLocale),
      unit: summary.totalDistance ? `${(summary.totalDistance / 1000).toFixed(1)} km` : "",
      color: "text-blue-400",
      bgColor: "from-blue-500/10 to-blue-600/5 border-blue-500/20",
    });
  }

  if (summary.sleepMinutes !== null && summary.sleepMinutes > 0) {
    cards.push({
      icon: "fa-solid fa-moon",
      label: tColumn("schlafzeit"),
      value: formatMinutesToHours(summary.sleepMinutes),
      unit: "",
      color: "text-indigo-400",
      bgColor: "from-indigo-500/10 to-indigo-600/5 border-indigo-500/20",
    });
  }

  if (summary.avgSpo2 !== null) {
    cards.push({
      icon: "fa-solid fa-lungs",
      label: tColumn("avg_spo2"),
      value: String(summary.avgSpo2),
      unit: "%",
      color: "text-red-400",
      bgColor: "from-red-500/10 to-red-600/5 border-red-500/20",
    });
  }

  if (summary.avgStress !== null) {
    cards.push({
      icon: "fa-solid fa-brain",
      label: tColumn("avg_stress"),
      value: String(summary.avgStress),
      unit: "/ 100",
      color: "text-purple-400",
      bgColor: "from-purple-500/10 to-purple-600/5 border-purple-500/20",
    });
  }

  if (summary.avgHrv !== null) {
    cards.push({
      icon: "fa-solid fa-wave-square",
      label: tColumn("avg_hrv"),
      value: String(summary.avgHrv),
      unit: "ms",
      color: "text-emerald-400",
      bgColor: "from-emerald-500/10 to-emerald-600/5 border-emerald-500/20",
    });
  }

  if (summary.avgTemp !== null) {
    cards.push({
      icon: "fa-solid fa-temperature-half",
      label: tColumn("avg_temp"),
      value: String(summary.avgTemp),
      unit: "°C",
      color: "text-amber-400",
      bgColor: "from-amber-500/10 to-amber-600/5 border-amber-500/20",
    });
  }

  if (cards.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {cards.map((card) => (
        <div
          key={card.label}
          className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-4 shadow-lg transition-all duration-200 hover:scale-[1.02] hover:shadow-xl ${card.bgColor}`}
        >
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {card.label}
              </p>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span className={`text-xl font-bold ${card.color}`}>
                  {card.value}
                </span>
                {card.unit && (
                  <span className="text-[10px] font-medium text-slate-500">
                    {card.unit}
                  </span>
                )}
              </div>
            </div>
            <i className={`${card.icon} ${card.color} mt-0.5 text-lg opacity-60`} />
          </div>
          {/* Subtle animated glow on hover */}
          <div className="absolute -inset-1 -z-10 rounded-2xl bg-gradient-to-r from-transparent via-white/[0.02] to-transparent opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100" />
        </div>
      ))}
    </div>
  );
};
