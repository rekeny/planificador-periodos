/// <reference types="node" />
// SEC-003-02 (RF-117; ADR-010): expo.camera.document-scanner-enabled=false only counts when Gradle
// builds expo-camera from source. By default it takes the AAR the package ships precompiled, whose
// POM always brings the document scanner, and never reads expo-camera's build.gradle. Here the
// installed expo-modules-autolinking is asked, with the command Gradle runs, what it resolves for
// this repository, and its Gradle plugin's rule is applied to the answer. No Gradle runs: only a
// build shows the APK.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { evaluateAppConfig } from "./blocked-permissions-project";
import { ROOT, removeProjects } from "./plugin-project";
import {
  BARCODE_KEY,
  gradleValues,
  nativeProject,
  prebuildNative,
} from "./unused-camera-libraries-project";

afterEach(removeProjects);

const CAMERA = "expo-camera";
const SCANNER = "play-services-mlkit-document-scanner";

interface Project {
  readonly name: string;
  readonly sourceDir: string;
  readonly publication?: {
    readonly groupId: string;
    readonly artifactId: string;
    readonly version: string;
    readonly repository: string;
  };
}

interface Resolved {
  readonly configuration?: { readonly buildFromSource?: string[] };
  readonly modules: { readonly projects?: Project[] }[];
}

let resolved: Resolved;

beforeAll(() => {
  // The command of AutolinkingCommandBuilder.kt, run where Gradle's settings run it.
  const output = execFileSync(
    process.execPath,
    [
      "--no-warnings",
      "--eval",
      "require('expo/bin/autolinking')",
      "expo-modules-autolinking",
      "resolve",
      "--platform",
      "android",
      "--json",
    ],
    { cwd: ROOT, encoding: "utf8", timeout: 60000 },
  );
  resolved = JSON.parse(output) as Resolved;
});

const projects = (): Project[] =>
  resolved.modules.flatMap((module) => module.projects ?? []);

function cameraProjectResolved(): Project {
  const found = projects().filter((project) => project.name === CAMERA);
  expect(found).toHaveLength(1);
  return found[0] as Project;
}

/** Kotlin's `Regex.matches`, as SettingsManager.kt uses it: the whole project name. */
const forcedFromSource = (name: string): boolean =>
  (resolved.configuration?.buildFromSource ?? []).some((pattern) =>
    new RegExp(`^(?:${pattern})$`).test(name),
  );

/** SettingsManager.kt, for a project with a local repository and no script of its own. */
const usesPublication = (project: Project): boolean =>
  project.publication !== undefined &&
  !forcedFromSource(project.name) &&
  existsSync(join(project.sourceDir, "..", project.publication.repository));

describe("expo-camera on Android, what the installed packages do", () => {
  it("RF-117 SEC-003-02: the precompiled publication of expo-camera brings the document scanner and ML Kit's barcode reading", () => {
    const { publication, sourceDir } = cameraProjectResolved();
    if (publication === undefined) throw new Error("no publication");
    const { groupId, artifactId, version, repository } = publication;
    const pom = readFileSync(
      join(
        sourceDir,
        "..",
        repository,
        ...groupId.split("."),
        artifactId,
        version,
        `${artifactId}-${version}.pom`,
      ),
      "utf8",
    );

    expect(pom).toContain(`<artifactId>${SCANNER}</artifactId>`);
    expect(pom).toContain("<artifactId>barcode-scanning</artifactId>");
  });

  it("RF-117 SEC-003-02: the Gradle plugin takes the publication unless a buildFromSource pattern matches the whole project name", () => {
    const settings = readFileSync(
      join(
        ROOT,
        "node_modules/expo-modules-autolinking/android/expo-gradle-plugin",
        "expo-autolinking-settings-plugin/src/main/kotlin/expo/modules/plugin",
        "SettingsManager.kt",
      ),
      "utf8",
    );

    expect(settings).toMatch(
      /config\.configuration\.buildFromSourceRegex\.any \{\s*it\.matches\(project\.name\)/,
    );
    expect(settings).toMatch(
      /shouldUsePublication =\s*!forceBuildFromSource &&/,
    );
  });
});

describe("expo-camera on Android, what this repository resolves", () => {
  it("RF-117 SEC-003-02: expo-camera is built from source, so its build.gradle reads the property, and not taken precompiled", () => {
    expect(usesPublication(cameraProjectResolved())).toBe(false);
  });

  it("RF-117 SEC-003-02: expo-camera is the only library forced to build from source", () => {
    const forced = projects()
      .map((project) => project.name)
      .filter(forcedFromSource);

    expect(forced).toEqual([CAMERA]);
  });

  it.each([undefined, "production"])(
    "RF-117 SEC-003-02: with APP_VARIANT=%j nothing writes the Gradle property that would leave ML Kit out of a build from source",
    async (variant) => {
      const project = nativeProject();

      await prebuildNative(project, evaluateAppConfig(variant));

      expect(gradleValues(project, BARCODE_KEY)).toEqual([]);
    },
  );
});
