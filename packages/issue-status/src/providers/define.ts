import type { Provider } from "../api/types";

/**
 * Defines a provider: a factory taking your options and returning the
 * {@link Provider} functions the status page calls.
 *
 * Providers should only use `fetch` and plain data (no React, DOM or Node-only
 * APIs) so the same provider can run in the browser or at build time.
 *
 * @example
 * export const myProvider = defineProvider(({ url }: { url: string }) => ({
 *   getComponents: async () => (await fetch(`${url}/components`)).json(),
 *   getIncidents: async () => (await fetch(`${url}/incidents`)).json(),
 *   getHistoricalIncidents: async () => (await fetch(`${url}/history`)).json(),
 * }));
 */
export const defineProvider =
  <Options = void>(factory: (options: Options) => Provider) =>
  (options: Options): Provider =>
    factory(options);
