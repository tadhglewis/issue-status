import { parseSnapshot } from "../api/snapshot";
import { defineProvider } from "./define";

export type HostedOptions = {
  /** URL of a published `status.json`. */
  url: string;
};

/**
 * Reads a snapshot published by another service: the `status.json` that static
 * pages write, or any backend that serves the same format. To use it from the
 * browser, that service must allow cross-origin requests.
 *
 * @example
 * hosted({ url: "https://status.example.com/status.json" });
 */
export const hosted = defineProvider(({ url }: HostedOptions) => ({
  load: async ({ signal }) => {
    const response = await fetch(url, { signal });

    if (!response.ok) {
      throw new Error(
        `Request to ${url} failed: ${response.status} ${response.statusText}`,
      );
    }

    return parseSnapshot(await response.json());
  },
  cacheTime: 30 * 1000,
}));
