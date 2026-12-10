import type {
  Provider,
  ProviderContext,
  RenderMode,
  StatusSnapshot,
} from "./types";

export const SCHEMA_VERSION = 1;

/**
 * Calls a provider and wraps its data in a {@link StatusSnapshot}, checking the
 * shape so a broken provider fails with a clear message instead of a blank page.
 * Runs in Node (at build time) and in the browser.
 */
export const loadSnapshot = async (
  provider: Provider,
  context: ProviderContext,
): Promise<StatusSnapshot> => {
  const data = await provider.load(context);

  if (
    !data ||
    !Array.isArray(data.components) ||
    !Array.isArray(data.incidents)
  ) {
    throw new Error(
      "[issue-status] The provider's load() must return { components: [], incidents: [] }.",
    );
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt: new Date().toISOString(),
    components: data.components,
    incidents: data.incidents,
  };
};

/** Picks the render mode: the configured one, or what the provider can support. */
export const resolveRenderMode = (
  provider: Provider,
  render: RenderMode | undefined,
): RenderMode => {
  const runtimes = provider.runtimes ?? ["node", "browser"];
  const node = runtimes.includes("node");
  const browser = runtimes.includes("browser");

  if (render) {
    if (render !== "client" && !node) {
      throw new Error(
        `[issue-status] render: "${render}" needs a provider that runs at build time, but this one only runs in the browser.`,
      );
    }
    if (render !== "static" && !browser) {
      throw new Error(
        `[issue-status] render: "${render}" needs a provider that runs in the browser, but this one only runs at build time. Use render: "static".`,
      );
    }
    return render;
  }

  if (node && browser) return "hybrid";
  return node ? "static" : "client";
};
