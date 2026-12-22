/// <reference types="node" />
// Guards the premises of two dated exceptions in osv-scanner.toml (SMALL-32), which hide their
// advisory by ID whatever version is installed. Each check also fails when it finds no copy of the
// package: either the lockfile no longer has this shape, or the package is gone and its exception
// and check must be removed. Test names carry no RF or E IDs.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const LOCKFILE = resolve(__dirname, "../../package-lock.json");

type Entry = { version?: string; dev?: boolean };
const lock = JSON.parse(readFileSync(LOCKFILE, "utf8")) as {
  packages?: Record<string, Entry>;
};

/** Every installed copy of the unscoped package `name`, hoisted or nested, with its path. */
function copiesOf(name: string): [string, Entry][] {
  return Object.entries(lock.packages ?? {}).filter(([path]) =>
    path.endsWith(`node_modules/${name}`),
  );
}

describe("advisory exceptions, facts that justify them", () => {
  it("SMALL-32: every installed plist is a 3.x, which has no binary parser (GHSA-rwwr-mcmf-whxp)", () => {
    const copies = copiesOf("plist");
    expect(copies).not.toEqual([]);
    const others = copies
      .filter(([, { version }]) => !version?.startsWith("3."))
      .map(([path, { version }]) => `${path}@${version}`);
    expect(others).toEqual([]);
  });

  it("SMALL-32: every installed parse5 is a development dependency (GHSA-wp8c-jm64-5g84)", () => {
    const copies = copiesOf("parse5");
    expect(copies).not.toEqual([]);
    const outsideDevelopment = copies
      .filter(([, { dev }]) => dev !== true)
      .map(([path]) => path);
    expect(outsideDevelopment).toEqual([]);
  });
});
