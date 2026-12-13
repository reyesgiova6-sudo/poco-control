import { Platform, PermissionsAndroid } from "react-native";
import { DiscoveredDevice } from "@/domain/types";
import { delay } from "@/lib/utils";

type BleDeviceLike = {
  id: string;
  name?: string | null;
  localName?: string | null;
  rssi?: number | null;
};

let manager: any = null;
let permissionAsked = false;

function getManager(): any | null {
  if (Platform.OS === "web") return null;
  if (manager) return manager;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("react-native-ble-plx");
    manager = new mod.BleManager();
    return manager;
  } catch {
    return null;
  }
}

async function ensurePermissions() {
  if (Platform.OS !== "android" || permissionAsked) return true;
  permissionAsked = true;
  try {
    if (Number(Platform.Version) >= 31) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);
      return Object.values(result).every(
        (value) => value === PermissionsAndroid.RESULTS.GRANTED,
      );
    }
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

function waitForPoweredOn(instance: any, timeoutMs = 6000) {
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    }, timeoutMs);
    const subscription = instance.onStateChange((state: string) => {
      if (settled) return;
      if (state === "PoweredOn") {
        settled = true;
        clearTimeout(timer);
        subscription?.remove?.();
        resolve(true);
      }
    }, true);
  });
}

function inferKind(name: string) {
  if (/tv|roku|chromecast/i.test(name)) return "tv" as const;
  if (/speaker|audio|buds|flip|jbl|sony|bose|sound/i.test(name)) {
    return "speaker" as const;
  }
  return "bluetooth" as const;
}

export async function isBleAvailable() {
  const granted = await ensurePermissions();
  if (!granted) return false;
  return getManager() !== null;
}

export async function scanBluetooth(
  onFound: (device: DiscoveredDevice) => void,
  durationMs = 9000,
): Promise<{ ok: boolean; message?: string; found: number }> {
  const granted = await ensurePermissions();
  if (!granted) {
    return {
      ok: false,
      message: "Concede permisos de Bluetooth para escanear.",
      found: 0,
    };
  }
  const instance = getManager();
  if (!instance) {
    return {
      ok: false,
      message:
        "El escaneo Bluetooth necesita un development build (no funciona en Expo Go).",
      found: 0,
    };
  }

  const ready = await waitForPoweredOn(instance);
  if (!ready) {
    return {
      ok: false,
      message: "Activa el Bluetooth del teléfono y vuelve a intentar.",
      found: 0,
    };
  }

  const seen = new Set<string>();
  let found = 0;

  return new Promise((resolve) => {
    const finish = () => {
      try {
        instance.stopDeviceScan();
      } catch {
        // no-op
      }
      resolve({ ok: true, found });
    };

    try {
      instance.startDeviceScan(
        null,
        { allowDuplicates: false },
        (error: Error | null, device: BleDeviceLike | null) => {
          if (error || !device) return;
          if (seen.has(device.id)) return;
          seen.add(device.id);
          const name =
            device.name ||
            device.localName ||
            `Dispositivo ${device.id.slice(-4).toUpperCase()}`;
          found += 1;
          onFound({
            id: `ble-${device.id.replace(/[^a-zA-Z0-9]/g, "").slice(-12)}`,
            name,
            room: "Cuarto",
            kind: inferKind(name),
            protocol: "ble",
            online: true,
            power: true,
            volume: 30,
            favorite: false,
            capabilities: [],
            meta: {
              protocolLabel: "Bluetooth LE",
              rssi: device.rssi ?? undefined,
              signal:
                (device.rssi ?? -90) > -60
                  ? "Fuerte"
                  : (device.rssi ?? -90) > -75
                    ? "Media"
                    : "Débil",
            },
            demo: false,
            lastSeen: Date.now(),
          });
        },
      );
    } catch {
      resolve({ ok: false, message: "No se pudo iniciar el escaneo BLE.", found });
      return;
    }

    setTimeout(finish, durationMs);
  });
}

export async function stopBluetoothScan() {
  try {
    manager?.stopDeviceScan?.();
  } catch {
    // no-op
  }
  await delay(0);
}
