import { executeParseBackup, initSQL } from "./parser";

const ctx = self as unknown as Worker;

ctx.onmessage = async (e: MessageEvent<{ bytes: ArrayBuffer; filename: string }>) => {
  try {
    const { bytes, filename } = e.data;
    const SQLInstance = await initSQL();
    const result = await executeParseBackup(new Uint8Array(bytes), filename, SQLInstance);
    ctx.postMessage({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unbekannter Fehler beim Parsen";
    ctx.postMessage({ success: false, error: message });
  }
};
