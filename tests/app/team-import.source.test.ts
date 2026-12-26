/// <reference types="node" />
// T018 of spec 003 (RF-117, RF-123): what `src/app/teams/import.tsx` and
// `src/ui/import-questions.tsx` may contain, and the texts of the summary in es.json. The files are
// parsed, never run. Both files and the keys do not exist yet: red. The allowed keys are those of
// the spec's table, so that the question and the messages of T020 and T021 can be added.
import { existsSync } from "node:fs";
import { join } from "node:path";

import es from "@/i18n/es.json";
import {
  ROOT,
  codeLines,
  identifiersOf,
  loadedBy,
  read,
  textKeysOf,
} from "../support/share-source";

const ROUTE = "src/app/teams/import.tsx";
const DIALOG = "src/ui/import-questions.tsx";
const SUMMARY_KEYS = [
  "confirm.importTeam.title",
  "confirm.importTeam.message",
  "confirm.importTeam.confirm",
];
const SPEC_KEYS = [
  ...SUMMARY_KEYS,
  "teams.import",
  "common.cancel",
  "import.hint",
  "import.notATeam",
  "import.newerVersion",
  "confirm.nameInUse.title",
  "confirm.nameInUse.message",
  "confirm.nameInUse.confirm",
];

function source(file: string): string {
  expect(existsSync(join(ROOT, file))).toBe(true);
  return read(file);
}

describe.each([ROUTE, DIALOG])("the source of %s", (file) => {
  it.each(["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "console"])(
    "RF-117: never uses %s",
    (name) => {
      expect([...identifiersOf(file, source(file))]).not.toContain(name);
    },
  );

  it("RF-117 RF-123: the received team never reaches it: no code decoder, no repository and no team type", () => {
    const code = source(file);
    const modules = loadedBy(file, code).map(({ module }) => module);
    expect(
      modules.filter((module) =>
        /team-code(-decode|-validation)?$|\/data\/|repository/.test(module),
      ),
    ).toEqual([]);
    const used = identifiersOf(file, code);
    expect(
      [
        "SharedTeam",
        "SharedPlayer",
        "ImportedTeamValues",
        "decodeTeamCode",
      ].filter((name) => used.has(name)),
    ).toEqual([]);
  });

  it("RF-123: asks for no text outside the spec's table, and stays under 250 lines", () => {
    const code = source(file);
    expect(
      textKeysOf(file, code).filter((key) => !SPEC_KEYS.includes(key)),
    ).toEqual([]);
    expect(codeLines(code)).toBeLessThanOrEqual(250);
  });
});

describe("the texts of the import screen", () => {
  it("RF-123: the summary takes its title, message and button from the three confirm.importTeam keys", () => {
    const keys = textKeysOf(DIALOG, source(DIALOG));
    expect(SUMMARY_KEYS.filter((key) => !keys.includes(key))).toEqual([]);
  });

  it("RF-118: es.json has teams.import", () => {
    const texts = es as unknown as { teams: Record<string, string> };
    expect(texts.teams.import).toBe("Importar equipo");
  });

  it("RF-123: es.json has exactly the four confirm.importTeam keys, word for word", () => {
    const texts = es as unknown as { confirm: Record<string, unknown> };
    expect(texts.confirm.importTeam).toEqual({
      title: "¿Importar el equipo {{name}}?",
      message_one: "Se creará un equipo nuevo con su jugador.",
      message_other: "Se creará un equipo nuevo con sus {{count}} jugadores.",
      confirm: "Importar",
    });
  });
});
