const { withMainActivity } = require("expo/config-plugins");

// Android restores this opaque token only for the same activity. Financial
// state stays in SQLCipher, never in Android's saved instance bundle.
module.exports = (config) =>
  withMainActivity(config, (config) => {
    const mod = config.modResults;
    if (mod.contents.includes("ledgerTask")) return config;
    mod.contents = mod.contents
      .replace(
        "override fun onCreate(",
        `
  private var ledgerTask = java.util.UUID.randomUUID().toString()

  override fun onSaveInstanceState(outState: Bundle) {
    super.onSaveInstanceState(outState)
    outState.putString("ledgerTask", ledgerTask)
  }

  override fun onCreate(`,
      )
      .replace(
        "super.onCreate(null)",
        `ledgerTask = savedInstanceState?.getString("ledgerTask") ?: ledgerTask
    super.onCreate(null)`,
      )
      .replace(
        /\)\s*\{\s*\}\s*\)/,
        `){
            override fun getLaunchOptions(): Bundle =
              (super.getLaunchOptions() ?: Bundle()).apply {
                putString("ledgerTask", this@MainActivity.ledgerTask)
              }
          })`,
      );
    if (
      !mod.contents.includes("this@MainActivity.ledgerTask") ||
      !mod.contents.includes("savedInstanceState?.getString")
    )
      throw Error("Unsupported Ledger activity template");
    return config;
  });
