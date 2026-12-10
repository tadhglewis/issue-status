import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { useTranslation } from "react-i18next";
import type { IncidentType } from "../api/types";

const formatDate = (date: string, locale?: string) => {
  const options: Intl.DateTimeFormatOptions = {
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  try {
    return new Intl.DateTimeFormat(locale, options).format(new Date(date));
  } catch {
    // Unknown locale tag: fall back to the browser default.
    return new Intl.DateTimeFormat(undefined, options).format(new Date(date));
  }
};

export const Incident = ({
  title,
  active,
  description,
  createdAt,
  scheduled,
}: IncidentType) => {
  const { t, i18n } = useTranslation();
  return (
    <div
      className={`
      transition-all duration-300 ease-in-out
      border-l-8
      ${
        active
          ? scheduled
            ? "border-blue-200 dark:border-blue-900"
            : "border-red-200 dark:border-red-900"
          : "border-gray-200 dark:border-gray-600"
      }
      bg-white dark:bg-gray-800 rounded-xs p-4
      shadow-md
    `}
    >
      <div className="flex justify-between items-center mb-1">
        <div className="text-sm text-gray-600 dark:text-gray-400 font-bold">
          {formatDate(createdAt, i18n.language)}
        </div>

        {scheduled ? (
          <div
            className={`${
              active
                ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
            } px-3 py-1 rounded-full text-xs font-semibold`}
          >
            {t("scheduled")}
          </div>
        ) : (
          <div
            className={`${
              active
                ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
            } px-3 py-1 rounded-full text-xs font-semibold`}
          >
            {active ? t("active") : t("closed")}
          </div>
        )}
      </div>
      <div className="mr-4 font-bold text-gray-800 dark:text-gray-200">
        {title}
      </div>
      <div className="text-gray-700 dark:text-gray-300 prose dark:prose-invert">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          // Allow inline HTML in incident descriptions, then strip anything unsafe
          // (scripts, event handlers): descriptions come from issue trackers anyone may edit.
          rehypePlugins={[rehypeRaw, rehypeSanitize]}
        >
          {description}
        </ReactMarkdown>
      </div>
    </div>
  );
};
