import { StyleSheet, View } from "react-native";
import { Lightbulb, Sparkles } from "lucide-react-native";

import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { SceneCard } from "@/components/SceneCard";
import { useAppStore } from "@/store/useAppStore";
import { colors, radius, space } from "@/theme";

export default function ScenesScreen() {
  const scenes = useAppStore((state) => state.scenes);
  const lastSceneId = useAppStore((state) => state.lastSceneId);
  const runScene = useAppStore((state) => state.runScene);

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text variant="h1">Escenas</Text>
          <View style={styles.badge}>
            <Sparkles size={12} color={colors.accent} strokeWidth={2.3} />
            <Text variant="caption" color={colors.accent}>
              {scenes.length}
            </Text>
          </View>
        </View>
        <Text variant="caption" tone="faint">
          Un toque para ajustar varios dispositivos a la vez.
        </Text>
      </View>

      <View style={styles.list}>
        {scenes.map((scene) => (
          <SceneCard
            key={scene.id}
            scene={scene}
            variant="wide"
            active={lastSceneId === scene.id}
            onPress={() => runScene(scene.id)}
          />
        ))}
      </View>

      <View style={styles.tip}>
        <View style={styles.tipIcon}>
          <Lightbulb size={18} color={colors.info} strokeWidth={2} />
        </View>
        <View style={styles.tipText}>
          <Text variant="bodyStrong">Las escenas son atajos</Text>
          <Text variant="caption" tone="faint">
            Cada escena enciende, apaga y ajusta los dispositivos que definas.
            Muy pronto podrás crear las tuyas desde aquí.
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: space.xxl,
    gap: 6,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  list: {
    gap: space.md,
  },
  tip: {
    flexDirection: "row",
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    marginTop: space.xxl,
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.infoSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  tipText: {
    flex: 1,
    gap: 3,
  },
});

