import { useRouter } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronRight } from "lucide-react-native";
import { Text } from "./ui/Text";
import { Toggle } from "./ui/Controls";
import { DeviceIcon, IconBadge, OnlineDot } from "./ui/Badges";
import { Device } from "@/domain/types";
import { colors, kindTints, radius, space } from "@/theme";
import { useAppStore } from "@/store/useAppStore";

const protocolNames: Record<string, string> = {
  roku: "Roku",
  chromecast: "Chromecast",
  androidtv: "Android TV",
  hue: "Hue",
  wol: "WOL",
  ble: "Bluetooth",
  ir: "IR",
  samsung: "Samsung",
  lg: "LG",
  sonos: "Sonos",
  homeassistant: "Home Assistant",
  demo: "Virtual",
};

export function DeviceCard({ device }: { device: Device }) {
  const router = useRouter();
  const togglePower = useAppStore((state) => state.togglePower);
  const tint = kindTints[device.kind] ?? kindTints.other;
  const canPower = device.capabilities.includes("power") && device.kind !== "ir";

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/device/[id]", params: { id: device.id } })
      }
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.86 }]}
      accessibilityRole="button"
      accessibilityLabel={`${device.name}, ${device.room}`}
    >
      <LinearGradient
        colors={
          device.power
            ? [`${tint.color}1F`, colors.surface]
            : [colors.surfaceHigh, colors.surface]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.topRow}>
          <IconBadge kind={device.kind} active={device.power} />
          <OnlineDot online={device.online} />
        </View>

        <View>
          <Text variant="h3" numberOfLines={1}>
            {device.name}
          </Text>
          <Text variant="caption" tone="faint" numberOfLines={1} style={styles.room}>
            {device.room} · {protocolNames[device.protocol] ?? device.protocol}
          </Text>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.state}>
            <View
              style={[
                styles.stateDot,
                {
                  backgroundColor: device.power
                    ? tint.color
                    : colors.textFaint,
                },
              ]}
            />
            <Text variant="caption" tone={device.power ? "default" : "faint"}>
              {device.power
                ? device.kind === "light"
                  ? `${Math.round(device.brightness ?? 0)}%`
                  : "Encendido"
                : "Apagado"}
            </Text>
          </View>
          {canPower ? (
            <Toggle
              value={device.power}
              onChange={() => togglePower(device.id)}
              disabled={!device.online}
              label={device.power ? `Apagar ${device.name}` : `Encender ${device.name}`}
            />
          ) : (
            <ChevronRight size={18} color={colors.textFaint} strokeWidth={2} />
          )}
        </View>
      </LinearGradient>
    </Pressable>
  );
}

export function DeviceRow({ device }: { device: Device }) {
  const router = useRouter();
  const togglePower = useAppStore((state) => state.togglePower);
  const canPower = device.capabilities.includes("power") && device.kind !== "ir";

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/device/[id]", params: { id: device.id } })
      }
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
    >
      <View style={styles.rowIcon}>
        <DeviceIcon
          kind={device.kind}
          size={20}
          color={device.power ? kindTints[device.kind]?.color : colors.textFaint}
        />
      </View>
      <View style={styles.rowBody}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {device.name}
        </Text>
        <Text variant="caption" tone="faint" numberOfLines={1}>
          {device.room} · {protocolNames[device.protocol] ?? device.protocol}
          {device.online ? "" : " · sin conexión"}
        </Text>
      </View>
      {canPower ? (
        <Toggle
          value={device.power}
          onChange={() => togglePower(device.id)}
          disabled={!device.online}
          label={device.power ? `Apagar ${device.name}` : `Encender ${device.name}`}
        />
      ) : (
        <ChevronRight size={18} color={colors.textFaint} strokeWidth={2} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexBasis: "48%",
    flexGrow: 1,
  },
  card: {
    minHeight: 178,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    justifyContent: "space-between",
    gap: space.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  room: {
    marginTop: 3,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  state: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stateDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: 13,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surfaceInset,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
});


