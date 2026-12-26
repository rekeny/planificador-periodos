// T013: random sequences of readings, answers and device failures on one import session, compared
// step by step with a model written from plan.md, "State" (RF-120, RF-126, D108, D128). Real squad
// store, real domain and in-memory database; the failures are real SQLite.
import { array, assert, constantFrom, property } from "fast-check";
import { sql } from "drizzle-orm";
import type { AppDatabase } from "@/data/database-types";
import { listTeams } from "@/data/team-repository";
import type { ImportStep } from "@/state/team-import-store";
import { breakReads } from "../../tests/support/squad-fixtures";
import {
  CADETE_B,
  codeFor,
  DAMAGED,
  deviceWith,
  ELEVEN,
  stepOf,
  VERSION_2,
  WEB_ADDRESS,
} from "../../tests/support/team-import-fixtures";
import { mendReads } from "../../tests/support/team-share-fixtures";

const TEXTS = {
  free: codeFor(ELEVEN),
  inUse: codeFor(CADETE_B),
  web: WEB_ADDRESS,
  newer: VERSION_2,
  damaged: DAMAGED,
  empty: "",
};
type Read = keyof typeof TEXTS;
type Action = Read | "confirm" | "cancel" | "breakList" | "breakSave" | "mend";

interface Model {
  step: ImportStep;
  failure: "saveFailed" | "readFailed" | null;
  listBroken: boolean;
  saveBroken: boolean;
  /** The name of the team the coach confirmed and the device kept, if any. */
  created: string | null;
}

// The steps of plan.md, "State", written again without the code under test.
function read(model: Model, text: Read): void {
  if (model.step.kind !== "reading") return;
  if (text !== "free" && text !== "inUse") {
    const message = text === "newer" ? "newerVersion" : "notATeam";
    model.step = { kind: "reading", message };
  } else if (model.listBroken) {
    model.step = { kind: "failed" };
    model.failure = "readFailed";
  } else if (text === "free") {
    model.step = { kind: "summary", name: "Alevín A", playerCount: 11 };
  } else {
    const names = { name: "Cadete B", newName: "Cadete B (2)" };
    model.step = { kind: "nameInUse", ...names };
  }
}

function answer(model: Model, action: "confirm" | "cancel"): void {
  const { step } = model;
  if (step.kind !== "summary" && step.kind !== "nameInUse") return;
  if (action === "cancel") {
    model.step = { kind: "cancelled" };
  } else if (model.listBroken || model.saveBroken) {
    model.step = { kind: "failed" };
    model.failure = "saveFailed";
  } else {
    model.created = step.kind === "summary" ? step.name : step.newName;
    model.step = { kind: "saved", teamId: 2 };
  }
}

function breakOrMend(db: AppDatabase, model: Model, action: Action): void {
  if (action === "breakList" && !model.listBroken) {
    breakReads(db, "teams");
    model.listBroken = true;
  } else if (action === "breakSave" && !model.saveBroken) {
    // A trigger stays with its table when the table is renamed, so this works in any order.
    const table = model.listBroken ? "broken_teams" : "teams";
    db.run(
      sql.raw(
        `CREATE TRIGGER refuse_team BEFORE INSERT ON ${table} ` +
          `BEGIN SELECT RAISE(ABORT, 'disk full'); END`,
      ),
    );
    model.saveBroken = true;
  } else if (action === "mend") {
    if (model.listBroken) mendReads(db, "teams");
    if (model.saveBroken) db.run(sql.raw("DROP TRIGGER refuse_team"));
    model.listBroken = false;
    model.saveBroken = false;
  }
}

const actions = constantFrom<Action>(
  "free",
  "free",
  "inUse",
  "inUse",
  "web",
  "newer",
  "damaged",
  "empty",
  "confirm",
  "confirm",
  "confirm",
  "cancel",
  "breakList",
  "breakSave",
  "mend",
);

describe("import session, random sequences", () => {
  it("RF-120 RF-126: at most one team, only after a confirm of a question; saved, cancelled and failed are final; a message only while reading", () => {
    const reached = new Set<string>();
    assert(
      property(array(actions, { maxLength: 10 }), (plan) => {
        const { db, squad, store } = deviceWith("Cadete B");
        const model: Model = {
          step: { kind: "reading", message: null },
          failure: null,
          listBroken: false,
          saveBroken: false,
          created: null,
        };
        for (const action of plan) {
          if (action === "confirm" || action === "cancel") {
            answer(model, action);
            store.getState()[action]();
          } else if (action in TEXTS) {
            read(model, action as Read);
            store.getState().codeRead(TEXTS[action as Read]);
          } else {
            breakOrMend(db, model, action);
          }
          expect(stepOf(store)).toStrictEqual(model.step);
          expect(squad.getState().importFailure).toBe(model.failure);
          reached.add(model.step.kind);
          if (model.failure !== null) reached.add(model.failure);
        }
        breakOrMend(db, model, "mend");
        const names = listTeams(db).map((t) => t.name);
        const created = model.created === null ? [] : [model.created];
        expect(names).toStrictEqual(["Cadete B", ...created]);
        if (model.created !== null) reached.add(model.created);
      }),
    );
    for (const expected of [
      "summary",
      "nameInUse",
      "cancelled",
      "saved",
      "failed",
      "saveFailed",
      "readFailed",
      "Alevín A",
      "Cadete B (2)",
    ]) {
      expect(reached).toContain(expected);
    }
  }, 300_000);
});
