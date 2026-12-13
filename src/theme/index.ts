export const colors = {
  bg: "#08090B",
  bgElevated: "#0D0F13",
  surface: "#12151B",
  surfaceHigh: "#191D25",
  surfaceInset: "#0A0C10",
  border: "rgba(255,255,255,0.07)",
  borderStrong: "rgba(255,255,255,0.14)",
  text: "#F4F5F7",
  textMuted: "#9AA0AB",
  textFaint: "#686E79",
  accent: "#FFD60A",
  accentInk: "#1A1500",
  accentSoft: "rgba(255,214,10,0.12)",
  accentBorder: "rgba(255,214,10,0.35)",
  success: "#5BE49B",
  successSoft: "rgba(91,228,155,0.12)",
  danger: "#FF7A6B",
  dangerSoft: "rgba(255,122,107,0.12)",
  info: "#7DD3FC",
  infoSoft: "rgba(125,211,252,0.12)",
  violet: "#B9A6FF",
  violetSoft: "rgba(185,166,255,0.12)",
  whiteSoft: "rgba(255,255,255,0.06)",
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 40,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 32,
  pill: 999,
} as const;

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  heading: "Manrope_700Bold",
  headingExtra: "Manrope_800ExtraBold",
  display: "Manrope_600SemiBold",
} as const;

export const shadows = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  glow: {
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
} as const;

export type KindTint = {
  color: string;
  soft: string;
};

export const kindTints = {
  tv: { color: "#7DD3FC", soft: "rgba(125,211,252,0.12)" },
  pc: { color: "#B9A6FF", soft: "rgba(185,166,255,0.12)" },
  light: { color: "#FFD60A", soft: "rgba(255,214,10,0.12)" },
  speaker: { color: "#5BE49B", soft: "rgba(91,228,155,0.12)" },
  console: { color: "#FF9F7A", soft: "rgba(255,159,122,0.12)" },
  bluetooth: { color: "#7DD3FC", soft: "rgba(125,211,252,0.12)" },
  ir: { color: "#FF9F7A", soft: "rgba(255,159,122,0.12)" },
  other: { color: "#9AA0AB", soft: "rgba(154,160,171,0.12)" },
} satisfies Record<string, KindTint>;
