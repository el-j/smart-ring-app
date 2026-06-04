import { Link } from "react-router-dom";
import { useState } from "react";

export const LandingPage = () => {
  const [activeTab, setActiveTab] = useState<"blaupunkt" | "xiaomi">("blaupunkt");

  return (
    <main className="flex-1 overflow-y-auto bg-slate-950 text-slate-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 py-20 text-center lg:px-8 lg:py-28">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-indigo-900/40 via-slate-950 to-slate-950 -z-10" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -z-10" />
        
        <div className="mx-auto max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-400 backdrop-blur-md mb-6 animate-pulse">
            ✨ Neue Version 0.0.1 • 100% Offline & Privat
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Smart Ring App
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-400 max-w-2xl mx-auto">
            Analysiere, visualisiere und exportiere alle deine Gesundheitsdaten von deinem Smart Ring. 
            Vollständig lokal im Browser, ohne Registrierung, ohne Cloud-Zwang und ohne Tracker.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <Link
              to="/app"
              className="rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-indigo-600/50"
            >
              App starten
            </Link>
            <a
              href="https://github.com/el-j/smart-ring-app"
              target="_blank"
              rel="noreferrer"
              className="text-sm font-semibold leading-6 text-slate-300 hover:text-white transition-colors duration-200"
            >
              GitHub Quellcode <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-6 lg:px-8 py-12">
        <h2 className="text-2xl font-bold text-center text-white mb-12 sm:text-3xl">
          Hauptfeatures im Überblick
        </h2>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {/* Feature 1 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">⚡</div>
            <h3 className="text-lg font-semibold text-white">Schnelles Background-Parsing</h3>
            <p className="mt-2 text-sm text-slate-400">
              Verarbeitet riesige Backup-Archive (Xiaomi <code className="text-xs text-indigo-400">.zip</code> und Blaupunkt <code className="text-xs text-indigo-400">.bak</code>) blockierungsfrei über Web Worker im Hintergrund. Kein Einfrieren der Oberfläche.
            </p>
          </div>

          {/* Feature 2 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">🔒</div>
            <h3 className="text-lg font-semibold text-white">100% Lokaler Speicher</h3>
            <p className="mt-2 text-sm text-slate-400">
              Deine Gesundheitsdaten werden komprimiert und verschlüsselt direkt in deinem Browser (IndexedDB) gespeichert. Keine Serverübertragung, absolute Privatsphäre.
            </p>
          </div>

          {/* Feature 3 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">📦</div>
            <h3 className="text-lg font-semibold text-white">Einfacher Import & Export</h3>
            <p className="mt-2 text-sm text-slate-400">
              Exportiere deine gesamte Datenhistorie mit einem Klick in unser hochkomprimiertes <code className="text-xs text-indigo-400">.sra</code> Format. Perfekt für langfristige Backups.
            </p>
          </div>

          {/* Feature 4 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">📡</div>
            <h3 className="text-lg font-semibold text-white">Web Bluetooth Integration</h3>
            <p className="mt-2 text-sm text-slate-400">
              Verbinde deinen Ring direkt über Web Bluetooth GATT API, um Live-Pulsdaten und den Batterieladestand in Echtzeit auszulesen.
            </p>
          </div>

          {/* Feature 5 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">🐚</div>
            <h3 className="text-lg font-semibold text-white">Termux Live-Modus</h3>
            <p className="mt-2 text-sm text-slate-400">
              Nutze Termux auf Android-Geräten mit Root oder Shizuku, um Datenbanken vollautomatisch im Hintergrund auszulesen und live in das Dashboard zu streamen.
            </p>
          </div>

          {/* Feature 6 */}
          <div className="relative rounded-2xl border border-slate-800 bg-slate-900/40 p-6 backdrop-blur-md hover:border-indigo-500/40 transition-all duration-300">
            <div className="text-3xl mb-4">📊</div>
            <h3 className="text-lg font-semibold text-white">Premium Visualisierung</h3>
            <p className="mt-2 text-sm text-slate-400">
              Elegante Diagramme für Schritte, Herzfrequenz, Schlaf, Blutsauerstoff, HRV und Temperatur. Behalte deine Vitalwerte über Tage und Wochen im Blick.
            </p>
          </div>
        </div>
      </section>

      {/* Guide Section */}
      <section className="mx-auto max-w-4xl px-6 lg:px-8 py-16">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/20 p-8 backdrop-blur-sm">
          <h2 className="text-xl font-bold text-white mb-6">
            Wie komme ich an meine Backup-Dateien?
          </h2>

          <div className="flex border-b border-slate-800 mb-6">
            <button
              onClick={() => setActiveTab("blaupunkt")}
              className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
                activeTab === "blaupunkt"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              } mr-6`}
            >
              Blaupunkt Ring Original App
            </button>
            <button
              onClick={() => setActiveTab("xiaomi")}
              className={`pb-3 text-sm font-semibold border-b-2 transition-all ${
                activeTab === "xiaomi"
                  ? "border-indigo-500 text-white"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              Xiaomi / Zepp Backup
            </button>
          </div>

          {activeTab === "blaupunkt" ? (
            <div className="space-y-4 text-sm text-slate-300">
              <p>
                Die Blaupunkt Original App speichert lokale Datenverschlüsselungen. So extrahierst du deine Daten:
              </p>
              <ol className="list-decimal list-inside space-y-2 text-slate-400">
                <li>Öffne die Systemeinstellungen auf deinem Android-Gerät.</li>
                <li>Gehe zu <strong>System & Datensicherung</strong> &gt; <strong>Lokales Backup</strong>.</li>
                <li>Wähle die Blaupunkt Ring App aus und erstelle ein Backup (ohne Passwort).</li>
                <li>
                  Suche die erstellte <code className="text-xs text-indigo-400">.bak</code> Datei im Verzeichnis 
                  <code className="text-xs text-indigo-400">/MIUI/backup/AllBackup/...</code> oder ähnlich.
                </li>
                <li>Lade diese <code className="text-xs text-indigo-400">.bak</code>-Datei direkt in unserer App hoch.</li>
              </ol>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-slate-300">
              <p>
                Bei Xiaomi / Zepp Apps kannst du deine Historie direkt über die Exporteinstellungen erhalten:
              </p>
              <ol className="list-decimal list-inside space-y-2 text-slate-400">
                <li>Gehe in der App zu <strong>Profil</strong> &gt; <strong>Einstellungen</strong> &gt; <strong>Konto und Sicherheit</strong>.</li>
                <li>Wähle <strong>Persönliche Daten anfordern</strong> und exportiere alle deine Historien.</li>
                <li>Du erhältst eine E-Mail mit einem Download-Link für ein <code className="text-xs text-indigo-400">.zip</code>-Archiv.</li>
                <li>Lade dieses <code className="text-xs text-indigo-400">.zip</code>-Archiv in unserer App hoch. Unser Parser findet die relevanten Datenbanken automatisch.</li>
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-8 text-center text-xs text-slate-500">
        <p>© 2026 Smart Ring App • Alle Rechte vorbehalten.</p>
        <div className="mt-2 flex justify-center gap-4">
          <Link to="/about" className="hover:text-slate-300">About</Link>
          <span>•</span>
          <Link to="/impressum" className="hover:text-slate-300">Impressum</Link>
          <span>•</span>
          <a href="https://github.com/el-j/smart-ring-app" target="_blank" rel="noreferrer" className="hover:text-slate-300">GitHub</a>
        </div>
      </footer>
    </main>
  );
};
