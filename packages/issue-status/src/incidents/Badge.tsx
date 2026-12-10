import type { ComponentType } from "../api/types";
import { useTranslation } from "react-i18next";

export const Badge = ({ status }: { status: ComponentType["status"] }) => {
  const { t } = useTranslation();
  const statusClasses: Record<ComponentType["status"], string> = {
    operational: "text-operational bg-operational/15",
    degradedPerformance: "text-degraded bg-degraded/15",
    partialOutage: "text-partial-outage bg-partial-outage/15",
    majorOutage: "text-major-outage bg-major-outage/15",
    unknown: "text-unknown bg-unknown/15",
  };

  const statusText: Record<ComponentType["status"], string> = {
    operational: t("operational"),
    degradedPerformance: t("degraded_performance"),
    partialOutage: t("partial_outage"),
    majorOutage: t("major_outage"),
    unknown: t("unknown"),
  };

  const badgeClasses = `
    px-3 py-1 rounded-full text-xs font-semibold
    ${statusClasses[status]}
  `;

  return <div className={badgeClasses}>{statusText[status]}</div>;
};
