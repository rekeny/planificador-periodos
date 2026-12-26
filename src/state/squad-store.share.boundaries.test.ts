// T007: shareTeam at the edge of one QR code, with odd data and with ids that are no team
// (RF-113, RF-114, RF-116, E-092, E-093). The size is the whole text in UTF-8 bytes against the
// 2,331 of version 40 at level M; the expected texts are put together by hand or by the reference
// of tests/support/team-code-arbitraries.ts, never by `encodeTeamCode`.
import { sql } from "drizzle-orm";
import { assert, property } from "fast-check";
import { createSquadStore } from "@/state/squad-store";
import {
  expectedReading,
  referenceCode,
  validTeam,
} from "../../tests/support/team-code-arbitraries";
import {
  ACCENTED_40,
  CAPACITY_BYTES,
  handBuiltText,
  player,
  teamOfBytes,
  worstTeam,
} from "../../tests/support/team-code-fixtures";
import { newSquad } from "../../tests/support/squad-fixtures";
import {
  readBack,
  saveSharedTeam,
  shownText,
  squadWithTeam,
} from "../../tests/support/team-share-fixtures";
import { createTestDatabase } from "../../tests/support/test-database";

const bytes = (text: string): number => Buffer.byteLength(text, "utf8");

describe("squad store, shareTeam at the limit of one QR code", () => {
  it("RF-116 E-092: 20 players of the D86 absolute worst, 40 accented letters everywhere, are a code of 2,030 bytes that reads back whole", () => {
    const team = worstTeam(20);
    const { store, teamId } = squadWithTeam(team);
    const view = store.getState().shareTeam(teamId);
    expect(view).toEqual({
      kind: "code",
      name: ACCENTED_40,
      text: handBuiltText(team),
    });
    expect(bytes(shownText(view))).toBe(2030);
    expect(readBack(view)).toEqual(team);
  });

  it.each([
    [23, 2306],
    [24, 2398],
  ])(
    "RF-116 E-093: %i players of the D86 worst case make a text of %i bytes",
    (count, size) => {
      expect(bytes(handBuiltText(worstTeam(count)))).toBe(size);
    },
  );

  it("RF-116 E-092: 23 such players still fit, as a code", () => {
    const { store, teamId } = squadWithTeam(worstTeam(23));
    expect(store.getState().shareTeam(teamId).kind).toBe("code");
  });

  it("RF-116 E-093: 24 such players do not fit: tooLarge with the name of the team, and no text", () => {
    const { store, teamId } = squadWithTeam(worstTeam(24));
    expect(store.getState().shareTeam(teamId)).toEqual({
      kind: "tooLarge",
      name: ACCENTED_40,
    });
  });

  it("RF-116 E-093: a team whose code is exactly 2,331 bytes is a code, and one of 2,332 is tooLarge", () => {
    const exact = teamOfBytes(CAPACITY_BYTES);
    const over = teamOfBytes(CAPACITY_BYTES + 1);
    expect(bytes(handBuiltText(exact))).toBe(2331);
    expect(bytes(handBuiltText(over))).toBe(2332);
    const fits = squadWithTeam(exact);
    const view = fits.store.getState().shareTeam(fits.teamId);
    expect(view.kind).toBe("code");
    expect(bytes(shownText(view))).toBe(2331);
    const tooBig = squadWithTeam(over);
    expect(tooBig.store.getState().shareTeam(tooBig.teamId)).toEqual({
      kind: "tooLarge",
      name: over.name,
    });
  });

  it("RF-116 E-093: a team too large for one code is not broken by a second try, and none of its text is kept", () => {
    const { store, teamId } = squadWithTeam(worstTeam(24));
    const first = store.getState().shareTeam(teamId);
    const second = store.getState().shareTeam(teamId);
    expect(second).toEqual(first);
    expect(Object.keys(second)).toEqual(["kind", "name"]);
  });
});

describe("squad store, shareTeam with odd data", () => {
  it("RF-114: names with a quote, a backslash, accents and an emoji, saved in the database, come back letter for letter after decoding", () => {
    const { store } = newSquad();
    const team = {
      name: 'Alevín "A" \\ Ñandú',
      category: "2014 😀",
      defaultFormat: 8 as const,
      players: [
        player('Pepe "El Rápido" O\'Neil', "7"),
        player("Back\\slash / ü", "00", false),
        player("Ana 😀 María", "0"),
        player("Ñandú Ibáñez ¿¡", "99"),
      ],
    };
    store.getState().createTeam({
      name: team.name,
      category: team.category,
      defaultFormat: team.defaultFormat,
    });
    const id = store.getState().teams[0]?.id ?? 0;
    store.getState().openTeam(id);
    for (const p of team.players) {
      store.getState().addPlayer({ name: p.name, number: p.number });
    }
    const luis = store.getState().players.find((p) => p.number === "00");
    store.getState().setPlayerActive(luis?.id ?? 0, false);
    const view = store.getState().shareTeam(id);
    expect(view).toEqual({
      kind: "code",
      name: 'Alevín "A" \\ Ñandú',
      text: referenceCode(team),
    });
    expect(readBack(view)).toEqual(team);
  });

  it("RF-114 RF-116: for any valid team saved in the database the view is its reference text when it fits in 2,331 bytes and tooLarge when it does not, and a code reads back as that team", () => {
    const db = createTestDatabase();
    const store = createSquadStore(db);
    assert(
      property(validTeam, (team) => {
        const id = saveSharedTeam(db, team);
        const view = store.getState().shareTeam(id);
        const text = referenceCode(team);
        if (bytes(text) > CAPACITY_BYTES) {
          expect(view).toEqual({ kind: "tooLarge", name: team.name });
          return;
        }
        expect(view).toEqual({ kind: "code", name: team.name, text });
        expect(readBack(view)).toEqual(expectedReading(team));
      }),
    );
  });
});

describe("squad store, shareTeam with an id that is no team", () => {
  function twoTeams() {
    const db = createTestDatabase();
    saveSharedTeam(db, worstTeam(2));
    saveSharedTeam(db, { ...worstTeam(1), name: "Cadete B" });
    return createSquadStore(db);
  }

  it.each([
    ["an id nobody has", 999],
    ["zero", 0],
    ["a negative number", -1],
    ["a fraction", 1.5],
    ["NaN", Number.NaN],
    ["infinity", Number.POSITIVE_INFINITY],
    ["a number past the safe integers", 2 ** 60],
  ])(
    "RF-113: %s is notFound, never an exception, even with two teams saved",
    (_name, id) => {
      const store = twoTeams();
      expect(store.getState().shareTeam(id)).toEqual({ kind: "notFound" });
    },
  );

  it("RF-113: a store with no team at all answers notFound", () => {
    const { store } = newSquad();
    expect(store.getState().shareTeam(1)).toEqual({ kind: "notFound" });
  });

  it("RF-113: the id of a team deleted after the store loaded its list is notFound, and the other team still has its code", () => {
    const db = createTestDatabase();
    const kept = saveSharedTeam(db, worstTeam(1));
    const gone = saveSharedTeam(db, { ...worstTeam(1), name: "Cadete B" });
    const store = createSquadStore(db);
    store.getState().loadTeams();
    expect(store.getState().teams).toHaveLength(2);
    expect(store.getState().deleteTeam(gone)).toEqual({ kind: "saved" });
    expect(store.getState().shareTeam(gone)).toEqual({ kind: "notFound" });
    expect(store.getState().shareTeam(kept).kind).toBe("code");
  });

  it("RF-113: a team deleted behind the store's back, with the list still showing it, is notFound", () => {
    const db = createTestDatabase();
    const id = saveSharedTeam(db, worstTeam(3));
    const store = createSquadStore(db);
    store.getState().loadTeams();
    db.run(sql`DELETE FROM teams WHERE id = ${id}`);
    expect(store.getState().teams).toHaveLength(1);
    expect(store.getState().shareTeam(id)).toEqual({ kind: "notFound" });
  });
});
