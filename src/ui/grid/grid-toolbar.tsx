import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { LOCKED_TEXT } from "@/ui/theme/grid-colors";
import { UnlockControl } from "./unlock-control";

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
  const greyed = isLocked || disabled === true;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: greyed }}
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

/** The place right after «Deshacer»: «Bloquear», or the unlock control while locked (RF-102, RF-106). */
function LockSlot(props: GridButtonsProps): ReactElement {
  const { t } = useTranslation();
  const inHeader = props.inHeader === true;
  const minWidth = inHeader ? LOCK_SLOT_MIN_WIDTH_HEADER : LOCK_SLOT_MIN_WIDTH;
  return (
    <View style={{ minWidth }}>
      {props.locked === true ? (
        <UnlockControl
          onUnlock={() => props.onUnlock?.()}
          inHeader={inHeader}
        />
      ) : (
        <ToolbarButton
          label={t("grid.lock")}
          onPress={() => props.onLock?.()}
          inHeader={inHeader}
        />
      )}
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
});
