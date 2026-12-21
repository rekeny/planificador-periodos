import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { LayoutChangeEvent } from "react-native";

import { getSquadStore } from "@/state/app-stores";
import { parseTeamId } from "@/state/route-params";
import type { TeamShareView } from "@/state/team-share";
import { NotFound } from "@/ui/not-found";
import { TeamQrCode } from "@/ui/team-qr-code";

interface Area {
  readonly width: number;
  readonly height: number;
}

const NOT_FOUND: TeamShareView = { kind: "notFound" };

// Reads the code once per visit, from the focus effect and never from a render (rule 3). A read
// that throws is a team that cannot be shown, the same as one that is gone.
function useTeamShare(id: number | null): TeamShareView | null {
  const [view, setView] = useState<TeamShareView | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (id === null) return;
      try {
        setView(getSquadStore().getState().shareTeam(id));
      } catch {
        setView(NOT_FOUND);
      }
    }, [id]),
  );
  return view;
}

function ShareContent({
  text,
  name,
  onTooLarge,
}: {
  text: string;
  name: string;
  onTooLarge: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const router = useRouter();
  const window = useWindowDimensions();
  const [area, setArea] = useState<Area>({ width: 0, height: 0 });
  const closing = useRef(false);
  const landscape = window.width > window.height;
  const size = Math.min(area.width, area.height);
  const onLayout = ({ nativeEvent }: LayoutChangeEvent): void =>
    setArea({
      width: nativeEvent.layout.width,
      height: nativeEvent.layout.height,
    });
  // A double tap goes back once, not twice.
  const close = (): void => {
    if (closing.current) return;
    closing.current = true;
    router.back();
  };

  return (
    <View
      testID="share-content"
      style={[styles.content, { flexDirection: landscape ? "row" : "column" }]}
    >
      <View testID="share-code-area" onLayout={onLayout} style={styles.area}>
        {size > 0 ? (
          <TeamQrCode
            text={text}
            size={size}
            label={t("share.codeLabel", {
              name,
              interpolation: { escapeValue: false },
            })}
            onTooLarge={onTooLarge}
          />
        ) : null}
      </View>
      <View style={landscape ? styles.sideRow : styles.sideColumn}>
        <Text style={styles.hint}>{t("share.hint")}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={close}
          style={styles.close}
        >
          <Text style={styles.closeText}>{t("share.close")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ShareTeamScreen(): ReactElement | null {
  const { t } = useTranslation();
  const { teamId } = useLocalSearchParams<{ teamId: string }>();
  const id = parseTeamId(teamId);
  const view = useTeamShare(id);
  const [overflowed, setOverflowed] = useState(false);

  if (id === null) return <NotFound />;
  if (view === null) return null;
  if (view.kind === "notFound") return <NotFound />;
  if (view.kind === "tooLarge" || overflowed) {
    return (
      <View style={styles.message}>
        <Text style={styles.messageText}>{t("share.tooLarge")}</Text>
      </View>
    );
  }
  return (
    <ShareContent
      text={view.text}
      name={view.name}
      onTooLarge={() => setOverflowed(true)}
    />
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, padding: 16, gap: 16 },
  area: { flex: 1, alignItems: "center", justifyContent: "center" },
  sideColumn: { gap: 16 },
  sideRow: { gap: 16, width: 240, justifyContent: "center" },
  hint: { fontSize: 16, textAlign: "center" },
  close: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#1d4ed8",
    backgroundColor: "#1d4ed8",
  },
  closeText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  messageText: { fontSize: 16, textAlign: "center" },
});
