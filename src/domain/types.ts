export type DeviceKind =
  | "tv"
  | "pc"
  | "light"
  | "speaker"
  | "console"
  | "bluetooth"
  | "ir"
  | "other";

export type Protocol =
  | "roku"
  | "chromecast"
  | "androidtv"
  | "hue"
  | "wol"
  | "ble"
  | "ir"
  | "samsung"
  | "lg"
  | "sonos"
  | "homeassistant"
  | "demo";

export type Capability =
  | "power"
  | "volume"
  | "playback"
  | "brightness"
  | "keyboard"
  | "wake"
  | "lock"
  | "remote"
  | "color";

export type DeviceMeta = {
  model?: string;
  protocolLabel?: string;
  username?: string;
  lightId?: string;
  paired?: boolean;
  rssi?: number;
  battery?: number;
  signal?: string;
  serviceUuid?: string;
  openPorts?: number[];
  discoveredBy?: "ssdp" | "tcp" | "http";
  irBrand?: "lg" | "samsung";
  clientKey?: string;
};

export type Device = {
  id: string;
  name: string;
  room: string;
  kind: DeviceKind;
  protocol: Protocol;
  host?: string;
  online: boolean;
  power: boolean;
  volume: number;
  muted?: boolean;
  brightness?: number;
  favorite: boolean;
  capabilities: Capability[];
  meta?: DeviceMeta;
  /** Demo devices simulate commands instead of hitting a real endpoint. */
  demo?: boolean;
  lastSeen?: number;
};

export type SceneAction = {
  deviceId: string;
  power?: boolean;
  brightness?: number;
  volume?: number;
};

export type Scene = {
  id: string;
  name: string;
  description: string;
  icon: "movie" | "sun" | "briefcase" | "moon";
  tint: string;
  actions: SceneAction[];
  favorite: boolean;
};

export type ActivityEntry = {
  id: string;
  text: string;
  at: number;
  kind?: "action" | "system" | "error";
};

export type ToastTone = "default" | "success" | "error";

export type Toast = {
  id: number;
  text: string;
  tone: ToastTone;
};

export type Settings = {
  haptics: boolean;
  autoScan: boolean;
  demoMode: boolean;
  userName: string;
};

export type Command =
  | { type: "power"; value: boolean }
  | { type: "volume"; value: number }
  | { type: "brightness"; value: number }
  | { type: "key"; value: string }
  | { type: "launch"; value: string }
  | { type: "wake" }
  | { type: "lock" }
  | { type: "sleep" };

export type CommandResult = {
  ok: boolean;
  message?: string;
};

export type DiscoveredDevice = Omit<Device, "favorite"> & {
  favorite?: boolean;
  needsPairing?: boolean;
};
