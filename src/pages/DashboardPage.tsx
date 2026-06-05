import { useEffect, useMemo, useState, useCallback } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { BluetoothPanel } from "../components/BluetoothPanel";
import { ChartCard } from "../components/ChartCard";
import { DaySummaryCards } from "../components/DaySummaryCards";
import { DataSourceList } from "../components/DataSourceList";
import { DataTable } from "../components/DataTable";
import { EmptyState } from "../components/EmptyState";
import { LiveBackendPanel } from "../components/LiveBackendPanel";
import { ProcessingOverlay } from "../components/ProcessingOverlay";
import { ShizukuModal } from "../components/ShizukuModal";
import { UploadPanel } from "../components/UploadPanel";
import { StoragePanel } from "../components/StoragePanel";
import { useBluetooth } from "../hooks/useBluetooth";
import { useDataSources } from "../hooks/useDataSources";
import { toCsv, triggerDownload } from "../utils/export";
import { parseBackupFile } from "../utils/parser";
import type { DataSources } from "../types/models";
import { createDemoData } from "../utils/demoData";
import { loadData, saveData, clearData, mergeDataSources, exportData, importData } from "../utils/storage";
import {
  filterRowsByDate,
  computeDaySummary,
} from "../utils/dataTransform";

interface DashboardPageProps {
  onToast: (title: string, text: string, isError?: boolean) => void;
  isBackendMode: boolean;
}

export const DashboardPage = ({ onToast, isBackendMode }: DashboardPageProps) => {
  const { t, tSourceKey, locale } = useTranslation();
  const bluetooth = useBluetooth();
  const {
    sources,
    selectedKey,
    selected,
    tableColumns,
    filteredRows,
    search,
    setSources,
    setSelectedKey,
    setSearch
  } = useDataSources();
  const [processing, setProcessing] = useState({ open: false, title: "", status: "", progress: 0 });
  const [showShizuku, setShowShizuku] = useState(false);
  const [xAxisType, setXAxisType] = useState<"time" | "id">("time");
  const [yColumn, setYColumn] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [prevSelectedKey, setPrevSelectedKey] = useState("");

  const [shizukuActive, setShizukuActive] = useState(false);
  const [rootActive, setRootActive] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadSources = useCallback((sources: DataSources) => {
    setSources(sources);
    const keys = Object.keys(sources).filter((k) => !k.startsWith("_meta:"));
    // Prefer health time-series data (❤️ Herzfrequenz) over misc
    const healthPriority = ["Herzfrequenz", "Schritte", "Schlaf", "SpO2", "Stress", "HRV", "Temperatur"];
    const healthKey = keys.find((k) =>
      healthPriority.some((p) => k.includes(p))
    ) ?? keys[0] ?? "";
    setSelectedKey(healthKey);
  }, [setSources, setSelectedKey]);

  const loadBackendDatabases = useCallback(async () => {
    try {
      const res = await fetch("/api/databases");
      const dbs = (await res.json()) as string[];
      if (dbs.length > 0) {
        const activeDb = dbs[0];
        const tablesRes = await fetch(`/api/tables?db=${encodeURIComponent(activeDb)}`);
        const tables = (await tablesRes.json()) as string[];

        const newSources: DataSources = {};
        for (const tbl of tables) {
          try {
            const dataRes = await fetch(
              `/api/data?db=${encodeURIComponent(activeDb)}&table=${encodeURIComponent(tbl)}`
            );
            const parsed = (await dataRes.json()) as { columns: string[]; data: Record<string, string | number | null>[] };
            newSources[`DB: ${tbl}`] = {
              type: "sqlite",
              columns: parsed.columns,
              rows: parsed.data,
              fileName: activeDb
            };
          } catch {
            // Ignore
          }
        }
        loadSources(newSources);
      }
    } catch {
      onToast(t("common.error"), t("dashboard.toasts.sync_api_fail"), true);
    }
  }, [loadSources, onToast, t]);

  const checkBackendSystemStates = useCallback(async () => {
    try {
      const res = await fetch("/api/sync");
      const result = (await res.json()) as { success: boolean };
      if (result.success) {
        setRootActive(true);
        setShizukuActive(true);
        onToast(t("common.success"), t("dashboard.toasts.sync_success"));
        await loadBackendDatabases();
      } else {
        setRootActive(false);
        setShizukuActive(false);
      }
    } catch (err) {
      console.error("Backend state error:", err);
    }
  }, [loadBackendDatabases, onToast, t]);

  const onSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync");
      const result = (await res.json()) as { success: boolean };
      if (result.success) {
        onToast(t("common.success"), t("dashboard.toasts.sync_success"));
        await checkBackendSystemStates();
      } else {
        onToast(t("common.error"), t("dashboard.toasts.sync_fail"), true);
      }
    } catch {
      onToast(t("common.error"), t("dashboard.toasts.sync_conn_fail"), true);
    } finally {
      setSyncing(false);
    }
  };

  // Load data on mount
  useEffect(() => {
    const initData = async () => {
      const stored = await loadData();
      if (stored && Object.keys(stored).length > 0) {
        loadSources(stored);
      }
    };
    initData().catch(console.error);
  }, [loadSources]);

  useEffect(() => {
    if (isBackendMode) {
      const timer = setTimeout(() => {
        checkBackendSystemStates().catch(console.error);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isBackendMode, checkBackendSystemStates]);

  const onLoadDemo = async () => {
    const demo = createDemoData();
    loadSources(demo);
    await saveData(demo);
    onToast(t("common.success"), t("dashboard.toasts.demo_success"));
  };

  const onFileSelect = async (file: File) => {
    setProcessing({ open: true, title: t("dashboard.toasts.parse_start"), status: t("dashboard.toasts.parse_read"), progress: 20 });
    try {
      const newSources = await parseBackupFile(file);
      setProcessing({ open: true, title: t("dashboard.toasts.parse_start"), status: t("dashboard.toasts.parse_finalizing"), progress: 90 });
      
      const existing = await loadData();
      const merged = existing ? mergeDataSources(existing, newSources) : newSources;
      await saveData(merged);
      loadSources(merged);
      onToast(t("common.success"), t("dashboard.toasts.parse_success"));
    } catch (error) {
      onToast(t("common.error"), (error as Error).message, true);
    } finally {
      setProcessing({ open: false, title: "", status: "", progress: 0 });
    }
  };

  const onConnectBluetooth = async () => {
    const ok = await bluetooth.connect();
    if (ok) onToast(t("common.success"), t("dashboard.toasts.connected_success"));
    else onToast(t("common.error"), t("dashboard.toasts.connected_fail"), true);
  };

  const onMeasure = async () => {
    const rates = await bluetooth.measure();
    const dateStr = new Date().toISOString().split("T")[0];
    const timeNow = new Date().toLocaleTimeString();
    const rows = rates.map((hr, index) => ({ id: index + 1, zeitpunkt: `${dateStr} ${timeNow}`, puls_bpm: hr, status: t("sources.live_data") }));

    const merged: DataSources = {
      ...sources,
      "Live-Daten (Bluetooth)": {
        type: "json",
        columns: ["id", "zeitpunkt", "puls_bpm", "status"],
        rows,
        fileName: "Live-Bluetooth-Stream"
      }
    };
    loadSources(merged);
    await saveData(merged);
    setSelectedKey("Live-Daten (Bluetooth)");
    onToast(t("common.success"), t("dashboard.toasts.live_import_success"));
  };

  const onStorageExport = async () => {
    try {
      await exportData();
      onToast(t("common.success"), t("dashboard.toasts.export_success"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Fehler beim Exportieren";
      onToast(t("common.error"), msg, true);
    }
  };

  const onStorageImport = async (file: File) => {
    setProcessing({ open: true, title: t("dashboard.toasts.import_start"), status: t("dashboard.toasts.import_read"), progress: 30 });
    try {
      const imported = await importData(file);
      loadSources(imported);
      onToast(t("common.success"), t("dashboard.toasts.import_success"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Fehler beim Importieren";
      onToast(t("common.error"), msg, true);
    } finally {
      setProcessing({ open: false, title: "", status: "", progress: 0 });
    }
  };

  const onStorageClear = async () => {
    if (window.confirm(t("storage.confirm_clear"))) {
      try {
        await clearData();
        setSources({});
        setSelectedKey("");
        onToast(t("common.success"), t("dashboard.toasts.clear_success"));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Fehler beim Loeschen";
        onToast(t("common.error"), msg, true);
      }
    }
  };

  // ---- Date-based data filtering ----

  /** Dates available for the currently selected data source. */
  const sourceDates = useMemo(() => {
    if (!selected) return [];
    const dateSet = new Set<string>();
    selected.rows.forEach((row) => {
      const d = row.datum ?? row.date_str ?? row.zeitpunkt;
      if (typeof d === "string" && d.length >= 10) {
        dateSet.add(d.substring(0, 10));
      }
    });
    return Array.from(dateSet).sort();
  }, [selected]);

  /** Day summary using all sources. */
  const daySummary = useMemo(() => {
    if (!selectedDate) return null;
    return computeDaySummary(sources, selectedDate);
  }, [sources, selectedDate]);

  /** Rows filtered by selected date (or all rows if no date selected). */
  const dateFilteredRows = useMemo(() => {
    if (!selectedDate) return filteredRows;
    return filterRowsByDate(filteredRows, selectedDate);
  }, [filteredRows, selectedDate]);

  const selectedRows = dateFilteredRows;
  const selectedColumns = tableColumns;

  const numericColumns = useMemo(() => {
    return selectedColumns.filter((column) => {
      const low = column.toLowerCase();
      if (
        ["id", "time", "date", "zeit", "tag", "phase", "datum", "quelle", "sportart", "einschlaf", "aufwach", "schlafphase", "phase_typ"].some(
          (token) => low.includes(token)
        )
      ) return false;
      return selectedRows.some((row) => !Number.isNaN(Number(row[column])) && row[column] !== "" && row[column] !== null);
    });
  }, [selectedColumns, selectedRows]);

  const effectiveY = yColumn || numericColumns[0] || "";

  // Reset yColumn when source changes
  if (selectedKey !== prevSelectedKey) {
    setPrevSelectedKey(selectedKey);
    setYColumn("");
  }

  // Auto-select first available date when source changes
  if (sourceDates.length > 0 && !sourceDates.includes(selectedDate)) {
    setSelectedDate(sourceDates[sourceDates.length - 1] ?? "");
  }

  const onExport = (format: "csv" | "json") => {
    if (selectedRows.length === 0) {
      onToast(t("common.error"), t("dashboard.toasts.no_data_export"), true);
      return;
    }

    const fileName = `${selectedKey || "export"}_export.${format}`;
    if (format === "csv") {
      const csv = toCsv(selectedColumns, selectedRows);
      triggerDownload(csv, "text/csv;charset=utf-8;", fileName);
    } else {
      triggerDownload(JSON.stringify(selectedRows, null, 2), "application/json;charset=utf-8;", fileName);
    }
    onToast(t("common.success"), t("dashboard.toasts.download_success", { format: format.toUpperCase() }));
  };

  return (
    <>
      <main className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        <aside className="w-full overflow-y-auto border-b border-slate-800/80 bg-slate-900/30 p-6 lg:w-[420px] lg:border-b-0 lg:border-r">
          <div className="flex flex-col gap-6">
             <BluetoothPanel
              unsupported={bluetooth.state.unsupported}
              connected={bluetooth.state.connected}
              deviceName={bluetooth.state.deviceName || "Blaupunkt Ring"}
              battery={bluetooth.state.battery}
              pulse={bluetooth.state.pulse}
              logs={bluetooth.state.terminalLogs}
              onConnect={() => { onConnectBluetooth().catch(console.error); }}
              onDisconnect={bluetooth.disconnect}
              onMeasure={() => { onMeasure().catch(console.error); }}
            />
            {isBackendMode && (
              <LiveBackendPanel
                shizukuActive={shizukuActive}
                rootActive={rootActive}
                syncing={syncing}
                onSync={() => { onSync().catch(console.error); }}
              />
            )}
             <UploadPanel
              onLoadDemo={() => { onLoadDemo().catch(console.error); }}
              onFileSelect={(file) => { onFileSelect(file).catch(console.error); }}
              dimmed={isBackendMode}
            />
            <StoragePanel
              hasData={Object.keys(sources).filter((k) => !k.startsWith("_meta:")).length > 0}
              sourcesCount={Object.keys(sources).filter((k) => !k.startsWith("_meta:")).length}
              onExport={() => { onStorageExport().catch(console.error); }}
              onImport={(file) => { onStorageImport(file).catch(console.error); }}
              onClear={() => { onStorageClear().catch(console.error); }}
            />
            <DataSourceList
              sources={sources}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
            />
            <button
              type="button"
              onClick={() => setShowShizuku(true)}
              className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
            >
              {t("dashboard.guide_button")}
            </button>
          </div>
        </aside>

        <section className="relative flex flex-1 flex-col gap-6 overflow-auto bg-slate-950 p-6">
          {!selected && <EmptyState onLoadDemo={() => { onLoadDemo().catch(console.error); }} onConnectBluetooth={() => { onConnectBluetooth().catch(console.error); }} />}

          <div className={`${selected ? "flex" : "hidden"} flex-1 flex-col gap-6`}>
            {/* Header bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/80 p-5 shadow-xl">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <i className="fa-solid fa-table text-blue-400" /> {tSourceKey(selectedKey)}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {selectedRows.length} {t("dashboard.datasets")}
                  {selectedDate ? ` ${t("dashboard.at_date")} ${new Date(selectedDate + "T12:00:00").toLocaleDateString(locale === "de" ? "de-DE" : locale === "fr" ? "fr-FR" : locale === "es" ? "es-ES" : "en-US")}` : ""}
                  {" "}({selected?.fileName || t("common.internal")})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onExport("csv")}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-500/10 transition hover:from-blue-500 hover:to-blue-600"
                >
                  <i className="fa-solid fa-file-csv" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => onExport("json")}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <i className="fa-solid fa-file-code" /> Export JSON
                </button>
              </div>
            </div>

            {/* Day summary cards */}
            {daySummary && <DaySummaryCards summary={daySummary} />}

            {/* Chart */}
            <ChartCard
              rows={selectedRows}
              columns={selectedColumns}
              sourceKey={selectedKey}
              yColumn={effectiveY}
              onYColumnChange={setYColumn}
              xAxisType={xAxisType}
              onXAxisTypeChange={setXAxisType}
              selectedDate={selectedDate}
              availableDates={sourceDates}
              onDateChange={setSelectedDate}
            />

            {/* Data table */}
            <DataTable columns={selectedColumns} rows={selectedRows} search={search} onSearchChange={setSearch} />
          </div>
        </section>
      </main>
      <ProcessingOverlay open={processing.open} title={processing.title} status={processing.status} progress={processing.progress} />
      <ShizukuModal open={showShizuku} onClose={() => setShowShizuku(false)} />
    </>
  );
};
