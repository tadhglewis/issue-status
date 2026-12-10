import { useTranslation } from "react-i18next";
import type { IncidentType } from "../api/types";
import { formatDate } from "../formatDate";
import { Markdown } from "./Markdown";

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
            ? "border-maintenance/40"
            : "border-major-outage/40"
          : "border-muted"
      }
      bg-card rounded-xs p-4
      shadow-md
    `}
    >
      <div className="flex justify-between items-center mb-1">
        <div className="text-sm text-muted-foreground font-bold">
          {formatDate(createdAt, i18n.language)}
        </div>

        {scheduled ? (
          <div
            className={`${
              active
                ? "bg-maintenance/15 text-maintenance"
                : "bg-muted text-foreground"
            } px-3 py-1 rounded-full text-xs font-semibold`}
          >
            {t("scheduled")}
          </div>
        ) : (
          <div
            className={`${
              active
                ? "bg-major-outage/15 text-major-outage"
                : "bg-muted text-foreground"
            } px-3 py-1 rounded-full text-xs font-semibold`}
          >
            {active ? t("active") : t("closed")}
          </div>
        )}
      </div>
      <div className="mr-4 font-bold">{title}</div>
      <Markdown className="prose">{description}</Markdown>
    </div>
  );
};
