import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { useStore } from "zustand";

import { newTeamImport } from "@/state/app-stores";
import { ImportMessageBanner } from "@/ui/import-message";
import { ImportQuestions } from "@/ui/import-questions";
import { TeamCodeReader } from "@/ui/team-code-reader";

export default function ImportTeamScreen(): ReactElement {
  const router = useRouter();
  // One session per visit: nothing read is remembered once the screen is left (RF-120).
  const [store] = useState(() => newTeamImport());
  const step = useStore(store, (state) => state.step);
  const { codeRead, confirm, cancel } = store.getState();

  useEffect(() => {
    // Replaced, not pushed: Back from the new team goes to the list, never to the reader.
    if (step.kind === "saved") router.replace(`/teams/${step.teamId}`);
    // After a failure too: the camera still sees the code and would ask again (D115).
    if (step.kind === "cancelled" || step.kind === "failed") router.back();
  }, [step, router]);

  return (
    <>
      <TeamCodeReader reading={step.kind === "reading"} onCodeRead={codeRead} />
      {/* After the reader, so it is drawn over the preview. */}
      {step.kind === "reading" && step.message !== null ? (
        <ImportMessageBanner message={step.message} />
      ) : null}
      <ImportQuestions
        question={
          step.kind === "summary" || step.kind === "nameInUse" ? step : null
        }
        onConfirm={confirm}
        onCancel={cancel}
      />
    </>
  );
}
