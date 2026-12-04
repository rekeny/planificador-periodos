// T007 of spec 002 (RF-111, E-043, E-044, E-045, E-064): a player in red is not shown by colour alone.
// Assumed (named in tests/support/warning-reading.ts, `readAs`): PlayerColumn gives the name's Text an
// `accessibilityLabel` made of the name and `grid.playerInRedLabel` («no cumple la regla del tramo»)
// while the row has `isInRed`; any other name has no label, or the name alone. The separator between
// the name and the phrase is not pinned. Number, counter and the cells' own labels never change.
import "@/i18n";
import { render, screen } from "@testing-library/react-native";

import type { MatchGrid as Grid } from "@/domain/grid";
import es from "@/i18n/es.json";
import type { MatchView, RowView } from "@/state/match-view";
import { MatchGrid } from "@/ui/grid/match-grid";
import { PlayerColumn } from "@/ui/grid/player-column";
import { gridWith, viewOf } from "../../../tests/support/match-view-grid";
import {
  PLAYER_IN_RED_LABEL,
  readAs,
  readingOf,
} from "../../../tests/support/warning-reading";
import { E043, E046, pedroGrid } from "../../../tests/support/warning-views";
import { restoreWindow, setWindow } from "../../../tests/support/window-size";

const noop = jest.fn();
const RED = { startsWithName: true, endsWithPhrase: true, phrases: 1 };

async function column(source: Grid | readonly RowView[]) {
  const rows = "marks" in source ? viewOf(source).rows : source;
  return render(<PlayerColumn rows={rows} rowHeight={44} />);
}

/** What is read for each name, in row order. */
const readings = (name: string | RegExp): string[] =>
  screen.getAllByText(name).map((node) => readAs(node));

afterEach(async () => restoreWindow());

describe("player column, what a screen reader says for a player in red", () => {
  it("RF-111: the phrase of the label lives in es.json under grid.playerInRedLabel", () => {
    expect(es).toHaveProperty("grid.playerInRedLabel", PLAYER_IN_RED_LABEL);
  });

  it("RF-111 E-064 E-043: Juan's name is read as his name followed by «no cumple la regla del tramo», once", async () => {
    await column(E043);
    const [juan] = readings("Jugador 1");
    expect(readingOf(String(juan), "Jugador 1")).toEqual(RED);
  });

  it("RF-111 E-043: no other name of the column is read with the phrase, each is read as its name alone", async () => {
    await column(E043);
    for (let n = 2; n <= 10; n += 1) {
      const name = `Jugador ${n}`;
      expect(readings(name)).toEqual([name]);
    }
  });

  it("RF-111 E-045: a player who is not in red, Pedro in an incomplete window, is read as his name alone", async () => {
    await column(pedroGrid(3));
    for (const name of ["Jugador 1", "Jugador 2"]) {
      expect(readings(name)).toEqual([name]);
    }
  });

  it("RF-111 E-044: Pedro short in a complete window is read with the phrase and the others are not", async () => {
    await column(pedroGrid(5));
    expect(readingOf(String(readings("Jugador 1")[0]), "Jugador 1")).toEqual(
      RED,
    );
    for (let n = 2; n <= 12; n += 1) {
      expect(readings(`Jugador ${n}`)).toEqual([`Jugador ${n}`]);
    }
  });

  it("RF-111: a name of 40 characters is read in full before the phrase", async () => {
    const long = "Nombre-de-cuarenta-caracteres-exactament";
    expect(long).toHaveLength(40);
    const rows = viewOf(gridWith({ players: 2 })).rows.map((row, i) => ({
      ...row,
      name: i === 0 ? long : row.name,
      isInRed: i === 0,
    }));
    await column(rows);
    expect(readingOf(String(readings(long)[0]), long)).toEqual(RED);
  });

  it("RF-111: two players with the same name, one in red: only the red one's label has the phrase, told apart by row order", async () => {
    const rows = viewOf(gridWith({ players: 3 })).rows.map((row, i) => ({
      ...row,
      name: "Ana",
      isInRed: i === 1,
    }));
    await column(rows);
    const [first, second, third] = readings("Ana");
    expect(first).toBe("Ana");
    expect(readingOf(String(second), "Ana")).toEqual(RED);
    expect(third).toBe("Ana");
  });

  it("RF-111 E-064: the reading follows the row's flag at once when the view is drawn again", async () => {
    const [before, after] = [viewOf(E043).rows, viewOf(E046).rows];
    await column(before);
    expect(readingOf(String(readings("Jugador 1")[0]), "Jugador 1")).toEqual(
      RED,
    );
    await screen.rerender(<PlayerColumn rows={after} rowHeight={44} />);
    expect(readings("Jugador 1")).toEqual(["Jugador 1"]);
    await screen.rerender(<PlayerColumn rows={before} rowHeight={44} />);
    expect(readingOf(String(readings("Jugador 1")[0]), "Jugador 1")).toEqual(
      RED,
    );
  });

  it("RF-111: the number and the counter of a player in red are read as they are, the phrase is on the name only", async () => {
    await column(E043);
    expect(readings("1")).toEqual(["1"]);
    expect(readings("J 5 · D 1")).toEqual(["J 5 · D 1"]);
  });
});

describe("match grid, the cells' own labels with a row in red", () => {
  const labels = () =>
    screen
      .queryAllByRole("button", { name: /, (P|PR)\d+: / })
      .map((cell) => String(cell.props.accessibilityLabel));

  async function drawn(view: MatchView) {
    await setWindow(1024, 768);
    return render(
      <MatchGrid view={view} onTapCell={noop} onLongPressCell={noop} />,
    );
  }

  it("RF-111: the labels of the cells are the same in a red row as in one that is not, and none has the phrase", async () => {
    const view = viewOf(E043);
    const { unmount } = await drawn(view);
    const inRed = labels();
    expect(inRed.length).toBeGreaterThan(0);
    expect(inRed.filter((l) => l.includes(PLAYER_IN_RED_LABEL))).toEqual([]);
    await unmount();
    await drawn({
      ...view,
      rows: view.rows.map((row) => ({ ...row, isInRed: false })),
    });
    expect(labels()).toEqual(inRed);
  });
});
