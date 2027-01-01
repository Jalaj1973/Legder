const {
  withPodfileProperties,
  withXcodeProject,
} = require("expo/config-plugins");

// The bundled ML Kit recognition pods require iOS 15.5 or newer.
module.exports = (config) => {
  const minimum = "15.5";
  config = withPodfileProperties(config, (mod) => {
    mod.modResults["ios.deploymentTarget"] = minimum;
    return mod;
  });
  return withXcodeProject(config, (mod) => {
    const settings = mod.modResults.pbxXCBuildConfigurationSection();
    for (const entry of Object.values(settings)) {
      const build = entry.buildSettings;
      if (
        build?.IPHONEOS_DEPLOYMENT_TARGET &&
        parseFloat(build.IPHONEOS_DEPLOYMENT_TARGET) < parseFloat(minimum)
      )
        build.IPHONEOS_DEPLOYMENT_TARGET = minimum;
    }
    return mod;
  });
};
