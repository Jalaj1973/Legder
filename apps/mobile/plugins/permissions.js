const { withAndroidManifest } = require("expo/config-plugins");
module.exports = (config) =>
  withAndroidManifest(config, (config) => {
    const m = config.modResults.manifest;
    const write = m["uses-permission"].find(
      (p) =>
        p.$["android:name"] === "android.permission.WRITE_EXTERNAL_STORAGE",
    );
    if (write) write.$["android:maxSdkVersion"] = "28";
    m["uses-feature"] ??= [];
    for (const feature of ["camera", "camera.autofocus", "microphone"]) {
      m["uses-feature"] = m["uses-feature"].filter(
        (f) => f.$["android:name"] !== "android.hardware." + feature,
      );
      m["uses-feature"].push({
        $: {
          "android:name": "android.hardware." + feature,
          "android:required": "false",
        },
      });
    }
    return config;
  });
