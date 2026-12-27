/// <reference types="node" />
// T007 (S20), kept true by T009 (`setPlayerActive` no longer writes `players`): the three
// repositories that write a player write their membership with Drizzle and parameters only, inside
// `db.transaction`, and log nothing. They are read as text, with the
// comments taken out.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string): string =>
  readFileSync(join(__dirname, file), "utf8").replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
    "",
  );

const WRITERS = [
  "player-repository.ts",
  "team-import-repository.ts",
  "call-up-repository.ts",
] as const;

describe("repositories that write a player, their source", () => {
  it.each(WRITERS)(
    "RF-082 RF-131: %s writes only with Drizzle and parameters, never with text built by hand, and logs nothing",
    (file) => {
      const source = read(file);
      expect(source).not.toMatch(/\.raw\b|\$client|\bexecSync\b|\.prepare\(/);
      expect(source).not.toMatch(/["'`]\s*\+|\+\s*["'`]/);
      expect(source).not.toMatch(/(?<!\bsql)`[^`]*\$\{/);
      expect(source).not.toMatch(/\bconsole\b/);
    },
  );

  it.each(["player-repository.ts", "team-import-repository.ts"])(
    "RF-082 RF-131: %s inserts into memberships from inside a db.transaction",
    (file) => {
      const source = read(file);
      expect(source).toMatch(/\bmemberships\b/);
      expect(source).toMatch(/\.transaction\(/);
      expect(source).toMatch(/\.insert\(memberships\)/);
    },
  );

  it("RF-082 RF-133: setPlayerActive writes the membership only, and not players, in one db.transaction", () => {
    const source = read("player-repository.ts");
    const body = source.slice(source.indexOf("function setPlayerActive"));
    expect(body).toMatch(/\.transaction\(/);
    expect(body).toMatch(/\.update\(memberships\)/);
    expect(body).not.toMatch(/\.update\(players\)/);
  });
});
