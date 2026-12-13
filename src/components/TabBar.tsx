import { Pressable, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { House, LayoutGrid, SlidersHorizontal, Sparkles } from "lucide-react-native";
import type { BottomTabBarProps } from "expo-router/js-tabs";import { Text } from "./ui/Text";
import { colors, radius, shadows, space } from "@/theme";

const meta: Record<
  string,
  { label: string; Icon: typeof House }
> = {
  index: { label: "Inicio", Icon: House },
  devices: { label: "Dispositivos", Icon: LayoutGrid },
  scenes: { label: "Escenas", Icon: Sparkles },
  settings: { label: "Ajustes", Icon: SlidersHorizontal },
};

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.host, { paddingBottom: Math.max(insets.bottom, 12) }]}
    >
      <BlurView intensity={28} tint="dark" style={styles.bar}>
        <View style={styles.tint} />
        {state.routes.map((route, index) => {
          const config = meta[route.name] ?? meta.index;
          const focused = state.index === index;
          const Icon = config.Icon;
          return (
            <Pressable
              key={route.key}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={config.label}
              style={styles.item}
            >
              <View style={[styles.pill, focused && styles.pillActive]}>
                <Icon
                  size={19}
                  color={focused ? colors.accent : colors.textFaint}
                  strokeWidth={focused ? 2.4 : 2}
                />
                <Text
                  style={[
                    styles.label,
                    { color: focused ? colors.accent : colors.textFaint },
                  ]}
                >
                  {config.label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    backgroundColor: "transparent",
  },
  bar: {
    flexDirection: "row",
    height: 66,
    borderRadius: radius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 5,
    ...shadows.card,
  },
  tint: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(11,13,17,0.82)",
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    minWidth: 64,
  },
  pillActive: {
    backgroundColor: colors.accentSoft,
  },
  label: {
    fontFamily: "Inter_500Medium",
    fontSize: 9.5,
    letterSpacing: 0.1,
  },
});
