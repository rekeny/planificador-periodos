import { useState } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text } from "react-native";

import { getMatchSessionStore } from "@/state/app-stores";
import { ChoiceDialog } from "./choice-dialog";
import { SaveErrorBanner } from "./save-error-banner";
import { LOCKED_TEXT } from "./theme/grid-colors";

interface ClearGridButtonProps {
  // The view's `canClearGrid`: some cell holds a mark (RF-094).
  readonly canClear: boolean;
}

/**
 * «Limpiar cuadrícula» of the match details, with its confirmation and the banner of a failed write
 * (RF-089 to RF-094). The session is read when «Limpiar» is pressed; the coach stays on the details.
 */
export function ClearGridButton({
  canClear,
}: ClearGridButtonProps): ReactElement {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  function clear(): void {
    setAsking(false);
    const result = getMatchSessionStore().getState().clearGrid();
    setFailed(result.kind === "saveFailed");
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canClear }}
        disabled={!canClear}
        onPress={() => setAsking(true)}
        style={styles.button}
      >
        <Text style={[styles.label, canClear ? null : styles.inactive]}>
          {t("grid.clear")}
        </Text>
      </Pressable>
      {failed ? <SaveErrorBanner /> : null}
      <ChoiceDialog
        mode="confirm"
        visible={asking}
        title={t("confirm.clearGrid.title")}
        message={t("confirm.clearGrid.message")}
        confirmLabel={t("confirm.clearGrid.confirm")}
        onCancel={() => setAsking(false)}
        onConfirm={clear}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: 16,
    minHeight: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#b00020",
    alignItems: "center",
    justifyContent: "center",
  },
  label: { color: "#b00020", fontSize: 16 },
  inactive: { color: LOCKED_TEXT },
});
