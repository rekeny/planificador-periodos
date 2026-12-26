/// <reference types="node" />
// T006 (RF-145, RF-131): what the two new migration files hold. 0001 is what `npm run db:generate`
// writes for `memberships`; 0002 is the data migration `npm run db:generate:custom` makes, with
// the marker and one `INSERT ... SELECT`, and nothing else. The real folder is only read.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  BREAKPOINT,
  MARKER,
  REAL_MIGRATIONS,
  readJournal,
} from "./migration-folders";
import { statementsOf } from "./migration-guards";
import { squash } from "./migration-sql";

/** The tag and text of the migration at `position` of the journal; empty when there is none yet. */
function fileOf(position: number): { tag: string; text: string } {
  const tag = readJournal(REAL_MIGRATIONS).entries[position]?.tag ?? "";
  const path = join(REAL_MIGRATIONS, `${tag}.sql`);
  return { tag, text: existsSync(path) ? readFileSync(path, "utf8") : "" };
}

describe("the migrations 0001 and 0002", () => {
  // S7
  it("RF-145: the journal has 0000, 0001 and 0002 in that order", () => {
    const tags = readJournal(REAL_MIGRATIONS).entries.map((item) => item.tag);

    expect(tags.slice(0, 3).map((tag) => tag.slice(0, 4))).toEqual([
      "0000",
      "0001",
      "0002",
    ]);
  });

  // S7
  it("RF-131 RF-145: 0001 is the generated CREATE TABLE memberships with its key, its two foreign keys with cascade and its index on player_id, and nothing else", () => {
    const { text } = fileOf(1);

    expect(squash(text)).toBe(
      squash(
        [
          "CREATE TABLE `memberships` (",
          "`team_id` integer NOT NULL,",
          "`player_id` integer NOT NULL,",
          "`is_active` integer DEFAULT true NOT NULL,",
          "PRIMARY KEY(`team_id`, `player_id`),",
          "FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,",
          "FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade",
          ");",
          BREAKPOINT,
          "CREATE INDEX `memberships_player_id_idx` ON `memberships` (`player_id`);",
        ].join("\n"),
      ),
    );
  });

  // S7
  it("RF-145: 0002 is the header, the marker as the first line after it, and one INSERT INTO ... SELECT that copies every player, with no breakpoint", () => {
    const { text } = fileOf(2);
    const lines = text.split("\n");

    expect(lines[0]).toMatch(/^-- Custom SQL migration file/);
    expect(lines[1]).toBe(MARKER);
    expect(text).not.toContain(BREAKPOINT);
    const statements = statementsOf(text);
    expect(statements).toHaveLength(1);
    expect(
      (statements[0] ?? "").replace(/[`"]/g, "").replace(/\s+/g, " "),
    ).toBe(
      "INSERT INTO memberships (team_id, player_id, is_active) SELECT team_id, id, is_active FROM players",
    );
  });

  // S7
  it("RF-145: the files that carry the marker are exactly the one of 0002", () => {
    const withMarker = readdirSync(REAL_MIGRATIONS)
      .filter((name) => name.endsWith(".sql"))
      .filter((name) =>
        readFileSync(join(REAL_MIGRATIONS, name), "utf8").includes(MARKER),
      );

    expect(withMarker).toEqual([`${fileOf(2).tag}.sql`]);
  });
});
