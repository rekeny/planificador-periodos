import type { ReactElement } from "react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { GRID_TEXT, LOCKED_TEXT } from "@/ui/theme/grid-colors";
import { UnlockTrack, useHold } from "./unlock-control";

/** One width for «Bloquear» and «Desbloquear», wide enough for the longer one, so locking moves nothing (P-13). */
export const LOCK_SLOT_MIN_WIDTH = 128;
/** The same place in the header, where the side padding is 8 instead of 12. */
export const LOCK_SLOT_MIN_WIDTH_HEADER = 112;

export interface GridButtonsProps {
  readonly canUndo: boolean;
  readonly canRemoveOvertime: boolean;
  readonly onUndo: () => void;
  readonly onAddOvertime: () => void;
  readonly onRemoveOvertime: () => void;
  readonly locked?: boolean;
  readonly onLock?: () => void;
  readonly onUnlock?: () => void;
  readonly onLockedPress?: () => void;
  // The native header is tighter than the toolbar under the grid (RF-112).
  readonly inHeader?: boolean;
}

interface ButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly inHeader?: boolean;
  // Blocked: greyed but pressable, so a press reaches `onLockedPress` only (RF-103, P-05).
  readonly locked?: boolean;
  readonly onLockedPress?: () => void;
}

function ToolbarButton({
  label,
  onPress,
  disabled,
  inHeader,
  locked,
  onLockedPress,
}: ButtonProps): ReactElement {
  const isLocked = locked === true;
  // Locked it is greyed but carries no native disabled state: on Android that state
  // makes the view untouchable and the press would never reach `onLockedPress` (F-M-03).
  const greyed = isLocked || disabled === true;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled === true && !isLocked }}
      disabled={isLocked ? undefined : disabled}
      onPress={isLocked ? () => onLockedPress?.() : onPress}
      style={[styles.button, inHeader === true && styles.headerButton]}
    >
      <Text
        numberOfLines={inHeader === true ? 1 : 2}
        style={[styles.text, greyed && styles.disabled]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * The place right after «Deshacer»: «Bloquear», or the unlock control while locked (RF-102, RF-106).
 * One `Pressable` serves both states and only its props change: if the control under the finger
 * were unmounted at the unlock, React Native would swallow the next tap (F-M-01).
 */
function LockSlot(props: GridButtonsProps): ReactElement {
  const { t } = useTranslation();
  const locked = props.locked === true;
  const inHeader = props.inHeader === true;
  const minWidth = inHeader ? LOCK_SLOT_MIN_WIDTH_HEADER : LOCK_SLOT_MIN_WIDTH;
  const hold = useHold(() => props.onUnlock?.());
  // A touch that began locked ends on «Bloquear» after the unlock: its release must not lock.
  const startedLocked = useRef(false);
  return (
    <View style={{ minWidth }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(locked ? "grid.unlock" : "grid.lock")}
        accessibilityHint={locked ? t("grid.unlockHint") : undefined}
        accessibilityActions={
          locked ? [{ name: "unlock", label: t("grid.unlock") }] : undefined
        }
        accessibilityState={{ disabled: false }}
        onAccessibilityAction={(event) => {
          if (locked && event.nativeEvent.actionName === "unlock") {
            hold.unlockNow();
          }
        }}
        onPressIn={() => {
          startedLocked.current = locked;
          if (locked) hold.onPressIn();
        }}
        onPressOut={hold.onPressOut}
        onPress={() => {
          if (locked) return;
          if (startedLocked.current) {
            startedLocked.current = false;
            return;
          }
          props.onLock?.();
        }}
        style={[styles.button, inHeader && styles.headerButton]}
      >
        <Text
          numberOfLines={inHeader ? 1 : 2}
          style={[styles.text, locked && styles.lockedLabel]}
        >
          {t(locked ? "grid.unlock" : "grid.lock")}
        </Text>
        {locked ? <UnlockTrack progress={hold.progress} /> : null}
      </Pressable>
    </View>
  );
}

/** The grid buttons; the screen puts them in the header or under the grid (RF-055, RF-058, RF-059, RF-102). */
export function GridButtons(props: GridButtonsProps): ReactElement {
  const { t } = useTranslation();
  const inHeader = props.inHeader === true;
  return (
    <View style={[styles.row, inHeader && styles.headerRow]}>
      <ToolbarButton
        label={t("grid.undo")}
        onPress={props.onUndo}
        disabled={!props.canUndo}
        locked={props.locked}
        onLockedPress={props.onLockedPress}
        inHeader={inHeader}
      />
      <LockSlot {...props} />
      <ToolbarButton
        label={t("grid.addOvertime")}
        onPress={props.onAddOvertime}
        locked={props.locked}
        onLockedPress={props.onLockedPress}
        inHeader={inHeader}
      />
      {props.canRemoveOvertime ? (
        <ToolbarButton
          label={t("grid.removeOvertime")}
          onPress={props.onRemoveOvertime}
          locked={props.locked}
          onLockedPress={props.onLockedPress}
          inHeader={inHeader}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Wraps onto a second line: three buttons with an overtime were wider than a 375 pt phone.
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  button: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  headerRow: { gap: 4 },
  headerButton: { paddingHorizontal: 8 },
  text: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1d4ed8",
    textAlign: "center",
  },
  disabled: { color: LOCKED_TEXT },
  lockedLabel: { color: GRID_TEXT },
});
