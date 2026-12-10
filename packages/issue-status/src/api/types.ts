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

export type Provider = {
  getComponents: () => Promise<ComponentType[]> | ComponentType[];
  getIncidents: () => Promise<IncidentType[]> | IncidentType[];
  getHistoricalIncidents: () => Promise<IncidentType[]> | IncidentType[];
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
