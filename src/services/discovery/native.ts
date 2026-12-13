import { DiscoveredDevice, DeviceKind, Protocol } from "@/domain/types";
import { fetchWithTimeout } from "@/lib/utils";
import {
  nativeNetworkInfo,
  nativeScanIps,
  nativeSsdpDiscover,
  type NativeSsdpResponse,
} from "@/services/native";
import {
  probeChromecast,
  probeHue,
  probeRoku,
  scanLocalNetwork,
  type ScanProgress,
} from "./http";
import { xmlValue } from "./xml";

const PORTS = [8060, 8008, 80, 8001, 3000, 6466, 5555, 3389, 445, 1400, 8123, 8080];

type Options = {
  onProgress?: (progress: ScanProgress) => void;
  onFound?: (device: DiscoveredDevice) => void;
  isCancelled?: () => boolean;
};

export type NativeScanSummary = {
  ip: string | null;
  gateway: string | null;
  prefixLength: number;
  found: number;
  scanned: number;
  ssdp: number;
  method: "native" | "http";
  error?: string;
};

export type NetworkDiagnostics = {
  ip: string | null;
  gateway: string | null;
  prefixLength: number;
  method: "native" | "http";
};

function ipToNumber(ip: string) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }
  return (
    ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0
  );
}

function numberToIp(value: number) {
  return [
    (value >>> 24) & 255,
    (value >>> 16) & 255,
    (value >>> 8) & 255,
    value & 255,
  ].join(".");
}

export function enumerateHosts(ip: string, prefixLength: number) {
  const own = ipToNumber(ip);
  if (own === null) return [];
  // Home networks are effectively /24. Never scan more than 512 hosts.
  const prefix = Math.max(24, Math.min(30, prefixLength || 24));
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const network = (own & mask) >>> 0;
  const broadcast = (network | (~mask >>> 0)) >>> 0;
  const hosts: string[] = [];
  for (let value = network + 1; value < broadcast; value += 1) {
    if (value === own) continue;
    hosts.push(numberToIp(value));
    if (hosts.length >= 512) break;
  }
  return hosts;
}

export async function getNetworkDiagnostics(): Promise<NetworkDiagnostics> {
  const native = await nativeNetworkInfo();
  if (native?.ip) {
    return {
      ip: native.ip,
      gateway: native.gateway || null,
      prefixLength: native.prefixLength || 24,
      method: "native",
    };
  }
  try {
    const Network = await import("expo-network");
    const ip = await Network.getIpAddressAsync();
    return {
      ip: ip && ip !== "0.0.0.0" ? ip : null,
      gateway: null,
      prefixLength: 24,
      method: "http",
    };
  } catch {
    return { ip: null, gateway: null, prefixLength: 24, method: "http" };
  }
}

function idFor(prefix: string, ip: string, suffix?: string) {
  return `${prefix}-${ip.replace(/\./g, "-")}${suffix ? `-${suffix}` : ""}`;
}

function roomFor(kind: DeviceKind) {
  if (kind === "pc") return "Estudio";
  if (kind === "light") return "Sala";
  return "Sala";
}

function baseDevice(
  ip: string,
  overrides: Partial<DiscoveredDevice> & {
    name: string;
    kind: DeviceKind;
    protocol: Protocol;
  },
): DiscoveredDevice {
  return {
    id: idFor("net", ip),
    room: roomFor(overrides.kind),
    online: true,
    power: false,
    volume: 0,
    favorite: false,
    capabilities: [],
    demo: false,
    lastSeen: Date.now(),
    ...overrides,
    host: ip,
    meta: {
      discoveredBy: "tcp",
      openPorts: [],
      ...overrides.meta,
    },
  };
}

function fromPorts(ip: string, ports: number[]): DiscoveredDevice | null {
  const has = (port: number) => ports.includes(port);

  if (has(8001)) {
    return baseDevice(ip, {
      name: "Samsung TV",
      kind: "tv",
      protocol: "samsung",
      capabilities: [],
      meta: {
        protocolLabel: "Samsung Tizen",
        openPorts: ports,
        discoveredBy: "tcp",
      },
    });
  }
  if (has(3000)) {
    return baseDevice(ip, {
      name: "LG TV",
      kind: "tv",
      protocol: "lg",
      capabilities: [],
      meta: {
        protocolLabel: "LG webOS",
        openPorts: ports,
        discoveredBy: "tcp",
      },
    });
  }
  if (has(6466)) {
    return baseDevice(ip, {
      name: "Android TV",
      kind: "tv",
      protocol: "androidtv",
      capabilities: [],
      meta: {
        protocolLabel: "Android TV Remote",
        openPorts: ports,
        discoveredBy: "tcp",
      },
    });
  }
  if (has(1400)) {
    return baseDevice(ip, {
      name: "Bocina Sonos",
      kind: "speaker",
      protocol: "sonos",
      capabilities: [],
      meta: {
        protocolLabel: "Sonos / UPnP",
        openPorts: ports,
        discoveredBy: "tcp",
      },
    });
  }
  if (has(8123)) {
    return baseDevice(ip, {
      name: "Home Assistant",
      kind: "other",
      protocol: "homeassistant",
      capabilities: [],
      meta: {
        protocolLabel: "Home Assistant",
        openPorts: ports,
        discoveredBy: "tcp",
      },
    });
  }
  if (has(3389) || has(445) || has(5555)) {
    return baseDevice(ip, {
      name: `PC en ${ip}`,
      kind: "pc",
      protocol: "wol",
      capabilities: [],
      meta: {
        protocolLabel: has(3389)
          ? "Escritorio remoto"
          : has(445)
            ? "Windows / SMB"
            : "ADB inalámbrico",
        openPorts: ports,
        discoveredBy: "tcp",
      },
    });
  }
  if (ports.length > 0) {
    return baseDevice(ip, {
      name: `Dispositivo en ${ip.split(".").pop()}`,
      kind: "other",
      protocol: "demo",
      capabilities: [],
      meta: {
        protocolLabel: `Puertos ${ports.slice(0, 3).join(", ")}`,
        openPorts: ports,
        discoveredBy: "tcp",
      },
    });
  }
  return null;
}

function ssdpKind(
  response: NativeSsdpResponse,
  xml: string,
  name: string,
  model: string,
  manufacturer: string,
): { kind: DeviceKind; protocol: Protocol; capabilities: DiscoveredDevice["capabilities"] } | null {
  const haystack =
    `${response.server} ${response.st} ${response.usn} ${name} ${model} ${manufacturer} ${xml}`.toLowerCase();

  if (haystack.includes("roku")) {
    return {
      kind: "tv",
      protocol: "roku",
      capabilities: ["power", "volume", "playback", "remote"],
    };
  }
  if (/chromecast|google cast|eureka/.test(haystack)) {
    return { kind: "tv", protocol: "chromecast", capabilities: ["remote"] };
  }
  if (/philips hue|hue bridge|ipbridge/.test(haystack)) {
    return { kind: "light", protocol: "hue", capabilities: ["power", "brightness", "color"] };
  }
  if (haystack.includes("samsung")) {
    return { kind: "tv", protocol: "samsung", capabilities: [] };
  }
  if (/lg electronics|webos|lg webos/.test(haystack)) {
    return { kind: "tv", protocol: "lg", capabilities: [] };
  }
  if (haystack.includes("sonos")) {
    return { kind: "speaker", protocol: "sonos", capabilities: [] };
  }
  if (/android tv|google tv|googletv/.test(haystack)) {
    return { kind: "tv", protocol: "androidtv", capabilities: [] };
  }
  if (/mediarenderer|mediaserver/.test(haystack)) {
    return { kind: "other", protocol: "demo", capabilities: [] };
  }
  return null;
}

async function fromSsdp(response: NativeSsdpResponse): Promise<DiscoveredDevice | null> {
  let xml = "";
  if (response.location) {
    try {
      const result = await fetchWithTimeout(response.location, {}, 1800);
      if (result.ok) xml = await result.text();
    } catch {
      // Some devices announce a location that is not reachable over HTTP.
    }
  }
  const name =
    xmlValue(xml, "friendlyName") ??
    xmlValue(xml, "modelName") ??
    (response.server ? response.server.split("/")[0] : "Dispositivo UPnP");
  const model = xmlValue(xml, "modelName") ?? "";
  const manufacturer = xmlValue(xml, "manufacturer") ?? "";
  const kind = ssdpKind(response, xml, name, model, manufacturer);
  if (!kind) return null;

  return baseDevice(response.ip, {
    name: name.trim() || "Dispositivo UPnP",
    kind: kind.kind,
    protocol: kind.protocol,
    capabilities: kind.capabilities,
    meta: {
      model: model || manufacturer || undefined,
      protocolLabel: `SSDP · ${kind.protocol.toUpperCase()}`,
      discoveredBy: "ssdp",
      openPorts: [],
      paired: kind.protocol === "hue" ? false : undefined,
    },
  });
}

function mergeDevice(
  existing: DiscoveredDevice,
  incoming: DiscoveredDevice,
): DiscoveredDevice {
  const incomingDetailed =
    incoming.meta?.discoveredBy !== "tcp" ||
    incoming.capabilities.length > 0;
  const existingDetailed =
    existing.meta?.discoveredBy !== "tcp" ||
    existing.capabilities.length > 0;

  if (!existingDetailed && incomingDetailed) {
    return {
      ...incoming,
      id: existing.id,
      meta: {
        ...incoming.meta,
        openPorts:
          incoming.meta?.openPorts?.length
            ? incoming.meta.openPorts
            : existing.meta?.openPorts,
      },
    };
  }

  if (existing.protocol === "demo" && incoming.protocol !== "demo") {
    return {
      ...incoming,
      id: existing.id,
      meta: {
        ...incoming.meta,
        openPorts:
          existing.meta?.openPorts?.length
            ? existing.meta.openPorts
            : incoming.meta?.openPorts,
      },
    };
  }

  return {
    ...existing,
    id: existing.id,
    name:
      existing.meta?.discoveredBy === "ssdp" || !incoming.name
        ? existing.name
        : incoming.name,
    capabilities:
      existing.capabilities.length >= incoming.capabilities.length
        ? existing.capabilities
        : incoming.capabilities,
    meta: {
      ...existing.meta,
      ...incoming.meta,
      openPorts:
        existing.meta?.openPorts?.length
          ? existing.meta.openPorts
          : incoming.meta?.openPorts,
      model: existing.meta?.model ?? incoming.meta?.model,
      protocolLabel: existing.meta?.protocolLabel ?? incoming.meta?.protocolLabel,
    },
  };
}

export async function scanNetworkNative(
  options: Options = {},
): Promise<NativeScanSummary> {
  const { onProgress, onFound, isCancelled = () => false } = options;
  const diagnostics = await getNetworkDiagnostics();

  if (diagnostics.method === "http") {
    const summary = await scanLocalNetwork({ onProgress, onFound, isCancelled });
    return {
      ip: summary.ip,
      gateway: null,
      prefixLength: 24,
      found: summary.found,
      scanned: summary.scanned,
      ssdp: 0,
      method: "http",
      error: summary.error,
    };
  }

  if (!diagnostics.ip) {
    return {
      ip: null,
      gateway: null,
      prefixLength: 24,
      found: 0,
      scanned: 0,
      ssdp: 0,
      method: "native",
      error: "No se pudo leer la IP de tu Wi-Fi.",
    };
  }

  const hosts = enumerateHosts(diagnostics.ip, diagnostics.prefixLength);
  if (hosts.length === 0) {
    return {
      ip: diagnostics.ip,
      gateway: diagnostics.gateway,
      prefixLength: diagnostics.prefixLength,
      found: 0,
      scanned: 0,
      ssdp: 0,
      method: "native",
      error: "La red detectada no tiene hosts escaneables.",
    };
  }

  onProgress?.({
    scanned: 0,
    total: hosts.length,
    phase: "Buscando dispositivos (SSDP + TCP)",
  });

  const devices = new Map<string, DiscoveredDevice>();
  const add = (device: DiscoveredDevice) => {
    if (!device.host) return;
    const existing = devices.get(device.host);
    const merged = existing
      ? { ...mergeDevice(existing, device), id: existing.id }
      : device;
    devices.set(device.host, merged);
    onFound?.(merged);
  };

  const ssdpPromise = nativeSsdpDiscover(2600).catch(() => []);

  let scanned = 0;
  const chunkSize = 64;
  for (let index = 0; index < hosts.length; index += chunkSize) {
    if (isCancelled()) break;
    const chunk = hosts.slice(index, index + chunkSize);
    const results = await nativeScanIps(chunk, PORTS, 320, 96);
    scanned += chunk.length;
    for (const host of results) {
      add(
        baseDevice(host.ip, {
          name: `Dispositivo en ${host.ip.split(".").pop()}`,
          kind: "other",
          protocol: "demo",
          meta: {
            discoveredBy: "tcp",
            openPorts: host.ports,
            protocolLabel: `Puertos ${host.ports.slice(0, 3).join(", ")}`,
          },
        }),
      );
    }
    onProgress?.({
      scanned,
      total: hosts.length,
      phase: "Escaneando tu red local",
    });
  }

  const ssdp = await ssdpPromise;
  const ssdpDevices = await Promise.all(ssdp.map((item) => fromSsdp(item)));
  for (const device of ssdpDevices) {
    if (device) add(device);
  }

  onProgress?.({
    scanned,
    total: hosts.length,
    phase: "Identificando fabricantes y protocolos",
  });

  // Upgrade generic TCP entries with protocol-specific details.
  const hostResults = new Map<string, number[]>();
  for (const [ip, device] of devices) {
    if (device.meta?.openPorts?.length) hostResults.set(ip, device.meta.openPorts);
  }

  const detailed = await Promise.all(
    [...hostResults.entries()].map(async ([ip, ports]) => {
      const probes: Promise<DiscoveredDevice | null>[] = [];
      if (ports.includes(8060)) probes.push(probeRoku(ip, 2200));
      if (ports.includes(8008)) probes.push(probeChromecast(ip, 2200));
      if (ports.includes(80)) probes.push(probeHue(ip, 1800));
      if (probes.length === 0) return null;
      const results = await Promise.allSettled(probes);
      for (const result of results) {
        if (result.status === "fulfilled" && result.value) return result.value;
      }
      return null;
    }),
  );
  for (const device of detailed) {
    if (device) add(device);
  }

  // Anything still generic gets a best-effort classification from its ports.
  for (const [ip, device] of [...devices]) {
    const ports = device.meta?.openPorts ?? [];
    if (device.protocol === "demo" && ports.length > 0) {
      const classified = fromPorts(ip, ports);
      if (classified) devices.set(ip, mergeDevice(device, classified));
    }
  }

  if (isCancelled()) {
    return {
      ip: diagnostics.ip,
      gateway: diagnostics.gateway,
      prefixLength: diagnostics.prefixLength,
      found: devices.size,
      scanned,
      ssdp: ssdp.length,
      method: "native",
    };
  }

  for (const device of devices.values()) {
    onFound?.(device);
  }

  return {
    ip: diagnostics.ip,
    gateway: diagnostics.gateway,
    prefixLength: diagnostics.prefixLength,
    found: devices.size,
    scanned,
    ssdp: ssdp.length,
    method: "native",
  };
}

