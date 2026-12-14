const { withAppBuildGradle } = require('expo/config-plugins')

/**
 * Signs release builds with our own key. The key and its password come from the environment and never enter the repo.
 * Without them a release is signed with Android's public debug key, which is fine for testing and refused by the store.
 */
module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    const before = mod.modResults.contents
    const signed = before
      .replace(
        /signingConfigs \{\n/,
        `signingConfigs {
        store {
            def keystore = System.getenv("STAX_KEYSTORE_PATH")
            if (keystore) {
                storeFile file(keystore)
                storePassword System.getenv("STAX_KEYSTORE_PASSWORD")
                keyAlias "stax-kids"
                keyPassword System.getenv("STAX_KEYSTORE_PASSWORD")
            }
        }
`,
      )
      .replace(
        /(release \{[^}]*?)signingConfig signingConfigs\.debug/,
        '$1signingConfig System.getenv("STAX_KEYSTORE_PATH") ? signingConfigs.store : signingConfigs.debug',
      )
    if (!signed.includes('store {') || !signed.includes('? signingConfigs.store')) {
      throw new Error('with-release-signing: build.gradle has changed, so the store key was not set up.')
    }
    mod.modResults.contents = signed
    return mod
  })
