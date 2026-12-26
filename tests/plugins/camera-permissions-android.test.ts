/// <reference types="node" />
// Tests of the Android permissions once the camera is in (T014, RF-117, RF-119, E-069; ADR-010):
// CAMERA asked, RECORD_AUDIO never, INTERNET still removed from the production build. The real
// app.json, app.config.js and expo-camera plugin run on a temporary project.
import {
  ALWAYS_BLOCKED,
  INTERNET,
  TOOLS_NAMESPACE,
  entriesFor,
  evaluateAppConfig,
  usesPermissions,
  type Expo,
} from "./blocked-permissions-project";
import {
  CAMERA,
  RECORD_AUDIO,
  cameraEntries,
  cameraProject,
  plistValues,
  prebuildCamera,
  withCameraEntries,
  CAMERA_KEY,
  type Options,
  type Prebuild,
} from "./camera-project";
import { MANIFEST, read, removeProjects, snapshot } from "./plugin-project";

afterEach(removeProjects);

const PLAIN = { name: CAMERA, node: undefined };
const removed = (name: string) => ({ name, node: "remove" });

async function manifestOf(options: Prebuild = {}): Promise<string> {
  const project = cameraProject();
  await prebuildCamera(project, options);
  return read(project, MANIFEST);
}
/** The permissions the built app would ask for: every tag that is not a removal. */
const asked = (manifest: string): (string | undefined)[] =>
  usesPermissions(manifest)
    .filter(({ node }) => node !== "remove")
    .map(({ name }) => name)
    .sort();
/** The real config with the options of its camera entry changed by `change`. */
const changed = (change: (options: Options) => Options): Expo => {
  const config = evaluateAppConfig(undefined);
  return withCameraEntries(config, change(cameraEntries(config)[0] ?? {}));
};
const byDefault = (): Expo =>
  changed((options) => {
    const rest = { ...options };
    delete rest.recordAudioAndroid;
    return rest;
  });

describe("camera permissions, generated Android manifest", () => {
  describe("happy path", () => {
    it("RF-117 RF-119: CAMERA is asked once and RECORD_AUDIO is only the removal entry of blockedPermissions", async () => {
      const manifest = await manifestOf();

      expect(entriesFor(manifest, CAMERA)).toEqual([PLAIN]);
      expect(entriesFor(manifest, RECORD_AUDIO)).toEqual([
        removed(RECORD_AUDIO),
      ]);
      expect(manifest).toContain(
        `<uses-permission android:name="${RECORD_AUDIO}" tools:node="remove"/>`,
      );
      expect(manifest).toContain(TOOLS_NAMESPACE);
    });

    it("RF-117 E-069: with APP_VARIANT=production the app asks for CAMERA and nothing else", async () => {
      const manifest = await manifestOf({ variant: "production" });

      expect(asked(manifest)).toEqual([CAMERA]);
      expect(entriesFor(manifest, INTERNET)).toEqual([removed(INTERNET)]);
      expect(entriesFor(manifest, RECORD_AUDIO)).toEqual([
        removed(RECORD_AUDIO),
      ]);
    });

    it("RF-117 E-069: with the development config INTERNET is not removed, and CAMERA is the only other permission asked", async () => {
      const manifest = await manifestOf();

      expect(entriesFor(manifest, INTERNET)).toEqual([
        { name: INTERNET, node: undefined },
      ]);
      expect(asked(manifest)).toEqual([CAMERA, INTERNET]);
    });
  });

  describe("boundaries: the camera plugin alone", () => {
    it("RF-119: with the options of app.json it adds CAMERA and no RECORD_AUDIO at all", async () => {
      const manifest = await manifestOf({ blocked: false });

      expect(entriesFor(manifest, CAMERA)).toEqual([PLAIN]);
      expect(entriesFor(manifest, RECORD_AUDIO)).toEqual([]);
    });

    it("RF-119: control, with recordAudioAndroid left at its default it does add RECORD_AUDIO", async () => {
      const manifest = await manifestOf({
        blocked: false,
        config: byDefault(),
      });

      expect(entriesFor(manifest, RECORD_AUDIO)).toEqual([
        { name: RECORD_AUDIO, node: undefined },
      ]);
    });

    it("RF-117 RF-119: if the plugin did ask for RECORD_AUDIO, blockedPermissions would still remove it", async () => {
      const manifest = await manifestOf({ config: byDefault() });

      expect(entriesFor(manifest, RECORD_AUDIO)).toEqual([
        removed(RECORD_AUDIO),
      ]);
    });
  });

  describe("odd data", () => {
    it.each(["", "staging", "Production"])(
      "RF-117 E-069: APP_VARIANT=%j is not a production build: INTERNET stays, CAMERA is asked and RECORD_AUDIO is removed",
      async (variant) => {
        const manifest = await manifestOf({ variant });

        expect(entriesFor(manifest, INTERNET)).toEqual([
          { name: INTERNET, node: undefined },
        ]);
        expect(entriesFor(manifest, CAMERA)).toEqual([PLAIN]);
        expect(entriesFor(manifest, RECORD_AUDIO)).toEqual([
          removed(RECORD_AUDIO),
        ]);
      },
    );
  });

  describe("sequences", () => {
    it.each([
      [undefined, [...ALWAYS_BLOCKED]],
      ["production", [...ALWAYS_BLOCKED, INTERNET]],
    ])(
      "RF-119: with APP_VARIANT=%j a second prebuild leaves one CAMERA, one NSCameraUsageDescription and one removal per blocked permission",
      async (variant, blocked) => {
        const project = cameraProject();
        await prebuildCamera(project, { variant });
        const first = snapshot(project);

        await prebuildCamera(project, { variant });

        const manifest = read(project, MANIFEST);
        expect(entriesFor(manifest, CAMERA)).toEqual([PLAIN]);
        expect(plistValues(project, CAMERA_KEY)).toHaveLength(1);
        expect(
          usesPermissions(manifest).filter(({ node }) => node === "remove"),
        ).toEqual(expect.arrayContaining(blocked.map(removed)));
        expect(
          usesPermissions(manifest).filter(({ node }) => node === "remove"),
        ).toHaveLength(blocked.length);
        expect(snapshot(project)).toEqual(first);
      },
    );

    it("RF-119: a project prebuilt before with RECORD_AUDIO asked ends with only its removal", async () => {
      const project = cameraProject();
      await prebuildCamera(project, { config: byDefault(), blocked: false });

      await prebuildCamera(project);

      expect(entriesFor(read(project, MANIFEST), RECORD_AUDIO)).toEqual([
        removed(RECORD_AUDIO),
      ]);
    });
  });
});
