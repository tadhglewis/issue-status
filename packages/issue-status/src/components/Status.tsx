import { useData } from "../api/useData";
import type { ComponentType } from "../api/types";
import { Skeleton } from "./Skeleton";
import { useTranslation } from "react-i18next";

type Overall = {
  message: string;
  status: Exclude<ComponentType["status"], "unknown">;
};

const calculateOverallStatus = (
  components: ComponentType[],
  t: (key: string) => string,
): Overall => {
  const allComponents = components.flatMap((comp) =>
    comp.children ? [comp, ...comp.children] : [comp],
  );

  const statusCounts = allComponents.reduce(
    (acc, component) => {
      acc[component.status] = (acc[component.status] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const totalComponents = allComponents.length;

  if (statusCounts.operational === totalComponents) {
    return { message: t("all_systems_operational"), status: "operational" };
  }
  if (statusCounts.majorOutage === totalComponents) {
    return { message: t("major_service_outage"), status: "majorOutage" };
  }
  if (statusCounts.partialOutage === totalComponents) {
    return { message: t("partial_outage"), status: "majorOutage" };
  }
  if (statusCounts.majorOutage > 0) {
    return { message: t("partial_outage"), status: "majorOutage" };
  }
  if (statusCounts.partialOutage > 0) {
    return { message: t("minor_service_outage"), status: "partialOutage" };
  }
  if (statusCounts.degradedPerformance > 0) {
    return { message: t("degraded"), status: "degradedPerformance" };
  }

  return { message: t("all_systems_operational"), status: "operational" };
};

const colors: Record<Overall["status"], string> = {
  operational: "bg-operational",
  degradedPerformance: "bg-degraded",
  partialOutage: "bg-partial-outage",
  majorOutage: "bg-major-outage",
};

export const Status = () => {
  const { components, loading } = useData();
  const { t } = useTranslation();

  if (loading || !components) {
    return (
      <div className="p-4 rounded-xs mb-8">
        <Skeleton />
      </div>
    );
  }

  const { message, status } = calculateOverallStatus(components, t);

  return (
    <div
      className={`
        ${colors[status]}
        text-background
        p-4
        rounded-xs
        mb-8
        flex justify-between items-center flex-wrap
        transition-all duration-300
      `}
    >
      <h2 className="text-xl m-0 font-normal">{message}</h2>
    </div>
  );
};
