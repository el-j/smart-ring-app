import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppHeader } from "./components/AppHeader";
import { Toast } from "./components/Toast";
import { usePwaInstall } from "./hooks/usePwaInstall";
import { useToast } from "./hooks/useToast";
import { AboutPage } from "./pages/AboutPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ImpressumPage } from "./pages/ImpressumPage";
import { LandingPage } from "./pages/LandingPage";
import { useTranslation } from "./hooks/useTranslation";

const App = () => {
  const { canInstall, install } = usePwaInstall();
  const { toast, showToast } = useToast();
  const [isBackendMode, setIsBackendMode] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    fetch("/api/databases", { signal: AbortSignal.timeout(2000) })
      .then((res) => {
        const isJson = res.headers.get("content-type")?.includes("application/json");
        if (res.ok && isJson) setIsBackendMode(true);
      })
      .catch(() => {});
  }, []);

  const onInstall = () => {
    install().then((accepted) => {
      if (accepted) showToast(t("common.success"), t("common.pwa_installed"));
    }).catch(console.error);
  };

  const modeText = isBackendMode ? t("backend.title") : t("header.local_mode");

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-950 text-slate-100">
      <AppHeader canInstall={canInstall} onInstall={onInstall} modeText={modeText} isLiveMode={isBackendMode} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<DashboardPage onToast={showToast} isBackendMode={isBackendMode} />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/impressum" element={<ImpressumPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast state={toast} />
    </div>
  );
};

export default App;
