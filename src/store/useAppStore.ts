import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { seedActivity, seedDevices, seedScenes } from "@/data/seed";
import {
  ActivityEntry,
  Command,
  Device,
  DiscoveredDevice,
  Scene,
  Settings,
  Toast,
  ToastTone,
} from "@/domain/types";
import { sendCommand } from "@/services/adapters";
import { uid } from "@/lib/utils";

type AppState = {
  devices: Device[];
  scenes: Scene[];
  activity: ActivityEntry[];
  settings: Settings;
  toast: Toast | null;
  lastSceneId: string | null;
  lastScanAt: number | null;

  updateSettings: (patch: Partial<Settings>) => void;
  notify: (text: string, tone?: ToastTone) => void;
  hideToast: () => void;
  logActivity: (text: string, kind?: ActivityEntry["kind"]) => void;

  updateDevice: (id: string, patch: Partial<Device>) => void;
  togglePower: (id: string) => Promise<void>;
  setDeviceState: (id: string, patch: Partial<Device>) => void;
  commitVolume: (id: string) => Promise<void>;
  commitBrightness: (id: string) => Promise<void>;
  sendKey: (id: string, key: string) => Promise<void>;
  runScene: (id: string) => Promise<void>;

  addDevice: (device: DiscoveredDevice) => void;
  removeDevice: (id: string) => void;
  toggleFavorite: (id: string) => void;
  markScan: () => void;
  resetDemo: () => void;
};

let toastTimer: ReturnType<typeof setTimeout> | null = null;

function haptic() {
  if (Platform.OS === "web") return;
  const enabled = useAppStore.getState().settings.haptics;
  if (!enabled) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      devices: seedDevices,
      scenes: seedScenes,
      activity: seedActivity,
      settings: {
        haptics: true,
        autoScan: false,
        demoMode: true,
        userName: "Giovanni",
      },
      toast: null,
      lastSceneId: null,
      lastScanAt: null,

      updateSettings: (patch) =>
        set((state) => ({ settings: { ...state.settings, ...patch } })),

      notify: (text, tone = "default") => {
        if (toastTimer) clearTimeout(toastTimer);
        const toast = { id: Date.now(), text, tone };
        set({ toast });
        toastTimer = setTimeout(() => {
          set({ toast: null });
          toastTimer = null;
        }, 3200);
      },

      hideToast: () => {
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = null;
        set({ toast: null });
      },

      logActivity: (text, kind = "action") =>
        set((state) => ({
          activity: [
            { id: uid("act"), text, at: Date.now(), kind },
            ...state.activity,
          ].slice(0, 14),
        })),

      updateDevice: (id, patch) =>
        set((state) => ({
          devices: state.devices.map((device) =>
            device.id === id ? { ...device, ...patch } : device,
          ),
        })),

      setDeviceState: (id, patch) => get().updateDevice(id, patch),

      togglePower: async (id) => {
        const device = get().devices.find((item) => item.id === id);
        if (!device) return;
        if (!device.online) {
          get().notify(`${device.name} está sin conexión`, "error");
          return;
        }
        const nextPower = !device.power;
        haptic();
        get().updateDevice(id, { power: nextPower });

        const result = await sendCommand({ ...device, power: nextPower }, {
          type: "power",
          value: nextPower,
        });

        if (!result.ok) {
          get().updateDevice(id, { power: device.power });
          get().notify(result.message ?? `No se pudo controlar ${device.name}`, "error");
          return;
        }
        get().logActivity(
          `${device.name} ${nextPower ? "encendido" : "apagado"}`,
          "action",
        );
      },

      commitVolume: async (id) => {
        const device = get().devices.find((item) => item.id === id);
        if (!device) return;
        const result = await sendCommand(device, {
          type: "volume",
          value: device.volume,
        });
        if (!result.ok) {
          get().notify(result.message ?? "No se pudo ajustar el volumen", "error");
          return;
        }
        get().logActivity(`Volumen de ${device.name} al ${Math.round(device.volume)}%`);
      },

      commitBrightness: async (id) => {
        const device = get().devices.find((item) => item.id === id);
        if (!device) return;
        const value = device.brightness ?? 0;
        const result = await sendCommand(device, { type: "brightness", value });
        if (!result.ok) {
          get().notify(result.message ?? "No se pudo ajustar la luz", "error");
          return;
        }
        get().logActivity(`${device.name} al ${Math.round(value)}%`);
      },

      sendKey: async (id, key) => {
        const device = get().devices.find((item) => item.id === id);
        if (!device) return;
        haptic();
        const result = await sendCommand(device, { type: "key", value: key });
        if (!result.ok) {
          get().notify(result.message ?? "No se pudo enviar la tecla", "error");
        }
      },

      runScene: async (id) => {
        const scene = get().scenes.find((item) => item.id === id);
        if (!scene) return;
        haptic();
        const before = get().devices;
        set((state) => ({
          lastSceneId: scene.id,
          devices: state.devices.map((device) => {
            const action = scene.actions.find((item) => item.deviceId === device.id);
            if (!action) return device;
            return {
              ...device,
              power: action.power ?? device.power,
              brightness: action.brightness ?? device.brightness,
              volume: action.volume ?? device.volume,
            };
          }),
        }));
        get().logActivity(`Escena «${scene.name}» ejecutada`, "action");
        get().notify(`«${scene.name}» activada`, "success");

        const realDevices = before.filter((device) => {
          if (device.demo) return false;
          const action = scene.actions.find((item) => item.deviceId === device.id);
          return Boolean(action) && action?.power !== undefined;
        });
        for (const device of realDevices) {
          const action = scene.actions.find((item) => item.deviceId === device.id);
          const result = await sendCommand(device, {
            type: "power",
            value: action?.power ?? device.power,
          });
          if (!result.ok) {
            get().notify(result.message ?? `Falló ${device.name}`, "error");
            break;
          }
        }
      },

      addDevice: (incoming) => {
        const favorite = incoming.favorite ?? false;
        const device: Device = { ...incoming, favorite };
        const exists = get().devices.some((item) => item.id === device.id);
        if (exists) {
          const current = get().devices.find((item) => item.id === device.id);
          get().updateDevice(device.id, {
            ...device,
            meta: { ...current?.meta, ...device.meta },
          });
          get().notify(`Actualizado: ${device.name}`, "success");
          return;
        }
        const sameHost = device.host
          ? get().devices.find(
              (item) => item.host === device.host && item.demo === device.demo,
            )
          : undefined;
        if (sameHost) {
          get().updateDevice(sameHost.id, {
            ...device,
            id: sameHost.id,
            meta: { ...sameHost.meta, ...device.meta },
          });
          get().notify(`Actualizado: ${device.name}`, "success");
          return;
        }
        set((state) => ({ devices: [device, ...state.devices] }));
        get().logActivity(
          `Nuevo dispositivo: ${device.name} (${device.room})`,
          "system",
        );
        get().notify(`Añadido: ${device.name}`, "success");
      },

      removeDevice: (id) => {
        const device = get().devices.find((item) => item.id === id);
        set((state) => ({
          devices: state.devices.filter((item) => item.id !== id),
        }));
        if (device) get().logActivity(`${device.name} eliminado`, "system");
      },

      toggleFavorite: (id) => {
        const device = get().devices.find((item) => item.id === id);
        if (!device) return;
        get().updateDevice(id, { favorite: !device.favorite });
      },

      markScan: () => set({ lastScanAt: Date.now() }),

      resetDemo: () =>
        set({
          devices: seedDevices,
          scenes: seedScenes,
          activity: seedActivity,
          lastSceneId: null,
        }),
    }),
    {
      name: "poco-control-v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        devices: state.devices,
        scenes: state.scenes,
        activity: state.activity,
        settings: state.settings,
        lastSceneId: state.lastSceneId,
        lastScanAt: state.lastScanAt,
      }),
    },
  ),
);

export type { Command };


