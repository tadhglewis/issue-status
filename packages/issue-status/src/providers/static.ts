import type { ComponentType, IncidentType } from "../api/types";
import { defineProvider } from "./define";

/** Provider that serves fixed data, useful for testing, development and demos. */
export const staticProvider = defineProvider(
  (data: {
    components: ComponentType[];
    incidents: IncidentType[];
    historicalIncidents: IncidentType[];
  }) => ({
    getComponents: () => data.components,
    getIncidents: () => data.incidents,
    getHistoricalIncidents: () => data.historicalIncidents,
  }),
);
