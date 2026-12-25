import config from "virtual:issue-status/config";
import { PAGE_ELEMENT_ID, SNAPSHOT_ELEMENT_ID } from "./api/html";
import type { ResolvedIssueStatusConfig, StatusSnapshot } from "./api/types";

const readJson = <T>(id: string): T | undefined => {
  const element = document.getElementById(id);
  return element?.textContent
    ? (JSON.parse(element.textContent) as T)
    : undefined;
};

const built = config as ResolvedIssueStatusConfig;
/** Set by `customizePage`, when one build serves several status pages. */
const page =
  readJson<Pick<ResolvedIssueStatusConfig, "name" | "logo" | "statusUrl">>(
    PAGE_ELEMENT_ID,
  );

export default page ? { ...built, logo: undefined, ...page } : built;

/**
 * The data fetched at build time, in `static` mode. It lives in the
 * HTML so it can be replaced without rebuilding the page's code.
 */
export const buildSnapshot = readJson<StatusSnapshot>(SNAPSHOT_ELEMENT_ID);
