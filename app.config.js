// Dynamic config (https://docs.expo.dev/workflow/configuration/): Expo reads app.json and hands it
// to this function as `config`. It returns it whole, except that the production build also
//  - blocks the Android INTERNET permission (RF-011, constitution principle 3, SEC-D2-1), and
//  - drops the dev-client residue (SMALL-10, F-SMALL-8): the `exp+planificador-periodos` URL scheme
//    that the expo-dev-client plugin adds to Info.plist and AndroidManifest.xml
//    (`addGeneratedScheme: false`), and the iOS `NSAllowsLocalNetworking` of the prebuild template
//    (the whole `NSAppTransportSecurity` is replaced).
// The debug build and the dev client keep all of it because they reach Metro through it.
// `APP_VARIANT` is the variable of Expo's "multiple app variants" guide. EAS is not set up yet, so
// there is no eas.json: the release preparation creates it with
// `build.production.env.APP_VARIANT = "production"` (docs/security.md, "Before each release").
// A local production build sets it by hand: `APP_VARIANT=production npx expo prebuild --platform
// android --clean`. After a production prebuild, regenerate the native folders with
// `npx expo prebuild --clean` WITHOUT the variable before going back to the dev client, on iOS as
// well as Android (SEC-S10-6): otherwise the dev client would run on a build without its scheme.
const INTERNET = "android.permission.INTERNET";
const DEV_CLIENT = "expo-dev-client";

// Props of an existing expo-dev-client entry, so the production branch merges instead of discarding.
const propsOf = (plugin) =>
  Array.isArray(plugin) && plugin[1] && typeof plugin[1] === "object"
    ? plugin[1]
    : {};

const isDevClient = (plugin) =>
  Array.isArray(plugin) ? plugin[0] === DEV_CLIENT : plugin === DEV_CLIENT;

module.exports = ({ config }) => {
  // Read at every call, never at import, so each evaluation sees the current environment.
  if (process.env.APP_VARIANT !== "production") return config;
  const plugins = config.plugins ?? [];
  const existing = plugins.find(isDevClient);
  const blocked = config.android?.blockedPermissions ?? [];
  return {
    ...config,
    plugins: [
      ...plugins.filter((plugin) => !isDevClient(plugin)),
      [DEV_CLIENT, { ...propsOf(existing), addGeneratedScheme: false }],
    ],
    ios: {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        NSAppTransportSecurity: { NSAllowsArbitraryLoads: false },
      },
    },
    android: {
      ...config.android,
      blockedPermissions: blocked.includes(INTERNET)
        ? blocked
        : [...blocked, INTERNET],
    },
  };
};
