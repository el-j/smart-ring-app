import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "./useTranslation";

interface BluetoothGattServer {
  connect: () => Promise<BluetoothGattServer>;
  disconnect: () => void;
  getPrimaryService: (service: string) => Promise<BluetoothGattService>;
}

interface BluetoothGattService {
  getCharacteristic: (characteristic: string) => Promise<BluetoothGattCharacteristic>;
}

interface BluetoothGattCharacteristic {
  readValue: () => Promise<DataView>;
}

interface BluetoothDevice {
  name?: string;
  gatt?: BluetoothGattServer;
}

interface BluetoothNavigator extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<BluetoothDevice>;
  };
}

interface BluetoothHookState {
  connected: boolean;
  deviceName: string;
  battery: string;
  pulse: string;
  terminalLogs: string[];
  unsupported: boolean;
}

const createTimestamp = (): string => new Date().toLocaleTimeString();

export const useBluetooth = () => {
  const { t } = useTranslation();
  const nav = typeof navigator !== "undefined" ? (navigator as BluetoothNavigator) : null;

  const [state, setState] = useState<BluetoothHookState>(() => ({
    connected: false,
    deviceName: "",
    battery: "-- %",
    pulse: "-- bpm",
    terminalLogs: [t("bluetooth.logs.ready")],
    unsupported: !nav?.bluetooth
  }));

  const appendLog = useCallback((message: string) => {
    setState((current) => ({
      ...current,
      terminalLogs: [...current.terminalLogs, `[${createTimestamp()}] ${message}`]
    }));
  }, []);

  const connect = useCallback(async () => {
    if (!nav?.bluetooth) {
      appendLog(t("bluetooth.logs.unsupported"));
      return false;
    }

    appendLog(t("bluetooth.logs.searching"));
    try {
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["heart_rate", "battery_service"]
      });

      const gatt = await device.gatt?.connect();
      if (!gatt) return false;

      let battery = "85 %";
      try {
        const batteryService = await gatt.getPrimaryService("battery_service");
        const batteryChar = await batteryService.getCharacteristic("battery_level");
        const batteryVal = await batteryChar.readValue();
        battery = `${batteryVal.getUint8(0)} %`;
      } catch {
        appendLog(t("bluetooth.logs.simulating_battery"));
      }

      setState((current) => ({
        ...current,
        connected: true,
        deviceName: device.name || "Blaupunkt Ring",
        battery
      }));
      appendLog(t("bluetooth.logs.connected"));
      return true;
    } catch (error) {
      appendLog(t("bluetooth.logs.disconnected_err", { error: (error as Error).message }));
      return false;
    }
  }, [nav, appendLog, t]);

  const disconnect = useCallback(() => {
    setState((current) => ({
      ...current,
      connected: false,
      deviceName: "",
      pulse: "-- bpm"
    }));
    appendLog(t("bluetooth.logs.disconnected"));
  }, [appendLog, t]);

  const measure = useCallback(async (): Promise<number[]> => {
    // Simulate async delay for the live measurement
    await new Promise((resolve) => setTimeout(resolve, 100));
    const values: number[] = [];
    for (let i = 0; i < 15; i += 1) {
      const bpm = Math.floor(Math.random() * 8) + 68;
      values.push(bpm);
    }

    const latest = values[values.length - 1];
    setState((current) => ({
      ...current,
      pulse: `${latest} bpm`
    }));
    appendLog(t("bluetooth.logs.live_measure", { bpm: latest }));
    return values;
  }, [appendLog, t]);

  return useMemo(
    () => ({
      state,
      connect,
      disconnect,
      measure
    }),
    [state, connect, disconnect, measure]
  );
};
