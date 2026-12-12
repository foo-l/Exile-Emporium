import { createApp, watch } from "vue";
import App from "./web/App.vue";
import * as I18n from "./web/i18n";
import * as Data from "./assets/data";
import { initConfig, AppConfig } from "./web/Config";
import { Host } from "./web/background/IPC";
async function start() {
  await initConfig();
  // the language comes from the config; the two do not depend on each other
  const [i18nPlugin] = await Promise.all([
    I18n.init(AppConfig().language),
    Data.init(AppConfig().language),
  ]);
  // last, just before the mount: an event that arrives earlier has no listener yet
  await Host.init();

  watch(
    () => AppConfig().language,
    async () => {
      await Data.loadForLang(AppConfig().language);
      await I18n.loadLang(AppConfig().language);
    },
  );

  const app = createApp(App);
  app.use(i18nPlugin);
  app.mount("#app");
  if (import.meta.env.DEV) {
    app.config.performance = true;
    console.error("DEV MODE");
  }
}

start().catch((error: unknown) => {
  // plain English with inline styles: the language is in the config, and the config or the language files may be what failed
  const app = document.getElementById("app")!;
  app.style.cssText =
    "margin:1rem;padding:1rem;max-width:32rem;height:fit-content;border-radius:0.25rem;background:#111827;color:#f3f4f6;font:14px sans-serif";
  app.textContent =
    "Exile Emporium could not start. Restart the app. If this message stays, report it with this detail: " +
    (error instanceof Error ? error.message : String(error));
});
