import { Platform } from "react-native";
import { requireNativeModule } from "expo";

import type {
  NativeHostScan,
  NativeIrFrequencyRange,
  NativeNetworkInfo,
  NativeSsdpResponse,
  NativeTransmitResult,
  PocoNativeModule,
} from "../../modules/poco-native/src/PocoNativeModule.types";

let cached: PocoNativeModule | null | undefined;

export function getNativeModule(): PocoNativeModule | null {
  if (Platform.OS !== "android") return null;
  if (cached !== undefined) return cached;
  try {
    cached = requireNativeModule<PocoNativeModule>("PocoNative");
  } catch {
    cached = null;
  }
  return cached;
}

export function hasNativeModule() {
  return getNativeModule() !== null;
}

export async function nativeIrStatus(): Promise<{
  supported: boolean;
  frequencies: NativeIrFrequencyRange[];
} | null> {
  const native = getNativeModule();
  if (!native) return null;
  try {
    return {
      supported: native.hasIrEmitter(),
      frequencies: native.getIrCarrierFrequencies(),
    };
  } catch {
    return null;
  }
}

export async function nativeTransmitIr(
  frequency: number,
  pattern: number[],
): Promise<NativeTransmitResult> {
  const native = getNativeModule();
  if (!native) {
    return {
      ok: false,
      error: "El módulo IR no está disponible en esta instalación.",
    };
  }
  try {
    const result = native.transmitIr(frequency, pattern);
    if (typeof result === "boolean") {
      return { ok: result };
    }
    return result;
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Fallo al transmitir IR",
    };
  }
}

export async function nativeNetworkInfo(): Promise<NativeNetworkInfo | null> {
  const native = getNativeModule();
  if (!native) return null;
  try {
    const info = native.getNetworkInfo();
    if (!info || !("ip" in info) || !info.ip) return null;
    return info as NativeNetworkInfo;
  } catch {
    return null;
  }
}

export async function nativeScanIps(
  ips: string[],
  ports: number[],
  timeoutMs = 350,
  concurrency = 96,
): Promise<NativeHostScan[]> {
  const native = getNativeModule();
  if (!native || ips.length === 0) return [];
  try {
    return await native.scanIps(ips, ports, timeoutMs, concurrency);
  } catch {
    return [];
  }
}

export async function nativeSsdpDiscover(
  timeoutMs = 2600,
): Promise<NativeSsdpResponse[]> {
  const native = getNativeModule();
  if (!native) return [];
  try {
    return await native.ssdpDiscover(timeoutMs);
  } catch {
    return [];
  }
}

export type { NativeHostScan, NativeNetworkInfo, NativeSsdpResponse, NativeTransmitResult };
