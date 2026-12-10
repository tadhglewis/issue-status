import config from "virtual:issue-status/config";
import snapshot from "virtual:issue-status/snapshot";
import type { ResolvedIssueStatusConfig, StatusSnapshot } from "./api/types";

export default config as ResolvedIssueStatusConfig;

/** The data fetched at build time, in `static` and `hybrid` modes. */
export const buildSnapshot = snapshot as StatusSnapshot | undefined;
