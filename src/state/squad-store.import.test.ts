// T012: the squad store's `importTeam(team, name)` saves a received team and puts it in the list in
// its place (RF-124, RF-126, E-067, E-071, E-074, E-083). Real in-memory database, one per device,
// real repositories and real domain; nothing is mocked. Sequences and interruptions are in
// squad-store.import.sequences.test.ts, failures and `importFailure` in
// squad-store.import.failures.test.ts.
import { listPlayers } from "@/data/player-repository";
import { listTeams } from "@/data/team-repository";
import type { SharedTeam } from "@/domain/team-code";
import { createSquadStore } from "@/state/squad-store";
import type { ImportResult } from "@/state/squad-team-import";
import {
  idOf,
  newSquad,
  playerLabels,
  teamNames,
} from "../../tests/support/squad-fixtures";
import {
  ACCENTED_40,
  ALEVIN,
  deepFreeze,
  player,
} from "../../tests/support/team-code-fixtures";
import {
  dumpOf,
  readBack,
  saveSharedTeam,
} from "../../tests/support/team-share-fixtures";

function savedId(result: ImportResult): number {
  if (result.kind !== "saved") throw new Error(`not saved: ${result.kind}`);
  return result.teamId;
}

/** The team of E-067 as a code may carry it: not in number order, Luis 00 deactivated. */
const ELEVEN: SharedTeam = {
  name: "Alevín A",
  category: "2014",
  defaultFormat: 6,
  players: [
    player("Mateo", "9"),
    player("Hugo", "4"),
    player("Pablo", "12"),
    player("Álex", "7"),
    player("Luis", "00", false),
    player("Iván", "15"),
    player("Sergio", "3"),
    player("Dani", "21"),
    player("Marc", "10"),
    player("Nico", "0"),
    player("Rubén", "8"),
  ],
};

/** Those players as RF-016 lists them. */
const ELEVEN_SORTED = [
  ...["Nico 0", "Luis 00", "Sergio 3", "Hugo 4", "Álex 7", "Rubén 8"],
  ...["Mateo 9", "Marc 10", "Pablo 12", "Iván 15", "Dani 21"],
];

/** A device with these teams, without players, and its store with the list loaded. */
function deviceWith(...names: string[]) {
  const { db, store } = newSquad();
  for (const name of names) {
    saveSharedTeam(db, { ...ALEVIN, name, players: [] });
  }
  store.getState().loadTeams();
  return { db, store };
}

/** The players of a saved team, as rows of a code, in database order. */
function savedPlayers(db: ReturnType<typeof newSquad>["db"], teamId: number) {
  return listPlayers(db, teamId).map((p) =>
    player(p.name, p.number, p.isActive),
  );
}

describe("squad store, importTeam saves a received team", () => {
  it("RF-126 E-067: the new team is saved, its ID returned, and it takes its place before «Cadete B» and «Zaragoza»", () => {
    const { db, store } = deviceWith("Borrado", "Zaragoza", "Cadete B");
    store.getState().deleteTeam(idOf(db, "Borrado")); // IDs are not the count
    const result = store.getState().importTeam(ELEVEN, "Alevín A");
    const teamId = idOf(db, "Alevín A");
    expect(result).toEqual({ kind: "saved", teamId });
    expect(teamNames(store)).toEqual(["Alevín A", "Cadete B", "Zaragoza"]);
    expect(store.getState().teams[0]).toEqual({
      id: teamId,
      name: "Alevín A",
      category: "2014",
      defaultFormat: 6,
    });
  });

  it("RF-124 RF-126 E-067: a new store on the same database reads the team and its 11 players, Luis deactivated, listed as RF-016 sorts them", () => {
    const { db, store } = deviceWith("Cadete B");
    const teamId = savedId(store.getState().importTeam(ELEVEN, "Alevín A"));

    const later = createSquadStore(db);
    later.getState().loadTeams();
    later.getState().openTeam(teamId);
    expect(teamNames(later)).toEqual(["Alevín A", "Cadete B"]);
    expect(later.getState().team).toEqual({
      id: teamId,
      name: "Alevín A",
      category: "2014",
      defaultFormat: 6,
    });
    expect(playerLabels(later)).toEqual(ELEVEN_SORTED);
    const inactive = later.getState().players.filter((p) => !p.isActive);
    expect(inactive.map((p) => p.name)).toEqual(["Luis"]);
  });

  it("RF-126: the list is the one on the device at that moment, also in a store that had not loaded it", () => {
    const { db } = deviceWith("Zaragoza", "Cadete B");
    const store = createSquadStore(db);
    store.getState().importTeam(ELEVEN, "Alevín A");
    expect(teamNames(store)).toEqual(["Alevín A", "Cadete B", "Zaragoza"]);
  });

  it("RF-124: the team that is open and its players stay as they were", () => {
    const { db, store } = deviceWith("Cadete B");
    store.getState().openTeam(idOf(db, "Cadete B"));
    const before = store.getState();
    store.getState().importTeam(ELEVEN, "Alevín A");
    const after = store.getState();
    expect(after.teams).toHaveLength(2);
    expect(after.team).toBe(before.team);
    expect(after.players).toBe(before.players);
    expect(after.duplicateNumbers).toBe(before.duplicateNumbers);
    expect(after.status).toBe("open");
  });

  it("RF-124 E-083: importing the same team twice gives two teams with different IDs, each with its own 11 players", () => {
    const { db, store } = deviceWith();
    const first = savedId(store.getState().importTeam(ELEVEN, "Alevín A"));
    const second = savedId(store.getState().importTeam(ELEVEN, "Alevín A"));
    expect(second).not.toBe(first);
    expect(
      store
        .getState()
        .teams.map((t) => t.id)
        .sort(),
    ).toEqual([first, second].sort());
    expect(savedPlayers(db, first)).toHaveLength(11);
    expect(savedPlayers(db, second)).toHaveLength(11);
    expect(listTeams(db)).toHaveLength(2);
  });

  it("RF-124 E-067 E-071: between two devices, a change of Juan's number on one and the deactivation of Ana on the other do not reach each other", () => {
    const sent: SharedTeam = {
      ...ALEVIN,
      players: [player("Juan", "7"), player("Ana", "8")],
    };
    const ipad = newSquad();
    const ipadId = saveSharedTeam(ipad.db, sent);
    const iphone = newSquad();
    const received = readBack(ipad.store.getState().shareTeam(ipadId));
    const iphoneId = savedId(
      iphone.store.getState().importTeam(received, received.name),
    );

    iphone.store.getState().openTeam(iphoneId);
    const juan = iphone.store.getState().players.find((p) => p.name === "Juan");
    iphone.store
      .getState()
      .updatePlayer(juan?.id ?? 0, { name: "Juan", number: "9" });
    ipad.store.getState().openTeam(ipadId);
    const ana = ipad.store.getState().players.find((p) => p.name === "Ana");
    ipad.store.getState().setPlayerActive(ana?.id ?? 0, false);

    expect(savedPlayers(ipad.db, ipadId)).toEqual([
      player("Juan", "7"),
      player("Ana", "8", false),
    ]);
    expect(savedPlayers(iphone.db, iphoneId)).toEqual([
      player("Juan", "9"),
      player("Ana", "8"),
    ]);
  });

  it("RF-124 RF-127: the name saved is the one given, not the team's own, and «Alevín A» stays as it was", () => {
    const { db, store } = deviceWith("Alevín B");
    saveSharedTeam(db, ALEVIN);
    store.getState().loadTeams();
    const oldId = idOf(db, "Alevín A");
    const before = dumpOf(db);
    const teamId = savedId(store.getState().importTeam(ELEVEN, "Alevín A (2)"));

    expect(teamNames(store)).toEqual(["Alevín A", "Alevín A (2)", "Alevín B"]);
    expect(idOf(db, "Alevín A (2)")).toBe(teamId);
    expect(savedPlayers(db, oldId)).toEqual(ALEVIN.players);
    expect(dumpOf(db).teams?.slice(0, 2)).toEqual(before.teams);
    expect(dumpOf(db).players?.slice(0, 2)).toEqual(before.players);
  });

  it.each([
    ["Aguiluchos", ["Aguiluchos", "Benjamín", "Nuño", "Oso", "Zeta"]],
    ["Zorros", ["Benjamín", "Nuño", "Oso", "Zeta", "Zorros"]],
    ["Cadete B", ["Benjamín", "Cadete B", "Nuño", "Oso", "Zeta"]],
    ["Álvaro", ["Álvaro", "Benjamín", "Nuño", "Oso", "Zeta"]],
    ["Ñandú", ["Benjamín", "Nuño", "Ñandú", "Oso", "Zeta"]],
    ["minis", ["Benjamín", "minis", "Nuño", "Oso", "Zeta"]],
  ])(
    "RF-126: «%s» takes its place by name, in Spanish order",
    (name, expected) => {
      const { store } = deviceWith("Zeta", "Nuño", "Benjamín", "Oso");
      store.getState().importTeam(ELEVEN, name);
      expect(teamNames(store)).toEqual(expected);
    },
  );

  it("RF-126: into an empty list the new team is the only one", () => {
    const { store } = deviceWith();
    store.getState().importTeam(ELEVEN, "Alevín A");
    expect(teamNames(store)).toEqual(["Alevín A"]);
  });

  it.each<[string, SharedTeam]>([
    ["no players, format 4", { ...ALEVIN, defaultFormat: 4, players: [] }],
    ["no category, format 8", { ...ALEVIN, category: null, defaultFormat: 8 }],
    [
      "a name and a category of 40 characters",
      { ...ALEVIN, name: ACCENTED_40, category: ACCENTED_40 },
    ],
    [
      "200 players",
      {
        ...ALEVIN,
        players: Array.from({ length: 200 }, (_, i) =>
          player(`Jugador ${i}`, String(i % 100), i % 3 !== 0),
        ),
      },
    ],
  ])("RF-124: a team with %s is saved as received", (_case, team) => {
    const { db, store } = deviceWith();
    const teamId = savedId(store.getState().importTeam(team, team.name));
    const { players, ...values } = team;
    expect(listTeams(db)).toEqual([{ id: teamId, ...values }]);
    expect(store.getState().teams).toEqual([{ id: teamId, ...values }]);
    expect(savedPlayers(db, teamId)).toEqual(players);
  });

  it("RF-125 E-074: two active players numbered 7 are saved as they are, and the team shows the repeated number", () => {
    const { db, store } = deviceWith();
    const team = {
      ...ALEVIN,
      players: [player("Juan", "7"), player("Ana", "7")],
    };
    const teamId = savedId(store.getState().importTeam(team, team.name));
    expect(savedPlayers(db, teamId)).toEqual(team.players);
    store.getState().openTeam(teamId);
    expect(store.getState().duplicateNumbers).toEqual(["7"]);
  });

  it("RF-124: names with emoji and accents come back the same, and the frozen team received is not changed", () => {
    const { db, store } = deviceWith();
    const team: SharedTeam = deepFreeze({
      name: "Águilas 🏀 Ñandú",
      category: "Alevín 👧 ¿2014?",
      defaultFormat: 6,
      players: [player("José 🚀", "7"), player("Mª Ángeles Ibáñez", "00")],
    });
    const copy = structuredClone(team);
    const teamId = savedId(store.getState().importTeam(team, team.name));
    expect(team).toEqual(copy);
    expect(listTeams(db)).toEqual([
      {
        id: teamId,
        name: copy.name,
        category: copy.category,
        defaultFormat: 6,
      },
    ]);
    expect(savedPlayers(db, teamId)).toEqual(copy.players);
  });
});
