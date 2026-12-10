/// <reference types="node" />
// Fixtures for the tests of the EAS production profile (SMALL-23, ADR-009): the real eas.json and
// app.json, and builders of configs shaped like them, to break one key at a time. This file holds no
// test calls.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type Json } from "./eas-profile-checks";
import { ROOT } from "./plugin-project";

const EAS_FILE = join(ROOT, "eas.json");

/** The real eas.json. Fails with a clear assertion while the file does not exist yet. */
export function readEasJson(): Json {
  expect(existsSync(EAS_FILE)).toBe(true);
  return JSON.parse(readFileSync(EAS_FILE, "utf8")) as Json;
}

export const readAppJson = (): Json =>
  JSON.parse(readFileSync(join(ROOT, "app.json"), "utf8")) as Json;

export const VARIANT = { APP_VARIANT: "production" };
export const CLI = { appVersionSource: "remote", requireCommit: true };

/** The production profile as ADR-009 describes it, with `extra` keys replacing its own. */
export const production = (extra: Json = {}): Json => ({
  env: VARIANT,
  autoIncrement: true,
  android: { buildType: "apk" },
  ...extra,
});

/** An eas.json shaped like the real one, with `build` and `cli` keys replaced by the arguments. */
export const eas = (
  build: Json = { production: production() },
  cli: Json = {},
): Json => ({
  cli: { ...CLI, ...cli },
  build,
});

/** An app.json with `expo` as given. */
export const app = (expo: Json): Json => ({ expo });
