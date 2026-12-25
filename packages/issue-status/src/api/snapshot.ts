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

/**
 * Checks JSON from another service is a {@link StatusSnapshot} this version can
 * render, so a format change fails clearly instead of showing a wrong status.
 */
export const parseSnapshot = (json: unknown): StatusSnapshot => {
  const snapshot = json as Partial<StatusSnapshot> | null;

  if (
    !Array.isArray(snapshot?.components) ||
    !Array.isArray(snapshot.incidents) ||
    typeof snapshot.generatedAt !== "string"
  ) {
    throw new Error("[issue-status] The response isn't a status snapshot.");
  }
  if (snapshot.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(
      `[issue-status] The snapshot uses schema version ${String(snapshot.schemaVersion)}, but this version of issue-status reads ${SCHEMA_VERSION}. Update issue-status.`,
    );
  }

  return snapshot as StatusSnapshot;
};

/** Picks the render mode: the configured one, or what the provider can support. */
export const resolveRenderMode = (
  provider: Provider,
  render: RenderMode | undefined,
): RenderMode => {
  const runtimes = provider.runtimes ?? ["node", "browser"];
  const node = runtimes.includes("node");
  const browser = runtimes.includes("browser");

  if (render === "static" && !node) {
    throw new Error(
      `[issue-status] render: "static" needs a provider that runs at build time, but this one only runs in the browser.`,
    );
  }
  if (render === "client" && !browser) {
    throw new Error(
      `[issue-status] render: "client" needs a provider that runs in the browser, but this one only runs at build time. Use render: "static".`,
    );
  }
  if (render) return render;

  return browser ? "client" : "static";
};
