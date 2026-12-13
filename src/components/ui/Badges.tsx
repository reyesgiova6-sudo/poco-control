import {
  Bluetooth,
  Boxes,
  Gamepad2,
  Lightbulb,
  Monitor,
  Radio,
  Speaker,
  Tv,
  Wifi,
  WifiOff,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { colors, kindTints, radius } from "@/theme";
import { DeviceKind } from "@/domain/types";

type IconComponent = React.ComponentType<{
  size?: number;
  color?: string;
  strokeWidth?: number;
}>;

const icons: Record<DeviceKind, IconComponent> = {
  tv: Tv,
  pc: Monitor,
  light: Lightbulb,
  speaker: Speaker,
  console: Gamepad2,
  bluetooth: Bluetooth,
  ir: Radio,
  other: Boxes,
};

export function DeviceIcon({
  kind,
  size = 20,
  color,
}: {
  kind: DeviceKind;
  size?: number;
  color?: string;
}) {
  const Icon = icons[kind] ?? Boxes;
  return <Icon size={size} color={color ?? kindTints[kind]?.color ?? colors.textMuted} strokeWidth={1.9} />;
}

export function IconBadge({
  kind,
  size = 44,
  active = true,
  iconSize,
}: {
  kind: DeviceKind;
  size?: number;
  active?: boolean;
  iconSize?: number;
}) {
  const tint = kindTints[kind] ?? kindTints.other;
  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.34,
          backgroundColor: active ? tint.soft : colors.whiteSoft,
          borderColor: active ? `${tint.color}33` : colors.border,
        },
      ]}
    >
      <DeviceIcon
        kind={kind}
        size={iconSize ?? Math.round(size * 0.46)}
        color={active ? tint.color : colors.textFaint}
      />
    </View>
  );
}

export function OnlineDot({ online, size = 8 }: { online: boolean; size?: number }) {
  return (
    <View
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: online ? colors.success : colors.textFaint,
        },
      ]}
    />
  );
}

export function ConnectivityPill({ online }: { online: boolean }) {
  const Icon = online ? Wifi : WifiOff;
  return (
    <View style={styles.pill}>
      <Icon size={12} color={online ? colors.success : colors.textFaint} strokeWidth={2.2} />
      <Text variant="caption" color={online ? colors.success : colors.textFaint}>
        {online ? "En línea" : "Sin conexión"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  dot: {
    borderWidth: 2,
    borderColor: colors.bg,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.whiteSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: "flex-start",
  },
});
