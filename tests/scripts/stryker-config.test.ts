/// <reference types="node" />
// Tests of the folders that mutation testing does not copy, in stryker.config.json (SMALL-28).
// Stryker copies the project file by file into its sandbox, and a dangling symlink in ios/Pods stops
// the run with ENOENT. The leading slash limits each pattern to the generated folder at the root.
// Test names carry no RF or E IDs.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const CONFIG = resolve(__dirname, "../../stryker.config.json");
const config = JSON.parse(readFileSync(CONFIG, "utf8")) as {
  ignorePatterns?: string[];
};

describe("stryker config, folders left out of the sandbox", () => {
  it("leaves out the generated native folders at the root, /ios and /android", () => {
    expect(config.ignorePatterns).toEqual(
      expect.arrayContaining(["/ios", "/android"]),
    );
  });
});
