import type {
  ComponentType,
  IncidentType,
  IssueStatusConfig,
  Provider,
} from "./api/types";

export type { ComponentType, IncidentType, IssueStatusConfig, Provider };
export { defineProvider } from "./providers/define";

export const defineConfig = (config: IssueStatusConfig): IssueStatusConfig =>
  config;
