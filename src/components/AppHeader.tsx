import { Link, NavLink } from "react-router-dom";

interface AppHeaderProps {
  canInstall: boolean;
  onInstall: () => void;
  modeText: string;
}

export const AppHeader = ({ canInstall, onInstall, modeText }: AppHeaderProps) => {
  return (
    <header className="z-10 flex items-center justify-between border-b border-slate-800/80 bg-slate-900/90 px-6 py-4 shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-teal-500 shadow-lg shadow-blue-500/20">
          <i className="fa-solid fa-ring animate-pulse text-lg text-white" />
        </div>
        <div>
          <h1 className="flex items-center gap-2 text-base font-bold tracking-tight text-white">
            BP Ring Exporter Pro
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">v3.2 Worker</span>
          </h1>
          <p className="text-xs text-slate-400">Multi-Threaded Backup Parser & Bluetooth Live-Receiver</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <nav className="hidden items-center gap-2 text-xs md:flex">
          <NavLink to="/" end className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
            Home
          </NavLink>
          <NavLink to="/app" className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
            Dashboard
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
            About
          </NavLink>
          <NavLink to="/impressum" className={({ isActive }) => `rounded-lg border px-3 py-2 transition ${isActive ? "border-indigo-500 bg-indigo-500/20 text-indigo-300" : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"}`}>
            Impressum
          </NavLink>
          <Link to="https://github.com/el-j/smart-ring-app" target="_blank" rel="noreferrer" className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-blue-300 hover:bg-blue-500/20">
            GitHub
          </Link>
        </nav>
        <button
          type="button"
          onClick={onInstall}
          className={`${canInstall ? "flex" : "hidden"} items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700`}
        >
          <i className="fa-solid fa-cloud-arrow-down text-emerald-400" /> App installieren
        </button>
        <div
          className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
            modeText === "Termux Live-Modus"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
              : "border-blue-500/20 bg-blue-500/10 text-blue-400"
          }`}
        >
          <span
            className={`h-2 w-2 animate-ping rounded-full ${
              modeText === "Termux Live-Modus" ? "bg-emerald-400" : "bg-blue-400"
            }`}
          />
          <span>{modeText}</span>
        </div>
      </div>
    </header>
  );
};
