// SEC-S11-1: following a link while the app is running would stack another grid, which takes over
// the only match session and loses the Undo history of the open match (RF-057). So only the link
// that starts the app is followed; for any other, `null` leaves the screen and the stack as they
// are. Expo Router asks here for external links only, not for navigation inside the app.
export function redirectSystemPath({
  path,
  initial,
}: {
  readonly path: string;
  readonly initial: boolean;
}): string | null {
  return initial ? path : null;
}
