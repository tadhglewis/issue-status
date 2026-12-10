import type {
  LegacyProvider,
  Provider,
  ProviderContext,
  RenderMode,
  StatusSnapshot,
} from "./types";

export const SCHEMA_VERSION = 1;

export const isLegacyProvider = (
  provider: Provider | LegacyProvider,
): provider is LegacyProvider =>
  typeof (provider as Partial<Provider>).load !== "function" &&
  (["getComponents", "getIncidents", "getHistoricalIncidents"] as const).every(
    (method) =>
      typeof (provider as Partial<LegacyProvider>)[method] === "function",
  );

/**
 * Adapts a pre-0.3 provider (`getComponents`, `getIncidents`,
 * `getHistoricalIncidents`) to `load()`. Other providers are returned as-is.
 */
export const toProvider = (provider: Provider | LegacyProvider): Provider => {
  if (!isLegacyProvider(provider)) return provider;

  return {
    load: async () => {
      const [components, incidents, historicalIncidents] = await Promise.all([
        provider.getComponents(),
        provider.getIncidents(),
        provider.getHistoricalIncidents(),
      ]);
      return { components, incidents: [...incidents, ...historicalIncidents] };
    },
    cacheTime: provider.cacheTime,
  };
};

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

  return browser ? "client" : "static";
};
