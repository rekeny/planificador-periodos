import type { ReactElement } from "react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  GRID_TEXT,
  UNLOCK_PROGRESS,
  UNLOCK_TRACK,
} from "@/ui/theme/grid-colors";

const MIN_HEIGHT = 44;
const BAR_HEIGHT = 4;

export interface UnlockControlProps {
  readonly onUnlock: () => void;
  // The header's buttons have 8 points of side padding, the toolbar's 12 (RF-112).
  readonly inHeader?: boolean;
}

export interface Hold {
  readonly progress: Animated.Value;
  readonly onPressIn: () => void;
  readonly onPressOut: () => void;
  readonly unlockNow: () => void;
}

/** The two-second hold: the animation, the finger state and the newest `onUnlock`. */
export function useHold(onUnlock: () => void): Hold {
  const [progress] = useState(() => new Animated.Value(0));
  const holding = useRef(false);
  const onUnlockRef = useRef(onUnlock);
  useEffect(() => {
    onUnlockRef.current = onUnlock;
  }, [onUnlock]);
  useEffect(
    () => () => {
      progress.stopAnimation();
    },
    [progress],
  );

  const onPressIn = (): void => {
    if (holding.current) return;
    holding.current = true;
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 2000, // how long the control is held before it unlocks (RF-106)
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) onUnlockRef.current();
    });
  };
  const onPressOut = (): void => {
    holding.current = false;
    progress.stopAnimation();
    progress.setValue(0);
  };
  const unlockNow = (): void => {
    progress.stopAnimation();
    onUnlockRef.current();
  };
  return { progress, onPressIn, onPressOut, unlockNow };
}

/** The bar that fills while the control is held. */
export function UnlockTrack({
  progress,
}: {
  readonly progress: Animated.Value;
}): ReactElement {
  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });
  return (
    <View testID="unlock-track" style={styles.track}>
      <Animated.View
        testID="unlock-progress"
        style={[styles.progress, { width }]}
      />
    </View>
  );
}

/**
 * The unlock control: held for two seconds, with a progress bar, it calls `onUnlock`. Letting
 * go early empties the bar. The accessible action `unlock` unlocks at once (RF-107).
 */
export function UnlockControl({
  onUnlock,
  inHeader,
}: UnlockControlProps): ReactElement {
  const { t } = useTranslation();
  const { progress, onPressIn, onPressOut, unlockNow } = useHold(onUnlock);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("grid.unlock")}
      accessibilityHint={t("grid.unlockHint")}
      accessibilityActions={[{ name: "unlock", label: t("grid.unlock") }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "unlock") unlockNow();
      }}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.button, inHeader === true && styles.headerButton]}
    >
      <Text style={styles.label}>{t("grid.unlock")}</Text>
      <UnlockTrack progress={progress} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  headerButton: { paddingHorizontal: 8 },
  label: { color: GRID_TEXT, fontWeight: "600", textAlign: "center" },
  track: { height: BAR_HEIGHT, backgroundColor: UNLOCK_TRACK },
  progress: { height: BAR_HEIGHT, backgroundColor: UNLOCK_PROGRESS },
});
