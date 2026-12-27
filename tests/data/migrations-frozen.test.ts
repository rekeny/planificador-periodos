/// <reference types="node" />
// T004 (RF-145, ADR-011 decision 2): every committed migration is frozen. The list is
// tests/data/frozen-migrations.ts. The first tests run on the real folder; the negative controls
// run the same check on scratch copies broken on purpose, each with its own copy (the real folder
// is only read, S13).
import {
  appendFileSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { FROZEN_MIGRATIONS } from "./frozen-migrations";
import {
  GENERATED_COLUMN,
  REAL_MIGRATIONS,
  addMigration,
  digestOf,
  readJournal,
  removeFolders,
  required,
  scratchMigrations,
  writeJournal,
} from "./migration-folders";
import { frozenProblems } from "./migration-guards";

const TAG_0000 = "0000_mushy_randall_flagg";
const realBefore = digestOf(REAL_MIGRATIONS);

afterEach(removeFolders);
afterAll(() => {
  expect(digestOf(REAL_MIGRATIONS)).toEqual(realBefore);
  expect(frozenProblems(REAL_MIGRATIONS, FROZEN_MIGRATIONS)).toEqual([]);
});

describe("the real folder", () => {
  it("RF-145: every committed migration is as the frozen list says, and the journal has no other entry", () => {
    expect(frozenProblems(REAL_MIGRATIONS, FROZEN_MIGRATIONS)).toEqual([]);
  });

  it("RF-145: the list has the line of 0000, with the journal time and the SHA-256 of its file", () => {
    expect(FROZEN_MIGRATIONS[0]).toEqual({
      tag: TAG_0000,
      when: 1794553761849,
      sha256:
        "8b5fa7d7c92484de9e35d296fc31e0a62ca7dd2ab6fce999e4d22d869c2ecbdc",
    });
  });

  it("RF-145: the list has as many lines as the journal has entries, with no tag twice", () => {
    const tags = FROZEN_MIGRATIONS.map((line) => line.tag);

    expect(tags).toEqual(
      readJournal(REAL_MIGRATIONS).entries.map((item) => item.tag),
    );
    expect(new Set(tags).size).toBe(tags.length);
  });
});

describe("negative controls: a scratch copy that breaks the rule fails, and names the tag", () => {
  const cases: [string, (folder: string) => string[]][] = [
    [
      "an edited 0000",
      (folder) => {
        const path = join(folder, `${TAG_0000}.sql`);
        writeFileSync(
          path,
          readFileSync(path, "utf8").replace("CREATE TABLE", "CREATE  TABLE"),
        );
        return [TAG_0000];
      },
    ],
    [
      "a changed journal time",
      (folder) => {
        const [first, ...rest] = readJournal(folder).entries;
        writeJournal(folder, [
          { ...required(first), when: required(first).when - 1 },
          ...rest,
        ]);
        return [TAG_0000];
      },
    ],
    [
      "a removed journal entry (its file kept)",
      (folder) => {
        writeJournal(folder, readJournal(folder).entries.slice(1));
        return [TAG_0000];
      },
    ],
    [
      "a removed .sql file (its entry kept)",
      (folder) => {
        rmSync(join(folder, `${TAG_0000}.sql`));
        return [TAG_0000];
      },
    ],
    [
      "a renamed tag (entry and file renamed together)",
      (folder) => {
        const renamed = "0000_renamed";
        renameSync(
          join(folder, `${TAG_0000}.sql`),
          join(folder, `${renamed}.sql`),
        );
        const [first, ...rest] = readJournal(folder).entries;
        writeJournal(folder, [{ ...required(first), tag: renamed }, ...rest]);
        return [TAG_0000, renamed];
      },
    ],
    [
      "a new migration whose line is not in the list",
      (folder) => [addMigration(folder, GENERATED_COLUMN, "column")],
    ],
  ];

  it.each(cases)("RF-145: %s", (_name, breakIt) => {
    const folder = scratchMigrations();
    expect(frozenProblems(folder, FROZEN_MIGRATIONS)).toEqual([]);

    const tags = breakIt(folder);
    const problems = frozenProblems(folder, FROZEN_MIGRATIONS);

    expect(problems.length).toBeGreaterThan(0);
    for (const tag of tags) expect(problems.join("\n")).toContain(tag);
  });

  it("RF-145: one newline appended to the .sql file changes its SHA-256 and fails", () => {
    const folder = scratchMigrations();

    appendFileSync(join(folder, `${TAG_0000}.sql`), "\n");

    expect(frozenProblems(folder, FROZEN_MIGRATIONS)).toEqual([
      `${TAG_0000}: its .sql file changed (SHA-256)`,
    ]);
  });

  it("RF-145: 1 added to the journal time fails, so the time is compared as a number, exactly", () => {
    const folder = scratchMigrations();
    const [first, ...rest] = readJournal(folder).entries;
    writeJournal(folder, [
      { ...required(first), when: required(first).when + 1 },
      ...rest,
    ]);

    expect(frozenProblems(folder, FROZEN_MIGRATIONS)).toEqual([
      `${TAG_0000}: journal time is ${required(first).when + 1}, frozen at ${required(first).when}`,
    ]);
  });

  it("RF-145: a new migration passes once its line is added to the list, and the old lines still hold", () => {
    const folder = scratchMigrations();
    const tag = addMigration(folder, GENERATED_COLUMN, "column");
    const added = readJournal(folder).entries.find((item) => item.tag === tag);
    expect(added).toBeDefined();
    const line = {
      tag,
      when: added?.when ?? 0,
      sha256: required(digestOf(folder)[`${tag}.sql`]),
    };

    expect(frozenProblems(folder, [...FROZEN_MIGRATIONS, line])).toEqual([]);
  });
});
