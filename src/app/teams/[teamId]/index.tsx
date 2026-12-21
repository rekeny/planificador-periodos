import {
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useMemo, useRef } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import { useStore } from "zustand";

import { getSquadStore } from "@/state/app-stores";
import { parseTeamId } from "@/state/route-params";
import {
  buildTeamSections,
  renderTeamRow,
  TeamSectionFooter,
  TeamSectionHeader,
  teamRowKey,
} from "@/ui/team-sections";
import { NotFound } from "@/ui/not-found";
import { useOpenRouteTeam } from "@/ui/use-open-route-team";
import { useTeamMatches } from "@/ui/use-team-matches";
import { DuplicateNumberBanner } from "@/ui/warnings/duplicate-number-banner";

// Material symbol on Android, SF Symbol on iOS: one icon, no new dependency.
function EditButton({ teamId }: { teamId: number }): ReactElement | null {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Pressable
      accessibilityLabel={t("teams.edit")}
      accessibilityRole="button"
      onPress={() => router.push(`/teams/${teamId}/edit`)}
      style={styles.editIcon}
    >
      <SymbolView
        name={{ ios: "pencil", android: "edit", web: "edit" }}
        size={22}
        tintColor="#1d4ed8"
      />
    </Pressable>
  );
}

function TeamActions({ teamId }: { teamId: number }): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  // A double tap must open one share screen: the guard is lifted when this screen is focused again.
  const sharing = useRef(false);
  useFocusEffect(
    useCallback(() => {
      sharing.current = false;
    }, []),
  );
  const share = (): void => {
    if (sharing.current) return;
    sharing.current = true;
    router.push(`/teams/${teamId}/share`);
  };
  return (
    <>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/teams/${teamId}/matches/new`)}
          style={[styles.action, styles.primary]}
        >
          <Text numberOfLines={1} style={styles.primaryText}>
            {t("matches.new")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/teams/${teamId}/players/new`)}
          style={[styles.action, styles.secondary]}
        >
          <Text numberOfLines={1} style={styles.secondaryText}>
            {t("players.new")}
          </Text>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={share}
        style={[styles.action, styles.secondary, styles.share]}
      >
        <Text numberOfLines={1} style={styles.secondaryText}>
          {t("team.share")}
        </Text>
      </Pressable>
    </>
  );
}

export default function TeamScreen(): ReactElement | null {
  const router = useRouter();
  const { teamId } = useLocalSearchParams<{ teamId: string }>();
  const id = parseTeamId(teamId);
  const store = getSquadStore();
  // Opened on every focus, from the focus effect and never from a render (F-03): the screen stays
  // mounted under the match, so players created there (and their duplicate-number warning) show on
  // Back (RF-035, RF-069).
  const ready = useOpenRouteTeam(id, store, "every-focus");
  const team = useStore(store, (state) => state.team);
  const players = useStore(store, (state) => state.players);
  const duplicates = useStore(store, (state) => state.duplicateNumbers);
  const matches = useTeamMatches(id);
  const sections = useMemo(
    () => buildTeamSections(players, matches),
    [players, matches],
  );

  if (id === null) return <NotFound />;
  if (!ready) return null;
  if (team === null || team.id !== id) return <NotFound />;

  return (
    <View style={styles.screen}>
      {/* Inside the screen, not in the layout: only here is the team's name known. */}
      <Stack.Screen
        options={{
          title: team.name,
          headerRight: () => <EditButton teamId={id} />,
        }}
      />
      <TeamActions teamId={id} />
      <DuplicateNumberBanner numbers={duplicates} />
      <SectionList
        sections={sections}
        initialNumToRender={40}
        keyExtractor={teamRowKey}
        renderSectionHeader={({ section }) => (
          <TeamSectionHeader sectionKey={section.key} />
        )}
        renderSectionFooter={({ section }) => (
          <TeamSectionFooter
            sectionKey={section.key}
            empty={section.data.length === 0}
          />
        )}
        renderItem={(info) =>
          renderTeamRow(
            info,
            (matchId) => router.navigate(`/matches/${matchId}`),
            (playerId) => router.push(`/teams/${id}/players/${playerId}`),
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  actions: { flexDirection: "row", gap: 8, padding: 16 },
  editIcon: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  action: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#1d4ed8",
  },
  primary: { backgroundColor: "#1d4ed8" },
  share: { flex: 0, marginHorizontal: 16 },
  secondary: { backgroundColor: "transparent" },
  primaryText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  secondaryText: { color: "#1d4ed8", fontSize: 16, fontWeight: "600" },
});
