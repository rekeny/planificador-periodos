// Rebuilds the modules that an SVG path paints (T009). It holds no test calls. It paints the way
// an SVG renderer does with the default fill rule: a unit square is dark when the path winds
// around its centre. It reads M, L, H, V and Z, in capitals and lower case, which is what a path of
// rectangles needs; any other command throws, so a different drawing makes the test fail loudly.
import type { Modules } from "./qr-reading";

type Point = readonly [number, number];
interface Edge {
  readonly from: Point;
  readonly to: Point;
}

const COMMAND = /[MmLlHhVvZz]/;
const TOKEN = /[A-Za-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

/** The closed outlines of a path, as edges. */
function edgesOf(path: string): Edge[] {
  const tokens = path.match(TOKEN) ?? [];
  const leftOver = path.replace(TOKEN, "").replace(/[\s,]/g, "");
  if (leftOver !== "") throw new Error(`Unreadable path text: ${leftOver}`);
  const edges: Edge[] = [];
  let position: Point = [0, 0];
  let start: Point = [0, 0];
  const lineTo = (to: Point): void => {
    edges.push({ from: position, to });
    position = to;
  };
  const closeOutline = (): void => {
    if (position[0] !== start[0] || position[1] !== start[1]) lineTo(start);
  };
  let index = 0;
  const number = (): number => {
    const value = Number(tokens[index++]);
    if (Number.isNaN(value)) throw new Error("A coordinate is missing or NaN");
    return value;
  };
  while (index < tokens.length) {
    const command = tokens[index++] ?? "";
    if (!COMMAND.test(command) || command.length !== 1) {
      throw new Error(`Unsupported path command: ${command}`);
    }
    const relative = command === command.toLowerCase();
    const letter = command.toUpperCase();
    if (letter === "Z") {
      closeOutline();
      position = start;
      continue;
    }
    // A command may repeat its numbers: «h 1 2» is two moves, and numbers after M are lines.
    let repeat = letter;
    do {
      const [baseX, baseY] = relative ? position : [0, 0];
      if (repeat === "H") lineTo([baseX + number(), position[1]]);
      else if (repeat === "V") lineTo([position[0], baseY + number()]);
      else {
        const point: Point = [baseX + number(), baseY + number()];
        if (repeat === "M") {
          closeOutline();
          position = start = point;
          repeat = "L";
        } else lineTo(point);
      }
    } while (index < tokens.length && !/[A-Za-z]/.test(tokens[index] ?? ""));
  }
  closeOutline();
  return edges;
}

/**
 * The cells of a square canvas that `path` paints: `side` cells plus `margin` cells all round,
 * with the origin of the path at `margin`. Cells outside the canvas are not looked at.
 */
export function paintedModules(
  path: string,
  side: number,
  margin = 0,
): boolean[][] {
  const edges = edgesOf(path).filter((edge) => edge.from[1] !== edge.to[1]);
  const total = side + 2 * margin;
  return Array.from({ length: total }, (_, row) => {
    const y = row - margin + 0.5;
    const crossings = edges
      .filter(({ from, to }) => y >= Math.min(from[1], to[1]))
      .filter(({ from, to }) => y < Math.max(from[1], to[1]))
      .map(({ from, to }) => ({
        x: from[0] + ((y - from[1]) / (to[1] - from[1])) * (to[0] - from[0]),
        turn: to[1] > from[1] ? 1 : -1,
      }))
      .sort((a, b) => a.x - b.x);
    let next = 0;
    let winding = 0;
    return Array.from({ length: total }, (_, column) => {
      const x = column - margin + 0.5;
      while (next < crossings.length && (crossings[next]?.x ?? Infinity) < x) {
        winding += crossings[next]?.turn ?? 0;
        next++;
      }
      return winding !== 0;
    });
  });
}

/** The modules a path paints, with `quietZone` modules of white all round: what to compare to. */
export function withQuietZone(
  modules: Modules,
  quietZone: number,
): boolean[][] {
  const total = modules.length + 2 * quietZone;
  return Array.from({ length: total }, (_, row) =>
    Array.from(
      { length: total },
      (_, column) => modules[row - quietZone]?.[column - quietZone] === true,
    ),
  );
}
