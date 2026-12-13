import { ReactNode, useEffect, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Text } from "./Text";
import { colors, radius, shadows, space } from "@/theme";
import { clamp } from "@/lib/utils";

type ToggleProps = {
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  label?: string;
};

export function Toggle({ value, onChange, disabled, label }: ToggleProps) {
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    Animated.spring(progress, {
      toValue: value ? 1 : 0,
      useNativeDriver: false,
      friction: 8,
      tension: 140,
    }).start();
  }, [progress, value]);

  const trackColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["#2B313B", colors.accent],
  });
  const thumbColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["#8B919C", "#15150B"],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 21],
  });

  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        if (Platform.OS !== "web") {
          Haptics.selectionAsync().catch(() => {});
        }
        onChange(!value);
      }}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={label}
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      <Animated.View style={[styles.track, { backgroundColor: trackColor }]}>
        <Animated.View
          style={[
            styles.thumb,
            { backgroundColor: thumbColor, transform: [{ translateX }] },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

type SliderProps = {
  value: number;
  onChange: (value: number) => void;
  onComplete?: (value: number) => void;
  tint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function Slider({
  value,
  onChange,
  onComplete,
  tint = colors.accent,
  disabled,
  style,
  accessibilityLabel,
}: SliderProps) {
  const [width, setWidth] = useState(1);
  const display = clamp(value, 0, 100);

  const updateFromX = (x: number) => {
    if (disabled) return;
    const next = clamp(((x - 9) / width) * 100, 0, 100);
    onChange(Math.round(next));
  };

  return (
    <View
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderGrant={(event) => updateFromX(event.nativeEvent.locationX)}
      onResponderMove={(event) => updateFromX(event.nativeEvent.locationX)}
      onResponderRelease={() => onComplete?.(Math.round(value))}
      onResponderTerminate={() => onComplete?.(Math.round(value))}
      onLayout={(event) => {
        setWidth(Math.max(1, event.nativeEvent.layout.width - 18));
      }}
      style={[styles.sliderHit, style, disabled && { opacity: 0.45 }]}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(display) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => {
        if (disabled) return;
        const delta = event.nativeEvent.actionName === "increment" ? 5 : -5;
        const next = clamp(display + delta, 0, 100);
        onChange(next);
        onComplete?.(next);
      }}
    >
      <View style={styles.sliderTrack}>
        <View
          style={[
            styles.sliderFill,
            { width: `${display}%`, backgroundColor: tint },
          ]}
        />
        <View
          style={[
            styles.sliderThumb,
            {
              left: `${display}%`,
              borderColor: tint,
              shadowColor: tint,
            },
          ]}
        />
      </View>
    </View>
  );
}

type ChipProps = {
  label: string;
  active?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function Chip({ label, active, onPress, style }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive, style]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text variant="caption" color={active ? colors.accentInk : colors.textMuted}>
        {label}
      </Text>
    </Pressable>
  );
}

type IconButtonProps = {
  children: ReactNode;
  onPress?: () => void;
  size?: number;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  disabled?: boolean;
};

export function IconButton({
  children,
  onPress,
  size = 44,
  active,
  style,
  accessibilityLabel,
  disabled,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
        },
        active && styles.iconButtonActive,
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  variant?: "primary" | "ghost" | "danger";
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  icon,
  disabled,
  variant = "primary",
  style,
}: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        variant === "primary" && styles.buttonPrimary,
        variant === "ghost" && styles.buttonGhost,
        variant === "danger" && styles.buttonDanger,
        { opacity: disabled ? 0.4 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      {icon}
      <Text
        variant="button"
        color={
          variant === "primary"
            ? colors.accentInk
            : variant === "danger"
              ? colors.danger
              : colors.text
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function StatusDot({
  color,
  size = 7,
}: {
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }}
    />
  );
}

const styles = StyleSheet.create({
  track: {
    width: 50,
    height: 30,
    borderRadius: radius.pill,
    padding: 2,
    justifyContent: "center",
  },
  thumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  sliderHit: {
    height: 40,
    justifyContent: "center",
    paddingHorizontal: 9,
  },
  sliderTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: "#2A303A",
    justifyContent: "center",
  },
  sliderFill: {
    height: 6,
    borderRadius: radius.pill,
  },
  sliderThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    backgroundColor: "#FFFFFF",
    borderWidth: 3,
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  iconButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  iconButtonActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accentBorder,
  },
  button: {
    height: 50,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  buttonPrimary: {
    backgroundColor: colors.accent,
    ...shadows.glow,
  },
  buttonGhost: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonDanger: {
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: "rgba(255,122,107,0.3)",
  },
});
