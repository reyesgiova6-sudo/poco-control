import { ReactNode } from "react";
import {
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement;
};

export function Screen({
  children,
  scroll = true,
  style,
  contentContainerStyle,
  refreshControl,
}: Props) {
  const insets = useSafeAreaInsets();

  if (!scroll) {
    return (
      <View
        style={[
          styles.root,
          { paddingTop: insets.top + 8, paddingHorizontal: 20 },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl}
        contentContainerStyle={[
          {
            paddingTop: insets.top + 10,
            paddingHorizontal: 20,
            paddingBottom: 138,
          },
          contentContainerStyle,
        ]}
        style={style}
      >
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
