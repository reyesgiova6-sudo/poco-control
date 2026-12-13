import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  AlertTriangle,
  BatteryMedium,
  Radar,
  Sparkles,
  Wifi,
  Zap,
} from "lucide-react-native";
import { usePhoneBattery, usePhoneNetwork } from "@/hooks/usePhoneStatus";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { SectionHeader } from "@/components/ui/Card";
import { DeviceCard } from "@/components/DeviceCard";
import { SceneCard } from "@/components/SceneCard";
import { EmptyState } from "@/components/EmptyState";
import { useAppStore } from "@/store/useAppStore";
import { colors, radius, shadows, space } from "@/theme";
import {
  greetingForHour,
  initials,
  timeAgo,
  todayLabel,
} from "@/lib/utils";

export default function HomeScreen() {
  const router = useRouter();
  const allDevices = useAppStore((state) => state.devices);
  const scenes = useAppStore((state) => state.scenes);
  const activity = useAppStore((state) => state.activity);
  const settings = useAppStore((state) => state.settings);
  const lastSceneId = useAppStore((state) => state.lastSceneId);
  const runScene = useAppStore((state) => state.runScene);
  const battery = usePhoneBattery();
  const network = usePhoneNetwork();

  const devices = useMemo(
    () => (settings.demoMode ? allDevices : allDevices.filter((item) => !item.demo)),
    [allDevices, settings.demoMode],
  );

  const online = devices.filter((device) => device.online).length;
  const active = devices.filter((device) => device.power && device.online).length;
  const favorites = devices.filter((device) => device.favorite).slice(0, 4);
  const batteryLabel = battery >= 0 ? `${Math.round(battery * 100)}%` : "--";
  const wifiLabel = network.ip
    ? "Wi-Fi"
    : network.connected
      ? "Red"
      : "Sin red";

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text variant="label" tone="faint">
            {todayLabel()}
          </Text>
          <Text variant="h1" style={styles.greeting}>
            {greetingForHour()}, {settings.userName.split(" ")[0]}
          </Text>
        </View>
        <Pressable
          onPress={() => router.push("/settings")}
          accessibilityRole="button"
          accessibilityLabel="Abrir ajustes de perfil"
        >
          <LinearGradient
            colors={[colors.accent, "#FFB300"]}
            style={styles.avatar}
          >
            <Text variant="h3" color={colors.accentInk}>
              {initials(settings.userName)}
            </Text>
          </LinearGradient>
        </Pressable>
      </View>

      <LinearGradient
        colors={["#1D1F12", "#111318", "#0E1014"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.glow} />
        <View style={styles.heroTop}>
          <View style={styles.heroLabel}>
            <View style={styles.liveDot} />
            <Text variant="label" tone="accent">
              Centro de control
            </Text>
          </View>
          <View style={styles.chip}>
            <Wifi size={12} color={colors.success} strokeWidth={2.4} />
            <Text variant="caption" tone="success">
              {wifiLabel}
            </Text>
          </View>
        </View>

        <Text variant="display" style={styles.heroTitle}>
          Tu casa,{"\n"}bajo control.
        </Text>
        <Text variant="caption" tone="muted">
          TV, luces, PC y audio desde tu Poco.
        </Text>

        <View style={styles.stats}>
          <Stat value={devices.length} label="Dispositivos" />
          <View style={styles.statDivider} />
          <Stat value={active} label="Activos" />
          <View style={styles.statDivider} />
          <Stat value={scenes.length} label="Escenas" />
        </View>

        <View style={styles.heroFooter}>
          <View style={styles.phoneChips}>
            <View style={styles.chip}>
              <BatteryMedium size={13} color={colors.textMuted} strokeWidth={2.2} />
              <Text variant="caption" tone="muted">
                {batteryLabel}
              </Text>
            </View>
            <View style={styles.chip}>
              <Text variant="caption" tone="faint">
                {online} en línea
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push("/add")}
            style={({ pressed }) => [styles.scanButton, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Escanear la red"
          >
            <Radar size={15} color={colors.accentInk} strokeWidth={2.4} />
            <Text variant="button" color={colors.accentInk} style={styles.scanLabel}>
              Escanear
            </Text>
          </Pressable>
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <SectionHeader
          title="Escenas rápidas"
          actionLabel="Ver todas"
          onAction={() => router.push("/scenes")}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sceneRow}
        style={styles.sceneScroll}
      >
        {scenes.map((scene) => (
          <SceneCard
            key={scene.id}
            scene={scene}
            active={lastSceneId === scene.id}
            onPress={() => runScene(scene.id)}
          />
        ))}
      </ScrollView>

      <View style={styles.section}>
        <SectionHeader
          title="Favoritos"
          actionLabel="Todos"
          onAction={() => router.push("/devices")}
        />
        {favorites.length > 0 ? (
          <View style={styles.grid}>
            {favorites.map((device) => (
              <DeviceCard key={device.id} device={device} />
            ))}
          </View>
        ) : (
          <EmptyState
            icon={<Sparkles size={22} color={colors.accent} strokeWidth={1.9} />}
            title="Aún no hay favoritos"
            description="Marca un dispositivo como favorito para tenerlo siempre a la mano."
          />
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Actividad reciente" />
        <View style={styles.activityCard}>
          {activity.slice(0, 5).map((item, index) => {
            const Icon =
              item.kind === "error"
                ? AlertTriangle
                : item.kind === "system"
                  ? Wifi
                  : Zap;
            const tint =
              item.kind === "error"
                ? colors.danger
                : item.kind === "system"
                  ? colors.info
                  : colors.accent;
            return (
              <View key={item.id}>
                {index > 0 ? <View style={styles.activityDivider} /> : null}
                <View style={styles.activityRow}>
                  <View style={[styles.activityIcon, { backgroundColor: `${tint}16` }]}>
                    <Icon size={14} color={tint} strokeWidth={2.1} />
                  </View>
                  <Text variant="caption" style={styles.activityText} numberOfLines={2}>
                    {item.text}
                  </Text>
                  <Text variant="caption" tone="faint">
                    {timeAgo(item.at)}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="h2" style={styles.statValue}>
        {value}
      </Text>
      <Text variant="label" tone="faint" style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: space.xl,
    gap: space.md,
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  greeting: {
    marginTop: 2,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.18)",
  },
  hero: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xl,
    overflow: "hidden",
    ...shadows.card,
  },
  glow: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,214,10,0.09)",
    top: -120,
    right: -70,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroTitle: {
    marginTop: space.xl,
    marginBottom: 6,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: space.xl,
    marginBottom: space.lg,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  statValue: {
    fontSize: 24,
    lineHeight: 28,
  },
  statLabel: {
    fontSize: 9,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
    marginHorizontal: space.sm,
  },
  heroFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
    paddingTop: space.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  phoneChips: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    height: 38,
  },
  scanLabel: {
    fontSize: 13,
  },
  section: {
    marginTop: space.xxl,
  },
  sceneScroll: {
    marginHorizontal: -20,
  },
  sceneRow: {
    paddingHorizontal: 20,
    gap: space.md,
    paddingBottom: 2,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.md,
  },
  activityCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingVertical: 13,
  },
  activityIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  activityText: {
    flex: 1,
  },
  activityDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 40,
  },
});
