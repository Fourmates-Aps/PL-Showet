const { withAppBuildGradle } = require("@expo/config-plugins");

// react-native-google-cast@4.9.1 resolves the Google Cast stack to the LATEST
// Play-services versions, which are too new for Expo SDK 54's toolchain:
//   • androidx.mediarouter 1.9.0-beta01 → requires compileSdk 37 + AGP 9.1.0
//   • play-services-cast-framework 23.0.0 → compiled with Kotlin 2.4.0 metadata,
//     but the project compiles with Kotlin 2.1.0 (metadata mismatch, compile fails)
// RNGC 4.9.1 was built against the 21.x cast stack, so pin that era — stable,
// compileSdk-36-compatible, and without the Kotlin-2.4 metadata.
const FORCES = [
  "androidx.mediarouter:mediarouter:1.7.0",
  "com.google.android.gms:play-services-cast-framework:21.3.0",
  "com.google.android.gms:play-services-cast:21.3.0",
];

const withMediaRouterFix = (config) =>
  withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== "groovy") return cfg;
    const marker = "// withMediaRouterFix: pin Google Cast stack";
    if (cfg.modResults.contents.includes(marker)) return cfg;
    const forceLines = FORCES.map((f) => `        force '${f}'`).join("\n");
    cfg.modResults.contents += `
${marker} (react-native-google-cast pulls versions too new for Expo SDK 54).
configurations.all {
    resolutionStrategy {
${forceLines}
    }
}
`;
    return cfg;
  });

module.exports = withMediaRouterFix;
