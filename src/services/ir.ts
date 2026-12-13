import * as Device from "expo-device";

import { nativeIrStatus, nativeTransmitIr } from "./native";
import {
  irPattern,
  pickIrFrequency,
  type IrBrand,
  type IrCommand,
} from "./ir/codes";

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

export type IrSendResult = {
  ok: boolean;
  error?: string;
  label?: string;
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

export async function sendIrKey(
  brand: IrBrand,
  command: IrCommand,
  frequencies: IrFrequencyRange[] = [],
): Promise<IrSendResult> {
  const frame = irPattern(brand, command);
  if (!frame) {
    return {
      ok: false,
      error: `No hay código IR para ${brand} · ${command}`,
    };
  }
  const frequency = pickIrFrequency(frequencies, frame.frequency);
  const result = await nativeTransmitIr(frequency, frame.pattern);
  return {
    ...result,
    label: `${frame.label} @ ${Math.round(frequency / 1000)} kHz`,
  };
}

export async function testIrEmitter(
  brand: IrBrand = "lg",
  frequencies: IrFrequencyRange[] = [],
): Promise<IrSendResult> {
  return sendIrKey(brand, "power", frequencies);
}
