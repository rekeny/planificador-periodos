// T013: the two questions of the import session: the summary (RF-123) and the name question
// (RF-127, RF-128), their confirm and cancel, and one reading per code (D108). Real squad store,
// real domain and in-memory database; nothing is mocked.
import { codeOf, player } from "../../tests/support/team-code-fixtures";
import {
  CADETE_B,
  codeFor,
  deviceWith,
  ELEVEN,
  handCode,
  savedIdOf,
  spyOnListReads,
  stepOf,
  teamsOnDevice,
  VERSION_2,
  WEB_ADDRESS,
} from "../../tests/support/team-import-fixtures";
import {
  dumpOf,
  spyOnRepositoryWrites,
} from "../../tests/support/team-share-fixtures";

afterEach(() => {
  jest.restoreAllMocks();
});

const SUMMARY = { kind: "summary", name: "Alevín A", playerCount: 11 };
const IN_USE = {
  kind: "nameInUse",
  name: "Alevín A",
  newName: "Alevín A (2)",
};

/** A device on which the code of ELEVEN opens the question of that kind, the list loaded. */
function deviceFor(kind: "summary" | "nameInUse") {
  const device = deviceWith(kind === "summary" ? "Cadete B" : "Alevín A");
  device.squad.getState().loadTeams();
  return device;
}

describe("import session, the summary and the name question", () => {
  it("RF-123 E-075 E-089: a code with a free name gives the summary, deactivated players counted, and saves nothing", () => {
    const { db, squad, store } = deviceFor("summary");
    const before = dumpOf(db);
    const squadBefore = squad.getState();
    const writes = spyOnRepositoryWrites();
    store.getState().codeRead(codeFor(ELEVEN));
    expect(stepOf(store)).toStrictEqual(SUMMARY);
    expect(writes.calls()).toEqual([]);
    expect(squad.getState()).toBe(squadBefore);
    expect(dumpOf(db)).toEqual(before);
  });

  it("RF-127 E-076: with the name in use it asks the single question with both names, never the summary, and saves nothing yet", () => {
    const { db, store } = deviceFor("nameInUse");
    const before = dumpOf(db);
    const kinds: string[] = [];
    store.subscribe((state) => kinds.push(state.step.kind));
    store.getState().codeRead(codeFor(ELEVEN));
    expect(stepOf(store)).toStrictEqual(IN_USE);
    expect(dumpOf(db)).toEqual(before);
    store.getState().confirm();
    expect(kinds).not.toContain("summary");
    expect(kinds.at(-1)).toBe("saved");
  });

  it("RF-124 RF-127 E-076: confirming the name question creates «Alevín A (2)» and leaves the old «Alevín A» unchanged", () => {
    const { db, squad, store } = deviceWith();
    const old = { ...CADETE_B, name: "Alevín A" };
    squad.getState().importTeam(old, old.name);
    store.getState().codeRead(codeFor(ELEVEN));
    store.getState().confirm();

    expect(teamsOnDevice(db)).toStrictEqual([
      old,
      { ...ELEVEN, name: "Alevín A (2)" },
    ]);
    const teamId = savedIdOf(store);
    expect(squad.getState().teams.find((t) => t.id === teamId)?.name).toBe(
      "Alevín A (2)",
    );
    expect(squad.getState().importFailure).toBeNull();
  });

  it("RF-127: a name that differs only in case and spaces on the device is in use", () => {
    const { store } = deviceWith("  ALEVÍN A ");
    store.getState().codeRead(codeFor(ELEVEN));
    expect(stepOf(store)).toStrictEqual(IN_USE);
  });

  it.each(["summary", "nameInUse"] as const)(
    "RF-123 RF-128 E-082 E-089: cancel in the %s step gives cancelled and writes nothing",
    (kind) => {
      const { db, squad, store } = deviceFor(kind);
      store.getState().codeRead(codeFor(ELEVEN));
      expect(stepOf(store).kind).toBe(kind);
      const before = dumpOf(db);
      const squadBefore = squad.getState();
      const writes = spyOnRepositoryWrites();
      store.getState().cancel();
      expect(stepOf(store)).toStrictEqual({ kind: "cancelled" });
      expect(writes.calls()).toEqual([]);
      expect(squad.getState()).toBe(squadBefore);
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it.each([0, 1, 200])(
    "RF-123 E-089: a team with %s players, some deactivated, is summarised with that number and saved whole",
    (count) => {
      const { db, store } = deviceWith();
      const team = {
        ...ELEVEN,
        players: Array.from({ length: count }, (_, i) =>
          player("a", String(i % 10), i % 2 === 1),
        ),
      };
      store.getState().codeRead(handCode(team));
      expect(stepOf(store)).toStrictEqual({
        kind: "summary",
        name: "Alevín A",
        playerCount: count,
      });
      store.getState().confirm();
      expect(teamsOnDevice(db)).toStrictEqual([team]);
    },
  );

  it("RF-125 E-074: two active players numbered 7 reach the summary with no warning of the session and are saved as they are", () => {
    const { db, store } = deviceWith();
    const team = {
      ...CADETE_B,
      players: [player("Juan", "7"), player("Ana", "7")],
    };
    store.getState().codeRead(codeFor(team));
    expect(stepOf(store)).toStrictEqual({
      kind: "summary",
      name: "Cadete B",
      playerCount: 2,
    });
    store.getState().confirm();
    expect(stepOf(store).kind).toBe("saved");
    expect(teamsOnDevice(db)).toStrictEqual([team]);
  });
});

describe("import session, one team per confirmation", () => {
  it.each(["summary", "nameInUse"] as const)(
    "RF-126: confirm pressed again, at once or later, and cancel after it, save one team (%s)",
    (kind) => {
      const { db, store } = deviceFor(kind);
      store.getState().codeRead(codeFor(ELEVEN));
      const { confirm, cancel } = store.getState();
      confirm();
      confirm();
      const saved = stepOf(store);
      expect(saved.kind).toBe("saved");
      confirm();
      cancel();
      expect(stepOf(store)).toBe(saved);
      expect(teamsOnDevice(db)).toHaveLength(2);
    },
  );

  it.each(["summary", "nameInUse"] as const)(
    "RF-123 RF-128: confirm after cancel writes nothing (%s)",
    (kind) => {
      const { db, store } = deviceFor(kind);
      store.getState().codeRead(codeFor(ELEVEN));
      store.getState().cancel();
      const cancelled = stepOf(store);
      const before = dumpOf(db);
      store.getState().confirm();
      store.getState().cancel();
      expect(stepOf(store)).toBe(cancelled);
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it.each([
    ["summary", "the same code", codeFor(ELEVEN)],
    ["summary", "another team's code", codeFor(CADETE_B)],
    ["summary", "a web address", WEB_ADDRESS],
    ["summary", "a newer version", VERSION_2],
    ["nameInUse", "the same code", codeFor(ELEVEN)],
    ["nameInUse", "another team's code", codeFor(CADETE_B)],
    ["nameInUse", "a damaged code", codeOf("[]")],
  ] as const)(
    "RF-118: while the %s question is open, reading %s does nothing, and confirm saves the first team",
    (kind, _case, second) => {
      const { db, store } = deviceFor(kind);
      store.getState().codeRead(codeFor(ELEVEN));
      const step = stepOf(store);
      const listener = jest.fn();
      store.subscribe(listener);
      const reads = spyOnListReads();
      store.getState().codeRead(second);
      expect(stepOf(store)).toBe(step);
      expect(listener).not.toHaveBeenCalled();
      expect(reads).not.toHaveBeenCalled();

      store.getState().confirm();
      const saved = teamsOnDevice(db).slice(1);
      const name = kind === "summary" ? "Alevín A" : "Alevín A (2)";
      expect(saved).toStrictEqual([{ ...ELEVEN, name }]);
    },
  );
});
