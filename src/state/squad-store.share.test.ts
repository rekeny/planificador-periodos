// T007: the squad store's `shareTeam(teamId)`, the code of a team read at the moment it is shown
// (RF-113, RF-114, E-067, E-070, E-072, E-074, E-094). The store runs on the real in-memory
// database and the domain is not mocked: the text is read back with `decodeTeamCode`, and where
// the team has no character JSON escapes it is also compared with the text put together by hand.
// Boundaries and odd data are in squad-store.share.boundaries.test.ts, sequences in
// squad-store.share.sequences.test.ts, failures in squad-store.share.failures.test.ts.
import { decodeTeamCode } from "@/domain/team-code-decode";
import { createPlayer } from "@/data/player-repository";
import { createSquadStore } from "@/state/squad-store";
import type { SharedTeam } from "@/domain/team-code";
import { seedTeam } from "../../tests/data/team-delete-fixtures";
import { addMatch } from "../../tests/data/schema-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";
import {
  idOf,
  newSquad,
  playerLabels,
} from "../../tests/support/squad-fixtures";
import {
  readBack,
  saveSharedTeam,
  shownText,
} from "../../tests/support/team-share-fixtures";
import { handBuiltText, player } from "../../tests/support/team-code-fixtures";

/** Alevín A with Luis, deactivated, in the middle: database order is not number order. */
const ALEVIN_PLAYERS: readonly (readonly [string, string])[] = [
  ["Mateo", "9"],
  ["Hugo", "4"],
  ["Pablo", "12"],
  ["Álex", "7"],
  ["Luis", "00"],
  ["Iván", "15"],
  ["Sergio", "3"],
  ["Dani", "21"],
  ["Marc", "10"],
  ["Nico", "5"],
  ["Rubén", "8"],
];

/** E-067 as the coach does it: the team typed in, then the players, Luis deactivated. */
function alevinAOnTheDevice() {
  const { db, store } = newSquad();
  store
    .getState()
    .createTeam({ name: "Alevín A", category: "2014", defaultFormat: 6 });
  const teamId = idOf(db, "Alevín A");
  store.getState().openTeam(teamId);
  for (const [name, number] of ALEVIN_PLAYERS) {
    store.getState().addPlayer({ name, number });
  }
  const luis = store.getState().players.find((p) => p.name === "Luis");
  store.getState().setPlayerActive(luis?.id ?? 0, false);
  return { db, store, teamId };
}

const ALEVIN_A: SharedTeam = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: ALEVIN_PLAYERS.map(([name, number]) =>
    player(name, number, name !== "Luis"),
  ),
};

describe("squad store, shareTeam gives the code of a saved team", () => {
  it("RF-113 RF-114 E-067: Alevín A with 10 active players and Luis 00 deactivated is a code with its name and its 11 players in database order, Luis inactive", () => {
    const { store, teamId } = alevinAOnTheDevice();
    const view = store.getState().shareTeam(teamId);
    expect(view).toEqual({
      kind: "code",
      name: "Alevín A",
      text: handBuiltText(ALEVIN_A),
    });
    expect(readBack(view)).toEqual(ALEVIN_A);
    expect(readBack(view).players.filter((p) => !p.isActive)).toEqual([
      player("Luis", "00", false),
    ]);
  });

  it("RF-113 E-067: the code does not need the team to be the open one, nor the list of teams to be loaded", () => {
    const { db, teamId } = alevinAOnTheDevice();
    const fresh = createSquadStore(db);
    expect(fresh.getState().status).toBe("closed");
    expect(readBack(fresh.getState().shareTeam(teamId))).toEqual(ALEVIN_A);
  });

  it("RF-113 RF-114: the code of one team holds that team's players and no other team's", () => {
    const db = createTestDatabase();
    saveSharedTeam(db, {
      name: "Cadete B",
      category: null,
      defaultFormat: 8,
      players: [player("Otro", "1"), player("Otra", "2", false)],
    });
    const second = saveSharedTeam(db, ALEVIN_A);
    saveSharedTeam(db, { ...ALEVIN_A, name: "Infantil C", players: [] });
    const view = createSquadStore(db).getState().shareTeam(second);
    expect(view).toEqual({
      kind: "code",
      name: "Alevín A",
      text: handBuiltText(ALEVIN_A),
    });
    expect(readBack(view).players).toHaveLength(11);
  });

  it("RF-113 E-072: a player added after the first call is in the next call's text, and not in the text returned before", () => {
    const { store, teamId } = alevinAOnTheDevice();
    const first = store.getState().shareTeam(teamId);
    store.getState().addPlayer({ name: "Bea", number: "12" });
    const second = store.getState().shareTeam(teamId);
    expect(readBack(second).players).toEqual([
      ...ALEVIN_A.players,
      player("Bea", "12"),
    ]);
    expect(readBack(first)).toEqual(ALEVIN_A);
    expect(shownText(first)).not.toContain("Bea");
    expect(second).toEqual({
      kind: "code",
      name: "Alevín A",
      text: handBuiltText({
        ...ALEVIN_A,
        players: [...ALEVIN_A.players, player("Bea", "12")],
      }),
    });
  });

  it("RF-113 E-072: what the database holds now is what the code carries, even when the store never heard of the change", () => {
    const { db, store, teamId } = alevinAOnTheDevice();
    store.getState().shareTeam(teamId);
    createPlayer(db, { teamId, name: "Bea", number: "12" });
    expect(playerLabels(store)).not.toContain("Bea 12");
    expect(readBack(store.getState().shareTeam(teamId)).players).toContainEqual(
      player("Bea", "12"),
    );
  });

  it("RF-114 E-094: a team with no players and no category is a code that decodes to no players and no category", () => {
    const { store } = newSquad();
    store
      .getState()
      .createTeam({ name: "Benjamín C", category: null, defaultFormat: 4 });
    const id = store.getState().teams[0]?.id ?? 0;
    const view = store.getState().shareTeam(id);
    const empty: SharedTeam = {
      name: "Benjamín C",
      category: null,
      defaultFormat: 4,
      players: [],
    };
    expect(view).toEqual({
      kind: "code",
      name: "Benjamín C",
      text: handBuiltText(empty),
    });
    expect(readBack(view)).toEqual(empty);
  });

  it("RF-114 E-094: a category saved as an empty text is shared as no category, as one saved as none", () => {
    const db = createTestDatabase();
    const id = saveSharedTeam(db, {
      name: "Benjamín C",
      category: "",
      defaultFormat: 6,
      players: [],
    });
    expect(
      readBack(createSquadStore(db).getState().shareTeam(id)).category,
    ).toBeNull();
  });

  it("RF-114 E-070: a team with 3 saved matches gives a text with none of their names of sides or notes, the same text as the team with no matches", () => {
    const withMatches = createTestDatabase();
    const seeded = saveSharedTeam(withMatches, ALEVIN_A);
    const without = createTestDatabase();
    const plain = saveSharedTeam(without, ALEVIN_A);
    for (const [home, away, notes] of [
      ["Rival Norte", "Sur Club", "Secret tactic one"],
      ["Escuela Este", "Oeste BC", "Secret tactic two"],
      ["Villa Alta", "Villa Baja", "Secret tactic three"],
    ] as const) {
      addMatch(withMatches, seeded, {
        homeName: home,
        awayName: away,
        notes,
        date: "2026-03-14",
      });
    }
    const text = shownText(
      createSquadStore(withMatches).getState().shareTeam(seeded),
    );
    for (const secret of [
      "Rival Norte",
      "Sur Club",
      "Secret tactic",
      "Escuela Este",
      "Villa Alta",
      "2026-03-14",
    ]) {
      expect(text).not.toContain(secret);
    }
    const bare = createSquadStore(without).getState().shareTeam(plain);
    expect(decodeTeamCode(text)).toEqual(decodeTeamCode(shownText(bare)));
    expect(text).toBe(shownText(bare));
  });

  it("RF-114 E-070: the matches, call-up entries and marks of a team do not change what its code carries", () => {
    const db = createTestDatabase();
    const { teamId } = seedTeam(db, "Alevín A");
    const view = createSquadStore(db).getState().shareTeam(teamId);
    expect(readBack(view)).toEqual({
      name: "Alevín A",
      category: null,
      defaultFormat: 6,
      players: [
        player("Juan", "7"),
        player("Ana", "8"),
        player("Eva", "00", false),
      ],
    });
  });

  it("RF-125 E-074: two active players numbered 7 are shared as they are, both", () => {
    const { db, store } = newSquad();
    store
      .getState()
      .createTeam({ name: "Alevín A", category: "2014", defaultFormat: 6 });
    const teamId = idOf(db, "Alevín A");
    store.getState().openTeam(teamId);
    store.getState().addPlayer({ name: "Juan", number: "7" });
    store.getState().addPlayer({ name: "Ana", number: "7" });
    expect(readBack(store.getState().shareTeam(teamId)).players).toEqual([
      player("Juan", "7"),
      player("Ana", "7"),
    ]);
  });
});

describe("squad store, shareTeam reads again every time", () => {
  it("RF-113: two calls with no change in between give the same view", () => {
    const { store, teamId } = alevinAOnTheDevice();
    const first = store.getState().shareTeam(teamId);
    const second = store.getState().shareTeam(teamId);
    expect(second).toEqual(first);
    expect(shownText(second)).toBe(shownText(first));
  });
});
