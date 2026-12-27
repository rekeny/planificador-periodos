// What the app must do with the pragmas around the migrations (RF-011 RF-082 RF-145, T002),
// checked on the list of statements the `expo-sqlite` double recorded. This file holds no test
// calls. Foreign keys are off while the migrations run (ADR-011 decision 3) and on again after:
//
//   PRAGMA journal_mode = WAL … PRAGMA foreign_keys = OFF … [first CREATE, BEGIN … COMMIT]
//   … PRAGMA foreign_keys = ON   (the last statement that touches foreign keys)
//
// The migrator's own `BEGIN … COMMIT` is the window of the migrations: a `PRAGMA foreign_keys`
// inside it (the lines drizzle-kit writes in a rebuild) is the migration's, not the app's, and does
// nothing in a transaction, so it is not counted. It returns the problems found, none when right.

const normalize = (text: string): string =>
  text
    .trim()
    .replace(/;+$/, "")
    .replace(/\s*=\s*/g, "=")
    .replace(/\s+/g, " ")
    .toLowerCase();

function lastIndexWhere<T>(list: T[], test: (item: T) => boolean): number {
  for (let index = list.length - 1; index >= 0; index -= 1) {
    if (test(list[index] as T)) return index;
  }
  return -1;
}

export function pragmaOrderProblems(statements: readonly string[]): string[] {
  const list = statements.map(normalize);
  const begin = list.findIndex((text) => /^begin\b/.test(text));
  const commit = lastIndexWhere(list, (text) => /^commit\b/.test(text));
  if (begin < 0 || commit < begin) {
    return ["there is no migrator transaction (BEGIN … COMMIT)"];
  }
  const firstCreate = list.findIndex((text) => /^create\b/.test(text));
  const wal = list.findIndex((text) => text === "pragma journal_mode=wal");
  const outside = (index: number): boolean => index < begin || index > commit;
  const appPragmas = list
    .map((text, index) => ({ text, index }))
    .filter(
      ({ text, index }) => /^pragma foreign_keys=/.test(text) && outside(index),
    );
  const offs = appPragmas.filter(({ text }) => text.endsWith("=off"));
  const ons = appPragmas.filter(({ text }) => text.endsWith("=on"));
  const problems: string[] = [];

  if (wal < 0) problems.push("there is no PRAGMA journal_mode = WAL");
  if (wal >= 0 && firstCreate >= 0 && wal > firstCreate) {
    problems.push("journal_mode = WAL comes after the first CREATE");
  }
  if (!offs.some(({ index }) => index < begin)) {
    problems.push("there is no PRAGMA foreign_keys = OFF before BEGIN");
  }
  if (
    firstCreate >= 0 &&
    offs.length > 0 &&
    !offs.some(({ index }) => index < firstCreate)
  ) {
    problems.push("foreign_keys = OFF comes after the first CREATE");
  }
  if (ons.some(({ index }) => index < begin)) {
    problems.push("foreign_keys = ON comes before BEGIN");
  }
  if (!ons.some(({ index }) => index > commit)) {
    problems.push("there is no PRAGMA foreign_keys = ON after COMMIT");
  }
  const lastOn = Math.max(-1, ...ons.map(({ index }) => index));
  if (appPragmas.some(({ index }) => index > lastOn)) {
    problems.push("a foreign_keys statement comes after the last ON");
  }
  return problems;
}
