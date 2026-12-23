import { useEffect } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, StyleSheet, Text } from "react-native";

import type { ImportMessage } from "@/state/team-import-store";

const KEYS = {
  notATeam: "import.notATeam",
  newerVersion: "import.newerVersion",
} as const;

/**
 * Why the code just read cannot be imported (RF-121, RF-122), over the reader, which keeps reading.
 * It takes the kind, never a text, so nothing the camera read can be shown. It has no timer: it goes
 * when the step of the import changes or the reader is left (D128).
 * A screen reader says it when it appears and when the other message replaces it (D129).
 */
export function ImportMessageBanner({
  message,
}: {
  readonly message: ImportMessage;
}): ReactElement {
  const { t } = useTranslation();
  const text = t(KEYS[message]);

  // On both platforms this one call, and no live region, which TalkBack would read a second time.
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  return <Text style={styles.message}>{text}</Text>;
}

const styles = StyleSheet.create({
  // At the bottom, as the reader's hint is at the top; high enough to clear the home indicator.
  message: {
    position: "absolute",
    bottom: 48,
    left: 16,
    right: 16,
    padding: 12,
    borderRadius: 8,
    overflow: "hidden",
    fontSize: 16,
    textAlign: "center",
    color: "#ffffff",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
});
