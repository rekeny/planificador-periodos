/// <reference types="node" />
// T020 of spec 003 (RF-127, RF-128): what the name question may use. The files are parsed, never
// run. The keys and the question do not exist yet: red.
import es from "@/i18n/es.json";
import {
  codeLines,
  identifiersOf,
  read,
  textKeysOf,
} from "../support/share-source";

const ROUTE = "src/app/teams/import.tsx";
const DIALOG = "src/ui/import-questions.tsx";
const QUESTION_KEYS = [
  "confirm.nameInUse.title",
  "confirm.nameInUse.message",
  "confirm.nameInUse.confirm",
];
const ALLOWED = [
  ...QUESTION_KEYS,
  "confirm.importTeam.title",
  "confirm.importTeam.message",
  "confirm.importTeam.confirm",
  "common.cancel",
];

describe("the source of the name question", () => {
  it("RF-127: import-questions.tsx takes the title, message and button from the three confirm.nameInUse keys, and no other new text", () => {
    const keys = textKeysOf(DIALOG, read(DIALOG));
    expect(QUESTION_KEYS.filter((key) => !keys.includes(key))).toEqual([]);
    expect(keys.filter((key) => !ALLOWED.includes(key))).toEqual([]);
    expect(codeLines(read(DIALOG))).toBeLessThanOrEqual(250);
  });

  it.each([ROUTE, DIALOG])("RF-128: %s has no TextInput", (file) => {
    expect([...identifiersOf(file, read(file))]).not.toContain("TextInput");
  });

  it("RF-127: es.json has exactly the three confirm.nameInUse keys, word for word", () => {
    const texts = es as unknown as { confirm: Record<string, unknown> };
    expect(texts.confirm.nameInUse).toEqual({
      title: "Ya hay un equipo {{name}}",
      message: "Se creará uno nuevo llamado {{newName}}.",
      confirm: "Crear",
    });
  });
});
