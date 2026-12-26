import { useCallback, useEffect, useRef } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useFocusEffect, useRouter } from "expo-router";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useStore } from "zustand";

import { getSquadStore } from "@/state/app-stores";
import type { ImportFailure } from "@/state/squad-team-import";
import type { SquadStore } from "@/state/squad-store";
import { SaveErrorBanner } from "@/ui/save-error-banner";

// «Importar equipo» and what the list keeps about it. Called by the screen and not by the buttons:
// those are drawn again from scratch when the first team arrives.
function useTeamImportEntry(store: SquadStore): () => void {
  const router = useRouter();
  // A double tap must open one import screen, so one camera: lifted when the list is focused again.
  const opening = useRef(false);
  useFocusEffect(
    useCallback(() => {
      opening.current = false;
      // The message of a failed import stays until the coach leaves the list, with no timer (R2).
      return () => store.getState().clearImportFailure();
    }, [store]),
  );
  return () => {
    if (opening.current) return;
    opening.current = true;
    router.push("/teams/import");
  };
}

interface ListActionsProps {
  readonly failure: ImportFailure | null;
  readonly onImport: () => void;
}

function ListActions({ failure, onImport }: ListActionsProps): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View>
      {failure !== null ? (
        <View style={styles.failure}>
          <SaveErrorBanner
            message={
              failure === "readFailed" ? "db.openFailed" : "error.saveFailed"
            }
          />
        </View>
      ) : null}
      <View style={styles.teamActions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/teams/new")}
          style={[styles.action, styles.primary]}
        >
          <Text numberOfLines={1} style={styles.primaryText}>
            {t("teams.new")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onImport}
          style={[styles.action, styles.secondary]}
        >
          <Text numberOfLines={1} style={styles.secondaryText}>
            {t("teams.import")}
          </Text>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/matches")}
        style={styles.allMatches}
      >
        <Text style={styles.primaryText}>{t("matches.allTitle")}</Text>
      </Pressable>
    </View>
  );
}

export default function TeamListScreen(): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  // Asked at render time: the store needs the database, which is open only after start-up.
  const store = getSquadStore();
  const teams = useStore(store, (state) => state.teams);
  const failure = useStore(store, (state) => state.importFailure);
  const openImport = useTeamImportEntry(store);

  useEffect(() => {
    store.getState().loadTeams();
  }, [store]);

  const actions = <ListActions failure={failure} onImport={openImport} />;

  if (teams.length === 0) {
    return (
      <View style={styles.screen}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{t("teams.empty")}</Text>
        </View>
        {actions}
      </View>
    );
  }

  return (
    <FlatList
      data={teams}
      ListFooterComponent={actions}
      keyExtractor={(team) => String(team.id)}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/teams/${item.id}`)}
          style={styles.row}
        >
          <Text numberOfLines={1} style={styles.name}>
            {item.name}
          </Text>
          {item.category !== null && item.category !== "" ? (
            <Text numberOfLines={1} style={styles.category}>
              {item.category}
            </Text>
          ) : null}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  failure: { marginHorizontal: 16, marginTop: 16 },
  teamActions: { flexDirection: "row", gap: 8, margin: 16 },
  action: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#1d4ed8",
  },
  primary: { backgroundColor: "#1d4ed8" },
  secondary: { backgroundColor: "transparent" },
  allMatches: {
    marginHorizontal: 16,
    marginBottom: 16,
    alignItems: "center",
    padding: 14,
    borderRadius: 8,
    backgroundColor: "#475569",
  },
  primaryText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  secondaryText: { color: "#1d4ed8", fontSize: 16, fontWeight: "600" },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  emptyText: { fontSize: 16, textAlign: "center" },
  row: { paddingHorizontal: 16, paddingVertical: 12 },
  name: { fontSize: 18, fontWeight: "600" },
  category: { fontSize: 14, opacity: 0.7 },
});
