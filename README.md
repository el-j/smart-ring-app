# 💍 Smart Ring App (Blaupunkt & Xiaomi Explorer / BLE Dashboard)

A premium, 100% local, privacy-first single page web application (SPA) to explore, visualize, and export data from Smart Ring backup files (`.bak` / `.zip`) and real-time Web Bluetooth connections.

🌐 **Live Demo:** [https://el-j.github.io/smart-ring-app](https://el-j.github.io/smart-ring-app)

---

## ✨ Features

- 🔒 **100% Privacy & Local-First**: No servers, no accounts, no cloud sync, no tracking. All data remains inside your browser's local sandbox (IndexedDB).
- ⚡ **Background Parsing**: Heavy SQL database extraction from Blaupunkt (`.bak`) and Xiaomi (`.zip`) backup files is offloaded to a background **Web Worker**, ensuring zero UI lag.
- 📊 **Premium Charts & Analytics**:
  - Continuous 24h timeline charts showing natural data gaps when the ring wasn't worn or was charging.
  - Interactive bar charts for steps/calories with zero-fills for non-active hours.
  - Aggregated daily stats (Day Summary Cards) for active health metrics.
- 📡 **Web Bluetooth (GATT) Integration**: Connect directly to your smart ring from the browser to read live heart rate metrics and battery status in real-time.
- 🐚 **Termux Live-Sync (Optional Backend)**: Fully automated live sync from rooted Android devices or Shizuku to feed databases directly into the web UI.
- 📦 **Data Portability**: Extremely simple backup import & export using a custom, highly compressed `.sra` file format.
- 🇩🇪 **Native German UI**: Fully translated and formatted metrics (steps, heart rate, sleep phases, SpO2, stress, HRV, body temperature, activity).

---

## 🛠️ Tech Stack & Architecture

- **Framework**: React 19 (TypeScript), structured into modular `components`, `hooks`, `pages`, and `utils`.
- **Styling**: TailwindCSS & Vanilla CSS for a responsive, modern dark-glassmorphism aesthetic.
- **Charts**: Chart.js v4 with responsive layouts and customized tooltips.
- **Database Engine**: `sql.js` (WebAssembly-compiled SQLite) to query backup files in-browser.
- **Compression/Utilities**: `jszip` for Xiaomi backup extracts, `pako` for compression.
- **Persistent Storage**: Local IndexedDB wrapper (SPA storage utility).

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+ recommended)
- npm (installed with Node)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/el-j/smart-ring-app.git
   cd smart-ring-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Development Server

Run the application locally in development mode:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Building for Production

Compile TypeScript and build the static assets:
```bash
npm run build
```
The output will be generated in the `dist/` directory, ready to be served by any static host.

---

## 🧪 Testing & Verification

We enforce a strict **100% statement, branch, line, and function coverage** on all utility and hook files.

### Run Unit Tests
```bash
npm run test
```

### Run Type-Checker
```bash
npm run typecheck
```

### Run Linter
```bash
npm run lint
```

---

## 🚀 CI/CD & Release Pipeline

The project is configured with automated GitHub Actions workflows:

1. **Continuous Integration (`ci.yml`)**: Triggered on all Pull Requests to verify the codebase:
   - Typechecks with TypeScript
   - Lints with ESLint
   - Runs unit tests and validates 100% coverage thresholds.
   
2. **Automated Release (`release.yml`)**: Triggered on pushing to `main`, `develop`, `feature/**`, or `fix/**`:
   - Builds the production bundle.
   - Automatically determines semantic pre-release versions starting from `v0.0.1`.
   - Packages build artifacts as `smart-ring-app-build.zip` and attaches them to a new GitHub Release.
   - **Deploys directly to GitHub Pages** (`gh-pages` branch) when pushing to `main`, updating the live site at `https://el-j.github.io/smart-ring-app`.

---

## 📜 License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.
