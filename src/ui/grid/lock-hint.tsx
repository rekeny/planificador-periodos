import type { ReactElement } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, StyleSheet, Text, View } from "react-native";

import { HINT_BACKGROUND, HINT_TEXT } from "@/ui/theme/grid-colors";

const SHOWN_MS = 3000; // how long the hint stays after the last blocked press (RF-105)

export interface LockHintState {
  readonly visible: boolean;
  readonly show: () => void;
  readonly hide: () => void;
}

/** The hint on how to unlock: shown and read aloud by `show`, gone 3 seconds after the last one. */
export function useLockHint(): LockHintState {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback((): void => {
    if (timer.current === null) return;
    clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const hide = useCallback((): void => {
    clear();
    setVisible(false);
  }, [clear]);
  const show = useCallback((): void => {
    clear();
    setVisible(true);
    timer.current = setTimeout(hide, SHOWN_MS);
    AccessibilityInfo.announceForAccessibility(t("grid.lockedHint"));
  }, [clear, hide, t]);
  useEffect(() => clear, [clear]);

  return { visible, show, hide };
}

/** The hint itself: a floating text at the bottom centre that lets touches through. */
export function LockHint({
  visible,
}: {
  readonly visible: boolean;
}): ReactElement | null {
  const { t } = useTranslation();
  if (!visible) return null;
  return (
    <View pointerEvents="none" style={styles.root}>
      <View style={styles.box}>
        <Text style={styles.text}>{t("grid.lockedHint")}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  box: {
    backgroundColor: HINT_BACKGROUND,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
  },
  text: { color: HINT_TEXT, fontSize: 16, textAlign: "center" },
});
