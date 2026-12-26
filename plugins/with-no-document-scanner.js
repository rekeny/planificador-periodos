// Config plugin: leaves Google's document scanner library, which the app never uses, out of the
// Android build (RF-117; ADR-010, SEC-003-02). expo-camera adds it unless this Gradle property is
// "false". ML Kit's barcode reading has a property of its own and stays.
const { withGradleProperties } = require("expo/config-plugins");

const DOCUMENT_SCANNER = "expo.camera.document-scanner-enabled";

module.exports = function withNoDocumentScanner(config) {
  return withGradleProperties(config, (modConfig) => {
    // Any entry with this key is replaced, so running the plugin again leaves exactly one.
    const others = modConfig.modResults.filter(
      (item) => item.type !== "property" || item.key !== DOCUMENT_SCANNER,
    );
    modConfig.modResults = [
      ...others,
      { type: "property", key: DOCUMENT_SCANNER, value: "false" },
    ];
    return modConfig;
  });
};
