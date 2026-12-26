/// <reference types="node" />
// T004 (RF-145, ADR-011 decision 2): the limits of a data migration. A migration is a data migration
// when the `tables` of its snapshot equal those of the one before it (what `drizzle-kit generate
// --custom` writes); it carries the marker as the first line after drizzle-kit's header, no other
// migration carries it, and each of its statements, comments removed, starts with `INSERT INTO` or
// `UPDATE`. The first tests run on the real folder; the controls run on scratch copies (S13).
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  BREAKPOINT,
  GENERATED_COLUMN,
  GENERATED_INDEX,
  HEADER,
  MARKER,
  REAL_MIGRATIONS,
  addMigration,
  dataSql,
  digestOf,
  readJournal,
  removeFolders,
  required,
  scratchMigrations,
  snapshotName,
} from "./migration-folders";
import { inspectMigrations } from "./migration-guards";

const realBefore = digestOf(REAL_MIGRATIONS);
/** The tags the checks find as data migrations in the real folder: 0002 since T006 (see the first test). */
const REAL_DATA = inspectMigrations(REAL_MIGRATIONS).dataTags;
/** The index the first scratch migration gets: the real journal's length. */
const NEXT = readJournal(REAL_MIGRATIONS).entries.length;
const COPY =
  "INSERT INTO `memberships` (`team_id`, `player_id`, `is_active`) SELECT `team_id`, `id`, `is_active` FROM `players`;";
const UPDATE = "UPDATE `players` SET `name` = 'a; b' WHERE `id` = 1;";

afterEach(removeFolders);
afterAll(() => expect(digestOf(REAL_MIGRATIONS)).toEqual(realBefore));

/** What the checks say about a scratch copy that got one more migration. */
function inspectWith(
  sql: string,
  change: "none" | "column" | "index" = "none",
) {
  const folder = scratchMigrations();
  const tag = addMigration(folder, sql, change);
  return { tag, folder, ...inspectMigrations(folder) };
}

describe("the real folder", () => {
  it("RF-145: only 0002 is a data migration, and none is a problem", () => {
    const { dataTags, problems } = inspectMigrations(REAL_MIGRATIONS);

    expect(problems).toEqual([]);
    expect(dataTags).toHaveLength(1);
    expect(required(dataTags[0])).toMatch(/^0002_/);
    expect(required(readJournal(REAL_MIGRATIONS).entries[2]).tag).toBe(
      dataTags[0],
    );
  });

  it("RF-145: only the .sql file of 0002 carries the marker, and the first one is never a data migration", () => {
    const files = readdirSync(REAL_MIGRATIONS)
      .filter((name) => name.endsWith(".sql"))
      .sort();
    const withMarker = files.filter((name) =>
      readFileSync(join(REAL_MIGRATIONS, name), "utf8").includes(MARKER),
    );

    expect(files.length).toBeGreaterThan(0);
    expect(withMarker).toEqual(REAL_DATA.map((tag) => `${tag}.sql`));
    expect(inspectMigrations(REAL_MIGRATIONS).dataTags).not.toContain(
      required(files[0]).replace(".sql", ""),
    );
  });
});

describe("a data migration that keeps the rule passes", () => {
  it("RF-145: as --custom makes it (header, marker, an INSERT INTO ... SELECT and an UPDATE) it passes and is found", () => {
    const { tag, dataTags, problems } = inspectWith(dataSql(COPY, UPDATE));

    expect(problems).toEqual([]);
    expect(dataTags).toEqual([...REAL_DATA, tag]);
  });

  it("RF-145: a generated migration, a data migration and another generated one, in that order, pass; only the data one is found", () => {
    const folder = scratchMigrations();
    addMigration(folder, GENERATED_COLUMN, "column");
    const data = addMigration(folder, dataSql(COPY));
    addMigration(folder, GENERATED_INDEX, "index");

    expect(inspectMigrations(folder)).toEqual({
      dataTags: [...REAL_DATA, data],
      problems: [],
    });
  });

  it("RF-145: two data migrations in a row both pass if each has the marker", () => {
    const folder = scratchMigrations();
    const first = addMigration(folder, dataSql(COPY));
    const second = addMigration(folder, dataSql(UPDATE));

    expect(inspectMigrations(folder)).toEqual({
      dataTags: [...REAL_DATA, first, second],
      problems: [],
    });
  });

  it("RF-145: comments are not statements, and a ';' inside a string literal does not split one", () => {
    const sql = [
      HEADER,
      MARKER,
      "",
      "-- DROP TABLE players; CREATE TABLE players (id integer);",
      "/* DROP TABLE teams;",
      "   CREATE TABLE teams (id integer); */",
      COPY,
      BREAKPOINT,
      "",
      "-- ALTER TABLE players ADD x text;",
      "UPDATE `players` SET `name` = 'a; DROP TABLE b' -- trailing comment; DROP",
      "WHERE `id` = 1;",
      "",
    ].join("\n");

    const { tag, dataTags, problems } = inspectWith(sql);

    expect(problems).toEqual([]);
    expect(dataTags).toEqual([...REAL_DATA, tag]);
  });
});

describe("which migrations are data migrations", () => {
  it.each([
    ["a column added to a table", GENERATED_COLUMN, "column"],
    ["an index added to a table", GENERATED_INDEX, "index"],
  ] as const)(
    "RF-145: %s changes the tables, so the migration is not a data migration and needs no marker",
    (_name, sql, change) => {
      const { dataTags, problems } = inspectWith(sql, change);

      expect(dataTags).toEqual(REAL_DATA);
      expect(problems).toEqual([]);
    },
  );

  it("RF-145: the generated migration after a data migration is not mistaken for one, and the data one is still checked", () => {
    const folder = scratchMigrations();
    const data = addMigration(folder, `${HEADER}\n${COPY}`);
    const generated = addMigration(folder, GENERATED_COLUMN, "column");

    const { dataTags, problems } = inspectMigrations(folder);

    expect(dataTags).toEqual([...REAL_DATA, data]);
    expect(problems.join("\n")).toContain(data);
    expect(problems.join("\n")).not.toContain(generated);
  });
});

describe("negative controls: a scratch copy that breaks the rule fails", () => {
  it.each([
    ["DROP TABLE", "DROP TABLE `players`;"],
    ["CREATE TABLE", "CREATE TABLE `x` (`id` integer);"],
    ["ALTER TABLE", "ALTER TABLE `players` ADD `x` text;"],
    ["CREATE INDEX", "CREATE INDEX `x_idx` ON `players` (`name`);"],
    ["DELETE FROM", "DELETE FROM `players`;"],
    ["PRAGMA foreign_keys=OFF", "PRAGMA foreign_keys=OFF;"],
    [
      "INSERT OR REPLACE INTO",
      "INSERT OR REPLACE INTO `players` SELECT * FROM `players`;",
    ],
    ["UPDATE OR REPLACE", "UPDATE OR REPLACE `players` SET `name` = 'x';"],
    ["UPDATE OR IGNORE", "UPDATE OR IGNORE `players` SET `name` = 'x';"],
  ])(
    "RF-145: a data migration with %s fails and names its tag",
    (_name, bad) => {
      const { tag, dataTags, problems } = inspectWith(dataSql(COPY, bad));

      expect(dataTags).toEqual([...REAL_DATA, tag]);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(tag);
      expect(problems[0]).toContain(bad.slice(0, 12));
    },
  );

  it.each([
    ["no marker", `${HEADER}\n${COPY}`],
    [
      "the marker on the second line after the header",
      `${HEADER}\n\n${MARKER}\n${COPY}`,
    ],
    ["the marker after a statement", `${HEADER}\n${COPY}\n${MARKER}`],
    ["no header and no marker", COPY],
  ])("RF-145: a data migration with %s fails", (_name, sql) => {
    const { tag, problems } = inspectWith(sql);

    expect(problems).toEqual([
      `${tag}: the marker is not the first line after drizzle-kit's header`,
    ]);
  });

  it("RF-145: the second of two data migrations fails without the marker, and the first still passes", () => {
    const folder = scratchMigrations();
    addMigration(folder, dataSql(COPY));
    const second = addMigration(folder, `${HEADER}\n${UPDATE}`);

    expect(inspectMigrations(folder).problems).toEqual([
      `${second}: the marker is not the first line after drizzle-kit's header`,
    ]);
  });

  it.each([
    ["with a column added", GENERATED_COLUMN, "column"],
    ["with an index added", GENERATED_INDEX, "index"],
  ] as const)(
    "RF-145: a generated migration %s that carries the marker fails",
    (_name, sql, change) => {
      const { tag, dataTags, problems } = inspectWith(
        `${MARKER}\n${sql}`,
        change,
      );

      expect(dataTags).toEqual(REAL_DATA);
      expect(problems).toEqual([
        `${tag}: carries the data-migration marker but its snapshot changed`,
      ]);
    },
  );

  it("RF-145: the first migration carrying the marker fails, because with no snapshot before it is never a data migration", () => {
    const folder = scratchMigrations();
    const tag = "0000_mushy_randall_flagg";
    writeFileSync(join(folder, `${tag}.sql`), dataSql(COPY));

    expect(inspectMigrations(folder)).toEqual({
      dataTags: REAL_DATA,
      problems: [
        `${tag}: carries the data-migration marker but its snapshot changed`,
      ],
    });
  });

  it("RF-145: a second statement hidden in the same chunk, with no breakpoint, fails", () => {
    const { tag, problems } = inspectWith(
      `${HEADER}\n${MARKER}\n${COPY}\nDROP TABLE \`players\`;\n`,
    );

    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join("\n")).toContain(tag);
    expect(problems.join("\n")).toContain("2 statements in one chunk");
  });

  it("RF-145: a second statement hidden after a ';' on the same line fails too", () => {
    const { problems } = inspectWith(
      `${HEADER}\n${MARKER}\n${UPDATE} UPDATE \`teams\` SET \`name\` = 'x'; ${COPY}`,
    );

    expect(problems.join("\n")).toContain("statements in one chunk");
  });
});

describe("a snapshot that cannot be read", () => {
  it("RF-145: a journal entry whose snapshot file is missing fails and names the file", () => {
    const folder = scratchMigrations();
    const tag = addMigration(folder, dataSql(COPY));
    rmSync(join(folder, "meta", snapshotName(NEXT)));

    const { problems, dataTags } = inspectMigrations(folder);

    expect(problems).toEqual([
      `meta/${snapshotName(NEXT)}: the snapshot file is missing`,
    ]);
    expect(dataTags).not.toContain(tag);
  });

  it("RF-145: a snapshot that is not valid JSON fails and names the file, with no crash", () => {
    const folder = scratchMigrations();
    addMigration(folder, dataSql(COPY));
    writeFileSync(join(folder, "meta", snapshotName(NEXT)), "{ not json");

    expect(inspectMigrations(folder).problems).toEqual([
      `meta/${snapshotName(NEXT)}: the snapshot is not valid JSON`,
    ]);
  });

  it("RF-145: the snapshot of the first migration missing fails and names the file", () => {
    const folder = scratchMigrations();
    rmSync(join(folder, "meta", snapshotName(0)));

    expect(inspectMigrations(folder).problems).toEqual([
      `meta/${snapshotName(0)}: the snapshot file is missing`,
    ]);
  });
});
