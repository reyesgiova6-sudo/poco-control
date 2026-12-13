import { Device, CommandResult } from "@/domain/types";
import { fetchWithTimeout } from "@/lib/utils";
import { hueCommand, huePair } from "./hue";
import { chromecastLaunch } from "./chromecast";
import { demoCommand } from "./demo";
import { lgCommand, lgPair } from "./lg";

const ROKU_KEYS: Record<string, string> = {
  home: "Home",
  back: "Back",
  select: "Select",
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
  play: "Play",
  pause: "Play",
  playpause: "Play",
  mute: "VolumeMute",
  power: "Power",
  chup: "ChannelUp",
  chdown: "ChannelDown",
  volup: "VolumeUp",
  voldown: "VolumeDown",
};

export async function rokuKey(host: string, key: string): Promise<boolean> {
  try {
    const response = await fetchWithTimeout(
      `http://${host}:8060/keypress/${key}`,
      { method: "POST" },
      1600,
    );
    return response.ok;
  } catch {
    return false;
  }
}

export async function sendCommand(
  device: Device,
  command: import("@/domain/types").Command,
): Promise<CommandResult> {
  if (device.demo || !device.host) {
    return demoCommand(device, command);
  }

  switch (device.protocol) {
    case "roku": {
      if (command.type === "power") {
        const ok = await rokuKey(device.host, "Power");
        return ok
          ? { ok: true }
          : { ok: false, message: "La TV no respondió en la red" };
      }
      if (command.type === "key") {
        const mapped = ROKU_KEYS[command.value] ?? command.value;
        const ok = await rokuKey(device.host, mapped);
        return ok
          ? { ok: true }
          : { ok: false, message: "No se pudo enviar la tecla" };
      }
      if (command.type === "volume") {
        const step = command.value > device.volume ? "VolumeUp" : "VolumeDown";
        const times = Math.min(5, Math.max(1, Math.abs(command.value - device.volume) % 5 || 1));
        for (let index = 0; index < times; index += 1) {
          await rokuKey(device.host, step);
        }
        return { ok: true };
      }
      return { ok: false, message: "Comando no soportado por Roku" };
    }
    case "hue": {
      const username = device.meta?.username;
      if (!username) {
        return { ok: false, message: "Vincula el puente Hue primero" };
      }
      return hueCommand(
        device.host,
        username,
        device.meta?.lightId ?? "1",
        command,
      );
    }
    case "lg":
      return lgCommand(device, command);
    case "chromecast": {
      if (command.type === "launch") {
        return chromecastLaunch(device.host, command.value);
      }
      return {
        ok: false,
        message: "Chromecast solo admite lanzar apps por ahora",
      };
    }
    default:
      return {
        ok: false,
        message: "Dispositivo detectado; su control llega en la próxima versión.",
      };
  }
}

export { huePair, lgPair };
