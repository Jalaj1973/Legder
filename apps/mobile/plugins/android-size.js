const {
  withAppBuildGradle,
  withGradleProperties,
} = require("expo/config-plugins");

module.exports = (config) => {
  config = withGradleProperties(config, (config) => {
    const properties = {
      "android.enableMinifyInReleaseBuilds": "true",
      "android.enableShrinkResourcesInReleaseBuilds": "true",
      "expo.useLegacyPackaging": "true",
    };
    config.modResults = config.modResults.filter(
      (row) => row.type !== "property" || !Object.hasOwn(properties, row.key),
    );
    for (const [key, value] of Object.entries(properties))
      config.modResults.push({ type: "property", key, value });
    return config;
  });
  return withAppBuildGradle(config, (config) => {
    const gradle = config.modResults;
    if (!gradle.contents.includes("ledgerSplitApks"))
      gradle.contents += `
// Opt in for release APKs. Leave development installs and Play bundles alone.
if (project.findProperty("ledgerSplitApks") == "true") {
    android.splits.abi {
        reset()
        enable true
        universalApk false
        include "arm64-v8a", "armeabi-v7a", "x86_64"
    }
}
`;
    return config;
  });
};
