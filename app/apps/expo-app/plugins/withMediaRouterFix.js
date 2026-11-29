const { withAppBuildGradle } = require("@expo/config-plugins");

// react-native-google-cast pulls `androidx.mediarouter:mediarouter`, which has
// been resolving to 1.9.0-beta01 — a BETA that requires compileSdk 37 and Android
// Gradle Plugin 9.1.0. Expo SDK 54 builds on compileSdk 36 / AGP 8.11, so the AAR
// metadata check fails the Android build. Pin mediarouter to the latest stable
// that compiles against compileSdk 36.
const STABLE = "1.7.0";

const withMediaRouterFix = (config) =>
  withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== "groovy") return cfg;
    const force = `force 'androidx.mediarouter:mediarouter:${STABLE}'`;
    if (cfg.modResults.contents.includes(force)) return cfg;
    cfg.modResults.contents += `
// Injected by plugins/withMediaRouterFix.js — pin mediarouter to a stable version
// (react-native-google-cast otherwise pulls a beta that needs compileSdk 37).
configurations.all {
    resolutionStrategy {
        ${force}
    }
}
`;
    return cfg;
  });

module.exports = withMediaRouterFix;
