import config from "virtual:issue-status/config";
import { toProvider } from "./api/snapshot";
import type {
  LegacyProvider,
  ResolvedIssueStatusConfig,
  StatusSnapshot,
} from "./api/types";

const resolved = config as Omit<ResolvedIssueStatusConfig, "provider"> & {
  provider?: ResolvedIssueStatusConfig["provider"] | LegacyProvider;
};

export default {
  ...resolved,
  provider: resolved.provider && toProvider(resolved.provider),
} as ResolvedIssueStatusConfig;

/**
 * The data fetched at build time, in `static` and `hybrid` modes. It lives in the
 * HTML so it can be replaced without rebuilding the page's code.
 */
export const buildSnapshot = (() => {
  const element = document.getElementById("issue-status-snapshot");
  return element?.textContent
    ? (JSON.parse(element.textContent) as StatusSnapshot)
    : undefined;
})();
