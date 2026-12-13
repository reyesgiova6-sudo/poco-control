import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Home,
  Lock,
  Moon,
  Pause,
  Play,
  Power,
  Radio,
  RotateCcw,
  Star,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react-native";

import { Text } from "@/components/ui/Text";
import { Button, Chip, IconButton, Slider } from "@/components/ui/Controls";
import { ConnectivityPill, DeviceIcon, IconBadge } from "@/components/ui/Badges";
import { Card, Divider } from "@/components/ui/Card";
import { useAppStore } from "@/store/useAppStore";
import { colors, kindTints, radius, shadows, space } from "@/theme";
import { sendCommand } from "@/services/adapters";
import { huePair } from "@/services/adapters/hue";
import { testIrEmitter } from "@/services/ir";
import { useIrSupport } from "@/hooks/useIrSupport";
import { timeAgo } from "@/lib/utils";

export default function DeviceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const device = useAppStore((state) => state.devices.find((item) => item.id === id));
  const updateDevice = useAppStore((state) => state.updateDevice);
  const togglePower = useAppStore((state) => state.togglePower);
  const commitVolume = useAppStore((state) => state.commitVolume);
  const commitBrightness = useAppStore((state) => state.commitBrightness);
  const sendKey = useAppStore((state) => state.sendKey);
  const toggleFavorite = useAppStore((state) => state.toggleFavorite);
  const removeDevice = useAppStore((state) => state.removeDevice);
  const notify = useAppStore((state) => state.notify);
  const logActivity = useAppStore((state) => state.logActivity);
  const [pairing, setPairing] = useState(false);
  const ir = useIrSupport();

  if (!device) {
    return (
      <View style={[styles.notFound, { paddingTop: insets.top + 20 }]}>
        <Text variant="h2">Dispositivo no encontrado</Text>
        <Text variant="caption" tone="faint">
          Puede que lo hayas eliminado.
        </Text>
        <Button label="Volver" onPress={() => router.back()} style={{ marginTop: 20 }} />
      </View>
    );
  }

  const tint = kindTints[device.kind] ?? kindTints.other;
  const canPower = device.capabilities.includes("power");
  const isTv = device.kind === "tv";
  const isLight = device.kind === "light";
  const isPc = device.kind === "pc";
  const isSpeaker = device.kind === "speaker" || device.kind === "bluetooth";
  const controlPending =
    !device.demo &&
    device.capabilities.length === 0 &&
    device.protocol !== "ble" &&
    device.protocol !== "ir";

  const confirmDelete = () => {
    Alert.alert("Eliminar dispositivo", `¿Quitar ${device.name} de tu casa?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => {
          removeDevice(device.id);
          router.back();
        },
      },
    ]);
  };

  const pairHueBridge = async () => {
    if (!device.host) return;
    setPairing(true);
    const result = await huePair(device.host);
    setPairing(false);
    if (!result.ok || !result.username) {
      notify(result.message ?? "No se pudo vincular el puente", "error");
      return;
    }
    updateDevice(device.id, {
      meta: { ...device.meta, paired: true, username: result.username },
    });
    notify("Puente Hue vinculado", "success");
    logActivity("Puente Hue vinculado", "system");
  };

  const runPcAction = async (type: "wake" | "lock" | "sleep") => {
    const result = await sendCommand(device, { type });
    if (!result.ok) {
      notify(result.message ?? "El comando falló", "error");
      return;
    }
    if (type === "wake") updateDevice(device.id, { power: true, online: true });
    if (type === "sleep") updateDevice(device.id, { power: false });
    notify(
      type === "wake"
        ? "Enviando Wake-on-LAN"
        : type === "lock"
          ? "PC bloqueada"
          : "PC suspendida",
      "success",
    );
  };

  const launchApp = async (app: string) => {
    const result = await sendCommand(device, { type: "launch", value: app });
    if (!result.ok) {
      notify(result.message ?? "No se pudo abrir la app", "error");
      return;
    }
    notify(`Abriendo ${app} en ${device.name}`, "success");
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 8,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 40,
        }}
      >
        <View style={styles.topBar}>
          <IconButton onPress={() => router.back()} accessibilityLabel="Volver">
            <ChevronLeft size={21} color={colors.text} strokeWidth={2.2} />
          </IconButton>
          <View style={styles.topActions}>
            <IconButton
              onPress={() => toggleFavorite(device.id)}
              active={device.favorite}
              accessibilityLabel="Favorito"
            >
              <Star
                size={18}
                color={device.favorite ? colors.accent : colors.textMuted}
                fill={device.favorite ? colors.accent : "transparent"}
                strokeWidth={2}
              />
            </IconButton>
            <IconButton onPress={confirmDelete} accessibilityLabel="Eliminar dispositivo">
              <Trash2 size={18} color={colors.textMuted} strokeWidth={2} />
            </IconButton>
          </View>
        </View>

        <LinearGradient
          colors={[`${tint.color}24`, colors.surface, colors.surface]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroHeader}>
            <IconBadge kind={device.kind} size={54} active={device.power} />
            <ConnectivityPill online={device.online} />
          </View>

          <View style={styles.heroText}>
            <Text variant="h1">{device.name}</Text>
            <Text variant="caption" tone="muted">
              {device.room} · {device.meta?.model ?? device.protocol}
            </Text>
          </View>

          <View style={styles.heroControl}>
            {canPower ? (
              <Pressable
                onPress={() => togglePower(device.id)}
                disabled={!device.online}
                accessibilityRole="button"
                accessibilityLabel={device.power ? "Apagar" : "Encender"}
                style={({ pressed }) => [
                  styles.powerButton,
                  {
                    backgroundColor: device.power ? colors.accent : colors.surfaceHigh,
                    borderColor: device.power ? colors.accent : colors.borderStrong,
                    opacity: !device.online ? 0.4 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Power
                  size={34}
                  color={device.power ? colors.accentInk : colors.textMuted}
                  strokeWidth={2.2}
                />
              </Pressable>
            ) : (
              <View style={[styles.powerButton, styles.powerDisabled]}>
                <DeviceIcon kind={device.kind} size={30} color={colors.textFaint} />
              </View>
            )}
            <Text variant="caption" tone={device.power ? "default" : "faint"}>
              {device.online
                ? device.power
                  ? isLight
                    ? `Encendida · ${Math.round(device.brightness ?? 0)}%`
                    : "Encendido"
                  : "Apagado"
                : "Sin conexión"}
            </Text>
          </View>
        </LinearGradient>

        {device.demo ? (
          <View style={styles.demoNotice}>
            <Zap size={14} color={colors.accent} strokeWidth={2.2} />
            <Text variant="caption" tone="muted" style={styles.flex}>
              Dispositivo de demostración: las acciones se simulan.
            </Text>
          </View>
        ) : null}

        {controlPending ? (
          <View style={styles.pendingBanner}>
            <Zap size={15} color={colors.info} strokeWidth={2.2} />
            <View style={styles.flex}>
              <Text variant="bodyStrong" color={colors.info}>
                Detectado en tu red
              </Text>
              <Text variant="caption" tone="muted">
                {device.meta?.protocolLabel ?? "Dispositivo"} · el control para este
                protocolo llega en la próxima versión.
              </Text>
            </View>
          </View>
        ) : null}

        {device.protocol === "hue" && device.meta?.paired === false ? (
          <Card style={styles.pairCard}>
            <Text variant="h3">Vincula tu puente Hue</Text>
            <Text variant="caption" tone="faint">
              Presiona el botón físico del puente y luego confirma aquí.
            </Text>
            <Button
              label={pairing ? "Buscando puente…" : "Vincular puente"}
              onPress={pairHueBridge}
              disabled={pairing}
              icon={pairing ? <ActivityIndicator size="small" color={colors.accentInk} /> : undefined}
              style={{ marginTop: space.sm }}
            />
          </Card>
        ) : null}

        {device.kind === "ir" && ir.supported ? (
          <View style={styles.successBanner}>
            <Radio size={16} color={colors.success} strokeWidth={2.2} />
            <View style={styles.flex}>
              <Text variant="bodyStrong" color={colors.success}>
                Emisor IR listo
              </Text>
              <Text variant="caption" tone="muted">
                {ir.reason}
              </Text>
            </View>
          </View>
        ) : null}

        {device.kind === "ir" && !ir.loading && !ir.supported ? (
          <View style={styles.warning}>
            <AlertTriangle size={16} color={colors.danger} strokeWidth={2.2} />
            <View style={styles.flex}>
              <Text variant="bodyStrong" color={colors.danger}>
                Infrarrojo no disponible
              </Text>
              <Text variant="caption" tone="faint">
                {ir.reason}
              </Text>
            </View>
          </View>
        ) : null}

        {device.kind === "ir" && ir.supported ? (
          <Button
            label="Probar emisor IR"
            variant="ghost"
            onPress={async () => {
              const ok = await testIrEmitter();
              notify(
                ok
                  ? "Pulso IR enviado. El LED es invisible, apunta al equipo."
                  : "El hardware no aceptó el pulso IR.",
                ok ? "success" : "error",
              );
            }}
            style={{ marginTop: space.md }}
          />
        ) : null}

        {isTv && device.capabilities.includes("volume") ? (
          <Card style={styles.sectionCard}>
            <View style={styles.controlHeader}>
              <View style={styles.controlTitle}>
                <Volume2 size={17} color={tint.color} strokeWidth={2} />
                <Text variant="h3">Volumen</Text>
              </View>
              <Text variant="h3" color={tint.color}>
                {device.muted ? "Mudo" : `${Math.round(device.volume)}%`}
              </Text>
            </View>
            <Slider
              value={device.volume}
              tint={tint.color}
              disabled={!device.online}
              onChange={(value) => updateDevice(device.id, { volume: value })}
              onComplete={() => commitVolume(device.id)}
              accessibilityLabel={`Volumen de ${device.name}`}
            />
            <View style={styles.inlineActions}>
              <IconButton
                onPress={() => {
                  updateDevice(device.id, { muted: !device.muted });
                  sendKey(device.id, "mute");
                }}
                accessibilityLabel="Silenciar"
              >
                <VolumeX size={18} color={colors.textMuted} strokeWidth={2} />
              </IconButton>
              <IconButton
                onPress={() => sendKey(device.id, "playpause")}
                accessibilityLabel="Reproducir o pausar"
              >
                <Play size={18} color={colors.textMuted} strokeWidth={2} />
              </IconButton>
            </View>
          </Card>
        ) : null}

        {isLight ? (
          <Card style={styles.sectionCard}>
            <View style={styles.controlHeader}>
              <View style={styles.controlTitle}>
                <Sun size={17} color={tint.color} strokeWidth={2} />
                <Text variant="h3">Brillo</Text>
              </View>
              <Text variant="h3" color={tint.color}>
                {Math.round(device.brightness ?? 0)}%
              </Text>
            </View>
            <Slider
              value={device.brightness ?? 0}
              tint={tint.color}
              disabled={!device.online}
              onChange={(value) => updateDevice(device.id, { brightness: value })}
              onComplete={() => commitBrightness(device.id)}
              accessibilityLabel={`Brillo de ${device.name}`}
            />
            <View style={styles.presets}>
              {[20, 50, 80, 100].map((value) => (
                <Chip
                  key={value}
                  label={`${value}%`}
                  active={Math.round(device.brightness ?? 0) === value}
                  onPress={() => {
                    updateDevice(device.id, { brightness: value, power: value > 0 });
                    setTimeout(() => commitBrightness(device.id), 50);
                  }}
                />
              ))}
            </View>
          </Card>
        ) : null}

        {isTv ? (
          <Card style={styles.sectionCard}>
            <Text variant="h3">Control remoto</Text>
            <View style={styles.dpad}>
              <View style={styles.dpadRow}>
                <View style={styles.dpadSpacer} />
                <RemoteKey icon={<ChevronUp size={22} color={colors.text} />} onPress={() => sendKey(device.id, "up")} label="Arriba" />
                <View style={styles.dpadSpacer} />
              </View>
              <View style={styles.dpadRow}>
                <RemoteKey icon={<ChevronLeft size={22} color={colors.text} />} onPress={() => sendKey(device.id, "left")} label="Izquierda" />
                <Pressable
                  onPress={() => sendKey(device.id, "select")}
                  style={({ pressed }) => [styles.okKey, pressed && { opacity: 0.8 }]}
                  accessibilityRole="button"
                  accessibilityLabel="OK"
                >
                  <Text variant="button">OK</Text>
                </Pressable>
                <RemoteKey icon={<ChevronRight size={22} color={colors.text} />} onPress={() => sendKey(device.id, "right")} label="Derecha" />
              </View>
              <View style={styles.dpadRow}>
                <View style={styles.dpadSpacer} />
                <RemoteKey icon={<ChevronDown size={22} color={colors.text} />} onPress={() => sendKey(device.id, "down")} label="Abajo" />
                <View style={styles.dpadSpacer} />
              </View>
            </View>
            <View style={styles.remoteRow}>
              <RemoteAction icon={<Home size={18} color={colors.textMuted} />} label="Inicio" onPress={() => sendKey(device.id, "home")} />
              <RemoteAction icon={<RotateCcw size={18} color={colors.textMuted} />} label="Atrás" onPress={() => sendKey(device.id, "back")} />
              <RemoteAction icon={<Pause size={18} color={colors.textMuted} />} label="Pausa" onPress={() => sendKey(device.id, "playpause")} />
            </View>
          </Card>
        ) : null}

        {device.protocol === "chromecast" ? (
          <Card style={styles.sectionCard}>
            <Text variant="h3">Abrir en {device.name}</Text>
            <Text variant="caption" tone="faint">
              Lanza una app con DIAL sobre Google Cast.
            </Text>
            <View style={styles.launchRow}>
              {["YouTube", "Netflix", "Spotify"].map((app) => (
                <Pressable
                  key={app}
                  onPress={() => launchApp(app)}
                  style={({ pressed }) => [styles.launch, pressed && { opacity: 0.8 }]}
                >
                  <Play size={17} color={colors.danger} strokeWidth={2} />
                  <Text variant="caption">{app}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        ) : null}

        {isPc ? (
          <Card style={styles.sectionCard}>
            <Text variant="h3">Acciones del PC</Text>
            <View style={styles.launchRow}>
              <ActionTile icon={<Zap size={18} color={colors.success} />} label="Encender" onPress={() => runPcAction("wake")} />
              <ActionTile icon={<Lock size={18} color={colors.info} />} label="Bloquear" onPress={() => runPcAction("lock")} />
              <ActionTile icon={<Moon size={18} color={colors.violet} />} label="Suspender" onPress={() => runPcAction("sleep")} />
            </View>
            <Text variant="caption" tone="faint">
              Wake-on-LAN requiere activarlo en la BIOS y en la tarjeta de red del PC.
            </Text>
          </Card>
        ) : null}

        {isSpeaker ? (
          <Card style={styles.sectionCard}>
            <View style={styles.controlHeader}>
              <View style={styles.controlTitle}>
                <Volume2 size={17} color={tint.color} strokeWidth={2} />
                <Text variant="h3">Volumen</Text>
              </View>
              <Text variant="h3" color={tint.color}>
                {Math.round(device.volume)}%
              </Text>
            </View>
            <Slider
              value={device.volume}
              tint={tint.color}
              disabled={!device.online}
              onChange={(value) => updateDevice(device.id, { volume: value })}
              onComplete={() => commitVolume(device.id)}
              accessibilityLabel={`Volumen de ${device.name}`}
            />
            {device.meta?.battery !== undefined ? (
              <Text variant="caption" tone="faint">
                Batería {device.meta.battery}% · Señal {device.meta.signal ?? "—"}
              </Text>
            ) : null}
          </Card>
        ) : null}

        {!device.capabilities.includes("power") && device.protocol === "ble" ? (
          <View style={styles.infoBanner}>
            <Text variant="caption" tone="muted">
              Este dispositivo se controla por GATT. La escritura de características
              llega en la siguiente versión.
            </Text>
          </View>
        ) : null}

        <Card style={styles.sectionCard}>
          <Text variant="h3">Detalles</Text>
          <View style={styles.details}>
            <DetailRow label="Estado" value={device.online ? "En línea" : "Sin conexión"} />
            <Divider />
            <DetailRow label="Protocolo" value={device.meta?.protocolLabel ?? device.protocol} />
            <Divider />
            <DetailRow label="Dirección" value={device.host ?? "Bluetooth / virtual"} />
            {device.meta?.openPorts?.length ? (
              <>
                <Divider />
                <DetailRow
                  label="Puertos"
                  value={device.meta.openPorts.join(", ")}
                />
              </>
            ) : null}
            <Divider />
            <DetailRow label="Modelo" value={device.meta?.model ?? "—"} />
            <Divider />
            <DetailRow
              label="Última vez"
              value={device.lastSeen ? timeAgo(device.lastSeen) : "—"}
            />
          </View>
        </Card>

        {!device.demo ? (
          <Button
            label="Olvidar dispositivo"
            variant="danger"
            onPress={confirmDelete}
            style={{ marginTop: space.lg }}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

function RemoteKey({
  icon,
  onPress,
  label,
}: {
  icon: React.ReactNode;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.remoteKey, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {icon}
    </Pressable>
  );
}

function RemoteAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.remoteAction, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {icon}
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </Pressable>
  );
}

function ActionTile({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.actionTile, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
    >
      {icon}
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </Pressable>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text variant="caption" tone="faint">
        {label}
      </Text>
      <Text variant="caption" numberOfLines={1} style={styles.detailValue}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  notFound: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: space.lg,
  },
  topActions: {
    flexDirection: "row",
    gap: space.sm,
  },
  hero: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xl,
    gap: space.xl,
    overflow: "hidden",
    ...shadows.card,
  },
  heroHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroText: {
    gap: 4,
  },
  heroControl: {
    alignItems: "center",
    gap: space.sm,
  },
  powerButton: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  powerDisabled: {
    backgroundColor: colors.surfaceHigh,
    borderColor: colors.border,
  },
  demoNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: space.md,
    paddingHorizontal: space.md,
  },
  flex: { flex: 1 },
  pairCard: {
    marginTop: space.lg,
    gap: 6,
  },
  warning: {
    flexDirection: "row",
    gap: space.md,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(255,122,107,0.28)",
    padding: space.lg,
    marginTop: space.lg,
  },
  sectionCard: {
    marginTop: space.lg,
    gap: space.md,
  },
  pendingBanner: {
    flexDirection: "row",
    gap: space.md,
    backgroundColor: colors.infoSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(125,211,252,0.28)",
    padding: space.lg,
    marginTop: space.lg,
  },
  successBanner: {
    flexDirection: "row",
    gap: space.md,
    backgroundColor: colors.successSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(91,228,155,0.3)",
    padding: space.lg,
    marginTop: space.lg,
  },
  controlHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  controlTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  inlineActions: {
    flexDirection: "row",
    gap: space.sm,
  },
  presets: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  dpad: {
    alignSelf: "center",
    gap: 6,
    marginVertical: space.sm,
  },
  dpadRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  dpadSpacer: {
    width: 54,
    height: 54,
  },
  remoteKey: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: colors.surfaceHigh,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  okKey: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  remoteRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: space.sm,
  },
  remoteAction: {
    flex: 1,
    alignItems: "center",
    gap: 5,
    paddingVertical: 10,
    marginHorizontal: 3,
    backgroundColor: colors.surfaceInset,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  launchRow: {
    flexDirection: "row",
    gap: space.sm,
  },
  launch: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
    backgroundColor: colors.surfaceInset,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionTile: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 14,
    backgroundColor: colors.surfaceInset,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoBanner: {
    backgroundColor: colors.infoSoft,
    borderWidth: 1,
    borderColor: "rgba(125,211,252,0.24)",
    borderRadius: radius.md,
    padding: space.lg,
    marginTop: space.lg,
  },
  details: {
    gap: 2,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    gap: space.md,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    color: colors.textMuted,
  },
});
