// Config plugin: drops the request to Google Play services to download Google's code scanner
// (RF-117; ADR-010, decision 3). The entry comes from the library manifest of expo-camera, so it
// cannot be deleted here: `tools:node="remove"` tells Gradle's manifest merger to leave it out.
const { AndroidConfig, withAndroidManifest } = require("expo/config-plugins");

const SCANNER_META_DATA = "com.google.mlkit.vision.DEPENDENCIES";

module.exports = function withNoCodeScannerDownload(config) {
  return withAndroidManifest(config, (modConfig) => {
    const { ensureToolsAvailable, getMainApplicationOrThrow } =
      AndroidConfig.Manifest;
    ensureToolsAvailable(modConfig.modResults);
    const application = getMainApplicationOrThrow(modConfig.modResults);
    // Any entry with this name is replaced, so running the plugin again leaves exactly one.
    const others = (application["meta-data"] ?? []).filter(
      ({ $ }) => $["android:name"] !== SCANNER_META_DATA,
    );
    application["meta-data"] = [
      ...others,
      { $: { "android:name": SCANNER_META_DATA, "tools:node": "remove" } },
    ];
    return modConfig;
  });
};
