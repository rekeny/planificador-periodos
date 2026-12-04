// Reading helpers for the static checks of the two Maestro flows of T018 (spec 002): the row in red and the
// clear of the grid. This file holds no test calls; the flows are read without being run.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  FLOW_ROOT,
  flowFiles,
  headerValue,
  inlineStructures,
  isSpanishText,
  isSystemText,
  isTypedHere,
  literalsOf,
  readFlow,
  taskText,
  withoutRowPattern,
} from "./e2e-flows";
import { flowCommands } from "./us6-flow";

export const SPEC_DIR = join(FLOW_ROOT, "specs/002-match-screen-improvements");
export const SPEC = readFileSync(join(SPEC_DIR, "spec.md"), "utf8");
export const TASK = taskText(
  readFileSync(join(SPEC_DIR, "tasks.md"), "utf8"),
  "T018",
);

/** What a test reads of one flow of `e2e/`; every part is empty when the file does not exist yet. */
export function flowOf(file: string) {
  const present = (): boolean => flowFiles("002-").includes(file);
  const body = (): string =>
    present()
      ? readFlow(file)
          .commands.map((command) => command.block)
          .join("\n")
      : "";
  const literals = () => (present() ? literalsOf(readFlow(file)) : []);
  const typed = (): string[] =>
    literals()
      .filter((literal) => literal.key === "inputText")
      .map((literal) => literal.value);
  /** Every text the flow taps or asserts, also the ones of `extendedWaitUntil`, which `literalsOf` skips. */
  const shown = (): string[] => [
    ...literals()
      .filter((literal) => literal.key !== "inputText")
      .map((literal) => literal.value),
    ...body()
      .split("\n")
      .flatMap((line) => {
        const value = /^\s*visible:\s*"(.*)"\s*$/.exec(line)?.[1];
        return value === undefined ? [] : [value];
      }),
  ];
  return {
    present,
    body,
    typed,
    shown,
    /** The whole text of the file, comments included; empty when there is no file. */
    text: (): string => (present() ? readFlow(file).text : ""),
    name: (): string =>
      present() ? (headerValue(readFlow(file), "name") ?? "") : "",
    appId: (): string | undefined =>
      present() ? headerValue(readFlow(file), "appId") : undefined,
    /** Lines where a list or a mapping is written inline, which the reader cannot see inside. */
    inline: (): string[] => (present() ? inlineStructures(readFlow(file)) : []),
    steps: () => flowCommands(file),
    commands: (): string[] => flowCommands(file).map((c) => c.text),
    /** The shown texts that are neither in es.json, nor a system text, nor typed by the flow. */
    unknownTexts: (): string[] =>
      shown().filter(
        (value) =>
          !isSpanishText(value) &&
          !isSystemText(value) &&
          !isTypedHere(withoutRowPattern(value), typed()),
      ),
    /** Lines that assert or name a colour or a style, which Maestro cannot read. */
    colourLines: (): string[] =>
      body()
        .split("\n")
        .filter((line) =>
          /#[0-9a-f]{3,8}\b|rgb|colou?r|background/i.test(line),
        ),
  };
}

/** The label of a grid cell as the flow writes it: a typed player, a period of 6 and a state. */
export const cellLabel = (players: readonly string[]): RegExp =>
  new RegExp(
    `^(?:${players.join("|")}), P[1-6]: (?:casilla vacía|X, titular|X con círculo, entró de cambio)$`,
  );
