// T059, changed by T006 of spec 002 (RF-098, RF-100): the player in red (RF-061, RF-063, RF-064,
// RF-072, E-003, E-004, E-005). Assumed (named in tests/support/warning-reading.ts): PlayerColumn keeps
// its props and its texts; the row of a player with `isInRed` is drawn with `backgroundColor: RED_ROW`
// (from src/ui/theme/warning-colors.ts) behind the number, the name and the counter, whose texts are
// `GRID_TEXT`, never red; any other row has no such background. The colour comes only from the view
// flag. Before spec 002 the name itself was red; these tests keep who is drawn in red and who is not.
import "@/i18n";
import { render, screen } from "@testing-library/react-native";

import type { MatchGrid } from "@/domain/grid";
import { PlayerColumn } from "@/ui/grid/player-column";
import { GRID_TEXT } from "@/ui/theme/grid-colors";
import { RED_ROW } from "@/ui/theme/warning-colors";
import { gridWith, viewOf } from "../../../tests/support/match-view-grid";
import {
  colourOf,
  rowBackgroundOf,
} from "../../../tests/support/warning-reading";
import {
  calmGrid,
  E001,
  E003,
  pedroGrid,
} from "../../../tests/support/warning-views";

async function colours(grid: MatchGrid, names: readonly string[]) {
  await render(<PlayerColumn rows={viewOf(grid).rows} rowHeight={44} />);
  return names.map(
    (name) => rowBackgroundOf(screen.getByText(name)) === RED_ROW,
  );
}

describe("player column, row in red", () => {
  it("RF-063 E-003: Juan with 4 X in the first 5 periods has the row in red and the players around him do not", async () => {
    expect(
      await colours(E003, ["Jugador 1", "Jugador 2", "Jugador 10"]),
    ).toEqual([true, false, false]);
  });

  it("RF-064 E-004: Pedro, one period played short in a complete window, has the row in red; the same red as RF-063", async () => {
    expect(await colours(pedroGrid(5), ["Jugador 1", "Jugador 2"])).toEqual([
      true,
      false,
    ]);
  });

  it("RF-064 E-005: Pedro's row is not red while the window is incomplete", async () => {
    expect(await colours(pedroGrid(3), ["Jugador 1", "Jugador 2"])).toEqual([
      false,
      false,
    ]);
  });

  it("RF-061 E-001: a light red cell alone reddens no row", async () => {
    expect(await colours(E001, ["Jugador 1", "Jugador 2"])).toEqual([
      false,
      false,
    ]);
  });

  it("RF-061: with nothing to warn about no row is red", async () => {
    const names = Array.from({ length: 12 }, (_, i) => `Jugador ${i + 1}`);
    expect(await colours(calmGrid(), names)).toEqual(Array(12).fill(false));
  });

  it("RF-063 RF-100: the name, number and counter texts stay as they were when the player is in red, and are GRID_TEXT, never red", async () => {
    await colours(E003, []);
    for (const text of ["Jugador 1", "1", "J 4 · D 2"]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
      for (const node of screen.getAllByText(text)) {
        expect(colourOf(node)).toBe(GRID_TEXT);
      }
    }
  });

  it("RF-100: the texts of a row that is not red are GRID_TEXT too", async () => {
    await colours(E003, []);
    // Every unmarked row of E-003 reads «J 0 · D 6», so that text is found once per such row.
    for (const text of ["Jugador 2", "2", "J 0 · D 6"]) {
      for (const node of screen.getAllByText(text)) {
        expect(colourOf(node)).toBe(GRID_TEXT);
      }
    }
  });

  it("RF-063 RF-098: the red follows the view alone, so a row flagged with no warning in its grid is red and an unflagged one is not", async () => {
    const calm = viewOf(gridWith({ players: 2 })).rows;
    const flagged = calm.map((row, i) => ({ ...row, isInRed: i === 0 }));
    await render(<PlayerColumn rows={flagged} rowHeight={44} />);
    expect(rowBackgroundOf(screen.getByText("Jugador 1"))).toBe(RED_ROW);
    expect(rowBackgroundOf(screen.getByText("Jugador 2"))).not.toBe(RED_ROW);
  });
});
