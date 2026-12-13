import * as Device from "expo-device";

/**
 * Poco phones generally ship without an IR emitter. Xiaomi/Redmi devices that
 * do include one need a native bridge (Android ConsumerIrManager) which Expo Go
 * cannot expose. This helper reports the real capability instead of pretending.
 */
export function getIrSupport() {
  const model = `${Device.manufacturer ?? ""} ${Device.modelName ?? ""}`.trim();
  const knownIrModels =
    /xiaomi (mi )?(10|11|12|13|14)|redmi note (8|9|10|11|12|13)|redmi (k20|k30)|poco f1/i;
  const hasEmitter = knownIrModels.test(model) && !/poco/i.test(model);
  return {
    supported: hasEmitter,
    model: model || "Dispositivo Android",
    reason: hasEmitter
      ? "Se detectó un emisor IR compatible. Falta el módulo nativo para transmitir."
      : "Tu Poco no tiene emisor infrarrojo. El control IR quedará como acceso virtual.",
  };
}
