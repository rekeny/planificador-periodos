// Steps of the tests of the links the app receives while it is running (SMALL-12). This file holds
// no test calls. Jest has no native linking: the test file mocks `expo-linking` with
// `mockLinkingModule()`, which keeps the "url" listeners the app registers (Expo Router's one), so
// that `receiveLink` can call them as the system would.
import { act } from "@testing-library/react-native";

type UrlListener = (event: { readonly url: string }) => unknown;

const listeners = new Set<UrlListener>();

/** The real `expo-linking`, with an `addEventListener` that keeps the "url" listeners. */
export function mockLinkingModule(): object {
  return {
    ...jest.requireActual<object>("expo-linking"),
    addEventListener: (type: string, listener: UrlListener) => {
      if (type === "url") listeners.add(listener);
      return { remove: () => void listeners.delete(listener) };
    },
  };
}

/**
 * The running app receives `planificadorperiodos://<address>`, and what its listeners do with it is
 * awaited. An ignored link and a link that was never delivered look the same on the screen, so this
 * fails unless a listener is registered and every listener reads the address of the link.
 */
export async function receiveLink(address: string): Promise<void> {
  const registered = [...listeners];
  expect(registered.length).toBeGreaterThan(0);
  let reads = 0;
  const event = {
    get url(): string {
      reads += 1;
      return `planificadorperiodos://${address}`;
    },
  };
  await act(async () => {
    await Promise.all(registered.map((listener) => listener(event)));
  });
  expect(reads).toBeGreaterThanOrEqual(registered.length);
}
