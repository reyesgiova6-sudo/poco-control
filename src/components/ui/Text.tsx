import { StyleSheet, Text as RNText, TextProps } from "react-native";
import { colors, fonts } from "@/theme";

type Variant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "body"
  | "bodyStrong"
  | "caption"
  | "label"
  | "number"
  | "button";

type Tone = "default" | "muted" | "faint" | "accent" | "danger" | "success" | "info";

const tones: Record<Tone, string> = {
  default: colors.text,
  muted: colors.textMuted,
  faint: colors.textFaint,
  accent: colors.accent,
  danger: colors.danger,
  success: colors.success,
  info: colors.info,
};

type Props = TextProps & {
  variant?: Variant;
  tone?: Tone;
  color?: string;
  center?: boolean;
};

export function Text({
  variant = "body",
  tone = "default",
  color,
  center,
  style,
  ...rest
}: Props) {
  return (
    <RNText
      {...rest}
      style={[
        styles[variant],
        { color: color ?? tones[tone] },
        center && styles.center,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  display: {
    fontFamily: fonts.headingExtra,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.9,
  },
  h1: {
    fontFamily: fonts.heading,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.6,
  },
  h2: {
    fontFamily: fonts.heading,
    fontSize: 21,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  h3: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 14.5,
    lineHeight: 22,
  },
  bodyStrong: {
    fontFamily: fonts.medium,
    fontSize: 14.5,
    lineHeight: 21,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 10.5,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  number: {
    fontFamily: fonts.headingExtra,
    fontSize: 30,
    lineHeight: 36,
    fontVariant: ["tabular-nums"],
  },
  button: {
    fontFamily: fonts.semibold,
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: 0.1,
  },
  center: { textAlign: "center" },
});
