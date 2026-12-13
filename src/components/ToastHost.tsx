import { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react-native";
import { Text } from "./ui/Text";
import { colors, radius, shadows, space } from "@/theme";
import { useAppStore } from "@/store/useAppStore";

export function ToastHost() {
  const toast = useAppStore((state) => state.toast);
  const hideToast = useAppStore((state) => state.hideToast);
  const insets = useSafeAreaInsets();
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!toast) return;
    enter.setValue(0);
    Animated.spring(enter, {
      toValue: 1,
      useNativeDriver: true,
      friction: 9,
      tension: 120,
    }).start();
  }, [enter, toast]);

  if (!toast) return null;

  const Icon =
    toast.tone === "success"
      ? CheckCircle2
      : toast.tone === "error"
        ? AlertCircle
        : Info;
  const tint =
    toast.tone === "success"
      ? colors.success
      : toast.tone === "error"
        ? colors.danger
        : colors.info;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          top: insets.top + 8,
          opacity: enter,
          transform: [
            {
              translateY: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <Pressable onPress={hideToast} style={styles.toast} accessibilityRole="alert">
        <View style={[styles.iconWrap, { backgroundColor: `${tint}1F` }]}>
          <Icon size={17} color={tint} strokeWidth={2.2} />
        </View>
        <Text variant="bodyStrong" style={styles.text} numberOfLines={3}>
          {toast.text}
        </Text>
        <X size={15} color={colors.textFaint} strokeWidth={2.2} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 20,
    right: 20,
    zIndex: 100,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    backgroundColor: "#1A1E26",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...shadows.card,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
  },
});
