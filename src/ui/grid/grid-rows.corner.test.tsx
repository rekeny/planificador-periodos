/// <reference types="node" />
// T014 of spec 002 (RF-102, RF-110): the corner of the grid, above the player column. Locked, it reads
// «Pantalla bloqueada» (`grid.locked`: 12 points, bold, at most two lines, `GRID_TEXT` on
// `HEADER_ROW`); unlocked it is the empty space of spec 001. In both it is as tall as the header row
// was measured (RF-077). Assumed API of src/ui/grid/grid-rows.tsx: `GridCorner({ height, locked })`.
// The corner scrolls with the grid (review P-10), so a comment next to it says what always shows the
// locked state; that is read from the source.
import "@/i18n";
import { render, screen } from "@testing-library/react-native";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { StyleSheet } from "react-native";

import { GridCorner } from "@/ui/grid/grid-rows";
import { GRID_TEXT, HEADER_ROW } from "@/ui/theme/grid-colors";

type Host = ReturnType<typeof screen.getByText>;
const styleOf = (node: Host): Record<string, unknown> =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;

/** The corner's own view: the root of what was rendered. */
function cornerStyle(): Record<string, unknown> {
  const root = screen.root;
  if (root === null) throw new Error("Nothing was rendered");
  return styleOf(root);
}

describe("grid corner, locked", () => {
  it("RF-102: it reads «Pantalla bloqueada» in 12 point bold GRID_TEXT, on at most two lines", async () => {
    await render(<GridCorner height={52} locked />);
    const text = screen.getByText("Pantalla bloqueada");
    const style = styleOf(text);
    expect(style.fontSize).toBe(12);
    expect(["bold", "700"]).toContain(style.fontWeight);
    expect(style.color).toBe(GRID_TEXT);
    expect(text.props.numberOfLines).toBe(2);
  });

  it("RF-102: it sits in the header row's colour, inside the corner", async () => {
    await render(<GridCorner height={52} locked />);
    expect(cornerStyle().backgroundColor).toBe(HEADER_ROW);
    expect(screen.getByText("Pantalla bloqueada")).toBeOnTheScreen();
  });

  it("RF-102: unlocked it shows no text at all", async () => {
    await render(<GridCorner height={52} locked={false} />);
    expect(screen.queryByText("Pantalla bloqueada")).toBeNull();
    expect(screen.queryByText(/./)).toBeNull();
  });

  it("RF-102: a rerender from locked to unlocked takes the text away, and back", async () => {
    await render(<GridCorner height={52} locked />);
    await screen.rerender(<GridCorner height={52} locked={false} />);
    expect(screen.queryByText("Pantalla bloqueada")).toBeNull();
    await screen.rerender(<GridCorner height={52} locked />);
    expect(screen.getByText("Pantalla bloqueada")).toBeOnTheScreen();
  });
});

describe("grid corner, its height", () => {
  it.each([true, false])(
    "RF-102 RF-077: with locked %s the corner has the height measured on the header row, 52 and then 44",
    async (locked) => {
      await render(<GridCorner height={52} locked={locked} />);
      expect(cornerStyle().height).toBe(52);
      await screen.rerender(<GridCorner height={44} locked={locked} />);
      expect(cornerStyle().height).toBe(44);
    },
  );
});

describe("grid corner, source", () => {
  const source = readFileSync(join(__dirname, "grid-rows.tsx"), "utf8");
  const comments = source
    .split("\n")
    .filter((line) => /^\s*(\/\/|\/\*|\*)/.test(line))
    .join("\n");

  it("RF-102 (review P-10): a comment says the corner scrolls with the grid and that «Desbloquear» shows the locked state", () => {
    expect(comments).toMatch(/scrolls? with the grid/i);
    expect(comments).toMatch(/Desbloquear/);
  });

  it("RF-102: the text comes from the grid.locked key, with no Spanish text in the code", () => {
    expect(source).toContain("grid.locked");
    const code = source
      .split("\n")
      .filter((line) => !/^\s*(\/\/|\/\*|\*)/.test(line))
      .join("\n");
    expect(code).not.toMatch(/Pantalla bloqueada/);
  });
});
