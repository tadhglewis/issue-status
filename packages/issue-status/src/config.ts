import config from "virtual:issue-status/config";
import { SNAPSHOT_ELEMENT_ID } from "./api/html";
import type { ResolvedIssueStatusConfig, StatusSnapshot } from "./api/types";

export default config as ResolvedIssueStatusConfig;

/**
 * The data fetched at build time, in `static` mode. It lives in the
 * HTML so it can be replaced without rebuilding the page's code.
 */
export const buildSnapshot = (() => {
  const element = document.getElementById(SNAPSHOT_ELEMENT_ID);
  return element?.textContent
    ? (JSON.parse(element.textContent) as StatusSnapshot)
    : undefined;
})();
