import { useRouter } from "expo-router";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { HEADER_ROW, LOCKED_TEXT } from "@/ui/theme/grid-colors";

interface ActionButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly inHeader: boolean;
  readonly locked?: boolean;
  readonly onLockedPress?: () => void;
}

/** One of the match screen's own buttons, in the native header or in the body. */
export function ActionButton({
  label,
  onPress,
  inHeader,
  locked,
  onLockedPress,
}: ActionButtonProps): ReactElement {
  const isLocked = locked === true;
  // Locked it is greyed but stays pressable and has no native disabled state, so the press reaches `onLockedPress` on Android too (RF-103, F-M-03).
  return (
    <Pressable
      accessibilityRole="button"
      onPress={isLocked ? () => onLockedPress?.() : onPress}
      style={[
        inHeader ? styles.headerAction : styles.action,
        isLocked && !inHeader && styles.lockedAction,
      ]}
    >
      <Text
        numberOfLines={inHeader ? 1 : undefined}
        style={[
          inHeader ? styles.headerActionText : styles.actionText,
          isLocked && styles.lockedText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** «Convocatoria» and «Editar» side by side above the grid, when the header has no room (RF-076). */
export function MatchBodyActions({
  id,
  locked,
  onLockedPress,
}: {
  readonly id: number;
  readonly locked?: boolean;
  readonly onLockedPress?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.row}>
      <ActionButton
        label={t("callUp.title")}
        onPress={() => router.push(`/matches/${id}/call-up`)}
        inHeader={false}
        locked={locked}
        onLockedPress={onLockedPress}
      />
      <ActionButton
        label={t("common.edit")}
        onPress={() => router.push(`/matches/${id}/edit`)}
        inHeader={false}
        locked={locked}
        onLockedPress={onLockedPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, margin: 16 },
  action: {
    flex: 1,
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
    backgroundColor: "#1d4ed8",
  },
  actionText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  lockedAction: { backgroundColor: HEADER_ROW },
  lockedText: { color: LOCKED_TEXT },
  headerAction: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  headerActionText: { color: "#1d4ed8", fontSize: 16, fontWeight: "600" },
});
