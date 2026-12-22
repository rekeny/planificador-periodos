// Test double of expo-camera and of what the camera reader listens to (T017; rule 12 of tasks.md of
// spec 003). This file holds no test calls, and it does not import expo-camera (the source rule of
// ADR-010). A test file puts it in place of the package with
// `jest.mock("expo-camera", () => jest.requireActual("<path>/camera-double"))`, calls
// `camera.reset()` before each test and `jest.restoreAllMocks()` after it.
//
// The permission hook is the real one of Expo (`createPermissionHook`, which expo-camera uses too),
// over a system permission that the test sets: the status is `null` until the first read answers.
// `CameraView` draws a plain view and records its last props. `reset()` also takes over
// `AppState.addEventListener`, so that `appState()` reaches the listeners still registered.
import { act } from "@testing-library/react-native";
import {
  createPermissionHook,
  PermissionStatus,
  type PermissionResponse,
} from "expo";
import {
  createElement,
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  AppState,
  View,
  type AppStateStatus,
  type StyleProp,
  type ViewStyle,
} from "react-native";

export type Answer = "undetermined" | "granted" | "denied";

export interface CameraProps {
  readonly facing?: string;
  readonly barcodeScannerSettings?: unknown;
  readonly onBarcodeScanned?: (result: { type: string; data: string }) => void;
  readonly onMountError?: (event: { message: string }) => void;
  readonly style?: StyleProp<ViewStyle>;
  readonly accessible?: boolean;
  readonly accessibilityLabel?: string;
  readonly children?: ReactNode;
}

interface Held {
  /** Lets the answer that is waiting arrive. */
  readonly release: () => Promise<void>;
}

let system: PermissionResponse;
let dialogAnswer: Answer;
let readGate: Promise<unknown> | null;
let requestGate: Promise<unknown> | null;
let requests = 0;
let reads = 0;
let views: { props: CameraProps }[] = [];
let listeners: ((state: AppStateStatus) => void)[] = [];

function response(status: Answer, canAskAgain = true): PermissionResponse {
  return {
    status: status as PermissionStatus,
    granted: status === "granted",
    canAskAgain,
    expires: "never",
  };
}

async function read(): Promise<PermissionResponse> {
  reads += 1;
  if (readGate !== null) await readGate;
  return { ...system };
}

async function request(): Promise<PermissionResponse> {
  requests += 1;
  if (requestGate !== null) await requestGate;
  // The system remembers what the coach answered.
  system = response(dialogAnswer);
  return { ...system };
}

export const useCameraPermissions = createPermissionHook({
  getMethod: read,
  requestMethod: request,
});

export function CameraView(props: CameraProps): ReactElement {
  const record = useRef({ props });
  useLayoutEffect(() => {
    record.current.props = props;
  });
  useLayoutEffect(() => {
    const view = record.current;
    views.push(view);
    return () => {
      views = views.filter((other) => other !== view);
    };
  }, []);
  // The callbacks stay out of the host view, so that only `show` and `failMount` can call them.
  const { onBarcodeScanned, onMountError, children, ...host } = props;
  return createElement(View, { testID: "camera-view", ...host }, children);
}

function mountedView(): CameraProps {
  const [view, ...others] = views;
  if (view === undefined) throw new Error("No camera view is mounted");
  if (others.length > 0)
    throw new Error("More than one camera view is mounted");
  return view.props;
}

function hold(
  set: (gate: Promise<unknown> | null) => void,
): Held & { gate: Promise<unknown> } {
  let open: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    open = resolve;
  });
  set(gate);
  return {
    gate,
    release: async () => {
      set(null);
      await act(async () => open());
    },
  };
}

export const camera = {
  /** What the system answers from now on, as when the coach changes it in the settings. */
  setPermission(status: Answer, options?: { canAskAgain: boolean }): void {
    system = response(status, options?.canAskAgain);
  },
  /** What the coach answers to the system's question. */
  answerRequestWith(status: Answer): void {
    dialogAnswer = status;
  },
  /** The next reads of the permission wait until `release`. */
  holdRead: (): Held => hold((gate) => (readGate = gate)),
  /** The system's question stays open until `release`. */
  holdRequest: (): Held => hold((gate) => (requestGate = gate)),
  requests: (): number => requests,
  reads: (): number => reads,
  views: (): number => views.length,
  /** The last props of the one mounted camera view. */
  props: mountedView,
  /**
   * The camera reads `data`. It fails when no view is mounted or the view is not reading, so a test
   * cannot show a code by mistake to a reader that would not get it. Every call delivers: the real
   * view drops an identical event within 500 ms, which the double leaves out.
   */
  async show(data: string): Promise<void> {
    const { onBarcodeScanned } = mountedView();
    if (onBarcodeScanned === undefined) {
      throw new Error("The camera view is not reading (no onBarcodeScanned)");
    }
    await act(async () => onBarcodeScanned({ type: "qr", data }));
  },
  /** The camera preview cannot start. */
  async failMount(message: string): Promise<void> {
    const { onMountError } = mountedView();
    if (onMountError === undefined) {
      throw new Error("The camera view has no onMountError");
    }
    await act(async () => onMountError({ message }));
  },
  async appState(state: AppStateStatus): Promise<void> {
    await act(async () => listeners.forEach((listener) => listener(state)));
  },
  /** How many `AppState` `change` listeners are registered now. */
  appStateListeners: (): number => listeners.length,
  /** Permission granted, nothing held, nothing counted, no view and no listener. */
  reset(): void {
    system = response("granted");
    dialogAnswer = "granted";
    readGate = null;
    requestGate = null;
    requests = 0;
    reads = 0;
    views = [];
    listeners = [];
    // Jest's AppState is already a mock function, so this gives it an implementation; each test
    // file has its own copy and every `reset()` sets it again.
    jest
      .spyOn(AppState, "addEventListener")
      .mockImplementation((type, listener) => {
        const heard = listener as (state: AppStateStatus) => void;
        if (type === "change") listeners.push(heard);
        return {
          remove: () => {
            listeners = listeners.filter((other) => other !== heard);
          },
        };
      });
  },
};
