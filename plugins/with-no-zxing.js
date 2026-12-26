// Config plugin: leaves ZXingObjC, a barcode library that only reads formats the app never asks
// for, out of the iOS build (RF-117; ADR-010, SEC-003-01). expo-camera links it through its
// companion pod unless this Podfile property is "false". The plugin's `barcodeScannerEnabled: false`
// option must not be used instead: it also removes ML Kit's barcode reading on Android.
//
// app.json must list this plugin BEFORE expo-camera: the mods of one file run last-registered
// first, and expo-camera's mod deletes the property, so ours has to run after it.
const { withPodfileProperties } = require("expo/config-plugins");

const BARCODE_SCANNER = "expo.camera.barcode-scanner-enabled";

module.exports = function withNoZxing(config) {
  return withPodfileProperties(config, (modConfig) => {
    modConfig.modResults[BARCODE_SCANNER] = "false";
    return modConfig;
  });
};
