// ML Kit wrapper 2.0.0 only declares its namespace in AndroidManifest.xml.
// AGP 8+ also needs it in the library's Gradle DSL.
const { withProjectBuildGradle } = require("expo/config-plugins");
module.exports = (config) =>
  withProjectBuildGradle(config, (config) => {
    const gradle = config.modResults;
    if (!gradle.contents.includes("com.rnmlkit.textrecognition"))
      gradle.contents += `
subprojects { lib ->
  if (lib.projectDir.path.contains('@react-native-ml-kit/text-recognition/android')) {
    lib.plugins.withId('com.android.library') {
      lib.android.namespace = 'com.rnmlkit.textrecognition'
    }
  }
}
`;
    return config;
  });
