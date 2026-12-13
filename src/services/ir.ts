import * as Device from "expo-device";

import { nativeIrStatus, nativeTransmitIr } from "./native";

export type IrFrequencyRange = {
  min: number;
  max: number;
};

export type IrSupport = {
  loading: boolean;
  supported: boolean;
  reason: string;
  model: string;
  native: boolean;
  frequencies: IrFrequencyRange[];
};

const UNKNOWN: IrSupport = {
  loading: false,
  supported: false,
  reason:
    "No se pudo consultar el hardware IR. Instala el APK o un development build para acceder al emisor.",
  model: "",
  native: false,
  frequencies: [],
};

export async function detectIrSupport(): Promise<IrSupport> {
  const model =
    `${Device.manufacturer ?? ""} ${Device.modelName ?? ""}`.trim() ||
    "Dispositivo Android";

  const native = await nativeIrStatus();
  if (native) {
    return {
      loading: false,
      supported: native.supported,
      reason: native.supported
        ? "El hardware confirmó que hay un emisor infrarrojo disponible."
        : "El hardware reporta que este teléfono no tiene emisor infrarrojo.",
      model,
      native: true,
      frequencies: native.frequencies,
    };
  }

  return { ...UNKNOWN, model };
}

/**
 * Sends a short NEC-style pulse. Useful to confirm the emitter responds even
 * when no remote code has been configured yet.
 */
export async function testIrEmitter(): Promise<boolean> {
  return nativeTransmitIr(38000, [9000, 4500, 560, 560, 560, 560]);
}

export async function sendIrPattern(
  frequency: number,
  pattern: number[],
): Promise<boolean> {
  return nativeTransmitIr(frequency, pattern);
}
