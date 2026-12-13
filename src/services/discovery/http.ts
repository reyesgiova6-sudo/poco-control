import * as Network from "expo-network";
import { Platform } from "react-native";
import { DiscoveredDevice } from "@/domain/types";
import { fetchWithTimeout } from "@/lib/utils";

export type ScanProgress = {
  scanned: number;
  total: number;
  phase: string;
};

type ScanOptions = {
  onProgress?: (progress: ScanProgress) => void;
  onFound?: (device: DiscoveredDevice) => void;
  isCancelled?: () => boolean;
  timeoutMs?: number;
  concurrency?: number;
};

export type ScanSummary = {
  ip: string | null;
  found: number;
  scanned: number;
  error?: string;
};

function xmlValue(xml: string, tag: string) {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, "i"));
  return match?.[1]?.trim();
}

function hostId(prefix: string, ip: string) {
  return `${prefix}-${ip.replace(/\./g, "-")}`;
}

async function probeRoku(ip: string, timeoutMs: number) {
  const response = await fetchWithTimeout(
    `http://${ip}:8060/query/device-info`,
    { method: "GET" },
    timeoutMs,
  );
  if (!response.ok) return null;
  const xml = await response.text();
  if (!xml.includes("device-info")) return null;
  const name =
    xmlValue(xml, "user-device-name") ??
    xmlValue(xml, "friendly-device-name") ??
    xmlValue(xml, "model-name") ??
    "Roku TV";
  const model = xmlValue(xml, "model-name");
  return {
    id: hostId("roku", ip),
    name,
    room: "Sala",
    kind: "tv",
    protocol: "roku",
    host: ip,
    online: true,
    power: false,
    volume: 20,
    favorite: false,
    capabilities: ["power", "volume", "playback", "remote"],
    meta: { model, protocolLabel: "Roku ECP" },
    demo: false,
    lastSeen: Date.now(),
  } satisfies DiscoveredDevice;
}

async function probeChromecast(ip: string, timeoutMs: number) {
  const response = await fetchWithTimeout(
    `http://${ip}:8008/ssdp/device-desc.xml`,
    { method: "GET" },
    timeoutMs,
  );
  if (!response.ok) return null;
  const xml = await response.text();
  if (!/chromecast|google cast|eureka/i.test(xml)) return null;
  const name = xmlValue(xml, "friendlyName") ?? "Chromecast";
  const model = xmlValue(xml, "modelName");
  return {
    id: hostId("cast", ip),
    name,
    room: "Sala",
    kind: "tv",
    protocol: "chromecast",
    host: ip,
    online: true,
    power: false,
    volume: 0,
    favorite: false,
    capabilities: ["remote"],
    meta: { model, protocolLabel: "Google Cast / DIAL" },
    demo: false,
    lastSeen: Date.now(),
  } satisfies DiscoveredDevice;
}

async function probeHue(ip: string, timeoutMs: number) {
  const response = await fetchWithTimeout(
    `http://${ip}/description.xml`,
    { method: "GET" },
    timeoutMs,
  );
  if (!response.ok) return null;
  const xml = await response.text();
  if (!/philips|hue/i.test(xml)) return null;
  const name = xmlValue(xml, "friendlyName") ?? "Philips Hue";
  const model = xmlValue(xml, "modelName");
  return {
    id: hostId("hue", ip),
    name: "Puente Hue",
    room: "Sala",
    kind: "light",
    protocol: "hue",
    host: ip,
    online: true,
    power: false,
    volume: 0,
    brightness: 50,
    favorite: false,
    capabilities: ["power", "brightness", "color"],
    meta: { model: model ?? name, protocolLabel: "Hue API v1", paired: false },
    demo: false,
    lastSeen: Date.now(),
  } satisfies DiscoveredDevice;
}

async function probeHost(ip: string, timeoutMs: number) {
  const checks = await Promise.allSettled([
    probeRoku(ip, timeoutMs),
    probeChromecast(ip, timeoutMs),
    probeHue(ip, timeoutMs),
  ]);
  for (const check of checks) {
    if (check.status === "fulfilled" && check.value) return check.value;
  }
  return null;
}

export async function scanLocalNetwork(
  options: ScanOptions = {},
): Promise<ScanSummary> {
  const {
    onProgress,
    onFound,
    isCancelled = () => false,
    timeoutMs = 650,
    concurrency = 36,
  } = options;

  let ip: string | null = null;
  try {
    if (Platform.OS === "web") {
      return {
        ip: null,
        found: 0,
        scanned: 0,
        error:
          "El escaneo de red local está disponible en la app Android/iOS, no en el navegador.",
      };
    }
    const state = await Network.getNetworkStateAsync();
    ip = await Network.getIpAddressAsync();
    if (!ip || ip === "0.0.0.0") {
      return {
        ip: null,
        found: 0,
        scanned: 0,
        error: "Sin Wi-Fi: conéctate a la red de tu casa para escanear.",
      };
    }
    const isPrivate =
      /^10\./.test(ip) ||
      /^192\.168\./.test(ip) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
    if (!isPrivate) {
      return {
        ip,
        found: 0,
        scanned: 0,
        error: `La IP ${ip} no parece una red local privada. Conéctate al Wi-Fi de tu casa.`,
      };
    }
    if (state.type && state.type !== Network.NetworkStateType.WIFI && state.type !== Network.NetworkStateType.ETHERNET) {
      return {
        ip,
        found: 0,
        scanned: 0,
        error: "Estás en datos móviles. El escaneo necesita Wi-Fi local.",
      };
    }
  } catch {
    return {
      ip: null,
      found: 0,
      scanned: 0,
      error: "No se pudo leer la red del teléfono.",
    };
  }

  const prefix = ip.split(".").slice(0, 3).join(".");
  const own = ip.split(".").pop() ?? "";
  const hosts: string[] = [];
  for (let index = 1; index <= 254; index += 1) {
    if (String(index) === own) continue;
    hosts.push(`${prefix}.${index}`);
  }

  let scanned = 0;
  let found = 0;
  const seen = new Set<string>();

  for (let start = 0; start < hosts.length; start += concurrency) {
    if (isCancelled()) break;
    const batch = hosts.slice(start, start + concurrency);
    const results = await Promise.all(
      batch.map((host) => probeHost(host, timeoutMs).catch(() => null)),
    );
    scanned += batch.length;
    for (const result of results) {
      if (!result || seen.has(result.id)) continue;
      seen.add(result.id);
      found += 1;
      onFound?.(result);
    }
    onProgress?.({
      scanned,
      total: hosts.length,
      phase: "Buscando dispositivos en tu red",
    });
  }

  return { ip, found, scanned };
}
