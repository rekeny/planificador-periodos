/// <reference types="node" />
// Tests of the camera permission text and of the absence of the microphone one (T014, RF-118,
// RF-119; ADR-010, decision 6): the real app.json, and the Info.plist that the real expo-camera
// plugin writes on a temporary project. The Android half is in camera-permissions-android.test.ts.
import {
  blockedOf,
  evaluateAppConfig,
  readAppJsonExpo,
  type Expo,
} from "./blocked-permissions-project";
import {
  CAMERA_KEY,
  INFO_PLIST,
  MICROPHONE_KEY,
  PERMISSION_TEXT,
  RECORD_AUDIO,
  cameraConfigProblems,
  cameraEntries,
  cameraProject,
  plistValues,
  prebuildCamera,
  withCameraEntries,
  type Options,
} from "./camera-project";
import { read, removeProjects } from "./plugin-project";

afterEach(removeProjects);

const VARIANTS = [undefined, "production"];

const OPTIONS: Options = {
  cameraPermission: PERMISSION_TEXT,
  microphonePermission: false,
  recordAudioAndroid: false,
};
/** The real config with its camera entry set to what T014 requires, plus `changes`. */
const configWith = (changes: Options): Expo =>
  withCameraEntries(evaluateAppConfig(undefined), { ...OPTIONS, ...changes });
const without = (option: string): Expo => {
  const options = { ...OPTIONS };
  delete options[option];
  return withCameraEntries(evaluateAppConfig(undefined), options);
};

const unblocked = (config: Expo): Expo => ({
  ...config,
  android: { ...config.android, blockedPermissions: [] },
});

async function prebuilt(config?: Expo, variant?: string): Promise<string> {
  const project = cameraProject();
  await prebuildCamera(project, { config, variant });
  return project;
}

describe("camera configuration, app.json", () => {
  it("RF-118 RF-119: app.json lists expo-camera once, with the text of the spec and neither microphone nor audio recording", () => {
    expect(cameraEntries(readAppJsonExpo())).toEqual([
      {
        cameraPermission: PERMISSION_TEXT,
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ]);
  });

  it("RF-118 RF-119: app.json blocks android.permission.RECORD_AUDIO", () => {
    expect(blockedOf(readAppJsonExpo())).toContain(RECORD_AUDIO);
  });

  it.each(VARIANTS)(
    "RF-118 RF-119: with APP_VARIANT=%j the camera configuration has no problem",
    (variant) => {
      expect(cameraConfigProblems(evaluateAppConfig(variant))).toEqual([]);
    },
  );
});

describe("camera permission text, generated Info.plist", () => {
  describe("happy path", () => {
    it.each(VARIANTS)(
      "RF-119: with APP_VARIANT=%j NSCameraUsageDescription is the text of the spec, once and with its accents",
      async (variant) => {
        const project = await prebuilt(undefined, variant);

        expect(plistValues(project, CAMERA_KEY)).toEqual([PERMISSION_TEXT]);
        expect(read(project, INFO_PLIST)).toContain("La cámara solo");
        expect(read(project, INFO_PLIST)).toContain("el código de");
      },
    );

    it.each(VARIANTS)(
      "RF-119: with APP_VARIANT=%j there is no NSMicrophoneUsageDescription",
      async (variant) => {
        const project = await prebuilt(undefined, variant);

        expect(read(project, INFO_PLIST)).not.toContain(MICROPHONE_KEY);
      },
    );
  });

  describe("sequences", () => {
    it("RF-119: a second prebuild over the result leaves one NSCameraUsageDescription, the same Info.plist and no microphone key", async () => {
      const project = await prebuilt();
      const first = read(project, INFO_PLIST);

      await prebuildCamera(project);

      expect(read(project, INFO_PLIST)).toBe(first);
      expect(plistValues(project, CAMERA_KEY)).toEqual([PERMISSION_TEXT]);
      expect(first).not.toContain(MICROPHONE_KEY);
    });

    it("RF-119: a project prebuilt before with the plugin's default texts ends with the text of the spec and no microphone key", async () => {
      const project = cameraProject({
        [CAMERA_KEY]: "Allow $(PRODUCT_NAME) to access your camera",
        [MICROPHONE_KEY]: "Allow $(PRODUCT_NAME) to access your microphone",
      });

      await prebuildCamera(project);

      expect(plistValues(project, CAMERA_KEY)).toEqual([PERMISSION_TEXT]);
      expect(plistValues(project, MICROPHONE_KEY)).toEqual([]);
    });
  });

  describe("mistakes: the checks see a configuration that drifts", () => {
    it("RF-119: the checks accept the configuration they ask for", () => {
      expect(cameraConfigProblems(configWith({}))).toEqual([]);
    });

    it.each([
      ["one accent missing", PERMISSION_TEXT.replace("cámara", "camara")],
      ["one letter changed", PERMISSION_TEXT.replace("solo", "sólo")],
      ["no full stop", PERMISSION_TEXT.slice(0, -1)],
      ["a space at the end", `${PERMISSION_TEXT} `],
    ])(
      "RF-119: a cameraPermission with %s is reported, and it is what Info.plist would say",
      async (_name, text) => {
        const config = configWith({ cameraPermission: text });

        expect(cameraConfigProblems(config)).toEqual([
          "cameraPermission is not the text of the spec",
        ]);
        const project = await prebuilt(config);
        expect(plistValues(project, CAMERA_KEY)).not.toEqual([PERMISSION_TEXT]);
      },
    );

    it("RF-119: without microphonePermission false the checks report it, and Info.plist gets a microphone text", async () => {
      const config = without("microphonePermission");

      expect(cameraConfigProblems(config)).toEqual([
        "microphonePermission is not false",
      ]);
      const project = await prebuilt(config);
      expect(plistValues(project, MICROPHONE_KEY)).toHaveLength(1);
    });

    it.each([
      [
        "a microphone text",
        () => configWith({ microphonePermission: "Micrófono" }),
        "microphonePermission is not false",
      ],
      [
        "no recordAudioAndroid",
        () => without("recordAudioAndroid"),
        "recordAudioAndroid is not false",
      ],
      [
        "recordAudioAndroid true",
        () => configWith({ recordAudioAndroid: true }),
        "recordAudioAndroid is not false",
      ],
      [
        "the barcode scanner off",
        () => configWith({ barcodeScannerEnabled: false }),
        "barcodeScannerEnabled is false",
      ],
      [
        "no entry",
        () => withCameraEntries(evaluateAppConfig(undefined)),
        "expo-camera is listed 0 times",
      ],
      [
        "two entries",
        () => withCameraEntries(evaluateAppConfig(undefined), OPTIONS, OPTIONS),
        "expo-camera is listed 2 times",
      ],
      [
        "RECORD_AUDIO not blocked",
        () => unblocked(configWith({})),
        "RECORD_AUDIO is not blocked",
      ],
    ])("RF-119: a configuration with %s is reported", (_name, build, said) => {
      expect(cameraConfigProblems(build())).toContain(said);
    });
  });
});
