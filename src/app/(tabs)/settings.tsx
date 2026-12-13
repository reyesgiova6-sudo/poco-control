import { ReactNode } from "react";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";
import * as Device from "expo-device";
import Constants from "expo-constants";
import {
  Bluetooth,
  ChevronRight,
  GitBranch,
  Radio,
  RotateCcw,
  Smartphone,
  Sparkles,
  Vibrate,
  Wifi,
} from "lucide-react-native";

import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { Toggle } from "@/components/ui/Controls";
import { useAppStore } from "@/store/useAppStore";
import { usePhoneBattery, usePhoneNetwork } from "@/hooks/usePhoneStatus";
import { useIrSupport } from "@/hooks/useIrSupport";
import { colors, radius, space } from "@/theme";
import { initials } from "@/lib/utils";

const GITHUB_URL = "https://github.com/reyesgiova6-sudo/poco-control";

export default function SettingsScreen() {
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const resetDemo = useAppStore((state) => state.resetDemo);
  const notify = useAppStore((state) => state.notify);
  const devices = useAppStore((state) => state.devices);
  const battery = usePhoneBattery();
  const { ip } = usePhoneNetwork();
  const ir = useIrSupport();

  const batteryLabel = battery >= 0 ? `${Math.round(battery * 100)}%` : "--";
  const version = Constants.expoConfig?.version ?? "0.1.0";
  const model = Device.modelName ?? "Poco";
  const os = `${Device.osName ?? "Android"} ${Device.osVersion ?? ""}`.trim();

  const confirmReset = () => {
    Alert.alert(
      "Restaurar demo",
      "Se reemplazarán tus dispositivos y escenas actuales por los de ejemplo.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Restaurar",
          style: "destructive",
          onPress: () => {
            resetDemo();
            notify("Datos demo restaurados", "success");
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <Text variant="h1" style={styles.title}>
        Ajustes
      </Text>

      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text variant="h3" color={colors.accentInk}>
            {initials(settings.userName)}
          </Text>
        </View>
        <View style={styles.profileText}>
          <Text variant="h3">{settings.userName}</Text>
          <Text variant="caption" tone="faint">
            @reyesgiova6-sudo · {devices.length} dispositivos
          </Text>
        </View>
        <View style={styles.proBadge}>
          <Text variant="label" color={colors.accent} style={styles.proText}>
            v{version}
          </Text>
        </View>
      </View>

      <Text variant="label" tone="faint" style={styles.sectionLabel}>
        Tu Poco
      </Text>
      <View style={styles.group}>
        <SettingRow
          icon={<Smartphone size={17} color={colors.info} strokeWidth={2} />}
          title={model}
          subtitle={os}
          right={
            <Text variant="caption" tone="muted">
              {batteryLabel}
            </Text>
          }
        />
        <SettingRow
          icon={<Wifi size={17} color={colors.success} strokeWidth={2} />}
          title="Red local"
          subtitle={ip ?? "Sin Wi-Fi"}
          right={<View style={styles.onlineDot} />}
        />
      </View>

      <Text variant="label" tone="faint" style={styles.sectionLabel}>
        Preferencias
      </Text>
      <View style={styles.group}>
        <SettingRow
          icon={<Vibrate size={17} color={colors.accent} strokeWidth={2} />}
          title="Respuesta háptica"
          subtitle="Vibración al accionar controles"
          right={
            <Toggle
              value={settings.haptics}
              onChange={(value) => updateSettings({ haptics: value })}
              label="Respuesta háptica"
            />
          }
        />
        <SettingRow
          icon={<Sparkles size={17} color={colors.violet} strokeWidth={2} />}
          title="Modo demostración"
          subtitle="Muestra dispositivos de ejemplo"
          right={
            <Toggle
              value={settings.demoMode}
              onChange={(value) => updateSettings({ demoMode: value })}
              label="Modo demostración"
            />
          }
        />
      </View>

      <Text variant="label" tone="faint" style={styles.sectionLabel}>
        Conectividad
      </Text>
      <View style={styles.group}>
        <SettingRow
          icon={<Wifi size={17} color={colors.info} strokeWidth={2} />}
          title="Descubrimiento local"
          subtitle="HTTP en tu red Wi-Fi"
          right={<Text variant="caption" tone="muted">Activo</Text>}
        />
        <SettingRow
          icon={<Bluetooth size={17} color={colors.info} strokeWidth={2} />}
          title="Bluetooth LE"
          subtitle="Escaneo con development build"
          right={<Text variant="caption" tone="faint">Dev build</Text>}
        />
        <SettingRow
          icon={<Radio size={17} color={colors.danger} strokeWidth={2} />}
          title="Infrarrojo"
          subtitle={
            ir.loading
              ? "Consultando hardware…"
              : ir.supported
                ? "Emisor detectado por el hardware"
                : "Sin emisor IR detectado"
          }
          right={
            <Text variant="caption" tone={ir.supported ? "success" : "faint"}>
              {ir.loading ? "…" : ir.supported ? "Listo" : "No disponible"}
            </Text>
          }
        />
      </View>

      <Text variant="label" tone="faint" style={styles.sectionLabel}>
        Proyecto
      </Text>
      <View style={styles.group}>
        <Pressable
          onPress={() => Linking.openURL(GITHUB_URL).catch(() => {})}
          accessibilityRole="link"
          style={({ pressed }) => [pressed && { opacity: 0.75 }]}
        >
          <SettingRow
            icon={<GitBranch size={17} color={colors.text} strokeWidth={2} />}
            title="Código en GitHub"
            subtitle="reyesgiova6-sudo/poco-control"
            right={<ChevronRight size={15} color={colors.textFaint} />}
          />
        </Pressable>
        <Pressable onPress={confirmReset} accessibilityRole="button">
          <SettingRow
            icon={<RotateCcw size={17} color={colors.danger} strokeWidth={2} />}
            title="Restaurar datos demo"
            subtitle="Vuelve a los dispositivos de ejemplo"
            right={<ChevronRight size={15} color={colors.textFaint} />}
          />
        </Pressable>
      </View>

      <Text variant="caption" tone="faint" center style={styles.footer}>
        Poco Control {version} · Hecho con Expo y React Native
      </Text>
    </Screen>
  );
}

function SettingRow({
  icon,
  title,
  subtitle,
  right,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowText}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="faint" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    marginBottom: space.xl,
  },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  proBadge: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  proText: {
    fontSize: 9,
  },
  sectionLabel: {
    marginTop: space.xxl,
    marginBottom: space.sm,
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surfaceInset,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowText: {
    flex: 1,
    gap: 1,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  footer: {
    marginTop: space.xxl,
  },
});
