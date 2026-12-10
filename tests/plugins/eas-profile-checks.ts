// Pure checkers for the EAS build configuration (SMALL-23, ADR-009, RF-011). They take a parsed
// eas.json or app.json and return a list of problems, so a test can assert "no problems" on the real
// files and "this problem" on a deliberately broken one. This file holds no test calls.
//
// How `extends` and the platform blocks are read (a deliberately strict reading of EAS):
// - a profile is resolved from the base of its `extends` chain down to itself; a key set by a
//   child replaces the same key of its parent as a whole, so a child that sets `env` without
//   APP_VARIANT drops the inherited one;
// - `android` and `ios` are merged one level, key by key, in the same way;
// - for one platform, a key inside `android` / `ios` overrides the same key of the profile, and
//   `android.env` replaces the profile `env` as a whole for Android builds.

export type Json = Record<string, unknown>;

const PLATFORMS = ["android", "ios"] as const;
type Platform = (typeof PLATFORMS)[number];

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asObject = (value: unknown): Json => (isObject(value) ? value : {});

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

interface Resolved {
  readonly profile: Json;
  readonly problem?: undefined;
}
interface Unresolved {
  readonly profile?: undefined;
  readonly problem: string;
}

function mergeProfiles(base: Json, child: Json): Json {
  const result: Json = { ...base, ...child };
  delete result.extends;
  for (const platform of PLATFORMS) {
    const inherited = base[platform];
    const own = child[platform];
    if (isObject(inherited) && isObject(own))
      result[platform] = { ...inherited, ...own };
  }
  return result;
}

/** The profile `name` with its whole `extends` chain applied, or why it cannot be resolved. */
export function resolveProfile(eas: Json, name: string): Resolved | Unresolved {
  const build = asObject(eas.build);
  const seen: string[] = [];
  const chain: Json[] = [];
  let current: string | undefined = name;
  while (current !== undefined) {
    if (seen.includes(current))
      return {
        problem: `profile "${name}" extends in a cycle (${[...seen, current].join(" -> ")})`,
      };
    seen.push(current);
    const profile: unknown = build[current];
    if (!isObject(profile))
      return {
        problem:
          current === name
            ? `profile "${name}" does not exist`
            : `profile "${name}" extends "${current}", which does not exist`,
      };
    chain.unshift(profile);
    const parent: unknown = profile.extends;
    if (parent !== undefined && typeof parent !== "string")
      return {
        problem: `profile "${current}" has an extends that is not text`,
      };
    current = parent;
  }
  return { profile: chain.reduce(mergeProfiles, {}) };
}

/** The value of `key` for `platform`: the platform block wins over the profile itself. */
function effective(profile: Json, platform: Platform, key: string): unknown {
  const own = asObject(profile[platform])[key];
  return own !== undefined ? own : profile[key];
}

/** The `env` a build of `name` gets on `platform`, or why the profile cannot be resolved. */
export function profileEnv(eas: Json, name: string, platform: Platform): Json {
  const resolved = resolveProfile(eas, name);
  if (resolved.problem !== undefined) throw new Error(resolved.problem);
  return asObject(effective(resolved.profile, platform, "env"));
}

const isDevelopment = (profile: Json, platform: Platform): boolean =>
  effective(profile, platform, "developmentClient") === true;

/**
 * What is wrong with the APP_VARIANT of the build profiles: every profile that is not for
 * development (it does not set `developmentClient: true`, after resolving `extends`) must set it to
 * exactly "production" on each platform. app.config.js blocks INTERNET only for that exact value, so
 * a profile without it would ship the permission silently (SEC-D2-7, RF-011).
 */
export function appVariantProblems(eas: Json): string[] {
  const names = Object.keys(asObject(eas.build));
  if (names.length === 0) return ["eas.json has no build profiles"];
  const problems: string[] = [];
  for (const name of names) {
    const resolved = resolveProfile(eas, name);
    if (resolved.problem !== undefined) {
      problems.push(resolved.problem);
      continue;
    }
    for (const platform of PLATFORMS) {
      if (isDevelopment(resolved.profile, platform)) continue;
      const env = asObject(effective(resolved.profile, platform, "env"));
      if (env.APP_VARIANT !== "production")
        problems.push(
          `profile "${name}" (${platform}) sets APP_VARIANT to ${JSON.stringify(env.APP_VARIANT)}, not "production"`,
        );
    }
  }
  return problems;
}

/** What is wrong with `cli.appVersionSource`: the versionCode must be kept by EAS ("remote"). */
export function appVersionSourceProblems(eas: Json): string[] {
  const source = asObject(eas.cli).appVersionSource;
  return source === "remote"
    ? []
    : [`cli.appVersionSource is ${JSON.stringify(source)}, not "remote"`];
}

// Keys that change what is built or how it is signed (SEC-S23-5). Each maps to the values that keep
// the default behaviour; `undefined` is the key being absent. The production profile may set a key
// only to one of them, on either platform.
const DEFAULT_ONLY: Readonly<Record<string, readonly unknown[]>> = {
  gradleCommand: [undefined],
  prebuildCommand: [undefined],
  credentialsSource: [undefined, "remote"],
  distribution: [undefined, "store"],
};

/** What the production profile sets that replaces the default build command, signing or channel. */
function buildOverrideProblems(profile: Json): string[] {
  const problems: string[] = [];
  for (const platform of PLATFORMS)
    for (const [key, allowed] of Object.entries(DEFAULT_ONLY)) {
      const value = effective(profile, platform, key);
      if (!allowed.includes(value))
        problems.push(
          `production (${platform}) sets ${key} to ${JSON.stringify(value)}, which changes what is built or how it is signed`,
        );
    }
  return problems;
}

/** What is wrong with the `production` profile and the `cli` block that ADR-009 requires. */
export function productionProblems(eas: Json): string[] {
  const problems = appVersionSourceProblems(eas);
  const requireCommit = asObject(eas.cli).requireCommit;
  if (requireCommit !== true)
    problems.push(
      `cli.requireCommit is ${JSON.stringify(requireCommit)}, not true`,
    );
  const resolved = resolveProfile(eas, "production");
  if (resolved.problem !== undefined) return [...problems, resolved.problem];
  const { profile } = resolved;
  const buildType = effective(profile, "android", "buildType");
  if (buildType !== "apk")
    problems.push(
      `production android.buildType is ${JSON.stringify(buildType)}, not "apk"`,
    );
  const autoIncrement = effective(profile, "android", "autoIncrement");
  if (autoIncrement !== true)
    problems.push(
      `production autoIncrement is ${JSON.stringify(autoIncrement)}, not true`,
    );
  if (isDevelopment(profile, "android"))
    problems.push("production sets developmentClient to true");
  return [...problems, ...buildOverrideProblems(profile)];
}

/** The versionCode is kept by EAS: app.json must not carry `android.versionCode` at all. */
export function versionCodeProblems(app: Json): string[] {
  const android = asObject(asObject(app.expo).android);
  return "versionCode" in android
    ? [
        `app.json android.versionCode is set (${JSON.stringify(android.versionCode)})`,
      ]
    : [];
}

/** The app.json `version` must be MAJOR.MINOR.PATCH, with no prefix, suffix or leading zeros. */
export function versionFormatProblems(app: Json): string[] {
  const version = asObject(app.expo).version;
  return typeof version === "string" && SEMVER.test(version)
    ? []
    : [`app.json version is ${JSON.stringify(version)}, not MAJOR.MINOR.PATCH`];
}
