import { useState, useEffect } from "react";
import { useTranslation } from "../hooks/useTranslation";
import { CloudSyncManager, providers } from "../utils/syncPlugin";
import type { Locale } from "../utils/i18n";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: string;
  onChangeTheme: (theme: string) => void;
}

export const SettingsModal = ({ isOpen, onClose, theme, onChangeTheme }: SettingsModalProps) => {
  const { locale, setLocale, t } = useTranslation();
  const [activeTab, setActiveTab] = useState<"general" | "sync" | "legal">("general");

  // General Settings State
  const [deviceProfile, setDeviceProfile] = useState(() => localStorage.getItem("device_profile") || "blaupunkt");

  // Sync Settings State
  const [syncEnabled, setSyncEnabled] = useState(false);
  const [providerId, setProviderId] = useState("webdav");
  const [config, setConfig] = useState<Record<string, string>>({});
  const [syncStatus, setSyncStatus] = useState("");
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const settings = CloudSyncManager.getSettings();
      setTimeout(() => {
        setSyncEnabled(settings.enabled);
        setProviderId(settings.providerId);
        setConfig(settings.config);
        setSyncStatus("");
      }, 0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveGeneral = () => {
    localStorage.setItem("device_profile", deviceProfile);
  };

  const handleSaveSyncSettings = (enabled: boolean, provId: string, conf: Record<string, string>) => {
    CloudSyncManager.saveSettings(enabled, provId, conf);
  };

  const testConnection = async () => {
    setTesting(true);
    setSyncStatus(t("settings.sync.testing"));
    const provider = providers[providerId];
    if (provider) {
      const ok = await provider.testConnection(config);
      if (ok) {
        setSyncStatus(t("settings.sync.test_success"));
      } else {
        setSyncStatus(t("settings.sync.test_fail"));
      }
    }
    setTesting(false);
  };

  const syncPull = async () => {
    setSyncing(true);
    setSyncStatus(t("settings.sync.syncing"));
    const ok = await CloudSyncManager.syncPullAndMerge();
    if (ok) {
      setSyncStatus(t("settings.sync.pull_success"));
      window.location.reload(); // Reload to populate newly pulled sources
    } else {
      setSyncStatus(t("settings.sync.pull_fail"));
    }
    setSyncing(false);
  };

  const syncPush = async () => {
    setSyncing(true);
    setSyncStatus(t("settings.sync.syncing"));
    const ok = await CloudSyncManager.syncPush();
    if (ok) {
      setSyncStatus(t("settings.sync.push_success"));
    } else {
      setSyncStatus(t("settings.sync.push_fail"));
    }
    setSyncing(false);
  };

  const currentProvider = providers[providerId];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="relative flex h-[620px] w-full max-w-4xl flex-col rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/50 px-6 py-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <i className="fa-solid fa-sliders text-indigo-400" />
            {t("settings.title")}
          </h2>
          <button
            onClick={() => {
              handleSaveGeneral();
              onClose();
            }}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <i className="fa-solid fa-xmark text-lg" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Tabs Sidebar */}
          <aside className="w-48 border-r border-slate-800 bg-slate-950/40 p-4 flex flex-col gap-1.5">
            <button
              onClick={() => setActiveTab("general")}
              className={`flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition text-left ${
                activeTab === "general"
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              }`}
            >
              <i className="fa-solid fa-gears w-4 text-center" />
              {t("settings.tab_general")}
            </button>
            <button
              onClick={() => setActiveTab("sync")}
              className={`flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition text-left ${
                activeTab === "sync"
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              }`}
            >
              <i className="fa-solid fa-cloud-arrow-up w-4 text-center" />
              {t("settings.tab_sync")}
            </button>
            <button
              onClick={() => setActiveTab("legal")}
              className={`flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition text-left ${
                activeTab === "legal"
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/10"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              }`}
            >
              <i className="fa-solid fa-scale-balanced w-4 text-center" />
              {t("settings.tab_legal")}
            </button>
          </aside>

          {/* Tab Content Panels */}
          <main className="flex-1 overflow-y-auto bg-slate-900/40 p-6">
            {activeTab === "general" && (
              <div className="flex flex-col gap-6">
                <div>
                  <h3 className="text-sm font-bold text-white mb-4">{t("settings.general.title")}</h3>
                  
                  {/* Language Setting */}
                  <div className="flex flex-col gap-1.5 mb-4">
                    <label className="text-xs font-semibold text-slate-400">{t("settings.general.lang")}</label>
                    <select
                      value={locale}
                      onChange={(e) => setLocale(e.target.value as Locale)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none cursor-pointer hover:border-slate-600"
                    >
                      <option value="de">Deutsch</option>
                      <option value="en">English</option>
                      <option value="fr">Français</option>
                      <option value="es">Español</option>
                    </select>
                  </div>

                  {/* Theme Selector */}
                  <div className="flex flex-col gap-1.5 mb-4">
                    <label className="text-xs font-semibold text-slate-400">{t("settings.general.theme")}</label>
                    <select
                      value={theme}
                      onChange={(e) => onChangeTheme(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none cursor-pointer hover:border-slate-600"
                    >
                      <option value="slate">Slate Dark (Classic)</option>
                      <option value="indigo">Midnight Indigo (Pulsing)</option>
                      <option value="teal">Aurora Teal (Clean)</option>
                    </select>
                  </div>

                  {/* Resellers / Device Profile Select */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-400">{t("settings.general.device_profile")}</label>
                    <select
                      value={deviceProfile}
                      onChange={(e) => {
                        setDeviceProfile(e.target.value);
                        localStorage.setItem("device_profile", e.target.value);
                      }}
                      className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none cursor-pointer hover:border-slate-600"
                    >
                      <option value="blaupunkt">Blaupunkt Smart Ring (Default)</option>
                      <option value="xiaomi">Xiaomi / Zepp Ring Profile</option>
                      <option value="ringconn">RingConn Smart Ring (Compatibility Mock)</option>
                      <option value="oura">Oura Ring (Cloud Adapter Placeholder)</option>
                      <option value="watch">Generic Smart Watch / BLE Profile</option>
                    </select>
                    <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
                      {t("settings.general.device_hint")}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "sync" && (
              <div className="flex flex-col gap-5">
                <div>
                  <h3 className="text-sm font-bold text-white mb-2">{t("settings.sync.title")}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-4">
                    {t("settings.sync.subtitle")}
                  </p>

                  {/* Enable Switch */}
                  <div className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/20 p-4 mb-4">
                    <input
                      type="checkbox"
                      id="sync_enabled_check"
                      checked={syncEnabled}
                      onChange={(e) => {
                        setSyncEnabled(e.target.checked);
                        handleSaveSyncSettings(e.target.checked, providerId, config);
                      }}
                      className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                    />
                    <label htmlFor="sync_enabled_check" className="text-xs font-semibold text-slate-200 cursor-pointer select-none">
                      {t("settings.sync.toggle_label")}
                    </label>
                  </div>

                  {syncEnabled && (
                    <div className="flex flex-col gap-4 animate-fadeIn">
                      {/* Provider Select */}
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-slate-400">{t("settings.sync.provider")}</label>
                        <select
                          value={providerId}
                          onChange={(e) => {
                            setProviderId(e.target.value);
                            handleSaveSyncSettings(syncEnabled, e.target.value, {});
                            setConfig({});
                          }}
                          className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none cursor-pointer"
                        >
                          <option value="webdav">WebDAV / Nextcloud Sync</option>
                          <option value="gdrive">Google Drive Integration</option>
                          <option value="icloud">Apple iCloud Drive Adapter</option>
                        </select>
                      </div>

                      {/* Provider Dynamic Config Fields */}
                      {currentProvider && (
                        <div className="flex flex-col gap-3 rounded-xl border border-slate-800/80 bg-slate-950/10 p-4">
                          <h4 className="text-xs font-bold text-slate-300">{currentProvider.name} Config</h4>
                          
                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs text-slate-400">{currentProvider.fields.label}</label>
                            <input
                              type={currentProvider.fields.type}
                              value={config[currentProvider.fields.key] || ""}
                              onChange={(e) => {
                                const newConfig = { ...config, [currentProvider.fields.key]: e.target.value };
                                setConfig(newConfig);
                                handleSaveSyncSettings(syncEnabled, providerId, newConfig);
                              }}
                              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none"
                              placeholder={`Enter ${currentProvider.fields.key}`}
                            />
                          </div>

                          {/* Render common login fields if WebDAV */}
                          {providerId === "webdav" && (
                            <>
                              <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-slate-400">Username</label>
                                <input
                                  type="text"
                                  value={config.username || ""}
                                  onChange={(e) => {
                                    const newConfig = { ...config, username: e.target.value };
                                    setConfig(newConfig);
                                    handleSaveSyncSettings(syncEnabled, providerId, newConfig);
                                  }}
                                  className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none"
                                  placeholder="WebDAV Username"
                                />
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <label className="text-xs text-slate-400">Password / Application Token</label>
                                <input
                                  type="password"
                                  value={config.password || ""}
                                  onChange={(e) => {
                                    const newConfig = { ...config, password: e.target.value };
                                    setConfig(newConfig);
                                    handleSaveSyncSettings(syncEnabled, providerId, newConfig);
                                  }}
                                  className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none"
                                  placeholder="Password or Nextcloud App Token"
                                />
                              </div>
                            </>
                          )}

                          {/* Control Buttons */}
                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            <button
                              type="button"
                              onClick={() => { testConnection().catch(console.error); }}
                              disabled={testing || syncing}
                              className="rounded-lg bg-slate-800 border border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                            >
                              {testing ? "Testing..." : "Test Connection"}
                            </button>
                            <button
                              type="button"
                              onClick={() => { syncPull().catch(console.error); }}
                              disabled={testing || syncing}
                              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
                            >
                              Sync from Cloud
                            </button>
                            <button
                              type="button"
                              onClick={() => { syncPush().catch(console.error); }}
                              disabled={testing || syncing}
                              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                              Sync to Cloud
                            </button>
                          </div>

                          {syncStatus && (
                            <p className="text-[11px] font-semibold text-indigo-300 mt-1 animate-pulse">
                              Status: {syncStatus}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "legal" && (
              <div className="flex flex-col gap-6">
                {/* German Legal Notice */}
                <div>
                  <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                    <i className="fa-solid fa-circle-info text-blue-400" />
                    {t("impressum.title")}
                  </h3>
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/20 p-4 text-xs text-slate-300 leading-relaxed flex flex-col gap-2">
                    <p className="font-semibold text-white">{t("impressum.project")}</p>
                    <p>{t("impressum.responsible")}</p>
                    <p>E-Mail: info@smart-ring-app.local</p>
                    <p>{t("impressum.contact")}</p>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Angaben gemäß § 5 DDG (Digitale-Dienste-Gesetz). Diese Applikation wird als freie Open-Source Software rein lokal und nicht-kommerziell angeboten.
                    </p>
                  </div>
                </div>

                {/* GDPR Local Storage Disclaimer */}
                <div>
                  <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                    <i className="fa-solid fa-shield-halved text-emerald-400" />
                    {t("legal.gdpr.title")}
                  </h3>
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/20 p-4 text-xs text-slate-300 leading-relaxed">
                    <p className="mb-2 font-semibold text-white">{t("legal.gdpr.subtitle")}</p>
                    <p className="mb-2">
                      {t("legal.gdpr.desc1")}
                    </p>
                    <p>
                      {t("legal.gdpr.desc2")}
                    </p>
                  </div>
                </div>

                {/* Blaupunkt Affiliation Disclaimer */}
                <div>
                  <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
                    <i className="fa-solid fa-copyright text-amber-400" />
                    {t("legal.disclaimer.title")}
                  </h3>
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/20 p-4 text-xs text-slate-300 leading-relaxed">
                    <p className="font-semibold text-white mb-1">{t("legal.disclaimer.subtitle")}</p>
                    <p>
                      {t("legal.disclaimer.desc")}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
