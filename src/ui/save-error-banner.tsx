import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text } from "react-native";

// Always in normal flow, so nothing under it is covered and the buttons stay tappable (RF-085).
export function SaveErrorBanner({
  message = "error.saveFailed",
}: {
  /** A failed import can also be a failed read, with its own text (R1 of spec 003). */
  readonly message?: "error.saveFailed" | "db.openFailed";
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Text accessibilityRole="alert" style={styles.banner}>
      {t(message)}
    </Text>
  );
}

const styles = StyleSheet.create({
  banner: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#b00020",
    color: "#ffffff",
    fontSize: 16,
  },
});
