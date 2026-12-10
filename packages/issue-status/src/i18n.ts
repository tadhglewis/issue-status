import resourcesToBackend from "i18next-resources-to-backend";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// An explicit glob (rather than a variable import) so Vite also bundles the locales
// when this package is installed in node_modules.
const locales = import.meta.glob<{ default: Record<string, string> }>(
  "./locales/*/*.json"
);

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .use(
    resourcesToBackend(
      (language: string, namespace: string) =>
        locales[`./locales/${language}/${namespace}.json`]?.()
    )
  )
  .init({
    fallbackLng: "en",
    debug: false,

    supportedLngs: ["en", "es", "fr", "de"],

    detection: {
      order: ["localStorage", "navigator", "htmlTag"],
      // caches: ["localStorage"],
    },
  });

export default i18n;
