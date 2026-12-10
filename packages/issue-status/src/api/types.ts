type BaseComponentType = {
  id: string;
  name: string;
  status:
    | "operational"
    | "degradedPerformance"
    | "partialOutage"
    | "majorOutage"
    | "unknown";
};

export type ComponentType = BaseComponentType & {
  children?: BaseComponentType[];
};

export type IncidentType = {
  id: string;
  title: string;
  description: string;
  active: boolean;
  scheduled: boolean;
  createdAt: string;
};

export type Data =
  | {
      loading: true;
      components: undefined;
      incidents: undefined;
      historicalIncidents: undefined;
    }
  | {
      components: ComponentType[];
      incidents: IncidentType[];
      historicalIncidents: IncidentType[];
      loading: false;
    };

/**
 * The data source behind a status page. Create one with `defineProvider`.
 * Keep implementations to `fetch` and plain data so they can run anywhere.
 */
export type Provider = {
  /** Components and their current status. */
  getComponents: () => Promise<ComponentType[]> | ComponentType[];
  /** Ongoing incidents and scheduled maintenance. */
  getIncidents: () => Promise<IncidentType[]> | IncidentType[];
  /** Recently resolved incidents. */
  getHistoricalIncidents: () => Promise<IncidentType[]> | IncidentType[];
  /** How long (ms) the browser caches responses before refetching. */
  cacheTime?: number;
};

export type IssueStatusConfig = {
  /** Status page name, used for the page title and as the header when there's no logo. */
  name: string;
  /** Meta description for the page. */
  description?: string;
  /**
   * Favicon path, relative to the config file (e.g. `"./assets/favicon.svg"`).
   * Defaults to `public/favicon.{svg,png,ico,...}` if present.
   */
  favicon?: string;
  /**
   * Logo path, relative to the config file (e.g. `"./assets/logo.svg"`).
   * Defaults to `public/logo.{svg,png,...}` if present; otherwise `name` is shown.
   */
  logo?: string;
  provider: Provider;
};

/** The config as the browser app receives it: `logo` is a URL, `favicon` is handled in the HTML. */
export type ResolvedIssueStatusConfig = Omit<
  IssueStatusConfig,
  "logo" | "favicon"
> & {
  logo?: string;
  favicon?: undefined;
};
