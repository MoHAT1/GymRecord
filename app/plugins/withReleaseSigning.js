// Signs Android release builds (the APK shared with friends) with GymRecord's own key instead of
// the public debug key. The key and its passwords are never in the repo: scripts/build-apk.ps1
// passes them to Gradle as GYMRECORD_* properties. Without them, release builds keep the debug key.
// Runs during `expo prebuild`, which regenerates android/ (not committed).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = 'GYMRECORD_STORE_FILE';

const RELEASE_CONFIG = `
        release {
            if (project.hasProperty('GYMRECORD_STORE_FILE')) {
                storeFile file(project.property('GYMRECORD_STORE_FILE'))
                storePassword project.property('GYMRECORD_STORE_PASSWORD')
                keyAlias project.property('GYMRECORD_KEY_ALIAS')
                keyPassword project.property('GYMRECORD_KEY_PASSWORD')
            }
        }`;

function addReleaseSigning(gradle) {
  if (gradle.includes(MARK)) return gradle;
  const withConfig = gradle.replace(/signingConfigs \{/, (m) => m + RELEASE_CONFIG);
  // The release build type is the second "signingConfig signingConfigs.debug" (after debug's own).
  const releaseType = /(release \{[^}]*?)signingConfig signingConfigs\.debug/;
  if (!releaseType.test(withConfig.slice(withConfig.indexOf('buildTypes {')))) {
    throw new Error('withReleaseSigning: release build type not found in android/app/build.gradle');
  }
  const start = withConfig.indexOf('buildTypes {');
  return (
    withConfig.slice(0, start) +
    withConfig
      .slice(start)
      .replace(
        releaseType,
        "$1signingConfig project.hasProperty('GYMRECORD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
      )
  );
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (c) => {
    c.modResults.contents = addReleaseSigning(c.modResults.contents);
    return c;
  });
};
