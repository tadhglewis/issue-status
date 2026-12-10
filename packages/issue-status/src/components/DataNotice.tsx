import { useTranslation } from "react-i18next";
import { useData } from "../api/useData";
import config from "../config";
import { formatDate } from "../formatDate";

/** Static pages show when their data was fetched, since it's only as fresh as the build. */
export const DataNotice = () => {
  const { generatedAt } = useData();
  const { t, i18n } = useTranslation();

  if (!generatedAt || config.render !== "static") {
    return null;
  }

  return (
    <div className="text-xs text-right text-gray-600 dark:text-gray-400">
      {t("updated_at", { time: formatDate(generatedAt, i18n.language) })}
    </div>
  );
};
