import { Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Briefcase, Clapperboard, MoonStar, Play, Sunrise } from "lucide-react-native";
import { Text } from "./ui/Text";
import { Scene } from "@/domain/types";
import { colors, radius, space } from "@/theme";

const sceneIcons = {
  movie: Clapperboard,
  sun: Sunrise,
  briefcase: Briefcase,
  moon: MoonStar,
} as const;

type Props = {
  scene: Scene;
  onPress: () => void;
  variant?: "compact" | "wide";
  active?: boolean;
};

export function SceneCard({ scene, onPress, variant = "compact", active }: Props) {
  const Icon = sceneIcons[scene.icon] ?? Clapperboard;
  const compact = variant === "compact";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        compact ? styles.compactWrap : styles.wideWrap,
        pressed && { opacity: 0.86 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Activar escena ${scene.name}`}
    >
      <LinearGradient
        colors={[`${scene.tint}26`, colors.surface]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, compact ? styles.compact : styles.wide]}
      >
        <View style={styles.top}>
          <View
            style={[
              styles.icon,
              { backgroundColor: `${scene.tint}1F`, borderColor: `${scene.tint}44` },
            ]}
          >
            <Icon size={19} color={scene.tint} strokeWidth={2} />
          </View>
          {active ? (
            <View style={styles.activePill}>
              <Text variant="label" color={colors.accentInk} style={styles.activeText}>
                Activa
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Text variant={compact ? "h3" : "h2"} numberOfLines={2}>
            {scene.name}
          </Text>
          <Text variant="caption" tone="faint" numberOfLines={compact ? 2 : 1}>
            {scene.description}
          </Text>
        </View>

        <View style={styles.footer}>
          <Text variant="caption" tone="faint">
            {scene.actions.length} dispositivos
          </Text>
          {!compact ? (
            <View style={[styles.play, { backgroundColor: scene.tint }]}>
              <Play size={15} color="#0A0B0E" fill="#0A0B0E" strokeWidth={1} />
            </View>
          ) : null}
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  compactWrap: {
    width: 178,
  },
  wideWrap: {
    width: "100%",
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    justifyContent: "space-between",
  },
  compact: {
    height: 164,
  },
  wide: {
    minHeight: 152,
    padding: space.xl,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  body: {
    gap: 3,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  play: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  activePill: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  activeText: {
    fontSize: 9,
  },
});
