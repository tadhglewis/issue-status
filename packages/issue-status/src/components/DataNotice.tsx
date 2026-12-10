import { useTranslation } from "react-i18next";
import { useData } from "../api/useData";
import config from "../config";
import { formatDate } from "../formatDate";

/** Says how old the data is when it may not be live: static pages and fallbacks. */
export const DataNotice = () => {
  const { generatedAt, fallback } = useData();
  const { t, i18n } = useTranslation();

  if (!generatedAt || (!fallback && config.render !== "static")) {
    return null;
  }

  const time = formatDate(generatedAt, i18n.language);

  return (
    <div
      className={`text-xs text-right ${
        fallback
          ? "text-yellow-700 dark:text-yellow-400"
          : "text-gray-600 dark:text-gray-400"
      }`}
    >
      {fallback ? t("showing_saved_data", { time }) : t("updated_at", { time })}
    </div>
  );
};
