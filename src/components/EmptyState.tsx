import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "./ui/Text";
import { colors, radius, space } from "@/theme";

type Props = {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ icon, title, description, action }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.icon}>{icon}</View>
      <Text variant="h3" center>
        {title}
      </Text>
      <Text variant="caption" tone="faint" center style={styles.description}>
        {description}
      </Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    paddingVertical: space.xxxl,
    paddingHorizontal: space.xl,
    gap: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.whiteSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: space.sm,
  },
  description: {
    maxWidth: 260,
  },
  action: {
    marginTop: space.md,
  },
});
