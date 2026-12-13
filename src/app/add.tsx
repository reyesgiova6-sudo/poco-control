import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bluetooth,
  CheckCircle2,
  Keyboard,
  Plus,
  Radar,
  Radio,
  Wifi,
  X,
} from "lucide-react-native";

import { Text } from "@/components/ui/Text";
import { Button, Chip, IconButton } from "@/components/ui/Controls";
import { IconBadge } from "@/components/ui/Badges";
import { ScanRadar } from "@/components/ScanRadar";
import { useAppStore } from "@/store/useAppStore";
import { colors, radius, space } from "@/theme";
import { DiscoveredDevice, DeviceKind } from "@/domain/types";
import { scanNetworkNative, getNetworkDiagnostics, type NativeScanSummary, type NetworkDiagnostics } from "@/services/discovery/native";
import { scanBluetooth, stopBluetoothScan } from "@/services/discovery/ble";
import { testIrEmitter } from "@/services/ir";
import { IR_BRANDS, brandLabel, type IrBrand } from "@/services/ir/codes";
import { useIrSupport } from "@/hooks/useIrSupport";
import { hasNativeModule } from "@/services/native";
import { ROOMS } from "@/data/seed";

type Tab = "network" | "manual" | "bluetooth" | "ir";

const tabs: { key: Tab; label: string; Icon: typeof Wifi }[] = [
  { key: "network", label: "Red", Icon: Wifi },
  { key: "manual", label: "Manual", Icon: Keyboard },
  { key: "bluetooth", label: "Bluetooth", Icon: Bluetooth },
  { key: "ir", label: "IR", Icon: Radio },
];

const manualKinds: { key: DeviceKind; label: string }[] = [
  { key: "tv", label: "TV" },
  { key: "pc", label: "PC" },
  { key: "light", label: "Luz" },
  { key: "speaker", label: "Audio" },
  { key: "other", label: "Otro" },
];

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

export default function AddDeviceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const addDevice = useAppStore((state) => state.addDevice);
  const notify = useAppStore((state) => state.notify);
  const markScan = useAppStore((state) => state.markScan);
  const autoScan = useAppStore((state) => state.settings.autoScan);
  const [tab, setTab] = useState<Tab>("network");

  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<DiscoveredDevice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<Record<string, boolean>>({});
  const cancelled = useRef(false);

  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [kind, setKind] = useState<DeviceKind>("tv");
  const [room, setRoom] = useState<string>("Sala");

  const [bleScanning, setBleScanning] = useState(false);
  const [bleError, setBleError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<NetworkDiagnostics | null>(null);
  const [summary, setSummary] = useState<NativeScanSummary | null>(null);
  const [irBrand, setIrBrand] = useState<IrBrand>("lg");
  const ir = useIrSupport();

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  useEffect(() => {
    return () => {
      cancelled.current = true;
      stopBluetoothScan();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    getNetworkDiagnostics()
      .then((info) => {
        if (mounted) setDiagnostics(info);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const mergeResult = (device: DiscoveredDevice) => {
    setResults((previous) => {
      const index = previous.findIndex((item) => item.id === device.id);
      if (index >= 0) {
        const next = [...previous];
        next[index] = device;
        return next;
      }
      return [...previous, device];
    });
  };

  const runNetworkScan = async () => {
    if (scanning) return;
    cancelled.current = false;
    setScanning(true);
    setError(null);
    setProgress(0);
    setResults([]);
    setSummary(null);
    const result = await scanNetworkNative({
      onFound: mergeResult,
      onProgress: (value) => setProgress(value.scanned / value.total),
      isCancelled: () => cancelled.current,
    });
    setScanning(false);
    setSummary(result);
    setDiagnostics({
      ip: result.ip,
      gateway: result.gateway,
      prefixLength: result.prefixLength,
      method: result.method,
    });
    markScan();
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.found === 0) {
      setError(
        result.method === "native"
          ? "No hubo respuestas. Revisa que el router no tenga aislamiento de clientes y que los equipos estén despiertos."
          : "En Expo Go el escaneo es limitado. Instala el APK para usar SSDP + TCP y encontrar más dispositivos.",
      );
    }
  };

  useEffect(() => {
    if (!autoScan) return;
    const timer = setTimeout(() => {
      runNetworkScan();
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runBleScan = async () => {
    if (bleScanning) return;
    setBleScanning(true);
    setBleError(null);
    setResults([]);
    const summary = await scanBluetooth(mergeResult, 9000);
    setBleScanning(false);
    if (!summary.ok && summary.message) setBleError(summary.message);
  };

  const handleAdd = (device: DiscoveredDevice) => {
    addDevice(device);
    setAdded((previous) => ({ ...previous, [device.id]: true }));
  };

  const addManual = () => {
    const cleanName = name.trim();
    const cleanHost = host.trim();
    if (!cleanName) {
      notify("Ponle un nombre al dispositivo", "error");
      return;
    }
    if (!IPV4.test(cleanHost)) {
      notify("Escribe una IP válida, por ejemplo 192.168.1.40", "error");
      return;
    }
    const protocol =
      kind === "tv"
        ? "roku"
        : kind === "pc"
          ? "wol"
          : kind === "light"
            ? "hue"
            : kind === "speaker"
              ? "ble"
              : "demo";
    const capabilities =
      kind === "tv"
        ? (["power", "volume", "playback", "remote"] as const)
        : kind === "pc"
          ? (["wake", "lock", "remote"] as const)
          : kind === "light"
            ? (["power", "brightness", "color"] as const)
            : (["power"] as const);

    addDevice({
      id: `manual-${cleanHost.replace(/\./g, "-")}`,
      name: cleanName,
      room,
      kind,
      protocol,
      host: cleanHost,
      online: true,
      power: false,
      volume: 20,
      brightness: kind === "light" ? 50 : undefined,
      favorite: false,
      capabilities: [...capabilities],
      meta: { protocolLabel: protocol.toUpperCase(), paired: false },
      demo: false,
      lastSeen: Date.now(),
    });
    setName("");
    setHost("");
    close();
  };

  const addIrRemote = () => {
    addDevice({
      id: `ir-${Date.now()}`,
      name: name.trim() || `TV ${brandLabel(irBrand)}`,
      room,
      kind: "ir",
      protocol: "ir",
      online: true,
      power: false,
      volume: 0,
      favorite: false,
      capabilities: ["power", "volume", "playback", "remote"],
      meta: {
        model: `TV ${brandLabel(irBrand)} (IR)`,
        protocolLabel: `IR · ${brandLabel(irBrand)}`,
        irBrand,
      },
      demo: false,
      lastSeen: Date.now(),
    });
    close();
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerText}>
          <Text variant="h2">Añadir dispositivo</Text>
          <Text variant="caption" tone="faint">
            Busca en tu red o agrégalo a mano
          </Text>
        </View>
        <IconButton onPress={close} accessibilityLabel="Cerrar">
          <X size={20} color={colors.text} strokeWidth={2.2} />
        </IconButton>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.tabs}>
          {tabs.map((item) => {
            const active = tab === item.key;
            const Icon = item.Icon;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  setTab(item.key);
                  setResults([]);
                  setError(null);
                  setBleError(null);
                  cancelled.current = true;
                }}
                style={[styles.tab, active && styles.tabActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Icon
                  size={15}
                  color={active ? colors.accentInk : colors.textMuted}
                  strokeWidth={2.1}
                />
                <Text
                  variant="caption"
                  color={active ? colors.accentInk : colors.textMuted}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tab === "network" ? (
          <View>
            <View style={styles.diagCard}>
              <View style={styles.diagHeader}>
                <Text variant="label" tone="faint">
                  Red detectada
                </Text>
                <View style={styles.diagPill}>
                  <Text variant="caption" tone="muted">
                    {diagnostics?.method === "native"
                      ? "SSDP + TCP"
                      : "HTTP limitado"}
                  </Text>
                </View>
              </View>
              <DiagRow label="Tu IP" value={diagnostics?.ip ?? "Consultando…"} />
              <DiagRow
                label="Puerta de enlace"
                value={diagnostics?.gateway ?? "—"}
              />
              <DiagRow
                label="Rango"
                value={
                  diagnostics
                    ? `/${diagnostics.prefixLength} · ${diagnostics.ip ?? "—"}`
                    : "—"
                }
              />
              {summary ? (
                <Text variant="caption" tone="faint">
                  {summary.found} encontrados · {summary.scanned} IPs escaneadas
                  {summary.ssdp > 0 ? ` · ${summary.ssdp} respuestas SSDP` : ""}
                </Text>
              ) : null}
              {!hasNativeModule() ? (
                <Text variant="caption" tone="danger">
                  Estás en Expo Go: el escaneo completo requiere el APK.
                </Text>
              ) : null}
            </View>

            <View style={styles.scannerCard}>
              <ScanRadar active={scanning} size={150} />
              <Text variant="h3" center>
                {scanning ? "Rastreando tu Wi-Fi…" : "Buscar en la red local"}
              </Text>
              <Text variant="caption" tone="faint" center>
                {scanning
                  ? `${Math.round(progress * 100)}% · SSDP + puertos TCP`
                  : "Buscamos televisiones, PC, bocinas y puentes. Nada sale a internet."}
              </Text>
              <Button
                label={scanning ? "Escaneando…" : "Iniciar escaneo"}
                onPress={runNetworkScan}
                disabled={scanning}
                icon={
                  scanning ? (
                    <ActivityIndicator size="small" color={colors.accentInk} />
                  ) : (
                    <Radar size={16} color={colors.accentInk} strokeWidth={2.3} />
                  )
                }
                style={styles.scanCta}
              />
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text variant="caption" tone="danger">
                  {error}
                </Text>
              </View>
            ) : null}

            {results.length > 0 ? (
              <View style={styles.results}>
                <Text variant="label" tone="faint">
                  Encontrados ({results.length})
                </Text>
                {results.map((device) => (
                  <ResultRow
                    key={device.id}
                    device={device}
                    added={Boolean(added[device.id])}
                    onAdd={() => handleAdd(device)}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {tab === "manual" ? (
          <View style={styles.form}>
            <Field label="Nombre">
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="TV de la sala"
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                selectionColor={colors.accent}
              />
            </Field>
            <Field label="Dirección IP">
              <TextInput
                value={host}
                onChangeText={setHost}
                placeholder="192.168.1.40"
                placeholderTextColor={colors.textFaint}
                keyboardType="numbers-and-punctuation"
                autoCapitalize="none"
                style={styles.input}
                selectionColor={colors.accent}
              />
            </Field>
            <Field label="Tipo">
              <View style={styles.chips}>
                {manualKinds.map((item) => (
                  <Chip
                    key={item.key}
                    label={item.label}
                    active={kind === item.key}
                    onPress={() => setKind(item.key)}
                  />
                ))}
              </View>
            </Field>
            <Field label="Cuarto">
              <View style={styles.chips}>
                {ROOMS.map((item) => (
                  <Chip
                    key={item}
                    label={item}
                    active={room === item}
                    onPress={() => setRoom(item)}
                  />
                ))}
              </View>
            </Field>
            <Button
              label="Añadir dispositivo"
              onPress={addManual}
              icon={<Plus size={17} color={colors.accentInk} strokeWidth={2.4} />}
              style={{ marginTop: space.md }}
            />
            <Text variant="caption" tone="faint">
              Para PC usa Wake-on-LAN; para TV, el puerto ECP de Roku (8060).
            </Text>
          </View>
        ) : null}

        {tab === "bluetooth" ? (
          <View>
            <View style={styles.scannerCard}>
              <ScanRadar active={bleScanning} size={150} />
              <Text variant="h3" center>
                {bleScanning ? "Buscando Bluetooth…" : "Dispositivos cercanos"}
              </Text>
              <Text variant="caption" tone="faint" center>
                Bluetooth LE requiere un development build, no Expo Go.
              </Text>
              <Button
                label={bleScanning ? "Buscando…" : "Escanear Bluetooth"}
                onPress={runBleScan}
                disabled={bleScanning}
                icon={
                  bleScanning ? (
                    <ActivityIndicator size="small" color={colors.accentInk} />
                  ) : (
                    <Bluetooth size={16} color={colors.accentInk} strokeWidth={2.3} />
                  )
                }
                style={styles.scanCta}
              />
            </View>

            {bleError ? (
              <View style={styles.errorBox}>
                <Text variant="caption" tone="danger">
                  {bleError}
                </Text>
              </View>
            ) : null}

            {results.length > 0 ? (
              <View style={styles.results}>
                <Text variant="label" tone="faint">
                  Cerca de ti ({results.length})
                </Text>
                {results.map((device) => (
                  <ResultRow
                    key={device.id}
                    device={device}
                    added={Boolean(added[device.id])}
                    onAdd={() => handleAdd(device)}
                  />
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {tab === "ir" ? (
          <View style={styles.form}>
            <View
              style={[
                styles.irBanner,
                {
                  borderColor: ir.loading
                    ? "rgba(125,211,252,0.3)"
                    : ir.supported
                      ? "rgba(91,228,155,0.35)"
                      : "rgba(255,122,107,0.3)",
                  backgroundColor: ir.loading
                    ? colors.infoSoft
                    : ir.supported
                      ? colors.successSoft
                      : colors.dangerSoft,
                },
              ]}
            >
              <Radio
                size={18}
                color={
                  ir.loading
                    ? colors.info
                    : ir.supported
                      ? colors.success
                      : colors.danger
                }
                strokeWidth={2}
              />
              <View style={styles.flex}>
                <Text
                  variant="bodyStrong"
                  color={
                    ir.loading
                      ? colors.info
                      : ir.supported
                        ? colors.success
                        : colors.danger
                  }
                >
                  {ir.loading
                    ? "Consultando emisor IR…"
                    : ir.supported
                      ? "Emisor IR detectado"
                      : "Sin emisor IR"}
                </Text>
                <Text variant="caption" tone="muted">
                  {ir.reason}
                </Text>
                {ir.supported && ir.frequencies.length > 0 ? (
                  <Text variant="caption" tone="faint">
                    Frecuencias:{" "}
                    {ir.frequencies
                      .map(
                        (range) =>
                          `${Math.round(range.min / 1000)}–${Math.round(
                            range.max / 1000,
                          )} kHz`,
                      )
                      .join(", ")}
                  </Text>
                ) : null}
              </View>
            </View>

            {ir.supported ? (
              <Button
                label={`Probar power ${brandLabel(irBrand)}`}
                variant="ghost"
                icon={<Radio size={16} color={colors.text} strokeWidth={2} />}
                onPress={async () => {
                  const result = await testIrEmitter(irBrand, ir.frequencies);
                  notify(
                    result.ok
                      ? `${result.label ?? "IR"} enviado. Apunta al equipo; el LED es invisible.`
                      : (result.error ?? "El hardware no aceptó el pulso IR."),
                    result.ok ? "success" : "error",
                  );
                }}
              />
            ) : null}

            <Field label="Marca del equipo">
              <View style={styles.chips}>
                {IR_BRANDS.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    active={irBrand === item.id}
                    onPress={() => setIrBrand(item.id)}
                  />
                ))}
              </View>
            </Field>

            <Field label="Nombre del control">
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={`TV ${brandLabel(irBrand)}`}
                placeholderTextColor={colors.textFaint}
                style={styles.input}
                selectionColor={colors.accent}
              />
            </Field>
            <Field label="Cuarto">
              <View style={styles.chips}>
                {ROOMS.map((item) => (
                  <Chip
                    key={item}
                    label={item}
                    active={room === item}
                    onPress={() => setRoom(item)}
                  />
                ))}
              </View>
            </Field>

            <Button label="Añadir control IR" onPress={addIrRemote} />
            <Text variant="caption" tone="faint">
              Usamos el código NEC de la marca seleccionada. Si el equipo no
              responde, prueba otra marca. El LED IR es invisible.
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text variant="label" tone="faint">
        {label}
      </Text>
      {children}
    </View>
  );
}

function DiagRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.diagRow}>
      <Text variant="caption" tone="faint">
        {label}
      </Text>
      <Text variant="caption" style={styles.diagValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function ResultRow({
  device,
  added,
  onAdd,
}: {
  device: DiscoveredDevice;
  added: boolean;
  onAdd: () => void;
}) {
  return (
    <View style={styles.result}>
      <IconBadge kind={device.kind} size={40} active />
      <View style={styles.resultText}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {device.name}
        </Text>
        <Text variant="caption" tone="faint" numberOfLines={1}>
          {device.host} · {device.meta?.protocolLabel ?? device.protocol}
          {device.meta?.rssi ? ` · ${device.meta.rssi} dBm` : ""}
        </Text>
      </View>
      <Pressable
        onPress={onAdd}
        disabled={added}
        style={[styles.addPill, added && styles.addPillDone]}
        accessibilityRole="button"
        accessibilityLabel={`Añadir ${device.name}`}
      >
        {added ? (
          <>
            <CheckCircle2 size={14} color={colors.success} strokeWidth={2.3} />
            <Text variant="caption" tone="success">
              Añadido
            </Text>
          </>
        ) : (
          <>
            <Plus size={14} color={colors.accentInk} strokeWidth={2.4} />
            <Text variant="caption" color={colors.accentInk}>
              Añadir
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: space.lg,
    gap: space.md,
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  content: {
    paddingHorizontal: 20,
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 3,
    marginBottom: space.xl,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 38,
    borderRadius: radius.sm,
  },
  tabActive: {
    backgroundColor: colors.accent,
  },
  scannerCard: {
    alignItems: "center",
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xl,
  },
  diagCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    marginBottom: space.lg,
    gap: 6,
  },
  diagHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  diagPill: {
    backgroundColor: colors.whiteSoft,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  diagRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
  },
  diagValue: {
    flex: 1,
    textAlign: "right",
    color: colors.textMuted,
    fontVariant: ["tabular-nums"],
  },
  scanCta: {
    marginTop: space.sm,
    alignSelf: "stretch",
  },
  errorBox: {
    marginTop: space.lg,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(255,122,107,0.25)",
    padding: space.md,
  },
  results: {
    marginTop: space.xl,
    gap: space.sm,
  },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
  },
  resultText: {
    flex: 1,
    gap: 2,
  },
  addPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    height: 32,
  },
  addPillDone: {
    backgroundColor: colors.successSoft,
  },
  form: {
    gap: space.lg,
  },
  field: {
    gap: space.sm,
  },
  input: {
    height: 50,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    color: colors.text,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  flex: { flex: 1 },
  irBanner: {
    flexDirection: "row",
    gap: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: space.lg,
  },
});
