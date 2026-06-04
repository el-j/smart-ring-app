export type SourceType = "json" | "sqlite";

export interface DataRow {
  [key: string]: string | number | null | undefined;
}

export interface DataSource {
  type: SourceType;
  columns: string[];
  rows: DataRow[];
  fileName: string;
}

export type DataSources = Record<string, DataSource>;

export interface ToastState {
  title: string;
  text: string;
  isError: boolean;
  visible: boolean;
}

export interface BluetoothState {
  connected: boolean;
  deviceName: string;
  battery: string;
  pulse: string;
  terminalLogs: string[];
}
