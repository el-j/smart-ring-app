export const AboutPage = () => {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-6 text-slate-200">
      <h2 className="text-2xl font-bold text-white">About Smart Ring App</h2>
      <p className="text-sm text-slate-400">
        Smart Ring App ist ein lokales Analyse- und Export-Dashboard fuer Ring-Backups und Live-Bluetooth-Messungen. Die App laeuft statisch im Browser
        ohne Cloud-Zwang.
      </p>
      <p className="text-sm text-slate-400">
        Repository: <a href="https://github.com/el-j/smart-ring-app" target="_blank" rel="noreferrer" className="text-blue-400 hover:text-blue-300">https://github.com/el-j/smart-ring-app</a>
      </p>
    </main>
  );
};
