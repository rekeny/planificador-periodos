// T011 of spec 002, rule 4 of tasks.md (RF-089, RF-090, RF-076): «Limpiar cuadrícula» and its
// confirmation in the assembled match details, with an overtime, at 375 × 667 and 667 × 375 (phone)
// and 1024 × 768 and 768 × 1024 (tablet), and the button reachable by scrolling with the keyboard
// open, as «Borrar partido» is. Jest has no layout engine, so these tests check the configuration;
// the geometry is checked on a device (T020). Same approach as match-details.actions.layout.test.tsx.
import { fireEvent, screen } from "expo-router/testing-library";
import { Platform } from "react-native";

import { openDetailsFromGrid, seedDetails } from "../support/match-details";
import type { MarkSeed } from "../support/match-details-actions";
import {
  dialog,
  hosts,
  pressInDialog,
  rowsOf,
  seedMarks,
} from "../support/match-details-actions";
import {
  CLEAR_BUTTON,
  CLEAR_CONFIRM,
  CLEAR_DIALOG_TEXTS,
  CLEAR_TITLE,
  THREE_X_IN_P1,
  clearButton,
  pressClear,
} from "../support/match-details-clear";
import { KEYBOARD_AWARE, inScroll, structure } from "../support/form-scroll";
import { focusFieldAt, recordKeyboard } from "../support/keyboard-spies";
import { notesField, typeIn } from "../support/new-match-form";
import { dialogTexts } from "../support/match-screen-grid";
import { savedMarks } from "../support/match-session-marks";
import { restoreWindow, setWindow } from "../support/window-size";

// The KeyboardAvoidingView of react-native listens to the keyboard too, so it is replaced by a plain
// view, as match-details.keyboard.test.tsx does: what is left is what the form itself listens to.
jest.mock(
  "react-native/Libraries/Components/Keyboard/KeyboardAvoidingView",
  () => {
    const { View } =
      jest.requireActual<typeof import("react-native")>("react-native");
    const { createElement } =
      jest.requireActual<typeof import("react")>("react");
    return {
      __esModule: true,
      default: (props: { testID?: string; children?: React.ReactNode }) =>
        createElement(View, { testID: props.testID }, props.children),
    };
  },
);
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
jest.mock("@expo/ui/community/datetime-picker", () =>
  jest
    .requireActual<typeof import("../support/date-time-picker-native-double")>(
      "../support/date-time-picker-native-double",
    )
    .nativeDateTimePickerModule(),
);

afterEach(async () => {
  jest.restoreAllMocks();
  await restoreWindow();
});

const SIZES = [
  ["a phone in portrait", { width: 375, height: 667 }],
  ["a phone in landscape", { width: 667, height: 375 }],
  ["a tablet in landscape", { width: 1024, height: 768 }],
  ["a tablet in portrait", { width: 768, height: 1024 }],
] as const;

async function openWithMarks(window?: { width: number; height: number }) {
  const seeded = seedDetails({ overtimeCount: 1 });
  const marks: MarkSeed[] = [...THREE_X_IN_P1, [0, "OT", 1, "starter"]];
  seedMarks(seeded, marks);
  if (window !== undefined) await setWindow(window.width, window.height);
  await openDetailsFromGrid(1);
  return seeded;
}

describe("match details, «Limpiar cuadrícula» and its confirmation in the assembled screen (rule 4)", () => {
  it.each(SIZES)(
    "RF-089 RF-076: on %s every button of the details is drawn once inside the scroll container, and «Limpiar cuadrícula» opens a dialog with its title, «Limpiar» and «Cancelar»",
    async (_name, window) => {
      await openWithMarks(window);
      for (const name of ["Guardar", CLEAR_BUTTON, "Borrar partido"]) {
        expect(inScroll().queryAllByRole("button", { name })).toHaveLength(1);
      }
      expect(clearButton()).toBeEnabled();
      await pressClear();
      expect(hosts()).toHaveLength(1);
      expect(dialog().getByText(CLEAR_TITLE)).toBeTruthy();
      expect(dialog().getByRole("button", { name: "Cancelar" })).toBeTruthy();
      expect(
        dialog().getByRole("button", { name: CLEAR_CONFIRM }),
      ).toBeTruthy();
    },
  );
});

describe("match details, the window changes with the confirmation open (RF-090)", () => {
  it.each([
    ["portrait to landscape", SIZES[0][1], SIZES[1][1]],
    ["landscape to portrait", SIZES[1][1], SIZES[0][1]],
    ["tablet portrait to tablet landscape", SIZES[3][1], SIZES[2][1]],
  ] as const)(
    "RF-090: turning a phone or tablet from %s keeps the confirmation open with «Limpiar» and «Cancelar» reachable, and «Limpiar» still clears",
    async (_name, from, to) => {
      const { db } = await openWithMarks(from);
      await pressClear();
      await setWindow(to.width, to.height);
      expect(hosts()).toHaveLength(1);
      expect(dialogTexts()).toEqual(CLEAR_DIALOG_TEXTS);
      expect(dialog().getByRole("button", { name: "Cancelar" })).toBeTruthy();
      expect(rowsOf(db, 1).marks).toBe(4);
      await pressInDialog(CLEAR_CONFIRM);
      expect(savedMarks(db, 1)).toEqual([]);
    },
  );
});

describe("match details, the clear button and the keyboard (rule 4, RF-076, F-A1)", () => {
  it.each(["ios", "android"] as const)(
    "RF-089 RF-076 F-A1: on %s «Limpiar cuadrícula» is inside the scroll container that keeps taps, so it is reached by scrolling with the keyboard open, and a tap on it opens the confirmation",
    async (os) => {
      jest.replaceProperty(Platform, "OS", os);
      const keyboard = recordKeyboard();
      const seeded = seedDetails();
      seedMarks(seeded, THREE_X_IN_P1);
      await openDetailsFromGrid(1);
      expect(structure()).toEqual(KEYBOARD_AWARE);
      await typeIn(notesField(), "Nota larga");
      focusFieldAt(300);
      keyboard.show();
      expect(
        inScroll().queryByRole("button", { name: CLEAR_BUTTON }),
      ).not.toBeNull();
      await fireEvent.press(clearButton());
      expect(dialog().getByText(CLEAR_TITLE)).toBeTruthy();
      expect(screen).toHavePathname("/matches/1/edit");
    },
  );
});
