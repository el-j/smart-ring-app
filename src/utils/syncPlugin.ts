import { loadData, saveData, mergeDataSources } from "./storage";
import type { DataSources } from "../types/models";

export interface SyncProvider {
  id: string;
  name: string;
  fields: { key: string; label: string; type: "text" | "password" };
  testConnection: (config: Record<string, string>) => Promise<boolean>;
  push: (config: Record<string, string>, data: DataSources) => Promise<boolean>;
  pull: (config: Record<string, string>) => Promise<DataSources | null>;
}

// 1. WebDAV/Nextcloud client-side implementation
export const WebDAVProvider: SyncProvider = {
  id: "webdav",
  name: "WebDAV / Nextcloud",
  fields: { key: "url", label: "WebDAV URL (e.g. Nextcloud remote.php/dav/files/user/)", type: "text" },
  async testConnection(config) {
    const { url, username, password } = config;
    if (!url || !username || !password) return false;
    try {
      const auth = btoa(`${username}:${password}`);
      const res = await fetch(url, {
        method: "PROPFIND",
        headers: {
          Authorization: `Basic ${auth}`,
          Depth: "0"
        }
      });
      return res.status === 207 || res.ok;
    } catch (err) {
      console.error("WebDAV connection failed:", err);
      return false;
    }
  },
  async push(config, data) {
    const { url, username, password } = config;
    if (!url || !username || !password) return false;
    try {
      const auth = btoa(`${username}:${password}`);
      const fileName = "smart-ring-backup.json";
      const targetUrl = url.endsWith("/") ? `${url}${fileName}` : `${url}/${fileName}`;
      const payload = JSON.stringify(data);
      const res = await fetch(targetUrl, {
        method: "PUT",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json"
        },
        body: payload
      });
      return res.ok;
    } catch (err) {
      console.error("WebDAV push failed:", err);
      return false;
    }
  },
  async pull(config) {
    const { url, username, password } = config;
    if (!url || !username || !password) return null;
    try {
      const auth = btoa(`${username}:${password}`);
      const fileName = "smart-ring-backup.json";
      const targetUrl = url.endsWith("/") ? `${url}${fileName}` : `${url}/${fileName}`;
      const res = await fetch(targetUrl, {
        method: "GET",
        headers: {
          Authorization: `Basic ${auth}`
        }
      });
      if (res.status === 404) {
        // File does not exist yet, treat as empty pull
        return null;
      }
      if (!res.ok) throw new Error(`Fetch failed with status ${res.status}`);
      return (await res.json()) as DataSources;
    } catch (err) {
      console.error("WebDAV pull failed:", err);
      return null;
    }
  }
};

// 2. Google Drive Mock / OAuth2 Client Stub
export const GoogleDriveProvider: SyncProvider = {
  id: "gdrive",
  name: "Google Drive (OAuth2 Plugin)",
  fields: { key: "folderId", label: "Google Drive Folder ID (Optional)", type: "text" },
  testConnection(config) {
    const { token } = config;
    if (!token) {
      console.log("Mock Google Drive OAuth2 connection: token missing, prompt auth");
      return Promise.resolve(true); // Mock connection test always success for layout
    }
    return Promise.resolve(true);
  },
  push() {
    console.log("Mock Google Drive Sync: Uploading dataset to Google Drive AppData folder.");
    return Promise.resolve(true);
  },
  pull() {
    console.log("Mock Google Drive Sync: Downloading dataset from Google Drive AppData folder.");
    return Promise.resolve(null); // Empty sync
  }
};

// 3. Apple iCloud Drive Mock / Bridge Stub
export const ICloudProvider: SyncProvider = {
  id: "icloud",
  name: "iCloud Storage (Apple CloudKit)",
  fields: { key: "container", label: "iCloud Container ID (Optional)", type: "text" },
  testConnection() {
    console.log("Mock iCloud connection: CloudKit container authorized");
    return Promise.resolve(true);
  },
  push() {
    console.log("Mock iCloud: Syncing data to private iCloud Database.");
    return Promise.resolve(true);
  },
  pull() {
    console.log("Mock iCloud: Retrieving data from private iCloud Database.");
    return Promise.resolve(null);
  }
};

export const providers: Record<string, SyncProvider> = {
  webdav: WebDAVProvider,
  gdrive: GoogleDriveProvider,
  icloud: ICloudProvider
};

// Sync Manager coordinates execution
export const CloudSyncManager = {
  getSettings() {
    return {
      enabled: localStorage.getItem("sync_enabled") === "true",
      providerId: localStorage.getItem("sync_provider_id") || "webdav",
      config: JSON.parse(localStorage.getItem("sync_config") || "{}") as Record<string, string>
    };
  },
  saveSettings(enabled: boolean, providerId: string, config: Record<string, string>) {
    localStorage.setItem("sync_enabled", enabled ? "true" : "false");
    localStorage.setItem("sync_provider_id", providerId);
    localStorage.setItem("sync_config", JSON.stringify(config));
  },
  async syncPush(): Promise<boolean> {
    const { enabled, providerId, config } = this.getSettings();
    if (!enabled) return false;
    const provider = providers[providerId];
    if (!provider) return false;
    const localData = await loadData();
    if (!localData) return false;
    return await provider.push(config, localData);
  },
  async syncPullAndMerge(): Promise<boolean> {
    const { enabled, providerId, config } = this.getSettings();
    if (!enabled) return false;
    const provider = providers[providerId];
    if (!provider) return false;
    try {
      const cloudData = await provider.pull(config);
      if (!cloudData) return false;
      const localData = await loadData();
      const merged = localData ? mergeDataSources(localData, cloudData) : cloudData;
      await saveData(merged);
      return true;
    } catch (err) {
      console.error("Sync pull and merge failed:", err);
      return false;
    }
  }
};
