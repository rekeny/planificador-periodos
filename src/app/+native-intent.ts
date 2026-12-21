import { unwrapDevLaunchURL } from "expo-linking";

// RF-117 (D92, F-003-07): a link never opens the share screen of a team (a team leaving the device)
// or the import screen (the camera). The address is read as Expo Router reads it after this filter,
// and more loosely where in doubt, so that an odd form goes to the list instead of one of the two.

/** The address the router routes: out of its launcher wrapper, as host and path, without origin. */
function hostAndPath(address: string): string {
  const target = unwrapDevLaunchURL(address);
  try {
    const { host, pathname, search, hash } = new URL(target);
    return host + pathname + search + hash;
  } catch {
    // A plain path, or a scheme that is not valid in a URL, such as `my_app://`.
    return target.replace(/^[^/:]+:\/\//, "");
  }
}

/** The lower case segments of that address, with dot segments and backslashes resolved. */
function routeSegments(address: string): string[] {
  const relative = hostAndPath(address).replace(/^[/\\]+/, "");
  // The `file:` base is the one the router uses; `./` keeps a colon from being read as a scheme.
  const { pathname } = new URL(`./${relative}`, "file:");
  return pathname.toLowerCase().split("/").filter(Boolean);
}

/** `.../teams/import` or `.../teams/<any>/share`. */
function isShareOrImport(address: string): boolean {
  const segments = routeSegments(address);
  const [beforeLast, last] = segments.slice(-2);
  return (
    (beforeLast === "teams" && last === "import") ||
    (segments.at(-3) === "teams" && last === "share")
  );
}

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
  if (!initial) {
    return null;
  }
  return isShareOrImport(path) ? "/" : path;
}
