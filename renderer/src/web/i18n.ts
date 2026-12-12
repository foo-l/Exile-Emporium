import { createI18n, Composer as I18n, useI18n } from "vue-i18n";
import { nextTick } from "vue";
import { followAppLanguage } from "./luxon-locale";

let _global: I18n;

function fetchMessages(lang: string) {
  return fetch(`${import.meta.env.BASE_URL}data/${lang}/app_i18n.json`).then(
    (r) => r.json(),
  );
}

export async function init(lang: string) {
  const [en, messages] = await Promise.all([
    fetchMessages("en"),
    lang !== "en" ? fetchMessages(lang) : undefined,
  ]);
  const plugin = createI18n<false>({
    legacy: false,
    locale: "en",
    fallbackLocale: "en",
    fallbackFormat: true,
    fallbackWarn: false,
    missingWarn: false,
    messages: { en },
  });
  _global = plugin.global;
  await setLang(lang, messages);
  return plugin;
}

export async function loadLang(lang: string): Promise<void> {
  await setLang(lang, lang !== "en" ? await fetchMessages(lang) : undefined);
}

async function setLang(lang: string, messages: unknown) {
  if (messages) {
    _global.setLocaleMessage(lang, messages as Record<string, unknown>);
  }
  const prevLang = _global.locale.value;
  _global.locale.value = lang;
  if (prevLang !== "en") {
    _global.setLocaleMessage(prevLang, {});
  }

  document.documentElement.lang = lang;
  followAppLanguage(lang);

  await nextTick();
}

export function useI18nNs(name: string) {
  const { t } = useI18n();
  // eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
  const _t = t as Function;
  return {
    t: ((path, ...args) => {
      if (typeof path === "string" && path.startsWith(":")) {
        return _t(path.replace(":", `${name}.`), ...args);
      } else {
        return _t(path, ...args);
      }
    }) as typeof t,
  };
}
