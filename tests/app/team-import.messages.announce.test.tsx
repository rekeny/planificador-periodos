// T029 of spec 003 (RF-121, RF-122, E-100, D129): VoiceOver and TalkBack announce a message over the
// reader when it appears on screen, saying exactly the message shown. The same message still on
// screen does not appear again; the other one replacing it does. Nothing is announced yet: red.
import { act } from "expo-router/testing-library";
import { AccessibilityInfo, Platform } from "react-native";

import type { AppDatabase } from "@/data/database-types";
import { camera } from "../support/camera-double";
import {
  CADETE_B,
  codeFor,
  DAMAGED,
  ELEVEN,
  NUMBER_07,
  VERSION_2,
  WEB_ADDRESS,
} from "../support/team-import-fixtures";
import {
  expectMessage,
  expectReaderOpen,
  NEWER_VERSION,
  NOT_A_TEAM,
} from "../support/team-import-messages";
import { newDevice, openImport } from "../support/team-import-screen";
import { dumpOf, saveSharedTeam } from "../support/team-share-fixtures";

jest.mock("expo-camera", () => jest.requireActual("../support/camera-double"));
jest.mock("expo-sqlite", () => {
  throw new Error("expo-sqlite was loaded in Jest");
});
jest.mock("@/data/database", () =>
  jest
    .requireActual<typeof import("../support/mock-database")>(
      "../support/mock-database",
    )
    .mockDatabaseModule(),
);
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hideAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/database-ready", () => ({
  initializeDatabase: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/state/app-stores", () =>
  jest
    .requireActual<typeof import("../support/mock-app-stores")>(
      "../support/mock-app-stores",
    )
    .mockAppStoresModule(),
);

let db: AppDatabase;
let said: jest.SpyInstance;

beforeEach(() => {
  db = newDevice();
  saveSharedTeam(db, CADETE_B);
  said = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
  said.mockClear();
});
afterEach(() => {
  jest.restoreAllMocks();
});

const announced = (): unknown[] => said.mock.calls.map(([text]) => text);

const KINDS: [string, string, string][] = [
  ["a web address", WEB_ADDRESS, NOT_A_TEAM],
  ["a code of version 2", VERSION_2, NEWER_VERSION],
];

describe("import screen, the announcement of a message", () => {
  it.each(KINDS)(
    "RF-121 RF-122 E-100: nothing is announced when the reader opens; %s announces the message shown, once and word for word, and creates nothing with the reader open",
    async (_what, code, message) => {
      await openImport();
      const before = dumpOf(db);
      expect(announced()).toEqual([]);
      await camera.show(code);
      expectMessage(message);
      expect(announced()).toEqual([message]);
      expectReaderOpen();
      expect(dumpOf(db)).toEqual(before);
    },
  );

  it.each(KINDS)(
    "RF-121 RF-122 E-100: on Android too (TalkBack), %s announces the message shown",
    async (_what, code, message) => {
      await openImport();
      jest.replaceProperty(Platform, "OS", "android");
      await camera.show(code);
      expectMessage(message);
      expect(announced()).toEqual([message]);
    },
  );
});

describe("import screen, the same message still on screen", () => {
  it.each(KINDS)(
    "RF-121 RF-122 E-100: %s in front of the camera, read 60 times, is announced once",
    async (_what, code, message) => {
      await openImport();
      for (let frame = 0; frame < 60; frame += 1) await camera.show(code);
      expectMessage(message);
      expect(announced()).toEqual([message]);
    },
  );

  it.each(KINDS)(
    "RF-121 RF-122 E-100: two readings of %s that arrive before the screen is drawn again announce it once",
    async (_what, code, message) => {
      await openImport();
      const { onBarcodeScanned } = camera.props();
      await act(async () => {
        onBarcodeScanned?.({ type: "qr", data: code });
        onBarcodeScanned?.({ type: "qr", data: code });
      });
      expectMessage(message);
      expect(announced()).toEqual([message]);
    },
  );

  it.each([
    [
      "a web address, a damaged code, the number «07» and an empty text",
      [WEB_ADDRESS, DAMAGED, NUMBER_07, "", WEB_ADDRESS],
      NOT_A_TEAM,
    ],
    [
      "codes of versions 2 and 3",
      [VERSION_2, "PLANPER:3:00000000:[]", VERSION_2],
      NEWER_VERSION,
    ],
  ])(
    "RF-121 RF-122 E-100: %s leave the same message on screen, announced once",
    async (_what, codes, message) => {
      await openImport();
      for (const code of codes) {
        await camera.show(code);
        expectMessage(message);
      }
      expect(announced()).toEqual([message]);
    },
  );
});

describe("import screen, one message replacing the other", () => {
  it("RF-121 RF-122 E-100: each time the message changes, the new one is announced, and only then", async () => {
    await openImport();
    await camera.show(WEB_ADDRESS);
    await camera.show(WEB_ADDRESS);
    expect(announced()).toEqual([NOT_A_TEAM]);
    await camera.show(VERSION_2);
    await camera.show(VERSION_2);
    expect(announced()).toEqual([NOT_A_TEAM, NEWER_VERSION]);
    await camera.show(DAMAGED);
    expectMessage(NOT_A_TEAM);
    expect(announced()).toEqual([NOT_A_TEAM, NEWER_VERSION, NOT_A_TEAM]);
  });

  it("RF-121 E-100: what the camera read is never announced, only the fixed message", async () => {
    await openImport();
    await camera.show("https://example.com/?nombre=Ana");
    await camera.show(codeFor(ELEVEN).replace("Mateo", "Secreta"));
    expectMessage(NOT_A_TEAM);
    expect(announced()).toEqual([NOT_A_TEAM]);
  });
});
