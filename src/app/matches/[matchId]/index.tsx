import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
} from "expo-router";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { ReactElement } from "react";
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { useStore } from "zustand";

import { getMatchSessionStore } from "@/state/app-stores";
import { ownMatchScreen } from "@/state/match-screen-owners";
import type { MatchView } from "@/state/match-view";
import { parseMatchId } from "@/state/route-params";
import { TABLET_MIN_SHORT_SIDE, buttonsInHeader } from "@/ui/grid/grid-layout";
import { GridButtons } from "@/ui/grid/grid-toolbar";
import { MatchBodyActions } from "@/ui/grid/match-body-actions";
import { MatchHeaderButtons } from "@/ui/grid/match-header-buttons";
import { LockHint } from "@/ui/grid/lock-hint";
import { MatchGrid } from "@/ui/grid/match-grid";
import { MatchQuestions } from "@/ui/grid/match-questions";
import { useMatchActions } from "@/ui/grid/use-match-actions";
import { useMatchLock } from "@/ui/grid/use-match-lock";
import { LOCKED_TEXT } from "@/ui/theme/grid-colors";
import { NotFound } from "@/ui/not-found";
import { SaveErrorBanner } from "@/ui/save-error-banner";
import { WarningStrip } from "@/ui/warnings/warning-strip";

const heightOf = (event: LayoutChangeEvent): number =>
  event.nativeEvent.layout.height;

// The banners and the legend above the grid; their heights go to the grid's layout (T083).
function useWarningHeights(view: MatchView | null) {
  const [banners, setBanners] = useState(0);
  const [legend, setLegend] = useState(0);
  const hasBanners =
    view !== null && (view.ruleImpossible || view.callUpRange !== null);
  return {
    // A view that is gone reports no more heights, so they are zeroed here instead.
    bannersHeight: hasBanners ? banners : 0,
    legendHeight: view !== null && view.legend.length > 0 ? legend : 0,
    onBannersLayout: (event: LayoutChangeEvent) => setBanners(heightOf(event)),
    onLegendLayout: (event: LayoutChangeEvent) => setLegend(heightOf(event)),
  };
}

type Store = ReturnType<typeof getMatchSessionStore>;

// The session is opened on focus (not while rendering, which updates another screen's store). The
// screen stays mounted under another match route, which takes the session over, so it is
// opened again, but only when it is not already open for this match: coming back from
// the call-up or the new-player screen keeps the Undo history (RF-057, RF-058). Only popping the
// last grid screen of this match closes the session, as another grid of it left in the stack means
// the coach has not left the match, and only when the session still belongs to it (a not-found or
// another match's session is not this screen's to close).
function useOwnSession(id: number | null, store: Store): void {
  useFocusEffect(
    useCallback(() => {
      const { status, view, openMatch } = store.getState();
      const owned = status === "open" && view?.matchId === id;
      if (id !== null && !owned) openMatch(id);
    }, [id, store]),
  );
  useEffect(() => {
    if (id === null) return;
    const release = ownMatchScreen(store, id);
    return () => {
      const last = release();
      const { status, view, closeMatch } = store.getState();
      if (last && status === "open" && view?.matchId === id) closeMatch();
    };
  }, [id, store]);
}

// The match screen: the grid with its buttons, the call-up entry and the warnings. It reads the
// session's view and calls its actions; the rules stay in the domain.
export default function MatchScreen(): ReactElement {
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const id = parseMatchId(matchId);
  const store = getMatchSessionStore();
  useOwnSession(id, store);
  const status = useStore(store, (state) => state.status);
  const view = useStore(store, (state) => state.view);
  const saveFailed = useStore(store, (state) => state.saveFailed);
  const lock = useMatchLock(store);
  const { buttons, dialog } = useMatchActions(
    view,
    () => store.getState(),
    lock,
  );
  const heights = useWarningHeights(view);
  // Another match's view is never shown while the focus effect takes the session over.
  const showing =
    id !== null && status === "open" && view !== null && view.matchId === id;
  const inHeader = buttonsInHeader(width, height);

  // The header is native, so its buttons are set again whenever what they show changes.
  useLayoutEffect(() => {
    navigation.setOptions({
      // The back button is greyed while locked (RF-103); undefined is the navigator's default.
      headerTintColor: lock.locked ? LOCKED_TEXT : undefined,
      headerRight:
        showing && inHeader
          ? () => <MatchHeaderButtons id={id} buttons={buttons} />
          : undefined,
    });
  });

  if (!showing) return <NotFound />;

  return (
    <View style={styles.screen}>
      {saveFailed ? <SaveErrorBanner /> : null}
      {inHeader ? null : <MatchBodyActions id={id} {...lock} />}
      <WarningStrip
        view={view}
        compact={inHeader}
        tablet={Math.min(width, height) >= TABLET_MIN_SHORT_SIDE}
        onBannersLayout={heights.onBannersLayout}
        onLegendLayout={heights.onLegendLayout}
      />
      <View style={styles.gridArea}>
        <MatchGrid
          view={view}
          bannersHeight={heights.bannersHeight}
          legendHeight={heights.legendHeight}
          locked={lock.locked}
          onLockedPress={lock.onLockedPress}
          onTapCell={(cell) => void store.getState().tapCell(cell)}
          onLongPressCell={(cell) => void store.getState().openCellMenu(cell)}
        />
        <LockHint visible={lock.hintVisible} />
      </View>
      {inHeader ? null : <GridButtons {...buttons} />}
      {dialog}
      <MatchQuestions />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Holds the grid and the hint that floats over its bottom, apart from the buttons (RF-105).
  gridArea: { flex: 1 },
});
