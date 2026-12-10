import type {
  ComponentType,
  IncidentType,
  IssueStatusConfig,
  Provider,
  ProviderContext,
  RenderMode,
  Runtime,
  StatusData,
  StatusSnapshot,
} from "./api/types";

export type {
  ComponentType,
  IncidentType,
  IssueStatusConfig,
  Provider,
  ProviderContext,
  RenderMode,
  Runtime,
  StatusData,
  StatusSnapshot,
};
export { defineProvider } from "./providers/define";
export { loadSnapshot } from "./api/snapshot";

export const defineConfig = (config: IssueStatusConfig): IssueStatusConfig =>
  config;
