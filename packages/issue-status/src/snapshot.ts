// The `issue-status/snapshot` entry: helpers for services that publish status pages.
export { replaceSnapshot } from "./api/html";
export { parseSnapshot, SCHEMA_VERSION } from "./api/snapshot";
export type { ComponentType, IncidentType, StatusSnapshot } from "./api/types";
