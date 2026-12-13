import { useEffect, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Radar } from "lucide-react-native";
import { colors } from "@/theme";

export function ScanRadar({ active = true, size = 156 }: { active?: boolean; size?: number }) {
  const [rings] = useState(() => [
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]);

  useEffect(() => {
    if (!active) return;
    const animations = rings.map((value, index) => {
      value.setValue(0);
      const loop = Animated.loop(
        Animated.sequence([
          Animated.delay(index * 620),
          Animated.timing(value, {
            toValue: 1,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.delay((2 - index) * 620),
        ]),
      );
      loop.start();
      return loop;
    });
    return () => animations.forEach((animation) => animation.stop());
  }, [active, rings]);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {rings.map((value, index) => (
        <Animated.View
          key={index}
          style={[
            styles.ring,
            {
              width: size * 0.62,
              height: size * 0.62,
              borderRadius: size,
              opacity: value.interpolate({
                inputRange: [0, 0.15, 1],
                outputRange: [0, 0.55, 0],
              }),
              transform: [
                {
                  scale: value.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.65, 1.62],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
      <View
        style={[
          styles.core,
          {
            width: size * 0.52,
            height: size * 0.52,
            borderRadius: size,
          },
        ]}
      >
        <Radar size={size * 0.24} color={colors.accent} strokeWidth={1.7} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  ring: {
    position: "absolute",
    borderWidth: 1,
    borderColor: "rgba(255,214,10,0.55)",
    backgroundColor: "rgba(255,214,10,0.04)",
  },
  core: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
});
